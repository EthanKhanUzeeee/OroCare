// The status rules. Pure functions: "now" is always passed in, so tests can choose the time.

export const SERVICES = ["consultation", "prenatal", "vaccination", "dental", "refill", "lab", "medcert"];
export const FACILITIES = [
    "jrbgh", "nmmc", "cdo-cho", "carmen-bhc", "madonna", "st-francis", "ace", "cumc", "maria-reyna",
];
export const CROWD_LEVELS = ["Not Busy", "Busy", "Very Busy", "Unknown"];
export const DOCTOR_STATES = ["in", "break", "out"];
export const TODAY_STATES = ["confirmed", "scheduled", "unavailable"];

export const CROWD_LASTS_MS = 2 * 60 * 60 * 1000;

// The Philippines is always 8 hours ahead of UTC, with no daylight saving
const MANILA_AHEAD_MS = 8 * 60 * 60 * 1000;
const manilaClock = (date) => new Date(date.getTime() + MANILA_AHEAD_MS);

export const manilaDay = (date) => manilaClock(date).toISOString().slice(0, 10);

// Minutes since midnight in Cagayan de Oro
export function manilaMinutes(date) {
    const clock = manilaClock(date);
    return clock.getUTCHours() * 60 + clock.getUTCMinutes();
}

export function manilaMidnight(date) {
    return new Date(Date.parse(`${manilaDay(date)}T00:00:00Z`) - MANILA_AHEAD_MS);
}

export const isToday = (date, now) => date !== null && manilaDay(date) === manilaDay(now);

// row is a service_status row. A confirmation counts only on the day it was made.
export const todayOf = (row, now) => (row.today_state && isToday(row.today_at, now) ? row.today_state : "scheduled");

// Why it is not available today, or "". An old reason never shows.
export const reasonOf = (row, now) => (todayOf(row, now) === "unavailable" ? row.reason ?? "" : "");

// A service_doctors row -> "in", "break", "out" or null when nobody marked the doctor today
export function doctorState(row, now) {
    if (row.in_today === null || !isToday(row.marked_at, now)) return null;
    if (!row.in_today) return "out";
    return row.on_break ? "break" : "in";
}

// The note belongs to today's mark, so an old one never shows
export const doctorNote = (row, now) => (doctorState(row, now) ? row.note : "");

export const crowdExpired = (row, now) => row.crowd_at !== null && now - row.crowd_at >= CROWD_LASTS_MS;

export const crowdIsCurrent = (row, now) =>
    row.crowd !== "Unknown" && todayOf(row, now) === "confirmed" && !crowdExpired(row, now);

export function levelFor(waiting, { busyFrom, veryBusyFrom }) {
    if (waiting >= veryBusyFrom) return "Very Busy";
    return waiting >= busyFrom ? "Busy" : "Not Busy";
}

// "4:00 PM" -> 960. Returns null for anything that is not a clock time.
export function parseTime(text) {
    const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(text).trim());
    if (!m || Number(m[1]) < 1 || Number(m[1]) > 12 || Number(m[2]) > 59) return null;
    return ((Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(m[2]);
}

// 960 -> "4:00 PM"
export function formatTime(minutes) {
    const hour = Math.floor(minutes / 60);
    return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}
