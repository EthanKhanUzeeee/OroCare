// Shift handoff with a pretend Gemini and pretend rows, so it needs no key, no database and costs nothing
import assert from "node:assert/strict";
import test from "node:test";
import { createHandoff } from "../src/handoff.js";
import { createCutoffClock } from "../src/cutoff-clock.js";
import { MORNING } from "./helpers.js";

const geminiAnswer = (order) =>
    Response.json({ steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify({ order }) }] }] });
const minutesAgo = (minutes) => new Date(Date.parse(MORNING) - minutes * 60000);
const row = (service, extra = {}) => ({
    service, today_state: "confirmed", today_at: minutesAgo(5), crowd: "Busy", crowd_at: minutesAgo(5), waiting: 6,
    cutoff: "4:00 PM", is_sample: false, updated_at: minutesAgo(5), history: [], ...extra,
});
// The lab closed at 9:00 AM, so it is desk 2
const twoRows = () => [row("lab", { cutoff: "9:00 AM" }), row("dental")];
const good = () => geminiAnswer([{ desk: 2, brief: "Closed." }, { desk: 1, brief: "Check the line." }]);

function setup({ gemini = good, apiKey = "fake-key", rows = twoRows, demo = false, startAt = MORNING } = {}) {
    const calls = [];
    const clock = { now: Date.parse(startAt) };
    const now = () => new Date(clock.now);
    const handoff = createHandoff({
        apiKey, now, cutoffClock: createCutoffClock({ now, demo }),
        fetchImpl: async (url, options) => (calls.push({ url, options }), gemini()),
    });
    const ask = async (facility = "jrbgh", read = rows) => {
        try {
            return { status: 200, body: await handoff.draft(facility, async () => read()) };
        } catch (error) {
            if (!error.status) throw error;
            return { status: error.status, body: error.body };
        }
    };
    return { handoff, ask, calls, clock };
}

test("returns every service once, closed ones last", async () => {
    const { ask, calls } = setup();
    const { status, body } = await ask();
    assert.equal(status, 200);
    assert.deepEqual(body, { order: [{ service: "dental", brief: "Check the line." }, { service: "lab", brief: "Closed." }] });
    assert.equal(calls[0].options.headers["x-goog-api-key"], "fake-key");
    assert.equal(JSON.parse(calls[0].options.body).store, false);
});

test("sends only fixed words and numbers", async () => {
    const rows = () => [
        row("dental", {
            history: [{
                at: minutesAgo(9), name: "Ana Cruz", before: { crowd: "Not Busy", cutoff: "3:00 PM" }, after: { crowd: "Busy", cutoff: "4:00 PM" },
            }],
        }),
        row("lab", { today_at: minutesAgo(1500), crowd_at: minutesAgo(1500), updated_at: minutesAgo(1500), cutoff: null }),
        row("refill", { is_sample: true, today_state: null, today_at: null, crowd: "Unknown", crowd_at: null, waiting: null }),
    ];
    const { ask, calls } = setup({ rows, gemini: () => geminiAnswer([1, 2, 3].map((desk) => ({ desk, brief: "ok" }))) });
    assert.equal((await ask()).status, 200);
    const { input } = JSON.parse(calls[0].options.body);
    assert.deepEqual(JSON.parse(input.slice(input.indexOf("\n{") + 1)), {
        desks: [
            {
                desk: 1, today: "scheduled", crowd: "Unknown", peopleWaiting: null, minutesSinceUpdate: null, reportExpired: false,
                registrationClosed: false, minutesToRegistrationCutoff: 360, recentChangesNewestFirst: [],
            },
            {
                desk: 2, today: "scheduled", crowd: "Busy", peopleWaiting: null, minutesSinceUpdate: 1500, reportExpired: true,
                registrationClosed: false, minutesToRegistrationCutoff: null, recentChangesNewestFirst: [],
            },
            {
                desk: 3, today: "confirmed", crowd: "Busy", peopleWaiting: 6, minutesSinceUpdate: 5, reportExpired: false,
                registrationClosed: false, minutesToRegistrationCutoff: 360,
                recentChangesNewestFirst: [{ minutesAgo: 9, fromCrowd: "Not Busy", crowd: "Busy", cutoffChanged: true }],
            },
        ],
    });
    assert.doesNotMatch(input, /Ana|Cruz|jrbgh|dental|\blab\b|refill/i);
});

test("stays off without a key", async () => {
    const { handoff, ask, calls } = setup({ apiKey: " " });
    assert.equal(handoff.isReady(), false);
    assert.equal((await ask()).status, 503);
    assert.equal(calls.length, 0);
    assert.equal(setup().handoff.isReady(), true);
});

test("rejects unusable answers from Gemini", async () => {
    const answers = [
        [{ desk: 1, brief: "a" }], [{ desk: 1, brief: "a" }, { desk: 1, brief: "b" }],
        [{ desk: 1, brief: "a" }, { desk: 3, brief: "b" }], [{ desk: 1, brief: "" }, { desk: 2, brief: "b" }],
        [{ desk: 1, brief: "<b>a</b>" }, { desk: 2, brief: "b" }], [{ desk: 1, brief: "https://x.y" }, { desk: 2, brief: "b" }],
        [{ desk: 1, brief: "a".repeat(221) }, { desk: 2, brief: "b" }], [null, { desk: 2, brief: "b" }], "text",
    ];
    for (const order of answers) assert.equal((await setup({ gemini: () => geminiAnswer(order) }).ask()).status, 502);
});

test("hides Gemini's error details", async () => {
    const failed = await setup({ gemini: () => { throw new Error("fake-key leaked"); } }).ask();
    assert.equal(failed.status, 502);
    assert.doesNotMatch(JSON.stringify(failed.body), /leaked/);
    assert.equal((await setup({ gemini: () => new Response("", { status: 403 }) }).ask()).status, 503);
    assert.equal((await setup({ gemini: () => new Response("", { status: 500 }) }).ask()).status, 502);
});

test("Gemini's usage limit pauses every facility for a minute", async () => {
    let limited = true;
    const { ask, clock, calls } = setup({ gemini: () => (limited ? new Response("", { status: 429 }) : good()) });
    assert.match((await ask()).body.error, /usage limit/);
    limited = false;
    clock.now += 59000;
    assert.equal((await ask("nmmc")).status, 429);
    clock.now += 1000;
    assert.equal((await ask("nmmc")).status, 200);
    assert.equal(calls.length, 2);
});

test("keeps an unchanged draft for 5 minutes, and waits between calls", async () => {
    let rows = twoRows();
    const { ask, calls, clock } = setup({ rows: () => rows });
    await ask();
    assert.equal((await ask()).status, 200);
    assert.equal(calls.length, 1);

    rows = [rows[0], row("dental", { waiting: 7 })];
    assert.equal((await ask()).status, 429); // changed, but too soon for this facility
    assert.equal((await ask("nmmc")).status, 200); // another facility may ask
    clock.now += 15000;
    assert.equal((await ask()).status, 200);
    assert.equal(calls.length, 3);
    clock.now += 5 * 60000;
    assert.equal((await ask()).status, 200);
    assert.equal(calls.length, 4);
});

test("only one call to Gemini runs at a time", async () => {
    let finish;
    const { ask } = setup({ gemini: () => new Promise((resolve) => (finish = () => resolve(good()))) });
    const first = ask();
    await new Promise(setImmediate);
    assert.equal((await ask("nmmc")).status, 429);
    finish();
    assert.equal((await first).status, 200);
});

test("throws the draft away if anything changed meanwhile", async () => {
    let rows = twoRows();
    const changes = [
        () => (rows = [rows[0], row("dental", { crowd: "Very Busy" })]),
        () => (rows = [rows[0], row("dental", { updated_at: minutesAgo(0) })]),
        () => (rows = [rows[0], row("dental", { today_state: "unavailable" })]),
    ];
    for (const change of changes) {
        rows = twoRows();
        const result = await setup({ rows: () => rows, gemini: () => (change(), good()) }).ask();
        assert.equal(result.status, 409);
        assert.equal(result.body.error, "The statuses changed while Gemini was working. Ask again.");
    }
});

test("the demo clock starts at 10:10 AM and changes only the cutoff facts", async () => {
    const evening = "2026-12-25T14:00:00.000Z"; // 10:00 PM in Manila
    const rows = () => [row("lab", { cutoff: "10:30 AM" }), row("dental")];
    const factsWith = async (demo, minutes) => {
        const { ask, calls, clock } = setup({ rows, demo, startAt: evening });
        clock.now += minutes * 60000;
        assert.equal((await ask()).status, 200);
        const { input } = JSON.parse(calls[0].options.body);
        return JSON.parse(input.slice(input.indexOf("\n{") + 1)).desks
            .map((d) => [d.registrationClosed, d.minutesToRegistrationCutoff, d.minutesSinceUpdate, d.reportExpired]);
    };
    // 10:00 PM is 12 hours after the pretend rows were saved, and that stays true with the demo clock
    assert.deepEqual(await factsWith(false, 0), [[true, 0, 725, true], [true, 0, 725, true]]);
    assert.deepEqual(await factsWith(true, 0), [[false, 20, 725, true], [false, 350, 725, true]]);
    assert.deepEqual(await factsWith(true, 20), [[false, 330, 745, true], [true, 0, 745, true]]);
});
