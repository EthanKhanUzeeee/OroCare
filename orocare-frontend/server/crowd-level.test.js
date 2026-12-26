// Run with: npm test. Needs no internet.
import assert from "node:assert/strict";
import test from "node:test";
import { CROWD_LEVELS, levelForCount, parseCount } from "../src/js/crowd-level.js";

const RANGES = { busyFrom: 15, veryBusyFrom: 31 };

test("every edge number gives the right level", () => {
    const expected = [
        [0, "Not Busy"], [1, "Not Busy"], [14, "Not Busy"],
        [15, "Busy"], [16, "Busy"], [30, "Busy"],
        [31, "Very Busy"], [32, "Very Busy"], [9999, "Very Busy"],
    ];
    expected.forEach(([count, level]) => assert.equal(levelForCount(count, RANGES), level, `count ${count}`));
});

test("each service uses its own ranges", () => {
    const small = { busyFrom: 5, veryBusyFrom: 6 };
    assert.deepEqual([4, 5, 6].map((n) => levelForCount(n, small)), ["Not Busy", "Busy", "Very Busy"]);
    // When both start at the same number there is no "Busy" step
    const same = { busyFrom: 5, veryBusyFrom: 5 };
    assert.deepEqual([4, 5].map((n) => levelForCount(n, same)), ["Not Busy", "Very Busy"]);
});

test("no count or no ranges is Unknown, never Not Busy", () => {
    [null, undefined, NaN, -1, 1.5, "15"].forEach((count) => assert.equal(levelForCount(count, RANGES), "Unknown"));
    [null, undefined, {}, { busyFrom: 15 }, { busyFrom: 15, veryBusyFrom: null }]
        .forEach((ranges) => assert.equal(levelForCount(20, ranges), "Unknown"));
});

test("only whole numbers from 0 to 999 are read as a count", () => {
    assert.deepEqual(["0", " 12 ", "007", "999"].map(parseCount), [0, 12, 7, 999]);
    ["", "  ", "-1", "1.5", "1e3", "12 people", "10000", null, undefined].forEach((text) => assert.equal(parseCount(text), null));
});

test("every level a count can give is a real level", () => {
    for (let n = 0; n <= 40; n++) assert.ok(CROWD_LEVELS.includes(levelForCount(n, RANGES)));
});
