// Walk-in cutoff rules, shared by the patient page and the compare screen so they always agree.
// Pure functions: "now" is passed in as minutes since midnight.

export const TIGHT_MINUTES = 30;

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

// status:
//   unknown = the cutoff is not a clock time
//   closed  = the cutoff has already passed
//   open    = not closed, and no trip length was given
//   late    = arrival is at or after the cutoff
//   soon    = arrival leaves under 30 minutes to spare
//   ok      = 30 minutes or more to spare
// arrival counts on past 1440 after midnight, so a next-day arrival never looks early.
// spare is minutes left before the cutoff on arrival (negative when late).
export function checkTrip(cutoffText, tripMinutes, nowMinutes) {
    const cutoff = parseTime(cutoffText);
    const arrival = tripMinutes === null ? null : nowMinutes + tripMinutes;
    const spare = cutoff === null || arrival === null ? null : cutoff - arrival;

    let status;
    if (cutoff === null) status = "unknown";
    else if (nowMinutes >= cutoff) status = "closed";
    else if (arrival === null) status = "open";
    else if (spare <= 0) status = "late";
    else if (spare < TIGHT_MINUTES) status = "soon";
    else status = "ok";

    return { status, cutoff, arrival, spare };
}
