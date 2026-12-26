// The Staff Desk: reading one facility and saving changes to it.
// "client" is always inside a transaction started by asUser.
import { requireMember } from "./auth.js";
import { HttpError } from "./http-error.js";
import { crowdIsCurrent, isToday, SERVICES, todayOf } from "./rules.js";

const MAX_HISTORY = 5;
const CHANGED_BY_OTHER = "Someone else just changed this. Check the new values, then save again.";

const iso = (date) => (date ? date.toISOString() : null);

// One entry per service: { ...the saved row, busy_from, very_busy_from, history }
export async function readServiceRows(client, facility) {
    const { rows } = await client.query(`
        select s.*, coalesce(own.busy_from, r.busy_from) as busy_from,
            coalesce(own.very_busy_from, r.very_busy_from) as very_busy_from
        from service_status s
        join facilities f on f.code = s.facility
        join crowd_ranges r on r.kind = f.kind and r.service = s.service
        left join facility_crowd_ranges own on own.facility = s.facility and own.service = s.service
        where s.facility = $1`, [facility]);
    const { rows: log } = await client.query(`
        select * from (
            select c.id, c.service, c.at, c.before_values as before, c.after_values as after, u.name,
                row_number() over (partition by c.service order by c.at desc, c.id desc) as place
            from change_log c join staff_users u on u.id = c.user_id
            where c.facility = $1 and c.service is not null
        ) newest where place <= $2 order by service, place`, [facility, MAX_HISTORY]);
    return rows
        .sort((a, b) => SERVICES.indexOf(a.service) - SERVICES.indexOf(b.service))
        .map((row) => ({ ...row, history: log.filter((entry) => entry.service === row.service) }));
}

function serviceView(row, now) {
    const today = todayOf(row, now);
    const current = crowdIsCurrent(row, now);
    return {
        service: row.service,
        today,
        todayAt: today === "scheduled" ? null : iso(row.today_at),
        crowd: current ? row.crowd : "Unknown",
        crowdAt: current ? iso(row.crowd_at) : null,
        waiting: current ? row.waiting : null,
        lastCrowd: row.crowd,
        lastCrowdAt: iso(row.crowd_at),
        cutoff: row.cutoff,
        version: row.version,
        sample: row.is_sample,
        ranges: { busyFrom: row.busy_from, veryBusyFrom: row.very_busy_from },
        history: row.history.map(({ at, name, before, after }) => ({
            at: iso(at),
            by: name,
            fromCrowd: before.crowd,
            crowd: after.crowd,
            fromCutoff: before.cutoff,
            cutoff: after.cutoff,
            fromToday: before.today,
            today: after.today,
        })),
    };
}

// The note is returned even when it is old, so staff can see it and decide to keep or change it
const detailsView = (row, now) => ({
    doctorIn: isToday(row.updated_at, now) ? row.doctor_in : null,
    note: row.note,
    detailsAt: iso(row.updated_at),
    detailsVersion: row.version,
});

async function readService(client, facility, service, now) {
    return serviceView((await readServiceRows(client, facility)).find((row) => row.service === service), now);
}

export async function readDesk(client, userId, facility, now) {
    await requireMember(client, userId, facility);
    const { rows: [details] } = await client.query(
        "select d.*, f.kind from facility_details d join facilities f on f.code = d.facility where d.facility = $1", [facility]
    );
    const services = (await readServiceRows(client, facility)).map((row) => serviceView(row, now));
    return { facility, kind: details.kind, ...detailsView(details, now), sample: details.is_sample, services };
}

const addToLog = (client, userId, facility, service, now, before, after) =>
    client.query(
        `insert into change_log (user_id, facility, service, at, before_values, after_values)
        values ($1, $2, $3, $4, $5, $6)`,
        [userId, facility, service, now, before, after]
    );

const logValues = (row, now) => ({ today: todayOf(row, now), crowd: row.crowd, waiting: row.waiting, cutoff: row.cutoff });

// Fills in what follows from the choice for today, and refuses combinations that make no sense
function settle({ today, crowd, waiting, cutoff }) {
    if (today === "unavailable") return { today, crowd: "Unknown", waiting: null, cutoff };
    if (crowd !== "Unknown" && today !== "confirmed") {
        throw new HttpError(400, "Confirm the service for today before setting how busy it is.");
    }
    if (crowd === "Unknown" && waiting !== null) {
        throw new HttpError(400, "Choose how busy it is when you give the number of people waiting.");
    }
    return { today, crowd, waiting, cutoff };
}

// Only what staff really checked gets a fresh time. For example, a new cutoff must not make an old crowd level look new.
// Compared with what the desk shows, so an expired level or yesterday's confirmation counts as not set.
function timesFor(row, after, now) {
    // Saving a sample row makes every value in it the staff's own, so none of the made-up times may stay
    if (row.is_sample) return { todayAt: after.today === "scheduled" ? null : now, crowdAt: after.crowd === "Unknown" ? null : now };
    const current = crowdIsCurrent(row, now);
    const todaySame = after.today === todayOf(row, now);
    const crowdSame = after.crowd === (current ? row.crowd : "Unknown") && after.waiting === (current ? row.waiting : null);
    const nothingChanged = todaySame && crowdSame && after.cutoff === row.cutoff; // "still correct"
    const todayAt = todaySame && !nothingChanged ? row.today_at : now;
    const crowdAt = crowdSame && !nothingChanged ? row.crowd_at : now;
    return {
        todayAt: after.today === "scheduled" ? null : todayAt,
        crowdAt: after.crowd === "Unknown" ? null : crowdAt,
    };
}

export async function saveService(client, userId, input, now) {
    const { facility, service, version } = input;
    await requireMember(client, userId, facility);
    const after = settle(input);
    // "for update" makes a second save wait, so it then sees the new version number
    const { rows: [row] } = await client.query(
        "select * from service_status where facility = $1 and service = $2 for update", [facility, service]
    );
    if (!row) throw new HttpError(400, "This facility does not offer that service.");
    if (row.version !== version) {
        throw new HttpError(409, CHANGED_BY_OTHER, { current: await readService(client, facility, service, now) });
    }
    const { todayAt, crowdAt } = timesFor(row, after, now);
    await client.query(`
        update service_status set today_state = $3, today_at = $4, crowd = $5, crowd_at = $6, waiting = $7, cutoff = $8,
            version = version + 1, is_sample = false, updated_at = $9, updated_by = $10
        where facility = $1 and service = $2`,
    [facility, service, todayAt && after.today, todayAt, after.crowd, crowdAt, after.waiting, after.cutoff, now, userId]);
    await addToLog(client, userId, facility, service, now, logValues(row, now), after);
    return readService(client, facility, service, now);
}

// Confirms only what nobody has decided yet today. Crowd levels and their times stay as they are,
// except made-up ones: nobody looked at those, so they are cleared.
export async function confirmAll(client, userId, facility, now) {
    await requireMember(client, userId, facility);
    const { rows } = await client.query(
        "select * from service_status where facility = $1 order by service for update", [facility]
    );
    for (const row of rows.filter((r) => todayOf(r, now) === "scheduled")) {
        const kept = row.is_sample ? { crowd: "Unknown", crowd_at: null, waiting: null } : row;
        await client.query(`
            update service_status set today_state = 'confirmed', today_at = $3, version = version + 1,
                is_sample = false, updated_at = $3, updated_by = $4, crowd = $5, crowd_at = $6, waiting = $7
            where facility = $1 and service = $2`,
        [facility, row.service, now, userId, kept.crowd, kept.crowd_at, kept.waiting]);
        const before = logValues(row, now);
        await addToLog(client, userId, facility, row.service, now, before,
            { ...before, today: "confirmed", crowd: kept.crowd, waiting: kept.waiting });
    }
    return readDesk(client, userId, facility, now);
}

export async function saveDetails(client, userId, { facility, version, doctorIn, note }, now) {
    await requireMember(client, userId, facility);
    const { rows: [row] } = await client.query("select * from facility_details where facility = $1 for update", [facility]);
    if (row.version !== version) throw new HttpError(409, CHANGED_BY_OTHER, { current: detailsView(row, now) });
    const { rows: [saved] } = await client.query(`
        update facility_details set doctor_in = $2, note = $3, version = version + 1, is_sample = false,
            updated_at = $4, updated_by = $5
        where facility = $1 returning *`, [facility, doctorIn, note, now, userId]);
    await addToLog(client, userId, facility, null, now, { doctorIn: row.doctor_in, note: row.note }, { doctorIn, note });
    return detailsView(saved, now);
}
