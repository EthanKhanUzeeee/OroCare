// The small "How is the line?" card at the bottom of the patient page, and the trip saved by "Get directions".
// The trip stays in this browser. Trip ages use the real time, not the demo clock.
import { escapeHtml } from "./escape-html.js";
import { mapUrl, openMap } from "./map-link.js";
import { currentStaffLevel } from "./patient-line.js";
import { crowdLabel, reportableServices, serviceLabel } from "./patientView.js";
import { LEVELS, submitLineReport } from "./report-api.js";
import { ASK_AFTER, TRIP_DELETE } from "./report-settings.js";
import { reportText } from "./report-text.js";

const TRIP_KEY = "orocare_trip_v1";
const ASKED_KEY = "orocare_trip_asked";
// A second tap this soon is the end of a double tap, meant for the button that was there before
const DOUBLE_TAP_MS = 350;

const RING = "focus:outline-none focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2";
const ANSWER_CLASS =
    "min-h-[48px] min-w-0 px-2 py-2 rounded-lg border-2 border-pine bg-white hover:bg-pine-light text-pine text-base font-semibold leading-tight text-center " +
    `transition-colors disabled:opacity-50 disabled:hover:bg-white ${RING}`;
const QUIET_CLASS =
    `w-full min-h-[44px] px-4 rounded-lg text-base font-semibold text-stone-700 hover:text-ink hover:underline ${RING}`;

/* ---------- Saved trip ---------- */

function clearTrip() {
    try {
        localStorage.removeItem(TRIP_KEY);
    } catch {
        // Storage is blocked, so there is no trip to delete
    }
}

// Returns the saved trip, or null. Deletes it when it is too old or cannot be read.
export function readTrip() {
    try {
        const text = localStorage.getItem(TRIP_KEY);
        if (text === null) return null;
        let trip = null;
        try {
            trip = JSON.parse(text);
        } catch {
            // Damaged. Deleted below.
        }
        const age = Date.now() - trip?.time;
        const valid = typeof trip?.facility === "string" && typeof trip?.service === "string" && age >= 0 && age < TRIP_DELETE;
        if (valid) return trip;
        clearTrip();
    } catch {
        // Storage is blocked
    }
    return null;
}

function saveTrip(facility, service) {
    try {
        localStorage.setItem(TRIP_KEY, JSON.stringify({ facility, service, time: Date.now() }));
        return true;
    } catch {
        return false;
    }
}

// Also kept in memory, so a browser that blocks sessionStorage still asks only once per page
let askedTrip = "";
const tripId = (trip) => `${trip.facility}|${trip.service}|${trip.time}`;

function wasAsked(trip) {
    if (askedTrip === tripId(trip)) return true;
    try {
        return sessionStorage.getItem(ASKED_KEY) === tripId(trip);
    } catch {
        return false;
    }
}

function markAsked(trip) {
    askedTrip = tripId(trip);
    try {
        sessionStorage.setItem(ASKED_KEY, askedTrip);
    } catch {
        // The copy in memory is enough for this page
    }
}

/* ---------- The card ---------- */

const button = (key, label, className, disabled) =>
    `<button type="button" data-report-key="${key}" class="${className}" ${disabled ? "disabled" : ""}>${escapeHtml(label)}</button>`;

// Where focus goes when a step appears, so a screen reader reads the new question
const question = (text) =>
    `<p data-report-focus tabindex="-1" class="text-lg font-bold leading-snug text-ink focus:outline-none">${escapeHtml(text)}</p>`;

const message = (text) => `<p class="text-base font-semibold text-ink">${escapeHtml(text)}</p>`;

function stepBody(card, facility, lang, x) {
    const off = card.sending;
    const levelButtons = `
        <div class="grid sm:grid-cols-3 gap-2">
            ${LEVELS.map((level) => button(`level:${level}`, crowdLabel(level, lang), ANSWER_CLASS, off)).join("")}
        </div>`;
    const sending = `<p class="flex items-center justify-center min-h-[44px] text-base text-stone-700">${escapeHtml(x.sending)}</p>`;
    const lastRow = off ? sending : button("away", x.away, QUIET_CLASS);

    switch (card.step) {
        case "service":
            return `${question(x.whichService)}
                <div class="grid grid-cols-2 gap-2">
                    ${reportableServices(facility, "all").map((key) => button(`service:${key}`, serviceLabel(key, lang), ANSWER_CLASS)).join("")}
                </div>
                ${card.mode === "trip" ? button("map", x.justMap, QUIET_CLASS) : ""}`;
        case "still":
            return `${question(x.askStill(crowdLabel(card.shownLevel, lang)))}
                <div class="grid grid-cols-2 gap-2">
                    ${button("still", x.still, ANSWER_CLASS, off)}
                    ${button("not", x.not, ANSWER_CLASS, off)}
                </div>
                ${lastRow}`;
        case "level":
            return `${question(x.askNow)}${levelButtons}${lastRow}`;
        case "levelAfterNot":
            return `${question(x.askNow)}${levelButtons}${off ? sending : ""}`;
        case "failed":
            return `${message(off ? x.sending : x.failed)}
                <button type="button" data-report-key="retry" ${off ? "disabled" : "data-report-focus"} class="w-full ${ANSWER_CLASS}">${escapeHtml(x.retry)}</button>`;
        case "tripSaved":
        case "tripNotSaved":
            return `<div data-report-focus tabindex="-1" class="focus:outline-none">${message(x[card.step])}</div>
                <a href="${escapeHtml(mapUrl(facility))}" target="_blank" rel="noopener" class="flex items-center justify-center w-full ${ANSWER_CLASS}">${escapeHtml(x.openMap)}</a>`;
        default: // saved, tooSoon, unavailable
            return message(x[card.step]);
    }
}

// getFacility(id) and getLang() always give the latest values. onSaved runs after the server stored a report.
export function createReportCard(root, { getFacility, getLang, onSaved }) {
    root.innerHTML = `
        <p data-report-live aria-live="polite" class="sr-only"></p>
        <div data-report-wrap class="hidden print:hidden fixed inset-x-0 bottom-0 z-40 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none">
            <div role="dialog" aria-labelledby="report-place" tabindex="-1"
                class="pointer-events-auto mx-auto max-w-md max-h-[65vh] flex flex-col bg-surface border border-stoneborder rounded-xl shadow-[0_2px_4px_rgba(12,79,72,0.08),0_10px_24px_rgba(12,79,72,0.14)] focus:outline-none focus-visible:ring-2 focus-visible:ring-pine"></div>
        </div>`;
    const live = root.querySelector("[data-report-live]");
    const wrap = root.querySelector("[data-report-wrap]");
    const dialog = root.querySelector("[role=dialog]");

    // Each opening makes a new object. A late server reply compares objects to see if its card is still open.
    let card = null;
    let hidden = false; // true on Staff Desk, on Compare and while the ER pop-up is open
    let returnWaiting = false; // the person came back while the card had to stay hidden
    let drawnHtml = "";
    let drawnStep = "";
    let stepShownAt = 0;
    let cameFrom = null; // what had focus before the person tabbed into the card
    let liveTimer = 0;

    const isVisible = () => Boolean(card) && !hidden;

    // Screen readers skip text that is set at once or unchanged, so clear it first and wait a moment
    function announce(text) {
        clearTimeout(liveTimer);
        live.textContent = "";
        if (text && !hidden) liveTimer = setTimeout(() => (live.textContent = text), 150);
    }

    // Make room under the page, so everything can still be scrolled or tabbed clear of the card
    function reserveSpace() {
        const space = isVisible() ? `${wrap.offsetHeight}px` : "";
        document.body.style.paddingBottom = space;
        document.documentElement.style.scrollPaddingBottom = space;
    }
    new ResizeObserver(reserveSpace).observe(wrap);

    function draw() {
        wrap.classList.toggle("hidden", !isVisible());
        if (card) {
            const lang = getLang();
            const x = reportText(lang);
            const facility = getFacility(card.facilityId);
            const html = `
                <div class="flex items-start gap-2 p-4 pb-0">
                    <div id="report-place" class="flex-1 min-w-0">
                        <p class="text-base font-semibold leading-snug text-ink">${escapeHtml(facility.name)}</p>
                        ${card.service ? `<p class="text-base text-stone-700">${escapeHtml(serviceLabel(card.service, lang))}</p>` : ""}
                    </div>
                    <button type="button" data-report-key="close" aria-label="${escapeHtml(x.close)}"
                        class="-mt-2 -mr-2 w-11 h-11 shrink-0 rounded-lg text-stone-700 hover:bg-paper flex items-center justify-center font-semibold ${RING}">✕</button>
                </div>
                <div class="p-4 pt-3 space-y-3 overflow-y-auto">${stepBody(card, facility, lang, x)}</div>`;
            const step = `${card.step}${card.sending ? " sending" : ""}`;
            const newStep = step !== drawnStep;
            if (html !== drawnHtml) {
                const active = document.activeElement;
                const hadFocus = dialog.contains(active);
                const key = active?.dataset?.reportKey;
                dialog.innerHTML = html;
                drawnHtml = html;
                if (hadFocus) {
                    const same = !newStep && key ? dialog.querySelector(`[data-report-key="${key}"]`) : null;
                    (same || dialog.querySelector("[data-report-focus]") || dialog).focus({ preventScroll: true });
                }
            }
            if (newStep) stepShownAt = performance.now();
            drawnStep = step;
        }
        reserveSpace();
    }

    function goTo(step) {
        card.step = step;
        card.sending = false;
        draw();
    }

    const canReport = () => reportableServices(getFacility(card.facilityId), card.service).length > 0;

    function chooseService(service) {
        card.service = service;
        if (!canReport()) return goTo("unavailable");
        if (card.mode === "trip") {
            openMap(getFacility(card.facilityId));
            return goTo(saveTrip(card.facilityId, service) ? "tripSaved" : "tripNotSaved");
        }
        // Fixed for as long as this card is open: the report must say what the patient was asked about
        card.shownLevel = currentStaffLevel(getFacility(card.facilityId), service);
        goTo(card.shownLevel ? "still" : "level");
    }

    async function send(level) {
        if (card.sending) return;
        if (!canReport()) {
            goTo("unavailable");
            return announce(reportText(getLang()).unavailable);
        }
        card.level = level;
        card.sending = true;
        draw();

        const sent = card;
        const sentAt = Date.now();
        const status = await submitLineReport({ facility: sent.facilityId, service: sent.service, shownLevel: sent.shownLevel, level });

        // Done with this place, even if the card was closed while waiting. Keep a trip saved after sending.
        if (status !== "failed") {
            const trip = readTrip();
            if (trip?.facility === sent.facilityId && trip.time <= sentAt) clearTrip();
        }
        if (status === "saved") onSaved();

        if (card !== sent) return;
        goTo({ saved: "saved", too_soon: "tooSoon" }[status] || "failed");
        announce(reportText(getLang())[card.step]);
    }

    function close() {
        const active = document.activeElement;
        const giveFocusBack = dialog.contains(active) || active === document.body;
        // Look the button up again, because the page may have been redrawn since
        const opener = card.auto
            ? cameFrom
            : document.querySelector(card.mode === "trip" ? `[data-directions="${card.facilityId}"]` : `[data-report="here"]`);
        card = null;
        drawnHtml = "";
        drawnStep = "";
        cameFrom = null;
        announce("");
        draw();
        if (giveFocusBack && opener?.isConnected) opener.focus({ preventScroll: true });
    }

    // The person tapped "Get directions" (mode "trip") or "I'm here now" (mode "here")
    function open(facilityId, mode, selectedService) {
        // Nothing to report there now, so only show the way
        if (mode === "trip" && !reportableServices(getFacility(facilityId), selectedService).length) return openMap(getFacility(facilityId));
        announce("");
        drawnStep = ""; // a new card counts as a new step, even over an old one
        card = { facilityId, mode, service: null, shownLevel: null, level: null, step: "", sending: false, auto: false };
        const services = reportableServices(getFacility(facilityId), selectedService);
        if (services.length > 1) goTo("service");
        else if (services.length === 1) chooseService(services[0]);
        else goTo("unavailable");
        (dialog.querySelector("[data-report-focus]") || dialog).focus({ preventScroll: true });
    }

    // Call when the page loads and each time the person returns to the tab
    function onReturn() {
        const trip = readTrip();
        returnWaiting = false;
        if (!trip || Date.now() - trip.time < ASK_AFTER || wasAsked(trip)) return;
        if (hidden) {
            returnWaiting = true;
            return;
        }
        // Do not replace a question the person is in the middle of. The next return will ask.
        if (card && ["service", "still", "level", "levelAfterNot", "failed"].includes(card.step)) return;

        const facility = getFacility(trip.facility);
        if (!facility || !reportableServices(facility, "all").includes(trip.service)) return;
        markAsked(trip);
        drawnStep = "";
        card = { facilityId: trip.facility, mode: "here", service: null, shownLevel: null, level: null, step: "", sending: false, auto: true };
        chooseService(trip.service);
        // Focus stays where it is, so say it instead
        const question = dialog.querySelector("[data-report-focus]").textContent;
        announce(`${facility.name}, ${serviceLabel(trip.service, getLang())}. ${question}`);
    }

    // Call each minute, and after the language or staff data changes
    function refresh() {
        readTrip(); // deletes a trip that is now too old
        if (!card) return;
        const asking = ["still", "level", "levelAfterNot", "failed"].includes(card.step) && !card.sending;
        const noneLeft = card.step === "service" && reportableServices(getFacility(card.facilityId), "all").length === 0;
        if ((asking && !canReport()) || noneLeft) goTo("unavailable");
        else draw();
    }

    function setHidden(value) {
        hidden = value;
        refresh();
        if (!hidden && returnWaiting) onReturn();
    }

    dialog.addEventListener("click", (e) => {
        const key = e.target.closest("[data-report-key]")?.dataset.reportKey;
        if (!key || !card) return;
        // Still on the way: start the wait again, so the question comes back later
        if (key === "away" && card.auto) saveTrip(card.facilityId, card.service);
        if (key === "close" || key === "away") return close();
        // detail is 0 for keyboard presses, which cannot be the end of a double tap
        if (e.detail > 0 && performance.now() - stepShownAt < DOUBLE_TAP_MS) return;
        if (key === "map") {
            openMap(getFacility(card.facilityId));
            close();
        } else if (key === "still") send(card.shownLevel);
        else if (key === "not") goTo("levelAfterNot");
        else if (key === "retry") send(card.level);
        else if (key.startsWith("service:")) chooseService(key.slice(8));
        else if (key.startsWith("level:")) send(key.slice(6));
    });

    dialog.addEventListener("focusin", (e) => {
        if (e.relatedTarget && !dialog.contains(e.relatedTarget)) cameFrom = e.relatedTarget;
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && isVisible() && !e.isComposing) close();
    });

    return { open, onReturn, refresh, setHidden };
}
