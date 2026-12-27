// The Staff Desk: sign-in, today's services, the doctor and advisory form, staff accounts and the shift handoff.
// Everything is saved on the server. Saving, minute refreshes and reloads change single fields only,
// so nothing being typed in another row is ever lost.
import { formatTime, parseTime } from "./cutoff.js";
import { CROWD_LEVELS, LEVEL_EXPIRY, levelForCount, parseCount } from "./crowd-level.js";
import { escapeHtml } from "./escape-html.js";
import { serviceLabel } from "./patientView.js";
import { createShiftHandoff } from "./shift-handoff.js";
import { createStaffAccounts } from "./staff-accounts.js";
import * as api from "./staff-api.js";
import { timeAgo } from "./time-ago.js";

const TODAY_TEXT = { confirmed: "Confirmed", scheduled: "Not confirmed", unavailable: "Not available today" };
const NOTE_MAX = 200;
const MIN_PASSWORD = 12;
const SESSION_ENDED = "Your session ended. Sign in again to continue.";
const OFFLINE_TEXT = "Not saved. We will try again when you are back online.";
const CUTOFF_ERROR = "Type a time like 2:00\u00a0PM, or leave it empty.";
const COUNT_ERROR = "Type a whole number, like 12, or leave it empty.";

const RING = "focus:outline-none focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2";
const LABEL_CLASS = "block text-xs font-semibold text-stone-700 mb-1.5";
const FIELD_CLASS =
    "w-full min-h-[44px] bg-white border border-stoneborder rounded-lg px-3 py-2 text-sm text-ink " +
    "focus:outline-none focus:border-pine focus-visible:ring-2 focus-visible:ring-pine " +
    "aria-[invalid=true]:border-[#B92B2B] disabled:bg-stone-100 disabled:text-stone-500";
const MAIN_BUTTON = `min-h-[44px] px-5 py-2 bg-pine hover:bg-pine-dark text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 ${RING}`;
const PLAIN_BUTTON = `min-h-[44px] px-4 py-2 rounded-lg border border-pine/40 bg-white hover:bg-pine-light text-pine text-sm font-semibold transition-colors ${RING}`;
const PANEL_CLASS = "bg-surface border border-stoneborder rounded-xl p-4 sm:p-5";
const ERROR_CLASS = "empty:hidden text-sm font-semibold text-[#B92B2B]";

const ago = (iso) => timeAgo(Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60000)), "en");
const isOld = (iso) => Boolean(iso) && Date.now() - Date.parse(iso) >= LEVEL_EXPIRY;
const latest = (...times) => times.filter(Boolean).sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1) ?? null;
const waitingText = (service) => (service.waiting === null || service.waiting === undefined ? "" : String(service.waiting));

/* ---------- Words made from saved data ---------- */

function updatedText(service) {
    if (service.sample) return "Sample data";
    const time = latest(service.todayAt, service.crowdAt, service.history?.[0]?.at);
    return time ? `Updated ${ago(time)}` : "Not updated yet";
}

function lastLevelText({ crowd, lastCrowd, lastCrowdAt }) {
    if (crowd !== "Unknown" || !lastCrowd || lastCrowd === "Unknown" || !isOld(lastCrowdAt)) return "";
    return `Last level: ${lastCrowd}, ${ago(lastCrowdAt)}. Count again.`;
}

const hasRanges = (ranges) => Number.isInteger(ranges?.busyFrom) && Number.isInteger(ranges.veryBusyFrom);
const rangesText = (ranges) => (hasRanges(ranges) ? `Busy from ${ranges.busyFrom}, Very Busy from ${ranges.veryBusyFrom}` : "");

function describeService(service) {
    const parts = [TODAY_TEXT[service.today] ?? service.today];
    if (service.today === "confirmed") parts.push(service.crowd === "Unknown" ? "level Unknown" : service.crowd);
    if (waitingText(service)) parts.push(`${service.waiting} waiting`);
    parts.push(service.cutoff ? `cutoff ${service.cutoff}` : "no cutoff");
    return parts.join(", ");
}

const doctorText = (doctorIn) => (doctorIn === null || doctorIn === undefined ? "not set today" : doctorIn ? "Yes" : "No");
const describeDetails = ({ doctorIn, note }) => `Doctor in today: ${doctorText(doctorIn)}, ${note ? `advisory "${note}"` : "no advisory"}`;

/* ---------- HTML ---------- */

const signInHtml = () => `
    <form novalidate class="${PANEL_CLASS} max-w-md mx-auto space-y-4">
        <div class="space-y-1">
            <p class="text-xs uppercase tracking-[0.14em] text-pine font-semibold">Facility Staff Desk</p>
            <h1 class="font-serif font-bold text-2xl text-ink">Sign in</h1>
        </div>
        <p id="signin-reason" data-reason role="alert" class="empty:hidden rounded-lg bg-oro-light p-3 text-sm font-semibold text-ink"></p>
        <div>
            <label for="signin-email" class="${LABEL_CLASS}">Email</label>
            <input id="signin-email" name="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" aria-describedby="signin-reason signin-error" class="${FIELD_CLASS}" />
        </div>
        <div>
            <label for="signin-password" class="${LABEL_CLASS}">Password</label>
            <input id="signin-password" name="password" type="password" autocomplete="current-password" aria-describedby="signin-error" class="${FIELD_CLASS}" />
        </div>
        <p id="signin-error" data-error role="alert" class="${ERROR_CLASS}"></p>
        <button type="submit" class="${MAIN_BUTTON} w-full">Sign in</button>
        <p class="text-sm text-stone-600">No account? Ask your facility manager for an account.</p>
    </form>`;

// Beta only: the server offers this, and never does online
const pickerHtml = (facilities) => `
    <section class="${PANEL_CLASS} max-w-2xl mx-auto space-y-4">
        <div class="space-y-1">
            <p class="text-xs uppercase tracking-[0.14em] text-pine font-semibold">Facility Staff Desk</p>
            <h1 data-title tabindex="-1" class="font-serif font-bold text-2xl text-ink focus:outline-none">Choose your facility</h1>
            <p class="text-sm text-stone-600">No password needed. This is only for the beta on this computer.</p>
        </div>
        <p data-reason role="alert" class="empty:hidden rounded-lg bg-oro-light p-3 text-sm font-semibold text-ink"></p>
        <ul class="grid gap-2 sm:grid-cols-2">
            ${facilities.map(({ id, name }) => `<li><button type="button" data-pick="${escapeHtml(id)}" class="${PLAIN_BUTTON} w-full h-full text-left">${escapeHtml(name)}</button></li>`).join("")}
        </ul>
        <button type="button" data-use-account class="min-h-[44px] text-sm font-semibold text-pine underline rounded ${RING}">Sign in with an account instead</button>
    </section>`;

function headerHtml(user, facilityId, nameOf) {
    const picker = user.facilities.length > 1 ? `
        <div class="max-w-md">
            <label for="desk-facility" class="${LABEL_CLASS}">Facility</label>
            <select id="desk-facility" data-facility class="${FIELD_CLASS}">
                ${user.facilities.map(({ facility }) => `<option value="${escapeHtml(facility)}" ${facility === facilityId ? "selected" : ""}>${escapeHtml(nameOf(facility))}</option>`).join("")}
            </select>
        </div>` : "";
    return `
        <header class="space-y-4 border-b border-stoneborder pb-5">
            <div class="space-y-1">
                <p class="text-xs uppercase tracking-[0.14em] text-pine font-semibold">Facility Staff Desk</p>
                <h1 data-title tabindex="-1" class="font-serif font-bold text-2xl sm:text-3xl text-ink focus:outline-none">${escapeHtml(nameOf(facilityId))}</h1>
                <p class="text-sm text-stone-600 break-words">Signed in as ${escapeHtml(user.name)}</p>
            </div>
            ${picker}
            <div class="flex flex-wrap gap-2">
                <button type="button" data-handoff class="${PLAIN_BUTTON}">Shift handoff</button>
                ${user.shared ? "" : `<button type="button" data-password class="${PLAIN_BUTTON}">Change password</button>`}
                <button type="button" data-signout class="${PLAIN_BUTTON}">${user.shared ? "Choose another facility" : "Sign out"}</button>
            </div>
            <p data-header-msg role="status" class="empty:hidden text-sm font-semibold text-ink"></p>
        </header>`;
}

const startHtml = () => `
    <section class="${PANEL_CLASS} space-y-3">
        <h2 data-start-title tabindex="-1" class="font-serif font-bold text-lg text-ink focus:outline-none">Start of day</h2>
        <p data-unconfirmed role="status" class="text-base font-semibold text-ink"></p>
        <button type="button" data-confirm-all aria-describedby="confirm-all-help" class="${MAIN_BUTTON} w-full sm:w-auto">Confirm all services for today</button>
        <p id="confirm-all-help" class="text-sm text-stone-600">If you can update only once a day, press this first. It tells patients that your services are open today.</p>
        <p data-start-msg role="status" class="empty:hidden text-sm font-semibold"></p>
    </section>`;

const detailsHtml = () => `
    <section class="${PANEL_CLASS}">
        <form data-details novalidate class="space-y-4">
            <h2 class="font-serif font-bold text-lg text-ink">Doctor and advisory</h2>
            <fieldset>
                <legend class="${LABEL_CLASS}">Doctor in today</legend>
                <div class="flex flex-wrap items-center gap-x-6">
                    ${[["yes", "Yes"], ["no", "No"]].map(([value, label]) => `
                        <label class="inline-flex items-center gap-2 min-h-[44px] pr-2 text-sm font-semibold text-ink cursor-pointer">
                            <input type="radio" name="doctorIn" value="${value}" class="w-5 h-5 accent-pine ${RING}" />${label}
                        </label>`).join("")}
                    <span data-doctor-unset class="text-sm text-stone-600">Not set today</span>
                </div>
            </fieldset>
            <div>
                <label for="desk-note" class="${LABEL_CLASS}">Desk advisory</label>
                <input type="text" id="desk-note" name="note" maxlength="${NOTE_MAX}" autocomplete="off" aria-describedby="desk-note-count" class="${FIELD_CLASS}" />
                <p id="desk-note-count" data-note-count class="mt-1 text-sm text-stone-600"></p>
            </div>
            <div class="flex flex-wrap items-center gap-3">
                <button type="submit" class="${MAIN_BUTTON}">Save<span class="sr-only"> doctor and advisory</span></button>
                <p data-updated class="text-sm text-stone-600"></p>
            </div>
            <p data-save-msg role="status" class="empty:hidden text-sm font-semibold break-words"></p>
        </form>
    </section>`;

function rangeCells({ busyFrom, veryBusyFrom }) {
    const span = (from, to) => (to < from ? "None" : from === to ? String(from) : `${from} to ${to}`);
    return [span(0, busyFrom - 1), span(busyFrom, veryBusyFrom - 1), `${veryBusyFrom} or more`];
}

function guideHtml(services) {
    const rows = services.filter((s) => hasRanges(s.ranges)).map((s) => `
        <tr class="border-t border-stoneborder/70">
            <th scope="row" class="py-2 pr-2 text-left font-semibold text-ink">${escapeHtml(serviceLabel(s.service, "en"))}</th>
            ${rangeCells(s.ranges).map((cell) => `<td class="py-2 pr-2">${cell}</td>`).join("")}
        </tr>`).join("");
    return `
        <details class="${PANEL_CLASS} py-2 sm:py-2">
            <summary class="cursor-pointer min-h-[44px] py-2.5 text-base font-semibold text-pine rounded ${RING}">How to choose a level</summary>
            <div class="space-y-4 pb-3 text-sm text-stone-700">
                <ul class="list-disc pl-5 space-y-1.5">
                    <li>Count the people waiting for that service right now. Do not count people already being seen.</li>
                    <li>Count the waiting area, or take the numbers issued minus the number now serving.</li>
                    <li>Priority lanes count too.</li>
                    <li>If the count is on the edge, choose the higher level.</li>
                    <li>If you are not sure, choose Unknown.</li>
                    <li>A level expires after 2 hours. Then patients see that the line is unknown.</li>
                </ul>
                <table class="w-full">
                    <caption class="text-left font-semibold text-ink pb-2">People waiting, for each level at this facility</caption>
                    <thead><tr>${["Service", "Not Busy", "Busy", "Very Busy"].map((h) => `<th scope="col" class="py-2 pr-2 text-left font-semibold text-stone-700">${h}</th>`).join("")}</tr></thead>
                    <tbody>${rows}</tbody>
                </table>
                <p>These are starting values set by the OroCare team. The facility has not confirmed them yet.</p>
            </div>
        </details>`;
}

function serviceRowHtml(service) {
    const key = escapeHtml(service.service);
    const name = escapeHtml(serviceLabel(service.service, "en"));
    const hidden = `<span class="sr-only">, ${name}</span>`;
    const option = ([value, label]) => `<option value="${value}">${label}</option>`;
    return `
        <form data-service="${key}" novalidate class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-[minmax(0,1fr)_176px_100px_132px_112px_auto] gap-x-3 gap-y-3 items-end py-5">
            <div class="col-span-full lg:col-span-1 self-center min-w-0">
                <h3 class="text-base font-semibold text-ink">${name}</h3>
                <p data-updated class="text-sm text-stone-600"></p>
            </div>
            <div class="col-span-2 sm:col-span-1 min-w-0">
                <label for="today-${key}" class="${LABEL_CLASS}">Today${hidden}</label>
                <select id="today-${key}" name="today" class="${FIELD_CLASS}">${Object.entries(TODAY_TEXT).map(option).join("")}</select>
            </div>
            <div class="min-w-0">
                <label for="waiting-${key}" class="${LABEL_CLASS} whitespace-nowrap">People waiting${hidden}</label>
                <input id="waiting-${key}" name="waiting" type="text" inputmode="numeric" maxlength="3" autocomplete="off" aria-describedby="ranges-${key} suggested-${key} error-${key}" class="${FIELD_CLASS}" />
            </div>
            <div class="min-w-0">
                <label for="crowd-${key}" class="${LABEL_CLASS}">Crowd level${hidden}</label>
                <select id="crowd-${key}" name="crowd" aria-describedby="last-${key}" class="${FIELD_CLASS} font-semibold">${CROWD_LEVELS.map((level) => option([level, level])).join("")}</select>
            </div>
            <div class="min-w-0">
                <label for="cutoff-${key}" class="${LABEL_CLASS}">Cutoff${hidden}</label>
                <input id="cutoff-${key}" name="cutoff" type="text" maxlength="12" autocomplete="off" aria-describedby="error-${key}" class="${FIELD_CLASS}" />
            </div>
            <div class="sm:col-span-full lg:col-span-1 sm:text-right"><button type="submit" class="${MAIN_BUTTON} w-full sm:w-auto">Save<span class="sr-only"> ${name}</span></button></div>
            <div class="col-span-full space-y-1 text-sm text-stone-600">
                <p><span id="ranges-${key}">${escapeHtml(rangesText(service.ranges))}</span> <span id="suggested-${key}" data-suggested role="status" class="font-semibold text-ink"></span></p>
                <p id="last-${key}" data-last class="empty:hidden font-semibold text-[#A36210]"></p>
                <p id="error-${key}" data-error role="alert" class="${ERROR_CLASS}"></p>
                <p data-save-msg role="status" class="empty:hidden font-semibold break-words"></p>
            </div>
        </form>`;
}

/* ---------- One form with its own Save ---------- */

// Used by every service row and by the doctor form.
// groupOf(fieldName): fields in one group are kept or replaced together.
// read() returns what to send, or null after showing what is wrong. send(edit, version) returns the saved data.
// fill(data, group) puts saved data in one group's fields. describe(data) is one line of plain text.
function createEditor({ form, data, version, groups, groupOf, read, send, fill, describe, afterChange, onSaved, onSignedOut, keepsUntil = Infinity }) {
    const button = form.querySelector("button[type=submit]");
    const messageBox = form.querySelector("[data-save-msg]");
    let edited = new Set(); // groups the person changed since the last save
    let pending = null; // { edited, at } while a save waits for the internet to come back
    let saving = false;
    let savedAt = 0;

    const show = (text, tone = "bad") => {
        messageBox.classList.remove("text-[#1E7E3E]", "text-[#B92B2B]", "text-stone-600");
        messageBox.classList.add({ good: "text-[#1E7E3E]", bad: "text-[#B92B2B]", quiet: "text-stone-600" }[tone]);
        messageBox.textContent = text;
    };

    // Puts newer saved data under what the person is typing
    function put(next) {
        data = next;
        groups.filter((group) => !edited.has(group)).forEach((group) => fill(data, group));
        afterChange(data, edited);
    }

    function showNewer(next) {
        put(next);
        const who = next.history?.[0]?.by || "Someone else";
        const time = latest(next.history?.[0]?.at, next.detailsAt);
        const now = `${who} saved this${time ? ` ${ago(time)}` : ""}: ${describe(next)}.`;
        show(edited.size ? `Not saved. ${now} What you typed is still here. Save again to replace theirs.` : `${now} It is shown here now.`);
    }

    function fail(error, wasEdited, isRetry) {
        wasEdited.forEach((group) => edited.add(group));
        if (error.status === 401) {
            show("Not saved. Press Save to try again.");
            onSignedOut();
        } else if (error.status === 409 && error.current) {
            showNewer(error.current);
        } else if (error.status === 0 && !isRetry) {
            // Something typed while this was saving means the person has moved on from that edit
            const changedSince = messageBox.dataset.typed === "true";
            if (!changedSince) pending = { edited: wasEdited, at: Date.now() };
            show(changedSince ? "Not saved. Press Save to try again." : OFFLINE_TEXT);
        } else {
            show(error.status === 0 ? "Not saved. Press Save to try again." : `Not saved. ${error.message}`);
        }
    }

    async function save(isRetry = false) {
        if (saving) return;
        const edit = read();
        if (!edit) return;
        const hadFocus = document.activeElement === button;
        const wasEdited = pending ? pending.edited : edited;
        pending = null;
        edited = new Set();
        saving = true;
        button.disabled = true;
        messageBox.dataset.typed = "false";
        show("Saving...", "quiet");
        try {
            const saved = await send(edit, version(data));
            savedAt = Date.now();
            put(saved);
            show("Saved", "good");
            if (form.isConnected) onSaved();
        } catch (error) {
            if (!(error instanceof api.ApiError)) throw error;
            fail(error, wasEdited, isRetry);
        } finally {
            saving = false;
            button.disabled = false;
            // A disabled button loses focus. Give it back, unless the person has moved on.
            if (hadFocus && document.activeElement === document.body) button.focus();
        }
    }

    form.addEventListener("input", (e) => {
        edited.add(groupOf(e.target.name));
        messageBox.dataset.typed = "true";
        if (pending) {
            pending.edited.forEach((group) => edited.add(group));
            pending = null;
            show("Not saved yet. Press Save when you are ready.");
        } else if (!saving) {
            show("");
        }
    });
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        save();
    });
    put(data);

    return {
        get data() { return data; },
        get edited() { return edited; },
        get unsaved() { return edited.size > 0 || pending !== null; },
        // Data read from the server again. readAt is when that read started, so an answer that was
        // overtaken by a save is ignored. isOwnChange means the new version came from this person.
        update(next, readAt, isOwnChange = false) {
            if (saving || savedAt >= readAt) return;
            const isNewer = version(next) !== version(data);
            if (pending && !isNewer) return;
            if (pending) {
                pending.edited.forEach((group) => edited.add(group));
                pending = null;
                show("Not saved yet. Press Save when you are ready.");
            }
            if (isNewer && edited.size && !isOwnChange) showNewer(next);
            else put(next);
        },
        // Time has passed: next is the same version with an old level removed
        age(next) {
            if (!saving && !pending) put(next);
        },
        retry() {
            if (!pending) return;
            if (Date.now() - pending.at < keepsUntil) return save(true);
            pending.edited.forEach((group) => edited.add(group));
            pending = null;
            show("Not saved. This is too old now. Count again, then press Save.");
        },
    };
}

/* ---------- Service row ---------- */

function createServiceRow(form, service, { facility, onSaved, onSignedOut }) {
    const { today, waiting, crowd, cutoff } = form.elements;
    const error = form.querySelector("[data-error]");
    let levelFromCount = false; // true while the level is the suggested one, not picked by hand
    let editor;

    function drawTimes(data) {
        form.querySelector("[data-updated]").textContent = updatedText(data);
        form.querySelector("[data-last]").textContent = lastLevelText(data);
    }

    function drawState() {
        const suggested = levelForCount(parseCount(waiting.value), service.ranges);
        form.querySelector("[data-suggested]").textContent = suggested === "Unknown" ? "" : `Suggested: ${suggested}`;
        // A row nobody confirmed yet stays open, because typing a count is one way to confirm it.
        // It locks once a person picks "Not confirmed" or "Not available today".
        const locked = today.value === "unavailable" || (today.value === "scheduled" && Boolean(editor?.edited.has("status")));
        waiting.disabled = locked;
        crowd.disabled = locked;
    }

    function showError(input, text) {
        [waiting, crowd, cutoff].forEach((field) => field.setAttribute("aria-invalid", String(field === input)));
        error.textContent = text;
        input?.focus();
    }

    function onTyping({ target }) {
        showError(null, "");
        if (target === today && today.value !== "confirmed") {
            waiting.value = "";
            crowd.value = "Unknown";
            levelFromCount = false;
        } else if (target === crowd) {
            levelFromCount = false;
            if (crowd.value === "Unknown") waiting.value = "";
            else today.value = "confirmed";
        } else if (target === waiting) {
            const count = parseCount(waiting.value);
            if (count !== null) {
                today.value = "confirmed";
                if (hasRanges(service.ranges)) {
                    crowd.value = levelForCount(count, service.ranges);
                    levelFromCount = true;
                }
            } else if (waiting.value.trim() === "" && levelFromCount) {
                // That level came from the number that was just removed
                crowd.value = "Unknown";
                levelFromCount = false;
            }
        }
        drawState();
    }

    function read() {
        const count = parseCount(waiting.value);
        const minutes = parseTime(cutoff.value);
        if (waiting.value.trim() !== "" && count === null) return showError(waiting, COUNT_ERROR);
        if (count !== null && crowd.value === "Unknown") return showError(crowd, "Choose a crowd level for this count.");
        if (cutoff.value.trim() !== "" && minutes === null) return showError(cutoff, CUTOFF_ERROR);
        showError(null, "");
        return { today: today.value, crowd: crowd.value, waiting: count, cutoff: minutes === null ? null : formatTime(minutes) };
    }

    function fill(data, group) {
        if (group === "cutoff") {
            cutoff.value = data.cutoff ?? "";
            return;
        }
        today.value = data.today;
        crowd.value = data.crowd;
        waiting.value = waitingText(data);
        levelFromCount = data.waiting !== null && data.crowd === levelForCount(data.waiting, service.ranges);
    }

    editor = createEditor({
        form, data: service, read, fill, onSaved, onSignedOut,
        version: (data) => data.version,
        groups: ["status", "cutoff"],
        groupOf: (name) => (name === "cutoff" ? "cutoff" : "status"),
        send: (edit, version) => api.saveService({ facility, service: service.service, version, ...edit }),
        describe: describeService,
        keepsUntil: LEVEL_EXPIRY,
        afterChange(data) {
            drawTimes(data);
            drawState();
        },
    });
    // Added after the editor's own listener, so "edited" is already up to date here
    form.addEventListener("input", onTyping);

    return {
        editor,
        refresh() {
            const { data } = editor;
            if (data.crowd !== "Unknown" && isOld(data.crowdAt)) {
                editor.age({ ...data, crowd: "Unknown", waiting: null, crowdAt: null, lastCrowd: data.crowd, lastCrowdAt: data.crowdAt });
            }
            drawTimes(editor.data);
        },
    };
}

/* ---------- Doctor and advisory ---------- */

function createDetailsForm(form, desk, { facility, onSaved, onSignedOut }) {
    const { doctorIn, note } = form.elements;
    const isDoctorIn = () => (doctorIn.value === "" ? null : doctorIn.value === "yes");
    const pick = ({ doctorIn, note, detailsAt, detailsVersion, sample }) => ({ doctorIn, note, detailsAt, detailsVersion, sample });

    function drawFields() {
        form.querySelector("[data-doctor-unset]").hidden = isDoctorIn() !== null;
        form.querySelector("[data-note-count]").textContent = `${note.value.length} of ${NOTE_MAX} characters`;
    }
    function drawTimes({ detailsAt, sample }) {
        form.querySelector("[data-updated]").textContent = sample ? "Sample data" : detailsAt ? `Updated ${ago(detailsAt)}` : "Not updated yet";
    }

    const editor = createEditor({
        form, data: pick(desk), onSaved, onSignedOut,
        version: (data) => data.detailsVersion,
        groups: ["doctorIn", "note"],
        groupOf: (name) => name,
        read: () => ({ doctorIn: isDoctorIn(), note: note.value.trim() }),
        send: (edit, version) => api.saveDetails({ facility, version, ...edit }),
        describe: describeDetails,
        fill(data, group) {
            if (group === "note") note.value = data.note ?? "";
            else form.querySelectorAll("[name=doctorIn]").forEach((radio) => (radio.checked = data.doctorIn === (radio.value === "yes")));
        },
        afterChange(data) {
            drawFields();
            drawTimes(data);
        },
    });
    form.addEventListener("input", drawFields);
    return { editor, update: (desk, ...rest) => editor.update(pick(desk), ...rest), refresh: () => drawTimes(editor.data) };
}

/* ---------- Dialogs ---------- */

function createDialog() {
    const dialog = document.createElement("dialog");
    dialog.setAttribute("aria-labelledby", "staff-dialog-title");
    dialog.className = "w-[calc(100%-2rem)] max-w-md max-h-[90vh] overflow-y-auto rounded-xl border border-stoneborder bg-surface text-ink p-5 sm:p-6 backdrop:bg-ink/60";
    document.body.append(dialog);
    dialog.addEventListener("click", (e) => {
        if (e.target.closest("[data-cancel]")) dialog.close();
    });
    const title = (text) => `<h2 id="staff-dialog-title" class="font-serif text-xl font-bold text-ink">${escapeHtml(text)}</h2>`;

    // Resolves to true only when the main button is pressed. Escape counts as no.
    function confirm(heading, text, button) {
        dialog.innerHTML = `
            <form method="dialog" class="space-y-4">
                ${title(heading)}
                <p class="text-sm text-stone-700 break-words">${escapeHtml(text)}</p>
                <div class="flex flex-wrap justify-end gap-2">
                    <button type="button" data-cancel autofocus class="${PLAIN_BUTTON}">Cancel</button>
                    <button value="yes" class="${MAIN_BUTTON}">${escapeHtml(button)}</button>
                </div>
            </form>`;
        dialog.returnValue = "";
        dialog.showModal();
        return new Promise((resolve) => dialog.addEventListener("close", () => resolve(dialog.returnValue === "yes"), { once: true }));
    }

    // submit({ current, next }) resolves to an error text, or "" when it worked
    function askPassword(email, submit) {
        const field = (name, label, autocomplete) => `
            <div>
                <label for="password-${name}" class="${LABEL_CLASS}">${label}</label>
                <input id="password-${name}" name="${name}" type="password" autocomplete="${autocomplete}" maxlength="128" aria-describedby="password-error" class="${FIELD_CLASS}" />
            </div>`;
        dialog.innerHTML = `
            <form novalidate class="space-y-4">
                ${title("Change password")}
                <input type="text" name="username" autocomplete="username" value="${escapeHtml(email)}" hidden />
                ${field("current", "Current password", "current-password")}
                ${field("next", `New password, at least ${MIN_PASSWORD} characters`, "new-password")}
                ${field("again", "New password again", "new-password")}
                <p id="password-error" data-error role="alert" class="${ERROR_CLASS}"></p>
                <div class="flex flex-wrap justify-end gap-2">
                    <button type="button" data-cancel class="${PLAIN_BUTTON}">Cancel</button>
                    <button type="submit" class="${MAIN_BUTTON}">Change password</button>
                </div>
            </form>`;
        const form = dialog.querySelector("form");
        const { current, next, again } = form.elements;
        const button = form.querySelector("[type=submit]");
        const showError = (input, text) => {
            [current, next, again].forEach((f) => f.setAttribute("aria-invalid", String(f === input)));
            form.querySelector("[data-error]").textContent = text;
            input?.focus();
        };
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            if (button.disabled) return;
            if (!current.value) return showError(current, "Type your current password.");
            if (next.value.length < MIN_PASSWORD) return showError(next, `The new password needs at least ${MIN_PASSWORD} characters.`);
            if (next.value !== again.value) return showError(again, "The two new passwords are not the same.");
            showError(null, "");
            button.disabled = true;
            const problem = await submit({ current: current.value, next: next.value });
            button.disabled = false;
            if (problem) showError(current, problem);
        });
        dialog.showModal();
    }

    return { confirm, askPassword, close: () => dialog.close() };
}

/* ---------- The desk ---------- */

export function createStaffDesk(container, { facilities, onStatusChanged }) {
    const nameOf = (id) => facilities.find((f) => f.id === id)?.name ?? id;
    container.innerHTML = `<div data-signin hidden></div><div data-problem hidden></div><div data-desk hidden class="space-y-6"></div>`;
    const signInBox = container.querySelector("[data-signin]");
    const problemBox = container.querySelector("[data-problem]");
    const deskBox = container.querySelector("[data-desk]");
    const dialog = createDialog();
    const handoff = createShiftHandoff(document.getElementById("shift-handoff"), {
        onSignedOut: () => showSignIn(SESSION_ENDED),
        onReview(service, desk, readAt) {
            applyDesk(desk, readAt);
            deskBox.querySelector(`form[data-service="${CSS.escape(service)}"] [name=today]`)?.focus();
        },
    });

    let hasPicker = false; // the beta's hospital picker
    let user = null; // stays set while an ended session waits at sign-in, so typed text can come back
    let facility = null;
    let rows = [];
    let details = null;
    let deskDay = "";
    let visit = 0; // goes up on every sign-in, sign-out and facility change, so late answers are ignored

    const dayNow = () => new Date().toDateString();
    const editors = () => (details ? [details.editor, ...rows.map((row) => row.editor)] : []);
    const hasUnsaved = () => editors().some((editor) => editor.unsaved);

    function showOnly(box) {
        [signInBox, problemBox, deskBox].forEach((b) => (b.hidden = b !== box));
    }

    function showPicker(reason = "") {
        visit++;
        dialog.close();
        handoff.close();
        signInBox.innerHTML = pickerHtml(facilities);
        signInBox.querySelector("[data-reason]").textContent = reason;
        showOnly(signInBox);
        if (reason) signInBox.querySelector("[data-title]").focus();
    }

    async function pickFacility(button) {
        const buttons = signInBox.querySelectorAll("button");
        const thisVisit = visit;
        buttons.forEach((b) => (b.disabled = true));
        try {
            const signedIn = await api.openDesk();
            if (thisVisit !== visit) return;
            await enter(signedIn, button.dataset.pick);
            if (signInBox.hidden) signInBox.innerHTML = "";
            deskBox.querySelector("[data-title]")?.focus();
        } catch (error) {
            if (!(error instanceof api.ApiError)) throw error;
            signInBox.querySelector("[data-reason]").textContent = error.message;
        } finally {
            buttons.forEach((b) => (b.disabled = false));
        }
    }

    signInBox.addEventListener("click", (e) => {
        const button = e.target.closest("button");
        if (button?.matches("[data-pick]")) pickFacility(button);
        else if (button?.matches("[data-use-account]")) {
            forgetDesk();
            signInBox.innerHTML = "";
            showForm();
            signInBox.querySelector("[name=email]").focus();
        }
    });

    function showSignIn(reason = "") {
        if (hasPicker && (!user || user.shared)) showPicker(reason);
        else showForm(reason);
    }

    function showForm(reason = "") {
        visit++;
        dialog.close();
        handoff.close();
        if (signInBox.hidden || !signInBox.firstElementChild) {
            signInBox.innerHTML = signInHtml();
            signInBox.querySelector("form").addEventListener("submit", submitSignIn);
            if (reason && user) signInBox.querySelector("[name=email]").value = user.email;
        }
        showOnly(signInBox);
        if (!reason) return;
        signInBox.querySelector("[data-reason]").textContent = reason;
        if (!container.contains(document.activeElement) && document.activeElement !== document.body) return;
        signInBox.querySelector(user ? "[name=password]" : "[name=email]").focus();
    }

    function forgetDesk() {
        user = null;
        facility = null;
        rows = [];
        details = null;
        deskBox.innerHTML = "";
    }

    function showProblem(text, again) {
        problemBox.innerHTML = `
            <div class="${PANEL_CLASS} max-w-md mx-auto space-y-4">
                <p role="alert" class="text-base font-semibold text-ink">${escapeHtml(text)}</p>
                <button type="button" class="${MAIN_BUTTON}">Try again</button>
            </div>`;
        problemBox.querySelector("button").addEventListener("click", again);
        showOnly(problemBox);
    }

    async function submitSignIn(e) {
        e.preventDefault();
        const form = e.target;
        const { email, password } = form.elements;
        const button = form.querySelector("button");
        const showError = (input, text) => {
            [email, password].forEach((f) => f.setAttribute("aria-invalid", String(f === input)));
            form.querySelector("[data-error]").textContent = text;
            input?.focus();
        };
        if (button.disabled) return;
        if (!email.value.trim()) return showError(email, "Type your email.");
        if (!password.value) return showError(password, "Type your password.");
        showError(null, "");
        button.disabled = true;
        button.textContent = "Signing in...";
        try {
            const signedIn = await api.signIn(email.value.trim(), password.value);
            password.value = "";
            await enter(signedIn);
            if (signInBox.hidden) signInBox.innerHTML = "";
            deskBox.querySelector("[data-title]")?.focus();
        } catch (error) {
            if (!(error instanceof api.ApiError)) throw error;
            showError(password, error.status === 401 ? "Wrong email or password. Try again." : error.message);
            password.select();
        } finally {
            button.disabled = false;
            button.textContent = "Sign in";
        }
    }

    // Shows the desk for a person the server says is signed in. picked: the facility chosen in the picker.
    async function enter(signedIn, picked = null) {
        const roleAt = (person, id) => person?.facilities.find((f) => f.facility === id)?.role;
        const sameDesk = user?.id === signedIn.id && details && (!picked || picked === facility) && roleAt(signedIn, facility) && roleAt(signedIn, facility) === roleAt(user, facility);
        if (!sameDesk) forgetDesk();
        user = signedIn;
        visit++;
        if (sameDesk) {
            showOnly(deskBox);
            return reload();
        }
        if (!user.facilities.length) return showNoFacility();
        return openFacility(picked ?? user.facilities[0].facility);
    }

    function showNoFacility() {
        showProblem("Your account is not linked to a facility. Ask your facility manager.", signOut);
        problemBox.querySelector("button").textContent = "Sign out";
    }

    async function openFacility(id) {
        const thisVisit = ++visit;
        facility = id;
        let desk;
        try {
            desk = await api.getDesk(id);
        } catch (error) {
            if (thisVisit !== visit) return;
            if (error.status === 401) return showSignIn(SESSION_ENDED);
            rows = [];
            details = null;
            return showProblem(error.message, () => openFacility(id));
        }
        if (thisVisit !== visit) return;
        drawDesk(desk);
        showOnly(deskBox);
    }

    function drawDesk(desk) {
        const isManager = user.facilities.some((f) => f.facility === facility && f.role === "manager");
        deskDay = dayNow();
        deskBox.innerHTML = `
            ${headerHtml(user, facility, nameOf)}
            <p data-sample hidden class="rounded-lg bg-oro-light p-3 text-sm font-semibold text-ink">Sample data. Saving replaces it with yours.</p>
            ${startHtml()}
            ${detailsHtml()}
            ${guideHtml(desk.services)}
            <section class="${PANEL_CLASS}">
                <h2 class="font-serif font-bold text-lg text-ink">Services today</h2>
                <p class="text-sm text-stone-600">Each Save button saves only its own service. Patients see it right away. They never see the number of people waiting.</p>
                <div class="divide-y divide-stoneborder/70">${desk.services.map(serviceRowHtml).join("")}</div>
            </section>
            ${isManager ? `<section data-accounts class="${PANEL_CLASS} space-y-3"></section>` : ""}`;

        const shared = { facility, onSaved: afterSave, onSignedOut: () => showSignIn(SESSION_ENDED) };
        details = createDetailsForm(deskBox.querySelector("[data-details]"), desk, shared);
        rows = desk.services.map((service) => createServiceRow(deskBox.querySelector(`form[data-service="${CSS.escape(service.service)}"]`), service, shared));
        if (isManager) {
            createStaffAccounts(deskBox.querySelector("[data-accounts]"), {
                facility, myId: user.id, confirm: dialog.confirm, onSignedOut: shared.onSignedOut,
            });
        }
        drawSummary();
    }

    // The parts that depend on every row together
    function drawSummary() {
        const count = rows.filter((row) => row.editor.data.today === "scheduled").length;
        deskBox.querySelector("[data-unconfirmed]").textContent = count === 0
            ? "No service is waiting to be confirmed."
            : `${count} ${count === 1 ? "service is" : "services are"} not confirmed yet.`;
        deskBox.querySelector("[data-confirm-all]").disabled = count === 0;
        deskBox.querySelector("[data-sample]").hidden = !editors().some((editor) => editor.data.sample);
    }

    function afterSave() {
        drawSummary();
        onStatusChanged();
    }

    function applyDesk(desk, readAt, isOwnChange = false) {
        details.update(desk, readAt, isOwnChange);
        rows.forEach(({ editor }) => {
            const next = desk.services.find((s) => s.service === editor.data.service);
            if (!next) return;
            // "Confirm all" only changes the today state. Anything else that changed came from another person.
            const { data } = editor;
            const onlyToday = next.cutoff === data.cutoff && next.crowd === data.crowd && next.waiting === data.waiting;
            editor.update(next, readAt, isOwnChange && onlyToday);
        });
        deskDay = dayNow();
        drawSummary();
    }

    // Reads the desk again without touching anything being typed. The old desk stays when this fails.
    async function reload() {
        const thisVisit = visit;
        const startedAt = Date.now();
        try {
            const desk = await api.getDesk(facility);
            if (thisVisit === visit) applyDesk(desk, startedAt);
        } catch (error) {
            if (thisVisit === visit && error.status === 401) showSignIn(SESSION_ENDED);
        }
    }

    async function confirmAll(button) {
        const thisVisit = visit;
        const message = deskBox.querySelector("[data-start-msg]");
        const show = (text, good) => {
            message.className = `empty:hidden text-sm font-semibold ${good ? "text-[#1E7E3E]" : "text-[#B92B2B]"}`;
            message.textContent = text;
        };
        button.disabled = true;
        show("", true);
        const startedAt = Date.now();
        try {
            const desk = await api.confirmAll(facility);
            if (thisVisit !== visit) return;
            applyDesk(desk, startedAt, true);
            show("Saved. Your services are confirmed for today.", true);
            onStatusChanged();
        } catch (error) {
            if (!(error instanceof api.ApiError)) throw error;
            if (thisVisit !== visit) return;
            button.disabled = false;
            if (error.status === 401) return showSignIn(SESSION_ENDED);
            show(`Not saved. ${error.message}`, false);
        }
        // The button was disabled, so it lost focus
        if (document.activeElement === document.body || document.activeElement === button) {
            (button.disabled ? deskBox.querySelector("[data-start-title]") : button).focus({ preventScroll: true });
        }
    }

    const agreeToLeave = (button) =>
        hasUnsaved() ? dialog.confirm("Leave without saving?", "You have changes that are not saved. They will be lost.", button) : true;

    async function signOut() {
        const { shared } = user;
        if (!(await agreeToLeave(shared ? "Choose another facility" : "Sign out"))) return;
        try {
            await api.signOut();
        } catch (error) {
            // Still signed in on the server, so do not pretend otherwise on a shared computer
            if (error.status !== 401) return showHeaderMessage(`You are still signed in. ${error.message}`);
        }
        forgetDesk();
        showSignIn(shared ? "" : "You are signed out.");
        if (shared) signInBox.querySelector("[data-title]")?.focus();
    }

    function showHeaderMessage(text) {
        const box = deskBox.querySelector("[data-header-msg]");
        if (box) box.textContent = text;
        else problemBox.querySelector("[role=alert]").textContent = text;
    }

    function changePassword() {
        showHeaderMessage("");
        dialog.askPassword(user.email, async (passwords) => {
            try {
                await api.changePassword(passwords.current, passwords.next);
            } catch (error) {
                if (error.status !== 401) return error.message;
                // A 401 here can mean a wrong current password or an ended session
                const stillIn = await api.getMe().catch(() => null);
                if (stillIn) return "The current password is not right.";
                showSignIn(SESSION_ENDED);
                return "";
            }
            dialog.close();
            showHeaderMessage("Password changed.");
            return "";
        });
    }

    async function changeFacility(select) {
        if (await agreeToLeave("Change facility")) {
            await openFacility(select.value);
            deskBox.querySelector("[data-facility]")?.focus();
        } else {
            select.value = facility;
        }
    }

    deskBox.addEventListener("click", (e) => {
        const button = e.target.closest("button");
        if (!button) return;
        if (button.matches("[data-signout]")) signOut();
        else if (button.matches("[data-password]")) changePassword();
        else if (button.matches("[data-handoff]")) handoff.open({ facility, name: nameOf(facility) });
        else if (button.matches("[data-confirm-all]")) confirmAll(button);
    });
    deskBox.addEventListener("change", (e) => {
        if (e.target.matches("[data-facility]")) changeFacility(e.target);
    });
    window.addEventListener("online", () => {
        if (!deskBox.hidden) editors().forEach((editor) => editor.retry());
    });

    async function open() {
        const thisVisit = visit;
        let me;
        try {
            const session = await api.getSession();
            me = session.user;
            hasPicker = Boolean(session.openDesk);
        } catch (error) {
            // With a desk or sign-in already showing, that is more useful than an error page
            if (thisVisit === visit && deskBox.hidden && signInBox.hidden) showProblem(error.message, open);
            return;
        }
        if (thisVisit !== visit) return;
        // After a reload, ask again which facility instead of guessing
        if (me?.shared && !details) return showSignIn();
        if (me) return enter(me);
        if (signInBox.hidden) showSignIn(deskBox.hidden ? "" : SESSION_ENDED);
    }

    return {
        open,
        refresh() {
            handoff.refresh();
            if (!details || deskBox.hidden) return;
            details.refresh();
            rows.forEach((row) => row.refresh());
            // A desk left open overnight must not keep showing yesterday's "Confirmed"
            if (deskDay !== dayNow()) reload();
        },
    };
}
