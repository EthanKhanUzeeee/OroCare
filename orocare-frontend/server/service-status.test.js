// Run with: npm test. Needs no internet and no backend.
import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { initialFacilities } from "../src/data/facilities.js";
import { visitSummary, offeredServices, todayLabel } from "../src/js/patientView.js";
import { doctorToday, manilaDate, manilaTime, serviceStatus, syncClock, updatedText, withStatus } from "../src/js/service-status.js";
import { createStatusLoader, fetchStatus, readStatus } from "../src/js/status-api.js";

const HOUR = 60 * 60000;
const NOON = Date.parse("2026-12-25T04:00:00Z"); // 12:00 PM in Manila
const iso = (ms) => new Date(ms).toISOString();

// One facility with one service, as the backend sends it
function body({ service = {}, facility = {}, now = NOON } = {}) {
    return {
        now: iso(now),
        facilities: [{
            facility: "jrbgh", live: true, doctorIn: true, note: "Bring ID", detailsAt: iso(now - HOUR), sample: false,
            services: [{
                service: "dental", today: "confirmed", todayAt: iso(now - 2 * HOUR), crowd: "Busy", crowdAt: iso(now - HOUR),
                cutoff: "3:00 PM", sample: false, ...service,
            }],
            ...facility,
        }],
    };
}

// What a card gets for that answer, seen at serverNow + later
function statusFor(options, later = 0) {
    const answer = readStatus(body(options));
    const [facility] = withStatus([{ id: "jrbgh", services: ["Dental"] }], answer);
    syncClock(answer.now + later);
    return { facility, dental: serviceStatus(facility, "dental") };
}

const realFetch = globalThis.fetch;
afterEach(() => {
    globalThis.fetch = realFetch;
    syncClock(NaN);
});

test("no answer: nothing from the sample directory gets through", () => {
    for (const facility of withStatus(initialFacilities, null)) {
        assert.equal(doctorToday(facility), null);
        assert.equal(facility.note, "");
        ["crowd", "cutoff", "cutoff24", "updatedAt"].forEach((key) => assert.ok(!(key in facility), key));
        const rows = offeredServices(facility, "all");
        assert.ok(rows.length > 0);
        rows.forEach(({ cat, ...status }) =>
            assert.deepEqual(status, { today: null, todayAt: null, crowd: "Unknown", crowdAt: null, cutoff: null, sample: false }));
    }
});

test("a good answer is shown as sent", () => {
    const { facility, dental } = statusFor();
    assert.deepEqual(dental, {
        today: "confirmed", todayAt: NOON - 2 * HOUR, crowd: "Busy", crowdAt: NOON - HOUR, cutoff: "3:00 PM", sample: false,
    });
    assert.equal(doctorToday(facility), true);
    assert.equal(facility.note, "Bring ID");
    assert.equal(todayLabel(dental, "en"), "Confirmed today, 10:00 AM");
    assert.equal(updatedText(dental, "en"), "1 hour ago");
    assert.equal(serviceStatus(facility, "lab").today, null);
});

test("a level expires after 2 hours without a new answer", () => {
    assert.equal(statusFor({}, HOUR).dental.crowd, "Busy");
    const old = statusFor({}, HOUR + 1000).dental;
    assert.deepEqual([old.today, old.crowd, old.cutoff], ["confirmed", "Unknown", "3:00 PM"]);
    assert.equal(updatedText(old, "en"), "2 hours ago");
});

test("a phone with a wrong clock still sees the right age", () => {
    const now = Date.now() + 5 * HOUR;
    const answer = readStatus(body({ now }));
    const [facility] = withStatus([{ id: "jrbgh" }], answer);
    syncClock(answer.now);
    assert.equal(updatedText(serviceStatus(facility, "dental"), "en"), "1 hour ago");
});

test("confirmed, unavailable and doctor only count on the same Manila date", () => {
    // 11:30 PM in Manila, then 40 minutes later. The date in UTC does not change.
    const now = Date.parse("2026-12-25T15:30:00Z");
    for (const today of ["confirmed", "unavailable"]) {
        const service = { today, crowd: "Not Busy", crowdAt: iso(now) };
        assert.equal(statusFor({ now, service }).dental.today, today);
        const after = statusFor({ now, service }, 40 * 60000);
        assert.deepEqual([after.dental.today, after.dental.crowd, doctorToday(after.facility)], ["scheduled", "Unknown", null]);
    }
    assert.equal(manilaDate(now + 40 * 60000), "2026-12-26");
    assert.equal(manilaTime(now + 40 * 60000), "12:10 AM");
});

test("a level only counts when the service is confirmed today", () => {
    for (const today of ["scheduled", "unavailable", null]) assert.equal(statusFor({ service: { today } }).dental.crowd, "Unknown");
});

test("bad fields are dropped one by one", () => {
    const bad = { today: "yes", todayAt: "soon", crowd: "Empty", crowdAt: iso(NOON + HOUR), cutoff: "<b>noon</b>", sample: "true" };
    const { facility, dental } = statusFor({ service: bad, facility: { doctorIn: "yes", note: { a: 1 }, detailsAt: 5 } });
    assert.deepEqual(dental, { today: null, todayAt: null, crowd: "Unknown", crowdAt: null, cutoff: null, sample: false });
    assert.deepEqual([facility.doctorIn, facility.note, facility.detailsAt], [null, "", null]);

    const answer = readStatus(body({ facility: { note: "x".repeat(500), services: [null, 5, { service: "surgery" }, { service: "__proto__" }] } }));
    assert.equal(answer.facilities[0].note.length, 200);
    assert.deepEqual(answer.facilities[0].services, []);
    [null, "x", {}, { now: iso(NOON) }, { now: "x", facilities: body().facilities }, { now: iso(NOON), facilities: [null, {}] }]
        .forEach((value) => assert.equal(readStatus(value), null));
});

test("a time a moment ahead of the server counts as now", () => {
    assert.equal(statusFor({ service: { crowdAt: iso(NOON + 500) } }).dental.crowdAt, NOON);
});

test("fetchStatus never throws", async () => {
    const reply = (value, ok = true) => async () => ({ ok, json: async () => value });
    const cases = [
        async () => { throw new Error("offline"); },
        reply(body(), false),
        async () => ({ ok: true, json: async () => JSON.parse("<html>") }),
        (_, { signal }) => new Promise((_resolve, reject) => { signal.addEventListener("abort", () => reject(new Error("aborted"))); }),
    ];
    for (const fake of cases) {
        globalThis.fetch = fake;
        assert.equal(await fetchStatus({ timeoutMs: 20 }), null);
    }
    globalThis.fetch = reply(body());
    assert.equal((await fetchStatus()).facilities[0].facility, "jrbgh");
});

test("a slow old answer never replaces a newer one", async () => {
    const waiting = [];
    globalThis.fetch = () => new Promise((resolve) => { waiting.push((id) => resolve({ ok: true, json: async () => body({ facility: { facility: id } }) })); });
    const shown = [];
    const load = createStatusLoader((answer) => shown.push(answer?.facilities[0].facility));
    const both = [load(), load()];
    waiting[1]("new");
    waiting[0]("old");
    await Promise.all(both);
    assert.deepEqual(shown, ["new"]);
});

test("visit summary", () => {
    const { facility } = statusFor({ service: { crowd: "Very Busy" } });
    const full = { ...initialFacilities[0], ...facility, services: ["Dental"] };
    const text = visitSummary(full, { lang: "en", service: "dental" });
    for (const line of [
        "Facility: J.R. Borja General Hospital", "Phone: (088) 855-0635", "Service: Dental", "Today: Confirmed today, 10:00 AM",
        "Line: Very Busy", "Walk-in cutoff: 3:00 PM", "Updated: 2026-12-25 11:00 AM", "Saved: 2026-12-25 12:00 PM", "- Valid ID",
        "Call to confirm before you travel. This file does not update.",
    ]) assert.ok(text.split("\r\n").includes(line), line);
    assert.ok(visitSummary(full, { lang: "en", service: "all" }).includes("Service: no service chosen"));
    const [none] = withStatus(initialFacilities.slice(3, 4), null);
    const unknown = visitSummary(none, { lang: "fil", service: "dental" });
    assert.ok(unknown.includes("Hindi alam ang pila") && unknown.includes("Walang kumpirmadong numero. City Health Office"), unknown);
    assert.ok(!/undefined|null/.test(unknown + text));
});
