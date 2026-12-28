// Orders the facilities for one service, without picking one for the patient. No page code here, so it is easy to test.
import { checkCutoff } from "./cutoff.js";
import { distanceKm, hasPoint } from "./geo.js";
import { doctorToday, serviceStatus } from "./service-status.js";

const BUSY_EXTRA_KM = 2; // A busy place is ranked as if it were this much farther
const LEVEL_KM = { "Not Busy": 0, Busy: BUSY_EXTRA_KM };
const LAST_KM = 1000; // Farther than anywhere in the city, so these come last in their group

// 0 = can go now, 1 = call first, 2 = walk-ins ended, 3 = not available today
export function groupOf(facility, status, nowMins) {
    if (status.today === "unavailable") return 3;
    const { status: time } = checkCutoff(status.cutoff, nowMins);
    if (time === "closed") return 2;
    const isSure = status.today === "confirmed" && status.crowd !== "Unknown" && time !== "unknown" && doctorToday(facility) !== false;
    return isSure ? 0 : 1;
}

// Staff confirmed it today, and it still takes walk-ins
export const isOpenNow = (status, nowMins) => status.today === "confirmed" && checkCutoff(status.cutoff, nowMins).status !== "closed";

// The order of the whole list. The places where the most of the chosen services are open come first, then the ones with a
// known crowd level and a doctor, then the least busy, or by distance too once the patient has shared a location.
// services: the chosen ones, or [] for none. Places that tie stay in the order they came in.
export function orderPlaces(facilities, { services, origin }, nowMins) {
    const kmTo = (facility) => {
        if (!hasPoint(origin)) return 0;
        return hasPoint(facility) ? distanceKm(origin, facility) : LAST_KM;
    };
    return facilities
        .map((facility) => {
            const open = services.map((service) => serviceStatus(facility, service)).filter((status) => isOpenNow(status, nowMins));
            const isUnsure = open.some((status) => groupOf(facility, status, nowMins) !== 0);
            const busy = open.reduce((sum, status) => sum + (LEVEL_KM[status.crowd] ?? LAST_KM), 0) / (open.length || 1);
            return { facility, missing: services.length - open.length, isUnsure, km: kmTo(facility) + busy };
        })
        .sort((a, b) => a.missing - b.missing || a.isUnsure - b.isUnsure || a.km - b.km)
        .map(({ facility }) => facility);
}

// How many of the chosen services must be Not Busy for a place to count as "mostly Not Busy": more than half, or one of two
const mostOf = (count) => (count === 2 ? 1 : Math.floor(count / 2) + 1);

// For "In a Rush": the places that fit the chosen services best, nearest first. { kind, places }
// "calm": Not Busy for every service, updated in the last hour. When there are none, the first of these that has places:
// "earlier" (one service): Not Busy, but updated longer ago. The others are for more than one service:
// "mostly": offer every service, most of them Not Busy. "offered": offer every service, however busy.
// "partly": no place can do all of them today, so the places that can do the most.
// "none": nothing to show. Each place is { facility, missing }: missing lists the services it cannot do today, as
// { key, isOffered }. It counts as missing too when its cutoff has passed.
export function rushPlaces(facilities, services, origin, nowMins, offers) {
    if (!hasPoint(origin) || !services.length) return { kind: "none", places: [] };
    const all = facilities.filter(hasPoint).map((facility) => {
        let calm = 0;
        let earlier = 0;
        const missing = [];
        for (const key of services) {
            const isOffered = offers(facility, key);
            const status = serviceStatus(facility, key);
            const group = isOffered ? groupOf(facility, status, nowMins) : 3;
            if (group > 1) missing.push({ key, isOffered });
            else if (group === 0 && status.crowd === "Not Busy") {
                if (status.isOld) earlier += 1;
                else calm += 1;
            }
        }
        return { facility, missing, calm, earlier };
    }).sort((a, b) => distanceKm(origin, a.facility) - distanceKm(origin, b.facility));

    const full = all.filter(({ missing }) => !missing.length);
    const fewest = Math.min(...all.map(({ missing }) => missing.length));
    const tiers = [["calm", full.filter(({ calm }) => calm === services.length)]];
    if (services.length === 1) tiers.push(["earlier", full.filter(({ earlier }) => earlier === 1)]);
    else {
        tiers.push(["mostly", full.filter(({ calm }) => calm >= mostOf(services.length))], ["offered", full]);
        if (fewest < services.length) tiers.push(["partly", all.filter(({ missing }) => missing.length === fewest)]);
    }
    const [kind, places] = tiers.find(([, found]) => found.length) ?? ["none", []];
    return { kind, places: places.map(({ facility, missing }) => ({ facility, missing })) };
}