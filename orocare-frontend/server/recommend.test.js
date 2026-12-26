// Run with: npm test. Needs no internet.
import assert from "node:assert/strict";
import test from "node:test";
import { distanceKm, estimateMinutes, locate } from "../src/js/geo.js";
import { recommend, referFrom } from "../src/js/recommend.js";
import { embedUrl, googleMapsUrl } from "../src/js/route-map.js";
import { STAFF_LEVEL_EXPIRY } from "../src/js/service-status.js";

const HERE = { lat: 8.48, lng: 124.64 };
const TEN_AM = 600;
const offers = (facility, service) => facility.services.includes(service);
const kmNorth = (km) => ({ lat: HERE.lat + km / 111.195, lng: HERE.lng });
// extra holds facility fields and, for the dental service, crowd, cutoff, today and age (ms since staff set them)
const place = (id, km, { crowd = "Not Busy", cutoff = "4:00 PM", today = "confirmed", age = 0, ...extra } = {}) => {
    const at = Date.now() - age;
    const dental = { service: "dental", today, todayAt: Date.now(), crowd, crowdAt: at, cutoff, sample: false };
    return { id, ...kmNorth(km), doctorIn: true, detailsAt: Date.now(), services: ["dental"], serviceStates: { dental }, ...extra };
};
const ids = (facilities, { service = "dental", now = TEN_AM, limit } = {}) =>
    recommend(facilities, service, HERE, now, offers, limit).map(({ facility }) => facility.id);

test("distance and driving time", () => {
    assert.equal(distanceKm(HERE, HERE), 0);
    assert.ok(Math.abs(distanceKm(HERE, kmNorth(5)) - 5) < 0.01);
    assert.equal(estimateMinutes(0), 1);
    assert.equal(estimateMinutes(10), 42);
});

test("nearest first, 3 at most", () => {
    const all = [place("d", 4), place("b", 2), place("a", 1), place("c", 3)];
    assert.deepEqual(ids(all), ["a", "b", "c"]);
    assert.deepEqual(ids(all, { limit: 1 }), ["a"]);
    const [first] = recommend(all, "dental", HERE, TEN_AM, offers);
    assert.deepEqual([first.status.crowd, first.status.cutoff, first.minutes], ["Not Busy", "4:00 PM", 4]);
});

test("leaves out places that do not suit", () => {
    const out = {
        veryBusy: { crowd: "Very Busy" }, unknown: { crowd: "Unknown" }, noDoctor: { doctorIn: false }, notOffered: { services: ["lab"] },
        noPoint: { lat: undefined }, closed: { cutoff: "9:00 AM" }, noCutoff: { cutoff: null },
        old: { age: STAFF_LEVEL_EXPIRY + 60000 }, scheduled: { today: "scheduled" }, unavailable: { today: "unavailable" },
        notKnown: { today: null }, noAnswer: { serviceStates: {} },
    };
    assert.deepEqual(ids(Object.entries(out).map(([id, extra]) => place(id, 1, extra))), []);
    assert.deepEqual(ids([place("fresh", 1, { age: 60000 })]), ["fresh"]);
    assert.deepEqual(ids([place("doctorUnknown", 1, { doctorIn: null })]), ["doctorUnknown"]);
});

test("no single service or no starting point gives nothing", () => {
    const all = [place("a", 1)];
    assert.deepEqual(ids(all, { service: "all" }), []);
    assert.deepEqual(ids(all, { service: "" }), []);
    assert.deepEqual(recommend(all, "dental", null, TEN_AM, offers), []);
});

test("Busy counts as 2 km farther", () => {
    assert.deepEqual(ids([place("busy", 1, { crowd: "Busy" }), place("free", 2.9)]), ["free", "busy"]);
    assert.deepEqual(ids([place("busy", 1, { crowd: "Busy" }), place("free", 3.1)]), ["busy", "free"]);
});

test("leaves out a place the patient would reach at or after the cutoff", () => {
    const far = [place("far", 10)]; // 42 minutes
    assert.deepEqual(ids(far, { now: 960 - 43 }), ["far"]);
    assert.deepEqual(ids(far, { now: 960 - 42 }), []);
});

test("try another place: 2 at most, near this facility or the patient's start", () => {
    const here = place("here", 0, { crowd: "Very Busy" });
    const all = [here, place("d", 4), place("a", 1), place("c", 3), place("full", 0.5, { crowd: "Very Busy" })];
    const refer = (options, list = all) =>
        referFrom(here, list, "dental", { origin: null, travelMins: null, nowMins: TEN_AM, offers, ...options }).map(({ facility }) => facility.id);
    assert.deepEqual(refer({}), ["a", "c"]);
    assert.deepEqual(refer({ origin: kmNorth(5) }), ["d", "c"]);
    assert.deepEqual(refer({ nowMins: 960 }), []);
    // The trip the patient gave must fit the cutoff
    assert.deepEqual(refer({ travelMins: 300, nowMins: 700 }), []);
    assert.deepEqual(refer({ travelMins: 20 }), ["a", "c"]);
    assert.deepEqual(refer({}, [here]), []);
});

test("location: says when it is not available", async () => {
    await assert.rejects(locate(), { code: "unavailable" }); // Node has no geolocation
});

test("Google Maps links", () => {
    const f = { name: "A & B", barangay: "Carmen", placeId: "XYZ" };
    const text = "A%20%26%20B%2C%20Carmen%2C%20Cagayan%20de%20Oro%2C%20Philippines";
    assert.equal(embedUrl(f, HERE), `https://www.google.com/maps?saddr=8.48,124.64&daddr=${text}&dirflg=d&output=embed`);
    assert.equal(embedUrl(f, null), `https://www.google.com/maps?q=${text}&output=embed`);
    assert.equal(googleMapsUrl(f, HERE), `https://www.google.com/maps/dir/?api=1&origin=8.48,124.64&destination=${text}&destination_place_id=XYZ&travelmode=driving`);
    assert.equal(googleMapsUrl({ ...f, placeId: undefined }, null), `https://www.google.com/maps/dir/?api=1&destination=${text}&travelmode=driving`);
});
