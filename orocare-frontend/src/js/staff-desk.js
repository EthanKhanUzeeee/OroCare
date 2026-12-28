// The Staff Desk: sign-in, today's services, the doctor and advisory form, staff accounts and the shift handoff.
// Everything is saved on the server. Saving, minute refreshes and reloads change single fields only,
// so nothing being typed in another row is ever lost.
import { formatTime, parseTime } from "./cutoff.js";
import { CROWD_LEVELS, LEVEL_CHECK, LEVEL_EXPIRY, levelForCount, parseCount } from "./crowd-level.js";
import { escapeHtml } from "./escape-html.js";
import { serviceLabel } from "./patientView.js";
import { createTabs, ICONS, initials, panelHtml, tabBarHtml } from "./desk-tabs.js";
import { createSelectMenu } from "./select-menu.js";
import { serviceArt } from "./service-art.js";
import { createShiftHandoff } from "./shift-handoff.js";
import { createStaffAccounts } from "./staff-accounts.js";
import * as api from "./staff-api.js";
import { timeAgo } from "./time-ago.js";

// "Available Today?" on each card. "Not confirmed" is also what shows until someone answers.
const TODAY_CHOICES = { confirmed: "Yes", unavailable: "No", scheduled: "Not confirmed" };
const TODAY_TEXT = { confirmed: "Confirmed", scheduled: "Not confirmed", unavailable: "Not available" };
const NOTE_MAX = 200;
const REASON_MAX = 120;
const DOCTOR_NOTE_MAX = 60;
const REASONS = ["Doctor is out", "No supplies", "Equipment problem", "Not scheduled today"]; // one tap instead of typing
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

// The server's day changes at midnight in the Philippines, 8 hours ahead of UTC, whatever this computer is set to
const manilaDay = (ms) => new Date(ms + 8 * 60 * 60000).toISOString().slice(0, 10);
const ago = (iso) => timeAgo(Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60000)), "en");
const isOld = (iso) => Boolean(iso) && Date.now() - Date.parse(iso) >= LEVEL_EXPIRY;
const isEarlierDay = (iso) => Boolean(iso) && manilaDay(Date.parse(iso)) !== manilaDay(Date.now());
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

// After 1 hour 30 minutes, and until the level expires. Sample levels were not counted by anyone, so they are not asked about.
function needsCheck({ sample, crowd, crowdAt }) {
    return !sample && crowd !== "Unknown" && Boolean(crowdAt) && Date.now() - Date.parse(crowdAt) >= LEVEL_CHECK && !isOld(crowdAt);
}

const hasRanges = (ranges) => Number.isInteger(ranges?.busyFrom) && Number.isInteger(ranges.veryBusyFrom);

function describeService(service) {
    const parts = [TODAY_TEXT[service.today] ?? service.today];
    if (service.today === "confirmed") parts.push(service.crowd === "Unknown" ? "level Unknown" : service.crowd);
    if (waitingText(service)) parts.push(`${service.waiting} waiting`);
    if (service.reason) parts.push(`reason "${service.reason}"`);
    parts.push(service.cutoff ? `cutoff ${service.cutoff}` : "no cutoff");
    return parts.join(", ");
}

const doctorText = (doctorIn) => (doctorIn === null || doctorIn === undefined ? "not set today" : doctorIn ? "Yes" : "No");
const isPresent = (state) => state === "in" || state === "break";
const doctorsText = (doctors) => (doctors.length ? ` (${doctors.filter((doctor) => isPresent(doctor.state)).length} of ${doctors.length} doctors)` : "");
const describeDetails = ({ doctorIn, note, doctors }) => `Doctor in today: ${doctorText(doctorIn)}${doctorsText(doctors)}, ${note ? `advisory "${note}"` : "no advisory"}`;

/* ---------- HTML ---------- */

// The page has no top bar here, so this is the way back
const LEAVE_BUTTON = `<button type="button" data-leave class="min-h-[44px] text-sm font-semibold text-pine underline underline-offset-4 rounded ${RING}">Go to the Patient Page</button>`;

const signInHtml = () => `
    <form novalidate class="${PANEL_CLASS} max-w-md mx-auto space-y-4">
        <p class="flex items-center gap-2 font-brand font-semibold text-xl text-pine"><img src="/images/logo-mark.svg" alt="" width="37" height="44" class="h-8 w-auto" />OroCare</p>
        <div class="space-y-1">
            <p class="text-xs uppercase tracking-[0.14em] text-pine font-semibold">Facility Staff Desk</p>
            <h1 class="font-serif font-bold text-2xl text-ink">Sign In</h1>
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
        <button type="submit" class="${MAIN_BUTTON} w-full">Sign In</button>
        <p class="text-sm text-stone-600">No account? Ask your facility manager for an account.</p>
    </form>
    <p class="mt-3 text-center">${LEAVE_BUTTON}</p>`;

// Beta only: the server offers this, and never does online
const pickerHtml = (facilities) => `
    <section class="${PANEL_CLASS} max-w-2xl mx-auto space-y-4">
        <div class="space-y-1">
            <p class="text-xs uppercase tracking-[0.14em] text-pine font-semibold">Facility Staff Desk</p>
            <h1 data-title tabindex="-1" class="font-serif font-bold text-2xl text-ink focus:outline-none">Choose Your Facility</h1>
            <p class="text-sm text-stone-600">No password needed. This is only for the beta on this computer.</p>
        </div>
        <p data-reason role="alert" class="empty:hidden rounded-lg bg-oro-light p-3 text-sm font-semibold text-ink"></p>
        <ul class="grid gap-2 sm:grid-cols-2">
            ${facilities.map(({ id, name }) => `<li><button type="button" data-pick="${escapeHtml(id)}" class="${PLAIN_BUTTON} w-full h-full text-left">${escapeHtml(name)}</button></li>`).join("")}
        </ul>
        <button type="button" data-use-account class="min-h-[44px] text-sm font-semibold text-pine underline rounded ${RING}">Sign in with an account instead</button>
    </section>`;

const cardTitle = (icon, title, attributes = "") =>
    `<div class="flex items-center gap-3"><span class="desk-icon">${ICONS[icon]}</span><h2 ${attributes} class="font-serif font-bold text-lg sm:text-xl leading-tight text-ink focus:outline-none">${title}</h2></div>`;

const sampleHtml = (key, text) => `<p data-sample="${key}" hidden class="rounded-xl bg-oro-light px-4 py-3 text-sm font-semibold text-ink">${text}</p>`;

/* The Doctors tab */

const switchHtml = (name, choices) => `
    <span class="desk-switch" style="--choices: ${choices.length}">${choices.map(([value, label]) => `
        <label><input type="radio" name="${name}" value="${value}" class="sr-only" /><span>${label}</span></label>`).join("")}
    </span>`;

const DOCTOR_CHOICES = [["in", "In"], ["break", "On a Break"], ["out", "Out"]];
const NOTE_STARTS = ["Available until", "Back at", "Available from"]; // staff only add the time

// The note field stays closed until someone opens it, so a long list of doctors is still easy to scan.
// A closed field with a note shows it as one short line, because patients still see it.
function doctorHtml(doctor) {
    const id = escapeHtml(doctor.id);
    const name = escapeHtml(doctor.name);
    return `
        <li data-doctor="${id}" class="space-y-2.5 py-3.5">
            <div class="flex items-center gap-3">
                <span aria-hidden="true" class="desk-avatar">${escapeHtml(initials(doctor.name))}</span>
                <span class="min-w-0 mr-auto leading-tight"><span class="block font-semibold text-ink">${name}</span><span class="text-sm text-stone-600">${escapeHtml(doctor.specialty)}</span></span>
                <button type="button" data-toggle-note aria-expanded="false" aria-controls="docnote-box-${id}" class="desk-add-note"><span data-label>Add Note</span><span class="sr-only"> for ${name}</span></button>
            </div>
            <div role="radiogroup" aria-label="${name}">${switchHtml(`doctor-${id}`, DOCTOR_CHOICES)}</div>
            <p data-note-line hidden class="desk-note-line"></p>
            <div data-doctor-note id="docnote-box-${id}" hidden>
                <label for="docnote-${id}" class="sr-only">Note for ${name}, shown to patients</label>
                <input id="docnote-${id}" name="docnote-${id}" type="text" maxlength="${DOCTOR_NOTE_MAX}" autocomplete="off" placeholder="Like: Available until 3:00 PM" class="desk-field" />
                <div data-note-starts><div class="mt-2 flex flex-wrap gap-2">${NOTE_STARTS.map((text) => `<button type="button" data-note-start class="desk-chip">${text}</button>`).join("")}</div></div>
            </div>
        </li>`;
}

function doctorCards(doctors) {
    const services = [...new Set(doctors.map((doctor) => doctor.service))];
    return services.map((service) => `
        <section data-service="${escapeHtml(service)}" data-doctors-of="${escapeHtml(service)}" class="desk-card">
            <div class="flex items-center gap-3">
                <span class="desk-art">${serviceArt(service)}</span>
                <div class="min-w-0">
                    <h3 class="text-base sm:text-lg font-semibold leading-tight text-ink">${escapeHtml(serviceLabel(service, "en"))}</h3>
                    <p data-doctor-count="${escapeHtml(service)}" class="mt-0.5 text-sm text-stone-600"></p>
                </div>
            </div>
            <ul class="mt-3 divide-y divide-stoneborder/60 border-t border-stoneborder/60">${doctors.filter((doctor) => doctor.service === service).map(doctorHtml).join("")}</ul>
        </section>`).join("");
}

const detailsHtml = ({ doctors }) => `
    <form data-details novalidate class="space-y-5">
        <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
            <div class="mr-auto">
                <h2 class="font-serif font-bold text-xl text-ink">Doctor and Advisory</h2>
                <p data-doctor-summary role="status" class="mt-1 text-sm text-stone-600"></p>
            </div>
            ${doctors.length ? `<button type="button" data-all-in class="${PLAIN_BUTTON} !rounded-xl">Mark Everyone In</button>` : ""}
        </div>
        ${doctors.length ? `<div class="grid gap-3 lg:grid-cols-2">${doctorCards(doctors)}</div>` : `
        <section class="desk-card flex flex-wrap items-center gap-3">
            <h3 class="mr-auto text-base font-semibold text-ink">Doctor In Today</h3>
            <span role="radiogroup" aria-label="Doctor in today">${switchHtml("doctorIn", [["in", "Yes"], ["out", "No"]])}</span>
        </section>`}
        <section class="desk-card space-y-3" style="--tint: #EAE6FA; --on-tint: #5A4392">
            ${cardTitle("note", `<label for="desk-note">Desk Advisory</label>`)}
            <textarea id="desk-note" name="note" rows="2" maxlength="${NOTE_MAX}" autocomplete="off" aria-describedby="desk-note-count desk-note-old" placeholder="A short message for patients, like: Bring your referral slip." class="desk-field desk-note"></textarea>
            <p id="desk-note-count" data-note-count class="text-sm text-stone-600"></p>
            <p id="desk-note-old" data-note-old role="status" class="empty:hidden text-sm font-semibold text-[#A36210]"></p>
        </section>
        <div class="desk-savebar is-center">
            <div class="text-sm">
                <p data-updated class="text-stone-600"></p>
                <p data-save-msg role="status" class="empty:hidden font-semibold break-words"></p>
            </div>
            <button type="submit" class="save-button">Save<span class="sr-only"> doctors and advisory</span></button>
        </div>
    </form>`;

/* The Account tab */

function accountHtml(user, facilityId, nameOf, isManager) {
    const tile = (attribute, icon, title, text, [tint, onTint]) => `
        <button type="button" ${attribute} class="desk-tile" style="--tint: ${tint}; --on-tint: ${onTint}">
            <span class="desk-icon">${ICONS[icon]}</span>
            <span class="min-w-0 flex-1"><span class="desk-tile-title">${title}</span><span class="block text-sm leading-snug text-stone-600">${text}</span></span>
            <span class="desk-tile-next">${ICONS.next}</span>
        </button>`;
    const picker = user.facilities.length > 1 ? `
        <div data-menu class="relative w-full">
            <label id="label-desk-facility" class="desk-label">Facility</label>
            <select id="desk-facility" data-facility>
                ${user.facilities.map(({ facility }) => `<option value="${escapeHtml(facility)}" ${facility === facilityId ? "selected" : ""}>${escapeHtml(nameOf(facility))}</option>`).join("")}
            </select>
        </div>` : "";
    return `
        <section class="desk-card desk-profile">
            <span aria-hidden="true" class="desk-avatar desk-avatar-big">${escapeHtml(initials(user.name))}</span>
            <div class="min-w-0 flex-1">
                <h2 class="font-serif text-xl font-bold leading-tight text-ink break-words">${escapeHtml(user.name)}</h2>
                <p class="mt-0.5 text-sm text-stone-600 break-all">${escapeHtml(user.email)}</p>
                <p class="mt-2"><span class="desk-pill">${isManager ? "Facility Manager" : "Staff"}</span></p>
            </div>
            ${picker}
        </section>
        <p data-header-msg role="status" class="empty:hidden rounded-xl bg-pine-light px-4 py-3 text-sm font-semibold text-ink"></p>
        <div class="grid gap-3 sm:grid-cols-2">
            ${tile("data-handoff", "handoff", "Shift Handoff", "See what the next clerk should check first.", ["#E1EEFB", "#1F5488"])}
            ${user.shared ? "" : tile("data-password", "key", "Change Password", "Use at least 12 characters.", ["#EAE6FA", "#5A4392"])}
            ${tile("data-leave", "page", "Patient Page", "See what patients see. You stay signed in.", ["#DCF4EA", "#0E5A47"])}
            ${tile("data-signout", "signout", user.shared ? "Choose Another Facility" : "Sign Out", user.shared ? "Go back to the list of facilities." : "Do this when you leave a shared computer.", ["#FCE9E6", "#B3261E"])}
        </div>
        ${isManager ? `<section data-accounts class="desk-card space-y-3" style="--tint: #DDF1F6; --on-tint: #1B6379"></section>` : ""}`;
}

function rangeCells({ busyFrom, veryBusyFrom }) {
    const span = (from, to) => (to < from ? "None" : from === to ? String(from) : `${from} to ${to}`);
    return [span(0, busyFrom - 1), span(busyFrom, veryBusyFrom - 1), `${veryBusyFrom} or more`];
}

const GUIDE = [
    "Count the people waiting for that service right now, not those already being seen.",
    "Count the waiting area, or take the numbers issued minus the number now serving.",
    "Priority lanes count too.",
    "If the count is on the edge, choose the higher level.",
    "If you are not sure, choose Unknown.",
    "A level expires after 2 hours. Then patients see that the line is unknown.",
];

function guideHtml(services) {
    const levels = ["Not Busy", "Busy", "Very Busy"];
    const rows = services.filter((s) => hasRanges(s.ranges)).map((s) => `
        <tr>
            <th scope="row"><span data-service="${escapeHtml(s.service)}" class="flex items-center gap-2.5"><span class="desk-art desk-art-small max-sm:hidden">${serviceArt(s.service)}</span>${escapeHtml(serviceLabel(s.service, "en"))}</span></th>
            ${rangeCells(s.ranges).map((cell, i) => `<td data-value="${levels[i]}"><span>${cell}</span></td>`).join("")}
        </tr>`).join("");
    return `
        <details class="desk-card desk-guide" style="--tint: #EAE6FA; --on-tint: #5A4392">
            <summary class="${RING}">${cardTitle("level", "How to Choose a Level")}<span class="desk-guide-arrow">${ICONS.next}</span></summary>
            <div class="mt-5 space-y-6">
                <ul class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                    ${GUIDE.map((text) => `<li class="flex gap-2.5 text-[15px] leading-snug text-stone-700"><span class="desk-tick">${ICONS.check}</span>${text}</li>`).join("")}
                </ul>
                <table class="level-table">
                    <caption>People Waiting for Each Level</caption>
                    <thead><tr><th scope="col">Service</th>${levels.map((level) => `<th scope="col" data-value="${level}"><span><i class="menu-dot"></i>${level}</span></th>`).join("")}</tr></thead>
                    <tbody>${rows}</tbody>
                </table>
                <p class="text-sm text-stone-600">These are starting values set by the OroCare team. The facility has not confirmed them yet.</p>
            </div>
        </details>`;
}

function serviceRowHtml(service) {
    const key = escapeHtml(service.service);
    const name = escapeHtml(serviceLabel(service.service, "en"));
    const hidden = `<span class="sr-only">, ${name}</span>`;
    const option = ([value, label]) => `<option value="${value}">${label}</option>`;
    return `
        <form data-service="${key}" novalidate class="desk-card">
            <div class="flex items-center gap-3">
                <span class="desk-art">${serviceArt(service.service)}</span>
                <div class="min-w-0 mr-auto">
                    <h3 class="text-base sm:text-lg font-semibold leading-tight text-ink">${name}</h3>
                    <p data-updated class="mt-0.5 text-sm text-stone-600"></p>
                </div>
                <button type="submit" class="save-button">Save<span class="sr-only"> ${name}</span></button>
            </div>
            <div class="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-3">
                <div data-menu class="relative min-w-0">
                    <label id="label-today-${key}" class="desk-label">Available Today?${hidden}</label>
                    <select id="today-${key}" name="today">${Object.entries(TODAY_CHOICES).map(option).join("")}</select>
                </div>
                <div class="min-w-0">
                    <label for="waiting-${key}" class="desk-label">People Waiting${hidden}</label>
                    <input id="waiting-${key}" name="waiting" type="text" inputmode="numeric" maxlength="3" autocomplete="off" aria-describedby="suggested-${key} error-${key}" class="desk-field" />
                </div>
                <div data-menu class="relative min-w-0">
                    <label id="label-crowd-${key}" class="desk-label">Crowd Level${hidden}</label>
                    <select id="crowd-${key}" name="crowd">${CROWD_LEVELS.map((level) => option([level, level])).join("")}</select>
                    <p id="suggested-${key}" data-suggested role="status" class="desk-suggested"></p>
                </div>
                <div class="min-w-0">
                    <label for="cutoff-${key}" class="desk-label">Cutoff${hidden}</label>
                    <input id="cutoff-${key}" name="cutoff" type="text" maxlength="12" autocomplete="off" aria-describedby="error-${key}" class="desk-field" />
                </div>
            </div>
            <div data-reason-box hidden>
                <div class="desk-reason">
                    <label for="reason-${key}" class="desk-label">Reason, Shown to Patients${hidden}</label>
                    <input id="reason-${key}" name="reason" type="text" maxlength="${REASON_MAX}" autocomplete="off" placeholder="Why is it not available today?" class="desk-field" />
                    <div class="mt-2.5 flex flex-wrap gap-2">${REASONS.map((text) => `<button type="button" data-reason-pick class="desk-chip">${text}</button>`).join("")}</div>
                </div>
            </div>
            <div class="mt-1 space-y-2 text-sm text-stone-600">
                <div data-check hidden>
                    <div class="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-oro-light px-3 py-2">
                        <p data-check-text role="status" class="font-semibold text-ink"></p>
                        <button type="button" data-keep class="${PLAIN_BUTTON} disabled:opacity-60">Still the same${hidden}</button>
                    </div>
                </div>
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
function createEditor({ form, data, version, groups, groupOf, read, send, fill, describe, afterChange, onSaved, onSignedOut, onMark, keepsUntil = Infinity }) {
    const button = form.querySelector("button[type=submit]");
    const messageBox = form.querySelector("[data-save-msg]");
    let edited = new Set(); // groups the person changed since the last save
    let pending = null; // { edited, at } while a save waits for the internet to come back
    let saving = false;
    let savedAt = 0;

    // The Save button is quiet until there is something to save
    const markUnsaved = () => {
        form.toggleAttribute("data-unsaved", edited.size > 0 || pending !== null);
        onMark();
    };

    const show = (text, tone = "bad") => {
        markUnsaved();
        messageBox.classList.remove("text-[#1E7E3E]", "text-[#B92B2B]", "text-stone-600");
        messageBox.classList.add({ good: "text-[#1E7E3E]", bad: "text-[#B92B2B]", quiet: "text-stone-600" }[tone]);
        messageBox.textContent = text;
    };

    // Puts newer saved data under what the person is typing
    function put(next) {
        data = next;
        groups.filter((group) => !edited.has(group)).forEach((group) => fill(data, group));
        afterChange(data, edited);
        markUnsaved();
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

    // Saves the last saved values again with a fresh time. Anything typed in the form stays there, still not saved.
    async function keep(edit) {
        if (saving || pending) return;
        saving = true;
        button.disabled = true;
        show("Saving...", "quiet");
        try {
            const saved = await send(edit, version(data));
            savedAt = Date.now();
            put(saved);
            show(edited.size ? "Level saved. What you typed is not saved yet." : "Saved", edited.size ? "quiet" : "good");
            if (form.isConnected) onSaved();
        } catch (error) {
            if (!(error instanceof api.ApiError)) throw error;
            if (error.status === 401) {
                show("Not saved. Sign in, then try again.");
                onSignedOut();
            } else if (error.status === 409 && error.current) showNewer(error.current);
            else show(`Not saved. ${error.message}`);
        } finally {
            saving = false;
            button.disabled = false;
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
        markUnsaved();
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
        // overtaken by a save is ignored.
        update(next, readAt) {
            if (saving || savedAt >= readAt) return;
            const isNewer = version(next) !== version(data);
            if (pending && !isNewer) return;
            if (pending) {
                pending.edited.forEach((group) => edited.add(group));
                pending = null;
                show("Not saved yet. Press Save when you are ready.");
            }
            if (isNewer && edited.size) return showNewer(next);
            put(next);
            if (isNewer) show(""); // "Saved" was about the older values
        },
        keep,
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

function createServiceRow(form, service, { facility, onSaved, onSignedOut, onMark }) {
    const { today, waiting, crowd, cutoff, reason } = form.elements;
    const reasonBox = form.querySelector("[data-reason-box]");
    const error = form.querySelector("[data-error]");
    const menus = [createSelectMenu(today), createSelectMenu(crowd)];
    let levelFromCount = false; // true while the level is the suggested one, not picked by hand
    let editor;

    function drawTimes(data) {
        form.querySelector("[data-updated]").textContent = updatedText(data);
        form.querySelector("[data-last]").textContent = lastLevelText(data);
        drawCheck(data);
    }

    // Asks if the level is still right. Not while the person is already choosing a new one.
    function drawCheck(data) {
        const asks = needsCheck(data) && !editor?.edited.has("status");
        const text = asks ? `This level is over 1 hour 30 minutes old. Is it still ${data.crowd}?` : "";
        const box = form.querySelector("[data-check-text]");
        if (box.textContent !== text) box.textContent = text;
        form.querySelector("[data-check]").hidden = !asks;
    }

    function drawState() {
        const suggested = levelForCount(parseCount(waiting.value), service.ranges);
        const box = form.querySelector("[data-suggested]");
        box.textContent = suggested === "Unknown" ? "" : `Suggested: ${suggested}`;
        box.dataset.value = suggested;
        // Only No locks the boxes. With "Not confirmed" they stay open, because typing a count changes the answer to Yes.
        const locked = today.value === "unavailable";
        waiting.disabled = locked;
        crowd.disabled = locked;
        reasonBox.hidden = !locked;
        form.querySelectorAll("[data-reason-pick]").forEach((chip) => chip.setAttribute("aria-pressed", String(chip.textContent === reason.value)));
        menus.forEach((menu) => menu.sync());
        if (editor) drawCheck(editor.data);
    }

    function showError(input, text) {
        [waiting, crowd, cutoff].forEach((field) => field.setAttribute("aria-invalid", String(field === input)));
        menus.forEach((menu) => menu.sync());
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
        return { today: today.value, reason: today.value === "unavailable" ? reason.value.trim() : "", crowd: crowd.value, waiting: count, cutoff: minutes === null ? null : formatTime(minutes) };
    }

    function fill(data, group) {
        if (group === "cutoff") {
            cutoff.value = data.cutoff ?? "";
            return;
        }
        today.value = data.today;
        crowd.value = data.crowd;
        waiting.value = waitingText(data);
        reason.value = data.reason ?? "";
        levelFromCount = data.waiting !== null && data.crowd === levelForCount(data.waiting, service.ranges);
    }

    editor = createEditor({
        form, data: service, read, fill, onSaved, onSignedOut, onMark,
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
    reasonBox.addEventListener("click", ({ target }) => {
        if (!target.matches("[data-reason-pick]")) return;
        reason.value = target.textContent;
        reason.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const keepButton = form.querySelector("[data-keep]");
    keepButton.addEventListener("click", async () => {
        const { today: state, crowd: level, waiting: count, cutoff: time } = editor.data;
        keepButton.disabled = true;
        await editor.keep({ today: state, crowd: level, waiting: count, cutoff: time });
        keepButton.disabled = false;
        // The button is gone after a save, so its focus moves to the row
        if (document.activeElement === document.body) (keepButton.closest("[hidden]") ? today : keepButton).focus({ preventScroll: true });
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

// Every doctor is one group, so two people can mark different doctors without losing anything.
// A facility with no doctors listed has one Yes or No instead.
function createDetailsForm(form, desk, { facility, onSaved, onSignedOut, onMark }) {
    const { note } = form.elements;
    const ids = desk.doctors.map(({ id }) => id);
    // "in", "break", "out" or null. doctorIn uses "in" for Yes and "out" for No.
    const picked = (name) => form.querySelector(`[name="${name}"]:checked`)?.value ?? null;
    const check = (name, value) => form.querySelectorAll(`[name="${name}"]`).forEach((radio) => (radio.checked = value === radio.value));
    const noteOf = (id) => form.elements[`docnote-${id}`];
    const opened = new Set(); // doctors whose note field is open
    const pick = ({ doctorIn, note, detailsAt, detailsVersion, doctors, sample }) => ({ doctorIn, note, detailsAt, detailsVersion, doctors, sample });
    let saved = desk;
    let off = new Set(); // services that are not available today. Their doctors are locked and do not count.

    // Patients see an advisory only on the day it was saved. Saving anything here would show an old one again.
    function drawNote() {
        const isBack = Boolean(saved.note) && note.value.trim() === saved.note && isEarlierDay(saved.detailsAt);
        const text = isBack ? "This advisory is from an earlier day, so patients do not see it now. Save shows it again. Clear it if it is no longer true." : "";
        const box = form.querySelector("[data-note-old]");
        if (box.textContent !== text) box.textContent = text;
        form.querySelector("[data-note-count]").textContent = `${note.value.length} of ${NOTE_MAX} characters`;
        // Grows with the text. Nothing can be measured while the tab is hidden, so this runs again when it opens.
        if (!note.offsetParent) return;
        note.style.height = "auto";
        note.style.height = `${note.scrollHeight + 3}px`; // 3 is its two borders
    }

    function drawDoctors() {
        const marks = ids.length ? ids.map((id) => picked(`doctor-${id}`)) : [picked("doctorIn")];
        const counted = marks.filter((_, i) => !off.has(desk.doctors[i]?.service));
        const anyIn = counted.some(isPresent) ? "Yes" : counted.every((mark) => mark === "out") ? "No" : "Not set";
        const summary = form.querySelector("[data-doctor-summary]");
        const text = ids.length ? "Patients see each doctor's name, status and note." : `Doctor in today: ${anyIn}.`;
        if (summary.textContent !== text) summary.textContent = text;
        form.querySelectorAll("[data-doctor-count]").forEach((box) => {
            if (off.has(box.dataset.doctorCount)) return (box.textContent = "Not available today");
            const own = desk.doctors.flatMap(({ service }, i) => (service === box.dataset.doctorCount ? [marks[i]] : []));
            const unset = own.filter((mark) => mark === null).length;
            const onBreak = own.filter((mark) => mark === "break").length;
            box.textContent = [`${own.filter(isPresent).length} of ${own.length} in today`, onBreak && `${onBreak} on a break`, unset && `${unset} not marked`].filter(Boolean).join(", ");
        });
        ids.forEach((id) => {
            const row = form.querySelector(`[data-doctor="${id}"]`);
            const isMarked = picked(`doctor-${id}`) !== null; // a note belongs to a status
            const isShown = isMarked && opened.has(id);
            const text = noteOf(id).value.trim();
            row.querySelector("[data-doctor-note]").hidden = !isShown;
            row.querySelector("[data-note-starts]").hidden = /\d/.test(noteOf(id).value); // the time is there, so the note is done
            const line = row.querySelector("[data-note-line]");
            line.hidden = !isMarked || isShown || !text;
            line.textContent = text;
            const toggle = row.querySelector("[data-toggle-note]");
            toggle.hidden = !isMarked;
            toggle.setAttribute("aria-expanded", String(isShown));
            toggle.querySelector("[data-label]").textContent = isShown ? "Hide Note" : text ? "Edit Note" : "Add Note";
        });
    }

    function drawTimes({ detailsAt, sample }) {
        form.querySelector("[data-updated]").textContent = sample ? "Sample data" : detailsAt ? `Updated ${ago(detailsAt)}` : "Not updated yet";
    }

    const editor = createEditor({
        form, data: pick(desk), onSaved, onSignedOut, onMark,
        version: (data) => data.detailsVersion,
        groups: ["doctorIn", "note", ...ids.map((id) => `doctor-${id}`)],
        groupOf: (name) => name.replace("docnote-", "doctor-"),
        read: () => ({
            doctorIn: ids.length ? null : { in: true, out: false }[picked("doctorIn")] ?? null,
            note: note.value.trim(),
            doctors: ids.map((id) => ({ id, state: picked(`doctor-${id}`), note: noteOf(id).value.trim() })),
        }),
        send: (edit, version) => api.saveDetails({ facility, version, ...edit }),
        describe: describeDetails,
        fill(data, group) {
            if (group === "note") note.value = data.note ?? "";
            else if (group === "doctorIn") check(group, { true: "in", false: "out" }[data.doctorIn] ?? null);
            else {
                const doctor = data.doctors.find(({ id }) => group === `doctor-${id}`);
                if (!doctor) return;
                check(group, doctor.state);
                noteOf(doctor.id).value = doctor.note;
            }
        },
        afterChange(data) {
            saved = data;
            drawNote();
            drawDoctors();
            drawTimes(data);
        },
    });
    form.addEventListener("input", ({ target }) => {
        // "Back at 1:00 PM" is over once the doctor is marked In
        if (target.type === "radio" && target.value === "in" && target.name.startsWith("doctor-")) {
            const field = noteOf(target.name.slice("doctor-".length));
            if (/^(back at|available from)\b/i.test(field.value.trim())) field.value = "";
        }
        drawNote();
        drawDoctors();
    });
    form.addEventListener("click", ({ target }) => {
        const button = target.closest("[data-toggle-note], [data-note-start]");
        if (!button) return;
        const { doctor: id } = button.closest("[data-doctor]").dataset;
        const field = noteOf(id);
        if (button.matches("[data-toggle-note]")) {
            const isOpening = !opened.delete(id);
            if (isOpening) opened.add(id);
            drawDoctors();
            if (!isOpening) return;
        } else {
            field.value = `${button.textContent} `;
            field.dispatchEvent(new Event("input", { bubbles: true }));
        }
        field.focus();
        field.setSelectionRange(field.value.length, field.value.length);
    });
    // The advisory is one paragraph: the server turns line breaks into spaces
    note.addEventListener("keydown", (e) => e.key === "Enter" && !e.isComposing && e.preventDefault());
    form.querySelector("[data-all-in]")?.addEventListener("click", () => {
        form.querySelectorAll(".desk-switch [value=in]:enabled").forEach((radio) => {
            if (radio.checked) return;
            radio.checked = true;
            radio.dispatchEvent(new Event("input", { bubbles: true }));
        });
    });
    return {
        editor,
        update: (desk, ...rest) => editor.update(pick(desk), ...rest),
        refresh: () => drawTimes(editor.data),
        shown: drawNote,
        // Grays out the doctors of services that staff marked as No. Their marks stay for when the service is back.
        setOff(services) {
            off = new Set(services);
            form.querySelectorAll("[data-doctors-of]").forEach((card) => {
                const isOff = off.has(card.dataset.doctorsOf);
                card.classList.toggle("is-off", isOff);
                card.querySelectorAll("input, button").forEach((control) => (control.disabled = isOff));
            });
            drawDoctors();
        },
    };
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
                ${title("Change Password")}
                <input type="text" name="username" autocomplete="username" value="${escapeHtml(email)}" hidden />
                ${field("current", "Current Password", "current-password")}
                ${field("next", `New Password, at Least ${MIN_PASSWORD} Characters`, "new-password")}
                ${field("again", "New Password Again", "new-password")}
                <p id="password-error" data-error role="alert" class="${ERROR_CLASS}"></p>
                <div class="flex flex-wrap justify-end gap-2">
                    <button type="button" data-cancel class="${PLAIN_BUTTON}">Cancel</button>
                    <button type="submit" class="${MAIN_BUTTON}">Change Password</button>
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

export function createStaffDesk(container, { facilities, onStatusChanged, onLeave }) {
    const nameOf = (id) => facilities.find((f) => f.id === id)?.name ?? id;
    container.innerHTML = `<div data-signin hidden></div><div data-problem hidden></div><div data-desk hidden class="space-y-6"></div><p data-loading role="status" class="text-center text-stone-600">Loading...</p>`;
    const signInBox = container.querySelector("[data-signin]");
    const problemBox = container.querySelector("[data-problem]");
    const deskBox = container.querySelector("[data-desk]");
    container.addEventListener("click", (e) => {
        if (e.target.closest("[data-leave]")) onLeave();
    });
    const dialog = createDialog();
    const handoff = createShiftHandoff(document.getElementById("shift-handoff"), {
        onSignedOut: () => showSignIn(SESSION_ENDED),
        onReview(service, desk, readAt) {
            applyDesk(desk, readAt);
            tabs.show("services");
            deskBox.querySelector(`form[data-service="${CSS.escape(service)}"] [name=today]`)?.focus();
        },
    });

    let hasPicker = false; // the beta's hospital picker
    let user = null; // stays set while an ended session waits at sign-in, so typed text can come back
    let facility = null;
    let rows = [];
    let details = null;
    let tabs = null;
    let facilityMenu = null; // only for someone who works at more than one facility
    let visit = 0; // goes up on every sign-in, sign-out and facility change, so late answers are ignored

    const editors = () => (details ? [details.editor, ...rows.map((row) => row.editor)] : []);
    const hasUnsaved = () => editors().some((editor) => editor.unsaved);

    function showOnly(box) {
        [signInBox, problemBox, deskBox].forEach((b) => (b.hidden = b !== box));
        container.querySelector("[data-loading]").hidden = true;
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
            button.textContent = "Sign In";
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
        problemBox.querySelector("button").textContent = "Sign Out";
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
        const services = `
            ${sampleHtml("services", "Sample data. Saving a service replaces it with yours.")}
            ${guideHtml(desk.services)}
            <section>
                <h2 class="font-serif font-bold text-xl text-ink">Services Today</h2>
                <p class="mt-1 text-sm text-stone-600">Update a service, then press Save on its card. Patients see it right away.</p>
                <p data-unconfirmed role="status" class="mt-1 text-sm font-semibold text-ink"></p>
                <div class="mt-4 space-y-3">${desk.services.map(serviceRowHtml).join("")}</div>
            </section>`;
        const hasPlaceholders = desk.doctors.some((doctor) => doctor.placeholder);
        const doctors = `
            ${hasPlaceholders ? `<p class="rounded-xl bg-oro-light px-4 py-3 text-sm font-semibold text-ink">Placeholder names. These are not real doctors. Patients see them too.</p>` : sampleHtml("doctors", "Sample data. Saving replaces it with yours.")}
            ${detailsHtml(desk)}`;
        deskBox.innerHTML = tabBarHtml(nameOf(facility), user.name) + panelHtml("services", services) +
            panelHtml("doctors", doctors) + panelHtml("account", accountHtml(user, facility, nameOf, isManager));
        tabs = createTabs(deskBox, (key) => key === "doctors" && details.shown());
        const facilitySelect = deskBox.querySelector("[data-facility]");
        facilityMenu = facilitySelect && createSelectMenu(facilitySelect);
        details = null;
        rows = [];

        const shared = { facility, onSaved: afterSave, onMark: drawDots, onSignedOut: () => showSignIn(SESSION_ENDED) };
        details = createDetailsForm(deskBox.querySelector("form[data-details]"), desk, shared);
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
            ? ""
            : `${count} ${count === 1 ? "service is" : "services are"} not confirmed yet.`;
        const setSample = (key, isSample) => {
            const box = deskBox.querySelector(`[data-sample=${key}]`);
            if (box) box.hidden = !isSample;
        };
        details.setOff(rows.map((row) => row.editor.data).filter(({ today }) => today === "unavailable").map(({ service }) => service));
        setSample("services", rows.some((row) => row.editor.data.sample));
        setSample("doctors", details.editor.data.sample);
        drawDots();
    }

    function drawDots() {
        tabs.mark("services", rows.some((row) => row.editor.unsaved));
        tabs.mark("doctors", Boolean(details?.editor.unsaved));
    }

    function afterSave() {
        drawSummary();
        onStatusChanged();
    }

    function applyDesk(desk, readAt) {
        details.update(desk, readAt);
        rows.forEach(({ editor }) => {
            const next = desk.services.find((s) => s.service === editor.data.service);
            if (next) editor.update(next, readAt);
        });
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

    const agreeToLeave = (button) =>
        hasUnsaved() ? dialog.confirm("Leave without Saving?", "You have changes that are not saved. They will be lost.", button) : true;

    async function signOut() {
        const { shared } = user;
        if (!(await agreeToLeave(shared ? "Choose Another Facility" : "Sign Out"))) return;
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
        if (await agreeToLeave("Change Facility")) {
            await openFacility(select.value);
            deskBox.querySelector("[data-title]")?.focus();
        } else {
            select.value = facility;
            facilityMenu.sync();
        }
    }

    deskBox.addEventListener("click", (e) => {
        const button = e.target.closest("button");
        if (!button) return;
        if (button.matches("[data-signout]")) signOut();
        else if (button.matches("[data-password]")) changePassword();
        else if (button.matches("[data-handoff]")) handoff.open({ facility, name: nameOf(facility) });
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
            // Shows what another person at this facility saved, and a new day. Nothing being typed is touched.
            if (!document.hidden) reload();
        },
    };
}