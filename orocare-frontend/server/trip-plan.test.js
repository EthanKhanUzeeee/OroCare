// Run with: npm test. Checks that "Plan my visit" gives the planning rules the right facts from the site.
import assert from "node:assert/strict";
import { test } from "node:test";
import { initialFacilities } from "../src/data/facilities.js";
import { parseTime } from "../src/js/cutoff.js";
import { manilaDate, withStatus } from "../src/js/service-status.js";
import { createPlan, defaultLeaveAt, markDone, missingAnswers, parseClock, planAgain, planTrip, questionsFor, statusChanges, undoDone } from "../src/js/trip-plan.js";

const HERE = { lat: 8.4809, lng: 124.6355 };
const place = (id, km, services) => ({ id, name: id, opens: "8:00 AM", lat: HERE.lat + km / 111, lng: HERE.lng, services });
const DIRECTORY = [place("near", 1, ["consultation", "refill"]), place("far", 3, ["consultation", "lab", "refill"])];
const offers = (f, key) => f.services.includes(key);

const row = (service, cutoff, today = "confirmed") => ({ service, today, todayAt: Date.now(), crowd: "Unknown", crowdAt: null, cutoff, sample: true });
const live = (labToday = "confirmed", labCutoff = "11:00 AM") => withStatus(DIRECTORY, {
    facilities: [
        { facility: "near", services: [row("consultation", "4:00 PM"), row("refill", "4:00 PM")] },
        { facility: "far", services: [row("consultation", "4:00 PM"), row("lab", labCutoff, labToday), row("refill", "4:00 PM")] },
    ],
});

const answered = (changes = {}) => ({
    ...createPlan(["consultation", "lab", "refill"]), spot: HERE, leaveAt: 480,
    hasLabRequest: false, hasPrescription: false, waitForResults: false, usesFreeBenefit: false, ...changes,
});
const trip = (plan = answered(), facilities = live(), now = 470) => planTrip(facilities, plan, offers, now);

test("plans a trip from the site's own facts", () => {
    const { today, message } = trip();
    assert.equal(message, "ready");
    assert.deepEqual(today.map((s) => `${s.stop} ${s.facilityId}`), ["consultation far", "lab far", "refill far"]);
    assert.equal(today[0].cutoffAt, parseTime("4:00 PM"));
    assert.ok(today[0].arriveAt > 480 && today[0].arriveAt < 510);
});

test("never leaves before the current time", () => {
    assert.equal(trip(answered(), live(), 600).leaveAt, 600);
    assert.equal(trip().leaveAt, 480);
});

test("without a backend answer nothing is planned", () => {
    const result = trip(answered(), withStatus(DIRECTORY, null));
    assert.equal(result.message, "doNotGo");
    assert.equal(result.anotherDay[0].reason, "hoursNotKnown");
});

test("nobody told the site who gives free medicine, so it is not planned", () => {
    const result = trip(answered({ usesFreeBenefit: true, registeredClinicId: "near" }));
    assert.equal(result.today[0].facilityId, "near");
    assert.deepEqual(result.anotherDay, [{ stop: "refill", reason: "benefitNotKnown" }]);
});

test("a clinic that is not in the list is never replaced", () => {
    const result = trip(answered({ usesFreeBenefit: true, registeredClinicId: "other" }));
    assert.equal(result.anotherDay[0].reason, "noRegisteredClinic");
    assert.deepEqual(result.today, []);
});

test("shows only the questions that apply", () => {
    const base = ["spot", "leaveAt", "minutesPerStop"];
    const ask = (stops, changes) => questionsFor({ ...createPlan(stops), ...changes });
    assert.deepEqual(ask(["medcert"]), base);
    assert.deepEqual(ask(["lab"]), [...base, "hasLabRequest", "usesFreeBenefit"]);
    assert.deepEqual(ask(["lab", "refill"]), [...base, "hasLabRequest", "hasPrescription", "waitForResults", "usesFreeBenefit"]);
    assert.deepEqual(ask(["consultation"], { usesFreeBenefit: true }), [...base, "usesFreeBenefit", "registeredClinicId"]);
    assert.ok(!ask(["refill"], { usesFreeBenefit: true }).includes("registeredClinicId"));
});

test("an old answer to a hidden question does not count", () => {
    const plan = { ...answered({ hasPrescription: true, waitForResults: true }), stops: ["consultation", "lab"] };
    assert.equal(trip(plan).message, "ready");
    // The benefit question is hidden for a certificate only
    const medcert = { ...answered({ usesFreeBenefit: true }), stops: ["medcert"] };
    assert.equal(trip(medcert).anotherDay[0].reason, "noFacility");
});

test("finds missing answers and a time that has passed", () => {
    assert.deepEqual(missingAnswers(createPlan(["lab"]), 610), ["spot", "hasLabRequest", "usesFreeBenefit"]);
    assert.deepEqual(missingAnswers(answered(), 470), []);
    assert.deepEqual(missingAnswers(answered(), 481), ["leaveAt"]);
});

test("someone can plan without a location", () => {
    const plan = answered({ spot: null, withoutSpot: true });
    assert.deepEqual(missingAnswers(plan, 470), []);
    assert.deepEqual(missingAnswers({ ...plan, withoutSpot: false }, 470), ["spot"]);
    // leaveAt is the time they reach the first place
    const { today, message } = trip(plan);
    assert.equal(message, "ready");
    assert.equal(today[0].arriveAt, 480);
});

test("the time to leave", () => {
    assert.equal(defaultLeaveAt(610), 610);
    assert.equal(defaultLeaveAt(611), 615);
    assert.equal(defaultLeaveAt(1438), 1439);
    assert.equal(parseClock("08:05"), 485);
    assert.equal(parseClock(""), null);
});

test("notices what changed about a planned service", () => {
    const result = trip();
    assert.deepEqual(statusChanges(result, live()), []);
    assert.deepEqual(statusChanges(result, live("unavailable")), [{ code: "unavailable", stop: "lab", facilityId: "far" }]);
    assert.deepEqual(statusChanges(result, live("scheduled")), [{ code: "notConfirmed", stop: "lab", facilityId: "far" }]);
    assert.deepEqual(statusChanges(result, live("confirmed", "10:30 AM")), [{ code: "cutoff", stop: "lab", facilityId: "far", cutoffAt: 630 }]);
});

// A plan that is on the screen
const planned = (changes) => {
    const plan = answered(changes);
    return { ...plan, result: trip(plan) };
};
const again = (plan, facilities = live(), now = 470) => planAgain(facilities, plan, offers, now);

test("a cancelled stop changes the plan and says what changed", () => {
    const { result, changes } = again(planned(), live("unavailable"));
    assert.deepEqual(result.today.map((s) => `${s.stop} ${s.facilityId}`), ["consultation near", "refill near"]);
    assert.deepEqual(changes, [
        { code: "unavailable", stop: "lab", facilityId: "far" },
        { code: "place", stop: "consultation", facilityId: "near" },
        { code: "place", stop: "refill", facilityId: "near" },
        { code: "anotherDay", stop: "lab" },
    ]);
    // Once the new plan is on the screen, there is nothing left to report
    assert.deepEqual(statusChanges(result, live("unavailable")), []);
});

test("no change, no message", () => {
    assert.deepEqual(again(planned()).changes, []);
});

test("a stop that fits again is reported", () => {
    const plan = { ...answered(), result: trip(answered(), live("unavailable")) };
    assert.ok(again(plan).changes.some((c) => c.code === "fitsNow" && c.stop === "lab" && c.facilityId === "far"));
});

test("a new order is reported", () => {
    const plan = planned({ hasLabRequest: true, hasPrescription: true });
    plan.result.today.reverse();
    assert.ok(again(plan).changes.some((c) => c.code === "order"));
});

test("a finished stop is kept, and the rest starts from there", () => {
    const plan = markDone(planned(), "consultation", 545);
    assert.deepEqual(plan.done, [{ stop: "consultation", facilityId: "far", doneAt: 545 }]);
    const { result, changes } = again(plan, live(), 545);
    assert.deepEqual(result.today.map((s) => `${s.stop} ${s.facilityId} ${s.arriveAt}`), ["lab far 545", "refill far 605"]);
    assert.equal(result.leaveAt, 545);
    assert.deepEqual(changes, []);

    // Not news either: the check-up closes in the same moment it is finished
    const closed = live();
    closed[1].serviceStates.consultation.today = "unavailable";
    assert.deepEqual(again(plan, closed, 545).changes, []);

    // The place of a finished stop can close without changing the plan
    const later = again({ ...plan, result }, live("unavailable"), 550);
    assert.deepEqual(later.result.today.map((s) => s.stop), ["refill"]);
    assert.deepEqual(plan.done.map((s) => s.stop), ["consultation"]);
});

test("undo puts the stop back", () => {
    const first = markDone(planned(), "consultation", 545);
    const second = markDone({ ...first, result: again(first, live(), 545).result }, "lab", 610);
    assert.deepEqual(undoDone(second, "lab").done.map((s) => s.stop), ["consultation"]);
    const none = undoDone(first, "consultation");
    assert.deepEqual(none.done, []);
    // Nobody pressed Done, so the trip starts from home again
    assert.equal(again(none, live(), 550).result.today[0].stop, "consultation");
});

test("the end of the trip", () => {
    const finish = (plan, now) => ["consultation", "lab", "refill"].reduce((p, stop) => {
        const next = p.result.today.some((s) => s.stop === stop) ? markDone(p, stop, now) : p;
        return { ...next, result: again(next, live(), now).result };
    }, plan);
    assert.equal(finish(planned(), 545).result.message, "finished");
    // The medicine has to wait, so the trip ends without "Do not go yet"
    const waiting = finish(planned({ waitForResults: true }), 545).result;
    assert.equal(waiting.message, "restAnotherDay");
    assert.deepEqual(waiting.anotherDay, [{ stop: "refill", reason: "waitForResults" }]);
});

test("someone on the way is not asked again when they can leave", () => {
    const plan = markDone(planned(), "consultation", 545);
    assert.ok(!questionsFor(plan).includes("leaveAt"));
    assert.deepEqual(missingAnswers(plan, 700), []);
});

test("every facility has a sample opening time before its closing time", () => {
    for (const f of initialFacilities) assert.ok(parseTime(f.opens) < parseTime(f.closes), f.id);
    assert.match(manilaDate(Date.now()), /^\d{4}-\d\d-\d\d$/);
});
