// Run with: npm test. Needs no internet.
import assert from "node:assert/strict";
import test from "node:test";
import { AREAS, LAND, UPTOWN } from "../src/data/barangay-shapes.js";
import { BARANGAYS, GROUPS } from "../src/data/barangays.js";

const inGroup = (group) => BARANGAYS.filter((place) => place.group === group);
const official = BARANGAYS.filter(({ group }) => group !== "up" && group !== "town");

// Counts how many edges a line going east from the point crosses: odd means inside
const inRing = ([x, y], ring) => {
    let inside = false;
    ring.forEach(([x1, y1], i) => {
        const [x2, y2] = ring.at(i - 1);
        if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
    });
    return inside;
};
const inArea = (point, name) => AREAS[name].shape.some((ring) => inRing(point, ring));

test("all 80 barangays, the Uptown places and the nearby towns are listed", () => {
    assert.equal(official.length, 80);
    const counts = Object.fromEntries(GROUPS.map((group) => [group, inGroup(group).length]));
    assert.deepEqual(counts, { near: 13, up: 24, east: 9, west: 6, south: 12, pob: 40, town: 7 });
    assert.equal(BARANGAYS.length, 111);
    assert.deepEqual(inGroup("pob").map(({ name }) => name), Array.from({ length: 40 }, (_, i) => `Barangay ${i + 1}`));
});

test("the far southern barangays are included", () => {
    ["Besigan", "Tignapoloan", "Dansolihon"].forEach((name) =>
        assert.ok(inGroup("south").some((place) => place.name === name), name));
});

test("places are in group order, then name order", () => {
    const sorted = [...BARANGAYS].sort((a, b) =>
        GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.name.localeCompare(b.name, "en", { numeric: true }));
    assert.deepEqual(BARANGAYS.map(({ name }) => name), sorted.map(({ name }) => name));
});

test("no name is used twice", () => {
    // Pages find a place by its name alone
    assert.equal(new Set(BARANGAYS.map(({ name }) => name)).size, BARANGAYS.length);
});

test("every place outside Uptown has a border with its label inside", () => {
    const expected = BARANGAYS.filter(({ group }) => group !== "up").map(({ name }) => name);
    assert.deepEqual(Object.keys(AREAS), expected);
    expected.forEach((name) => assert.ok(inArea(AREAS[name].at, name), name));
});

test("every barangay's own point is inside its border", () => {
    official.forEach(({ name, lat, lng }) => assert.ok(inArea([lng, lat], name), name));
});

test("every Uptown place is inside the barangay it names, and only the road names none", () => {
    inGroup("up").forEach(({ name, inside, road, lat, lng }) => {
        assert.ok(inRing([lng, lat], UPTOWN), `${name} is outside Uptown`);
        if (road) return assert.equal(inside, undefined);
        assert.ok(official.some((place) => place.name === inside), `${name}: ${inside}`);
        assert.ok(inArea([lng, lat], inside), `${name} is not in ${inside}`);
    });
    assert.deepEqual(inGroup("up").filter(({ road }) => road).map(({ name }) => name), ["Masterson Avenue"]);
});

test("every neighbour is a listed town, and every town has a province", () => {
    const towns = inGroup("town").map(({ name }) => name);
    official.forEach(({ name, beside = [] }) =>
        beside.forEach((town) => assert.ok(towns.includes(town), `${name}: ${town}`)));
    inGroup("town").forEach(({ name, province }) => assert.ok(province, name));
});

test("the surrounding land is there to draw", () => {
    assert.ok(LAND.length > 0);
    LAND.forEach((ring) => assert.ok(ring.length > 3));
});
