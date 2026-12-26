// The rules that need no database
import assert from "node:assert/strict";
import test from "node:test";
import { createAttemptLimit } from "../src/attempt-limit.js";
import { hashPassword, verifyPassword } from "../src/passwords.js";
import { crowdIsCurrent, formatTime, levelFor, manilaDay, manilaMidnight, manilaMinutes, parseTime, todayOf } from "../src/rules.js";
import { SAMPLE_FACILITIES } from "../src/sample-data.js";
import * as check from "../src/validate.js";

const refused = (work) => assert.throws(work, (error) => error.status === 400 && typeof error.body.error === "string");

test("the day changes at midnight in Manila, not at midnight UTC", () => {
    const before = new Date("2026-12-25T15:59:59Z");
    const after = new Date("2026-12-25T16:00:00Z");
    assert.equal(manilaDay(before), "2026-12-25");
    assert.equal(manilaDay(after), "2026-12-26");
    assert.equal(manilaMinutes(after), 0);
    assert.equal(manilaMinutes(new Date("2026-12-25T02:30:00Z")), 630);
    assert.equal(manilaMidnight(before).toISOString(), "2026-12-24T16:00:00.000Z");
    const row = { today_state: "confirmed", today_at: before };
    assert.equal(todayOf(row, before), "confirmed");
    assert.equal(todayOf(row, after), "scheduled");
});

test("a crowd level lasts just under 2 hours", () => {
    const at = new Date("2026-12-25T02:00:00Z");
    const row = { today_state: "confirmed", today_at: at, crowd: "Busy", crowd_at: at };
    assert.equal(crowdIsCurrent(row, new Date(at.getTime() + 2 * 3600000 - 1)), true);
    assert.equal(crowdIsCurrent(row, new Date(at.getTime() + 2 * 3600000)), false);
});

test("crowd ranges start exactly at their first number", () => {
    const ranges = { busyFrom: 5, veryBusyFrom: 13 };
    const levels = [0, 4, 5, 12, 13].map((waiting) => levelFor(waiting, ranges));
    assert.deepEqual(levels, ["Not Busy", "Not Busy", "Busy", "Busy", "Very Busy"]);
});

test("cutoffs are tidied, and anything else is refused", () => {
    assert.equal(check.cutoff(" 2:00 pm "), "2:00 PM");
    assert.equal(check.cutoff("02:05AM"), "2:05 AM");
    assert.equal(check.cutoff(null), null);
    for (const text of ["12:00 AM", "12:30 PM", "11:59 PM"]) assert.equal(formatTime(parseTime(text)), text);
    for (const bad of ["", "14:00", "13:00 PM", "0:30 AM", "4:60 PM", "noon", 16, true]) refused(() => check.cutoff(bad));
});

test("typed values are checked", () => {
    for (const bad of [-1, 1000, 1.5, "3", undefined]) refused(() => check.waiting(bad));
    assert.equal(check.waiting(0), 0);
    assert.equal(check.note("  Two\r\nlines "), "Two lines");
    assert.equal(check.note("ñ".repeat(200)).length, 200);
    refused(() => check.note("x".repeat(201)));
    refused(() => check.note("bell\u0007"));
    refused(() => check.note(null));
    assert.equal(check.email(" Ana@Example.COM "), "ana@example.com");
    for (const bad of ["ana", "a@b", "a b@c.d", "<a@b.c>", "a@b..c", "", null]) refused(() => check.email(bad));
    refused(() => check.newPassword("x".repeat(11)));
    refused(() => check.newPassword("x".repeat(129)));
    refused(() => check.readFields({ a: 1, extra: 1 }, { a: Number }));
    refused(() => check.readFields({}, { a: Number }));
    for (const bad of [null, [], "text", 3]) refused(() => check.readFields(bad, {}));
});

test("passwords are salted, slow hashes", async () => {
    const [one, two] = await Promise.all([hashPassword("same password"), hashPassword("same password")]);
    assert.notEqual(one, two);
    assert.doesNotMatch(one, /same/);
    assert.equal(await verifyPassword("same password", one), true);
    assert.equal(await verifyPassword("other password", one), false);
});

test("sign-in tries are limited per account and overall", () => {
    const clock = { now: 1e12 };
    const limit = createAttemptLimit(() => new Date(clock.now));
    const tooMany = (key) => assert.throws(() => limit.begin(key), { status: 429 });
    for (let i = 0; i < 8; i++) limit.begin("a");
    tooMany("a");
    limit.begin("b");
    limit.succeeded("b");
    for (let i = 0; i < 92; i++) limit.begin(`person ${i}`);
    tooMany("someone new");
    clock.now += 15 * 60000;
    limit.begin("a");
});

test("sample data covers all 41 services and shows every kind of status", () => {
    const services = Object.values(SAMPLE_FACILITIES).flatMap((facility) => Object.values(facility.services));
    assert.equal(services.length, 41);
    const count = (today) => services.filter((s) => s.today === today).length;
    assert.ok(count("confirmed") > 30 && count("unavailable") >= 1 && count("scheduled") >= 3);
    assert.ok(services.some((s) => s.today === "confirmed" && s.waiting === null));
    assert.ok(services.every((s) => check.cutoff(s.cutoff) === s.cutoff));
});
