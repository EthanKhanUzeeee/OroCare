// The details panel of one facility: a full screen on phones, a window on larger screens.
// Three tabs: the services today, the doctors, and what is needed for the visit (location, booking, saving the place).
// Call and Directions stay at the bottom on every tab.
import { nowMinutes } from "./clock.js";
import { checkCutoff } from "./cutoff.js";
import { escapeHtml } from "./escape-html.js";
import { finderText } from "./finder-text.js";
import { bringFor, callTarget, chevron, chosenServices, closeButton, hiddenToday, liveNotice, offeredServices, oldLine, serviceLabel, stateTag, updatedLine } from "./patientView.js";
import { planText } from "./plan-text.js";
import { ICONS as TAB_ICONS, initials } from "./desk-tabs.js";
import { serviceArt } from "./service-art.js";
import { doctorsOf, doctorToday } from "./service-status.js";
import { isHealthCenter } from "./trusted-place.js";

// Bisaya and Filipino are drafts for a native speaker to check.
export const TEXT = {
    en: {
        tabs: ["Services", "Doctors", "Visit Info"], location: "Location",
        available: "Available Services", noneOpen: "No services available right now.", before: "Walk in before",
        state: { in: "Available", break: "On a Break", out: "Not In", none: "Not Confirmed" },
        count: (n, all) => `${n} of ${all} available`, serviceOff: "Not Available", placeholder: "Sample names, not real doctors.", noneListed: "No doctors are listed for this service.",
        noList: { yes: "A doctor is in today.", no: "No doctor today.", unknown: "The facility has not confirmed its doctors today. Call to ask." },
        close: "Close", isPublic: "Public", fees: "Private, fees apply",
        noDoctor: "No doctor today",
        call: "Call", callOther: "Call",

        booking: "Booking",
        byCall: "Call to arrange a visit.", byWalkin: "Walk in at the outpatient desk (OPD).", byUnknown: "Booking details not confirmed yet.", noNumber: "No confirmed number.",
        serviceAt: (service, name) => `${service} at ${name}`, doctors: "Find a doctor", hospitalSite: "Visit hospital website", officialSite: "Visit official website", newTab: "opens in a new tab",
        er: "Emergency room open 24/7",
        waiting: "Not Confirmed Yet", waitingHelp: "These may change anytime today. Call before you go.",
        closed: "Closed", wasOpen: (time) => `Available earlier today. Walk-ins ended at ${time}.`, ended: (time) => `Walk-ins ended at ${time}.`,
        off: "Not Available", why: "Reason", noReason: "No reason given. Call the facility to ask.",
    },
    bis: {
        tabs: ["Serbisyo", "Doktor", "Pagbisita"], location: "Lokasyon",
        available: "Available nga Serbisyo", noneOpen: "Walay available nga serbisyo karon.", before: "Adto sa wala pa ang",
        state: { in: "Available", break: "Nagpahulay", out: "Wala Diri", none: "Wala Pa Makumpirma" },
        count: (n, all) => `${n} sa ${all} ang available`, serviceOff: "Dili Available", placeholder: "Sampol nga mga ngalan, dili tinuod nga doktor.", noneListed: "Walay doktor nga nalista alang niini nga serbisyo.",
        noList: { yes: "Naay doktor karon.", no: "Walay doktor karon.", unknown: "Wala pa makumpirma sa pasilidad ang mga doktor karon. Tawag aron mangutana." },
        close: "Isira", isPublic: "Publiko", fees: "Pribado, adunay bayad",
        noDoctor: "Walay doktor karon",
        call: "Tawag", callOther: "Tawag sa",

        booking: "Pag-book",
        byCall: "Tawag aron magpa-iskedyul og bisita.", byWalkin: "Adto diretso sa outpatient desk (OPD).", byUnknown: "Wala pa makumpirma kung unsaon pag-book.", noNumber: "Walay kumpirmadong numero.",
        serviceAt: (service, name) => `${service} sa ${name}`, doctors: "Pangita og doktor", hospitalSite: "Adto sa website sa ospital", officialSite: "Adto sa opisyal nga website", newTab: "moabli sa bag-ong tab",
        er: "Bukas ang ER 24/7",
        waiting: "Wala Pa Makumpirma", waitingHelp: "Mahimong mausab kini bisan unsang orasa karon. Tawag una sa dili pa ka molakaw.",
        closed: "Sirado Na", wasOpen: (time) => `Available kini ganina. Natapos ang walk-in sa ${time}.`, ended: (time) => `Natapos ang walk-in sa ${time}.`,
        off: "Dili Available", why: "Hinungdan", noReason: "Walay gihatag nga hinungdan. Tawag sa pasilidad aron mangutana.",
    },
    fil: {
        tabs: ["Serbisyo", "Doktor", "Pagbisita"], location: "Lokasyon",
        available: "Mga Available na Serbisyo", noneOpen: "Walang available na serbisyo ngayon.", before: "Pumunta bago ang",
        state: { in: "Available", break: "Nakapahinga", out: "Wala Rito", none: "Hindi Pa Kumpirmado" },
        count: (n, all) => `${n} sa ${all} ang available`, serviceOff: "Hindi Available", placeholder: "Mga sample na pangalan, hindi totoong doktor.", noneListed: "Walang doktor na nakalista para sa serbisyong ito.",
        noList: { yes: "May doktor ngayon.", no: "Walang doktor ngayon.", unknown: "Hindi pa kinukumpirma ng pasilidad ang mga doktor ngayon. Tumawag para magtanong." },
        close: "Isara", isPublic: "Pampubliko", fees: "Pribado, may bayad",
        noDoctor: "Walang doktor ngayon",
        call: "Tawagan", callOther: "Tawagan ang",

        booking: "Pag-book",
        byCall: "Tumawag para mag-iskedyul ng pagbisita.", byWalkin: "Pumunta nang direkta sa outpatient desk (OPD).", byUnknown: "Hindi pa kumpirmado kung paano mag-book.", noNumber: "Walang kumpirmadong numero.",
        serviceAt: (service, name) => `${service} sa ${name}`, doctors: "Maghanap ng doktor", hospitalSite: "Bisitahin ang website ng ospital", officialSite: "Bisitahin ang opisyal na website", newTab: "magbubukas sa bagong tab",
        er: "Bukas ang ER 24/7",
        waiting: "Hindi Pa Kumpirmado", waitingHelp: "Maaari itong magbago anumang oras ngayon. Tumawag muna bago pumunta.",
        closed: "Sarado Na", wasOpen: (time) => `Available ito kanina. Natapos ang walk-in nang ${time}.`, ended: (time) => `Natapos ang walk-in nang ${time}.`,
        off: "Hindi Available", why: "Dahilan", noReason: "Walang ibinigay na dahilan. Tumawag sa pasilidad para magtanong.",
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
    clock: '<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />',
    door: '<rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" />',
    off: '<circle cx="12" cy="12" r="9" /><path d="m6 6 12 12" />',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500" />',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />',
};
export const icon = (name, look = "") => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5 shrink-0 ${look}">${ICONS[name]}</svg>`;
const iconBox = (name) => `<span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-pine-light text-pine">${icon(name)}</span>`;
const heading = (text, name = "") => `<h3 class="flex items-center gap-3 font-serif text-xl font-semibold leading-tight text-pine">${name ? iconBox(name) : ""}${escapeHtml(text)}</h3>`;

// A card is redrawn while a panel is open, so the button that opened the panel may have been replaced by a new copy
export const currentCopy = (element) => (element?.isConnected ? element : document.getElementById(element?.id || "-"));

function headerHtml({ f, t }) {
    return `
        <div class="min-w-0">
            <h2 id="details-title" data-key="title" tabindex="-1">${escapeHtml(f.name)}</h2>
            <p>${escapeHtml(`${f.type === "Private" ? t.fees : t.isPublic} · ${f.barangay}`)}</p>
        </div>
        ${closeButton(t.close)}`;
}

// Always in view under the cards. The saved place also has "Plan My Visit" when several services are chosen. It is then the main button.
function actionsHtml({ f, state, t, x }) {
    const target = callTarget(f);
    // "Plan My Visit" is for several services, so it needs two or more chosen ones, like on the main page
    const canPlan = f.id === state.trustedId && chosenServices(state).length > 1;
    // The number can belong to another office. Only the label for screen readers says so.
    const who = target?.name ? `${t.callOther} ${target.name}` : t.call;
    return `
        ${canPlan ? `<button type="button" data-key="plan" data-action="plan" class="btn btn-main min-h-[52px] basis-full">${planText(state.lang).open}</button>` : ""}
        ${target ? `<a href="tel:${escapeHtml(target.tel)}" data-key="call" aria-label="${escapeHtml(`${who}, ${target.phone}`)}" class="btn ${canPlan ? "" : "btn-main"} min-h-[52px] flex-1 px-2">${icon("phone", "max-[359px]:hidden")}<span class="whitespace-nowrap tabular-nums">${escapeHtml(target.phone)}</span></a>` : ""}
        <button type="button" data-key="directions" data-action="directions" class="btn min-h-[52px] flex-1 px-2">${icon("pin", "max-[359px]:hidden")}${x.directions}</button>`;
}

// What everyone should read first: the connection, a service this place does not have, no doctor, and the staff's advisory
function visitHtml({ f, state, missing, t }) {
    const isLive = hasAnswer(state);
    const notice = liveNotice(state);
    return `
        ${missing.map((key) => `<p class="font-semibold text-[#B3261E]">${planText(state.lang).note.notOffered(serviceLabel(key, state.lang))}</p>`).join("")}
        ${notice ? `<p class="rounded-xl border-2 border-[#8F5200] px-4 py-3 font-semibold text-[#8F5200]">${escapeHtml(notice)}</p>` : ""}
        ${isLive && doctorToday(f) === false ? `<p class="font-semibold text-[#B3261E]">${t.noDoctor}</p>` : ""}
        ${isLive && f.note ? `<p class="flex items-start gap-3 rounded-xl bg-oro-light px-4 py-3">${icon("info", "mt-0.5 text-[#B0461E]")}<span class="min-w-0 break-words">${escapeHtml(f.note)}</span></p>` : ""}`;
}

// Every service here that is "waiting", "closed" or "off" (see hiddenToday in patientView.js), or null for the ones
// patients can still go to. The chosen services come first.
function servicesThatAre(kind, { f, state }) {
    if (!hasAnswer(state)) return [];
    const isChosen = (row) => chosenServices(state).includes(row.cat.key);
    return offeredServices(f, "all").filter((row) => hiddenToday(row) === kind).sort((a, b) => isChosen(b) - isChosen(a));
}
const openWhenChosen = (row, state) => (chosenServices(state).includes(row.cat.key) ? " open" : "");
export const LEVEL_BACK = { "Not Busy": "bg-[#E4F4EA]", Busy: "bg-[#FCF0DA]", "Very Busy": "bg-[#FBE6E3]" };

export function bringHtml(row, lang, look = "") {
    const bring = bringFor(row.cat.key, lang);
    return bring ? `
        <h3 class="font-semibold ${look}">${escapeHtml(bring.title)}</h3>
        <ul class="!mt-2 grid gap-x-5 gap-y-1.5 sm:grid-cols-2">${bring.items.map((item) => `<li class="flex items-start gap-2">${icon("check", "text-[#B0461E]")}<span class="min-w-0">${escapeHtml(item)}</span></li>`).join("")}</ul>
        <p class="text-[15px] text-stone-600">${escapeHtml(bring.confirm)}</p>` : "";
}

// Closed: the name, the crowd level and the cutoff. Open: when it was updated and what to bring.
function availableHtml(view) {
    const { state, t, x } = view;
    if (!hasAnswer(state)) return "";
    const rows = servicesThatAre(null, view);
    return `
        ${listHeading(t.available, "check", "text-[#17734A]")}
        ${rows.length ? "" : `<p class="!mt-2 text-stone-600">${t.noneOpen}</p>`}
        <ul class="!mt-3 space-y-2 empty:hidden">${rows.map((row) => {
            const { status, left } = checkCutoff(row.cutoff, nowMinutes());
            const isSoon = status === "soon";
            const time = status === "unknown" ? "" : `<span class="shrink-0 text-right text-sm leading-tight text-stone-700">${t.before}<b class="block text-base font-semibold tabular-nums ${isSoon ? "text-[#8F5200]" : "text-ink"}">${escapeHtml(row.cutoff)}</b></span>`;
            return `
            <li><details class="on-item ${LEVEL_BACK[row.crowd] ?? "bg-[#F1F4F3]"}"${openWhenChosen(row, state)}>
                <summary data-key="on-${row.cat.key}" class="off-row !gap-2.5"><span class="off-art">${serviceArt(row.cat.key)}</span><span class="min-w-0 flex-1"><span class="block font-semibold leading-tight">${escapeHtml(serviceLabel(row.cat.key, state.lang))}</span><span class="mt-0.5 block text-[15px]">${stateTag(row, state.lang)}</span></span>${time}${chevron("off-arrow h-5 w-5")}</summary>
                <div class="space-y-2.5 px-3.5 pb-4 pt-1">
                    ${isSoon ? `<p><b class="font-semibold text-[#8F5200]">${x.left(left)}</b> ${x.checkMap}</p>` : ""}
                    ${status === "unknown" ? `<p class="font-semibold">${x.ask}</p>` : ""}
                    ${updatedLine([row], state.lang)}${oldLine([row], state.lang)}${bringHtml(row, state.lang)}
                </div>
            </details></li>`;
        }).join("")}</ul>`;
}

const serviceName = (row, state) => `<span class="off-art">${serviceArt(row.cat.key)}</span><span class="min-w-0 flex-1 font-semibold">${escapeHtml(serviceLabel(row.cat.key, state.lang))}</span>`;
export const listHeading = (text, name, look) => `<h3 class="flex items-center gap-3 font-serif text-xl font-semibold leading-tight ${look}">${icon(name)}${text}</h3>`;

function waitingHtml(view) {
    const rows = servicesThatAre("waiting", view);
    if (!rows.length) return "";
    return `
        ${listHeading(view.t.waiting, "clock", "text-[#5A4392]")}
        <p class="!mt-1.5 text-[15px] text-stone-600">${view.t.waitingHelp}</p>
        <ul class="!mt-3 grid gap-2 sm:grid-cols-2">${rows.map((row) => `<li class="off-row bg-[#F3F0FB]">${serviceName(row, view.state)}</li>`).join("")}</ul>`;
}

// Past the walk-in cutoff. Only a service that staff confirmed today is said to have been available.
function closedHtml(view) {
    const rows = servicesThatAre("closed", view);
    if (!rows.length) return "";
    const { t, state } = view;
    return `
        ${listHeading(t.closed, "door", "text-[#8F5200]")}
        <ul class="!mt-3 space-y-2">${rows.map((row) => {
            const name = serviceLabel(row.cat.key, state.lang);
            const text = (row.today === "confirmed" ? t.wasOpen : t.ended)(row.cutoff);
            return `<li class="off-row bg-[#FBF5EA]"><span class="off-art">${serviceArt(row.cat.key)}</span><span class="min-w-0 flex-1"><span class="block font-semibold">${escapeHtml(name)}</span><span class="block text-[15px] leading-snug text-stone-700">${escapeHtml(text)}</span></span></li>`;
        }).join("")}</ul>`;
}

// Each one opens to show the reason. The browser's own <details> does the opening.
function offHtml(view) {
    const rows = servicesThatAre("off", view);
    if (!rows.length) return "";
    const { t, state } = view;
    return `
        ${listHeading(t.off, "off", "text-stone-700")}
        <ul class="!mt-3 space-y-2">${rows.map((row) => `
            <li><details class="off-item"${openWhenChosen(row, state)}>
                <summary data-key="off-${row.cat.key}" class="off-row">${serviceName(row, state)}${chevron("off-arrow h-5 w-5")}</summary>
                <p class="px-3.5 pb-3.5 pt-1 break-words">${row.reason ? `<span class="font-semibold">${t.why}:</span> ${escapeHtml(row.reason)}` : t.noReason}</p>
            </details></li>`).join("")}</ul>`;
}

/* The Doctors tab */

export const byState = (a, b) => STATE_ORDER.indexOf(a.state) - STATE_ORDER.indexOf(b.state);
const STATE_ORDER = ["in", "break", null, "out"];

// A doctor who is not in is pale. The words say it too, so color is never the only sign.
export function doctorHtml({ name, specialty, state, note }, isOff, t) {
    const look = isOff ? "is-out" : { in: "is-in", break: "is-break", out: "is-out" }[state] ?? "is-unset";
    return `
        <li class="doc ${look}">
            <span aria-hidden="true" class="doc-face">${escapeHtml(initials(name))}</span>
            <span class="min-w-0 flex-1">
                <span class="doc-name">${escapeHtml(name)}</span>
                ${specialty ? `<span class="block text-[15px] leading-snug text-stone-600">${escapeHtml(specialty)}</span>` : ""}
            </span>
            ${isOff ? "" : `<span class="doc-state">${t.state[state ?? "none"]}</span>`}
            ${note && !isOff ? `<span class="doc-note">${icon("clock", "!h-4 !w-4")}<span class="min-w-0 break-words">${escapeHtml(note)}</span></span>` : ""}
        </li>`;
}

// One box for each service. The ones patients can go to come first, and a service that is off or closed is gray as a whole.
function doctorsHtml({ f, state, t }) {
    const notice = liveNotice(state);
    if (!hasAnswer(state)) return `<p class="font-semibold text-[#8F5200]">${escapeHtml(notice)}</p>`;
    const services = offeredServices(f, "all").map((row) => ({ row, kind: hiddenToday(row), doctors: doctorsOf(f, row.cat.key) })).filter(({ doctors }) => doctors.length);
    if (!services.length) return `<p>${t.noList[{ true: "yes", false: "no" }[doctorToday(f)] ?? "unknown"]}</p>`;
    const rank = ({ row, kind }) => (chosenServices(state).includes(row.cat.key) ? -1 : { waiting: 1, closed: 2, off: 3 }[kind] ?? 0);
    const boxes = services.sort((a, b) => rank(a) - rank(b)).map(({ row, kind, doctors }) => {
        const isOff = kind === "off" || kind === "closed";
        const free = doctors.filter((doctor) => doctor.state === "in").length;
        const label = kind === "off" ? t.serviceOff : kind === "closed" ? t.closed : t.count(free, doctors.length);
        const sorted = [...doctors].sort(byState);
        return `
            <section class="doc-box ${isOff ? "is-off" : ""}">
                <div class="flex items-center gap-3">
                    <span class="off-art">${serviceArt(row.cat.key)}</span>
                    <div class="min-w-0"><h3 class="font-serif text-lg font-semibold leading-tight">${escapeHtml(serviceLabel(row.cat.key, state.lang))}</h3><p class="text-[15px] text-stone-600">${label}</p></div>
                </div>
                <ul class="mt-2 divide-y divide-stoneborder/70">${sorted.map((doctor) => doctorHtml(doctor, isOff, t)).join("")}</ul>
            </section>`;
    });
    const isSample = services.some(({ doctors }) => doctors.some((doctor) => doctor.placeholder));
    return `${isSample ? `<p class="rounded-xl bg-oro-light px-4 py-2.5 text-[15px] font-semibold">${t.placeholder}</p>` : ""}${boxes.join("")}`;
}

/* The Visit Info tab */

function placeHtml({ f, t }) {
    return `
        ${heading(t.location, "pin")}
        <div>
            <p class="font-semibold leading-snug">${escapeHtml(f.landmark || f.barangay)}</p>
            ${f.landmark ? `<p class="mt-0.5 text-stone-600">${escapeHtml(f.barangay)}</p>` : ""}
            ${f.services.some((service) => /\bER\b/.test(service)) ? `<p class="mt-1.5">${t.er}</p>` : ""}
        </div>`;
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

// The star saves this place as "My hospital" and unsaves it again. The rest of the row saves too, or opens the list of places
// once this one is saved. saveNote says what just happened: "saved", "unsaved" or "failed".
function trustedHtml({ f, state, places, saveNote }) {
    const t = planText(state.lang);
    const kind = isHealthCenter(f) ? "center" : "hospital";
    const star = (text) => `<span aria-hidden="true" class="grid h-12 w-11 shrink-0 place-items-center text-[26px] leading-none text-oro">${text}</span>`;
    const said = { saved: t.trustSaved, unsaved: t.trustUnsaved, failed: t.trustFailed }[saveNote];
    const note = said ? `<p role="status" class="!mt-1 text-[15px] ${saveNote === "failed" ? "font-semibold text-[#B3261E]" : "text-stone-600"}">${said}</p>` : "";
    if (f.id === state.trustedId) return `
        <div class="-ml-2.5 flex items-center">
            <button type="button" data-key="trusted" data-action="unsave" aria-label="${escapeHtml(`${t.trustUnsave}: ${f.name}`)}" class="rounded-lg hover:bg-oro-light ${RING}">${star("★")}</button>
            <button type="button" data-key="trusted-change" data-action="trusted" aria-haspopup="dialog" class="${ROW_CLASS}"><span class="min-w-0">${t.trustChange[kind]}</span>${chevron("h-5 w-5")}</button>
        </div>${note}`;
    const other = places.find(({ id }) => id === state.trustedId);
    return `
        <button type="button" data-key="trusted" data-action="save" class="${ROW_CLASS} -ml-2.5 !justify-start !gap-0">${star("☆")}<span class="min-w-0">${t.trustSave[kind]}</span></button>${other ? `<p class="!mt-1 text-[15px] text-stone-600">${t.trustReplaces(escapeHtml(other.name))}</p>` : ""}${note}`;
}

// The cards of each tab. "doctors" draws its own boxes.
const TABS = {
    services: { visit: visitHtml, available: availableHtml, waiting: waitingHtml, off: offHtml, closed: closedHtml },
    doctors: { doctors: doctorsHtml },
    visit: { place: placeHtml, booking: bookingHtml, trusted: trustedHtml },
};
const TAB_KEYS = Object.keys(TABS);

const tabsHtml = ({ t }) => TAB_KEYS.map((key, i) => `<button type="button" role="tab" id="details-tab-${key}" data-key="tab-${key}" data-tab="${key}" aria-controls="details-panel-${key}" class="desk-tab">${TAB_ICONS[key] ?? icon("info")}<span>${t.tabs[i]}</span></button>`).join("");

const PARTS = { header: headerHtml, tabs: tabsHtml, ...TABS.services, ...TABS.doctors, ...TABS.visit, actions: actionsHtml };

// Everything the builders need for one facility. service = show only that one, whatever is chosen on the page.
function createView(f, pageState, service, more) {
    const state = service ? { ...pageState, service, services: [service] } : pageState;
    const chosen = state.service === "all" ? null : offeredServices(f, state.service)[0] ?? null;
    const missing = chosenServices(state).filter((key) => !offeredServices(f, key).length); // this place does not have these
    return {
        f, state, chosen, missing, ...more,
        t: TEXT[state.lang] || TEXT.en,
        x: finderText(state.lang),
    };
}

// The HTML of each part. A part with nothing to show is fully empty, so that empty:hidden also removes its gap.
// places is every facility. saveNote is "saved", "unsaved" or "failed" right after the star was pressed, else null.
export function buildDetails(f, state, service = null, { places = [], saveNote = null } = {}) {
    const view = createView(f, state, service, { places, saveNote });
    return Object.fromEntries(Object.entries(PARTS).map(([name, build]) => [name, build(view).trim()]));
}

const CARD_CLASS = "shrink-0 space-y-4 rounded-2xl border border-stoneborder bg-white p-4 empty:hidden sm:p-5";
const SHELL = `
    <header data-part="header" class="panel-top !pb-3"></header>
    <div class="shrink-0 bg-pine px-3.5 pb-3.5 sm:px-5"><div data-part="tabs" role="tablist" aria-labelledby="details-title" class="desk-tabs is-wide"></div></div>
    <div data-scroller class="min-h-0 flex-auto overflow-y-auto overscroll-contain bg-paper px-3.5 py-4 sm:h-[60vh] sm:px-5 sm:py-5">
        ${TAB_KEYS.map((key) => `<div role="tabpanel" id="details-panel-${key}" aria-labelledby="details-tab-${key}" class="space-y-3.5">${Object.keys(TABS[key]).map((name) => `<div data-part="${name}" class="${name === "doctors" ? "space-y-3.5" : CARD_CLASS}"></div>`).join("")}</div>`).join("")}
    </div>
    <footer data-part="actions" class="flex shrink-0 flex-wrap gap-3 border-t border-stoneborder px-3.5 py-3 sm:px-5"></footer>`;

// dialog is an empty <dialog aria-labelledby="details-title">. The callbacks get a facility id, and the one service
// shown first or null. onPlan and onChangeTrusted get nothing. onSaveTrusted(id) gets null to unsave, and returns false when it could not be saved.
export function createFacilityDetails(dialog, { getState, getFacilities, onDirections, onPlan, onSaveTrusted, onChangeTrusted }) {
    let openId = null;
    let openService = null;
    let saveNote = null;
    let tab = TAB_KEYS[0];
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
            if (html === drawn[name]) continue;
            const part = dialog.querySelector(`[data-part="${name}"]`);
            // A service the patient opened or closed stays that way when its status changes
            const wasOpen = new Map([...part.querySelectorAll("summary")].map((summary) => [summary.dataset.key, summary.parentElement.open]));
            part.innerHTML = html;
            part.querySelectorAll("summary").forEach((summary) => {
                if (wasOpen.has(summary.dataset.key)) summary.parentElement.open = wasOpen.get(summary.dataset.key);
            });
        }
        drawn = parts;
        drawTab();

        scroller.scrollTop = scrollTop;
        // The focused button was replaced, or is gone: go to its new copy, or else the title
        if (focusKey && !dialog.contains(document.activeElement)) (keyed(focusKey) || keyed("title")).focus({ preventScroll: true });
    }

    function drawTab() {
        dialog.querySelector("[role=tablist]").dataset.index = TAB_KEYS.indexOf(tab);
        TAB_KEYS.forEach((key) => {
            const button = keyed(`tab-${key}`);
            button.setAttribute("aria-selected", String(key === tab));
            button.tabIndex = key === tab ? 0 : -1;
            dialog.querySelector(`#details-panel-${key}`).hidden = key !== tab;
        });
    }

    function showTab(key) {
        if (key === tab) return;
        tab = key;
        drawTab();
        dialog.querySelector("[data-scroller]").scrollTop = 0;
    }

    function open(facilityId, service = null) {
        if (!getFacilities().some(({ id }) => id === facilityId)) return;
        if (!dialog.open) opener = document.activeElement;
        openId = facilityId;
        openService = service;
        saveNote = null;
        tab = TAB_KEYS[0];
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
        unsave() {
            saveNote = onSaveTrusted(null) ? "unsaved" : "failed";
            draw();
        },
        trusted() {
            saveNote = null;
            keyed("trusted-change").focus({ preventScroll: true }); // Safari does not focus a button that is tapped
            onChangeTrusted();
        },
    };

    dialog.addEventListener("click", (e) => {
        // The content covers the whole panel, so a click on the dialog itself is a click on the backdrop
        if (e.target === dialog) return dialog.close();
        const tabButton = e.target.closest("[data-tab]");
        if (tabButton) return showTab(tabButton.dataset.tab);
        const button = e.target.closest("[data-action]");
        if (!button) return;
        actions[button.dataset.action]();
    });

    dialog.addEventListener("keydown", (e) => {
        if (!e.target.matches("[role=tab]")) return;
        const at = TAB_KEYS.indexOf(tab);
        const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: TAB_KEYS.length - 1 }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        showTab(TAB_KEYS.at(next % TAB_KEYS.length));
        keyed(`tab-${tab}`).focus();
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