// Serves the built website (orocare-frontend/dist) from the same address as the API, so the sign-in cookie just works.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const TYPES = {
    ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
    ".webp": "image/webp", ".avif": "image/avif",
};

// The build puts a new name on every changed file in assets/, so those can be kept for a year
const cacheFor = (address) =>
    address.startsWith("/assets/") ? "public, max-age=31536000, immutable" : address === "/" ? "no-cache" : "public, max-age=86400";

// Reads every file once, at the start. Only these exact addresses can be opened, so no other file on the server can leak.
export function readWebsite(folder) {
    if (!existsSync(path.join(folder, "index.html"))) {
        throw new Error("The website is not built yet. Run npm run build in the orocare-frontend folder.");
    }
    const files = new Map();
    for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
        const type = TYPES[path.extname(entry.name)];
        if (!entry.isFile() || !type) continue;
        const file = path.join(entry.parentPath, entry.name);
        const address = `/${path.relative(folder, file).split(path.sep).join("/")}`;
        files.set(address === "/index.html" ? "/" : address, { type, body: readFileSync(file) });
    }

    return function serve(req, res) {
        const address = req.url.split("?")[0];
        const file = files.get(address);
        const isRead = req.method === "GET" || req.method === "HEAD";
        const status = !isRead ? 405 : file ? 200 : 404;
        const body = status === 200 ? file.body : Buffer.from(status === 404 ? "Page not found." : "Method not allowed.");
        res.writeHead(status, {
            "Content-Type": status === 200 ? file.type : "text/plain; charset=utf-8",
            "Content-Length": body.length,
            "Cache-Control": status === 200 ? cacheFor(address) : "no-store",
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
            "Referrer-Policy": "strict-origin-when-cross-origin",
            ...(status === 405 && { Allow: "GET, HEAD" }),
        });
        res.end(req.method === "HEAD" ? undefined : body);
    };
}
