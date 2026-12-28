// The database's own rules, tested as orocare_app with plain SQL. The API's JavaScript is not involved.
import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { asUser, createPool, refusePowerfulRole } from "../src/db.js";
import { seedAccounts, seedSamples } from "../src/seed.js";
import { addPerson, startDatabase } from "./helpers.js";

const REFUSED = { code: "42501" }; // Postgres for "permission denied" and "breaks a security rule"
let db;
let ana; // staff at jrbgh
let max; // manager at jrbgh
let bea; // staff at nmmc
let mia; // manager at nmmc

before(async () => {
    db = await startDatabase();
    ana = await addPerson(db.owner, "Ana", { jrbgh: "staff" });
    max = await addPerson(db.owner, "Max", { jrbgh: "manager" });
    bea = await addPerson(db.owner, "Bea", { nmmc: "staff" });
    mia = await addPerson(db.owner, "Mia", { nmmc: "manager" });
});
after(() => db?.stop());

const as = (person, sql, values) => asUser(db.pool, person.id, (client) => client.query(sql, values));
const setStatus = (person, facility, savedBy = person) =>
    as(person, "update service_status set waiting = null, updated_by = $2 where facility = $1", [facility, savedBy.id]);
const setNote = (person, facility) =>
    as(person, "update facility_details set note = 'x', updated_by = $2 where facility = $1", [facility, person.id]);
const addLog = (person, facility, author = person) =>
    as(person, `insert into change_log (user_id, facility, service, at, before_values, after_values)
        values ($1, $2, 'lab', now(), '{}', '{}')`, [author.id, facility]);

test("all migrations ran once, with every facility, range and service", async () => {
    assert.deepEqual(db.added, ["001_tables.sql", "002_security.sql", "003_reference_data.sql", "004_doctors.sql", "005_reason.sql", "006_doctor_status.sql"]);
    assert.deepEqual(await db.postgres.prepare(), []);
    const count = async (table) => Number((await db.owner(`select count(*) from ${table}`)).rows[0].count);
    assert.equal(await count("facilities"), 9);
    assert.equal(await count("crowd_ranges"), 14);
    assert.equal(await count("service_status"), 41);
    assert.equal(await count("facility_details"), 9);
});

test("the API's role is limited, and an administrator is refused", async () => {
    await refusePowerfulRole(db.pool);
    const { rows: [role] } = await db.owner(`select rolsuper, rolcreatedb, rolcreaterole, rolbypassrls,
        (select count(*) from pg_tables where tableowner = 'orocare_app') as owns from pg_roles where rolname = 'orocare_app'`);
    assert.deepEqual(role, { rolsuper: false, rolcreatedb: false, rolcreaterole: false, rolbypassrls: false, owns: "0" });
    const { rows: open } = await db.owner(`select relname from pg_class where relkind = 'r'
        and relnamespace = 'public'::regnamespace and relname <> 'schema_migrations'
        and not (relrowsecurity and relforcerowsecurity)`);
    assert.deepEqual(open, []);
    await assert.rejects(db.pool.query("select * from schema_migrations"), REFUSED);

    await db.postgres.withOwner(async (client) => {
        await assert.rejects(refusePowerfulRole(client), /must connect as orocare_app/);
    });
});

test("staff can change their own facility only", async () => {
    assert.equal((await setStatus(ana, "jrbgh")).rowCount, 6);
    assert.equal((await setNote(ana, "jrbgh")).rowCount, 1);
    assert.equal((await addLog(ana, "jrbgh")).rowCount, 1);

    assert.equal((await setStatus(bea, "jrbgh")).rowCount, 0);
    assert.equal((await setNote(bea, "jrbgh")).rowCount, 0);
    await assert.rejects(addLog(bea, "jrbgh"), REFUSED);
    // No facility in the "where" at all: still only their own rows
    assert.equal((await as(bea, "update service_status set waiting = null, updated_by = $1", [bea.id])).rowCount, 6);
    const { rows } = await db.owner("select distinct facility, updated_by from service_status where updated_by is not null order by facility");
    assert.deepEqual(rows, [{ facility: "jrbgh", updated_by: ana.id }, { facility: "nmmc", updated_by: bea.id }]);
});

test("nobody can sign a change with another person's name", async () => {
    await assert.rejects(setStatus(ana, "jrbgh", max), REFUSED);
    await assert.rejects(addLog(ana, "jrbgh", max), REFUSED);
});

test("without a signed-in person nothing can be changed", async () => {
    assert.equal((await db.pool.query("update service_status set waiting = null")).rowCount, 0);
    assert.equal((await db.pool.query("select * from change_log")).rowCount, 0);
    assert.equal((await db.pool.query("select id from staff_users")).rowCount, 0);
    assert.equal((await db.pool.query("select * from staff_members")).rowCount, 0);
    assert.equal((await db.pool.query("select * from staff_sessions")).rowCount, 0);
});

test("the signed-in person does not carry over to the next request on the same connection", async () => {
    const single = createPool({ ...db.postgres.appConfig, max: 1 });
    try {
        await asUser(single, ana.id, (client) => client.query("select 1"));
        assert.equal((await single.query("select app_user_id() as id")).rows[0].id, null);
        await assert.rejects(asUser(single, ana.id, (client) => client.query("select nonsense")));
        assert.equal((await single.query("select app_user_id() as id")).rows[0].id, null);
    } finally {
        await single.end();
    }
});

test("history can be read by that facility only, and never changed or removed", async () => {
    await addLog(ana, "jrbgh");
    assert.ok((await as(max, "select * from change_log")).rowCount >= 1);
    assert.equal((await as(bea, "select * from change_log where facility = 'jrbgh'")).rowCount, 0);
    for (const person of [ana, max]) {
        await assert.rejects(as(person, "update change_log set at = now()"), REFUSED);
        await assert.rejects(as(person, "delete from change_log"), REFUSED);
        await assert.rejects(as(person, "truncate change_log"), REFUSED);
    }
});

test("tables cannot be altered, added to or emptied by the API's role", async () => {
    for (const sql of [
        "insert into service_status (facility, service) values ('madonna', 'dental')", "delete from service_status",
        "update service_status set facility = 'nmmc'", "update facilities set takes_part = false",
        "update crowd_ranges set busy_from = 1", "alter table service_status disable row level security",
        "delete from staff_members", "create table extra (id int)", "set role postgres",
    ]) await assert.rejects(as(max, sql), (error) => ["42501", "42P17"].includes(error.code), sql);
});

test("only a facility's manager can add or disable its staff", async () => {
    const add = (person, userId, facility, role = "staff") =>
        as(person, "insert into staff_members (user_id, facility, role, added_by) values ($1, $2, $3, $4)", [userId, facility, role, person.id]);
    const disable = (person, userId) => as(person, "update staff_members set active = false where user_id = $1", [userId]);

    await assert.rejects(add(ana, bea.id, "jrbgh"), REFUSED); // ordinary staff
    await assert.rejects(add(mia, bea.id, "jrbgh"), REFUSED); // another facility's manager
    await assert.rejects(add(max, bea.id, "jrbgh", "manager"), REFUSED); // cannot create managers
    await assert.rejects(as(ana, "update staff_members set role = 'manager'"), REFUSED);
    assert.equal((await disable(mia, ana.id)).rowCount, 0);
    assert.equal((await disable(ana, ana.id)).rowCount, 0);
    assert.equal((await disable(max, max.id)).rowCount, 0);

    assert.equal((await add(max, bea.id, "jrbgh")).rowCount, 1);
    assert.equal((await setNote(bea, "jrbgh")).rowCount, 1);
    assert.equal((await disable(max, bea.id)).rowCount, 1); // her nmmc row is not touched
    assert.equal((await setNote(bea, "jrbgh")).rowCount, 0);
    assert.equal((await setNote(bea, "nmmc")).rowCount, 1);
});

test("password hashes and other people's sessions stay hidden", async () => {
    await assert.rejects(as(max, "select password_hash from staff_users"), REFUSED);
    assert.equal((await as(max, "update staff_users set password_hash = 'x' where id = $1", [ana.id])).rowCount, 0);
    await assert.rejects(as(ana, `insert into staff_sessions values ('t', $1, now(), now() + interval '1 hour')`, [max.id]), REFUSED);
    await assert.rejects(as(ana, "insert into staff_users (email, name, password_hash) values ('n@x.test', 'N', 'x')"), REFUSED);
    // Mia does not work with Ana
    assert.equal((await as(mia, "select id from staff_users where id = $1", [ana.id])).rowCount, 0);
});

test("the tables refuse impossible values", async () => {
    const bad = [
        "update service_status set crowd = 'Busy', crowd_at = now()", // not confirmed today
        "update service_status set today_state = 'unavailable', today_at = now(), crowd = 'Busy', crowd_at = now()",
        "update service_status set today_state = 'confirmed'", "update service_status set waiting = 5",
        "update service_status set today_state = 'confirmed', today_at = now(), crowd = 'Full', crowd_at = now()",
        "update service_status set cutoff = '16:00'", "update service_status set cutoff = '4:00 pm'",
        "update crowd_ranges set busy_from = 0", "update crowd_ranges set very_busy_from = busy_from",
        "update facility_details set note = repeat('x', 201)",
    ];
    for (const sql of bad) await assert.rejects(db.owner(sql), { code: "23514" }, sql);
    await assert.rejects(addPerson(db.owner, "Two", { jrbgh: "manager" }), { code: "23505" });
    await assert.rejects(db.owner("insert into staff_users (email, name, password_hash) values ('ANA@OROCARE.TEST', 'A', 'x')"), { code: "23505" });
});

test("doctors can be read and marked by their own facility only", async () => {
    await db.owner("insert into service_doctors (facility, service, name) values ('jrbgh', 'lab', 'Dr. Test')");
    const mark = (person, by = person) => as(person, "update service_doctors set in_today = true, marked_at = now(), marked_by = $1", [by.id]);
    assert.equal((await as(bea, "select * from service_doctors")).rowCount, 0);
    assert.equal((await mark(bea)).rowCount, 0);
    assert.equal((await db.pool.query("select * from service_doctors")).rowCount, 0);
    await assert.rejects(mark(ana, max), REFUSED);
    assert.equal((await mark(ana)).rowCount, 1);
    await assert.rejects(as(max, "update service_doctors set name = 'x'"), REFUSED);
    await assert.rejects(as(max, "delete from service_doctors"), REFUSED);
    await db.owner("delete from service_doctors");
});

test("sample data fills untouched rows only, and only on this computer", async () => {
    const now = new Date("2026-12-24T16:05:00Z"); // 12:05 AM in Manila
    await db.owner("update service_status set updated_by = null");
    await db.owner("update service_status set updated_by = $1, waiting = null where facility = 'jrbgh' and service = 'lab'", [ana.id]);
    await db.postgres.withOwner((client) => seedSamples(client, { now }));
    const samples = async () => Number((await db.owner("select count(*) from service_status where is_sample")).rows[0].count);
    assert.equal(await samples(), 40);
    // Even just after midnight, samples count as today
    const { rows: [{ oldest }] } = await db.owner("select min(today_at) as oldest from service_status where is_sample");
    assert.equal(oldest.toISOString(), "2026-12-24T16:00:00.000Z");
    await db.postgres.withOwner((client) => seedSamples(client, { now, all: true }));
    assert.equal(await samples(), 41);

    // Fresh times on a sample row keep its version, or the next save on an open Staff Desk would be refused.
    // Replacing what staff saved is a real change, so that gets a new one.
    const versionAt = async (service) =>
        (await db.owner("select version from service_status where facility = 'jrbgh' and service = $1", [service])).rows[0].version;
    const sampleVersion = await versionAt("consultation");
    await db.postgres.withOwner((client) => seedSamples(client, { now }));
    assert.equal(await versionAt("consultation"), sampleVersion);
    await db.owner("update service_status set is_sample = false, updated_by = $1 where facility = 'jrbgh' and service = 'lab'", [ana.id]);
    const staffVersion = await versionAt("lab");
    await db.postgres.withOwner((client) => seedSamples(client, { now, all: true }));
    assert.equal(await versionAt("lab"), staffVersion + 1);

    // Placeholder doctors: each service has more than one, added once. Marks saved by staff stay.
    const { rows: [doctors] } = await db.owner(`select count(*) as total, count(distinct (facility, service)) as services,
        count(*) filter (where not is_sample) as real from service_doctors`);
    assert.deepEqual([doctors.services, doctors.real], ["41", "0"]);
    assert.ok(Number(doctors.total) >= 82);
    await db.owner(`update facility_details set is_sample = false, updated_by = $1 where facility = 'jrbgh'`, [ana.id]);
    await db.owner("update service_doctors set in_today = null, on_break = false, marked_at = null where facility = 'jrbgh'");
    await db.postgres.withOwner((client) => seedSamples(client, { now }));
    const { rows: [after] } = await db.owner(`select count(*) as total, count(in_today) filter (where facility = 'jrbgh') as marked from service_doctors`);
    assert.deepEqual(after, { total: doctors.total, marked: "0" });

    // Each sample level matches its count
    const { rows: wrong } = await db.owner(`select s.facility, s.service from service_status s
        join facilities f on f.code = s.facility join crowd_ranges r on r.kind = f.kind and r.service = s.service
        where s.crowd <> 'Unknown' and s.crowd <> case when s.waiting >= r.very_busy_from then 'Very Busy'
            when s.waiting >= r.busy_from then 'Busy' else 'Not Busy' end`);
    assert.deepEqual(wrong, []);

    const elsewhere = { host: "db.example.com", query: () => assert.fail("must not reach the database") };
    await assert.rejects(seedSamples(elsewhere), /only for a database on this computer/);
    await assert.rejects(seedAccounts(elsewhere), /only for a database on this computer/);
});

test("beta accounts are added once and a changed password is kept", async () => {
    await db.owner("delete from staff_members where role = 'manager' and facility = 'jrbgh'");
    await db.postgres.withOwner(seedAccounts);
    await db.owner("update staff_users set password_hash = 'changed' where email = 'staff.jrbgh@orocare.test'");
    await db.postgres.withOwner(seedAccounts);
    const { rows } = await db.owner("select email, password_hash = 'changed' as changed from staff_users where name like 'Beta%' order by email");
    assert.deepEqual(rows.map((r) => r.changed), [false, false, false, true]);
});
