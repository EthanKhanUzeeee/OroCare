// The pop-up for one service: every facility that has it, how busy each one is and when to leave.
// A full screen on phones, a window on larger screens, like the details panel it opens.
import { BARANGAYS } from "../data/barangays.js";
import { nowMinutes } from "./clock.js";
import { escapeHtml } from "./escape-html.js";
import { currentCopy, DIALOG_CLASS } from "./facility-details.js";
import { finderText } from "./finder-text.js";
import { hasPoint } from "./geo.js";
import { bestMatch, hasAnswer, isClosed, liveNotice, offeredServices, offers, serviceLabel, stateTag, timeBox, whereLine } from "./patientView.js";
import { groupOf, orderPlaces, tripMinutes } from "./recommend.js";
import { serviceArt } from "./service-art.js";
import { doctorToday, serviceStatus } from "./service-status.js";

// Bisaya and Filipino are drafts for a native speaker to check.
// New here: from, hint, canGo, callFirst, closed. The rest keeps wording used elsewhere on the page.
const TEXT = {
    en: {
        close: "Close", noDoctor: "No doctor today", pick: "Barangay", yourLocation: "Your location",
        from: "From", hint: "Choose your barangay to see distance and when to leave.",
        canGo: "Can go now", callFirst: "Call first", closed: "Too late or not available",
    },
    bis: {
        close: "Isira", noDoctor: "Walay doktor karon", pick: "Barangay", yourLocation: "Imong lokasyon",
        from: "Gikan sa", hint: "Pilia ang imong barangay aron makita ang gilay-on ug kanus-a molakaw.",
        canGo: "Pwede nang adtoan karon", callFirst: "Tawag una", closed: "Ulahi na o walay serbisyo",
    },
    fil: {
        close: "Isara", noDoctor: "Walang doktor ngayon", pick: "Barangay", yourLocation: "Iyong lokasyon",
        from: "Mula sa", hint: "Piliin ang iyong barangay para makita ang layo at kung kailan aalis.",
        canGo: "Pwede nang puntahan ngayon", callFirst: "Tumawag muna", closed: "Huli na o walang serbisyo",
    },
};

// Read out as a short pause between the parts of a row, which are only apart by layout
const PAUSE = '<span class="sr-only">, </span>';

const TIME_CLASS = "col-span-2 col-start-2 row-start-2 mt-2 w-[110px] text-right text-[15px] leading-snug text-stone-600 sm:col-span-1 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:w-[130px] sm:self-center [&>*]:block [&_b]:font-serif [&_b]:text-xl [&_b]:font-semibold [&_b]:leading-tight [&_b]:tabular-nums [&_b]:text-ink [&_b.is-bad]:text-[#B3261E] [&_b.is-tight]:text-[#8F5200]";
const CHEVRON = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="col-start-3 row-start-1 h-5 w-5 self-center text-pine sm:row-span-2 sm:row-start-1"><path d="M9 5l7 7-7 7" /></svg>';

function headerHtml({ list, state, t, x }) {
    // Without live status the list can only be sorted by distance
    const order = hasPoint(state.origin) ? (hasAnswer(state) ? x.sorted : x.sortedKm) : "";
    return `
        <div class="flex min-w-0 items-start gap-3">
            ${serviceArt(state.service)}
            <div class="min-w-0">
                <h2 id="service-panel-title" data-key="title" tabindex="-1" class="font-serif text-2xl font-semibold leading-tight text-pine focus:outline-none">${escapeHtml(serviceLabel(state.service, state.lang))}</h2>
                <p class="mt-1 text-stone-600">${[x.places(list.length), order].filter(Boolean).join(" · ")}</p>
            </div>
        </div>
        <button type="button" data-key="close" data-action="close" class="btn-quiet shrink-0">${t.close}</button>`;
}

const labelHtml = ({ state, t, x }) => (hasPoint(state.origin) ? t.from : x.where);
const hintHtml = ({ state, t }) => (hasPoint(state.origin) ? "" : t.hint);

function optionsHtml({ state, t }) {
    const { origin } = state;
    const picked = origin?.kind === "barangay" ? origin.label : "";
    const options = BARANGAYS.map(({ name }) =>
        `<option value="${escapeHtml(name)}" ${name === picked ? "selected" : ""}>${escapeHtml(name)}</option>`);
    return `<option value="">${origin?.kind === "gps" ? t.yourLocation : t.pick}</option>${options.join("")}`;
}

function noticeHtml({ state }) {
    const notice = liveNotice(state);
    return notice ? `<p class="rounded-xl border-2 border-[#8F5200] px-4 py-3 font-semibold text-[#8F5200]">${escapeHtml(notice)}</p>` : "";
}

// How busy it is, and a missing doctor. Past its cutoff the level no longer matters, and the time says "ended".
function statusHtml(f, row, { state, t }) {
    if (!hasAnswer(state)) return "";
    const isUnavailable = row.today === "unavailable";
    return [
        isUnavailable || !isClosed(row.cutoff) ? stateTag(row, state.lang) : "",
        !isUnavailable && doctorToday(f) === false ? `<span class="block font-semibold text-[#B3261E]">${t.noDoctor}</span>` : "",
    ].filter(Boolean).join(PAUSE);
}

// On phones the status and time go under the name, so long names and words still fit at 320px.
// Only spans, because a button may not hold blocks.
function placeRow(f, view) {
    const { state, best, x } = view;
    const [row] = offeredServices(f, state.service);
    const isBest = f === best;
    const status = statusHtml(f, row, view);
    const time = timeBox(f, row, state);
    const parts = [
        `<span class="col-span-2 min-w-0 sm:col-span-1">
            ${isBest ? `<span class="mb-1.5 inline-block rounded-md bg-brand px-2 py-0.5 text-[15px] font-semibold text-pine-dark">${x.best}</span>${PAUSE}` : ""}
            <span class="block text-[17px] font-semibold leading-snug text-ink">${escapeHtml(f.name)}</span>${PAUSE}
            <span class="mt-0.5 block text-[15px] text-stone-600">${whereLine(f, state)}</span>
        </span>`,
        status && `<span class="col-start-1 row-start-2 mt-2 min-w-0">${status}</span>`,
        time && `<span class="${TIME_CLASS}">${time}</span>`,
    ];
    return `
        <li>
            <button type="button" data-key="${escapeHtml(f.id)}" data-action="details" aria-haspopup="dialog" class="relative grid min-h-[64px] w-full grid-cols-[minmax(0,1fr)_auto_auto] content-center gap-x-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-pine-light focus:outline-none focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2 sm:px-4 ${isBest ? "border-2 border-brand" : "border border-stoneborder"}">
                ${parts.filter(Boolean).join(PAUSE)}
                ${CHEVRON}
            </button>
        </li>`;
}

const rowsHtml = (places, view) => `<ul class="space-y-3">${places.map((f) => placeRow(f, view)).join("")}</ul>`;

function groupHtml(title, places, view) {
    if (!places.length) return "";
    return `
        <div class="space-y-3">
            <h3 class="flex flex-wrap items-baseline gap-x-2 font-serif text-xl font-semibold leading-tight text-pine">${title} <span class="font-sans text-base font-normal text-stone-600">${view.x.places(places.length)}</span></h3>
            ${rowsHtml(places, view)}
        </div>`;
}

function listHtml(view) {
    const { list, state, t } = view;
    // Without an answer nobody knows which places are open, so there is nothing to group by
    if (!hasAnswer(state)) return list.length ? rowsHtml(list, view) : "";
    const groups = [[], [], []];
    for (const f of list) {
        const group = groupOf(f, serviceStatus(f, state.service), tripMinutes(f, state), nowMinutes());
        groups[Math.min(group, 2)].push(f); // Closed and not available share the last group
    }
    return [t.canGo, t.callFirst, t.closed].map((title, i) => groupHtml(title, groups[i], view)).join("");
}

const PARTS = { header: headerHtml, label: labelHtml, options: optionsHtml, hint: hintHtml, notice: noticeHtml, list: listHtml };

// Everything the builders need. The page's search and type filters do not apply here.
function createView(facilities, state) {
    const offering = facilities.filter((f) => offers(f, state.service));
    return {
        state,
        list: orderPlaces(offering, state, nowMinutes(), offers),
        best: hasAnswer(state) ? bestMatch(offering, state)?.facility : undefined,
        t: TEXT[state.lang] || TEXT.en,
        x: finderText(state.lang),
    };
}

// The HTML of each part. A part with nothing to show is fully empty, so that empty:hidden also removes its gap.
export function buildServicePanel(facilities, state) {
    const view = createView(facilities, state);
    return Object.fromEntries(Object.entries(PARTS).map(([name, build]) => [name, build(view).trim()]));
}

// The select itself is never replaced, only its options, so it keeps the focus after a choice
const SHELL = `
    <header data-part="header" class="flex shrink-0 items-start justify-between gap-3 border-b border-stoneborder px-4 py-4 sm:px-7"></header>
    <div data-scroller class="flex min-h-0 flex-auto flex-col gap-6 overflow-y-auto overscroll-contain px-4 pt-5 pb-10 sm:px-7">
        <div class="shrink-0">
            <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                <label data-part="label" for="service-panel-origin" class="font-semibold text-pine"></label>
                <select id="service-panel-origin" data-part="options" data-key="origin" aria-describedby="service-panel-hint" class="field min-w-0 flex-1 basis-36 sm:max-w-[260px]"></select>
            </div>
            <p data-part="hint" id="service-panel-hint" class="mt-2 text-stone-600 empty:hidden"></p>
        </div>
        <div data-part="notice" class="shrink-0 empty:hidden"></div>
        <div data-part="list" class="shrink-0 space-y-8 empty:hidden"></div>
    </div>`;

// dialog is an empty <dialog aria-labelledby="service-panel-title">. onDetails gets a facility id and the service, and opens on top.
// onOrigin gets { lat, lng, label, kind } or null, and must save it to state.origin.
export function createServicePanel(dialog, { getState: getPageState, getFacilities, onDetails, onOrigin }) {
    let ownService = null; // set when the panel shows another service than the one chosen on the page
    const getState = () => (ownService ? { ...getPageState(), service: ownService } : getPageState());
    let opener = null;
    let pressedKey = null; // the row that opened the details, until the focus is back on it
    let drawn = {}; // the HTML now on screen, by part

    dialog.className = DIALOG_CLASS;

    const keyed = (key) => [...dialog.querySelectorAll("[data-key]")].find((element) => element.dataset.key === key);
    const focusOn = (key) => (keyed(key) || keyed("title")).focus({ preventScroll: true });

    // Replaces only the parts that changed, so a tap or a screen reader is not interrupted every minute
    function draw() {
        const scroller = dialog.querySelector("[data-scroller]");
        const { scrollTop } = scroller;
        const focusKey = dialog.contains(document.activeElement) ? document.activeElement.dataset.key : null;

        const parts = buildServicePanel(getFacilities(), getState());
        for (const [name, html] of Object.entries(parts)) {
            if (html !== drawn[name]) dialog.querySelector(`[data-part="${name}"]`).innerHTML = html;
        }
        drawn = parts;

        scroller.scrollTop = scrollTop;
        // The focused button was replaced, or is gone: go to its new copy, or else the title
        if (focusKey && !dialog.contains(document.activeElement)) focusOn(focusKey);
    }

    function open(service = null) {
        ownService = service;
        if (getState().service === "all") return;
        if (!dialog.open) opener = document.activeElement;
        pressedKey = null;
        drawn = {};
        dialog.innerHTML = SHELL;
        draw();
        if (!dialog.open) dialog.showModal();
        dialog.querySelector("[data-scroller]").scrollTop = 0;
        focusOn("title");
    }

    function refresh() {
        if (dialog.open && getState().service !== "all") draw();
    }

    const actions = {
        close: () => dialog.close(),
        details(button) {
            pressedKey = button.dataset.key;
            button.focus({ preventScroll: true }); // Safari does not focus a button that is tapped
            onDetails(pressedKey, getState().service);
        },
    };

    dialog.addEventListener("click", (e) => {
        // The content covers the whole panel, so a click on the dialog itself is a click on the backdrop
        if (e.target === dialog) return dialog.close();
        const button = e.target.closest("[data-action]");
        if (button) actions[button.dataset.action](button);
    });

    dialog.addEventListener("change", (e) => {
        if (e.target.dataset.key !== "origin") return;
        const barangay = BARANGAYS.find(({ name }) => name === e.target.value);
        onOrigin(barangay ? { lat: barangay.lat, lng: barangay.lng, label: barangay.name, kind: "barangay" } : null);
        refresh();
    });

    // Another dialog closed on top of this one. The browser cannot give the focus back to a row that was redrawn
    // meanwhile, so it is done here. "close" does not bubble, so this listens on the way down.
    document.addEventListener("close", () => {
        if (!dialog.open || pressedKey === null) return;
        if ([...document.querySelectorAll("dialog[open]")].some((other) => other !== dialog)) return;
        if (!dialog.contains(document.activeElement)) focusOn(pressedKey);
        pressedKey = null;
    }, true);

    // Also runs after Esc. Safari does not always give the focus back by itself.
    dialog.addEventListener("close", () => {
        if (dialog.open) return;
        // When the opener was redrawn, the focus can still be on the hidden panel at this moment
        const isLost = document.activeElement === document.body || dialog.contains(document.activeElement);
        if (isLost) currentCopy(opener)?.focus({ preventScroll: true });
        opener = null;
        pressedKey = null;
    });

    return { open, refresh };
}
