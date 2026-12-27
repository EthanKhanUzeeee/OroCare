// Run with: npm test. Needs no internet.
import assert from "node:assert/strict";
import test from "node:test";
import { orderPlaces, recommend } from "../src/js/recommend.js";

const HERE = { lat: 8.48, lng: 124.64 };
const TEN_AM = 600;
const offers = (facility, service) => facility.services.includes(service);
const kmNorth = (km) => ({ lat: HERE.lat + km / 111.195, lng: HERE.lng });
const place = (id, km, { crowd = "Not Busy", cutoff = "4:00 PM", today = "confirmed", ...extra } = {}) => {
    const dental = { service: "dental", today, todayAt: Date.now(), crowd, crowdAt: Date.now(), cutoff, sample: false };
    return { id, ...kmNorth(km), doctorIn: true, detailsAt: Date.now(), services: ["dental"], serviceStates: { dental }, ...extra };
};
const order = (all, state = {}) =>
    orderPlaces(all, { service: "dental", origin: HERE, ...state }, TEN_AM, offers).map(({ id }) => id);

test("order: suitable, then unsure, then closed, then not available", () => {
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
