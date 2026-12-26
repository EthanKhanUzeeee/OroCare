// Shift handoff: asks Gemini which service the next clerk should check first.
// Based on orocare-frontend/server/shift-handoff.js, but the facts come from the database, never from the browser.
import { HttpError } from "./http-error.js";
import { crowdExpired, parseTime, todayOf } from "./rules.js";

const MODEL = "gemini-4-hydrogen";
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const GEMINI_TIMEOUT = 25000;
const WAIT_BETWEEN_CALLS = 15000;
const WAIT_AFTER_LIMIT = 60000;
const DRAFT_LASTS = 5 * 60000;
const MAX_NOTE_LENGTH = 220;

const INSTRUCTIONS = `Prepare a shift handoff for registration staff using only this data.
Rank every desk exactly once in the order the incoming clerk should review it. Weigh together missing or
expired reports, services not yet confirmed for today, recent crowd changes, and registration deadlines.
Put desks with registrationClosed last. Write one short English sentence per desk (under 150 characters)
explaining what changed or deserves attention. If nothing stands out, say what to monitor. Use specific
evidence from that desk. "Not Busy" means a short line. The current crowd level overrides past changes.
today is "confirmed" when staff said the service runs today, "unavailable" when it does not, and "scheduled"
when nobody has confirmed it yet. peopleWaiting is the number staff counted, or null when there is no current count.
minutesSinceUpdate is null when staff have not updated the desk yet.
minutesToRegistrationCutoff is null when the facility has not given a cutoff.
Never infer causes, wait times, capacity, future conditions or patient needs. No medical advice.
Do not repeat desk numbers, include links or use markdown. The app adds names, times and controls.`;

const isWhole = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const minutesBetween = (earlier, later) => Math.max(0, Math.floor((later - earlier) / 60000));

// Oldest update first, services never updated by staff before those, closed services last
// clockMinutes: minutes since midnight, compared with the cutoffs
function toDesks(rows, now, clockMinutes) {
    return rows
        .map((row) => {
            const left = row.cutoff === null ? null : parseTime(row.cutoff) - clockMinutes;
            const expired = crowdExpired(row, now);
            return {
                service: row.service,
                savedAt: row.is_sample ? null : row.updated_at,
                left,
                closed: left !== null && left <= 0,
                expired,
                today: todayOf(row, now),
                crowd: row.crowd,
                waiting: expired ? null : row.waiting,
                cutoff: row.cutoff,
                history: row.history,
            };
        })
        .sort((a, b) => a.closed - b.closed || (a.savedAt ?? 0) - (b.savedAt ?? 0) || (a.left ?? 1440) - (b.left ?? 1440));
}

// Changes whenever something a draft was based on changes. Minutes passing does not count.
const versionOf = (desks) =>
    JSON.stringify(desks
        .map((d) => [d.service, d.today, d.crowd, d.waiting, d.cutoff, d.savedAt, d.closed, d.expired]).sort());

// Fixed words and numbers only. Facility, service and staff names and notes never go to Google.
function factsFor(desks, now) {
    return {
        desks: desks.map((desk, index) => ({
            desk: index + 1,
            today: desk.today,
            crowd: desk.crowd,
            peopleWaiting: desk.waiting,
            minutesSinceUpdate: desk.savedAt === null ? null : minutesBetween(desk.savedAt, now),
            reportExpired: desk.expired,
            registrationClosed: desk.closed,
            minutesToRegistrationCutoff: desk.left === null ? null : Math.max(0, desk.left),
            recentChangesNewestFirst: desk.history.map(({ at, before, after }) => ({
                minutesAgo: minutesBetween(at, now),
                fromCrowd: before.crowd,
                crowd: after.crowd,
                cutoffChanged: before.cutoff !== after.cutoff,
            })),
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
        return { service: desks[desk - 1].service, closed: desks[desk - 1].closed, brief: brief.trim() };
    });
    // Closed desks go last even if the model forgot
    return [...clean.filter((row) => !row.closed), ...clean.filter((row) => row.closed)]
        .map(({ service, brief }) => ({ service, brief }));
}

// The limits and drafts below are kept in memory, so they start again when the API restarts.
export function createHandoff({ apiKey, now, cutoffClock, fetchImpl = fetch }) {
    const key = (apiKey || "").trim();
    const drafts = new Map(); // facility -> { version, at, order }
    const nextCall = new Map(); // facility -> time
    let busy = false;
    let limitedUntil = 0; // Gemini's own usage limit covers every facility
    const time = () => now().getTime();
    const readDesks = async (readRows) => toDesks(await readRows(), now(), cutoffClock());

    async function askGemini(desks) {
        let response;
        try {
            response = await fetchImpl(GEMINI_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-goog-api-key": key, "Api-Revision": "2026-05-20" },
                body: JSON.stringify({
                    model: MODEL,
                    store: false,
                    input: `${INSTRUCTIONS}\n${JSON.stringify(factsFor(desks, now()))}`,
                    generation_config: { thinking_level: "low", max_output_tokens: 4096 },
                    response_format: { type: "text", mime_type: "application/json", schema: answerSchema(desks.length) },
                }),
                signal: AbortSignal.timeout(GEMINI_TIMEOUT),
                redirect: "error",
            });
            if (response.ok) return readOrder(await response.json(), desks);
        } catch {
            // The real error can hold request details, so it is never passed on
        }
        if (response?.status === 429) {
            limitedUntil = time() + WAIT_AFTER_LIMIT;
            throw new HttpError(429, "Gemini reached its usage limit. Try again later.");
        }
        if ([400, 401, 403, 404].includes(response?.status)) {
            throw new HttpError(503, "Gemini refused the request. Check the server's Gemini key.");
        }
        throw new HttpError(502, "Gemini did not give a usable answer. Use the list below, or try again.");
    }

    // readRows reads the facility's services from the database, and refuses someone who is not a member
    async function draft(facility, readRows) {
        const desks = await readDesks(readRows);
        if (!key) throw new HttpError(503, "Gemini is not set up on this site.");
        const version = versionOf(desks);
        const saved = drafts.get(facility);
        if (saved && saved.version === version && time() - saved.at < DRAFT_LASTS) return { order: saved.order };

        if (busy || time() < Math.max(limitedUntil, nextCall.get(facility) ?? 0)) {
            throw new HttpError(429, "Please wait a moment before asking Gemini again.");
        }
        busy = true;
        nextCall.set(facility, time() + WAIT_BETWEEN_CALLS);
        let order;
        try {
            order = await askGemini(desks);
        } finally {
            busy = false;
        }
        if (versionOf(await readDesks(readRows)) !== version) {
            throw new HttpError(409, "The statuses changed while Gemini was working. Ask again.");
        }
        drafts.set(facility, { version, at: time(), order });
        return { order };
    }

    return { isReady: () => Boolean(key), draft };
}
