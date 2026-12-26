// Run with: npm test. Checks the search in the "Where are you?" screen.
import assert from "node:assert/strict";
import { test } from "node:test";
import { BARANGAYS } from "../src/data/barangays.js";
import { findPlaces } from "../src/js/place-search.js";
import { placeText } from "../src/js/place-text.js";

const PLACES = [
    { name: "Carmen", group: "near", also: ["Macanhan", "Silver Creek"] },
    { name: "Pueblo de Oro", group: "up", inside: "Carmen" },
    { name: "Masterson Avenue", group: "up", road: true },
    { name: "F. S. Catanico", group: "east", beside: ["Libona"] },
    { name: "Canito-an", group: "west", also: ["Silver Creek"] },
    { name: "Indahag", group: "east", also: ["Santo Niño"] },
    { name: "Barangay 4", group: "pob" },
    { name: "Barangay 40", group: "pob" },
    { name: "Talakag", group: "town", province: "Bukidnon" },
    { name: "Iligan City", group: "town", province: "Lanao del Norte" },
];
const names = (query) => findPlaces(query, PLACES).map(({ place }) => place.name);
const hits = (query) => findPlaces(query, PLACES).map(({ hit }) => hit);

test("an empty search gives every place, in the same order", () => {
    for (const query of ["", "   ", undefined]) assert.deepEqual(names(query), PLACES.map(({ name }) => name));
});

test("capitals, spaces, dots, dashes and accents do not matter", () => {
    assert.deepEqual(names("canitoan"), ["Canito-an"]);
    assert.deepEqual(names("Canito an"), ["Canito-an"]);
    assert.deepEqual(names("fs cat"), ["F. S. Catanico"]);
    assert.deepEqual(names(" PUEBLO de oro "), ["Pueblo de Oro"]);
    assert.deepEqual(names("santo nino"), ["Indahag"]);
});

test("short ways to write a numbered barangay work", () => {
    for (const query of ["brgy 40", "Brgy. 40", "bgy40", "barangay 40", "40"]) assert.deepEqual(names(query), ["Barangay 40"], query);
    assert.deepEqual(names("brgy 4"), ["Barangay 4", "Barangay 40"]);
});

test("a local name finds its barangay and says which name matched", () => {
    assert.deepEqual(findPlaces("macan", PLACES), [{ place: PLACES[0], hit: "Macanhan" }]);
    assert.deepEqual(names("silver creek"), ["Carmen", "Canito-an"]);
    assert.deepEqual(hits("carmen"), [""]);
});

test("Uptown finds every Uptown place, and a province finds its towns", () => {
    assert.deepEqual(names("uptown"), ["Pueblo de Oro", "Masterson Avenue"]);
    assert.deepEqual(names("lanao"), ["Iligan City"]);
    assert.deepEqual(names("bukidnon"), ["Talakag"]);
    assert.deepEqual([...hits("uptown"), ...hits("lanao")], ["", "", ""]);
});

test("a name that is not there gives nothing", () => {
    assert.deepEqual(names("manila"), []);
});

test("every language has the same words as English", () => {
    const shape = (words) => Object.entries(words).map(([key, value]) => `${key} ${typeof value}`).sort();
    const english = placeText("en");
    for (const lang of ["bis", "fil"]) {
        assert.deepEqual(shape(placeText(lang)), shape(english));
        assert.deepEqual(Object.keys(placeText(lang).groups), Object.keys(english.groups));
    }
    assert.deepEqual(shape(placeText("xx")), shape(english));
});

test("names beside a barangay read as a sentence", () => {
    assert.equal(placeText("en").beside(["Libona"]), "Beside Libona");
    assert.equal(placeText("bis").beside(["Baungon", "Talakag"]), "Tupad sa Baungon ug Talakag");
    assert.equal(placeText("fil").beside(["A", "B", "C"]), "Katabi ng A, B at C");
});

test("\"brgy\" before a name does not hide the place", () => {
    for (const query of ["Brgy Carmen", "bgy. carmen", "Barangay Carmen"]) {
        assert.ok(findPlaces(query, BARANGAYS).some(({ place }) => place.name === "Carmen"), query);
    }
    assert.equal(findPlaces("brgy", BARANGAYS).length, 40);
});
