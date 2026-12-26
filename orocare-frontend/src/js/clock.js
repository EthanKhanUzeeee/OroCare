// DEMO ONLY: set DEMO_CLOCK to false for real use, so cutoffs are checked against the real time.
// While true, the app's clock starts at 10:10 AM when the page loads and then runs normally.
// The date is always the real local date.
export const DEMO_CLOCK = true;

const DEMO_START_MS = (10 * 60 + 10) * 60000;
const DAY_MS = 24 * 60 * 60000;
const loadedAt = Date.now();

// The only source of "now" for cutoffs. Do not call new Date() for that anywhere else.
export function now() {
    const current = new Date();
    if (DEMO_CLOCK) {
        const msOfDay = (DEMO_START_MS + (current.getTime() - loadedAt)) % DAY_MS;
        current.setHours(0, 0, 0, msOfDay);
    }
    return current;
}

// Minutes since midnight
export function nowMinutes() {
    const current = now();
    return current.getHours() * 60 + current.getMinutes();
}

export function todayText() {
    const current = now();
    const pad = (n) => String(n).padStart(2, "0");
    return `${current.getFullYear()}-${pad(current.getMonth() + 1)}-${pad(current.getDate())}`;
}

// Runs the callback each time the clock shows a new minute, and when the person returns to the tab
export function onEachMinute(callback) {
    const schedule = () => {
        const current = now();
        const untilNext = 60000 - (current.getSeconds() * 1000 + current.getMilliseconds());
        setTimeout(() => {
            callback();
            schedule();
        }, untilNext + 50);
    };
    schedule();
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) callback();
    });
}
