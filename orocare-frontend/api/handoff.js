// Vercel runs this at /api/handoff. Set GEMINI_API_KEY and HANDOFF_STAFF_CODE in the Vercel project settings.
import { createHandoff, serveHandoff } from "../server/shift-handoff.js";

const handle = createHandoff({ apiKey: process.env.GEMINI_API_KEY, staffCode: process.env.HANDOFF_STAFF_CODE });

export default (req, res) => serveHandoff(handle, req, res, false);
