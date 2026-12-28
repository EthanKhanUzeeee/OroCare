// Reads and writes clock times for the cutoff fields. Pure functions.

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
