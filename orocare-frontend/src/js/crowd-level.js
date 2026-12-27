// The only place on the website that turns a count of people waiting into a crowd level. Pure functions.
// The ranges come from the server, one pair for each service at each facility.

export const CROWD_LEVELS = ["Not Busy", "Busy", "Very Busy", "Unknown"];

// After this long, a level saved by staff is too old to trust. The server uses the same limit.
export const LEVEL_EXPIRY = 2 * 60 * 60000;

// After this long, patients are told that the level may have changed, and "In a Rush" no longer counts it as Not Busy
export const LEVEL_OLD = 60 * 60000;

// After this long, the Staff Desk asks if the level is still right
export const LEVEL_CHECK = 90 * 60000;

// "12" -> 12. Returns null for anything that is not a whole number from 0 to 999, the most the server accepts.
export function parseCount(text) {
    const trimmed = String(text ?? "").trim();
    return /^\d{1,3}$/.test(trimmed) ? Number(trimmed) : null;
}

// Returns "Unknown" when there is no count or no usable range, so a missing number never looks like a short line
export function levelForCount(count, ranges) {
    if (!Number.isInteger(count) || count < 0) return "Unknown";
    if (!Number.isInteger(ranges?.busyFrom) || !Number.isInteger(ranges.veryBusyFrom)) return "Unknown";
    if (count >= ranges.veryBusyFrom) return "Very Busy";
    return count >= ranges.busyFrom ? "Busy" : "Not Busy";
}