// Slows down password guessing. Kept in memory, so it starts again when the API restarts.
import { HttpError } from "./http-error.js";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_ACCOUNT = 8;
const MAX_OVERALL = 100;

export function createAttemptLimit(now) {
    let attempts = []; // { key, at }, never longer than MAX_OVERALL

    return {
        // Counted before the password is checked, so many tries at the same moment are limited too
        begin(key) {
            const time = now().getTime();
            attempts = attempts.filter((attempt) => time - attempt.at < WINDOW_MS);
            const forKey = attempts.filter((attempt) => attempt.key === key).length;
            if (forKey >= MAX_PER_ACCOUNT || attempts.length >= MAX_OVERALL) {
                throw new HttpError(429, "Too many tries. Wait 15 minutes, then try again.");
            }
            attempts.push({ key, at: time });
        },
        succeeded(key) {
            attempts = attempts.filter((attempt) => attempt.key !== key);
        },
    };
}
