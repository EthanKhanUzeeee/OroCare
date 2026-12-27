// Fills the database with sample statuses and pretend accounts. Refuses another computer unless online.js asks for it.
import { randomBytes } from "node:crypto";
import { BETA_ACCOUNTS, OPEN_DESK } from "./beta-accounts.js";
import { hashPassword, verifyPassword } from "./passwords.js";
import { levelFor, manilaMidnight } from "./rules.js";
import { SAMPLE_FACILITIES } from "./sample-data.js";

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

    await client.query("begin");
    try {
        for (const [facility, { doctorIn, note, services }] of Object.entries(SAMPLE_FACILITIES)) {
            await client.query(`
                update facility_details set doctor_in = $3, note = $4, updated_at = $5, updated_by = null,
                    is_sample = true, version = version + 1
                where ${mayReplace} and facility = $2`, [all, facility, doctorIn, note, ago(15)]);
            for (const [service, { today, waiting, minutes, cutoff }] of Object.entries(services)) {
                const range = ranges.find((r) => r.code === facility && r.service === service);
                const at = ago(minutes);
                const state = today === "scheduled" ? null : today;
                const crowd = waiting === null ? "Unknown" : levelFor(waiting, range);
                await client.query(`
                    update service_status set today_state = $4, today_at = $5, crowd = $6, crowd_at = $7, waiting = $8,
                        cutoff = $9, updated_at = $10, updated_by = null, is_sample = true, version = version + 1
                    where ${mayReplace} and facility = $2 and service = $3`,
                [all, facility, service, state, state && at, crowd, waiting === null ? null : at, waiting, cutoff, at]);
            }
        }
        await client.query("commit");
    } catch (error) {
        await client.query("rollback");
        throw error;
    }
}

// The person behind the beta's hospital picker: staff at every facility. Nobody knows the password, because none is needed.
export async function seedOpenDesk(client) {
    requireThisComputer(client);
    const password = await hashPassword(randomBytes(32).toString("base64url"));
    await client.query(`
        insert into staff_users (email, name, password_hash) values ($1, $2, $3)
        on conflict (lower(email)) do nothing`, [OPEN_DESK.email, OPEN_DESK.name, password]);
    await client.query(`
        insert into staff_members (user_id, facility, role)
        select u.id, f.code, 'staff' from staff_users u cross join facilities f where u.email = $1
        on conflict (user_id, facility) do nothing`, [OPEN_DESK.email]);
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
