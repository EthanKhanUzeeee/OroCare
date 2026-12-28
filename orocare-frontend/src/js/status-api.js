// Gets the shared status of every facility from the backend. Nothing here throws:
// callers get a checked answer, or null when there is none.
import { CROWD_LEVELS } from "./crowd-level.js";
import { normaliseCutoff } from "./service-status.js";

const STATUS_URL = "/api/status";
const TIMEOUT_MS = 10000;
const REFRESH_MS = 30000;
const CLOCK_SLACK_MS = 60000;
const MAX_NOTE = 200;
const MAX_REASON = 120;
const MAX_DOCTORS = 80;
const DOCTOR_STATES = ["in", "break", "out"];
const SERVICES = ["consultation", "prenatal", "vaccination", "dental", "refill", "lab", "medcert"];
const TODAY_STATES = ["confirmed", "scheduled", "unavailable"];

const asList = (value) => (Array.isArray(value) ? value : []);

// ISO text -> ms. A time well after the server's own clock cannot be right, and would stay fresh too long.
// The database and the server can differ a little, so a small step ahead counts as now.
function readTime(value, now) {
    const ms = typeof value === "string" ? Date.parse(value) : NaN;
    return Number.isFinite(ms) && ms > 0 && ms <= now + CLOCK_SLACK_MS ? Math.min(ms, now) : null;
}

function readService(row, now) {
    if (!SERVICES.includes(row?.service)) return null;
    return {
        service: row.service,
        today: TODAY_STATES.includes(row.today) ? row.today : null,
        todayAt: readTime(row.todayAt, now),
        crowd: CROWD_LEVELS.includes(row.crowd) ? row.crowd : "Unknown",
        crowdAt: readTime(row.crowdAt, now),
        cutoff: normaliseCutoff(row.cutoff),
        sample: row.sample === true,
        // Why it is not available today, when staff said so
        ...(row.today === "unavailable" && typeof row.reason === "string" && row.reason.trim() && { reason: row.reason.trim().slice(0, MAX_REASON) }),
    };
}

const shortText = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

function readDoctor(row) {
    const name = shortText(row?.name, 80);
    if (!name || !SERVICES.includes(row.service)) return null;
    const state = DOCTOR_STATES.includes(row.state) ? row.state : null;
    return {
        service: row.service, name, specialty: shortText(row.specialty, 80), state,
        note: state ? shortText(row.note, 60) : "", placeholder: row.placeholder === true,
    };
}

function readFacility(entry, now) {
    if (typeof entry?.facility !== "string" || !entry.facility) return null;
    return {
        facility: entry.facility,
        doctorIn: typeof entry.doctorIn === "boolean" ? entry.doctorIn : null,
        note: typeof entry.note === "string" ? entry.note.trim().slice(0, MAX_NOTE) : "",
        detailsAt: readTime(entry.detailsAt, now),
        doctors: asList(entry.doctors).slice(0, MAX_DOCTORS).map(readDoctor).filter(Boolean),
        services: asList(entry.services).map((row) => readService(row, now)).filter(Boolean),
    };
}

// Keeps only values that make sense. Returns null when nothing usable is left.
export function readStatus(body) {
    const now = typeof body?.now === "string" ? Date.parse(body.now) : NaN;
    if (!Number.isFinite(now)) return null;
    const facilities = asList(body.facilities).map((entry) => readFacility(entry, now)).filter(Boolean);
    return facilities.length ? { now, facilities } : null;
}

export async function fetchStatus({ signal, timeoutMs = TIMEOUT_MS } = {}) {
    const controller = new AbortController();
    const stop = () => controller.abort();
    const timer = setTimeout(stop, timeoutMs);
    signal?.addEventListener("abort", stop);
    try {
        const response = await fetch(STATUS_URL, { signal: controller.signal, cache: "no-store" });
        return response.ok ? readStatus(await response.json()) : null;
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", stop);
    }
}

// Returns load(). onResult(answer or null) runs only for the newest request, so a slow old answer never wins.
export function createStatusLoader(onResult) {
    let current = null;
    return async function load() {
        current?.abort();
        const mine = new AbortController();
        current = mine;
        const answer = await fetchStatus({ signal: mine.signal });
        if (current === mine) onResult(answer);
    };
}

// Loads now, every 30 seconds while the page is visible, and when the person comes back to it
export function keepLoading(load) {
    load();
    setInterval(() => {
        if (!document.hidden) load();
    }, REFRESH_MS);
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) load();
    });
}
