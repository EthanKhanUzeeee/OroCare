// "Plan my visit": turns the patient's answers and the live statuses into facts for the planning rules (plan-route.js).
// No page code here. "now" is always passed in, as minutes since midnight.
import { parseTime } from "./cutoff.js";
import { distanceKm, estimateMinutes, hasPoint } from "./geo.js";
import { planRoute } from "./plan-route.js";
import { manilaDate, realNow, serviceStatus } from "./service-status.js";

export const STOPS = ["consultation", "refill", "lab", "medcert"];
export const STAY_MINUTES = [30, 45, 60, 90, 120];
export const OTHER_CLINIC = "other"; // the registered clinic is not in the list, or the patient is not sure
const START = "start";

// null = not answered yet. A question about health or papers never gets an answer the patient did not give.
export const createPlan = (stops = []) => ({
    step: 1, stops,
    spot: null, // where the phone is, { lat, lng }. Never saved.
    withoutSpot: false, // true when the patient plans without a location. leaveAt is then the time they reach the first place.
    leaveAt: null, minutesPerStop: 60,
    hasLabRequest: null, hasPrescription: null, waitForResults: null, usesFreeBenefit: null, registeredClinicId: "",
    done: [], // finished stops, oldest first: { stop, facilityId, doneAt }
    useTrusted: true, // plan at the trusted place, when one is saved
    trustedId: null, // that place, set when the plan is made
    result: null,
    changes: [], // what is different from the plan before, see planAgain
});

export const questionsFor = ({ stops, usesFreeBenefit, done }) => {
    const has = (stop) => stops.includes(stop);
    const canUseBenefit = has("consultation") || has("lab") || has("refill");
    return [
        "spot",
        !done.length && "leaveAt", // already on the way
        "minutesPerStop",
        has("lab") && "hasLabRequest",
        has("refill") && "hasPrescription",
        has("lab") && has("refill") && "waitForResults",
        canUseBenefit && "usesFreeBenefit",
        has("consultation") && usesFreeBenefit && "registeredClinicId",
    ].filter(Boolean);
};

// The next 5 minutes, so the time shown has not already passed
export const defaultLeaveAt = (now) => Math.min(1439, Math.ceil(now / 5) * 5);

// "08:05" from a time box -> 485, or null when it is empty
export function parseClock(text) {
    const m = /^(\d\d):(\d\d)/.exec(text);
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

// Questions that still need an answer. leaveAt is in the list when that time has passed.
export function missingAnswers(plan, now) {
    return questionsFor(plan).filter((name) => {
        if (name === "spot") return !hasPoint(plan.spot) && !plan.withoutSpot;
        if (name === "leaveAt") return plan.leaveAt !== null && plan.leaveAt < now;
        return plan[name] === null || plan[name] === "";
    });
}

// isAllowed(facility, stop) is false when that stop has to be somewhere else
function plannerFacility(facility, offers, isAllowed) {
    const services = STOPS.filter((stop) => offers(facility, stop) && isAllowed(facility, stop)).map((stop) => {
        const { today, todayAt, cutoff } = serviceStatus(facility, stop);
        // The site has no list of who accepts the free benefit, so it stays unknown
        return [stop, { opensAt: parseTime(facility.opens), cutoffAt: parseTime(cutoff), today, todayAt, acceptsFreeBenefit: null }];
    });
    return { id: facility.id, name: facility.name, services: Object.fromEntries(services) };
}

// Estimated minutes by car between every two places. A place without a location gets none.
function travelTable(places) {
    const known = places.filter(hasPoint);
    return Object.fromEntries(known.map((from) =>
        [from.id, Object.fromEntries(known.map((to) => [to.id, estimateMinutes(distanceKm(from, to))]))]));
}

// Returns the plan from planRoute for the stops that are left, with leaveAt, and the cutoff of each stop.
// After the first finished stop, the trip goes on from that place at the current time.
// One more message: restAnotherDay, when some stops are done and the others have to wait.
export function planTrip(facilities, plan, offers, now) {
    const asked = questionsFor(plan);
    const yes = (name) => asked.includes(name) && plan[name] === true;
    const lastDone = plan.done.at(-1);
    const leaveAt = lastDone ? now : Math.max(plan.leaveAt ?? defaultLeaveAt(now), now);
    const travel = travelTable([{ ...plan.spot, id: START }, ...facilities]);
    if (!hasPoint(plan.spot) && plan.withoutSpot) travel[START] = Object.fromEntries(facilities.map(({ id }) => [id, 0]));
    // The trusted place gets every service it has. The others are only for what it does not have.
    // With the free benefit, the registered clinic decides where the check-up is.
    const trusted = facilities.find(({ id }) => id === plan.trustedId);
    const isAllowed = (facility, stop) => !trusted || facility === trusted || !offers(trusted, stop) || (stop === "consultation" && yes("usesFreeBenefit"));
    const places = facilities.map((facility) => plannerFacility(facility, offers, isAllowed));

    const result = planRoute(places, travel, {
        date: manilaDate(realNow()),
        stops: plan.stops, originId: START, leaveAt, minutesPerStop: plan.minutesPerStop,
        hasLabRequest: yes("hasLabRequest"), hasPrescription: yes("hasPrescription"), waitForResults: yes("waitForResults"),
        usesFreeBenefit: yes("usesFreeBenefit"), registeredClinicId: plan.registeredClinicId,
        doneStops: plan.done.map(({ stop }) => stop), currentPlaceId: lastDone?.facilityId ?? null,
    });
    const message = result.message === "doNotGo" && lastDone ? "restAnotherDay" : result.message;
    const cutoffOf = ({ stop, facilityId }) => places.find(({ id }) => id === facilityId).services[stop].cutoffAt;
    return { ...result, message, leaveAt, today: result.today.map((stop) => ({ ...stop, cutoffAt: cutoffOf(stop) })) };
}

const STATUS_CODES = { unavailable: "unavailable", confirmed: "confirmedNow" };

// What staff changed about the stops that are left: [{ code, stop, facilityId, cutoffAt }]. Empty = nothing.
export function statusChanges(result, facilities) {
    return result.today.flatMap(({ stop, facilityId, status, cutoffAt }) => {
        const live = serviceStatus(facilities.find(({ id }) => id === facilityId), stop);
        const liveCutoff = parseTime(live.cutoff);
        if (live.today !== status) return [{ code: STATUS_CODES[live.today] ?? "notConfirmed", stop, facilityId }];
        return liveCutoff === cutoffAt ? [] : [{ code: "cutoff", stop, facilityId, cutoffAt: liveCutoff }];
    });
}

// How the new plan differs from the old one, for the stops that are still left
function planChanges(before, after, isLeft) {
    const old = before.today.filter(isLeft);
    const placed = after.today.flatMap(({ stop, facilityId }) => {
        const was = old.find((other) => other.stop === stop);
        if (was?.facilityId === facilityId) return [];
        if (was) return [{ code: "place", stop, facilityId }];
        // A stop that was undone is not news
        return before.anotherDay.some((other) => other.stop === stop) ? [{ code: "fitsNow", stop, facilityId }] : [];
    });
    const moved = after.anotherDay.filter(({ stop }) => old.some((other) => other.stop === stop)).map(({ stop }) => ({ code: "anotherDay", stop }));
    const inBoth = (list, others) => list.map(({ stop }) => stop).filter((stop) => others.some((other) => other.stop === stop)).join();
    const isReordered = inBoth(old, after.today) !== inBoth(after.today, old);
    return [...placed, ...moved, ...(isReordered ? [{ code: "order" }] : [])];
}

// Plans the stops that are left again. Returns { result, changes }: first what staff changed, then what that did to the plan.
export function planAgain(facilities, plan, offers, now) {
    const result = planTrip(facilities, plan, offers, now);
    const isLeft = ({ stop }) => !plan.done.some((finished) => finished.stop === stop);
    return { result, changes: [...statusChanges(plan.result, facilities).filter(isLeft), ...planChanges(plan.result, result, isLeft)] };
}

// Both return a changed copy. Plan again after them.
export function markDone(plan, stop, now) {
    const { facilityId } = plan.result.today.find((planned) => planned.stop === stop);
    return { ...plan, done: [...plan.done, { stop, facilityId, doneAt: now }] };
}

export const undoDone = (plan, stop) => ({ ...plan, done: plan.done.filter((finished) => finished.stop !== stop) });
