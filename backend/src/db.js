// Talks to Postgres as the limited orocare_app role.
import pg from "pg";

export function createPool(config) {
    const pool = new pg.Pool({
        max: 10,
        connectionTimeoutMillis: 5000,
        statement_timeout: 10000,
        ...config,
    });
    // Without this, losing an unused connection would crash the whole API
    pool.on("error", (error) => console.error(`Database connection lost: ${error.message}`));
    return pool;
}

// Runs the work in one transaction as the signed-in person. The database's own rules check who that is.
export async function asUser(pool, userId, work) {
    const client = await pool.connect();
    let broken = false;
    try {
        await client.query("begin");
        // "true" makes it end with this transaction, so it can never leak into another person's request
        await client.query("select set_config('app.user_id', $1, true)", [userId]);
        const result = await work(client);
        await client.query("commit");
        return result;
    } catch (error) {
        await client.query("rollback").catch(() => (broken = true));
        throw error;
    } finally {
        client.release(broken);
    }
}

// The rules in 002_security.sql do not apply to these powerful roles, so the API must never use one
export async function refusePowerfulRole(pool) {
    const { rows } = await pool.query(
        "select rolsuper or rolbypassrls as powerful from pg_roles where rolname = current_user"
    );
    if (rows[0].powerful) throw new Error("The API must connect as orocare_app, not as a database administrator.");
}
