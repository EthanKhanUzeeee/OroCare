// Run with: npm test. Needs no internet.
import assert from "node:assert/strict";
import test from "node:test";
import { AREAS } from "../src/data/barangay-shapes.js";
import { initialFacilities } from "../src/data/facilities.js";
import { areaAt, describe, formatSize } from "../src/js/my-location.js";

test("finds the barangay or town at a point", () => {
    assert.equal(areaAt({ lat: 8.4809, lng: 124.6355 }, AREAS), "Carmen");
    assert.equal(areaAt({ lat: 8.2532, lng: 124.5711 }, AREAS), "Tignapoloan");
    assert.equal(areaAt({ lat: 14.5995, lng: 120.9842 }, AREAS), null); // Manila
    assert.equal(areaAt({ lat: 8.56, lng: 124.66 }, AREAS), null); // The bay
});

test("every facility is inside a border", () => {
    for (const f of initialFacilities) assert.ok(areaAt(f, AREAS), f.name);
});

test("says less when the location is less sure", () => {
    const title = (accuracy, area = "Carmen") => describe({ accuracy }, area, "en").title;
    assert.equal(title(20), "You are in Carmen");
    assert.equal(title(900), "You are near Carmen");
    assert.equal(title(20000), "We only found your rough area");
    assert.equal(title(20, null), "You are outside Cagayan de Oro");
    assert.equal(describe({ accuracy: 20 }, undefined, "en").title, "We found your location");
    assert.equal(describe({}, "Carmen", "en").note, "");
    for (const lang of ["bis", "fil"]) assert.match(describe({ accuracy: 900 }, "Carmen", lang).title, /Carmen/);
});

test("sizes as text", () => {
    assert.deepEqual([3, 47, 994, 996, 1400].map(formatSize), ["10 m", "50 m", "990 m", "1 km", "1.4 km"]);
});
