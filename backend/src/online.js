// Runs OroCare on a hosting service: brings the database up to date, then serves the website and the API together.
import { createHmac } from "node:crypto";
import pg from "pg";
import { createPool, refusePowerfulRole } from "./db.js";
import { allowAppLogin, migrate } from "./migrate.js";
import { seedAccounts, seedSamples } from "./seed.js";
import { closeServer, createApi, listen } from "./server.js";
import { newPassword } from "./validate.js";
import { readWebsite } from "./website-files.js";

const SAMPLES_EVERY = 15 * 60 * 1000;
const START_LOCK = 20261226; // any fixed number, so two starts never change the tables at the same time

function readAddress(databaseUrl) {
    let address;
    try {
        address = new URL(databaseUrl);
    } catch {
        throw new Error("DATABASE_URL is missing or is not a Postgres address.");
    }
    if (!/^postgres(ql)?:$/.test(address.protocol) || !address.password) {
        throw new Error("DATABASE_URL must start with postgresql:// and include the password.");
    }
    if (address.hostname.split(".")[0].endsWith("-pooler")) {
        throw new Error("Use the direct database address, not the pooled one. In Neon, turn off \"Connection pooling\" and copy it again.");
    }
    return address;
}

async function withOwner(databaseUrl, work) {
    const client = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 15000 });
    client.on("error", (error) => console.error(`Database connection lost: ${error.message}`));
    await client.connect();
    try {
        await client.query("select pg_advisory_lock($1)", [START_LOCK]);
        return await work(client);
    } finally {
        await client.end();
    }
}

// databaseUrl: the database owner. It is used only to prepare the database. Requests use the limited orocare_app.
// demo: sample statuses, refreshed every 15 minutes, and the 10:10 AM cutoff clock.
// staffPassword: adds the pretend staff accounts with this password. Their usual passwords are public, so never those.
export async function startOnline({ databaseUrl, websiteFolder, port, host, demo = false, staffPassword, geminiKey }) {
    const address = readAddress(databaseUrl);
    if (staffPassword && !demo) throw new Error("DEMO_STAFF_PASSWORD needs OROCARE_DEMO=1. Pretend accounts are only for a demo.");
    if (staffPassword) newPassword(staffPassword);
    const website = readWebsite(websiteFolder);

    // Made from the owner's password, so there is no second secret to keep, and two sites can share a database
    const appPassword = createHmac("sha256", decodeURIComponent(address.password)).update("orocare_app").digest("hex");
    const refreshSamples = () => withOwner(databaseUrl, (client) => seedSamples(client, { online: true }));

    await withOwner(databaseUrl, async (client) => {
        await migrate(client);
        await allowAppLogin(client, appPassword);
        if (staffPassword) await seedAccounts(client, { password: staffPassword });
    });
    if (demo) await refreshSamples();

    const app = new URL(address);
    app.username = "orocare_app";
    app.password = appPassword;
    const pool = createPool({ connectionString: app.href });
    try {
        await refusePowerfulRole(pool);
        const server = createApi({ pool, geminiKey, demoClock: demo, website });
        // Longer than the host's own proxy keeps a connection, or some visitors would see an error page
        server.keepAliveTimeout = 120000;
        const usedPort = await listen(server, port, host);
        // "In a Rush" only counts levels from the last hour, and "confirmed today" ends at midnight
        const timer = demo && setInterval(() => {
            refreshSamples().catch((error) => console.error(`Sample data not refreshed: ${error.message}`));
        }, SAMPLES_EVERY);
        return {
            port: usedPort,
            async stop() {
                clearInterval(timer);
                await closeServer(server);
                await pool.end();
            },
        };
    } catch (error) {
        await pool.end();
        throw error;
    }
}