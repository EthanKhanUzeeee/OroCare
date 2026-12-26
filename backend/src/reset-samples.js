// "npm run reset-samples": gives the sample rows fresh times. Add -- --all to replace what staff saved too.
// Add --online to change the Neon database in .env.local instead of the one on this computer.
import pg from "pg";
import { DATA_FOLDER, POSTGRES_PORT } from "./beta-settings.js";
import { openLocalPostgres } from "./local-postgres.js";
import { loadNeonEnv, ownerAddress } from "./neon-env.js";
import { seedSamples } from "./seed.js";

const all = process.argv.includes("--all");
const online = process.argv.includes("--online");

async function resetOnline() {
    loadNeonEnv();
    if (!ownerAddress()) throw new Error("No online database is set. Run neon deploy in the project folder first.");
    const client = new pg.Client({ connectionString: ownerAddress(), connectionTimeoutMillis: 15000 });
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
    await (online ? resetOnline() : resetLocal());
    console.log(online ? "Online demo database:" : "This computer:", all ? "Every status is sample data again." : "Sample statuses have fresh times. Statuses saved by staff were kept.");
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
