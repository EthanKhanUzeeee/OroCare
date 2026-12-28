// Run with: npm test. The trusted place: saving it, and starting a plan there.
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildDetails } from "../src/js/facility-details.js";
import { shortStatus } from "../src/js/patientView.js";
import { createPlan } from "../src/js/plan-view.js";
import { isHealthCenter, loadTrusted, planPlaceAfterChange, saveTrusted, trustedFirst } from "../src/js/trusted-place.js";

const PLACES = [{ id: "near" }, { id: "trusted" }, { id: "far" }];

test("the choice is saved, and can be removed", () => {
    const items = new Map();
    const storage = () => ({ getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value), removeItem: (key) => items.delete(key) });
    assert.equal(loadTrusted(PLACES, storage), null);
    assert.equal(saveTrusted("trusted", storage), true);
    assert.equal(loadTrusted(PLACES, storage), "trusted");
    assert.equal(loadTrusted([], storage), null); // no longer in the list
    saveTrusted(null, storage);
    assert.equal(loadTrusted(PLACES, storage), null);
});

test("blocked storage does not break the page", () => {
    const blocked = () => { throw new Error("blocked"); };
    assert.equal(loadTrusted(PLACES, blocked), null);
    assert.equal(saveTrusted("trusted", blocked), false);
});

test("a new plan starts at the trusted place", () => {
    assert.equal(createPlan("all", "trusted").facilityId, "trusted");
    assert.equal(createPlan("all").facilityId, null);
    assert.deepEqual(createPlan("lab", "trusted").needs, ["lab"]);
});

test("changing the trusted place moves the plan, but not a place chosen by hand", () => {
    assert.equal(planPlaceAfterChange("trusted", "trusted", "far"), "far");
    assert.equal(planPlaceAfterChange("trusted", "trusted", null), null);
    assert.equal(planPlaceAfterChange(null, null, "far"), "far");
    assert.equal(planPlaceAfterChange("near", "trusted", "far"), "near");
});

test("the trusted place is first in the list and the others keep their order", () => {
    assert.deepEqual(trustedFirst(PLACES, "trusted").map(({ id }) => id), ["trusted", "near", "far"]);
    assert.deepEqual(trustedFirst(PLACES, null), PLACES);
});

test("knows a health center from a hospital", () => {
    assert.equal(isHealthCenter({ name: "Carmen Barangay Health Center" }), true);
    assert.equal(isHealthCenter({ name: "Maria Reyna Hospital" }), false);
});

test("the bar is about the chosen service only, and says when the place does not have it", () => {
    const facility = {
        id: "a", name: "A Hospital", type: "Public", barangay: "Carmen", services: ["Dental"], doctorIn: true, detailsAt: Date.now(), note: "",
        serviceStates: { dental: { service: "dental", today: "confirmed", todayAt: Date.now() - 80 * 60000, crowd: "Not Busy", crowdAt: Date.now() - 80 * 60000, cutoff: null, sample: false } },
    };
    const state = (service, trustedId = null) => ({ service, lang: "en", live: "ok", trustedId });
    assert.equal(shortStatus(facility, state("all")), null);
    assert.deepEqual(shortStatus(facility, state("vaccination")), { name: "Vaccination", text: "Not offered here" });
    const { text, ago, isOld } = shortStatus(facility, state("dental"));
    assert.deepEqual([text, ago, isOld], ["Not Busy", "1h ago", true]);

    const missing = buildDetails(facility, state("vaccination"));
    assert.match(missing.visit, /Child Vaccination is not offered here/);
    assert.equal(missing.bring, "");
    assert.match(buildDetails(facility, state("dental")).trusted, /Save as my hospital/);
    assert.match(buildDetails(facility, state("dental", "a")).trusted, /Change my hospital/);
});