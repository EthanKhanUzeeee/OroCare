// The only place that decides what patients see for one service at one facility: today's state, crowd level,
// cutoff and "updated" time. Nothing here is made up: what the backend did not say stays unknown.
import { CROWD_LEVELS, LEVEL_EXPIRY, LEVEL_OLD } from "./crowd-level.js";
import { formatTime, parseTime } from "./cutoff.js";
import { timeAgoShort } from "./time-ago.js";

export { CROWD_LEVELS };
export const STAFF_LEVEL_EXPIRY = LEVEL_EXPIRY;

const MANILA_OFFSET = 8 * 60 * 60000; // Manila has no daylight saving time

// Server time minus this device's time. A phone with a wrong clock would otherwise show old levels as fresh.
let clockOffset = 0;

export function syncClock(serverNow) {
    clockOffset = Number.isFinite(serverNow) ? serverNow - Date.now() : 0;
}

// The real time, for "updated" texts and expiry. Never the demo clock, which is for cutoff checks only.
export const realNow = () => Date.now() + clockOffset;

const manila = (ms) => new Date(ms + MANILA_OFFSET);

// 1766621400000 -> "2025-12-25", the date in Manila
export const manilaDate = (ms) => manila(ms).toISOString().slice(0, 10);

// 1766621400000 -> "8:10 AM", the time in Manila
export const manilaTime = (ms) => formatTime(manila(ms).getUTCHours() * 60 + manila(ms).getUTCMinutes());

const isToday = (ms) => Number.isFinite(ms) && manilaDate(ms) === manilaDate(realNow());

const NO_ANSWER = { today: null, todayAt: null, crowd: "Unknown", crowdAt: null, isOld: false, cutoff: null, sample: false };

// Puts the backend's answer (from status-api.js, or null) onto the directory in facilities.js.
// The directory's own crowd, doctor, cutoff, note and "updated" values are made up, so none of them may get through.
export function withStatus(directory, answer) {
    return directory.map(({ crowd, cutoff, cutoff24, updatedAt, ...facility }) => {
        const found = answer?.facilities.find((entry) => entry.facility === facility.id);
        return {
            ...facility,
            doctorIn: found?.doctorIn ?? null,
            detailsAt: found?.detailsAt ?? null,
            note: found?.note ?? "",
            doctors: found?.doctors ?? [],
            serviceStates: Object.fromEntries((found?.services ?? []).map((row) => [row.service, row])),
        };
    });
}

// today: "confirmed", "scheduled", "unavailable" or null (not known). todayAt and crowdAt are times in ms or null.
// isOld: the level still counts, but is an hour old or more, so it may have changed.
// Checked again on every call, so a level expires by itself even when no new answer comes.
export function serviceStatus(facility, key) {
    const saved = facility.serviceStates?.[key];
    if (!saved) return NO_ANSWER;

    const { service, ...status } = saved;
    // Yesterday's answer says nothing about today
    const isOldAnswer = ["confirmed", "unavailable"].includes(status.today) && !isToday(status.todayAt);
    const today = isOldAnswer ? "scheduled" : status.today;
    const isCurrent = today === "confirmed" && status.crowdAt !== null && realNow() - status.crowdAt <= LEVEL_EXPIRY;
    const crowd = isCurrent ? status.crowd : "Unknown";
    return { ...status, today, crowd, isOld: crowd !== "Unknown" && realNow() - status.crowdAt >= LEVEL_OLD };
}

// true, false, or null when nobody said so today
export function doctorToday(facility) {
    return isToday(facility.detailsAt) ? facility.doctorIn : null;
}

// The doctors of one service. A status or note from an earlier day does not count.
export function doctorsOf(facility, service) {
    const isFresh = isToday(facility.detailsAt);
    return (facility.doctors ?? []).filter((doctor) => doctor.service === service)
        .map((doctor) => (isFresh ? doctor : { ...doctor, state: null, note: "" }));
}

// When staff last changed this service, or null
export function updatedAt({ todayAt, crowdAt }) {
    return Math.max(todayAt ?? 0, crowdAt ?? 0) || null;
}

// "8m ago", or null when there is no time to show
export function updatedText(status, lang) {
    const at = updatedAt(status);
    if (at === null) return null;
    return timeAgoShort(Math.max(0, Math.floor((realNow() - at) / 60000)), lang);
}

// "2:00 pm" -> "2:00 PM". Returns null for anything that is not a clock time.
export function normaliseCutoff(text) {
    const minutes = parseTime(text);
    return minutes === null ? null : formatTime(minutes);
}