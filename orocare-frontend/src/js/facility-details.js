// The details panel of one facility: a full screen on phones, a window on larger screens.
// With a service it shows only that service here. Without one it shows the whole facility.
// Most important first, in short groups with a heading each, because people scan headings before they read.
import { nowMinutes } from "./clock.js";
import { checkTrip, formatTime, leaveBy } from "./cutoff.js";
import { escapeHtml } from "./escape-html.js";
import { finderText } from "./finder-text.js";
import { formatKm, hasPoint } from "./geo.js";
import { bringFor, callTarget, chevron, isClosed, liveNotice, offeredServices, offers, resolveBookingLink, serviceLabel, stateTag, whereLine } from "./patientView.js";
import { planText } from "./plan-text.js";
import { referFrom, tripMinutes } from "./recommend.js";
import { serviceArt } from "./service-art.js";
import { doctorToday, updatedAt, updatedText } from "./service-status.js";

// Bisaya and Filipino are drafts for a native speaker to check.
// New here: services, booking, oldest. The rest keeps the wording of the old facility cards and the privacy notice.
const TEXT = {
    en: {
        close: "Close", isPublic: "Public", fees: "Private, fees apply",
        cutoff: "Walk-in cutoff", closed: "Closed today", confirmCall: "Call to confirm",
        leaveHint: "“Leave by” gets you there about 15 minutes before the walk-in cutoff.",
        noDoctor: "No doctor today", doctorUnknown: "Doctor not confirmed today, call to ask",
        call: "Call", callOther: "Call",
        elsewhere: "Try another place", see: "See this place", fromYou: (km) => `about ${km} km from you`, fromPlace: (km, place) => `about ${km} km from ${place}`,
        services: "All services today", updated: "Updated", oldest: "Oldest update:",
        booking: "Booking",
        byCall: "Call to arrange a visit.", byWalkin: "Walk in at the outpatient desk (OPD).", byUnknown: "Booking details not confirmed yet.", noNumber: "No confirmed number.",
        serviceAt: (service, name) => `${service} at ${name}`, doctors: "Find a doctor", hospitalSite: "Visit hospital website", officialSite: "Visit official website", newTab: "opens in a new tab",
        er: "Emergency room open 24/7", save: "Save visit summary",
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
        booking: "Pag-book",
        byCall: "Tawag aron magpa-iskedyul og bisita.", byWalkin: "Adto diretso sa outpatient desk (OPD).", byUnknown: "Wala pa makumpirma kung unsaon pag-book.", noNumber: "Walay kumpirmadong numero.",
        serviceAt: (service, name) => `${service} sa ${name}`, doctors: "Pangita og doktor", hospitalSite: "Adto sa website sa ospital", officialSite: "Adto sa opisyal nga website", newTab: "moabli sa bag-ong tab",
        er: "Bukas ang ER 24/7", save: "I-save ang summary sa bisita",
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
        booking: "Pag-book",
        byCall: "Tumawag para mag-iskedyul ng pagbisita.", byWalkin: "Pumunta nang direkta sa outpatient desk (OPD).", byUnknown: "Hindi pa kumpirmado kung paano mag-book.", noNumber: "Walang kumpirmadong numero.",
        serviceAt: (service, name) => `${service} sa ${name}`, doctors: "Maghanap ng doktor", hospitalSite: "Bisitahin ang website ng ospital", officialSite: "Bisitahin ang opisyal na website", newTab: "magbubukas sa bagong tab",
        er: "Bukas ang ER 24/7", save: "I-save ang buod ng pagbisita",
        allHere: (name) => `Lahat ng serbisyo sa ${name}`, otherPlaces: (service) => `Ibang lugar na may ${service}`,
    },
};

export const DIALOG_CLASS = "w-full h-dvh max-w-none max-h-none m-0 p-0 overflow-hidden bg-white text-ink text-base open:flex open:flex-col sm:m-auto sm:h-auto sm:w-[620px] sm:max-w-[calc(100%-3rem)] sm:max-h-[88vh] sm:rounded-[18px] backdrop:bg-[#0C2A22]/60";
const ROW_CLASS = "flex min-h-[48px] w-full items-center gap-3 py-2 text-left font-semibold text-pine transition-colors hover:text-pine-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-pine rounded";

// The live status is only known in these two states. "loading" and "offline" mean no answer.
const hasAnswer = (state) => state.live === "ok" || state.live === "stale";

// Small drawings that help the eye find a card
const ICONS = {
    pin: '<path d="M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" />',
    bag: '<path d="M6 7h12l1.500 13a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1zM9 10V6a3 3 0 0 1 6 0v4" />',
    calendar: '<path d="M4 6h16v15H4zM4 11h16M8 3v5M16 3v5" />',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01" />',
    info: '<circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" />',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500" />',
    out: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />',
};
const icon = (name, look) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 ${look}">${ICONS[name]}</svg>`;
const badge = (name) => `<span class="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-pine-light text-pine">${icon(name, "h-5 w-5")}</span>`;
const heading = (text, name) => `<h3 class="flex items-center gap-2.5 font-serif text-xl font-semibold leading-tight text-pine">${name ? badge(name) : ""}${escapeHtml(text)}</h3>`;

// A card is redrawn while a panel is open, so the button that opened the panel may have been replaced by a new copy
export const currentCopy = (element) => (element?.isConnected ? element : document.getElementById(element?.id || "-"));

const closeButton = (t) => `<button type="button" data-key="close" data-action="close" class="btn-quiet shrink-0">${t.close}</button>`;

function headerHtml({ f, state, isOneService, t }) {
    if (isOneService) return `
        <div class="flex min-w-0 items-start gap-3">
            <span class="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-paper">${serviceArt(state.service)}</span>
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

const PHONE_ICON = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5 shrink-0"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>`;

// The number itself is the button. name is the office that answers for this place, or "".
function callButton({ tel, phone, name }, isMain, t) {
    const label = `${name ? `${t.callOther} ${name}` : t.call}, ${phone}`;
    return `
        <a href="tel:${escapeHtml(tel)}" data-key="tel-${escapeHtml(tel)}" aria-label="${escapeHtml(label)}" class="btn ${isMain ? "btn-main" : ""} min-h-[52px] gap-2 !px-2">
            ${PHONE_ICON}<span class="leading-tight">${name ? `<span class="block text-sm">${escapeHtml(name)}</span>` : ""}<span class="whitespace-nowrap tabular-nums">${escapeHtml(phone)}</span></span>
        </a>`;
}

// The buttons people come for. They stay at the bottom while the rest scrolls. One number only, more would confuse.
// The trusted place also has "Plan my visit", which is then the main button.
function actionsHtml({ f, state, t, x }) {
    const target = callTarget(f);
    const isTrusted = f.id === state.trustedId;
    return `
        <div class="grid grid-cols-2 gap-3">
            ${isTrusted ? `<button type="button" data-key="plan" data-action="plan" class="btn btn-main col-span-2 min-h-[52px]">${planText(state.lang).open}</button>` : ""}
            ${target ? callButton(target, !isTrusted, t) : ""}
            <button type="button" data-key="directions" data-action="directions" class="btn min-h-[52px] ${target ? "" : "col-span-2"}">${icon("pin", "h-5 w-5")}${x.directions}</button>
        </div>`;
}

function placeHtml({ f, t }) {
    const hasEmergencyRoom = f.services.some((service) => /\bER\b/.test(service));
    return `
        <div class="flex items-center gap-3">
            ${badge("pin")}
            <div class="min-w-0">
                <p class="font-semibold leading-snug">${escapeHtml(f.landmark)}</p>
                ${hasEmergencyRoom ? `<p class="text-stone-700">${t.er}</p>` : ""}
                ${callTarget(f) ? "" : `<p class="text-stone-700">${t.noNumber}</p>`}
            </div>
        </div>`;
}

// First card: can I still go, and how busy is it? With no service chosen it only has warnings, or nothing.
function visitHtml(view) {
    const { f, state, chosen, isClosedNow, isOneService } = view;
    const isLive = hasAnswer(state);
    const notice = liveNotice(state);
    const tag = isLive && chosen && !isClosedNow ? `<div class="w-fit rounded-full border border-stoneborder bg-white px-3 py-1.5 leading-tight">${stateTag(chosen, state.lang)}</div>` : "";
    const time = isLive && chosen ? keyTime(view) : "";
    return `
        ${chosen && !isOneService ? heading(serviceLabel(state.service, state.lang)) : ""}
        ${notice ? `<p class="rounded-xl border-2 border-[#8F5200] px-4 py-3 font-semibold text-[#8F5200]">${escapeHtml(notice)}</p>` : ""}
        ${tag || time ? `<div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">${time ? `<div class="space-y-1">${time}</div>` : ""}${tag}</div>` : ""}
        ${isLive ? doctorHtml(view) : ""}
        ${isLive && f.note ? `<p class="flex gap-2.5 rounded-xl bg-oro-light px-3.5 py-3">${icon("info", "h-6 w-6 text-oro-dark")}<span class="min-w-0 break-words">${escapeHtml(f.note)}</span></p>` : ""}
        ${isLive && isOneService ? updatedLine([chosen], view) : ""}`;
}

function distanceText(km, { f, state, t }) {
    if (!hasPoint(state.origin)) return t.fromPlace(formatKm(km), f.shortName);
    return t.fromYou(formatKm(km));
}

function otherPlaceRow({ facility, status, km }, view) {
    const { state, t } = view;
    const id = escapeHtml(facility.id);
    const where = [distanceText(km, view), facility.type === "Private" ? t.fees : ""].filter(Boolean).join(" · ");
    return `
        <li class="flex items-center justify-between gap-4 rounded-xl bg-paper p-4">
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
        <div class="space-y-3">
            ${heading(t.elsewhere, "pin")}
            <ul class="space-y-3">${places.map((place) => otherPlaceRow(place, view)).join("")}</ul>
        </div>`;
}

function bringHtml({ state }) {
    const bring = bringFor(state.service, state.lang);
    if (!bring) return "";
    return `
        ${heading(bring.title, "bag")}
        <ul class="grid gap-x-5 gap-y-3 sm:grid-cols-2">${bring.items.map((item) => `<li class="flex gap-2.5">${icon("check", "mt-0.5 h-5 w-5 text-oro-dark")}<span class="min-w-0">${escapeHtml(item)}</span></li>`).join("")}</ul>
        <p class="border-t border-stoneborder pt-3 text-[15px] text-stone-600">${escapeHtml(bring.confirm)}</p>`;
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
    const { f, state, isOneService, t } = view;
    const rows = offeredServices(f, "all");
    if (!rows.length || isOneService) return "";
    const hasTime = hasAnswer(state) && rows.some((row) => row.cutoff && row.today !== "unavailable" && !isClosed(row.cutoff));
    return `
        ${heading(t.services, "list")}
        <div>
            ${hasTime ? `<p class="pr-7 text-right text-stone-600">${t.cutoff}</p>` : ""}
            <ul class="divide-y divide-stoneborder">${rows.map((row) => serviceRow(row, view)).join("")}</ul>
        </div>
        ${updatedLine(rows, view)}`;
}

const webLink = (url, label, t) =>
    `<a href="${escapeHtml(url)}" data-key="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="${ROW_CLASS}"><span class="min-w-0 flex-1">${escapeHtml(label)}<span class="sr-only"> (${t.newTab})</span></span>${icon("out", "h-5 w-5")}</a>`;

function siteLabel(link, { f, state, t }) {
    if (link.kind === "service") return t.serviceAt(serviceLabel(state.service, state.lang), f.shortName);
    if (link.kind === "doctors") return t.doctors;
    return /hospital|medical center/i.test(f.name) ? t.hospitalSite : t.officialSite;
}

// How to book, and the pages to do it on
function bookingHtml(view) {
    const { f, state, t } = view;
    const booking = f.booking || {};
    const how = { call: t.byCall, walkin: t.byWalkin }[booking.method] || t.byUnknown;
    const site = resolveBookingLink(booking, state.service);
    const links = [
        site && webLink(site.url, siteLabel(site, view), t),
        booking.website && booking.website !== site?.url && webLink(booking.website, siteLabel({ kind: "website" }, view), t),
        booking.facebook && booking.facebook !== site?.url && webLink(booking.facebook, "Facebook", t),
    ].filter(Boolean);
    return `
        ${heading(t.booking, "calendar")}
        <p>${how}</p>
        ${links.length ? `<div class="divide-y divide-stoneborder border-t border-stoneborder">${links.join("")}</div>` : ""}`;
}

// Everything else, as one quiet list
function moreHtml({ f, facilities, state, isOneService, t }) {
    const row = (action, label) => `<button type="button" data-key="${action}" data-action="${action}" class="${ROW_CLASS}"><span class="min-w-0 flex-1">${escapeHtml(label)}</span>${chevron("h-4 w-4")}</button>`;
    const hasOthers = facilities.some((other) => other !== f && offers(other, state.service));
    return `
        <div class="-my-2 divide-y divide-stoneborder">
            ${isOneService && hasOthers ? row("places", t.otherPlaces(serviceLabel(state.service, state.lang))) : ""}
            ${isOneService ? row("all", t.allHere(f.shortName)) : ""}
            ${row("save", t.save)}
            ${f.id === state.trustedId ? row("trusted", planText(state.lang).trustChange) : ""}
        </div>`;
}

// In the order people ask: can I go, where is it, what do I bring, how do I book, and then the rest
const BODY_PARTS = { visit: visitHtml, others: otherPlacesHtml, place: placeHtml, bring: bringHtml, services: servicesHtml, booking: bookingHtml, more: moreHtml };
const PARTS = { header: headerHtml, ...BODY_PARTS, actions: actionsHtml };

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
    <header data-part="header" class="flex shrink-0 items-start justify-between gap-4 border-b border-stoneborder bg-white px-5 py-4 sm:px-6"></header>
    <div data-scroller class="flex min-h-0 flex-auto flex-col gap-3.5 overflow-y-auto overscroll-contain bg-paper p-3.5 sm:p-5">
        ${Object.keys(BODY_PARTS).map((name) => `<section data-part="${name}" class="shrink-0 space-y-3.5 rounded-2xl border border-stoneborder bg-white p-4 empty:hidden sm:p-5"></section>`).join("")}
    </div>
    <footer data-part="actions" class="shrink-0 border-t border-stoneborder bg-white px-3.5 py-3 sm:px-5"></footer>`;

// dialog is an empty <dialog aria-labelledby="details-title">. The callbacks get a facility id, and the one service
// shown here or null. onShowPlaces gets only the service. onPlan and onChangeTrusted get nothing.
export function createFacilityDetails(dialog, { getState, getFacilities, onDirections, onShowOther, onShowPlaces, onSave, onPlan, onChangeTrusted }) {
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
        plan() {
            dialog.close();
            onPlan();
        },
        trusted() {
            dialog.close();
            onChangeTrusted();
        },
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
