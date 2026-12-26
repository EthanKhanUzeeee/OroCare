// Picks the nearest suitable facilities for one service. No page code here, so it is easy to test.
import { checkTrip } from "./cutoff.js";
import { distanceKm, estimateMinutes, hasPoint } from "./geo.js";
import { doctorToday, serviceStatus } from "./service-status.js";

const GOOD_LEVELS = ["Not Busy", "Busy"];
const BUSY_EXTRA_KM = 2; // A busy place is ranked as if it were this much farther
const MAX_REFERRALS = 2;

const sortKm = ({ km, status }) => km + (status.crowd === "Busy" ? BUSY_EXTRA_KM : 0);

// Minutes to this facility: what the patient said, else an estimate from where they are, else null
export function tripMinutes(facility, { origin, travelMins }) {
    if (travelMins !== null) return travelMins;
    return hasPoint(origin) && hasPoint(facility) ? estimateMinutes(distanceKm(origin, facility)) : null;
}

// Confirmed today, a current level that is not Very Busy, and not known to be without a doctor.
// inTime(place) checks the cutoff. Best first.
function rank(facilities, service, from, offers, inTime) {
    return facilities
        .filter((facility) => hasPoint(facility) && doctorToday(facility) !== false && offers(facility, service))
        .map((facility) => {
            const km = distanceKm(from, facility);
            return { facility, status: serviceStatus(facility, service), km, minutes: estimateMinutes(km) };
        })
        .filter((place) => place.status.today === "confirmed" && GOOD_LEVELS.includes(place.status.crowd) && inTime(place))
        .sort((a, b) => sortKm(a) - sortKm(b));
}

// offers(facility, service) says if the facility has the service.
// from is { lat, lng }. nowMins is minutes since midnight. km is a straight line, minutes is by car.
// travelMins is the trip the patient gave, or null to use the estimate.
export function recommend(facilities, service, from, nowMins, offers, limit = 3, travelMins = null) {
    if (!service || service === "all" || !hasPoint(from)) return [];
    // "unknown" is left out too: without a clear cutoff we cannot say they will arrive in time
    const inTime = ({ status, minutes }) => ["ok", "soon"].includes(checkTrip(status.cutoff, travelMins ?? minutes, nowMins).status);
    return rank(facilities, service, from, offers, inTime).slice(0, limit);
}

const LEVEL_KM = { "Not Busy": 0, Busy: BUSY_EXTRA_KM };
const LAST_KM = 1000; // Farther than anywhere in the city, so these come last in their group

// 0 = can go now, 1 = call first, 2 = closed or too late, 3 = not available today
export function groupOf(facility, status, trip, nowMins) {
    if (status.today === "unavailable") return 3;
    const { status: time } = checkTrip(status.cutoff, trip, nowMins);
    if (time === "closed" || time === "late") return 2;
    const isSure = status.today === "confirmed" && status.crowd !== "Unknown" && time !== "unknown" && doctorToday(facility) !== false;
    return isSure ? 0 : 1;
}

// The order of the whole list. Agrees with recommend: its first place is always first here too.
// state needs service, origin and travelMins. Places that tie stay in the order they came in.
export function orderPlaces(facilities, state, nowMins, offers) {
    const { service, origin, travelMins } = state;
    const isOne = Boolean(service) && service !== "all";
    const [best] = recommend(facilities, service, origin, nowMins, offers, 1, travelMins);
    const kmTo = (facility) => {
        if (!hasPoint(origin)) return 0;
        return hasPoint(facility) ? distanceKm(origin, facility) : LAST_KM;
    };
    return facilities
        .map((facility) => {
            if (!isOne) return { facility, group: 0, km: kmTo(facility) };
            const status = serviceStatus(facility, service);
            const group = groupOf(facility, status, tripMinutes(facility, state), nowMins);
            // A level only counts for places that can still be visited
            return { facility, group, km: kmTo(facility) + (group === 0 ? LEVEL_KM[status.crowd] ?? LAST_KM : 0) };
        })
        .sort((a, b) => (b.facility === best?.facility) - (a.facility === best?.facility) || a.group - b.group || a.km - b.km)
        .map(({ facility }) => facility);
}

// Other places to try when this one is Very Busy, closed or without the service today.
// origin is where the patient starts, or null to look near this facility.
// travelMins is the trip the patient gave, or null when they gave none.
export function referFrom(facility, facilities, service, { origin, travelMins, nowMins, offers }) {
    const from = hasPoint(origin) ? origin : facility;
    if (!service || service === "all" || !hasPoint(from)) return [];
    const others = facilities.filter(({ id }) => id !== facility.id);
    const inTime = ({ status }) => ["open", "ok", "soon"].includes(checkTrip(status.cutoff, travelMins, nowMins).status);
    return rank(others, service, from, offers, inTime).slice(0, MAX_REFERRALS);
}
