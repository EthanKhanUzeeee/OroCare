// Run with: npm test. The trusted place: saving it, and starting a plan there.
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildDetails } from "../src/js/facility-details.js";
import { buildServiceDetails } from "../src/js/service-details.js";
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
    assert.equal(createPlan([], "trusted").facilityId, "trusted");
    assert.equal(createPlan([]).facilityId, null);
    assert.deepEqual(createPlan(["lab", "dental"], "trusted").needs, ["lab", "dental"]);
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

test("the details show each doctor, and a service that is off grays out its doctors", () => {
    const now = Date.now();
    const doctor = (service, name, state, note = "") => ({ service, name, specialty: "", state, note, placeholder: false });
    const facility = {
        id: "a", name: "A Hospital", type: "Public", barangay: "Carmen", services: ["Dental", "Prenatal"], doctorIn: true, detailsAt: now, note: "",
        doctors: [doctor("dental", "Dr. Out", "out", "Available from 1:00 PM"), doctor("dental", "Dr. <b>", "break", "Back at 1:00 PM"), doctor("prenatal", "Dr. Off", "in", "Hidden")],
        serviceStates: {
            dental: { service: "dental", today: "confirmed", todayAt: now, crowd: "Unknown", crowdAt: null, cutoff: null, sample: false },
            prenatal: { service: "prenatal", today: "unavailable", todayAt: now, crowd: "Unknown", crowdAt: null, cutoff: null, sample: false },
        },
    };
    const state = { service: "all", lang: "en", live: "ok", trustedId: null };
    const { doctors } = buildDetails(facility, state);
    assert.ok(doctors.indexOf("On a Break") < doctors.indexOf("Not In"));
    assert.ok(doctors.includes("Dr. &lt;b&gt;") && doctors.includes("Back at 1:00 PM") && doctors.includes("Available from 1:00 PM"));
    assert.ok(doctors.includes("doc-box is-off") && !doctors.includes("Hidden"));
    // The window of one service is only about that service
    const dental = buildServiceDetails(facility, "dental", state);
    assert.ok(dental.includes("What to Bring") && dental.includes("Back at 1:00 PM") && !dental.includes("Dr. Off"));
    const prenatal = buildServiceDetails(facility, "prenatal", state);
    assert.ok(prenatal.includes("No reason given") && prenatal.includes("doc-box is-off") && !prenatal.includes("Hidden"));
    assert.equal(buildServiceDetails(facility, "lab", state), "");
    // Yesterday's marks do not count
    const old = buildDetails({ ...facility, detailsAt: now - 26 * 3600000 }, state).doctors;
    assert.ok(!old.includes("On a Break") && old.includes("Not Confirmed"));
    assert.match(buildDetails({ ...facility, doctors: [] }, state).doctors, /A doctor is in today/);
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
    assert.doesNotMatch(missing.available, / open>/);
    // The chosen service is open, with what to bring
    assert.match(buildDetails(facility, state("dental")).available, / open>[\s\S]*What to Bring/);
    assert.match(buildDetails(facility, state("dental")).trusted, /Save as My Hospital/);
    assert.match(buildDetails(facility, state("dental", "a")).trusted, /Change My Hospital/);
});

test("Plan My Visit is in the details of the saved place only with several services chosen", () => {
    const facility = { id: "a", name: "A Hospital", type: "Public", barangay: "Carmen", services: ["Dental", "Prenatal"], doctorIn: true, detailsAt: Date.now(), note: "", serviceStates: {} };
    const actions = (services, trustedId) => buildDetails(facility, { service: "all", services, lang: "en", live: "ok", trustedId }).actions;
    assert.match(actions(["dental", "prenatal"], "a"), /Plan My Visit/);
    assert.doesNotMatch(actions(["dental"], "a"), /Plan My Visit/);
    assert.doesNotMatch(actions(["dental", "prenatal"], "b"), /Plan My Visit/);
});
