// Run with: npm test. Needs no internet.
import assert from "node:assert/strict";
import test from "node:test";
import { initialFacilities } from "../src/data/facilities.js";
import { fitBox, placesOnMap, spread } from "../src/js/city-map.js";

test("every facility on the site gets a marker", () => {
    assert.deepEqual(placesOnMap(initialFacilities).map((f) => f.id), initialFacilities.map((f) => f.id));
});

test("a new facility gets a marker, a missing or mistyped location does not", () => {
    const added = { id: "new", lat: 8.3969, lng: 124.5948 };
    const wrong = [{ id: "none" }, { id: "swapped", lat: 124.5948, lng: 8.3969 }, { id: "manila", lat: 14.6, lng: 121 }];
    assert.deepEqual(placesOnMap([added, ...wrong]), [added]);
});

test("markers do not cover each other, even in the same building", () => {
    const [a, b, c] = spread([[50, 50], [50, 50], [55, 52]], 30);
    for (const [p, q] of [[a, b], [a, c], [b, c]]) assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 29);
});

test("the view fits the box inside its margins", () => {
    const box = { left: 0, top: 0, right: 100, bottom: 50 };
    const { scale, x, y } = fitBox(box, 400, 300, [60, 40, 30, 40]);
    assert.ok((0 - x) * scale + 200 >= 39.9 && (100 - x) * scale + 200 <= 360.1);
    assert.ok((0 - y) * scale + 150 >= 59.9 && (50 - y) * scale + 150 <= 270.1);
});
