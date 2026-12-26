// Talks to the line report server. The names and values come from backend/LINE-REPORTS.md.
// Nothing here throws: a missing address, no signal, a slow server or an odd answer all count as "failed",
// so the website can never thank a patient for a report that was not stored.
import { MIN_PATIENTS, REPORT_HIDE } from "./report-settings.js";

const API_URL = (import.meta.env.VITE_REPORTS_API_URL || "").trim().replace(/\/+$/, "");
const API_KEY = (import.meta.env.VITE_REPORTS_API_KEY || "").trim();
const TIMEOUT_MS = 10000;
const DEVICE_KEY = "orocare_device_code";

export const LEVELS = ["Available", "Busy", "Very busy"];
const SERVICES = ["consultation", "prenatal", "vaccination", "dental", "refill", "lab", "medcert"];

// Resolves to the parsed answer, or throws for anything other than a readable HTTP 200
async function call(name, body) {
    if (!API_URL) throw new Error("No report server address set");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        const headers = { "Content-Type": "application/json" };
        if (API_KEY) headers.apikey = API_KEY;
        const response = await fetch(`${API_URL}/${name}`, {
            method: "POST",
            headers,
            body: JSON.stringify(body),
            credentials: "omit",
            signal: controller.signal,
        });
        if (response.status !== 200) throw new Error(`HTTP ${response.status}`);
        // Read the body before the timer is cleared, so a stalled answer also times out
        return await response.json();
    } finally {
        clearTimeout(timer);
    }
}

// Kept in memory as well, so the hourly limit still works for this visit if storage is blocked
let deviceCode = "";

// A random code, not linked to the person or phone. Made only when the first report is sent.
function getDeviceCode() {
    if (deviceCode) return deviceCode;
    try {
        const saved = localStorage.getItem(DEVICE_KEY);
        if (/^[0-9a-f]{32}$/.test(saved)) deviceCode = saved;
    } catch {
        // Storage is blocked. Carry on with a new code.
    }
    if (!deviceCode) {
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        deviceCode = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
        try {
            localStorage.setItem(DEVICE_KEY, deviceCode);
        } catch {
            // Same: the code then lasts until the page closes
        }
    }
    return deviceCode;
}

// Returns "saved", "too_soon" or "failed". shownLevel is null when the patient saw no staff level.
export async function submitLineReport({ facility, service, shownLevel, level }) {
    try {
        const answer = await call("submit_line_report", {
            p_device: getDeviceCode(),
            p_facility: facility,
            p_service: service,
            p_shown_level: shownLevel,
            p_level: level,
        });
        return answer?.status === "saved" || answer?.status === "too_soon" ? answer.status : "failed";
    } catch {
        return "failed";
    }
}

const isCount = (value) => Number.isInteger(value) && value >= 0;
const isPlace = (row) => typeof row?.facility === "string" && SERVICES.includes(row.service);

async function readRows(name) {
    try {
        const rows = await call(name, {});
        return Array.isArray(rows) ? rows : null;
    } catch {
        return null;
    }
}

// Public totals, or null when they could not be read.
// reportedAt is worked out on arrival, so "8 minutes ago" keeps counting between two loads.
export async function fetchLineTotals() {
    const rows = await readRows("get_line_totals");
    if (!rows) return null;
    const receivedAt = Date.now();
    return rows
        .filter(
            (row) =>
                isPlace(row) && LEVELS.includes(row.level) &&
                isCount(row.patients) && row.patients >= MIN_PATIENTS &&
                isCount(row.seconds_ago) && row.seconds_ago * 1000 < REPORT_HIDE
        )
        .map(({ facility, service, level, patients, seconds_ago }) => ({
            facility, service, level, patients, reportedAt: receivedAt - seconds_ago * 1000,
        }));
}

// Staff counts in the usual service order, or null when they could not be read
export async function fetchStaffLineCounts() {
    const rows = await readRows("get_staff_line_counts");
    if (!rows) return null;
    return rows
        .filter((row) => isPlace(row) && isCount(row.still_count) && isCount(row.not_count))
        .map(({ facility, service, still_count, not_count }) => ({ facility, service, still: still_count, not: not_count }))
        .sort((a, b) => SERVICES.indexOf(a.service) - SERVICES.indexOf(b.service));
}
