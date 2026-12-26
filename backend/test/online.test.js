// The hosted version, against a real Postgres whose owner is not an administrator, as on Neon and Render
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { request } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after, before } from "node:test";
import pg from "pg";
import { BETA_ACCOUNTS } from "../src/beta-accounts.js";
import { startOnline } from "../src/online.js";
import { startDatabase } from "./helpers.js";

const PASSWORD = "only-for-this-test";
const PUBLIC_HOST = "orocare.example.com";
let db;
let folder;
let settings;
let site;

// Sent as the hosting service sends it: plain HTTP inside, with the public address as Host
const send = (method, url, body, origin = `https://${PUBLIC_HOST}`) =>
    new Promise((resolve, reject) => {
        const headers = { Host: PUBLIC_HOST, ...(body && { "Content-Type": "application/json", Origin: origin }) };
        const req = request({ port: site.port, host: "127.0.0.1", method, path: url, headers }, async (res) => {
            const chunks = await Array.fromAsync(res);
            resolve({ status: res.statusCode, headers: res.headers, text: Buffer.concat(chunks).toString() });
        });
        req.on("error", reject);
        req.end(body && JSON.stringify(body));
    });

before(async () => {
    db = await startDatabase();
    // orocare_app was made by the administrator for other tests. Here the site must make its own.
    await db.owner("drop owned by orocare_app");
    await db.postgres.withOwner(async (client) => {
        await client.query("drop database if exists hosted");
        await client.query("create role site_owner login createrole createdb nosuperuser password 'p@ss/word'");
    });
    await db.pool.end();
    db.pool.end = async () => {}; // already closed
    await db.owner("drop role orocare_app");
    await db.owner("create database hosted owner site_owner");

    folder = await mkdtemp(path.join(tmpdir(), "orocare-site-"));
    await mkdir(path.join(folder, "assets"));
    await writeFile(path.join(folder, "index.html"), "<h1>OroCare</h1>");
    await writeFile(path.join(folder, "assets", "app-1.js"), "1;");
    await writeFile(path.join(folder, ".DS_Store"), "private");
    const { port } = db.postgres.appConfig;
    settings = {
        databaseUrl: `postgresql://site_owner:${encodeURIComponent("p@ss/word")}@127.0.0.1:${port}/hosted`,
        websiteFolder: folder, port: 0, host: "127.0.0.1", demo: true, staffPassword: PASSWORD,
    };
    site = await startOnline(settings);
});
after(async () => {
    await site?.stop();
    await db?.stop();
    if (folder) await rm(folder, { recursive: true, force: true });
});

test("the website and the API share one address", async () => {
    const page = await send("GET", "/?from=test");
    assert.deepEqual([page.status, page.text, page.headers["cache-control"]], [200, "<h1>OroCare</h1>", "no-cache"]);
    assert.match((await send("GET", "/assets/app-1.js")).headers["cache-control"], /immutable/);
    assert.equal((await send("GET", "/api/health")).status, 200);
    const { facilities } = JSON.parse((await send("GET", "/api/status")).text);
    assert.equal(facilities.length, 9);
    assert.ok(facilities.every(({ services }) => services.every(({ sample }) => sample)));
});

test("other files on the server cannot be opened", async () => {
    for (const url of ["/.DS_Store", "/../package.json", "/..%2f..%2fpackage.json", "/assets", "/index.php"]) {
        assert.equal((await send("GET", url)).status, 404, url);
    }
    assert.equal((await send("POST", "/", {})).status, 405);
});

test("pretend staff sign in with the private password only", async () => {
    const [account] = BETA_ACCOUNTS;
    const known = await send("POST", "/api/login", { email: account.email, password: account.password });
    assert.equal(known.status, 401);
    const signedIn = await send("POST", "/api/login", { email: account.email, password: PASSWORD });
    assert.equal(signedIn.status, 200);
    assert.match(signedIn.headers["set-cookie"][0], /HttpOnly; SameSite=Strict;.*Secure/);
    const foreign = await send("POST", "/api/login", { email: account.email, password: PASSWORD }, "https://evil.example");
    assert.equal(foreign.status, 403);
});

test("a second start keeps the data, and works beside the first", async () => {
    const second = await startOnline(settings);
    try {
        const client = new pg.Client({ connectionString: settings.databaseUrl });
        await client.connect();
        const { rows: [{ count }] } = await client.query("select count(*) from staff_users");
        await client.end();
        assert.equal(Number(count), BETA_ACCOUNTS.length);
        assert.equal((await send("GET", "/api/health")).status, 200);
    } finally {
        await second.stop();
    }
});

test("a new password in the settings replaces the old one", async () => {
    const { email } = BETA_ACCOUNTS[0];
    const status = async (password) => (await send("POST", "/api/login", { email, password })).status;
    const changed = "another-test-password";
    await (await startOnline({ ...settings, staffPassword: changed })).stop();
    assert.deepEqual([await status(changed), await status(PASSWORD)], [200, 401]);
    await (await startOnline(settings)).stop();
    assert.equal(await status(PASSWORD), 200);
});

test("wrong settings are refused with a clear message", async () => {
    const refused = (change, message) => assert.rejects(startOnline({ ...settings, ...change }), message);
    await refused({ databaseUrl: undefined }, /DATABASE_URL is missing/);
    await refused({ databaseUrl: "postgresql://a:b@ep-x-pooler.example.com/db" }, /direct database address/);
    await refused({ demo: false }, /OROCARE_DEMO=1/);
    await refused({ staffPassword: "short" }, /12 to 128/);
    await refused({ websiteFolder: path.join(folder, "assets") }, /not built yet/);
});
