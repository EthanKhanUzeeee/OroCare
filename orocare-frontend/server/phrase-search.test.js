// Run with: node --test server/phrase-search.test.js. Needs no internet.
import assert from "node:assert/strict";
import test from "node:test";
import { matchPhrase } from "../src/js/phrase-search.js";
import { FIRST_SET, SECOND_SET } from "./phrases.js";

const ROUTINE_TARGET = 36; // of 40, from the proposal
const services = (text) => matchPhrase(text).services;
const isEmergency = (text) => matchPhrase(text).emergency;
const texts = (phrases) => phrases.map(({ text }) => text);

for (const [name, set] of Object.entries({ FIRST_SET, SECOND_SET })) {
    test(`${name}: has 40 routine, 30 urgent and 10 symptom phrases, none repeated`, () => {
        assert.deepEqual([set.routine.length, set.urgent.length, set.routineSymptoms.length], [40, 30, 10]);
        const all = texts([...set.routine, ...set.urgent, ...set.routineSymptoms]);
        assert.equal(new Set(all).size, all.length);
    });

    test(`${name}: at least ${ROUTINE_TARGET} of 40 routine phrases find the right service first`, (t) => {
        const missed = set.routine.filter(({ text, service }) => services(text)[0] !== service);
        const correct = set.routine.length - missed.length;
        t.diagnostic(`${correct} of ${set.routine.length} correct`);
        assert.ok(correct >= ROUTINE_TARGET, `Missed: ${texts(missed).join("; ")}`);
    });

    test(`${name}: every urgent phrase is flagged`, () => {
        assert.deepEqual(texts(set.urgent.filter(({ text }) => !isEmergency(text))), []);
    });

    test(`${name}: routine phrases and symptoms stay quiet, symptoms lead to consultation only`, (t) => {
        const falseAlarms = texts([...set.routine, ...set.routineSymptoms]).filter(isEmergency);
        t.diagnostic(`${falseAlarms.length} false alarms in 50 phrases`);
        assert.deepEqual(falseAlarms, []);
        for (const { text } of set.routineSymptoms) assert.deepEqual(services(text), ["consultation"], text);
    });
}

test("spelling, case, accents, punctuation and spacing do not matter", () => {
    for (const text of ["magpa bakuna", "pabakuna", "MAGPA-BAKUNA!!", "  mag   pabakuna ", "bakúna", "vakuna"]) {
        assert.deepEqual(services(text), ["vaccination"], text);
    }
    for (const text of ["ngipon", "ngipin", "Ngipen?"]) assert.deepEqual(services(text), ["dental"], text);
    for (const text of ["buntis", "mabdos", "mabuntis", "pre-natal", "prenatal checkup"]) {
        assert.deepEqual(services(text), ["prenatal"], text);
    }
    for (const text of ["chek up", "check-up", "checkup", "tsek ap"]) assert.deepEqual(services(text), ["consultation"], text);
    for (const text of ["I can\u2019t breathe", "CANT BREATH", "di-makahinga", "sakiiit akong dughan", "na-koryente"]) {
        assert.equal(isEmergency(text), true, text);
    }
});

test("facility names, barangays and random text match nothing", () => {
    const names = [
        "ACE Medical Center CDO", "Cagayan de Oro City Health Office", "Capitol University Medical Center",
        "Carmen Barangay Health Center", "J.R. Borja General Hospital", "Madonna and Child Hospital",
        "Maria Reyna - Xavier University Hospital", "Northern Mindanao Medical Center",
        "Saint Francis Doctors' Hospital and Medical Center", "Camaman-an", "Divisoria / Poblacion", "Lapasan",
        "Upper Canitoan", "Lumbia", "Pigsag-an", "hello", "asdf", "pizza", "label", "collaborate", "birth certificate",
        "", "   ", "***", "(((", "123",
    ];
    for (const name of names) assert.deepEqual(matchPhrase(name), { emergency: false, services: [] }, name);
});

test("look-alike words do not raise a false alarm", () => {
    const quiet = [
        "gusto ko magpabakuna pero di ko kabalo asa", "magpapakonsulta tungod sa dugo", "blood pressure very high",
        "pregnant blood test", "buntis ko magpa test sa dugo", "sa umaga masakit ang lalamunan ko", "my child was born last week",
        "no appointment, can I talk to a doctor", "naputol ang ngipin ko", "nagkalibanga ang bata", "kagat ng aso",
        "refill sa inhaler sa hubak", "buntis ko sakit akong ngipon",
    ];
    for (const text of quiet) assert.equal(isEmergency(text), false, text);
});

test("an emergency still returns services, and never more than two", () => {
    assert.deepEqual(matchPhrase("buntis ako at dinudugo"), { emergency: true, services: ["prenatal"] });
    assert.deepEqual(services("lab, medcert, bakuna ug ngipon"), ["medcert", "vaccination"]);
    assert.deepEqual(services("blood test for pregnancy"), ["lab", "prenatal"]);
});

test("odd or very long input is safe and quick", () => {
    for (const value of [undefined, null, 5, {}, []]) assert.deepEqual(matchPhrase(value), { emergency: false, services: [] });
    const start = performance.now();
    for (const text of ["a".repeat(1e6), "sakit akong ".repeat(1e5), "-".repeat(1e6), "na ".repeat(1e5)]) matchPhrase(text);
    assert.ok(performance.now() - start < 500);
    assert.equal(isEmergency(`chest pain ${"x ".repeat(5000)}`), true);
});

test("firecracker injuries are flagged, firecracker talk is not", () => {
    ["naputukan", "naputukan ng paputok", "nabuthan og labintador", "firecracker injury", "naputukan at dumudugo"]
        .forEach((text) => assert.equal(matchPhrase(text).emergency, true, text));
    assert.equal(matchPhrase("bawal ang paputok").emergency, false);
});
