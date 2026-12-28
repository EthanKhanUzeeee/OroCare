// Run with: npm test. Needs no internet.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { facilities } from "../src/data/facilities.js";
import { serviceLabel } from "../src/js/service-labels.js";

const sql = readFileSync(new URL("../../sql/003_reference_data.sql", import.meta.url), "utf8");

test("every service has a name staff can read", () => {
    const keys = ["consultation", "prenatal", "vaccination", "dental", "refill", "lab", "medcert"];
    keys.forEach((key) => {
        assert.ok(sql.includes(`'${key}'`), key);
        assert.notEqual(serviceLabel(key), key);
    });
});

test("every facility on the website is in the database", () => {
    assert.equal(facilities.length, 9);
    facilities.forEach(({ id }) => assert.ok(sql.includes(`'${id}'`), id));
});
