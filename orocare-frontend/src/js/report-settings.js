// Every number the patient line reports use, in one place. Times are in milliseconds.
const MINUTE = 60000;
const HOUR = 60 * MINUTE;

// The server enforces these four too (see backend/LINE-REPORTS.md). If you change one, change both.
export const MIN_PATIENTS = 2; // different devices that must agree before the public sees a line
export const AGREE_WINDOW = 30 * MINUTE; // those devices must agree within this time (server only)
export const REPORT_HIDE = 2 * HOUR; // reports older than this are never shown
export const REPORT_LIMIT = 1 * HOUR; // one report per device, facility and service (server only)

// Only the website uses these.
export const STAFF_LEVEL_EXPIRY = 2 * HOUR; // after this, the card stops asking "is it still...?"
export const TRIP_DELETE = 4 * HOUR; // a trip saved by "Get directions" is deleted after this
export const ASK_AFTER = 10 * MINUTE; // wait this long after "Get directions" before asking
