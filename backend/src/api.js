// Runs only the API, against a Postgres that already exists and has been migrated.
// Settings come from the environment: DATABASE_URL (as orocare_app), PORT, HOST, ALLOWED_ORIGINS, GEMINI_API_KEY.
// OROCARE_DEMO_CLOCK=1 is for the beta only.
import { createPool, refusePowerfulRole } from "./db.js";
import { closeServer, createApi, listen } from "./server.js";

const { DATABASE_URL, PORT = "8787", HOST = "127.0.0.1", ALLOWED_ORIGINS = "", GEMINI_API_KEY, OROCARE_DEMO_CLOCK } = process.env;

try {
    if (!DATABASE_URL) throw new Error("Set DATABASE_URL first. To try OroCare on your own computer, use: npm run beta");
    const pool = createPool({ connectionString: DATABASE_URL });
    await refusePowerfulRole(pool);
    const server = createApi({
        pool,
        geminiKey: GEMINI_API_KEY,
        demoClock: OROCARE_DEMO_CLOCK === "1",
        allowedOrigins: ALLOWED_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean),
    });
    console.log(`OroCare API is on http://${HOST}:${await listen(server, Number(PORT), HOST)}`);
    const stop = async () => {
        await closeServer(server);
        await pool.end();
        process.exit(0);
    };
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
} catch (error) {
    console.error(error.message);
    process.exit(1);
}
