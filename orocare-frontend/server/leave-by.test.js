// Run with: npm test. Needs no internet.
import assert from "node:assert/strict";
import test from "node:test";
import { checkCutoff } from "../src/js/cutoff.js";
import { groupOf, orderPlaces, rushPlaces } from "../src/js/recommend.js";

const HERE = { lat: 8.48, lng: 124.64 };
const TEN_AM = 600;
const kmNorth = (km) => ({ lat: HERE.lat + km / 111.195, lng: HERE.lng });
const place = (id, km, { crowd = "Not Busy", cutoff = "4:00 PM", today = "confirmed", ...extra } = {}) => {
    const dental = { service: "dental", today, todayAt: Date.now(), crowd, crowdAt: Date.now(), cutoff, sample: false };
    return { id, ...kmNorth(km), doctorIn: true, detailsAt: Date.now(), services: ["dental"], serviceStates: { dental }, ...extra };
};
const order = (all, state = {}) =>
    orderPlaces(all, { services: ["dental"], origin: HERE, ...state }, TEN_AM).map(({ id }) => id);

test("cutoff: only the clock counts, and the last hour is marked", () => {
    const check = (text) => { const { status, left } = checkCutoff(text, TEN_AM); return [status, left]; };
    assert.deepEqual(check("4:00 PM"), ["open", 360]);
    assert.deepEqual(check("11:01 AM"), ["open", 61]);
    assert.deepEqual(check("11:00 AM"), ["soon", 60]);
    assert.deepEqual(check("10:01 AM"), ["soon", 1]);
    assert.deepEqual(check("10:00 AM"), ["closed", null]);
    assert.deepEqual(check(null), ["unknown", null]);
});

test("order: suitable, then call first, then the ones that are not available now", () => {
    const all = [
        place("none", 0.1, { today: "unavailable" }), place("closed", 0.2, { cutoff: "9:00 AM" }), place("scheduled", 0.3, { today: "scheduled" }),
        place("noDoctor", 0.4, { doctorIn: false }), place("veryBusy", 0.5, { crowd: "Very Busy" }), place("free", 5), place("busy", 1, { crowd: "Busy" }),
    ];
    assert.deepEqual(order(all), ["busy", "free", "veryBusy", "noDoctor", "none", "closed", "scheduled"]);
});

test("several services: the places that have the most of them come first", () => {
    const withLab = (f, today, crowd = "Not Busy") => {
        f.serviceStates.lab = { ...f.serviceStates.dental, service: "lab", today, crowd };
        return f;
    };
    const all = [withLab(place("one", 0.1), "unavailable"), withLab(place("both", 9), "confirmed"), withLab(place("bothBusy", 8.5), "confirmed", "Busy"), place("noLab", 0.2)];
    assert.deepEqual(order(all, { services: ["dental", "lab"] }), ["both", "bothBusy", "one", "noLab"]);
});

test("Busy counts as 2 km farther", () => {
    assert.deepEqual(order([place("busy", 1, { crowd: "Busy" }), place("free", 2.9)]), ["free", "busy"]);
    assert.deepEqual(order([place("busy", 1, { crowd: "Busy" }), place("free", 3.1)]), ["busy", "free"]);
});

test("without a location: least busy first, and places that tie stay as listed", () => {
    const all = [place("full", 1, { crowd: "Very Busy" }), place("busy", 1, { crowd: "Busy" }), place("free", 9), place("free2", 1)];
    assert.deepEqual(order(all, { origin: null }), ["free", "free2", "busy", "full"]);
});

test("groups: 0 can go now, 1 call first, 2 walk-ins ended, 3 not available", () => {
    const group = (extra) => {
        const f = place("a", 1, extra);
        return groupOf(f, { ...f.serviceStates.dental }, TEN_AM);
    };
    assert.deepEqual([group({}), group({ today: "scheduled" }), group({ cutoff: "9:00 AM" }), group({ today: "unavailable" })], [0, 1, 2, 3]);
});

test("without a service the order is by distance, and without a place it stays as listed", () => {
    const all = [place("b", 2), place("a", 1)];
    assert.deepEqual(order(all, { services: [] }), ["a", "b"]);
    assert.deepEqual(order(all, { services: [], origin: null }), ["b", "a"]);
});

test("in a rush: only Not Busy places with time left, nearest first. How long the trip takes is not guessed", () => {
    const offers = (facility, service) => facility.services.includes(service);
    const all = [
        place("far", 9), place("near", 2), place("mid", 4), place("busy", 1, { crowd: "Busy" }), place("full", 1, { crowd: "Very Busy" }),
        place("scheduled", 1, { today: "scheduled" }), place("closed", 1, { cutoff: "9:00 AM" }), place("veryFar", 60, { cutoff: "11:00 AM" }),
        place("noDoctor", 1, { doctorIn: false }), place("other", 1, { services: ["lab"] }),
    ];
    const ids = (origin) => rushPlaces(all, ["dental"], origin, TEN_AM, offers).places.map(({ facility }) => facility.id);
    assert.deepEqual(ids(HERE), ["near", "mid", "far", "veryFar"]);
    assert.deepEqual(ids(null), []);
});