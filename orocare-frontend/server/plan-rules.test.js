// Run with: npm test. Needs no internet.
import assert from "node:assert/strict";
import test from "node:test";
import { planNotes, sortByCutoff } from "../src/js/plan-rules.js";

const TEN_AM = 600;
const row = (key, cutoff = "4:00 PM", today = "confirmed") => ({ key, cutoff, today });
const notes = (rows, extra = {}) => planNotes(rows, { nowMins: TEN_AM, doctorIn: true, ...extra }).map(({ code, key }) => [code, key].filter(Boolean).join(":"));

test("earliest cutoff first, and what cannot be done today last", () => {
    const rows = [row("refill"), row("dental", "9:00 AM"), row("lab", "11:00 AM"), row("medcert", null), row("prenatal", "10:30 AM", "unavailable")];
    assert.deepEqual(sortByCutoff(rows, TEN_AM).map(({ key }) => key), ["lab", "refill", "medcert", "dental", "prenatal"]);
});

test("says which one closes first, only when one really does", () => {
    assert.deepEqual(notes([row("dental"), row("prenatal", "11:00 AM")]), ["closesFirst:prenatal"]);
    assert.deepEqual(notes([row("dental"), row("prenatal")]), []);
    assert.deepEqual(notes([row("dental")]), []);
    assert.deepEqual(notes([row("dental", null), row("prenatal", null)]), []);
});

test("warns about services that do not fit or are not sure", () => {
    assert.deepEqual(notes([row("dental", "9:00 AM"), row("prenatal", "4:00 PM", "unavailable"), row("medcert", "4:00 PM", "scheduled")]), ["closed:dental", "unavailable:prenatal", "notConfirmed:medcert"]);
    assert.deepEqual(notes([row("dental")], { doctorIn: false }), ["noDoctor"]);
    assert.deepEqual(notes([row("dental")], { doctorIn: null }), []);
});

test("papers: from the consultation when it is in the plan, else bring them", () => {
    assert.deepEqual(notes([row("lab"), row("refill")]), ["labPaper:lab", "refillPaper:refill"]);
    assert.deepEqual(notes([row("consultation"), row("lab"), row("refill")]), ["labAfterCheckup:lab", "refillAfterCheckup:refill"]);
    assert.deepEqual(notes([row("consultation", "9:00 AM"), row("lab")]), ["closed:consultation", "labPaper:lab"]);
});