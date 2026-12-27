// "npm run beta": starts the database, the API and the website on this computer. Ctrl+C stops all of them.
// Add --api-only to leave the website out.
import { connect } from "node:net";
import { API_PORT, DATA_FOLDER, POSTGRES_PORT, WEBSITE_FOLDER, WEBSITE_PORT } from "./beta-settings.js";
import { createPool, refusePowerfulRole } from "./db.js";
import { openLocalPostgres } from "./local-postgres.js";
import { seedAccounts, seedOpenDesk, seedSamples } from "./seed.js";
import { closeServer, createApi, listen } from "./server.js";
import { startWebsite } from "./website.js";

// The website's demo clock starts at 10:10 AM, so the beta matches it. Set to 0 to use the real time.
process.env.OROCARE_DEMO_CLOCK ??= "1";

const withWebsite = !process.argv.includes("--api-only");
const cleanups = []; // run in reverse order
let stopping = false;

async function stopAll(exitCode) {
    if (stopping) return;
    stopping = true;
    if (!cleanups.length) process.exit(exitCode); // nothing was started yet
    console.log("Stopping...");
    for (const cleanup of cleanups.reverse()) {
        await cleanup().catch((error) => console.error(`While stopping: ${error.message}`));
    }
    console.log("Stopped. Your data is saved.");
    process.exit(exitCode);
}

const answers = (host, port) =>
    new Promise((resolve) => {
        const socket = connect({ host, port });
        const done = (result) => {
            socket.destroy();
            resolve(result);
        };
        socket.setTimeout(1000, () => done(false));
        socket.once("connect", () => done(true));
        socket.once("error", () => done(false));
    });

async function requireFreePort(port, name) {
    if ((await answers("127.0.0.1", port)) || (await answers("::1", port))) {
        throw new Error(`Port ${port} (${name}) is already in use. Is the beta already running in another window? Close it first.`);
    }
}

async function start() {
    await requireFreePort(API_PORT, "the API");
    if (withWebsite) await requireFreePort(WEBSITE_PORT, "the website");

    const postgres = await openLocalPostgres({ folder: DATA_FOLDER, port: POSTGRES_PORT });
    await postgres.stop(); // left behind if the window was closed instead of using Ctrl+C
    await requireFreePort(POSTGRES_PORT, "the database");
    console.log("Starting the database. The first time takes a little longer.");
    cleanups.push(postgres.stop);
    await postgres.start();
    await postgres.prepare();
    await postgres.withOwner(async (client) => {
        await seedAccounts(client);
        await seedOpenDesk(client);
        await seedSamples(client);
    });

    const pool = createPool(postgres.appConfig);
    cleanups.push(() => pool.end());
    await refusePowerfulRole(pool);
    const server = createApi({
        pool, geminiKey: process.env.GEMINI_API_KEY, demoClock: process.env.OROCARE_DEMO_CLOCK === "1",
        openDesk: true, // only here: this API answers this computer only
    });
    await listen(server, API_PORT);
    cleanups.push(() => closeServer(server));
    console.log(`API ready: http://127.0.0.1:${API_PORT}/api/status`);

    if (withWebsite) {
        const website = startWebsite(WEBSITE_FOLDER, WEBSITE_PORT);
        cleanups.push(website.stop);
        website.ended.then(() => stopAll(1));
    }
    console.log("Beta only: sample data and pretend accounts (backend/src/beta-accounts.js). Press Ctrl+C to stop.");
}

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"]) process.on(signal, () => stopAll(0));

try {
    await start();
} catch (error) {
    console.error(error.message);
    await stopAll(1);
}
