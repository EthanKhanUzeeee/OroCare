import { defineConfig } from "vite";

// While developing, /api goes to a backend on this computer. See ../API.md. Change the address here if yours is different. The browser sees one address, so the staff session cookie just works.
// The Host header is kept as it came, because the backend checks where a request was sent from.
const proxy = { "/api": { target: "http://127.0.0.1:8787", changeOrigin: false } };

export default defineConfig({ server: { proxy }, preview: { proxy } });
