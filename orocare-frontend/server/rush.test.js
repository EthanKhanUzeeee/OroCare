// Run with: npm test. Needs no internet.
import assert from "node:assert/strict";
import test from "node:test";
import { rushPlaces } from "../src/js/recommend.js";

const HERE = { lat: 8.48, lng: 124.64 };
const TEN_AM = 600;
const now = Date.now();
const LEVELS = { n: "Not Busy", o: "Not Busy", b: "Busy", v: "Very Busy" };

// place("a", 1, { lab: "n" }) is 1 km away and Not Busy for lab. "x" = cancelled today, "c" = already closed,
// "o" = Not Busy 70 minutes ago.
const place = (id, km, levels, extra = {}) => ({
    id, lat: HERE.lat + km / 111.195, lng: HERE.lng, doctorIn: true, detailsAt: now, ...extra,
    serviceStates: Object.fromEntries(Object.entries(levels).map(([service, level]) => [service, {
        service, today: level === "x" ? "unavailable" : "confirmed", todayAt: now, crowd: LEVELS[level] ?? "Not Busy", crowdAt: level === "o" ? now - 70 * 60000 : now,
        cutoff: level === "c" ? "9:00 AM" : "4:00 PM",
    }])),
});
const offers = (facility, key) => key in facility.serviceStates;
const find = (places, services, origin = HERE) => {
    const { kind, places: found } = rushPlaces(places, services, origin, TEN_AM, offers);
    return [kind, ...found.map(({ facility, missing }) => [facility.id, ...missing.map(({ key, isOffered }) => `${isOffered ? "today" : "never"}:${key}`)].join(" "))];
};
const THREE = ["consultation", "lab", "medcert"];

test("one service: only Not Busy places, nearest first, no second list", () => {
    const places = [place("far", 5, { lab: "n" }), place("near", 1, { lab: "n" }), place("busy", 0.5, { lab: "b" })];
    assert.deepEqual(find(places, ["lab"]), ["calm", "near", "far"]);
    assert.deepEqual(find([place("busy", 1, { lab: "b" })], ["lab"]), ["none"]);
    assert.deepEqual(find(places, ["lab"], null), ["none"]);
    assert.deepEqual(find(places, []), ["none"]);
});

test("several: Not Busy for all comes before everything else", () => {
    const places = [place("mostly", 1, { consultation: "n", lab: "n", medcert: "b" }), place("calm", 9, { consultation: "n", lab: "n", medcert: "n" })];
    assert.deepEqual(find(places, THREE), ["calm", "calm"]);
});

test("none is Not Busy for all: most of them, nearest first", () => {
    const places = [
        place("a", 1, { consultation: "v", lab: "v", medcert: "b" }),
        place("c", 3, { consultation: "n", lab: "b", medcert: "n" }),
        place("b", 2, { consultation: "n", lab: "n", medcert: "b" }),
    ];
    assert.deepEqual(find(places, THREE), ["mostly", "b", "c"]);
    assert.deepEqual(find([place("half", 1, { consultation: "n", lab: "b" }), place("busy", 0.5, { consultation: "b", lab: "b" })], ["consultation", "lab"]), ["mostly", "half"]);
});

test("busy everywhere: still the places that offer all of them", () => {
    assert.deepEqual(find([place("a", 1, { consultation: "v", lab: "b", medcert: "n" })], THREE), ["offered", "a"]);
    const noDoctor = place("d", 1, { consultation: "n", lab: "n", medcert: "n" }, { doctorIn: false });
    assert.deepEqual(find([noDoctor], THREE), ["offered", "d"]);
});

test("no place can do all of them: the ones that can do the most, and what is missing", () => {
    const places = [
        place("two", 5, { consultation: "n", lab: "b" }),
        place("one", 1, { consultation: "n" }),
        place("late", 2, { consultation: "n", lab: "n", medcert: "c" }),
    ];
    assert.deepEqual(find(places, THREE), ["partly", "late today:medcert", "two never:medcert"]);
    assert.deepEqual(find([place("off", 1, { consultation: "x", lab: "c" })], THREE), ["none"]);
});

test("a level from more than an hour ago is not Not Busy right now", () => {
    assert.deepEqual(find([place("old", 1, { lab: "o" }), place("fresh", 5, { lab: "n" })], ["lab"]), ["calm", "fresh"]);
    assert.deepEqual(find([place("old", 1, { lab: "o" }), place("busy", 0.5, { lab: "b" })], ["lab"]), ["earlier", "old"]);
    assert.deepEqual(find([place("a", 1, { consultation: "n", lab: "o" })], ["consultation", "lab"]), ["mostly", "a"]);
    assert.deepEqual(find([place("a", 1, { consultation: "o", lab: "o" })], ["consultation", "lab"]), ["offered", "a"]);
});