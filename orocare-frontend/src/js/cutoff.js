// Walk-in cutoff rules, shared by the patient page and its panels so they always agree.
// Pure functions: "now" is passed in as minutes since midnight.

const LAST_CALL_MINUTES = 60;

// "4:00 PM" -> 960. Returns null for anything that is not a clock time.
export function parseTime(text) {
    const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(text).trim());
    if (!m || Number(m[1]) < 1 || Number(m[1]) > 12 || Number(m[2]) > 59) return null;
    return ((Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(m[2]);
}

// 960 -> "4:00 PM"
export function formatTime(minutes) {
    const ofDay = minutes % 1440;
    const hour = Math.floor(ofDay / 60);
    return `${hour % 12 || 12}:${String(ofDay % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

// Only the clock counts: OroCare does not guess how long the trip takes. Google Maps shows that.
// status:
//   unknown = the cutoff is not a clock time
//   closed  = the cutoff has already passed
//   soon    = an hour or less is left
//   open    = more than an hour is left
// left is the minutes until the cutoff, or null when unknown or closed.
export function checkCutoff(cutoffText, nowMinutes) {
    const cutoff = parseTime(cutoffText);
    if (cutoff === null) return { status: "unknown", cutoff, left: null };
    if (nowMinutes >= cutoff) return { status: "closed", cutoff, left: null };
    const left = cutoff - nowMinutes;
    return { status: left <= LAST_CALL_MINUTES ? "soon" : "open", cutoff, left };
}