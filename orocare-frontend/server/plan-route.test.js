// Run with: npm test. Every place and time here is made up. The numbered tests match the Multi-Stop Care Route guide.
import assert from "node:assert/strict";
import { test } from "node:test";
import { formatTime, parseTime } from "../src/js/cutoff.js";
import { planRoute } from "../src/js/plan-route.js";

const DATE = "2026-12-26";
const TODAY = Date.parse("2026-12-26T07:30:00+08:00");
const YESTERDAY = Date.parse("2026-12-25T16:00:00+08:00");

const TRAVEL = {
    home: { a: 20, b: 45, c: 40, d: 50, e: 15 },
    a: { b: 25, c: 20, d: 30, e: 10 },
    b: { c: 10, d: 15, e: 30 },
    c: { d: 20, e: 25 },
    d: { e: 35 },
};

const service = (opens, cutoff, acceptsFreeBenefit = null) => ({
    opensAt: parseTime(opens), cutoffAt: parseTime(cutoff), today: "confirmed", todayAt: TODAY, acceptsFreeBenefit,
});

// changes: { "b.lab": { today: "unavailable" } } edits one service
function places(changes = {}) {
    const list = [
        { id: "a", name: "Clinic A", services: { consultation: service("8:00 AM", "11:00 AM", true), medcert: service("8:00 AM", "3:00 PM") } },
        {
            id: "b", name: "Clinic B", services: {
                consultation: service("8:00 AM", "10:00 AM", true), lab: service("7:00 AM", "2:00 PM"), refill: service("8:00 AM", "4:00 PM", true),
            },
        },
        { id: "c", name: "Clinic C", services: { refill: service("8:00 AM", "5:00 PM", true) } },
        { id: "d", name: "Clinic D", services: { lab: service("7:00 AM", "12:00 PM") } },
        { id: "e", name: "Clinic E", services: { refill: service("8:00 AM", "6:00 PM", false) } },
    ];
    for (const [where, change] of Object.entries(changes)) {
        const [id, key] = where.split(".");
        Object.assign(list.find((f) => f.id === id).services[key], change);
    }
    return list;
}

const BASE = {
    date: DATE, stops: ["consultation", "lab", "refill"], originId: "home", leaveAt: 480, minutesPerStop: 60,
    hasLabRequest: false, hasPrescription: false, waitForResults: false,
    usesFreeBenefit: true, registeredClinicId: "a", lastRideAt: null, doneStops: [], currentPlaceId: null,
};

const plan = (request = {}, changes = {}, travel = TRAVEL) => planRoute(places(changes), travel, { ...BASE, ...request });
const route = ({ today }) => today.map((s) => `${s.stop} ${s.facilityId} ${formatTime(s.arriveAt)}`);
const moved = ({ anotherDay }) => anotherDay.map(({ stop, reason }) => `${stop} ${reason}`);

function check(result, message, stops, finish) {
    assert.deepEqual(route(result), stops);
    assert.equal(result.message, message);
    assert.equal(result.endsAt, parseTime(finish));
}

const LAB_B_OFF = { "b.lab": { today: "unavailable" } };
const NONE_FIT = ["consultation tooLate", "lab needsEarlierStop", "refill needsEarlierStop"];

test("1: check-up first, then the laboratory and medicine in one place", () => {
    const result = plan();
    check(result, "ready", ["consultation a 8:20 AM", "lab b 9:45 AM", "refill b 10:45 AM"], "11:45 AM");
    assert.deepEqual(result.anotherDay, []);
});

test("2: a cancelled laboratory changes the plan", () => {
    check(plan({}, LAB_B_OFF), "ready", ["consultation a 8:20 AM", "refill b 9:45 AM", "lab d 11:00 AM"], "12:00 PM");
});

test("3: planning again keeps the finished check-up", () => {
    const request = { doneStops: ["consultation"], currentPlaceId: "a", leaveAt: parseTime("9:20 AM") };
    check(plan(request, LAB_B_OFF), "ready", ["refill b 9:45 AM", "lab d 11:00 AM"], "12:00 PM");
});

test("4: never replaces the registered clinic", () => {
    const result = plan({}, { "a.consultation": { today: "unavailable" } });
    assert.deepEqual([result.message, result.today, result.endsAt], ["doNotGo", [], null]);
    assert.deepEqual(moved(result), ["consultation unavailable", "lab needsEarlierStop", "refill needsEarlierStop"]);
});

test("5: arriving exactly at the cutoff is too late", () => {
    const result = plan({ leaveAt: parseTime("10:40 AM") });
    assert.equal(result.message, "doNotGo");
    assert.deepEqual(moved(result), NONE_FIT);
});

test("6: one minute before the cutoff is in time", () => {
    check(plan({ leaveAt: parseTime("10:39 AM") }), "ready", ["consultation a 10:59 AM", "lab b 12:24 PM", "refill b 1:24 PM"], "2:24 PM");
});

test("7: a confirmed place wins over fewer places", () => {
    const result = plan({}, { "b.refill": { today: "scheduled" } });
    check(result, "ready", ["consultation a 8:20 AM", "refill c 9:40 AM", "lab b 10:50 AM"], "11:50 AM");
});

test("8: medicine only, with a prescription and no free benefit", () => {
    const result = plan({ stops: ["refill"], hasPrescription: true, usesFreeBenefit: false });
    check(result, "ready", ["refill e 8:15 AM"], "9:15 AM");
    assert.deepEqual(result.today[0].warnings, []);
});

test("9: with the same finish time, fewer places wins", () => {
    const result = plan({ stops: ["consultation", "lab"], usesFreeBenefit: false });
    check(result, "ready", ["consultation b 8:45 AM", "lab b 9:45 AM"], "10:45 AM");
});

test("10: waiting for results moves the medicine", () => {
    const result = plan({ waitForResults: true });
    check(result, "partial", ["consultation a 8:20 AM", "lab b 9:45 AM"], "10:45 AM");
    assert.deepEqual(moved(result), ["refill waitForResults"]);
});

test("never adds a check-up, only a warning", () => {
    const lab = plan({ stops: ["lab"], usesFreeBenefit: false });
    assert.deepEqual(lab.today.map((s) => s.stop), ["lab"]);
    assert.deepEqual(lab.today[0].warnings, ["mayNeedRequest"]);
    const refill = plan({ stops: ["refill"], usesFreeBenefit: false });
    assert.deepEqual(refill.today[0].warnings, ["mayNeedPrescription"]);
    assert.deepEqual(plan({ stops: ["lab"], hasLabRequest: true }).today[0].warnings, ["askCoveredLab"]);
});

test("call first when the only place is not confirmed today", () => {
    const only = { stops: ["consultation"] };
    for (const change of [{ today: "scheduled" }, { today: null, todayAt: null }, { todayAt: YESTERDAY }, { todayAt: null }]) {
        const result = plan(only, { "a.consultation": change });
        assert.equal(result.message, "callFirst");
        assert.notEqual(result.today[0].status, "confirmed");
    }
    // Yesterday's cancellation says nothing about today
    assert.equal(plan(only, { "a.consultation": { today: "unavailable", todayAt: YESTERDAY } }).message, "callFirst");
});

test("last ride home", () => {
    assert.equal(plan({ lastRideAt: 720 }).mayMissLastRide, true);
    assert.equal(plan({ lastRideAt: parseTime("12:30 PM") }).mayMissLastRide, false);
    assert.equal(plan().mayMissLastRide, false);
    // Nothing fits and the patient is still at home
    assert.equal(plan({ leaveAt: 700, lastRideAt: 700 }).mayMissLastRide, false);
    // Nothing fits, but the patient is already out: 11:40 at A plus 20 minutes home
    const out = { leaveAt: 700, currentPlaceId: "a" };
    assert.equal(plan({ ...out, lastRideAt: 719 }).mayMissLastRide, true);
    assert.equal(plan({ ...out, lastRideAt: 720 }).mayMissLastRide, false);
});

test("the certificate comes after the check-up", () => {
    const result = plan({ stops: ["medcert", "consultation"] });
    assert.deepEqual(route(result), ["consultation a 8:20 AM", "medcert a 9:20 AM"]);
});

test("a request and a prescription free the order, but all chosen stops are kept", () => {
    const result = plan({ hasLabRequest: true, hasPrescription: true }, { "a.consultation": { today: "unavailable" } });
    assert.deepEqual(result.today.map((s) => s.stop), ["lab", "refill"]);
    assert.deepEqual(moved(result), ["consultation unavailable"]);
    assert.equal(result.message, "partial");
});

test("an unknown free benefit never counts as yes", () => {
    const unknown = { acceptsFreeBenefit: null };
    const result = plan({ stops: ["refill"], hasPrescription: true }, { "b.refill": unknown, "c.refill": unknown });
    assert.deepEqual(moved(result), ["refill benefitNotKnown"]);
    assert.deepEqual(moved(plan({ stops: ["consultation"], registeredClinicId: null })), ["consultation noRegisteredClinic"]);
});

test("missing hours and travel times are never filled in", () => {
    const only = { stops: ["consultation"] };
    assert.deepEqual(moved(plan(only, { "a.consultation": { opensAt: null } })), ["consultation hoursNotKnown"]);
    assert.deepEqual(moved(plan(only, { "a.consultation": { cutoffAt: null } })), ["consultation hoursNotKnown"]);
    assert.deepEqual(moved(plan(only, {}, {})), ["consultation noRoute"]);
    assert.deepEqual(moved(planRoute([], TRAVEL, { ...BASE, ...only })), ["consultation noFacility"]);
    // The way home is not known, so neither is the answer
    const result = plan({ ...only, currentPlaceId: "x", lastRideAt: 720 }, {}, { x: { a: 5 } });
    assert.equal(result.mayMissLastRide, null);
});

test("waits for a place to open", () => {
    const [stop] = plan({ stops: ["consultation"], leaveAt: 420 }).today;
    assert.deepEqual([stop.arriveAt, stop.startAt, stop.endAt], [440, 480, 540]);
});

test("nothing left to plan", () => {
    const result = plan({ doneStops: ["consultation", "lab", "refill"], currentPlaceId: "b", leaveAt: 705 });
    assert.deepEqual([result.message, result.today, result.anotherDay], ["finished", [], []]);
});

test("the list order never changes the plan, and nothing passed in is changed", () => {
    const list = places();
    const request = { ...BASE, stops: ["refill", "lab", "consultation"] };
    const before = structuredClone([list, TRAVEL, request]);
    assert.deepEqual(planRoute([...list].reverse(), TRAVEL, request), planRoute(list, TRAVEL, BASE));
    assert.deepEqual([list, TRAVEL, request], before);

    // Same times everywhere, so only the names can decide
    const twin = (id, name) => ({ id, name, services: { lab: service("7:00 AM", "2:00 PM") } });
    const twins = [twin("y", "Beta"), twin("z", "Alpha")];
    const result = planRoute(twins, { home: { y: 10, z: 10 } }, { ...BASE, stops: ["lab"] });
    assert.equal(result.today[0].facilityId, "z");
});
