// The whole API over HTTP, against a real temporary Postgres
import assert from "node:assert/strict";
import test, { after, before, beforeEach } from "node:test";
import { addPerson, MORNING, PASSWORD, startApi, startDatabase } from "./helpers.js";

let db;
let api;
let ana; // staff at jrbgh
let max; // manager at jrbgh
let bea; // staff at nmmc
let gemini; // each test may replace the pretend Gemini

before(async () => {
    db = await startDatabase();
});
after(async () => {
    await api?.stop();
    await db?.stop();
});
// Every test starts with empty statuses, three people and an API that remembers nothing
beforeEach(async () => {
    await api?.stop();
    await db.owner(`truncate service_doctors, change_log, staff_sessions, staff_members, facility_crowd_ranges;
        update service_status set today_state = null, today_at = null, crowd = 'Unknown', crowd_at = null, waiting = null,
            cutoff = null, reason = '', version = 1, is_sample = false, updated_at = null, updated_by = null;
        update facility_details set doctor_in = null, note = '', version = 1, is_sample = false, updated_at = null, updated_by = null;
        update facilities set takes_part = true;
        delete from staff_users`);
    ana = await addPerson(db.owner, "Ana", { jrbgh: "staff" });
    max = await addPerson(db.owner, "Max", { jrbgh: "manager" });
    bea = await addPerson(db.owner, "Bea", { nmmc: "staff" });
    gemini = () => assert.fail("Gemini was not expected");
    api = await startApi(db.pool, { geminiKey: "fake-key", fetchImpl: async (url, options) => gemini(options) });
});

const change = (extra = {}) => ({
    facility: "jrbgh", service: "prenatal", version: 1, today: "confirmed", crowd: "Busy", waiting: 11, cutoff: "2:00 PM", ...extra,
});
const save = (cookie, extra) => api.send("PUT", "/api/desk/service", change(extra), { cookie });
const desk = async (cookie, facility = "jrbgh") => (await api.send("GET", `/api/desk?facility=${facility}`, null, { cookie })).body;
const publicFacility = async (facility = "jrbgh") =>
    (await api.send("GET", "/api/status")).body.facilities.find((f) => f.facility === facility);
const find = (place, service = "prenatal") => place.services.find((s) => s.service === service);
const refused = (result, status) => {
    assert.equal(result.status, status, JSON.stringify(result.body));
    assert.equal(typeof result.body.error, "string");
};

test("health and the empty public status", async () => {
    assert.deepEqual((await api.send("GET", "/api/health")).body, { ok: true });
    const { status, body, headers } = await api.send("GET", "/api/status");
    assert.equal(status, 200);
    assert.equal(headers.get("cache-control"), "no-store");
    assert.equal(body.now, MORNING);
    assert.equal(body.facilities.length, 9);
    assert.equal(body.facilities.flatMap((f) => f.services).length, 41);
    assert.deepEqual(body.facilities.find((f) => f.facility === "madonna"), {
        facility: "madonna", live: true, doctorIn: null, note: "", detailsAt: null, sample: false,
        services: ["consultation", "prenatal", "lab"].map((service) => (
            { service, today: "scheduled", todayAt: null, crowd: "Unknown", crowdAt: null, cutoff: null, sample: false })),
    });
});

test("saving shows on the public page, without staff details, and touches nothing else", async () => {
    const cookie = await api.signIn(ana);
    const before = await desk(cookie);
    api.later(1);
    const at = api.clock.now.toISOString();
    const saved = await save(cookie, { cutoff: "2:00 pm" });
    assert.equal(saved.status, 200);
    const view = {
        service: "prenatal", today: "confirmed", todayAt: at, crowd: "Busy", crowdAt: at, waiting: 11, lastCrowd: "Busy",
        lastCrowdAt: at, cutoff: "2:00 PM", version: 2, sample: false, ranges: { busyFrom: 9, veryBusyFrom: 19 },
        history: [{
            at, by: "Ana", fromCrowd: "Unknown", crowd: "Busy", fromCutoff: null, cutoff: "2:00 PM",
            fromToday: "scheduled", today: "confirmed",
        }],
    };
    assert.deepEqual(saved.body, view);
    const now = await desk(cookie);
    assert.deepEqual(find(now), view);
    assert.deepEqual(now.services.filter((s) => s.service !== "prenatal"), before.services.filter((s) => s.service !== "prenatal"));

    const shown = await publicFacility();
    assert.deepEqual(find(shown), {
        service: "prenatal", today: "confirmed", todayAt: at, crowd: "Busy", crowdAt: at, cutoff: "2:00 PM", sample: false,
    });
    const everything = JSON.stringify((await api.send("GET", "/api/status")).body);
    assert.doesNotMatch(everything, /waiting|version|updated|history|ranges|ana|orocare\.test/i);
    assert.ok(!everything.includes(ana.id));
});

test("saving the same values again refreshes the times", async () => {
    const cookie = await api.signIn(ana);
    await save(cookie);
    api.later(30);
    const { body } = await save(cookie, { version: 2 });
    assert.equal(body.crowdAt, api.clock.now.toISOString());
    assert.equal(body.todayAt, api.clock.now.toISOString());
    assert.equal(body.version, 3);
});

test("each part of a service keeps its own time, so nothing old looks fresh", async () => {
    const cookie = await api.signIn(ana);
    const first = (await save(cookie)).body.crowdAt;
    // Saves 10 minutes later each time, and gives [todayAt, crowdAt] as "kept" or "now"
    let version = 1;
    let last = { todayAt: first, crowdAt: first };
    const times = async (extra, minutes = 10) => {
        api.later(minutes);
        const { status, body } = await save(cookie, { version: ++version, ...extra });
        assert.equal(status, 200);
        const name = (key) => (body[key] === null ? null : body[key] === api.clock.now.toISOString() ? "now" : body[key] === last[key] ? "kept" : body[key]);
        const result = [name("todayAt"), name("crowdAt")];
        last = body;
        return result;
    };
    assert.deepEqual(await times({ cutoff: "3:00 PM" }), ["kept", "kept"]);
    assert.equal(find(await publicFacility()).crowdAt, first);
    assert.deepEqual(await times({ cutoff: "3:00 PM" }), ["now", "now"]); // nothing changed: still correct
    assert.deepEqual(await times({ cutoff: "3:00 PM", waiting: 12 }), ["kept", "now"]);
    assert.deepEqual(await times({ cutoff: "3:00 PM", waiting: 12, crowd: "Very Busy" }), ["kept", "now"]);
    assert.deepEqual(await times({ waiting: 13, crowd: "Very Busy" }), ["kept", "now"]); // cutoff and count together
    // The level expired, so choosing the same one again is a new report
    assert.deepEqual(await times({ waiting: 13, crowd: "Very Busy", cutoff: "4:00 PM" }, 120), ["kept", "now"]);
    // Expired again, and saved as Unknown with the rest the same: still correct
    assert.deepEqual(await times({ waiting: null, crowd: "Unknown", cutoff: "4:00 PM" }, 120), ["now", null]);
    assert.deepEqual(await times({ waiting: null, crowd: "Unknown", cutoff: "5:00 PM" }), ["kept", null]);
    assert.deepEqual(await times({ waiting: null, crowd: "Unknown", cutoff: "5:00 PM", today: "unavailable" }), ["now", null]);
    assert.deepEqual(await times({ waiting: null, crowd: "Unknown", cutoff: "1:00 PM", today: "unavailable" }), ["kept", null]);
    assert.deepEqual(await times({ cutoff: "1:00 PM" }), ["now", "now"]);
});

test("a confirmation from yesterday is never kept", async () => {
    api.clock.now = new Date("2026-12-25T15:50:00Z"); // 11:50 PM
    const cookie = await api.signIn(ana);
    await save(cookie);
    api.later(20);
    // Only the cutoff differs from last night, but nothing was confirmed yet today
    const { body } = await save(cookie, { version: 2, cutoff: "3:00 PM" });
    assert.deepEqual([body.todayAt, body.crowdAt], [api.clock.now.toISOString(), api.clock.now.toISOString()]);
});

test("a level different from the count is allowed, and both are kept", async () => {
    const { body } = await save(await api.signIn(ana), { waiting: 1, crowd: "Very Busy" });
    assert.equal(body.waiting, 1);
    assert.equal(body.crowd, "Very Busy");
});

test("unavailable clears the crowd level and count", async () => {
    const cookie = await api.signIn(ana);
    await save(cookie);
    const { status, body } = await save(cookie, { version: 2, today: "unavailable" });
    assert.equal(status, 200);
    assert.deepEqual([body.today, body.crowd, body.crowdAt, body.waiting, body.lastCrowd], ["unavailable", "Unknown", null, null, "Unknown"]);
    assert.equal(find(await publicFacility()).today, "unavailable");
    const back = await save(cookie, { version: 3, today: "scheduled", crowd: "Unknown", waiting: null, cutoff: null });
    assert.deepEqual([back.body.today, back.body.todayAt, back.body.cutoff], ["scheduled", null, null]);
});

test("bad values are refused and save nothing", async () => {
    const cookie = await api.signIn(ana);
    const bad = [
        { facility: "nowhere" }, { service: "emergency" }, { service: "vaccination" }, { today: "maybe" }, { crowd: "Full" },
        { crowd: "Available" }, { waiting: -1 }, { waiting: 1000 }, { waiting: "5" }, { cutoff: "16:00" }, { version: "1" },
        { today: "scheduled" }, { crowd: "Unknown" }, { updated_by: max.id }, { sample: true }, { waiting: undefined },
    ];
    for (const extra of bad) refused(await save(cookie, extra), 400);
    assert.equal((await db.owner("select from change_log")).rowCount, 0);
    assert.equal((await db.owner("select from service_status where version <> 1 or updated_at is not null")).rowCount, 0);
});

test("a second person's save with an old version is refused with the current values", async () => {
    const [one, two] = [await api.signIn(ana), await api.signIn(max)];
    await save(one);
    const late = await save(two, { crowd: "Not Busy", waiting: 2 });
    refused(late, 409);
    assert.equal(late.body.current.version, 2);
    assert.equal(late.body.current.crowd, "Busy");
    assert.equal(find(await desk(one)).waiting, 11);
    // At the same moment: exactly one wins
    const both = await Promise.all([save(one, { version: 2 }), save(two, { version: 2 })]);
    assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
});

test("a crowd level expires after 2 hours, but staff still see the last one", async () => {
    const cookie = await api.signIn(ana);
    await save(cookie);
    const at = api.clock.now.toISOString();
    api.later(119);
    assert.equal(find(await publicFacility()).crowd, "Busy");
    api.later(1);
    const shown = find(await publicFacility());
    assert.deepEqual([shown.today, shown.crowd, shown.crowdAt, shown.cutoff], ["confirmed", "Unknown", null, "2:00 PM"]);
    const own = find(await desk(cookie));
    assert.deepEqual([own.crowd, own.crowdAt, own.waiting, own.lastCrowd, own.lastCrowdAt], ["Unknown", null, null, "Busy", at]);
});

test("a new day in Manila clears today, the doctor and the note", async () => {
    api.clock.now = new Date("2026-12-25T15:30:00Z"); // 11:30 PM
    const cookie = await api.signIn(ana);
    await save(cookie);
    await api.send("PUT", "/api/desk/details", { facility: "jrbgh", version: 1, doctorIn: true, note: "Bring your card." }, { cookie });
    api.later(29);
    let shown = await publicFacility();
    assert.deepEqual([shown.doctorIn, shown.note, find(shown).today, find(shown).crowd], [true, "Bring your card.", "confirmed", "Busy"]);
    api.later(1); // midnight, only 30 minutes after the save
    shown = await publicFacility();
    assert.deepEqual([shown.doctorIn, shown.note, find(shown).today, find(shown).crowd], [null, "", "scheduled", "Unknown"]);
    assert.equal((await desk(cookie)).doctorIn, null);
});

test("doctor and note: saved, versioned and separate from the services", async () => {
    const cookie = await api.signIn(ana);
    const before = (await desk(cookie)).services;
    const details = (extra) =>
        api.send("PUT", "/api/desk/details", { facility: "jrbgh", version: 1, doctorIn: false, note: " <b>Hi</b> ", ...extra }, { cookie });
    const saved = await details();
    assert.deepEqual(saved.body, { doctorIn: false, note: "<b>Hi</b>", detailsAt: MORNING, detailsVersion: 2, doctors: [] });
    const late = await details({ note: "other" });
    refused(late, 409);
    assert.deepEqual(late.body.current, saved.body);
    refused(await details({ version: 2, note: "x".repeat(201) }), 400);
    refused(await details({ version: 2, doctorIn: "yes" }), 400);
    const now = await desk(cookie);
    assert.deepEqual(now.services, before);
    assert.deepEqual([now.kind, now.doctorIn, now.note, now.detailsVersion, now.sample], ["hospital", false, "<b>Hi</b>", 2, false]);
    const { rows: [log] } = await db.owner("select service, after_values from change_log");
    assert.deepEqual(log, { service: null, after_values: { doctorIn: false, note: "<b>Hi</b>" } });
});

test("each doctor is in, on a break or out, with a note patients can read", async () => {
    const { rows } = await db.owner(`insert into service_doctors (facility, service, name, place) values
        ('jrbgh', 'dental', 'Dr. B', 1), ('jrbgh', 'consultation', 'Dr. A', 0), ('nmmc', 'lab', 'Dr. N', 0) returning id`);
    const [b, a, n] = rows.map((row) => row.id);
    const cookie = await api.signIn(ana);
    const mark = (version, stateA, stateB, noteA = "") => api.send("PUT", "/api/desk/details", {
        facility: "jrbgh", version, doctorIn: null, note: "", doctors: [{ id: a, state: stateA, note: noteA }, { id: b, state: stateB, note: "" }],
    }, { cookie });
    const states = async () => [(await publicFacility()).doctorIn, ...(await desk(cookie)).doctors.map((d) => d.state)];
    assert.deepEqual(await states(), [null, null, null]);

    assert.equal((await mark(1, "break", "out", "  Back   at 1:00 PM ")).status, 200);
    assert.deepEqual(await states(), [true, "break", "out"]); // a doctor on a break is still in today
    const shown = (await publicFacility()).doctors;
    assert.deepEqual(shown.find((d) => d.name === "Dr. A"),
        { service: "consultation", name: "Dr. A", specialty: "", state: "break", note: "Back at 1:00 PM", placeholder: false }); // no id
    await mark(2, "out", null);
    assert.deepEqual(await states(), [null, "out", null]);
    await mark(3, "out", "out", "Available from 2:00 PM");
    assert.deepEqual(await states(), [false, "out", "out"]);
    // Without the list, the marks stay, and doctorIn cannot say something else
    await api.send("PUT", "/api/desk/details", { facility: "jrbgh", version: 4, doctorIn: true, note: "Hello" }, { cookie });
    assert.deepEqual(await states(), [false, "out", "out"]);
    assert.equal((await desk(cookie)).doctors[0].note, "Available from 2:00 PM");
    // A doctor nobody marked has no note
    await mark(5, null, "in", "Lost");
    assert.deepEqual((await desk(cookie)).doctors.map((d) => d.note), ["", ""]);

    const send = (doctors) => api.send("PUT", "/api/desk/details", { facility: "jrbgh", version: 6, doctorIn: null, note: "", doctors }, { cookie });
    const ok = { state: "in", note: "" };
    refused(await send([{ id: a, ...ok }]), 400);
    refused(await send([{ id: a, ...ok }, { id: a, ...ok }]), 400);
    refused(await send([{ id: a, ...ok }, { id: n, ...ok }]), 400);
    refused(await send([{ id: a, ...ok, state: "lunch" }, { id: b, ...ok }]), 400);
    refused(await send([{ id: a, ...ok, note: "x".repeat(61) }, { id: b, ...ok }]), 400);
    refused(await send("all"), 400);
    refused(await mark(1, "in", "in"), 409);
    assert.ok(!JSON.stringify((await db.owner("select * from change_log")).rows).includes("Dr."));

    api.later(24 * 60);
    assert.deepEqual((await publicFacility()).doctors.map((d) => [d.state, d.note]), [[null, ""], [null, ""]]);
    await db.owner("update facilities set takes_part = false where code = 'jrbgh'");
    assert.ok(!JSON.stringify((await api.send("GET", "/api/status")).body).includes("Dr. A"));
});

test("a reason shows only while the service is not available today", async () => {
    const cookie = await api.signIn(ana);
    const off = { today: "unavailable", crowd: "Unknown", waiting: null, reason: "  No   dentist today " };
    assert.equal((await save(cookie, off)).body.reason, "No dentist today");
    assert.equal(find(await publicFacility()).reason, "No dentist today");
    api.later(24 * 60);
    assert.ok(!("reason" in find(await publicFacility())));
    const again = await api.signIn(ana);
    assert.equal((await save(again, { ...off, version: 2 })).status, 200);
    const back = await save(again, { version: 3, reason: "Ignored" });
    assert.ok(!("reason" in back.body) && !("reason" in find(await publicFacility())));
    refused(await save(again, { ...off, version: 4, reason: "x".repeat(121) }), 400);
    refused(await save(again, { ...off, version: 4, reason: null }), 400);
});

test("a doctor of an unavailable service does not count as in", async () => {
    const { rows: [{ id }] } = await db.owner("insert into service_doctors (facility, service, name) values ('jrbgh', 'prenatal', 'Dr. P') returning id");
    const cookie = await api.signIn(ana);
    await api.send("PUT", "/api/desk/details", { facility: "jrbgh", version: 1, doctorIn: null, note: "", doctors: [{ id, state: "in", note: "" }] }, { cookie });
    assert.equal((await publicFacility()).doctorIn, true);
    await save(cookie, { today: "unavailable", crowd: "Unknown", waiting: null });
    assert.equal((await publicFacility()).doctorIn, false);
    const shown = await desk(cookie);
    assert.deepEqual([shown.doctors[0].state, shown.detailsVersion], ["in", 2]); // the mark is kept
    await save(cookie, { version: 2 });
    assert.equal((await publicFacility()).doctorIn, true);
});

test("confirm all confirms only what is still scheduled", async () => {
    const cookie = await api.signIn(ana);
    await save(cookie);
    await save(cookie, { service: "dental", today: "unavailable", crowd: "Unknown", waiting: null });
    const before = await desk(cookie);
    api.later(5);
    const { status, body } = await api.send("POST", "/api/desk/confirm-all", { facility: "jrbgh" }, { cookie });
    assert.equal(status, 200);
    assert.deepEqual(body, await desk(cookie));
    assert.deepEqual(find(body), find(before));
    assert.deepEqual(find(body, "dental"), find(before, "dental"));
    for (const service of ["consultation", "refill", "lab", "medcert"]) {
        const row = find(body, service);
        assert.deepEqual([row.today, row.todayAt, row.crowd], ["confirmed", api.clock.now.toISOString(), "Unknown"]);
        assert.deepEqual([row.history[0].fromToday, row.history[0].today, row.history[0].by], ["scheduled", "confirmed", "Ana"]);
    }
    assert.equal((await db.owner("select from change_log")).rowCount, 6);
});

test("history keeps the newest five changes", async () => {
    const cookie = await api.signIn(ana);
    for (let version = 1; version <= 7; version++) {
        api.later(1);
        await save(cookie, { version, waiting: version, crowd: version % 2 ? "Busy" : "Not Busy" });
    }
    const { history } = find(await desk(cookie));
    assert.equal(history.length, 5);
    assert.equal(history[0].at, api.clock.now.toISOString());
    assert.deepEqual([history[0].fromCrowd, history[0].crowd], ["Not Busy", "Busy"]);
    assert.ok(history.every((entry, i) => i === 0 || entry.at < history[i - 1].at));
});

test("a facility's own crowd ranges win, and one that does not take part shows nothing", async () => {
    await db.owner("insert into facility_crowd_ranges values ('jrbgh', 'prenatal', 2, 3)");
    const cookie = await api.signIn(ana);
    await save(cookie);
    assert.deepEqual(find(await desk(cookie)).ranges, { busyFrom: 2, veryBusyFrom: 3 });
    assert.deepEqual(find(await desk(cookie), "dental").ranges, { busyFrom: 6, veryBusyFrom: 13 });

    await db.owner("update facilities set takes_part = false where code = 'jrbgh'");
    const shown = await publicFacility();
    assert.deepEqual([shown.live, shown.doctorIn, shown.note], [false, null, ""]);
    assert.deepEqual(find(shown), {
        service: "prenatal", today: "scheduled", todayAt: null, crowd: "Unknown", crowdAt: null, cutoff: null, sample: false,
    });
});

test("saving a sample row makes it real", async () => {
    await db.owner("update service_status set is_sample = true; update facility_details set is_sample = true");
    const cookie = await api.signIn(ana);
    assert.equal((await save(cookie)).body.sample, false);
    const now = await desk(cookie);
    assert.deepEqual([now.sample, find(now, "lab").sample], [true, true]);
    assert.equal((await publicFacility()).sample, true);
});

test("saving never passes a made-up level off as a real one", async () => {
    await db.owner("update service_status set is_sample = true, today_state = 'confirmed', today_at = '2020-01-01', crowd = 'Busy', crowd_at = '2020-01-01', waiting = 20");
    const cookie = await api.signIn(ana);
    const { body } = await api.send("POST", "/api/desk/confirm-all", { facility: "jrbgh" }, { cookie });
    for (const row of body.services) {
        assert.deepEqual([row.today, row.crowd, row.waiting, row.lastCrowd, row.sample], ["confirmed", "Unknown", null, "Unknown", false]);
    }
});

test("signed-out people and other facilities' staff are refused everywhere", async () => {
    const calls = [
        ["GET", "/api/desk?facility=jrbgh"], ["PUT", "/api/desk/service", change()],
        ["POST", "/api/desk/confirm-all", { facility: "jrbgh" }],
        ["PUT", "/api/desk/details", { facility: "jrbgh", version: 1, doctorIn: true, note: "" }],
        ["GET", "/api/staff?facility=jrbgh"],
        ["POST", "/api/staff", { facility: "jrbgh", name: "New", email: "new@orocare.test", password: "a-new-password" }],
        ["PATCH", "/api/staff", { facility: "jrbgh", userId: ana.id, active: false }],
        ["POST", "/api/handoff", { facility: "jrbgh" }],
    ];
    const other = await api.signIn(bea);
    for (const [method, url, body] of calls) {
        refused(await api.send(method, url, body), 401);
        refused(await api.send(method, url, body, { cookie: "orocare_session=made-up" }), 401);
        refused(await api.send(method, url, body, { cookie: other }), 403);
    }
    refused(await api.send("GET", "/api/handoff"), 401);
    refused(await api.send("POST", "/api/password", { current: "a", next: "b" }), 401);
    refused(await api.send("GET", "/api/desk?facility=nowhere", null, { cookie: other }), 400);
    refused(await api.send("GET", "/api/desk", null, { cookie: other }), 400);
    assert.equal((await db.owner("select from change_log")).rowCount, 0);
    assert.equal((await db.owner("select from service_status where updated_at is not null")).rowCount, 0);
});

test("signing in, who am I, and signing out", async () => {
    assert.deepEqual((await api.send("GET", "/api/me")).body, { user: null });
    const result = await api.send("POST", "/api/login", { email: " ANA@orocare.test ", password: PASSWORD });
    const user = { id: ana.id, name: "Ana", email: "ana@orocare.test", facilities: [{ facility: "jrbgh", role: "staff" }] };
    assert.deepEqual(result.body, { user });
    assert.match(result.setCookie, /^orocare_session=[\w-]{43}; HttpOnly; SameSite=Strict; Path=\/; Max-Age=43200$/);
    const { cookie } = result;
    assert.deepEqual((await api.send("GET", "/api/me", null, { cookie })).body, { user });
    const { rows: [session] } = await db.owner("select * from staff_sessions");
    assert.match(session.token_hash, /^[0-9a-f]{64}$/);

    const out = await api.send("POST", "/api/logout", {}, { cookie });
    assert.deepEqual([out.status, out.cookie], [200, "orocare_session="]);
    assert.match(out.setCookie, /Max-Age=0/);
    assert.deepEqual((await api.send("GET", "/api/me", null, { cookie })).body, { user: null });
    refused(await save(cookie), 401);
    assert.equal((await api.send("POST", "/api/logout", {})).status, 200);
});

test("a session ends after 12 hours", async () => {
    const cookie = await api.signIn(ana);
    api.later(12 * 60 - 1);
    assert.equal((await api.send("GET", "/api/me", null, { cookie })).body.user.id, ana.id);
    api.later(1);
    assert.equal((await api.send("GET", "/api/me", null, { cookie })).body.user, null);
});

test("wrong sign-ins look the same and are limited", async () => {
    const login = (email, password) => api.send("POST", "/api/login", { email, password });
    const wrong = await login(ana.email, "wrong");
    const unknown = await login("nobody@orocare.test", "wrong");
    refused(wrong, 401);
    assert.deepEqual([unknown.status, unknown.body], [wrong.status, wrong.body]);
    assert.equal(wrong.setCookie, null);
    // Sent together, so the limit must also count tries that are still being checked
    const more = await Promise.all(Array.from({ length: 9 }, () => login(ana.email, "wrong")));
    assert.equal(more.filter((r) => r.status === 429).length, 2);
    refused(await login(ana.email, PASSWORD), 429);
    assert.equal((await login(max.email, PASSWORD)).status, 200);
    api.later(15);
    assert.equal((await login(ana.email, PASSWORD)).status, 200);
});

test("changing a password ends the person's other sessions only", async () => {
    const [here, elsewhere, manager] = [await api.signIn(ana), await api.signIn(ana), await api.signIn(max)];
    const next = "a-brand-new-password";
    const set = (body) => api.send("POST", "/api/password", body, { cookie: here });
    refused(await set({ current: "wrong", next }), 400);
    refused(await set({ current: PASSWORD, next: "short" }), 400);
    assert.deepEqual((await set({ current: PASSWORD, next })).body, { ok: true });
    const who = async (cookie) => (await api.send("GET", "/api/me", null, { cookie })).body.user?.name ?? null;
    assert.deepEqual([await who(here), await who(elsewhere), await who(manager)], ["Ana", null, "Max"]);
    refused(await api.send("POST", "/api/login", { email: ana.email, password: PASSWORD }), 401);
    assert.equal((await api.send("POST", "/api/login", { email: ana.email, password: next })).status, 200);
});

test("managers add, disable and enable staff, and disabling works at once", async () => {
    const [manager, staff] = [await api.signIn(max), await api.signIn(ana)];
    const add = (extra, cookie = manager) => api.send("POST", "/api/staff",
        { facility: "jrbgh", name: "Leo", email: "Leo@orocare.test", password: PASSWORD, ...extra }, { cookie });
    const setActive = (userId, active, cookie = manager) =>
        api.send("PATCH", "/api/staff", { facility: "jrbgh", userId, active }, { cookie });

    refused(await add({}, staff), 403);
    refused(await api.send("GET", "/api/staff?facility=jrbgh", null, { cookie: staff }), 403);
    refused(await setActive(max.id, false, staff), 403);
    for (const extra of [{ email: "leo" }, { name: " " }, { password: "short" }, { role: "manager" }]) refused(await add(extra), 400);

    const { status, body } = await add();
    assert.equal(status, 200);
    assert.deepEqual(body.staff.map(({ name, role, active }) => [name, role, active]),
        [["Max", "manager", true], ["Ana", "staff", true], ["Leo", "staff", true]]);
    const leo = body.staff[2];
    assert.deepEqual(leo, { id: leo.id, name: "Leo", email: "leo@orocare.test", role: "staff", active: true, addedAt: MORNING });
    refused(await add(), 409);
    refused(await add({ email: max.email }), 409);

    const cookie = await api.signIn(leo);
    assert.equal((await save(cookie)).status, 200);
    assert.equal((await setActive(leo.id, false)).body.staff.find((s) => s.id === leo.id).active, false);
    refused(await save(cookie, { version: 2 }), 403);
    refused(await api.send("GET", "/api/desk?facility=jrbgh", null, { cookie }), 403);
    assert.equal((await api.send("GET", "/api/me", null, { cookie })).body.user, null);
    refused(await api.send("POST", "/api/login", { email: leo.email, password: PASSWORD }), 403);
    // His name stays in the history
    assert.equal(find(await desk(staff)).history[0].by, "Leo");
    assert.equal((await setActive(leo.id, true)).status, 200);
    assert.equal((await save(cookie, { version: 2 })).status, 200);

    refused(await setActive(max.id, false), 403); // herself or himself
    refused(await setActive(bea.id, false), 404); // not on this list
    refused(await setActive("not-an-id", false), 400);
});

test("adding someone who already has an account keeps their password and their other facility", async () => {
    const manager = await api.signIn(max);
    const { status, body } = await api.send("POST", "/api/staff",
        { facility: "jrbgh", name: "Other name", email: bea.email, password: "ignored-password" }, { cookie: manager });
    assert.equal(status, 200);
    assert.equal(body.staff.find((s) => s.id === bea.id).name, "Bea");
    assert.doesNotMatch(JSON.stringify(body), /password/i);
    refused(await api.send("POST", "/api/login", { email: bea.email, password: "ignored-password" }), 401);
    const cookie = await api.signIn(bea);
    assert.equal((await save(cookie)).status, 200);
    await api.send("PATCH", "/api/staff", { facility: "jrbgh", userId: bea.id, active: false }, { cookie: manager });
    refused(await save(cookie, { version: 2 }), 403);
    assert.equal((await save(cookie, { facility: "nmmc" })).status, 200);
});

test("the shape of a request is checked first", async () => {
    const login = (options) => api.send("POST", "/api/login", { email: "a", password: "b" }, options);
    refused(await api.send("GET", "/api/nothing"), 404);
    refused(await api.send("GET", "/api/constructor"), 404);
    refused(await api.send("GET", "/"), 404);
    refused(await api.send("GET", "/api/login"), 405);
    refused(await api.send("DELETE", "/api/desk/service", {}), 405);
    refused(await login({ headers: { Origin: "https://evil.test" } }), 403);
    refused(await login({ headers: { Origin: null } }), 403);
    refused(await login({ headers: { Origin: "null" } }), 403);
    refused(await login({ headers: { "Content-Type": "text/plain" } }), 415);
    refused(await login({ raw: "{ not json" }), 400);
    refused(await login({ raw: "null" }), 400);
    refused(await login({ raw: Buffer.from([0x22, 0xff, 0x22]) }), 400);
    refused(await login({ raw: JSON.stringify({ email: "x".repeat(8200), password: "" }) }), 413);
    refused(await login({ raw: "x".repeat(3_000_000) }), 413);
    refused(await api.send("POST", "/api/login", { email: "a", password: "b", admin: true }), 400);
});

test("allowed websites and Secure cookies", async () => {
    const site = await startApi(db.pool, { allowedOrigins: ["https://orocare.test"] });
    try {
        const headers = { Origin: "https://orocare.test" };
        const body = { email: ana.email, password: PASSWORD };
        assert.equal((await site.send("POST", "/api/login", body, { headers })).status, 200);
        refused(await site.send("POST", "/api/login", body, { headers: { Origin: "https://other.test" } }), 403);
    } finally {
        await site.stop();
    }
    // fetch cannot set Host, so this uses node:http
    const { request } = await import("node:http");
    const setCookie = await new Promise((resolve, reject) => {
        const req = request({
            port: api.port, host: "127.0.0.1", method: "POST", path: "/api/login",
            headers: { Host: "orocare.test", Origin: "https://orocare.test", "Content-Type": "application/json" },
        }, (res) => {
            res.resume();
            resolve(res.headers["set-cookie"][0]);
        });
        req.on("error", reject);
        req.end(JSON.stringify({ email: ana.email, password: PASSWORD }));
    });
    assert.match(setCookie, /; Secure$/);
});

test("handoff uses the database, sends no names, and notices changes", async () => {
    const cookie = await api.signIn(ana);
    await save(cookie);
    await api.send("PUT", "/api/desk/details", { facility: "jrbgh", version: 1, doctorIn: true, note: "Secret note" }, { cookie });
    assert.deepEqual((await api.send("GET", "/api/handoff", null, { cookie })).body, { ready: true });
    const order = [6, 5, 4, 3, 2, 1].map((number) => ({ desk: number, brief: `Check ${number}.` }));
    const answer = () => Response.json({ steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify({ order }) }] }] });
    const ask = (body = { facility: "jrbgh" }) => api.send("POST", "/api/handoff", body, { cookie });

    let sent;
    gemini = (options) => (sent = options.body, answer());
    const result = await ask();
    assert.equal(result.status, 200);
    // prenatal is the only one staff updated, so it was the last desk
    assert.equal(result.body.order[0].service, "prenatal");
    assert.equal(new Set(result.body.order.map((row) => row.service)).size, 6);
    assert.doesNotMatch(sent, /jrbgh|borja|prenatal|dental|consultation|refill|medcert|\bana\b|secret|orocare\.test/i);
    assert.match(sent, /peopleWaiting\\":11/);

    refused(await ask({ facility: "jrbgh", desks: [] }), 400);
    api.later(1);
    gemini = async () => {
        await save(cookie, { version: 2, crowd: "Very Busy" });
        return answer();
    };
    await save(cookie, { service: "lab" });
    const changed = await ask();
    refused(changed, 409);
    assert.equal(changed.body.error, "The statuses changed while Gemini was working. Ask again.");
});

test("a database failure shows a plain message", async () => {
    const broken = { query: async () => { throw new Error("password=secret host=db"); } };
    const site = await startApi(broken);
    const { error } = console;
    console.error = () => {};
    try {
        const result = await site.send("GET", "/api/status");
        refused(result, 500);
        assert.doesNotMatch(result.body.error, /secret|host/);
        refused(await site.send("GET", "/api/health"), 503);
    } finally {
        console.error = error;
        await site.stop();
    }
});
