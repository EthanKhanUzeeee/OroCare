// Signing in and out, sessions and changing a password.
import { createHash, randomBytes } from "node:crypto";
import { createAttemptLimit } from "./attempt-limit.js";
import { asUser } from "./db.js";
import { HttpError } from "./http-error.js";
import { hashPassword, verifyPassword } from "./passwords.js";

export const SESSION_SECONDS = 12 * 60 * 60;

const hashToken = (token) => createHash("sha256").update(token).digest("hex");

async function readUser(client, userId) {
    const { rows: [user] } = await client.query("select id, name, email from staff_users where id = $1", [userId]);
    const { rows: facilities } = await client.query(
        "select facility, role from staff_members where user_id = $1 and active order by facility", [userId]
    );
    return { ...user, facilities };
}

// Every desk and staff request calls this inside its own transaction, so a disabled person is stopped at once
export async function requireMember(client, userId, facility) {
    const { rows: [member] } = await client.query(
        "select role from staff_members where user_id = $1 and facility = $2 and active", [userId, facility]
    );
    if (!member) throw new HttpError(403, "You do not have access to this facility.");
    return member.role;
}

export function createAuth({ pool, now }) {
    const limit = createAttemptLimit(now);
    // Checked when the email is unknown, so that takes as long as a wrong password
    const decoy = hashPassword(randomBytes(16).toString("hex"));

    const findLogin = async (email) => (await pool.query("select * from find_login($1)", [email])).rows[0];

    async function login({ email, password }) {
        const key = email.trim().toLowerCase();
        limit.begin(key);
        const found = await findLogin(key);
        const matches = await verifyPassword(password, found?.password_hash ?? (await decoy));
        if (!found || !matches) throw new HttpError(401, "Wrong email or password.");
        limit.succeeded(key);
        return startSession(found.id);
    }

    // Signs in without a password. Only the beta's hospital picker uses this (openDesk in server.js).
    async function loginWithoutPassword(email) {
        const found = await findLogin(email);
        if (!found) throw new HttpError(404, "Not found.");
        return startSession(found.id);
    }

    async function startSession(userId) {
        const token = randomBytes(32).toString("base64url");
        const user = await asUser(pool, userId, async (client) => {
            const signedIn = await readUser(client, userId);
            if (!signedIn.facilities.length) {
                throw new HttpError(403, "This account has no active facility. Ask your facility manager.");
            }
            const time = now();
            await client.query("delete from staff_sessions where user_id = $1 and expires_at <= $2", [userId, time]);
            await client.query(
                "insert into staff_sessions (token_hash, user_id, created_at, expires_at) values ($1, $2, $3, $4)",
                [hashToken(token), userId, time, new Date(time.getTime() + SESSION_SECONDS * 1000)]
            );
            return signedIn;
        });
        return { token, user };
    }

    // The signed-in person's id, or null
    async function userIdFor(token) {
        if (!token) return null;
        const { rows } = await pool.query("select find_session($1, $2) as id", [hashToken(token), now()]);
        return rows[0].id;
    }

    async function me(token) {
        const userId = await userIdFor(token);
        const user = userId && (await asUser(pool, userId, (client) => readUser(client, userId)));
        // Someone disabled everywhere counts as signed out
        return user && user.facilities.length ? user : null;
    }

    async function logout(token) {
        const userId = await userIdFor(token);
        if (!userId) return;
        await asUser(pool, userId, (client) =>
            client.query("delete from staff_sessions where token_hash = $1", [hashToken(token)]));
    }

    async function changePassword(userId, token, { current, next }) {
        const key = `password change ${userId}`;
        limit.begin(key);
        const { email } = await asUser(pool, userId, (client) => readUser(client, userId));
        const { password_hash: stored } = await findLogin(email);
        if (!(await verifyPassword(current, stored))) throw new HttpError(400, "Your current password is not right.");
        limit.succeeded(key);
        const hash = await hashPassword(next);
        await asUser(pool, userId, async (client) => {
            await client.query("update staff_users set password_hash = $2 where id = $1", [userId, hash]);
            await client.query("delete from staff_sessions where user_id = $1 and token_hash <> $2", [userId, hashToken(token)]);
        });
    }

    return { login, loginWithoutPassword, logout, me, userIdFor, changePassword };
}
