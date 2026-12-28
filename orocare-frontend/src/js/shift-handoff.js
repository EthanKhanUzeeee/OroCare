// The "Shift handoff" window on the Staff Desk. It only reads: nothing here changes a status.
// The list works without Gemini. A Gemini draft only changes the order and adds one sentence per service.
// The server builds what Google sees, so no facts are put together here.
import { nowMinutes } from "./clock.js";
import { LEVEL_EXPIRY } from "./crowd-level.js";
import { parseTime } from "./cutoff.js";
import { escapeHtml } from "./escape-html.js";
import { crowdBadge, serviceLabel } from "./service-labels.js";
import { askHandoff, getDesk, getHandoffReady } from "./staff-api.js";
import { timeAgo } from "./time-ago.js";

const DRAFT_LASTS = 5 * 60000;
const TODAY_TEXT = { confirmed: "Confirmed", scheduled: "Not confirmed", unavailable: "Not available" };

const RING = "focus:outline-none focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2";
const MAIN_BUTTON = `min-h-[44px] px-5 py-2 bg-pine hover:bg-pine-dark text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 ${RING}`;
const LINK_BUTTON = `min-h-[44px] text-sm font-semibold text-pine hover:underline rounded ${RING}`;

const minutesSince = (time) => Math.max(0, Math.floor((Date.now() - time) / 60000));
const ago = (time) => timeAgo(minutesSince(time), "en");

function duration(minutes) {
    const hours = Math.floor(minutes / 60);
    return [hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(" ");
}

const updatedAt = ({ todayAt, crowdAt, history }) =>
    Math.max(0, ...[todayAt, crowdAt, history[0]?.at].filter(Boolean).map(Date.parse));

// Oldest update first, services never updated before those, closed and unavailable services last
function deskRows(desk) {
    return desk.services
        .map((service) => {
            const history = service.history ?? [];
            const cutoff = parseTime(service.cutoff);
            const left = cutoff === null ? null : cutoff - nowMinutes();
            const closed = left !== null && left <= 0;
            const { lastCrowd, lastCrowdAt } = service;
            const expired = service.crowd === "Unknown" && Boolean(lastCrowd) && lastCrowd !== "Unknown" &&
                Boolean(lastCrowdAt) && Date.now() - Date.parse(lastCrowdAt) >= LEVEL_EXPIRY;
            return {
                ...service, history, left, closed, expired,
                savedAt: service.sample ? 0 : updatedAt({ ...service, history }),
                isLast: closed || service.today === "unavailable",
            };
        })
        .sort((a, b) => a.isLast - b.isLast || a.savedAt - b.savedAt || (a.left ?? 1440) - (b.left ?? 1440));
}

// Changes whenever something a draft was based on changes. Minutes passing does not count.
const versionOf = (rows) =>
    JSON.stringify(rows.map((r) => [r.service, r.version, r.today, r.crowd, r.waiting, r.cutoff, r.closed, r.expired]).sort());

function cutoffText({ cutoff, closed, left }) {
    if (left === null) return "no cutoff set";
    return closed ? `walk-ins closed at ${cutoff}` : `cutoff ${cutoff}, ${duration(left)} left`;
}

function factsText(row) {
    const parts = [TODAY_TEXT[row.today] ?? row.today];
    if (Number.isInteger(row.waiting)) parts.push(`${row.waiting} waiting`);
    if (row.sample) parts.push("sample data, not updated by staff yet");
    else parts.push(row.savedAt ? `updated ${ago(row.savedAt)}` : "not updated yet");
    if (row.expired && !row.isLast) parts.push(`last level ${row.lastCrowd}, count again`);
    if (row.today !== "unavailable") parts.push(cutoffText(row));
    return parts.join(" • ");
}

function changeText(h) {
    const parts = [];
    if (h.fromToday !== h.today) parts.push(`${TODAY_TEXT[h.fromToday] ?? "Not set"} → ${TODAY_TEXT[h.today] ?? "Not set"}`);
    if (h.fromCrowd !== h.crowd) parts.push(`${h.fromCrowd ?? "Unknown"} → ${h.crowd ?? "Unknown"}`);
    if ((h.fromCutoff ?? null) !== (h.cutoff ?? null)) parts.push(`cutoff ${h.fromCutoff ?? "none"} → ${h.cutoff ?? "none"}`);
    return parts.join(", ") || "Checked, no change";
}
const historyText = (h) => `${changeText(h)}, ${ago(Date.parse(h.at))}${h.by ? `, by ${h.by}` : ""}`;

// The server checks this too. Checked again so an odd answer can never break the list.
function readOrder(order, rows) {
    if (!Array.isArray(order) || order.length !== rows.length) return null;
    const complete = rows.every((row) => order.some((item) => item?.service === row.service && typeof item.brief === "string"));
    return complete ? order.map(({ service, brief }) => ({ service, brief })) : null;
}

// onReview(service, desk, readAt) moves to that service on the Staff Desk. onSignedOut() is called when the session has ended.
export function createShiftHandoff(dialog, { onReview, onSignedOut }) {
    const drafts = new Map(); // facility id -> { version, at, order: [{ service, brief }] }
    let facility = null; // { facility, name }
    let desk = null; // what the server last sent, or null while loading
    let deskReadAt = 0; // when that read started, so the Staff Desk can ignore it if a save came later
    let shown = ""; // what the list was last drawn from
    let ready = null; // is Gemini set up? null while checking
    let loading = false;
    let message = "";
    let visit = 0; // goes up on every open and close, so late answers are ignored

    const rowsNow = () => (desk ? deskRows(desk) : []);
    const currentDraft = (version) => {
        const draft = drafts.get(facility.facility);
        return draft && draft.version === version && Date.now() - draft.at < DRAFT_LASTS ? draft : null;
    };

    function rowHtml(row, index, hasDraft) {
        const name = escapeHtml(serviceLabel(row.service, "en"));
        return `
            <li class="py-4 space-y-1.5">
                <div class="flex items-center justify-between gap-3">
                    <h3 class="text-base font-semibold text-ink">${hasDraft ? `${index + 1}. ` : ""}${name}</h3>
                    ${row.today === "unavailable" ? "" : crowdBadge(row.crowd, { badges: {} }, true)}
                </div>
                <p data-facts="${row.service}" class="text-sm text-stone-600">${escapeHtml(factsText(row))}</p>
                ${row.brief ? `<p class="border-l-2 border-oro pl-3 text-base text-ink"><span class="sr-only">Gemini: </span>${escapeHtml(row.brief)}</p>` : ""}
                ${row.history.length ? `
                    <details class="text-sm text-stone-700">
                        <summary class="cursor-pointer py-2 font-semibold text-pine">Recent changes (${row.history.length})</summary>
                        <ul class="space-y-1 pl-3">${row.history.map((h) => `<li>${escapeHtml(historyText(h))}</li>`).join("")}</ul>
                    </details>` : ""}
                <button type="button" data-review="${row.service}" class="${LINK_BUTTON}">Review<span class="sr-only"> ${name}</span></button>
            </li>`;
    }

    function geminiHtml(draft) {
        if (draft) {
            return `
                <p class="text-base font-semibold text-ink">Gemini's suggested order</p>
                <p class="text-sm text-stone-700">Draft made ${ago(draft.at)}. Check each service yourself before changing anything.</p>
                <div class="flex items-center gap-3"><button type="button" data-copy class="${LINK_BUTTON}">Copy handoff</button><span data-copy-msg role="status" class="text-sm text-stone-700"></span></div>`;
        }
        if (ready === null) return `<p class="text-sm text-stone-700">Checking if Gemini is available...</p>`;
        if (!ready) return `<p class="text-sm text-stone-700">Gemini is not set up here. The list below still works.</p>`;
        return `
            <p class="text-sm text-stone-700">Gemini can suggest which service to check first. Only numbered desks, statuses, counts of people waiting, times and recent changes go to Google. No names, notes or doctor details. On the free plan, Google may use them to improve its products.</p>
            <button type="button" data-ask class="${MAIN_BUTTON}" ${loading || !desk ? "disabled" : ""}>${loading ? "Asking Gemini..." : "Ask Gemini"}</button>`;
    }

    // Puts Gemini's order on the current rows
    function withDraft(rows, draft) {
        return draft ? draft.order.map(({ service, brief }) => ({ ...rows.find((r) => r.service === service), brief })) : rows;
    }

    function draw() {
        const rows = rowsNow();
        const version = versionOf(rows);
        const draft = currentDraft(version);
        shown = version + (draft?.at ?? "");
        const hadFocus = dialog.contains(document.activeElement) && document.activeElement !== dialog.querySelector("[data-close]");
        dialog.querySelector("[data-gemini]").innerHTML = geminiHtml(draft);
        dialog.querySelector("[data-message]").textContent = message;
        dialog.querySelector("[data-order-note]").textContent = draft || !desk ? "" : "Oldest update first. Closed and unavailable services are last.";
        dialog.querySelector("[data-list]").innerHTML = withDraft(rows, draft).map((row, i) => rowHtml(row, i, Boolean(draft))).join("");
        // Drawing again removes the button that had focus
        if (hadFocus && !dialog.contains(document.activeElement)) dialog.querySelector("h2").focus();
    }

    // Reads the statuses again. Returns false when that failed; the older list stays then.
    async function loadDesk() {
        const thisVisit = visit;
        const startedAt = Date.now();
        try {
            const next = await getDesk(facility.facility);
            if (thisVisit !== visit) return false;
            desk = next;
            deskReadAt = startedAt;
            return true;
        } catch (error) {
            if (thisVisit !== visit) return false;
            if (error.status === 401) onSignedOut();
            else message = desk ? "Could not read the latest statuses. This list may be old." : error.message;
            return false;
        }
    }

    async function ask() {
        if (loading || !desk) return;
        const thisVisit = visit;
        loading = true;
        message = "";
        draw();
        let order = null;
        let result = "";
        try {
            order = await askHandoff(facility.facility);
        } catch (error) {
            if (thisVisit === visit && error.status === 401) return onSignedOut();
            result = error.status === 0 ? "Could not reach the server. Use the list below, or try again." : error.message;
        }
        if (thisVisit !== visit) return;
        // The draft belongs to the statuses the server has now, which may be newer than the list on screen
        const isFresh = await loadDesk();
        if (thisVisit !== visit) return;
        loading = false;
        if (result) {
            message = result;
        } else if (isFresh) {
            const rows = rowsNow();
            const usable = readOrder(order, rows);
            if (usable) drafts.set(facility.facility, { version: versionOf(rows), at: Date.now(), order: usable });
            else message = "Gemini did not give a usable answer. Use the list below.";
        }
        draw();
    }

    async function copy() {
        const rows = rowsNow();
        const draft = currentDraft(versionOf(rows));
        if (!draft) return draw();
        const lines = withDraft(rows, draft).map((row, i) =>
            [`${i + 1}. ${serviceLabel(row.service, "en")}${row.today === "unavailable" ? "" : `: ${row.crowd}`}`, factsText(row), row.brief].join("\n"));
        const text = [`${facility.name}, shift handoff`, "Gemini draft. Check each service before changing anything.", ...lines].join("\n\n");
        let note = "Copied";
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            note = "Could not copy. Select the text instead.";
        }
        const box = dialog.querySelector("[data-copy-msg]");
        if (box) box.textContent = note;
    }

    async function checkGemini() {
        const thisVisit = visit;
        const answer = await getHandoffReady().catch(() => false);
        if (thisVisit !== visit) return;
        ready = answer;
        draw();
    }

    dialog.addEventListener("click", (e) => {
        if (e.target === dialog || e.target.closest("[data-close]")) return dialog.close();
        if (e.target.closest("[data-copy]")) return copy();
        if (e.target.closest("[data-ask]")) return ask();
        const review = e.target.closest("[data-review]");
        if (review) {
            const [latestDesk, readAt] = [desk, deskReadAt];
            dialog.close();
            onReview(review.dataset.review, latestDesk, readAt);
        }
    });
    // Also runs when Escape closes the window
    dialog.addEventListener("close", () => {
        visit++;
        loading = false;
    });

    return {
        // opened is { facility, name }
        open(opened) {
            visit++;
            facility = opened;
            desk = null;
            message = "";
            dialog.innerHTML = `
                <div class="p-4 sm:p-6 space-y-4">
                    <div class="flex items-start justify-between gap-3 border-b border-stoneborder pb-3">
                        <div>
                            <h2 id="handoff-title" tabindex="-1" class="font-serif text-2xl font-bold text-ink focus:outline-none">Shift Handoff</h2>
                            <p class="text-sm text-stone-600">${escapeHtml(facility.name)}. Shows saved updates only.</p>
                        </div>
                        <button type="button" data-close aria-label="Close" class="w-11 h-11 shrink-0 border border-stoneborder rounded-lg text-stone-700 hover:bg-paper font-semibold ${RING}">✕</button>
                    </div>
                    <div data-gemini class="rounded-lg bg-pine-light p-4 space-y-2"></div>
                    <p data-message role="status" class="empty:hidden text-sm font-semibold text-[#B92B2B]"></p>
                    <div>
                        <p data-order-note class="empty:hidden text-sm text-stone-600"></p>
                        <ol data-list class="divide-y divide-stoneborder"></ol>
                    </div>
                </div>`;
            draw();
            dialog.showModal();
            dialog.scrollTop = 0;
            dialog.querySelector("h2").focus({ preventScroll: true });
            loadDesk().then((loaded) => (loaded || message) && dialog.open && draw());
            if (!ready) checkGemini();
        },
        close() {
            dialog.close();
        },
        // Runs each minute. Draws again only when the list would really differ.
        async refresh() {
            if (!dialog.open || loading || !desk) return;
            const thisVisit = visit;
            const before = message;
            if ((await loadDesk()) && before.startsWith("Could not read")) message = "";
            if (thisVisit !== visit || loading) return;
            const rows = rowsNow();
            const version = versionOf(rows);
            if (message !== before || version + (currentDraft(version)?.at ?? "") !== shown) return draw();
            rows.forEach((row) => (dialog.querySelector(`[data-facts="${row.service}"]`).textContent = factsText(row)));
        },
    };
}
