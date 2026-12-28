// The details panel of one facility: a full screen on phones, a window on larger screens.
// The chosen service is in the first card. The other services are on the facility's card, not here.
// Most important first, one card per topic. Call and Directions stay at the bottom while the cards scroll.
import { nowMinutes } from "./clock.js";
import { checkCutoff } from "./cutoff.js";
import { escapeHtml } from "./escape-html.js";
import { finderText } from "./finder-text.js";
import { bringFor, callTarget, chevron, closeButton, isClosed, liveNotice, offeredServices, oldLine, serviceLabel, stateTag, updatedLine } from "./patientView.js";
import { planText } from "./plan-text.js";
import { doctorToday } from "./service-status.js";
import { isHealthCenter } from "./trusted-place.js";

// Bisaya and Filipino are drafts for a native speaker to check.
const TEXT = {
    en: {
        close: "Close", isPublic: "Public", fees: "Private, fees apply",
        noDoctor: "No doctor today", doctorUnknown: "Doctor not confirmed today, call to ask",
        call: "Call", callOther: "Call",

        booking: "Booking",
        byCall: "Call to arrange a visit.", byWalkin: "Walk in at the outpatient desk (OPD).", byUnknown: "Booking details not confirmed yet.", noNumber: "No confirmed number.",
        serviceAt: (service, name) => `${service} at ${name}`, doctors: "Find a doctor", hospitalSite: "Visit hospital website", officialSite: "Visit official website", newTab: "opens in a new tab",
        er: "Emergency room open 24/7",
    },
    bis: {
        close: "Isira", isPublic: "Publiko", fees: "Pribado, adunay bayad",
        noDoctor: "Walay doktor karon", doctorUnknown: "Wala pa makumpirma ang doktor karon, tawag aron mangutana",
        call: "Tawag", callOther: "Tawag sa",

        booking: "Pag-book",
        byCall: "Tawag aron magpa-iskedyul og bisita.", byWalkin: "Adto diretso sa outpatient desk (OPD).", byUnknown: "Wala pa makumpirma kung unsaon pag-book.", noNumber: "Walay kumpirmadong numero.",
        serviceAt: (service, name) => `${service} sa ${name}`, doctors: "Pangita og doktor", hospitalSite: "Adto sa website sa ospital", officialSite: "Adto sa opisyal nga website", newTab: "moabli sa bag-ong tab",
        er: "Bukas ang ER 24/7",
    },
    fil: {
        close: "Isara", isPublic: "Pampubliko", fees: "Pribado, may bayad",
        noDoctor: "Walang doktor ngayon", doctorUnknown: "Hindi pa kumpirmado ang doktor ngayon, tumawag para magtanong",
        call: "Tawagan", callOther: "Tawagan ang",

        booking: "Pag-book",
        byCall: "Tumawag para mag-iskedyul ng pagbisita.", byWalkin: "Pumunta nang direkta sa outpatient desk (OPD).", byUnknown: "Hindi pa kumpirmado kung paano mag-book.", noNumber: "Walang kumpirmadong numero.",
        serviceAt: (service, name) => `${service} sa ${name}`, doctors: "Maghanap ng doktor", hospitalSite: "Bisitahin ang website ng ospital", officialSite: "Bisitahin ang opisyal na website", newTab: "magbubukas sa bagong tab",
        er: "Bukas ang ER 24/7",
    },
};

const DIALOG_CLASS = "w-full h-dvh max-w-none max-h-none m-0 p-0 overflow-hidden bg-white text-ink text-base open:flex open:flex-col sm:m-auto sm:h-auto sm:w-[620px] sm:max-w-[calc(100%-3rem)] sm:max-h-[88vh] sm:rounded-[18px] backdrop:bg-[#0C2A22]/60";

// The live status is only known in these two states. "loading" and "offline" mean no answer.
const hasAnswer = (state) => state.live === "ok" || state.live === "stale";
const RING = "focus:outline-none focus-visible:ring-2 focus-visible:ring-pine";

const ICONS = {
    pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.800 7 11 7 11z" /><circle cx="12" cy="10" r="2.500" />',
    bag: '<path d="M6 8h12l1 12H5z" /><path d="M9 11V7a3 3 0 0 1 6 0v4" />',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" />',
    phone: '<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />',
    info: '<circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.01" />',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500" />',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />',
};
const icon = (name, look = "") => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5 shrink-0 ${look}">${ICONS[name]}</svg>`;
const iconBox = (name) => `<span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-pine-light text-pine">${icon(name)}</span>`;
const heading = (text, name = "") => `<h3 class="flex items-center gap-3 font-serif text-xl font-semibold leading-tight text-pine">${name ? iconBox(name) : ""}${escapeHtml(text)}</h3>`;

// A card is redrawn while a panel is open, so the button that opened the panel may have been replaced by a new copy
const currentCopy = (element) => (element?.isConnected ? element : document.getElementById(element?.id || "-"));

function headerHtml({ f, t }) {
    return `
        <div class="min-w-0">
            <h2 id="details-title" data-key="title" tabindex="-1">${escapeHtml(f.name)}</h2>
            <p>${escapeHtml(`${f.type === "Private" ? t.fees : t.isPublic} · ${f.barangay}`)}</p>
        </div>
        ${closeButton(t.close)}`;
}

const bigTime = (label, time, color = "text-ink") =>
    `<p><span class="block text-stone-700">${label}</span> <b class="block font-serif text-4xl font-semibold leading-tight tabular-nums ${color}">${time}</b></p>`;

// The walk-in cutoff, and in the last hour how much time is left. Same rules as timeBox in patientView.js.
function keyTime({ chosen, x }) {
    if (chosen.today === "unavailable") return "";
    const { status, left } = checkCutoff(chosen.cutoff, nowMinutes());
    const time = escapeHtml(chosen.cutoff);
    if (status === "unknown") return `<p class="text-lg font-semibold">${x.ask}</p>`;
    if (status === "closed") return bigTime(x.ended, time, "text-[#B3261E]");
    if (status === "open") return bigTime(x.walkIn, time);
    return `${bigTime(x.walkIn, time, "text-[#8F5200]")}<p><b class="font-semibold text-[#8F5200]">${x.left(left)}</b> ${x.checkMap}</p>`;
}

// "Not confirmed" only helps someone who can still go
function doctorHtml({ f, canGo, t }) {
    const doctor = doctorToday(f);
    if (doctor === false) return `<p class="font-semibold text-[#B3261E]">${t.noDoctor}</p>`;
    return doctor === null && canGo ? `<p class="text-stone-700">${t.doctorUnknown}</p>` : "";
}

// Always in view under the cards. The saved place also has "Plan My Visit", which is then the main button.
function actionsHtml({ f, state, t, x }) {
    const target = callTarget(f);
    const isTrusted = f.id === state.trustedId;
    const who = target?.name ? `${t.callOther} ${target.name}` : t.call;
    return `
        ${isTrusted ? `<button type="button" data-key="plan" data-action="plan" class="btn btn-main min-h-[52px] basis-full">${planText(state.lang).open}</button>` : ""}
        ${target ? `<a href="tel:${escapeHtml(target.tel)}" data-key="call" aria-label="${escapeHtml(`${who}, ${target.phone}`)}" class="btn ${isTrusted ? "" : "btn-main"} min-h-[52px] flex-1 px-2">${icon("phone", "max-[359px]:hidden")}<span class="min-w-0">${target.name ? `<span class="block text-sm font-medium">${escapeHtml(who)}</span>` : ""}<span class="block whitespace-nowrap tabular-nums">${escapeHtml(target.phone)}</span></span></a>` : ""}
        <button type="button" data-key="directions" data-action="directions" class="btn min-h-[52px] flex-1 px-2">${icon("pin", "max-[359px]:hidden")}${x.directions}</button>`;
}

// With no service chosen this has no heading or time, but still shows warnings and the staff's note
function visitHtml(view) {
    const { f, state, chosen, isMissing, isClosedNow, t } = view;
    const isLive = hasAnswer(state);
    const notice = liveNotice(state);
    return `
        ${chosen || isMissing ? heading(serviceLabel(state.service, state.lang)) : ""}
        ${isMissing ? `<p class="font-semibold text-[#B3261E]">${planText(state.lang).note.notOffered(serviceLabel(state.service, state.lang))}</p>` : ""}
        ${notice ? `<p class="rounded-xl border-2 border-[#8F5200] px-4 py-3 font-semibold text-[#8F5200]">${escapeHtml(notice)}</p>` : ""}
        ${isLive && chosen ? `
        <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0 space-y-2 empty:hidden">${keyTime(view).trim()}</div>
            ${isClosedNow ? "" : `<div class="rounded-full border border-stoneborder bg-white px-3.5 py-1.5">${stateTag(chosen, state.lang)}</div>`}
        </div>` : ""}
        ${isLive ? doctorHtml(view) : ""}
        ${isLive && chosen ? `<div>${updatedLine([chosen], state.lang)}${oldLine([chosen], state.lang)}</div>` : ""}
        ${isLive && f.note ? `<p class="flex items-start gap-3 rounded-xl bg-oro-light px-4 py-3">${icon("info", "mt-0.5 text-[#B0461E]")}<span class="min-w-0 break-words">${escapeHtml(f.note)}</span></p>` : ""}`;
}

function placeHtml({ f, t }) {
    return `
        <div class="flex items-center gap-3">
            ${iconBox("pin")}
            <div class="min-w-0">
                <p class="font-semibold leading-snug">${escapeHtml(f.landmark || f.barangay)}</p>
                ${f.services.some((service) => /\bER\b/.test(service)) ? `<p class="mt-0.5">${t.er}</p>` : ""}
            </div>
        </div>`;
}

function bringHtml({ state, isMissing }) {
    const bring = bringFor(state.service, state.lang);
    if (!bring || isMissing) return "";
    return `
        ${heading(bring.title, "bag")}
        <ul class="grid gap-x-6 gap-y-3 sm:grid-cols-2">${bring.items.map((item) => `<li class="flex items-start gap-3">${icon("check", "mt-0.5 text-[#B0461E]")}<span class="min-w-0">${escapeHtml(item)}</span></li>`).join("")}</ul>
        <p class="border-t border-stoneborder pt-4 text-[15px] text-stone-600">${escapeHtml(bring.confirm)}</p>`;
}

const ROW_CLASS = `flex min-h-[48px] w-full items-center justify-between gap-4 rounded text-left font-semibold text-pine hover:text-pine-dark ${RING}`;

function linkRow({ url, label }, t) {
    return `<li><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" data-key="link-${escapeHtml(label)}" class="${ROW_CLASS}"><span class="min-w-0">${escapeHtml(label)}<span class="sr-only"> (${t.newTab})</span></span>${icon("external")}</a></li>`;
}

function bookingHtml({ f, state, chosen, t }) {
    const booking = f.booking || {};
    const how = { call: t.byCall, walkin: t.byWalkin }[booking.method] || t.byUnknown;
    const siteName = /hospital|medical center/i.test(f.name) ? t.hospitalSite : t.officialSite;
    const links = [
        chosen && { url: booking.servicePages?.[state.service], label: t.serviceAt(serviceLabel(state.service, state.lang), f.shortName) },
        { url: booking.website, label: siteName },
    ].filter((link) => link?.url);
    if (booking.doctorsUrl) links.push({ url: booking.doctorsUrl, label: t.doctors });
    if (booking.facebook) links.push({ url: booking.facebook, label: "Facebook" });
    const phones = (booking.morePhones || []).map(({ tel, phone, name }) => `
        <li><a href="tel:${escapeHtml(tel)}" data-key="tel-${escapeHtml(tel)}" class="${ROW_CLASS}"><span class="min-w-0">${escapeHtml(name ? `${name}: ${phone}` : phone)}</span>${icon("phone")}</a></li>`);
    const rows = [...phones, ...links.map((link) => linkRow(link, t))];
    return `
        ${heading(t.booking, "calendar")}
        <p>${how}${f.tel ? "" : ` ${t.noNumber}`}</p>
        ${rows.length ? `<ul class="divide-y divide-stoneborder border-t border-stoneborder">${rows.join("")}</ul>` : ""}`;
}

// Saves this place as "My hospital", or changes it when it is the saved one. saveNote says how the save went.
function trustedHtml({ f, state, places, saveNote }) {
    const t = planText(state.lang);
    const kind = isHealthCenter(f) ? "center" : "hospital";
    const row = (action, star, text, end) => `<button type="button" data-key="trusted" data-action="${action}" class="${ROW_CLASS}"><span class="min-w-0"><span aria-hidden="true" class="text-oro">${star} </span>${text}</span>${end}</button>`;
    const note = saveNote ? `<p role="status" class="!mt-1 text-[15px] ${saveNote === "failed" ? "font-semibold text-[#B3261E]" : "text-stone-600"}">${saveNote === "failed" ? t.trustFailed : t.trustSaved}</p>` : "";
    if (f.id === state.trustedId) return row("trusted", "★", t.trustChange[kind], chevron("h-5 w-5")) + note;
    const other = places.find(({ id }) => id === state.trustedId);
    return row("save", "☆", t.trustSave[kind], "") + (other ? `<p class="!mt-1 text-[15px] text-stone-600">${t.trustReplaces(escapeHtml(other.name))}</p>` : "");
}

const BODY_PARTS = { visit: visitHtml, place: placeHtml, trusted: trustedHtml, bring: bringHtml, booking: bookingHtml };
const PARTS = { header: headerHtml, ...BODY_PARTS, actions: actionsHtml };

// Everything the builders need for one facility. service = show only that one, whatever is chosen on the page.
function createView(f, pageState, service, more) {
    const state = service ? { ...pageState, service } : pageState;
    const chosen = state.service === "all" ? null : offeredServices(f, state.service)[0] ?? null;
    const isMissing = state.service !== "all" && !chosen; // this place does not have that service
    const isClosedNow = Boolean(chosen) && chosen.today !== "unavailable" && isClosed(chosen.cutoff);
    return {
        f, state, chosen, isMissing, isClosedNow, ...more,
        canGo: !isClosedNow && !isMissing && chosen?.today !== "unavailable",
        t: TEXT[state.lang] || TEXT.en,
        x: finderText(state.lang),
    };
}

// The HTML of each part. A part with nothing to show is fully empty, so that empty:hidden also removes its gap.
// places is every facility. saveNote is "saved" or "failed" right after saving this place, else null.
export function buildDetails(f, state, service = null, { places = [], saveNote = null } = {}) {
    const view = createView(f, state, service, { places, saveNote });
    return Object.fromEntries(Object.entries(PARTS).map(([name, build]) => [name, build(view).trim()]));
}

const SHELL = `
    <header data-part="header" class="panel-top"></header>
    <div data-scroller class="flex min-h-0 flex-auto flex-col gap-3.5 overflow-y-auto overscroll-contain bg-paper px-3.5 py-4 sm:px-5 sm:py-5">
        ${Object.keys(BODY_PARTS).map((name) => `<section data-part="${name}" class="shrink-0 space-y-4 rounded-2xl border border-stoneborder bg-white p-4 empty:hidden sm:p-5"></section>`).join("")}
    </div>
    <footer data-part="actions" class="flex shrink-0 flex-wrap gap-3 border-t border-stoneborder px-3.5 py-3 sm:px-5"></footer>`;

// dialog is an empty <dialog aria-labelledby="details-title">. The callbacks get a facility id, and the one service
// shown first or null. onPlan and onChangeTrusted get nothing. onSaveTrusted returns false when it could not be saved.
export function createFacilityDetails(dialog, { getState, getFacilities, onDirections, onPlan, onSaveTrusted, onChangeTrusted }) {
    let openId = null;
    let openService = null;
    let saveNote = null;
    let opener = null;
    let drawn = {}; // the HTML now on screen, by part

    dialog.className = DIALOG_CLASS;

    const keyed = (key) => [...dialog.querySelectorAll("[data-key]")].find((element) => element.dataset.key === key);

    // Replaces only the parts that changed, so a tap or a screen reader is not interrupted every minute
    function draw() {
        const f = getFacilities().find(({ id }) => id === openId);
        if (!f) return;
        const scroller = dialog.querySelector("[data-scroller]");
        const { scrollTop } = scroller;
        const focusKey = dialog.contains(document.activeElement) ? document.activeElement.dataset.key : null;

        const parts = buildDetails(f, getState(), openService, { places: getFacilities(), saveNote });
        for (const [name, html] of Object.entries(parts)) {
            if (html !== drawn[name]) dialog.querySelector(`[data-part="${name}"]`).innerHTML = html;
        }
        drawn = parts;

        scroller.scrollTop = scrollTop;
        // The focused button was replaced, or is gone: go to its new copy, or else the title
        if (focusKey && !dialog.contains(document.activeElement)) (keyed(focusKey) || keyed("title")).focus({ preventScroll: true });
    }

    function open(facilityId, service = null) {
        if (!getFacilities().some(({ id }) => id === facilityId)) return;
        if (!dialog.open) opener = document.activeElement;
        openId = facilityId;
        openService = service;
        saveNote = null;
        drawn = {};
        dialog.innerHTML = SHELL;
        draw();
        if (!dialog.open) dialog.showModal();
        dialog.querySelector("[data-scroller]").scrollTop = 0;
        keyed("title").focus({ preventScroll: true });
    }

    function refresh() {
        if (dialog.open) draw();
    }

    const actions = {
        close: () => dialog.close(),
        directions: () => onDirections(openId),
        plan() {
            dialog.close();
            onPlan();
        },
        save() {
            saveNote = onSaveTrusted(openId) ? "saved" : "failed";
            draw();
        },
        trusted() {
            dialog.close();
            onChangeTrusted();
        },
    };

    dialog.addEventListener("click", (e) => {
        // The content covers the whole panel, so a click on the dialog itself is a click on the backdrop
        if (e.target === dialog) return dialog.close();
        const button = e.target.closest("[data-action]");
        if (!button) return;
        actions[button.dataset.action]();
    });

    // Also runs after Esc. Safari does not always give the focus back by itself.
    dialog.addEventListener("close", () => {
        if (dialog.open) return;
        // When the opener was redrawn, the focus can still be on the hidden panel at this moment
        const isLost = document.activeElement === document.body || dialog.contains(document.activeElement);
        if (isLost) currentCopy(opener)?.focus({ preventScroll: true });
        openId = null;
        openService = null;
        opener = null;
    });

    return { open, refresh };
}