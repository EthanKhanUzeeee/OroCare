// "npm start": what the hosting service runs. Settings come from the environment. See DEPLOY.md.
import { fileURLToPath } from "node:url";
import { startOnline } from "./online.js";

const { DATABASE_URL, PORT = "10000", HOST = "0.0.0.0", OROCARE_DEMO, DEMO_STAFF_PASSWORD, GEMINI_API_KEY } = process.env;

try {
    const site = await startOnline({
        databaseUrl: DATABASE_URL,
        websiteFolder: fileURLToPath(new URL("../../orocare-frontend/dist/", import.meta.url)),
        port: Number(PORT),
        host: HOST,
        demo: OROCARE_DEMO === "1",
        staffPassword: DEMO_STAFF_PASSWORD,
        geminiKey: GEMINI_API_KEY,
    });
    console.log(`OroCare is running on port ${site.port}.`);
    const stop = () => site.stop().finally(() => process.exit(0));
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
} catch (error) {
    console.error(`OroCare could not start: ${error.message}`);
    process.exit(1);
}
