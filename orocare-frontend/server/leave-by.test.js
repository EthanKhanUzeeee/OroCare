// Run with: npm test. Needs no internet.
import assert from "node:assert/strict";
import test from "node:test";
import { leaveBy } from "../src/js/cutoff.js";
import { orderPlaces, recommend, tripMinutes } from "../src/js/recommend.js";

const HERE = { lat: 8.48, lng: 124.64 };
const TEN_AM = 600;
const offers = (facility, service) => facility.services.includes(service);
const kmNorth = (km) => ({ lat: HERE.lat + km / 111.195, lng: HERE.lng });
const place = (id, km, { crowd = "Not Busy", cutoff = "4:00 PM", today = "confirmed", ...extra } = {}) => {
    const dental = { service: "dental", today, todayAt: Date.now(), crowd, crowdAt: Date.now(), cutoff, sample: false };
    return { id, ...kmNorth(km), doctorIn: true, detailsAt: Date.now(), services: ["dental"], serviceStates: { dental }, ...extra };
};
const order = (all, state = {}) =>
    orderPlaces(all, { service: "dental", origin: HERE, travelMins: null, ...state }, TEN_AM, offers).map(({ id }) => id);

test("leave by keeps 15 minutes to spare and rounds down to 5", () => {
    assert.equal(leaveBy(960, 20, TEN_AM), 925);
    assert.equal(leaveBy(960, 22, TEN_AM), 920);
    assert.equal(leaveBy(640, 20, TEN_AM), 605);
    assert.equal(leaveBy(635, 20, TEN_AM), null); // Already time to go
});

test("a typed trip length wins over the estimate", () => {
    const far = place("a", 10);
    assert.equal(tripMinutes(far, { origin: HERE, travelMins: null }), 42);
    assert.equal(tripMinutes(far, { origin: HERE, travelMins: 75 }), 75);
    assert.equal(tripMinutes(far, { origin: null, travelMins: null }), null);
    // 75 minutes from 10:00 misses an 11:00 cutoff, though the estimate would not
    const early = place("a", 1, { cutoff: "11:00 AM" });
    assert.equal(recommend([early], "dental", HERE, TEN_AM, offers, 1).length, 1);
    assert.equal(recommend([early], "dental", HERE, TEN_AM, offers, 1, 75).length, 0);
});

test("order: suitable, then unsure, then too late, then not available", () => {
    const all = [
        place("none", 0.1, { today: "unavailable" }), place("closed", 0.2, { cutoff: "9:00 AM" }), place("scheduled", 0.3, { today: "scheduled" }),
        place("noDoctor", 0.4, { doctorIn: false }), place("veryBusy", 0.5, { crowd: "Very Busy" }), place("free", 5), place("busy", 1, { crowd: "Busy" }),
    ];
    assert.deepEqual(order(all), ["busy", "free", "veryBusy", "scheduled", "noDoctor", "closed", "none"]);
});

test("the best match is always first in the list", () => {
    const all = [place("veryBusy", 0.1, { crowd: "Very Busy" }), place("far", 30), place("noPoint", 0, { lat: undefined })];
    assert.equal(recommend(all, "dental", HERE, TEN_AM, offers, 1)[0].facility.id, "far");
    assert.equal(order(all)[0], "far");
});

test("without a service the order is by distance, and without a place it stays as listed", () => {
    const all = [place("b", 2), place("a", 1)];
    assert.deepEqual(order(all, { service: "all" }), ["a", "b"]);
    assert.deepEqual(order(all, { service: "all", origin: null }), ["b", "a"]);
});
