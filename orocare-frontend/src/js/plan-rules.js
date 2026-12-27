// The rules behind "Plan My Visit": one facility, several services. No page code here, so it is easy to test.
// They only point things out. The patient chooses the order.
import { checkCutoff } from "./cutoff.js";

// rows are the chosen services at one facility: { key, today, cutoff, ... }.
const timeOf = (row, nowMins) => checkCutoff(row.cutoff, nowMins);
const canStillGo = (row, nowMins) => row.today !== "unavailable" && timeOf(row, nowMins).status !== "closed";

// Earliest cutoff first. Services that cannot be done anymore today come last.
export function sortByCutoff(rows, nowMins) {
    const place = (row) => (canStillGo(row, nowMins) ? 0 : 1);
    const cutoff = (row) => timeOf(row, nowMins).cutoff ?? Infinity;
    return [...rows].sort((a, b) => place(a) - place(b) || (cutoff(a) === cutoff(b) ? 0 : cutoff(a) - cutoff(b)));
}

// What the patient should know before choosing an order: [{ code, key, time }], most important first
export function planNotes(rows, { nowMins, doctorIn }) {
    const notes = [];
    if (doctorIn === false) notes.push({ code: "noDoctor" });
    for (const row of rows) {
        const { status } = timeOf(row, nowMins);
        if (row.today === "unavailable") notes.push({ code: "unavailable", key: row.key });
        else if (status === "closed") notes.push({ code: "closed", key: row.key, time: row.cutoff });
        else if (row.today !== "confirmed") notes.push({ code: "notConfirmed", key: row.key });
    }

    const open = sortByCutoff(rows.filter((row) => canStillGo(row, nowMins)), nowMins);
    const [first, second] = open.map((row) => timeOf(row, nowMins).cutoff);
    if (open.length > 1 && first !== null && (second === null || first < second)) notes.push({ code: "closesFirst", key: open[0].key, time: open[0].cutoff });

    const has = (key) => open.some((row) => row.key === key);
    for (const key of ["lab", "refill"]) {
        if (has(key)) notes.push({ code: has("consultation") ? `${key}AfterCheckup` : `${key}Paper`, key });
    }
    return notes;
}