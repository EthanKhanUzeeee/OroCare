import { defineConfig } from "vite";

// The backend runs on this computer only. The browser sees one address, so the staff session cookie just works.
// The Host header is kept as it came, because the backend checks where a request was sent from.
const proxy = { "/api": { target: "http://127.0.0.1:8788", changeOrigin: false } };

export default defineConfig({ server: { proxy }, preview: { proxy } });
