// Fills the database with sample statuses and pretend accounts. Refuses another computer unless online.js asks for it.
import { BETA_ACCOUNTS } from "./beta-accounts.js";
import { hashPassword, verifyPassword } from "./passwords.js";
import { levelFor, manilaMidnight } from "./rules.js";
import { SAMPLE_FACILITIES, sampleDoctors } from "./sample-data.js";

function requireThisComputer(client) {
    if (!["127.0.0.1", "::1", "localhost"].includes(client.host)) {
        throw new Error("Sample data and beta accounts are only for a database on this computer.");
    }
}

// Refreshes the sample rows. Rows saved by staff are left alone unless all is true.
export async function seedSamples(client, { now = new Date(), all = false, online = false } = {}) {
    if (!online) requireThisComputer(client);
    const { rows: ranges } = await client.query(`
        select f.code, r.service, coalesce(own.busy_from, r.busy_from) as "busyFrom",
            coalesce(own.very_busy_from, r.very_busy_from) as "veryBusyFrom"
        from facilities f join crowd_ranges r on r.kind = f.kind
        left join facility_crowd_ranges own on own.facility = f.code and own.service = r.service`);
    // Just after midnight, "20 minutes ago" would be yesterday and show as not confirmed
    const ago = (minutes) => new Date(Math.max(now.getTime() - minutes * 60000, manilaMidnight(now).getTime()));
    const mayReplace = "($1 or is_sample or updated_by is null)";
    // Fresh times on a sample row are not a change by a person. A new version would refuse the next save on an open Staff Desk.
    const nextVersion = "case when is_sample then version else version + 1 end";

    await client.query("begin");
    try {
        for (const [facility, { doctorIn, note, services }] of Object.entries(SAMPLE_FACILITIES)) {
            await client.query(`
                update facility_details set doctor_in = $3, note = $4, updated_at = $5, updated_by = null,
                    is_sample = true, version = ${nextVersion}
                where ${mayReplace} and facility = $2`, [all, facility, doctorIn, note, ago(15)]);
            // Placeholder names are added only where no real doctor is listed, and marked only while the details are a sample
            for (const doctor of sampleDoctors(facility)) {
                await client.query(`
                    insert into service_doctors (facility, service, name, specialty, place, is_sample)
                    select $1, $2, $3, $4, $5, true
                    where not exists (select from service_doctors where facility = $1 and not is_sample)
                    on conflict (facility, service, name) do nothing`,
                [facility, doctor.service, doctor.name, doctor.specialty, doctor.place]);
                await client.query(`
                    update service_doctors d set in_today = $4::text <> 'out', on_break = coalesce($4 = 'break', false), note = $6,
                        marked_at = $5, marked_by = null
                    from facility_details f where f.facility = d.facility and f.is_sample and d.is_sample
                        and d.facility = $1 and d.service = $2 and d.name = $3`,
                [facility, doctor.service, doctor.name, doctor.state, doctor.state === null ? null : ago(15), doctor.note]);
            }
            for (const [service, { today, waiting, minutes, cutoff, reason = "" }] of Object.entries(services)) {
                const range = ranges.find((r) => r.code === facility && r.service === service);
                const at = ago(minutes);
                const state = today === "scheduled" ? null : today;
                const crowd = waiting === null ? "Unknown" : levelFor(waiting, range);
                await client.query(`
                    update service_status set today_state = $4, today_at = $5, crowd = $6, crowd_at = $7, waiting = $8,
                        cutoff = $9, reason = $11, updated_at = $10, updated_by = null, is_sample = true, version = ${nextVersion}
                    where ${mayReplace} and facility = $2 and service = $3`,
                [all, facility, service, state, state && at, crowd, waiting === null ? null : at, waiting, cutoff, at, reason]);
            }
        }
        await client.query("commit");
    } catch (error) {
        await client.query("rollback");
        throw error;
    }
}

// Adds missing accounts only, so a changed password or a disabled account stays that way.
// password: replaces the usual ones, which anyone can read in beta-accounts.js. A database online must have it.
// It also replaces the password of accounts that exist already, so the one in the settings always works.
export async function seedAccounts(client, { password: privatePassword } = {}) {
    if (!privatePassword) requireThisComputer(client);
    for (const { facility, role, name, email, password } of BETA_ACCOUNTS) {
        const { rows: [known] } = await client.query(
            "select id, password_hash as hash from staff_users where lower(email) = lower($1)", [email]);
        if (known) {
            if (privatePassword && !(await verifyPassword(privatePassword, known.hash))) {
                await client.query("update staff_users set password_hash = $2 where id = $1", [known.id, await hashPassword(privatePassword)]);
            }
            continue;
        }
        await client.query(`
            with added as (insert into staff_users (email, name, password_hash) values ($1, $2, $3) returning id)
            insert into staff_members (user_id, facility, role) select id, $4, $5 from added`,
        [email, name, await hashPassword(privatePassword ?? password), facility, role]);
    }
}
