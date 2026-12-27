// Every call the Staff Desk makes to the server. The session is a cookie that this code cannot read.
const TIMEOUT_MS = 20000;
const HANDOFF_TIMEOUT_MS = 40000; // Gemini can be slow

// status is 0 when there was no answer at all (offline, or it took too long).
// current is what someone else saved, sent with a 409.
export class ApiError extends Error {
    constructor(status, message, current = null) {
        super(message);
        this.status = status;
        this.current = current;
    }
}

async function call(method, path, body, timeout = TIMEOUT_MS) {
    let response;
    let data = null;
    try {
        response = await fetch(`/api${path}`, {
            method,
            credentials: "same-origin",
            cache: "no-store",
            signal: AbortSignal.timeout(timeout),
            ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
        });
        const text = await response.text();
        try {
            data = JSON.parse(text);
        } catch {
            // Not JSON: an error page from something between here and the server. Handled below.
        }
    } catch {
        throw new ApiError(0, "Could not reach the server. Check your connection and try again.");
    }
    if (response.ok && data !== null) return data;
    const message = typeof data?.error === "string" ? data.error : "The server had a problem. Try again in a moment.";
    throw new ApiError(response.ok ? 502 : response.status, message, data?.current ?? null);
}

const at = (path, facility) => `${path}?facility=${encodeURIComponent(facility)}`;

export const getMe = () => call("GET", "/me").then(({ user }) => user);
// openDesk is true only in the local beta, where a hospital can be picked without a password
export const getSession = () => call("GET", "/me");
export const openDesk = () => call("POST", "/open-desk", {}).then(({ user }) => user);
export const signIn = (email, password) => call("POST", "/login", { email, password }).then(({ user }) => user);
export const signOut = () => call("POST", "/logout", {});
export const changePassword = (current, next) => call("POST", "/password", { current, next });

export const getDesk = (facility) => call("GET", at("/desk", facility));
export const saveService = (edit) => call("PUT", "/desk/service", edit);
export const saveDetails = (edit) => call("PUT", "/desk/details", edit);
export const confirmAll = (facility) => call("POST", "/desk/confirm-all", { facility });

export const getStaff = (facility) => call("GET", at("/staff", facility)).then(({ staff }) => staff);
export const addStaff = (person) => call("POST", "/staff", person);
export const setStaffActive = (facility, userId, active) => call("PATCH", "/staff", { facility, userId, active });

export const getHandoffReady = () => call("GET", "/handoff").then(({ ready }) => ready === true);
export const askHandoff = (facility) => call("POST", "/handoff", { facility }, HANDOFF_TIMEOUT_MS).then(({ order }) => order);
