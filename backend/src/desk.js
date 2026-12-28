// The Staff Desk: reading one facility and saving changes to it.
// "client" is always inside a transaction started by asUser.
import { requireMember } from "./auth.js";
import { HttpError } from "./http-error.js";
import { crowdIsCurrent, doctorNote, doctorState, isToday, reasonOf, SERVICES, todayOf } from "./rules.js";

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
        ...(reasonOf(row, now) && { reason: reasonOf(row, now) }),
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
const detailsView = (row, doctors, now) => ({
    doctorIn: isToday(row.updated_at, now) ? row.doctor_in : null,
    note: row.note,
    detailsAt: iso(row.updated_at),
    detailsVersion: row.version,
    doctors: doctors.map((doctor) => ({
        id: doctor.id, service: doctor.service, name: doctor.name, specialty: doctor.specialty, placeholder: doctor.is_sample,
        state: doctorState(doctor, now), note: doctorNote(doctor, now),
    })),
});

async function readDoctors(client, facility) {
    const { rows } = await client.query("select * from service_doctors where facility = $1 order by place, name", [facility]);
    return rows.sort((a, b) => SERVICES.indexOf(a.service) - SERVICES.indexOf(b.service));
}

// A doctor of a service that is not available today does not count, or patients would come for nobody
async function marksThatCount(client, facility, doctors, now) {
    const { rows } = await client.query("select service, today_state, today_at from service_status where facility = $1", [facility]);
    const off = new Set(rows.filter((row) => todayOf(row, now) === "unavailable").map((row) => row.service));
    return doctors.filter(({ service }) => !off.has(service)).map((doctor) => doctorState(doctor, now));
}

// After a service became unavailable or available again. The version stays, because nobody edited the doctors or the advisory.
async function updateDoctorIn(client, userId, facility, now) {
    const doctors = await readDoctors(client, facility);
    const { rows: [details] } = await client.query("select * from facility_details where facility = $1 for update", [facility]);
    if (!doctors.length || !isToday(details.updated_at, now)) return;
    await client.query("update facility_details set doctor_in = $2, updated_by = $3 where facility = $1",
        [facility, anyDoctorIn(await marksThatCount(client, facility, doctors, now)), userId]);
}

// The answer for the whole facility: yes if anyone is in or on a break, no only when every doctor was marked out
function anyDoctorIn(states) {
    if (states.includes("in") || states.includes("break")) return true;
    return states.every((state) => state === "out") ? false : null;
}

async function readService(client, facility, service, now) {
    return serviceView((await readServiceRows(client, facility)).find((row) => row.service === service), now);
}

export async function readDesk(client, userId, facility, now) {
    await requireMember(client, userId, facility);
    const { rows: [details] } = await client.query(
        "select d.*, f.kind from facility_details d join facilities f on f.code = d.facility where d.facility = $1", [facility]
    );
    const services = (await readServiceRows(client, facility)).map((row) => serviceView(row, now));
    return { facility, kind: details.kind, ...detailsView(details, await readDoctors(client, facility), now), sample: details.is_sample, services };
}

const addToLog = (client, userId, facility, service, now, before, after) =>
    client.query(
        `insert into change_log (user_id, facility, service, at, before_values, after_values)
        values ($1, $2, $3, $4, $5, $6)`,
        [userId, facility, service, now, before, after]
    );

const logValues = (row, now) => ({
    today: todayOf(row, now), crowd: row.crowd, waiting: row.waiting, cutoff: row.cutoff, ...(reasonOf(row, now) && { reason: reasonOf(row, now) }),
});

// Fills in what follows from the choice for today, and refuses combinations that make no sense
function settle({ today, crowd, waiting, cutoff, reason }) {
    if (today === "unavailable") return { today, crowd: "Unknown", waiting: null, cutoff, ...(reason && { reason }) };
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
            reason = $11,
            version = version + 1, is_sample = false, updated_at = $9, updated_by = $10
        where facility = $1 and service = $2`,
    [facility, service, todayAt && after.today, todayAt, after.crowd, crowdAt, after.waiting, after.cutoff, now, userId, after.reason ?? ""]);
    await addToLog(client, userId, facility, service, now, logValues(row, now), after);
    if ((after.today === "unavailable") !== (todayOf(row, now) === "unavailable")) await updateDoctorIn(client, userId, facility, now);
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
                is_sample = false, reason = '', updated_at = $3, updated_by = $4, crowd = $5, crowd_at = $6, waiting = $7
            where facility = $1 and service = $2`,
        [facility, row.service, now, userId, kept.crowd, kept.crowd_at, kept.waiting]);
        const before = logValues(row, now);
        await addToLog(client, userId, facility, row.service, now, before,
            { ...before, today: "confirmed", crowd: kept.crowd, waiting: kept.waiting });
    }
    return readDesk(client, userId, facility, now);
}

// marks: [{ id, state, note }] for every doctor, or null to keep them. With doctors listed, doctorIn follows from them.
export async function saveDetails(client, userId, { facility, version, doctorIn: given, note, doctors: marks }, now) {
    await requireMember(client, userId, facility);
    const { rows: [row] } = await client.query("select * from facility_details where facility = $1 for update", [facility]);
    const doctors = await readDoctors(client, facility);
    if (row.version !== version) throw new HttpError(409, CHANGED_BY_OTHER, { current: detailsView(row, doctors, now) });
    if (marks && (marks.length !== doctors.length || !doctors.every(({ id }) => marks.some((mark) => mark.id === id)))) {
        throw new HttpError(400, "The list of doctors changed. Reload the page, then try again.");
    }
    if (marks) {
        await client.query(`
            update service_doctors d set in_today = m.state <> 'out', on_break = coalesce(m.state = 'break', false),
                note = case when m.state is null then '' else m.note end,
                marked_at = case when m.state is null then null else $4::timestamptz end,
                marked_by = case when m.state is null then null else $5::uuid end
            from unnest($1::uuid[], $2::text[], $3::text[]) as m (id, state, note) where d.id = m.id and d.facility = $6`,
        [marks.map((mark) => mark.id), marks.map((mark) => mark.state), marks.map((mark) => mark.note), now, userId, facility]);
    }
    const savedDoctors = await readDoctors(client, facility);
    const doctorIn = doctors.length ? anyDoctorIn(await marksThatCount(client, facility, savedDoctors, now)) : given;
    // Counts only, so the history holds no doctor's name
    const countsOf = (list) => (list.length ? { doctorsIn: list.filter((doctor) => ["in", "break"].includes(doctorState(doctor, now))).length } : {});
    const { rows: [saved] } = await client.query(`
        update facility_details set doctor_in = $2, note = $3, version = version + 1, is_sample = false,
            updated_at = $4, updated_by = $5
        where facility = $1 returning *`, [facility, doctorIn, note, now, userId]);
    await addToLog(client, userId, facility, null, now,
        { doctorIn: row.doctor_in, note: row.note, ...countsOf(doctors) }, { doctorIn, note, ...countsOf(savedDoctors) });
    return detailsView(saved, savedDoctors, now);
}
