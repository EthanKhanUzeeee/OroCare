// A real, temporary Postgres and API for the tests, with a clock the tests can move
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { createPool } from "../src/db.js";
import { openLocalPostgres } from "../src/local-postgres.js";
import { hashPassword } from "../src/passwords.js";
import { closeServer, createApi, listen } from "../src/server.js";

export const PASSWORD = "test-only-password";

const freePort = () =>
    new Promise((resolve) => {
        const probe = createServer().listen(0, "127.0.0.1", () => {
            const { port } = probe.address();
            probe.close(() => resolve(port));
        });
    });

export async function startDatabase() {
    const folder = await mkdtemp(path.join(tmpdir(), "orocare-test-"));
    // fsync=off is faster and safe here, because this database is thrown away
    const postgres = await openLocalPostgres({ folder, port: await freePort(), flags: ["-c", "fsync=off"] });
    await postgres.start();
    const added = await postgres.prepare();
    const pool = createPool(postgres.appConfig);
    return {
        pool, postgres, added,
        owner: (sql, values) => postgres.withOwner((client) => client.query(sql, values)),
        stop: async () => {
            await pool.end();
            await postgres.stop();
            await rm(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
        },
    };
}

let hash;
// memberships: { jrbgh: "manager", ... }
export async function addPerson(owner, name, memberships) {
    hash ??= await hashPassword(PASSWORD);
    const email = `${name.toLowerCase()}@orocare.test`;
    const { rows: [{ id }] } = await owner(
        "insert into staff_users (email, name, password_hash) values ($1, $2, $3) returning id", [email, name, hash]
    );
    for (const [facility, role] of Object.entries(memberships)) {
        await owner("insert into staff_members (user_id, facility, role) values ($1, $2, $3)", [id, facility, role]);
    }
    return { id, email, name };
}

// 25 Dec 2026, 10:00 AM in Cagayan de Oro
export const MORNING = "2026-12-25T02:00:00.000Z";

export async function startApi(pool, options = {}) {
    const clock = { now: new Date(MORNING) };
    const server = createApi({ pool, now: () => new Date(clock.now), ...options });
    const port = await listen(server, 0);
    const base = `http://127.0.0.1:${port}`;

    // send("PUT", "/api/desk/service", body, { cookie }) -> { status, body, cookie, headers }
    async function send(method, url, body, { cookie, headers = {}, raw } = {}) {
        const sent = { ...(method === "GET" ? {} : { "Content-Type": "application/json", Origin: base }), ...headers };
        if (cookie) sent.Cookie = cookie;
        const response = await fetch(base + url, {
            method,
            headers: Object.fromEntries(Object.entries(sent).filter(([, value]) => value !== null)),
            body: method === "GET" ? undefined : raw ?? JSON.stringify(body),
        });
        const setCookie = response.headers.get("set-cookie");
        return {
            status: response.status, body: await response.json(), headers: response.headers,
            setCookie, cookie: setCookie?.split(";")[0],
        };
    }
    async function signIn(person) {
        const result = await send("POST", "/api/login", { email: person.email, password: PASSWORD });
        if (result.status !== 200) throw new Error(`Test sign-in failed: ${result.body.error}`);
        return result.cookie;
    }
    return {
        base, port, clock, send, signIn,
        later: (minutes) => (clock.now = new Date(clock.now.getTime() + minutes * 60000)),
        stop: () => closeServer(server),
    };
}
