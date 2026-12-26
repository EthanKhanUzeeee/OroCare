// Reads the settings that "neon deploy" saved in the project folder. A hosting service sets its own, and those win.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const FILES = [".env.local", ".env"].map((name) => fileURLToPath(new URL(`../../${name}`, import.meta.url)));

export function loadNeonEnv() {
    FILES.filter((file) => existsSync(file)).forEach((file) => process.loadEnvFile(file));
}

// The direct address. Table changes and the start lock do not work through Neon's pooled one.
// "verify-full" checks that the server really is Neon. The driver plans to make "require" weaker than that.
export const ownerAddress = () =>
    (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL)?.replace("sslmode=require", "sslmode=verify-full");
