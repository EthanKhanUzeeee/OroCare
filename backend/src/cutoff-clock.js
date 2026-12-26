// The time used for walk-in cutoffs in the shift handoff. Everything else always uses the real time.
import { manilaMinutes } from "./rules.js";

const DEMO_START = 10 * 60 + 10;

// Returns a function that gives minutes since midnight.
// demo: starts at 10:10 AM and then runs normally, like the website's own demo clock (src/js/clock.js),
// so "walk-ins closed" means the same on both sides whatever time you try the beta.
export function createCutoffClock({ now, demo = false }) {
    if (!demo) return () => manilaMinutes(now());
    const startedAt = now().getTime();
    return () => (DEMO_START + Math.floor((now().getTime() - startedAt) / 60000)) % 1440;
}
