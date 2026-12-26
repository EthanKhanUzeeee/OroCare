// Run with: npm test. Needs no internet.
import assert from "node:assert/strict";
import test from "node:test";
import { initialFacilities } from "../src/data/facilities.js";
import { cameraAt, fitBox, phoneView, placesOnMap, planTrip, visitOrder } from "../src/js/city-map.js";

test("every facility on the site gets a marker", () => {
    assert.deepEqual(placesOnMap(initialFacilities).map((f) => f.id), initialFacilities.map((f) => f.id));
});

test("a new facility gets a marker, a missing or mistyped location does not", () => {
    const added = { id: "new", lat: 8.3969, lng: 124.5948 };
    const wrong = [{ id: "none" }, { id: "swapped", lat: 124.5948, lng: 8.3969 }, { id: "manila", lat: 14.6, lng: 121 }];
    assert.deepEqual(placesOnMap([added, ...wrong]), [added]);
});

const FOCUS = { left: 0, top: 0, width: 500, height: 380 };

test("the trip visits every place once, by a short way", () => {
    assert.deepEqual(visitOrder([[10, 0], [0, 0], [30, 0], [20, 0]]).map((i) => [10, 0, 30, 20][i]).sort((a, b) => a - b), [0, 10, 20, 30]);
    const line = visitOrder([[10, 0], [0, 0], [30, 0], [20, 0]]).map((i) => [10, 0, 30, 20][i]);
    assert.ok(line[0] === 0 ? line[3] === 30 : line[0] === 30 && line[3] === 0);
});

test("the camera goes low to each place, then straight above, and repeats", () => {
    const points = [[0, 0], [10, -5], [10, -5], [30, 8]]; // two in the same building
    const trip = planTrip(points, FOCUS);
    const seen = [];
    let highest = 0;
    for (let time = 0; time < trip.length * 2; time += 0.05) {
        const camera = cameraAt(trip, time);
        for (const key of ["x", "y", "distance", "pitch", "heading"]) assert.ok(Number.isFinite(camera[key]), `${key} at ${time}`);
        if (camera.stop !== null && camera.stop !== seen.at(-1)) seen.push(camera.stop);
        if (time > trip.loopStart) highest = Math.max(highest, camera.pitch);
    }
    assert.deepEqual(seen.slice(0, 5), [0, 1, 2, 3, 0]);
    assert.equal(highest, Math.PI / 2);
});

test("the phone view comes close, for many places or one", () => {
    const focus = { left: 0, top: 0, width: 343, height: 156 };
    const near = phoneView([[0, 0], [5, 3]], focus).camera.distance;
    const far = phoneView([[0, 0], [50, 30]], focus).camera.distance;
    assert.ok(near < far && far < 400);
    assert.ok(phoneView([[5, 5]], focus).camera.distance < 400);
});

test("one facility alone still works", () => {
    const trip = planTrip([[5, 5]], FOCUS);
    assert.equal(cameraAt(trip, trip.loopStart + 0.5).x, 5);
});

test("the view fits the box inside its margins", () => {
    const box = { left: 0, top: 0, right: 100, bottom: 50 };
    const { scale, x, y } = fitBox(box, 400, 300, [60, 40, 30, 40]);
    assert.ok((0 - x) * scale + 200 >= 39.9 && (100 - x) * scale + 200 <= 360.1);
    assert.ok((0 - y) * scale + 150 >= 59.9 && (50 - y) * scale + 150 <= 270.1);
});
