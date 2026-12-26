// "npm run reset-samples": gives the sample rows fresh times. Add -- --all to replace what staff saved too.
// With DATABASE_URL set, it changes that online demo database instead of the one on this computer.
import { DATA_FOLDER, POSTGRES_PORT } from "./beta-settings.js";
import pg from "pg";
import { openLocalPostgres } from "./local-postgres.js";
import { seedSamples } from "./seed.js";

const all = process.argv.includes("--all");

async function resetOnline(databaseUrl) {
    const client = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 15000 });
    await client.connect();
    try {
        await seedSamples(client, { all, online: true });
    } finally {
        await client.end();
    }
}

async function resetLocal() {
    const postgres = await openLocalPostgres({ folder: DATA_FOLDER, port: POSTGRES_PORT });
    // Works while the beta is running, and also when it is not
    const wasRunning = await postgres.isRunning();
    try {
        if (!wasRunning) await postgres.start();
        await postgres.prepare();
        await postgres.withOwner((client) => seedSamples(client, { all }));
    } finally {
        if (!wasRunning) await postgres.stop();
    }
}

try {
    const { DATABASE_URL } = process.env;
    await (DATABASE_URL ? resetOnline(DATABASE_URL) : resetLocal());
    console.log(DATABASE_URL ? "Online demo database:" : "This computer:", all ? "Every status is sample data again." : "Sample statuses have fresh times. Statuses saved by staff were kept.");
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
