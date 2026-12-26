// Facility managers: seeing, adding, disabling and enabling their own staff.
// "client" is always inside a transaction started by asUser.
import { randomUUID } from "node:crypto";
import { requireMember } from "./auth.js";
import { HttpError } from "./http-error.js";
import { hashPassword } from "./passwords.js";

export async function requireManager(client, userId, facility) {
    const role = await requireMember(client, userId, facility);
    if (role !== "manager") throw new HttpError(403, "Only the facility manager can do this.");
}

export async function listStaff(client, userId, facility) {
    await requireManager(client, userId, facility);
    const { rows } = await client.query(`
        select u.id, u.name, u.email, m.role, m.active, m.created_at as "addedAt"
        from staff_members m join staff_users u on u.id = m.user_id
        where m.facility = $1
        order by m.role, m.active desc, lower(u.name), u.id`, [facility]);
    return { staff: rows.map((row) => ({ ...row, addedAt: row.addedAt.toISOString() })) };
}

export async function addStaff(client, userId, { facility, name, email, password }, now) {
    await requireManager(client, userId, facility);
    // Always done, so the answer takes as long whether or not the email already has an account
    const hash = await hashPassword(password);
    const { rows: [known] } = await client.query("select id from find_login($1)", [email]);
    const id = known?.id ?? randomUUID();
    try {
        if (!known) {
            await client.query(
                "insert into staff_users (id, email, name, password_hash, created_at) values ($1, $2, $3, $4, $5)",
                [id, email, name, hash, now]
            );
        }
        if (id === userId) throw new HttpError(409, "This person is already on the staff list.");
        await client.query(
            `insert into staff_members (user_id, facility, role, active, added_by, created_at)
            values ($1, $2, 'staff', true, $3, $4)`, [id, facility, userId, now]
        );
    } catch (error) {
        // 23505 is Postgres for "this already exists"
        if (error.code === "23505") throw new HttpError(409, "This person is already on the staff list.");
        throw error;
    }
    return listStaff(client, userId, facility);
}

export async function setStaffActive(client, userId, { facility, userId: targetId, active }) {
    await requireManager(client, userId, facility);
    const { rows: [target] } = await client.query(
        "select role from staff_members where user_id = $1 and facility = $2", [targetId, facility]
    );
    if (!target) throw new HttpError(404, "That person is not on this facility's staff list.");
    if (targetId === userId || target.role === "manager") {
        throw new HttpError(403, "A manager's access can only be changed by the project owner.");
    }
    await client.query(
        "update staff_members set active = $3 where user_id = $1 and facility = $2", [targetId, facility, active]
    );
    return listStaff(client, userId, facility);
}
