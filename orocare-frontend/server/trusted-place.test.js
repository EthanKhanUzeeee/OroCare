// Run with: npm test. The trusted place: saving it, and planning around it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { withStatus } from "../src/js/service-status.js";
import { createPlan, planTrip } from "../src/js/trip-plan.js";
import { loadTrusted, saveTrusted } from "../src/js/trusted-place.js";

const HERE = { lat: 8.4809, lng: 124.6355 };
const place = (id, km, services) => ({ id, name: id, opens: "8:00 AM", lat: HERE.lat + km / 111, lng: HERE.lng, services });
const DIRECTORY = [place("near", 1, ["consultation", "lab", "refill"]), place("trusted", 4, ["consultation", "refill"])];
const offers = (f, key) => f.services.includes(key);
const live = (refillToday = "confirmed") => withStatus(DIRECTORY, {
    facilities: DIRECTORY.map(({ id, services }) => ({
        facility: id,
        services: services.map((service) => ({
            service, today: id === "trusted" && service === "refill" ? refillToday : "confirmed",
            todayAt: Date.now(), crowd: "Unknown", crowdAt: null, cutoff: "4:00 PM", sample: true,
        })),
    })),
});
const trip = (changes, facilities = live()) => planTrip(facilities, {
    ...createPlan(["consultation", "refill"]), spot: HERE, leaveAt: 480, hasPrescription: false, usesFreeBenefit: false, trustedId: "trusted", ...changes,
}, offers, 470);
const stops = ({ today }) => today.map((s) => `${s.stop} ${s.facilityId}`);

test("the trusted place wins over a nearer one", () => {
    assert.deepEqual(stops(trip({ trustedId: null })), ["consultation near", "refill near"]);
    assert.deepEqual(stops(trip()), ["consultation trusted", "refill trusted"]);
});

test("another place is used only for what the trusted place does not have", () => {
    const result = trip({ stops: ["consultation", "lab"], hasLabRequest: false });
    assert.deepEqual(stops(result), ["consultation trusted", "lab near"]);
});

test("a service that the trusted place cancelled today waits for another day", () => {
    const result = trip({}, live("unavailable"));
    assert.deepEqual(stops(result), ["consultation trusted"]);
    assert.deepEqual(result.anotherDay, [{ stop: "refill", reason: "unavailable" }]);
});

test("the free benefit keeps the check-up at the registered clinic", () => {
    const result = trip({ stops: ["consultation"], usesFreeBenefit: true, registeredClinicId: "near" });
    assert.deepEqual(stops(result), ["consultation near"]);
});

test("the choice is saved, and can be removed", () => {
    const items = new Map();
    const storage = () => ({ getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value), removeItem: (key) => items.delete(key) });
    assert.equal(loadTrusted(DIRECTORY, storage), null);
    assert.equal(saveTrusted("trusted", storage), true);
    assert.equal(loadTrusted(DIRECTORY, storage), "trusted");
    assert.equal(loadTrusted([], storage), null); // no longer in the list
    saveTrusted(null, storage);
    assert.equal(loadTrusted(DIRECTORY, storage), null);
});

test("blocked storage does not break the page", () => {
    const blocked = () => { throw new Error("blocked"); };
    assert.equal(loadTrusted(DIRECTORY, blocked), null);
    assert.equal(saveTrusted("trusted", blocked), false);
});
