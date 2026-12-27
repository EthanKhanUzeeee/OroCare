// The web API: checks each request, finds the right action and turns errors into short messages.
import { createServer } from "node:http";
import { createAuth, requireMember, SESSION_SECONDS } from "./auth.js";
import { OPEN_DESK } from "./beta-accounts.js";
import { createCutoffClock } from "./cutoff-clock.js";
import { asUser } from "./db.js";
import { confirmAll, readDesk, readServiceRows, saveDetails, saveService } from "./desk.js";
import { createHandoff } from "./handoff.js";
import { HttpError } from "./http-error.js";
import { readPublicStatus } from "./public-status.js";
import { addStaff, listStaff, setStaffActive } from "./staff.js";
import * as check from "./validate.js";

const MAX_BODY_BYTES = 8 * 1024;
const COOKIE = "orocare_session";

function readToken(req) {
    const pair = (req.headers.cookie || "").split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`));
    return pair ? pair.slice(COOKIE.length + 1) : null;
}

function sessionCookie(req, token, seconds) {
    const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host || "");
    // Browsers drop Secure cookies on plain http, which is what your own computer uses
    return `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${seconds}${isLocal ? "" : "; Secure"}`;
}

// Stops another website from sending changes with a signed-in person's cookie
function checkOrigin(req, allowedOrigins) {
    const origin = req.headers.origin;
    if (allowedOrigins.includes(origin)) return;
    let originHost = null;
    try {
        originHost = new URL(origin).host;
    } catch {
        // Missing or broken origin. Refused below.
    }
    if (!originHost || originHost !== req.headers.host) throw new HttpError(403, "This request came from another website.");
}

async function readJson(req) {
    const type = (req.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
    if (type !== "application/json") throw new HttpError(415, "JSON required.");
    const chunks = [];
    let size = 0;
    // Read to the end without keeping it, because closing early can make the browser miss the 413 answer
    for await (const chunk of req) {
        size += chunk.length;
        if (size <= MAX_BODY_BYTES) chunks.push(chunk);
    }
    if (size > MAX_BODY_BYTES) throw new HttpError(413, "Request too large.");
    try {
        return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
    } catch {
        throw new HttpError(400, "Request not understood.");
    }
}

// openDesk: anyone may open any facility's desk without a password. Only for "npm run beta", never online.
// demoClock: see cutoff-clock.js. website: answers everything outside /api/, when hosted. fetchImpl and now are replaced only by the tests.
export function createApi({ pool, geminiKey, allowedOrigins = [], demoClock, website, openDesk = false, fetchImpl, now = () => new Date() }) {
    const auth = createAuth({ pool, now });
    const handoff = createHandoff({
        apiKey: geminiKey, now, fetchImpl, cutoffClock: createCutoffClock({ now, demo: demoClock }),
    });

    // Runs the action only for someone signed in
    const signedIn = (action) => async (request) => {
        const userId = await auth.userIdFor(request.token);
        if (!userId) throw new HttpError(401, "Please sign in.");
        return action({ ...request, userId });
    };
    // Same, inside one database transaction as that person
    const asStaff = (action) =>
        signedIn((request) => asUser(pool, request.userId, (client) => action(client, request)));

    // shared tells the website that this is the picker's person, not someone's own account
    const withShared = (user) => (openDesk && user?.email === OPEN_DESK.email ? { ...user, shared: true } : user);
    const facilityInUrl = (url) => check.facility(url.searchParams.get("facility"));
    const { facility, version, active } = check;

    const routes = {
        "/api/health": {
            GET: async () => {
                await pool.query("select 1").catch(() => {
                    throw new HttpError(503, "The database is not answering.");
                });
                return { ok: true };
            },
        },
        "/api/status": { GET: () => readPublicStatus(pool, now()) },
        "/api/login": {
            POST: async ({ req, res, input }) => {
                const fields = check.readFields(input, { email: check.anyText, password: check.anyText });
                const { token, user } = await auth.login(fields);
                res.setHeader("Set-Cookie", sessionCookie(req, token, SESSION_SECONDS));
                return { user };
            },
        },
        "/api/logout": {
            POST: async ({ req, res, token, input }) => {
                check.readFields(input, {});
                await auth.logout(token);
                res.setHeader("Set-Cookie", sessionCookie(req, "", 0));
                return { ok: true };
            },
        },
        "/api/me": { GET: async ({ token }) => ({ user: withShared(await auth.me(token)), ...(openDesk && { openDesk }) }) },
        ...(openDesk && {
            "/api/open-desk": {
                POST: async ({ req, res, input }) => {
                    check.readFields(input, {});
                    const { token, user } = await auth.loginWithoutPassword(OPEN_DESK.email);
                    res.setHeader("Set-Cookie", sessionCookie(req, token, SESSION_SECONDS));
                    return { user: withShared(user) };
                },
            },
        }),
        "/api/password": {
            POST: signedIn(async ({ userId, token, input }) => {
                const fields = check.readFields(input, { current: check.anyText, next: check.newPassword });
                await auth.changePassword(userId, token, fields);
                return { ok: true };
            }),
        },
        "/api/desk": {
            GET: asStaff((client, { userId, url }) => readDesk(client, userId, facilityInUrl(url), now())),
        },
        "/api/desk/service": {
            PUT: asStaff((client, { userId, input }) => {
                const { service, today, crowd, waiting, cutoff } = check;
                const fields = check.readFields(input, { facility, service, version, today, crowd, waiting, cutoff });
                return saveService(client, userId, fields, now());
            }),
        },
        "/api/desk/confirm-all": {
            POST: asStaff((client, { userId, input }) =>
                confirmAll(client, userId, check.readFields(input, { facility }).facility, now())),
        },
        "/api/desk/details": {
            PUT: asStaff((client, { userId, input }) => {
                const { doctorIn, note } = check;
                return saveDetails(client, userId, check.readFields(input, { facility, version, doctorIn, note }), now());
            }),
        },
        "/api/staff": {
            GET: asStaff((client, { userId, url }) => listStaff(client, userId, facilityInUrl(url))),
            POST: asStaff((client, { userId, input }) => {
                const { name, email, newPassword: password } = check;
                return addStaff(client, userId, check.readFields(input, { facility, name, email, password }), now());
            }),
            PATCH: asStaff((client, { userId, input }) =>
                setStaffActive(client, userId, check.readFields(input, { facility, userId: check.userId, active }))),
        },
        "/api/handoff": {
            GET: signedIn(() => ({ ready: handoff.isReady() })),
            POST: signedIn(({ userId, input }) => {
                const code = check.readFields(input, { facility }).facility;
                // Read again after Gemini answers, so the database is not kept waiting in between
                return handoff.draft(code, () => asUser(pool, userId, async (client) => {
                    await requireMember(client, userId, code);
                    return readServiceRows(client, code);
                }));
            }),
        },
    };

    async function answer(req, res) {
        let url;
        try {
            url = new URL(req.url, "http://localhost");
        } catch {
            throw new HttpError(400, "Request not understood.");
        }
        const methods = Object.hasOwn(routes, url.pathname) ? routes[url.pathname] : null;
        if (!methods) throw new HttpError(404, "Not found.");
        if (!Object.hasOwn(methods, req.method)) {
            res.setHeader("Allow", Object.keys(methods).join(", "));
            throw new HttpError(405, "Method not allowed.");
        }
        let input;
        if (req.method !== "GET") {
            checkOrigin(req, allowedOrigins);
            input = await readJson(req);
        }
        return methods[req.method]({ req, res, url, input, token: readToken(req) });
    }

    const server = createServer(async (req, res) => {
        if (website && !req.url.startsWith("/api/")) return website(req, res);
        let status = 200;
        let body;
        try {
            body = await answer(req, res);
        } catch (error) {
            if (error instanceof HttpError) {
                ({ status, body } = error);
            } else {
                // Details stay in this window. The website only learns that it failed.
                console.error(`${req.method} ${req.url.split("?")[0]} failed: ${error.message}`);
                status = 500;
                body = { error: "Something went wrong. Please try again." };
            }
        }
        res.writeHead(status, {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        });
        res.end(JSON.stringify(body));
    });
    server.headersTimeout = 10000;
    server.requestTimeout = 15000;
    return server;
}

export function listen(server, port, host = "127.0.0.1") {
    return new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, host, () => {
            server.off("error", reject);
            resolve(server.address().port);
        });
    });
}

export function closeServer(server) {
    return new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections();
    });
}
