// Picks the nearest suitable facilities for one service. No page code here, so it is easy to test.
import { checkTrip } from "./cutoff.js";
import { distanceKm, hasPoint } from "./geo.js";
import { doctorToday, serviceStatus } from "./service-status.js";

const GOOD_LEVELS = ["Not Busy", "Busy"];
const BUSY_EXTRA_KM = 2; // A busy place is ranked as if it were this much farther
const MAX_REFERRALS = 2;

const sortKm = ({ km, status }) => km + (status.crowd === "Busy" ? BUSY_EXTRA_KM : 0);

// We never guess how long a trip takes. Only whether walk-ins are still open is checked.
const isStillOpen = (status, nowMins) => checkTrip(status.cutoff, null, nowMins).status === "open";

// Confirmed today, a current level that is not Very Busy, and not known to be without a doctor.
// Walk-ins still open. Best first.
function rank(facilities, service, from, nowMins, offers) {
    return facilities
        .filter((facility) => hasPoint(facility) && doctorToday(facility) !== false && offers(facility, service))
        .map((facility) => ({ facility, status: serviceStatus(facility, service), km: distanceKm(from, facility) }))
        .filter(({ status }) => status.today === "confirmed" && GOOD_LEVELS.includes(status.crowd) && isStillOpen(status, nowMins))
        .sort((a, b) => sortKm(a) - sortKm(b));
}

// offers(facility, service) says if the facility has the service.
// from is { lat, lng }. nowMins is minutes since midnight. km is a straight line.
export function recommend(facilities, service, from, nowMins, offers, limit = 3) {
    if (!service || service === "all" || !hasPoint(from)) return [];
    return rank(facilities, service, from, nowMins, offers).slice(0, limit);
}

const LEVEL_KM = { "Not Busy": 0, Busy: BUSY_EXTRA_KM };
const LAST_KM = 1000; // Farther than anywhere in the city, so these come last in their group

// 0 = can go now, 1 = call first, 2 = closed, 3 = not available today
export function groupOf(facility, status, nowMins) {
    if (status.today === "unavailable") return 3;
    const { status: time } = checkTrip(status.cutoff, null, nowMins);
    if (time === "closed") return 2;
    const isSure = status.today === "confirmed" && status.crowd !== "Unknown" && time !== "unknown" && doctorToday(facility) !== false;
    return isSure ? 0 : 1;
}

// The order of the whole list. Agrees with recommend: its first place is always first here too.
// state needs service and origin. Places that tie stay in the order they came in.
export function orderPlaces(facilities, state, nowMins, offers) {
    const { service, origin } = state;
    const isOne = Boolean(service) && service !== "all";
    const [best] = recommend(facilities, service, origin, nowMins, offers, 1);
    const kmTo = (facility) => {
        if (!hasPoint(origin)) return 0;
        return hasPoint(facility) ? distanceKm(origin, facility) : LAST_KM;
    };
    return facilities
        .map((facility) => {
            if (!isOne) return { facility, group: 0, km: kmTo(facility) };
            const status = serviceStatus(facility, service);
            const group = groupOf(facility, status, nowMins);
            // A level only counts for places that can still be visited
            return { facility, group, km: kmTo(facility) + (group === 0 ? LEVEL_KM[status.crowd] ?? LAST_KM : 0) };
        })
        .sort((a, b) => (b.facility === best?.facility) - (a.facility === best?.facility) || a.group - b.group || a.km - b.km)
        .map(({ facility }) => facility);
}

// Other places to try when this one is Very Busy, closed or without the service today.
// origin is where the patient starts, or null to look near this facility.
export function referFrom(facility, facilities, service, { origin, nowMins, offers }) {
    const from = hasPoint(origin) ? origin : facility;
    if (!service || service === "all" || !hasPoint(from)) return [];
    const others = facilities.filter(({ id }) => id !== facility.id);
    return rank(others, service, from, nowMins, offers).slice(0, MAX_REFERRALS);
}
