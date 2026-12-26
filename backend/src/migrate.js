// Applies the numbered files in sql/ that this database does not have yet, in order.
import { readdir, readFile } from "node:fs/promises";

const SQL_FOLDER = new URL("../../sql/", import.meta.url);

// client must be connected as the database owner
export async function migrate(client) {
    await client.query(`create table if not exists schema_migrations (
        name text primary key,
        applied_at timestamptz not null default now()
    )`);
    const done = new Set((await client.query("select name from schema_migrations")).rows.map((row) => row.name));
    const files = (await readdir(SQL_FOLDER)).filter((name) => /^\d{3}_.+\.sql$/.test(name)).sort();
    const added = [];
    for (const name of files.filter((file) => !done.has(file))) {
        const sql = await readFile(new URL(name, SQL_FOLDER), "utf8");
        await client.query("begin");
        try {
            await client.query(sql);
            await client.query("insert into schema_migrations (name) values ($1)", [name]);
            await client.query("commit");
        } catch (error) {
            await client.query("rollback");
            throw new Error(`${name} failed and was undone: ${error.message}`, { cause: error });
        }
        added.push(name);
    }
    return added;
}

// The password is set here and not in sql/, so it never ends up in a shared file
export async function allowAppLogin(client, password) {
    await client.query(`alter role orocare_app login password ${client.escapeLiteral(password)}`);
}
