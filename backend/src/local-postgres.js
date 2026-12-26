// Runs a real Postgres on this computer only, for the beta and the tests. Nothing needs installing.
// embedded-postgres brings the programs. They are run from here because its own stop() force-kills Postgres.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import { allowAppLogin, migrate } from "./migrate.js";

const HOST = "127.0.0.1";
const DATABASE = "orocare";
const OWNER = "postgres";
const APP = "orocare_app";

function run(program, args) {
    return new Promise((resolve, reject) => {
        // Postgres keeps any output pipe open after pg_ctl ends, so output is ignored and "exit" is used
        const child = spawn(program, args, { stdio: "ignore", windowsHide: true });
        child.on("error", reject);
        child.on("exit", resolve);
    });
}

async function findPrograms() {
    const system = process.platform === "win32" ? "windows" : process.platform;
    try {
        return await import(`@embedded-postgres/${system}-${process.arch}`);
    } catch {
        throw new Error("Postgres is missing. Run npm install in the backend folder first.");
    }
}

// Random passwords, made once and kept beside the data
async function readSecrets(folder, hasData) {
    const file = path.join(folder, "secrets.json");
    if (existsSync(file)) return JSON.parse(await readFile(file, "utf8"));
    if (hasData) throw new Error(`${file} is missing, so the saved database cannot be opened.`);
    const secrets = { owner: randomBytes(24).toString("hex"), app: randomBytes(24).toString("hex") };
    await writeFile(file, JSON.stringify(secrets), { mode: 0o600 });
    return secrets;
}

// flags: extra Postgres settings, such as ["-c", "fsync=off"]
export async function openLocalPostgres({ folder, port, flags = [] }) {
    const { initdb, pg_ctl: control } = await findPrograms();
    const data = path.join(folder, "postgres");
    const log = path.join(folder, "postgres.log");
    await mkdir(folder, { recursive: true });
    const hasData = existsSync(path.join(data, "PG_VERSION"));
    const secrets = await readSecrets(folder, hasData);

    const ownerConfig = (database = DATABASE) =>
        ({ host: HOST, port, database, user: OWNER, password: secrets.owner });

    async function withOwner(work, database) {
        const client = new pg.Client(ownerConfig(database));
        await client.connect();
        try {
            return await work(client);
        } finally {
            await client.end();
        }
    }

    async function createCluster() {
        // Made under another name first, so being stopped halfway never leaves a broken database behind
        const unfinished = path.join(folder, "postgres-unfinished");
        const passwordFile = path.join(folder, "new-password.tmp");
        await rm(unfinished, { recursive: true, force: true });
        await writeFile(passwordFile, secrets.owner, { mode: 0o600 });
        try {
            const code = await run(initdb, [
                "-D", unfinished, "-U", OWNER, `--pwfile=${passwordFile}`, "--auth=scram-sha-256", "--encoding=UTF8", "--locale=C",
            ]);
            if (code !== 0) throw new Error("Postgres could not create its data folder.");
        } finally {
            await rm(passwordFile, { force: true });
        }
        await rename(unfinished, data);
    }

    const isRunning = async () => (await run(control, ["status", "-D", data])) === 0;
    const stop = async () => {
        if (await isRunning()) await run(control, ["stop", "-D", data, "-m", "fast", "-w", "-t", "30"]);
    };

    async function start() {
        if (!hasData) await createCluster();
        const options = ["-p", port, "-c", `listen_addresses=${HOST}`, ...flags].join(" ");
        const code = await run(control, ["start", "-D", data, "-l", log, "-w", "-t", "60", "-o", options]);
        if (code !== 0) throw new Error(`Postgres could not start. See ${log}`);
    }

    // Creates the database if needed and brings its tables up to date
    async function prepare() {
        await withOwner(async (client) => {
            const { rowCount } = await client.query("select from pg_database where datname = $1", [DATABASE]);
            if (!rowCount) await client.query(`create database ${DATABASE}`);
        }, "postgres");
        return withOwner(async (client) => {
            const added = await migrate(client);
            await allowAppLogin(client, secrets.app);
            return added;
        });
    }

    return {
        start, stop, isRunning, prepare, withOwner,
        appConfig: { host: HOST, port, database: DATABASE, user: APP, password: secrets.app },
    };
}
