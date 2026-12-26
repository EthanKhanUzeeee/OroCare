// Server side of the shift handoff. The Gemini key is used only here and is never sent to the browser.
// Used by api/handoff.js (Vercel) and vite.config.js (your own computer).
import { createHash, timingSafeEqual } from "node:crypto";

const MODEL = "gemini-4-hydrogen";
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const GEMINI_TIMEOUT = 25000;
const WAIT_BETWEEN_CALLS = 15000;
const WAIT_AFTER_LIMIT = 60000;
const MAX_WRONG_CODES = 10; // per minute
const MIN_CODE_LENGTH = 16;
const MAX_BODY_BYTES = 8000;
const MAX_DESKS = 7;
const MAX_CHANGES = 5;
const MAX_NOTE_LENGTH = 220;
const EXPIRES_AFTER = 120; // minutes
const CROWD = ["Not Busy", "Busy", "Very Busy", "Unknown"];

const INSTRUCTIONS = `Prepare a shift handoff for registration staff using only this data.
Rank every desk exactly once in the order the incoming clerk should review it. Weigh together missing or
expired reports, recent crowd changes, and registration deadlines.
Put desks with registrationClosed last. Write one short English sentence per desk (under 150 characters)
explaining what changed or deserves attention. If nothing stands out, say what to monitor. Use specific
evidence from that desk. "Not Busy" means a short line. The current crowd level overrides past changes.
minutesSinceUpdate is null when staff have not updated the desk yet.
Never infer causes, wait times, capacity, future conditions or patient needs. No medical advice.
Do not repeat desk numbers, include links or use markdown. The app adds names, times and controls.`;

const reply = (status, body) => ({ status, body });
const fail = (status, error) => reply(status, { error });

const isWhole = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const hasOnly = (value, keys) =>
    value !== null && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));

function isChange(change) {
    return hasOnly(change, ["minutesAgo", "fromCrowd", "crowd", "cutoffChanged"]) &&
        isWhole(change.minutesAgo, 0, 1e6) && CROWD.includes(change.fromCrowd) && CROWD.includes(change.crowd) &&
        typeof change.cutoffChanged === "boolean";
}

// Fixed words and numbers only, so names, notes or typed text can never reach Google by mistake
function isDesk(desk) {
    return hasOnly(desk, ["crowd", "minutesSinceUpdate", "minutesToCutoff", "changes"]) &&
        CROWD.includes(desk.crowd) &&
        (desk.minutesSinceUpdate === null || isWhole(desk.minutesSinceUpdate, 0, 1e6)) &&
        isWhole(desk.minutesToCutoff, -1440, 1440) &&
        Array.isArray(desk.changes) && desk.changes.length <= MAX_CHANGES && desk.changes.every(isChange);
}

function factsFor(desks) {
    return {
        desks: desks.map((desk, index) => ({
            desk: index + 1,
            crowd: desk.crowd,
            minutesSinceUpdate: desk.minutesSinceUpdate,
            reportExpired: desk.minutesSinceUpdate !== null && desk.minutesSinceUpdate >= EXPIRES_AFTER,
            registrationClosed: desk.minutesToCutoff <= 0,
            minutesToRegistrationCutoff: Math.max(0, desk.minutesToCutoff),
            recentChangesNewestFirst: desk.changes,
        })),
    };
}

function answerSchema(count) {
    return {
        type: "object",
        properties: {
            order: {
                type: "array",
                minItems: count,
                maxItems: count,
                items: {
                    type: "object",
                    properties: { desk: { type: "integer", minimum: 1, maximum: count }, brief: { type: "string" } },
                    required: ["desk", "brief"],
                },
            },
        },
        required: ["order"],
    };
}

// Throws unless every desk is there exactly once with a short, plain sentence
function readOrder(result, desks) {
    const output = result.steps.findLast((step) => step.type === "model_output");
    const text = output.content.filter((part) => part.type === "text").map((part) => part.text).join("");
    const { order } = JSON.parse(text);
    if (!Array.isArray(order) || order.length !== desks.length) throw new Error("Wrong number of desks");
    const seen = new Set();
    const clean = order.map(({ desk, brief }) => {
        const ok = isWhole(desk, 1, desks.length) && !seen.has(desk) && typeof brief === "string" && brief.trim() &&
            brief.length <= MAX_NOTE_LENGTH && !/[\p{Cc}<>]|https?:\/\//iu.test(brief);
        if (!ok) throw new Error("Unusable desk");
        seen.add(desk);
        return { desk, brief: brief.trim() };
    });
    // Closed desks go last even if the model forgot
    const isClosed = ({ desk }) => desks[desk - 1].minutesToCutoff <= 0;
    return [...clean.filter((row) => !isClosed(row)), ...clean.filter(isClosed)];
}

const digest = (text) => createHash("sha256").update(text).digest();
const sameText = (a, b) => typeof a === "string" && timingSafeEqual(digest(a), digest(b));

// The limits below are kept in memory, so on Vercel they are per running copy, not a hard total.
export function createHandoff({ apiKey, staffCode, fetchImpl = fetch, time = Date.now }) {
    const key = (apiKey || "").trim();
    const code = (staffCode || "").trim();
    let busy = false;
    let nextCall = 0;
    let wrongCodes = [];

    // On your own computer no code is needed. Anywhere else, no code set means the feature stays off.
    const isReady = (isLocal) => Boolean(key) && (isLocal || code.length >= MIN_CODE_LENGTH);

    async function askGemini(desks) {
        if (busy || time() < nextCall) return fail(429, "Please wait a moment before asking Gemini again.");
        busy = true;
        nextCall = time() + WAIT_BETWEEN_CALLS;
        try {
            const response = await fetchImpl(GEMINI_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-goog-api-key": key, "Api-Revision": "2026-05-20" },
                body: JSON.stringify({
                    model: MODEL,
                    store: false,
                    input: `${INSTRUCTIONS}\n${JSON.stringify(factsFor(desks))}`,
                    generation_config: { thinking_level: "low", max_output_tokens: 4096 },
                    response_format: { type: "text", mime_type: "application/json", schema: answerSchema(desks.length) },
                }),
                signal: AbortSignal.timeout(GEMINI_TIMEOUT),
                redirect: "error",
            });
            if (response.status === 429) {
                nextCall = time() + WAIT_AFTER_LIMIT;
                return fail(429, "Gemini reached its usage limit. Try again later.");
            }
            if ([400, 401, 403, 404].includes(response.status)) {
                return fail(503, "Gemini refused the request. Check the server's Gemini key.");
            }
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return reply(200, { order: readOrder(await response.json(), desks) });
        } catch {
            // The real error can hold request details, so it is never passed on
            return fail(502, "Gemini did not give a usable answer. Use the list below, or try again.");
        } finally {
            busy = false;
        }
    }

    return async function handle({ method, origin, host, contentType, body, isLocal }) {
        if (method === "GET") return reply(200, { ready: isReady(isLocal), needsCode: !isLocal });
        if (method !== "POST") return fail(405, "Method not allowed.");
        let originHost = null;
        try {
            originHost = new URL(origin).host;
        } catch {
            // Missing or broken origin. Refused below.
        }
        if (!host || originHost !== host) return fail(403, "This request came from another website.");
        if ((contentType || "").split(";")[0].trim().toLowerCase() !== "application/json") return fail(415, "JSON required.");
        if (!isReady(isLocal)) return fail(503, "Gemini is not set up on this site.");

        if (Buffer.byteLength(body) > MAX_BODY_BYTES) return fail(413, "Request too large.");
        let input;
        try {
            input = JSON.parse(body);
        } catch {
            return fail(400, "Request not understood.");
        }
        if (!hasOnly(input, ["code", "desks"])) return fail(400, "Request not understood.");

        if (!isLocal) {
            wrongCodes = wrongCodes.filter((at) => time() - at < 60000);
            if (wrongCodes.length >= MAX_WRONG_CODES) return fail(429, "Too many wrong codes. Wait a minute.");
            if (!sameText(input.code, code)) {
                wrongCodes.push(time());
                return fail(401, "Wrong staff code.");
            }
        }
        const { desks } = input;
        if (!Array.isArray(desks) || desks.length < 1 || desks.length > MAX_DESKS || !desks.every(isDesk)) {
            return fail(400, "Request not understood.");
        }
        return askGemini(desks);
    };
}

async function readBody(req) {
    // Vercel may have read the body already
    if (req.body !== undefined) return typeof req.body === "string" ? req.body : JSON.stringify(req.body);
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        chunks.push(chunk);
        size += chunk.length;
        if (size > MAX_BODY_BYTES) break;
    }
    return Buffer.concat(chunks).toString("utf8");
}

// Connects the function above to a normal Node request and response
export async function serveHandoff(handle, req, res, isLocal) {
    let answer;
    try {
        answer = await handle({
            method: req.method,
            origin: req.headers.origin,
            host: req.headers.host,
            contentType: req.headers["content-type"],
            body: req.method === "POST" ? await readBody(req) : "",
            isLocal,
        });
    } catch {
        answer = fail(400, "Request not understood.");
    }
    res.statusCode = answer.status;
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(answer.body));
}
