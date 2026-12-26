// The details panel of one facility: a full screen on phones, a window on larger screens.
// With a service it shows only that service here. Without one it shows the whole facility.
// Most important first, in short groups with a heading each, because people scan headings before they read.
import { BARANGAYS } from "../data/barangays.js";
import { nowMinutes } from "./clock.js";
import { checkTrip, formatTime, leaveBy } from "./cutoff.js";
import { escapeHtml } from "./escape-html.js";
import { finderText } from "./finder-text.js";
import { formatKm, hasPoint } from "./geo.js";
import { bringFor, callTarget, chevron, isClosed, liveNotice, offeredServices, offers, resolveBookingLink, serviceLabel, stateTag, whereLine } from "./patientView.js";
import { referFrom, tripMinutes } from "./recommend.js";
import { serviceArt } from "./service-art.js";
import { doctorToday, updatedAt, updatedText } from "./service-status.js";

// Bisaya and Filipino are drafts for a native speaker to check.
// New here: services, contact, oldest. The rest keeps the wording of the old facility cards and the privacy notice.
const TEXT = {
    en: {
        close: "Close", isPublic: "Public", fees: "Private, fees apply",
        cutoff: "Walk-in cutoff", closed: "Closed today", confirmCall: "Call to confirm",
        leaveHint: "“Leave by” gets you there about 15 minutes before the walk-in cutoff.",
        noDoctor: "No doctor today", doctorUnknown: "Doctor not confirmed today, call to ask",
        call: "Call", callOther: "Call",
        elsewhere: "Try another place", see: "See this place", fromYou: (km) => `about ${km} km from you`, fromPlace: (km, place) => `about ${km} km from ${place}`,
        services: "All services today", updated: "Updated", oldest: "Oldest update:",
        contact: "Contact and location",
        byCall: "Call to arrange a visit.", byWalkin: "Walk in at the outpatient desk (OPD).", byUnknown: "Booking details not confirmed yet.", noNumber: "No confirmed number.",
        serviceAt: (service, name) => `${service} at ${name}`, doctors: "Find a doctor", hospitalSite: "Visit hospital website", officialSite: "Visit official website", newTab: "opens in a new tab",
        er: "Emergency room open 24/7", save: "Save visit summary",
        from: "From", pick: "Barangay", yourLocation: "Your location", placeHint: "Choose your barangay to see distance and when to leave.",
        allHere: (name) => `All services at ${name}`, otherPlaces: (service) => `Other places with ${service}`,
    },
    bis: {
        close: "Isira", isPublic: "Publiko", fees: "Pribado, adunay bayad",
        cutoff: "Cutoff sa walk-in", closed: "Sirado na", confirmCall: "Tawag aron masiguro",
        leaveHint: "Ang “Lakaw sa dili pa ang” magpaabot nimo mga 15 ka minuto sa wala pa ang cutoff sa walk-in.",
        noDoctor: "Walay doktor karon", doctorUnknown: "Wala pa makumpirma ang doktor karon, tawag aron mangutana",
        call: "Tawag", callOther: "Tawag sa",
        elsewhere: "Sulayi ang laing lugar", see: "Tan-awa kini nga lugar", fromYou: (km) => `mga ${km} km gikan nimo`, fromPlace: (km, place) => `mga ${km} km gikan sa ${place}`,
        services: "Tanang serbisyo karong adlawa", updated: "Gi-update", oldest: "Pinakakaraan nga update:",
        contact: "Kontak ug lokasyon",
        byCall: "Tawag aron magpa-iskedyul og bisita.", byWalkin: "Adto diretso sa outpatient desk (OPD).", byUnknown: "Wala pa makumpirma kung unsaon pag-book.", noNumber: "Walay kumpirmadong numero.",
        serviceAt: (service, name) => `${service} sa ${name}`, doctors: "Pangita og doktor", hospitalSite: "Adto sa website sa ospital", officialSite: "Adto sa opisyal nga website", newTab: "moabli sa bag-ong tab",
        er: "Bukas ang ER 24/7", save: "I-save ang summary sa bisita",
        from: "Gikan sa", pick: "Barangay", yourLocation: "Imong lokasyon", placeHint: "Pilia ang imong barangay aron makita ang gilay-on ug kanus-a molakaw.",
        allHere: (name) => `Tanang serbisyo sa ${name}`, otherPlaces: (service) => `Ubang lugar nga adunay ${service}`,
    },
    fil: {
        close: "Isara", isPublic: "Pampubliko", fees: "Pribado, may bayad",
        cutoff: "Cutoff ng walk-in", closed: "Sarado na", confirmCall: "Tumawag para makasiguro",
        leaveHint: "Sa “Umalis bago ang”, darating ka mga 15 minuto bago ang cutoff ng walk-in.",
        noDoctor: "Walang doktor ngayon", doctorUnknown: "Hindi pa kumpirmado ang doktor ngayon, tumawag para magtanong",
        call: "Tawagan", callOther: "Tawagan ang",
        elsewhere: "Subukan ang ibang lugar", see: "Tingnan ang lugar na ito", fromYou: (km) => `mga ${km} km mula sa iyo`, fromPlace: (km, place) => `mga ${km} km mula sa ${place}`,
        services: "Lahat ng serbisyo ngayong araw", updated: "Na-update", oldest: "Pinakalumang update:",
        contact: "Contact at lokasyon",
        byCall: "Tumawag para mag-iskedyul ng pagbisita.", byWalkin: "Pumunta nang direkta sa outpatient desk (OPD).", byUnknown: "Hindi pa kumpirmado kung paano mag-book.", noNumber: "Walang kumpirmadong numero.",
        serviceAt: (service, name) => `${service} sa ${name}`, doctors: "Maghanap ng doktor", hospitalSite: "Bisitahin ang website ng ospital", officialSite: "Bisitahin ang opisyal na website", newTab: "magbubukas sa bagong tab",
        er: "Bukas ang ER 24/7", save: "I-save ang buod ng pagbisita",
        from: "Mula sa", pick: "Barangay", yourLocation: "Iyong lokasyon", placeHint: "Piliin ang iyong barangay para makita ang layo at kung kailan aalis.",
        allHere: (name) => `Lahat ng serbisyo sa ${name}`, otherPlaces: (service) => `Ibang lugar na may ${service}`,
    },
};

export const DIALOG_CLASS = "w-full h-dvh max-w-none max-h-none m-0 p-0 overflow-hidden bg-white text-ink text-base open:flex open:flex-col sm:m-auto sm:h-auto sm:w-[620px] sm:max-w-[calc(100%-3rem)] sm:max-h-[88vh] sm:rounded-[18px] backdrop:bg-[#0C2A22]/60";
const LINK_CLASS = "inline-flex items-center min-h-[44px] rounded font-semibold text-pine underline underline-offset-4 hover:text-pine-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-pine";

// The live status is only known in these two states. "loading" and "offline" mean no answer.
const hasAnswer = (state) => state.live === "ok" || state.live === "stale";
const heading = (text) => `<h3 class="font-serif text-xl font-semibold leading-tight text-pine">${escapeHtml(text)}</h3>`;

// A card is redrawn while a panel is open, so the button that opened the panel may have been replaced by a new copy
export const currentCopy = (element) => (element?.isConnected ? element : document.getElementById(element?.id || "-"));

const closeButton = (t) => `<button type="button" data-key="close" data-action="close" class="btn-quiet shrink-0">${t.close}</button>`;

function headerHtml({ f, state, isOneService, t }) {
    if (isOneService) return `
        <div class="flex min-w-0 items-start gap-3">
            ${serviceArt(state.service)}
            <div class="min-w-0">
                <h2 id="details-title" data-key="title" tabindex="-1" class="font-serif text-2xl font-semibold leading-tight text-pine focus:outline-none">${escapeHtml(serviceLabel(state.service, state.lang))}</h2>
                <p class="mt-1 text-[17px] font-semibold leading-snug">${escapeHtml(f.name)}</p>
                <p class="text-stone-600">${whereLine(f, state)}</p>
            </div>
        </div>
        ${closeButton(t)}`;
    return `
        <div class="min-w-0">
            <h2 id="details-title" data-key="title" tabindex="-1" class="font-serif text-2xl font-semibold leading-tight text-pine focus:outline-none">${escapeHtml(f.name)}</h2>
            <p class="mt-1 text-stone-600">${escapeHtml(`${f.type === "Private" ? t.fees : t.isPublic} · ${f.barangay}`)}</p>
        </div>
        ${closeButton(t)}`;
}

const bigTime = (label, time, color = "text-ink") =>
    `<p><span class="block text-stone-700">${label}</span> <b class="block font-serif text-4xl font-semibold leading-tight tabular-nums ${color}">${time}</b></p>`;

// The time that matters most: when to leave, or else the cutoff. Same rules as timeBox in patientView.js.
function keyTime({ f, state, chosen, x, t }) {
    if (chosen.today === "unavailable") return "";
    const trip = tripMinutes(f, state);
    const { status, cutoff } = checkTrip(chosen.cutoff, trip, nowMinutes());
    const time = escapeHtml(chosen.cutoff);
    if (status === "unknown") return `<p class="text-lg font-semibold">${x.ask}</p>`;
    if (status === "closed") return bigTime(x.ended, time, "text-[#B3261E]");
    if (status === "late") return bigTime(x.miss, time, "text-[#B3261E]");
    if (status === "open") return bigTime(x.walkIn, time);

    const leave = leaveBy(cutoff, trip, nowMinutes());
    const color = status === "soon" ? "text-[#8F5200]" : "text-ink";
    const main = leave === null
        ? `<p class="font-serif text-4xl font-semibold leading-tight ${color}">${x.leaveNow}</p>`
        : bigTime(x.leaveBy, formatTime(leave), color);
    return `
        <div>${main}<p class="mt-1 font-semibold">${t.cutoff} ${time}</p></div>
        ${leave === null ? "" : `<p class="text-stone-600">${t.leaveHint}</p>`}`;
}

// "Not confirmed" only helps someone who can still go
function doctorHtml({ f, canGo, t }) {
    const doctor = doctorToday(f);
    if (doctor === false) return `<p class="font-semibold text-[#B3261E]">${t.noDoctor}</p>`;
    return doctor === null && canGo ? `<p class="text-stone-700">${t.doctorUnknown}</p>` : "";
}

function actionsHtml({ f, t, x }) {
    const target = callTarget(f);
    const callLabel = target && (target.name ? `${t.callOther} ${target.name}` : t.call);
    return `
        <div class="grid gap-3 ${target ? "grid-cols-2" : ""}">
            ${target ? `<a href="tel:${escapeHtml(target.tel)}" data-key="call" aria-label="${escapeHtml(`${callLabel}, ${target.phone}`)}" class="btn btn-main">${escapeHtml(callLabel)}</a>` : ""}
            <button type="button" data-key="directions" data-action="directions" class="btn">${x.directions}</button>
        </div>`;
}

// With no service chosen this has no heading or time, but still shows warnings and the two main buttons
function visitHtml(view) {
    const { f, state, chosen, isClosedNow, isOneService } = view;
    const isLive = hasAnswer(state);
    const notice = liveNotice(state);
    return `
        ${chosen && !isOneService ? heading(serviceLabel(state.service, state.lang)) : ""}
        ${notice ? `<p class="rounded-xl border-2 border-[#8F5200] px-4 py-3 font-semibold text-[#8F5200]">${escapeHtml(notice)}</p>` : ""}
        ${isLive && chosen && !isClosedNow ? `<div>${stateTag(chosen, state.lang)}</div>` : ""}
        ${isLive && chosen ? keyTime(view) : ""}
        ${isLive ? doctorHtml(view) : ""}
        ${isLive && isOneService ? updatedLine([chosen], view) : ""}
        ${isLive && f.note ? `<p class="rounded-xl bg-oro-light px-4 py-3 break-words">${escapeHtml(f.note)}</p>` : ""}
        ${actionsHtml(view)}`;
}

// Lets the person say where they are without leaving the panel. The time to leave depends on it.
function placeHtml({ state, isOneService, t, x }) {
    if (!isOneService) return "";
    const { origin } = state;
    const picked = origin?.kind === "barangay" ? origin.label : "";
    const options = BARANGAYS.map(({ name }) => `<option value="${escapeHtml(name)}" ${name === picked ? "selected" : ""}>${escapeHtml(name)}</option>`);
    return `
        <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
            <label for="details-origin" class="font-semibold text-pine">${hasPoint(origin) ? t.from : x.where}</label>
            <select id="details-origin" data-key="origin" class="field min-w-0 flex-1 basis-36 sm:max-w-[260px]">
                <option value="">${origin?.kind === "gps" ? t.yourLocation : t.pick}</option>${options.join("")}
            </select>
        </div>
        ${hasPoint(origin) ? "" : `<p class="text-stone-600">${t.placeHint}</p>`}`;
}

function distanceText(km, { f, state, t }) {
    if (!hasPoint(state.origin)) return t.fromPlace(formatKm(km), f.shortName);
    return state.origin.kind === "gps" ? t.fromYou(formatKm(km)) : t.fromPlace(formatKm(km), state.origin.label);
}

function otherPlaceRow({ facility, status, km }, view) {
    const { state, t } = view;
    const id = escapeHtml(facility.id);
    const where = [distanceText(km, view), facility.type === "Private" ? t.fees : ""].filter(Boolean).join(" · ");
    return `
        <li class="flex items-center justify-between gap-4 rounded-xl bg-white p-4">
            <div class="min-w-0">
                <p class="font-semibold leading-snug">${escapeHtml(facility.name)}</p>
                <div class="mt-1">${stateTag(status, state.lang)}</div>
                <p class="mt-1 text-stone-700">${escapeHtml(where)}</p>
            </div>
            <button type="button" data-key="other-${id}" data-action="other" data-id="${id}" aria-label="${escapeHtml(`${t.see}: ${facility.name}`)}" class="btn max-w-[42%] shrink-0">${t.see}</button>
        </li>`;
}

// Only when this place is a poor choice right now
function otherPlacesHtml(view) {
    const { f, facilities, state, chosen, isClosedNow, t } = view;
    if (!hasAnswer(state) || !chosen) return "";
    if (!isClosedNow && chosen.today !== "unavailable" && chosen.crowd !== "Very Busy") return "";
    const places = referFrom(f, facilities, state.service, {
        origin: state.origin, travelMins: state.travelMins, nowMins: nowMinutes(), offers,
    });
    if (!places.length) return "";
    return `
        <div class="space-y-3 rounded-2xl bg-pine-light p-4">
            ${heading(t.elsewhere)}
            <ul class="space-y-3">${places.map((place) => otherPlaceRow(place, view)).join("")}</ul>
        </div>`;
}

function bringHtml({ state }) {
    const bring = bringFor(state.service, state.lang);
    if (!bring) return "";
    return `
        ${heading(bring.title)}
        <ul class="list-disc space-y-1.5 pl-5 marker:text-pine">${bring.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
        <p class="text-stone-600">${escapeHtml(bring.confirm)}</p>`;
}

function serviceRow(row, { state, t }) {
    const isUnavailable = row.today === "unavailable";
    const isPast = !isUnavailable && isClosed(row.cutoff);
    const isLive = hasAnswer(state);
    let right = "";
    if (isLive && isPast) right = `<span class="shrink-0 font-semibold text-[#B3261E]">${t.closed}</span>`;
    else if (isLive && !isUnavailable) right = `<span class="max-w-[45%] shrink-0 text-right font-semibold tabular-nums">${escapeHtml(row.cutoff ?? t.confirmCall)}</span>`;
    // Only spans, because a button may not hold blocks
    return `
        <li>
            <button type="button" data-key="service-${row.cat.key}" data-action="service" data-service-key="${row.cat.key}" class="flex min-h-[44px] w-full items-center gap-3 rounded-lg py-3 text-left transition-colors hover:bg-pine-light focus:outline-none focus-visible:ring-2 focus-visible:ring-pine">
                <span class="min-w-0 flex-1">
                    <span class="block ${row.cat.key === state.service ? "font-bold" : ""}">${escapeHtml(serviceLabel(row.cat.key, state.lang))}</span>
                    ${isLive && !isPast ? `<span class="mt-0.5 block">${stateTag(row, state.lang)}</span>` : ""}
                </span>
                ${right}
                ${chevron("h-4 w-4")}
            </button>
        </li>`;
}

// One line for the whole list. It uses the oldest time and says so, so no row looks fresher than it is.
function updatedLine(rows, { state, t }) {
    const timed = rows.filter((row) => updatedAt(row) !== null);
    if (!hasAnswer(state) || !timed.length) return "";
    const oldest = timed.reduce((a, b) => (updatedAt(b) < updatedAt(a) ? b : a));
    const text = updatedText(oldest, state.lang);
    const isSame = rows.every((row) => updatedText(row, state.lang) === text);
    return `<p class="text-stone-600">${isSame ? t.updated : t.oldest} ${escapeHtml(text)}</p>`;
}

function servicesHtml(view) {
    const { f, facilities, state, isOneService, t } = view;
    const rows = offeredServices(f, "all");
    if (!rows.length) return "";
    if (isOneService) {
        const hasOthers = facilities.some((other) => other !== f && offers(other, state.service));
        return `
        <div class="grid gap-3">
            ${hasOthers ? `<button type="button" data-key="places" data-action="places" class="btn">${escapeHtml(t.otherPlaces(serviceLabel(state.service, state.lang)))}</button>` : ""}
            <button type="button" data-key="all" data-action="all" class="btn">${escapeHtml(t.allHere(f.shortName))}</button>
        </div>`;
    }
    const hasTime = hasAnswer(state) && rows.some((row) => row.cutoff && row.today !== "unavailable" && !isClosed(row.cutoff));
    return `
        ${heading(t.services)}
        <div>
            ${hasTime ? `<p class="pr-7 text-right text-stone-600">${t.cutoff}</p>` : ""}
            <ul class="divide-y divide-stoneborder">${rows.map((row) => serviceRow(row, view)).join("")}</ul>
        </div>
        ${updatedLine(rows, view)}`;
}

const phoneLink = ({ tel, phone, name }) =>
    `<a href="tel:${escapeHtml(tel)}" data-key="tel-${escapeHtml(tel)}" class="${LINK_CLASS}">${escapeHtml(name ? `${name}: ${phone}` : phone)}</a>`;

const webLink = (url, label, t) =>
    `<a href="${escapeHtml(url)}" data-key="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="${LINK_CLASS}">${escapeHtml(label)}<span class="sr-only"> (${t.newTab})</span></a>`;

function siteLabel(link, { f, state, t }) {
    if (link.kind === "service") return t.serviceAt(serviceLabel(state.service, state.lang), f.shortName);
    if (link.kind === "doctors") return t.doctors;
    return /hospital|medical center/i.test(f.name) ? t.hospitalSite : t.officialSite;
}

function contactHtml(view) {
    const { f, state, t } = view;
    const booking = f.booking || {};
    const how = { call: t.byCall, walkin: t.byWalkin }[booking.method] || t.byUnknown;
    const phones = [callTarget(f), ...(booking.morePhones || [])].filter(Boolean).map(phoneLink);
    const site = resolveBookingLink(booking, state.service);
    const links = [
        site && webLink(site.url, siteLabel(site, view), t),
        booking.facebook && booking.facebook !== site?.url && webLink(booking.facebook, "Facebook", t),
    ].filter(Boolean);
    const row = (items) => (items.length ? `<div class="flex flex-wrap gap-x-6">${items.join("")}</div>` : "");
    return `
        ${heading(t.contact)}
        <p>${how}${f.tel ? "" : ` ${t.noNumber}`}</p>
        <div>${row(phones)}${row(links)}</div>
        <p>${escapeHtml(f.landmark)}</p>
        ${f.services.some((service) => /\bER\b/.test(service)) ? `<p class="font-semibold text-pine">${t.er}</p>` : ""}`;
}

const saveHtml = ({ t }) => `<button type="button" data-key="save" data-action="save" class="btn-quiet -ml-2 sm:-ml-3">${t.save}</button>`;

const BODY_PARTS = { visit: visitHtml, place: placeHtml, others: otherPlacesHtml, bring: bringHtml, services: servicesHtml, contact: contactHtml, save: saveHtml };
const PARTS = { header: headerHtml, ...BODY_PARTS };

// Everything the builders need for one facility. service = show only that one, whatever is chosen on the page.
function createView(f, facilities, pageState, service) {
    const state = service ? { ...pageState, service } : pageState;
    const chosen = state.service === "all" ? null : offeredServices(f, state.service)[0] ?? null;
    const isClosedNow = Boolean(chosen) && chosen.today !== "unavailable" && isClosed(chosen.cutoff);
    return {
        f, facilities, state, chosen, isClosedNow,
        isOneService: Boolean(service && chosen),
        canGo: !isClosedNow && chosen?.today !== "unavailable",
        t: TEXT[state.lang] || TEXT.en,
        x: finderText(state.lang),
    };
}

// The HTML of each part. A part with nothing to show is fully empty, so that empty:hidden also removes its gap.
export function buildDetails(f, facilities, state, service = null) {
    const view = createView(f, facilities, state, service);
    return Object.fromEntries(Object.entries(PARTS).map(([name, build]) => [name, build(view).trim()]));
}

const SHELL = `
    <header data-part="header" class="flex shrink-0 items-start justify-between gap-4 border-b border-stoneborder px-5 py-4 sm:px-7"></header>
    <div data-scroller class="flex min-h-0 flex-auto flex-col gap-9 overflow-y-auto overscroll-contain px-5 pt-6 pb-10 sm:px-7">
        ${Object.keys(BODY_PARTS).map((name) => `<section data-part="${name}" class="shrink-0 space-y-3 empty:hidden"></section>`).join("")}
    </div>`;

// dialog is an empty <dialog aria-labelledby="details-title">. The callbacks get a facility id, and the one service
// shown here or null. onShowPlaces gets only the service. onOrigin gets a barangay or null, like in service-panel.js.
export function createFacilityDetails(dialog, { getState, getFacilities, onDirections, onShowOther, onShowPlaces, onOrigin, onSave }) {
    let openId = null;
    let openService = null;
    let opener = null;
    let drawn = {}; // the HTML now on screen, by part

    dialog.className = DIALOG_CLASS;

    const keyed = (key) => [...dialog.querySelectorAll("[data-key]")].find((element) => element.dataset.key === key);

    // Replaces only the parts that changed, so a tap or a screen reader is not interrupted every minute
    function draw() {
        const facilities = getFacilities();
        const f = facilities.find(({ id }) => id === openId);
        if (!f) return;
        const scroller = dialog.querySelector("[data-scroller]");
        const { scrollTop } = scroller;
        const focusKey = dialog.contains(document.activeElement) ? document.activeElement.dataset.key : null;

        const parts = buildDetails(f, facilities, getState(), openService);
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
        save: () => onSave(openId, openService),
        service: (button) => open(openId, button.dataset.serviceKey),
        all: () => open(openId),
        places() {
            const service = openService;
            dialog.close();
            onShowPlaces(service);
        },
        other(button) {
            const service = openService;
            dialog.close();
            onShowOther(button.dataset.id, service);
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
    });

    // Also runs after Esc. This event comes a moment after close(), so by now onShowOther may have opened another
    // place here. Safari does not always give the focus back by itself.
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
