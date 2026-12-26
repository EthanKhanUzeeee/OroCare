// Starts the website next to the API
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

export function startWebsite(folder, port) {
    // Same as "npx vite", but run directly: npx adds two extra programs that are hard to stop on Windows
    const vite = path.join(folder, "node_modules", "vite", "bin", "vite.js");
    if (!existsSync(vite)) throw new Error("The website is not installed yet. Run npm install in the orocare-frontend folder.");
    const child = spawn(process.execPath, [vite, "--port", String(port), "--strictPort"], { cwd: folder, stdio: "inherit" });
    const ended = new Promise((resolve) => {
        child.once("exit", resolve);
        child.once("error", resolve);
    });
    return {
        ended,
        stop: () => {
            child.kill();
            return ended;
        },
    };
}
