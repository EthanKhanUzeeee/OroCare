// Plans one trip with up to four stops: which place, in which order, and what has to wait for another day.
// Fixed rules only. No page code, no network and no clock: the date and the time to leave are passed in.
// Reasons and warnings are codes, so each language can have its own words.
import { manilaDate } from "./service-status.js";

const isNumber = Number.isFinite;

// Yesterday's answer says nothing about today
function stateOn(date, { today, todayAt }) {
    const isOld = today !== null && !(isNumber(todayAt) && manilaDate(todayAt) === date);
    return isOld ? "scheduled" : today;
}

// Minutes between two places, the same both ways, or null when nobody gave them
function travelBetween(travelMinutes, from, to) {
    if (from === to) return 0;
    const minutes = travelMinutes[from]?.[to] ?? travelMinutes[to]?.[from];
    return isNumber(minutes) ? minutes : null;
}

// The stop this one has to wait for, or null
function stopBefore(stop, chosen, request) {
    const needsCheckup = {
        lab: !request.hasLabRequest,
        refill: !request.hasPrescription,
        medcert: true,
    }[stop];
    return needsCheckup && chosen.has("consultation") ? "consultation" : null;
}

function warningsFor(stop, chosen, request) {
    const warnings = [];
    const hasCheckup = chosen.has("consultation");
    if (stop === "lab" && !hasCheckup && !request.hasLabRequest) warnings.push("mayNeedRequest");
    if (stop === "refill" && !hasCheckup && !request.hasPrescription) warnings.push("mayNeedPrescription");
    if (stop === "lab" && request.usesFreeBenefit) warnings.push("askCoveredLab");
    return warnings;
}

// The places that can be used for one stop, or the reason there are none
function placesFor(stop, facilities, request) {
    let places = facilities
        .filter((facility) => facility.services[stop])
        .map(({ id, name, services }) => ({ id, name, ...services[stop], status: stateOn(request.date, services[stop]) }));
    if (!places.length) return { places, reason: "noFacility" };

    if (request.usesFreeBenefit && stop === "consultation") {
        places = places.filter(({ id }) => id === request.registeredClinicId);
        if (!places.length) return { places, reason: "noRegisteredClinic" };
    }
    if (request.usesFreeBenefit && stop === "refill") {
        places = places.filter(({ acceptsFreeBenefit }) => acceptsFreeBenefit === true);
        if (!places.length) return { places, reason: "benefitNotKnown" };
    }

    places = places.filter(({ status }) => status !== "unavailable");
    if (!places.length) return { places, reason: "unavailable" };

    places = places.filter(({ opensAt, cutoffAt }) => isNumber(opensAt) && isNumber(cutoffAt));
    return { places, reason: places.length ? null : "hoursNotKnown" };
}

// Smaller is better, compared from left to right. The names come last, so a tie never changes at random.
function scoreOf(path, stopCount, endsAt) {
    return [
        stopCount - path.length,
        path.filter(({ status }) => status !== "confirmed").length,
        new Set(path.map(({ facilityId }) => facilityId)).size,
        endsAt,
        ...path.flatMap(({ stop, name, facilityId }) => [stop, name, facilityId]),
    ];
}

function isBetter(score, best) {
    const at = score.findIndex((value, i) => value !== best[i]);
    return at !== -1 && score[at] < best[at];
}

function messageFor(today, anotherDay) {
    if (!today.length) return anotherDay.length ? "doNotGo" : "finished";
    if (anotherDay.length) return "partial";
    return today.every(({ status }) => status === "confirmed") ? "ready" : "callFirst";
}

// facilities: [{ id, name, services: { lab: { opensAt, cutoffAt, today, todayAt, acceptsFreeBenefit } } }]
//   Stops use the site's service keys: consultation, lab, refill and medcert. Times are minutes since midnight.
//   today and todayAt are the same as in service-status.js.
// travelMinutes: { from: { to: minutes } }
// request: { date: "2026-12-26", stops, originId, leaveAt, minutesPerStop, hasLabRequest, hasPrescription,
//   waitForResults, usesFreeBenefit, registeredClinicId, lastRideAt, doneStops, currentPlaceId }
//   To plan again, give doneStops, currentPlaceId and the current time as leaveAt.
// Returns { message, today, anotherDay, endsAt, mayMissLastRide }.
//   message: ready, callFirst, partial, doNotGo, or finished when every stop is done.
//   mayMissLastRide is null when the trip home is not known.
export function planRoute(facilities, travelMinutes, request) {
    const { originId, leaveAt, minutesPerStop, lastRideAt = null, doneStops = [], currentPlaceId = null } = request;
    const chosen = new Set(request.stops);
    const left = [...chosen].filter((stop) => !doneStops.includes(stop));
    const start = currentPlaceId ?? originId;

    const reasons = {}; // why a stop cannot be planned, or null when it can
    const places = {};
    for (const stop of left) {
        const found = placesFor(stop, facilities, request);
        const isWaiting = stop === "refill" && request.waitForResults && chosen.has("lab");
        places[stop] = found.places;
        reasons[stop] = isWaiting ? "waitForResults" : found.reason;
    }
    const canPlan = left.filter((stop) => reasons[stop] === null);
    const tooLate = new Set(); // stops that were reached after the cutoff in at least one try

    let best = null;

    // At most four stops, so every order and place can be tried
    function tryNext(path, placeId, time) {
        const score = scoreOf(path, left.length, time);
        if (!best || isBetter(score, best.score)) best = { path, score, placeId, time };

        const visited = [...doneStops, ...path.map(({ stop }) => stop)];
        for (const stop of canPlan) {
            const before = stopBefore(stop, chosen, request);
            if (visited.includes(stop) || (before && !visited.includes(before))) continue;
            for (const { id, name, opensAt, cutoffAt, status } of places[stop]) {
                const minutes = travelBetween(travelMinutes, placeId, id);
                if (minutes === null) continue;
                const arriveAt = time + minutes;
                if (arriveAt >= cutoffAt) {
                    tooLate.add(stop);
                    continue;
                }
                const startAt = Math.max(arriveAt, opensAt);
                const endAt = startAt + minutesPerStop;
                tryNext([...path, { stop, facilityId: id, name, arriveAt, startAt, endAt, status }], id, endAt);
            }
        }
    }
    tryNext([], start, leaveAt);

    const today = best.path.map(({ name, ...stop }) => ({ ...stop, warnings: warningsFor(stop.stop, chosen, request) }));
    const planned = today.map(({ stop }) => stop);
    const reasonFor = (stop) => {
        if (reasons[stop]) return reasons[stop];
        const before = stopBefore(stop, chosen, request);
        if (before && ![...doneStops, ...planned].includes(before)) return "needsEarlierStop";
        return tooLate.has(stop) ? "tooLate" : "noRoute";
    };
    const anotherDay = left.filter((stop) => !planned.includes(stop)).map((stop) => ({ stop, reason: reasonFor(stop) }));

    // Someone who has not left home has no ride to miss
    let mayMissLastRide = false;
    if (lastRideAt !== null && (today.length || currentPlaceId !== null)) {
        const home = travelBetween(travelMinutes, best.placeId, originId);
        mayMissLastRide = home === null ? null : best.time + home > lastRideAt;
    }

    return {
        message: messageFor(today, anotherDay),
        today,
        anotherDay,
        endsAt: today.length ? best.time : null,
        mayMissLastRide,
    };
}
