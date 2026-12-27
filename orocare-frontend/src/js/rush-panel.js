// "In a Rush": share a location, choose one or more services, and see the places that are Not Busy now, nearest first.
// With several services, a place opens in "Plan My Visit" with everything filled in.
// A full screen on phones, a window on larger screens, like the details panel it can open.
import { nowMinutes } from "./clock.js";
import { checkCutoff } from "./cutoff.js";
import { escapeHtml } from "./escape-html.js";
import { finderText } from "./finder-text.js";
import { hasPoint, locate } from "./geo.js";
import { callTarget, closeButton, hasAnswer, liveNotice, offeredServices, offers, oldLine, serviceLabel, SERVICES, stateTag, timeBox, updatedLine, whereLine } from "./patientView.js";
import { planText } from "./plan-text.js";
import { SELECTED_MARK } from "./plan-view.js";
import { rushPlaces } from "./recommend.js";
import { serviceArt } from "./service-art.js";
import { doctorToday } from "./service-status.js";

// Bisaya and Filipino are drafts for a native speaker to check.
const TEXT = {
    en: {
        open: "In a Rush", close: "Close", intro: "See the nearest places that are Not Busy right now.",
        emergency: "Is this an emergency? Do not wait.", er: "Emergency help",
        place: "Share your location", share: "Use my location", locating: "Finding your location...", ready: "We have your location.", again: "Update",
        why: "We need it to find the nearest place. OroCare does not save it.",
        denied: "Location is turned off for this site. Turn it on in your browser settings, then try again.", unavailable: "We could not find your location. Try again.",
        need: "What do you need?", needHint: "Choose one or more.", first: "Share your location first, then the places show here.",
        found: (n) => `${n} Not Busy ${n === 1 ? "place" : "places"}, nearest first`,
        none: (what) => `No place was updated as Not Busy for ${what} in the last hour.`, noneAll: "No place can do any of these services today.", all: "See all places",
        places: (n) => `${n} ${n === 1 ? "place" : "places"}, nearest first`,
        fallback: {
            earlier: () => "No place was updated as Not Busy in the last hour. These were Not Busy earlier. Call before you go.",
            mostly: (n) => `No place is Not Busy for all of these right now. You can choose fewer services, or pick from these places. They offer all of them, and ${n === 2 ? "one is" : "most are"} Not Busy.`,
            offered: () => "The places that offer all of these are busy, not confirmed or not updated in the last hour. You can choose fewer services, or pick from these places.",
            partly: () => "No place can do all of these today. You can choose fewer services, or pick from these places. They can do the most of them.",
        },
        notOffered: "Not offered here:", notToday: "Not possible today:",
        call: "Call",
    },
    bis: {
        open: "Nagdali", close: "Isira", intro: "Tan-awa ang pinakaduol nga mga lugar nga dili busy karon.",
        emergency: "Emergency ba kini? Ayaw paghulat.", er: "Tabang sa emergency",
        place: "Ipaambit ang imong lokasyon", share: "Gamita ang akong lokasyon", locating: "Gipangita ang imong lokasyon...", ready: "Naa na namo ang imong lokasyon.", again: "I-update",
        why: "Kinahanglan kini aron makit-an ang pinakaduol nga lugar. Dili kini i-save sa OroCare.",
        denied: "Wala gitugotan ang lokasyon para ani nga site. I-on kini sa settings sa imong browser, unya sulayi pag-usab.", unavailable: "Wala namo makit-i ang imong lokasyon. Sulayi pag-usab.",
        need: "Unsa ang imong kinahanglan?", needHint: "Pagpili og usa o daghan pa.", first: "Ipaambit una ang imong lokasyon, unya mogawas dinhi ang mga lugar.",
        found: (n) => `${n} ka lugar nga dili busy, una ang pinakaduol`,
        none: (what) => `Walay lugar nga gi-update nga dili busy para sa ${what} sa miaging oras.`, noneAll: "Walay lugar nga makahimo ani nga mga serbisyo karon.", all: "Tan-awa ang tanang lugar",
        places: (n) => `${n} ka lugar, una ang pinakaduol`,
        fallback: {
            earlier: () => "Walay lugar nga gi-update nga dili busy sa miaging oras. Kini sila dili busy ganina. Tawag una sa dili pa ka molakaw.",
            mostly: (n) => `Walay lugar nga dili busy para sa tanan ani karon. Pwede ka mopili og mas gamay nga serbisyo, o mopili ani nga mga lugar. Naa nila ang tanan, ug ${n === 2 ? "usa ang" : "kadaghanan"} dili busy.`,
            offered: () => "Busy, wala pa makumpirma o wala ma-update sa miaging oras ang mga lugar nga naay tanan ani. Pwede ka mopili og mas gamay nga serbisyo, o mopili ani nga mga lugar.",
            partly: () => "Walay lugar nga makahimo sa tanan ani karon. Pwede ka mopili og mas gamay nga serbisyo, o mopili ani nga mga lugar. Sila ang makahimo sa pinakadaghan.",
        },
        notOffered: "Wala diri:", notToday: "Dili mahimo karon:",
        call: "Tawag",
    },
    fil: {
        open: "Nagmamadali", close: "Isara", intro: "Tingnan ang mga pinakamalapit na lugar na hindi busy ngayon.",
        emergency: "Emergency ba ito? Huwag nang maghintay.", er: "Tulong sa emergency",
        place: "Ibahagi ang iyong lokasyon", share: "Gamitin ang lokasyon ko", locating: "Hinahanap ang iyong lokasyon...", ready: "Nakuha na namin ang iyong lokasyon.", again: "I-update",
        why: "Kailangan ito para mahanap ang pinakamalapit na lugar. Hindi ito sine-save ng OroCare.",
        denied: "Hindi pinayagan ang lokasyon para sa site na ito. I-on ito sa settings ng iyong browser, saka subukan ulit.", unavailable: "Hindi namin mahanap ang iyong lokasyon. Subukan ulit.",
        need: "Ano ang kailangan mo?", needHint: "Pumili ng isa o higit pa.", first: "Ibahagi muna ang iyong lokasyon, saka lalabas dito ang mga lugar.",
        found: (n) => `${n} lugar na hindi busy, una ang pinakamalapit`,
        none: (what) => `Walang lugar na na-update bilang hindi busy para sa ${what} sa nakaraang oras.`, noneAll: "Walang lugar na makakagawa ng mga serbisyong ito ngayon.", all: "Tingnan ang lahat ng lugar",
        places: (n) => `${n} lugar, una ang pinakamalapit`,
        fallback: {
            earlier: () => "Walang lugar na na-update bilang hindi busy sa nakaraang oras. Hindi busy ang mga ito kanina. Tumawag muna bago pumunta.",
            mostly: (n) => `Walang lugar na hindi busy para sa lahat ng ito ngayon. Pwede kang pumili ng mas kaunting serbisyo, o pumili sa mga lugar na ito. Mayroon sila ng lahat, at ${n === 2 ? "isa ang" : "karamihan ay"} hindi busy.`,
            offered: () => "Busy, hindi pa kumpirmado o hindi na-update sa nakaraang oras ang mga lugar na may lahat ng ito. Pwede kang pumili ng mas kaunting serbisyo, o pumili sa mga lugar na ito.",
            partly: () => "Walang lugar na makakagawa ng lahat ng ito ngayon. Pwede kang pumili ng mas kaunting serbisyo, o pumili sa mga lugar na ito. Sila ang makakagawa ng pinakamarami.",
        },
        notOffered: "Wala rito:", notToday: "Hindi pwede ngayon:",
        call: "Tawagan",
    },
};

const textFor = (lang) => TEXT[lang] || TEXT.en;
export const rushLabel = (lang) => textFor(lang).open;

const step = (n, text) => `<h3 class="flex items-center gap-3 font-serif text-xl font-semibold leading-tight text-pine"><span aria-hidden="true" class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pine text-base text-white">${n}</span>${text}</h3>`;

function placeHtml({ state, status, t }) {
    const isLocating = status === "locating";
    const error = isLocating ? "" : t[status];
    const isReady = hasPoint(state.origin);
    const button = (words, look) => `<button type="button" data-key="locate" data-action="locate" aria-disabled="${isLocating}" class="${look} aria-disabled:opacity-60">${isLocating ? t.locating : words}</button>`;
    return `
        ${step(1, t.place)}
        ${isReady ? `<div class="flex items-center justify-between gap-3"><p>${t.ready}</p>${button(t.again, "btn-quiet shrink-0")}</div>` : button(t.share, "btn btn-main min-h-[52px] w-full")}
        ${error ? `<p role="alert" class="font-semibold text-[#B3261E]">${error}</p>` : ""}
        ${isReady ? "" : `<p class="text-[15px] text-stone-600">${t.why}</p>`}`;
}

function needHtml({ state, services, t }) {
    return `
        ${step(2, t.need)}
        <p class="!mt-2 text-stone-600">${t.needHint}</p>
        <div role="group" aria-label="${t.need}" class="tiles">${SERVICES.map((key) => `
            <button type="button" data-key="need-${key}" data-action="need" data-need="${key}" aria-pressed="${services.includes(key)}" class="tile group relative">${serviceArt(key)}<span class="max-w-full">${serviceLabel(key, state.lang)}</span>${SELECTED_MARK}</button>`).join("")}
        </div>`;
}

// One chosen service: how busy it is, and the time that matters most
function oneService(f, view) {
    const { state, services: [service] } = view;
    const [row] = offeredServices(f, service);
    return `
        <div class="mt-3">${stateTag(row, state.lang)}</div>
        <div class="place-time mt-4 sm:!mt-4 sm:!flex sm:!max-w-none sm:!text-left">${timeBox(f, row, { ...state, service })}</div>`;
}

// Several: one line each, then what this place cannot do
function manyServices(f, missing, { state, services, t }) {
    const x = finderText(state.lang);
    const names = (list) => escapeHtml(list.map(({ key }) => serviceLabel(key, state.lang)).join(", "));
    const isMissing = (key) => missing.some((other) => other.key === key);
    const lines = [[t.notOffered, missing.filter(({ isOffered }) => !isOffered)], [t.notToday, missing.filter(({ isOffered }) => isOffered)]];
    return `
        ${doctorToday(f) === false ? `<p class="mt-3 font-semibold text-[#B3261E]">${planText(state.lang).note.noDoctor()}</p>` : ""}
        <ul class="mt-3 divide-y divide-stoneborder border-y border-stoneborder">${services.filter((key) => !isMissing(key)).map((key) => {
        const [row] = offeredServices(f, key);
        const { status, left } = checkCutoff(row.cutoff, nowMinutes());
        return `
            <li class="flex items-center justify-between gap-3 py-2.5">
                <div class="min-w-0"><p class="font-semibold leading-snug">${serviceLabel(key, state.lang)}</p><div class="mt-0.5">${stateTag(row, state.lang)}</div></div>
                ${status === "open" || status === "soon" ? `<p class="shrink-0 text-right text-[15px] text-stone-600">${x.cutoff}<b class="block font-semibold tabular-nums text-ink">${escapeHtml(row.cutoff)}</b>${status === "soon" ? `<span class="block font-semibold text-[#8F5200]">${x.left(left)}</span>` : ""}</p>` : ""}
            </li>`;
    }).join("")}
        </ul>
        <div class="mt-2.5 empty:hidden">${oldLine(services.filter((key) => !isMissing(key)).map((key) => offeredServices(f, key)[0]), state.lang)}</div>
        ${services.some((key) => !isMissing(key) && checkCutoff(offeredServices(f, key)[0].cutoff, nowMinutes()).status === "soon") ? `<p class="mt-2.5 text-[15px] text-stone-600">${x.checkMap}</p>` : ""}
        ${lines.filter(([, list]) => list.length).map(([words, list]) => `<p class="mt-2.5 text-[#B3261E]"><b class="font-semibold">${words}</b> ${names(list)}</p>`).join("")}`;
}

// The row's own ids let the details panel find its button again after a refresh
function rowHtml({ facility: f, missing }, i, view) {
    const { state, services, t } = view;
    const x = finderText(state.lang);
    const isOne = services.length === 1;
    const target = callTarget(f);
    const id = escapeHtml(f.id);
    const label = (words) => `aria-label="${escapeHtml(`${words}: ${f.name}`)}"`;
    const plan = planText(state.lang).open;
    return `
        <li class="place">
            <div class="place-body">
                <div class="flex items-start gap-3">
                    <span aria-hidden="true" class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pine-light font-serif font-semibold text-pine">${i + 1}</span>
                    <div class="min-w-0">
                        <h4 class="place-name">${escapeHtml(f.name)}</h4>
                        <p class="mt-1 text-[15px] text-stone-600">${whereLine(f, state)}</p>
                        ${updatedLine(services.filter((key) => !missing.some((other) => other.key === key)).map((key) => offeredServices(f, key)[0]), state.lang)}
                    </div>
                </div>
                ${isOne ? oneService(f, view) : manyServices(f, missing, view)}
                ${isOne ? "" : `<button type="button" data-key="plan-${id}" data-action="plan" data-id="${id}" ${label(plan)} class="btn btn-main mt-4 min-h-[48px] w-full">${plan}</button>`}
                <div class="place-acts ${isOne ? "" : `!mt-2.5 ${target ? "!grid-cols-2" : "!grid-cols-1"}`}">
                    <button type="button" id="rush-go-${id}" data-key="go-${id}" data-action="directions" data-id="${id}" ${label(x.directions)} class="btn ${isOne ? "btn-main" : ""}">${x.directions}</button>
                    ${target ? `<a href="tel:${escapeHtml(target.tel)}" data-key="call-${id}" ${label(`${t.call} ${target.name || ""}`.trim())} class="btn">${t.call}</a>` : ""}
                    ${isOne ? `<button type="button" id="rush-more-${id}" data-key="more-${id}" data-action="details" data-id="${id}" ${label(x.details)} aria-haspopup="dialog" class="btn">${x.details}</button>` : ""}
                </div>
            </div>
        </li>`;
}

function listHtml(view) {
    const { state, services, found: { kind, places }, t } = view;
    if (!services.length) return "";
    if (!hasPoint(state.origin)) return `<p role="status" class="font-medium">${t.first}</p>`;
    if (!hasAnswer(state)) return `<p role="status" class="font-semibold text-[#8F5200]">${liveNotice(state)}</p>`;
    const notice = liveNotice(state) ? `<p class="font-semibold text-[#8F5200]">${liveNotice(state)}</p>` : "";
    if (kind === "none") return `
        ${notice}
        <p role="status" class="font-medium">${escapeHtml(services.length === 1 ? t.none(serviceLabel(services[0], state.lang)) : t.noneAll)}</p>
        <button type="button" data-key="all" data-action="all" class="btn w-full">${t.all}</button>`;
    return `
        ${notice}
        ${kind === "calm" ? "" : `<p role="status" class="rounded-2xl bg-oro-light p-4">${t.fallback[kind](services.length)}</p>`}
        <h3 ${kind === "calm" ? 'role="status"' : ""} class="font-serif text-xl font-semibold leading-tight text-pine">${kind === "calm" ? t.found(places.length) : t.places(places.length)}</h3>
        <ol class="space-y-4">${places.map((place, index) => rowHtml(place, index, view)).join("")}</ol>`;
}

const headerHtml = ({ t }) => `
    <div class="min-w-0">
        <h2 id="rush-title" data-key="title" tabindex="-1">${t.open}</h2>
        <p>${t.intro}</p>
    </div>
    ${closeButton(t.close)}`;

// The name sounds like an emergency, so the way to real emergency help comes first
const emergencyHtml = ({ t }) => `
    <p class="min-w-0 font-semibold">${t.emergency}</p>
    <button type="button" data-key="er" data-action="er" class="btn-er shrink-0">${t.er}</button>`;

const PARTS = { header: headerHtml, emergency: emergencyHtml, place: placeHtml, need: needHtml, list: listHtml };
const CARD = "shrink-0 space-y-4 rounded-2xl border border-stoneborder bg-white p-4 sm:p-5";
const SHELL = `
    <header data-part="header" class="panel-top"></header>
    <div data-scroller class="flex min-h-0 flex-auto flex-col gap-3.5 overflow-y-auto overscroll-contain bg-paper px-3.5 py-4 sm:px-5 sm:py-5">
        <div data-part="emergency" class="flex shrink-0 items-center justify-between gap-3 rounded-2xl bg-[#FBE6E3] px-4 py-3"></div>
        <section data-part="place" class="${CARD}"></section>
        <section data-part="need" class="${CARD}"></section>
        <section data-part="list" class="shrink-0 scroll-mt-4 space-y-4 px-0.5 pt-2 empty:hidden"></section>
    </div>`;

// dialog is an empty <dialog aria-labelledby="rush-title">. onOrigin(origin) must save it to state.origin and refresh.
export function createRushPanel(dialog, { getState, getFacilities, onOrigin, onDirections, onDetails, onPlan, onEmergency, onAll }) {
    let services = []; // in the order of the tiles
    let status = ""; // "locating", "denied", "unavailable" or ""
    let drawn = {}; // the HTML now on screen, by part

    dialog.className = "w-full h-dvh max-w-none max-h-none m-0 p-0 overflow-hidden bg-white text-ink text-base open:flex open:flex-col sm:m-auto sm:h-auto sm:w-[620px] sm:max-w-[calc(100%-3rem)] sm:max-h-[88vh] sm:rounded-[18px] backdrop:bg-[#0C2A22]/60";

    const keyed = (key) => [...dialog.querySelectorAll("[data-key]")].find((element) => element.dataset.key === key);

    // Replaces only the parts that changed, so a tap or a screen reader is not interrupted every minute
    function draw() {
        const state = getState();
        const found = hasAnswer(state) ? rushPlaces(getFacilities(), services, state.origin, nowMinutes(), offers) : { kind: "none", places: [] };
        const view = { state, services, status, found, t: textFor(state.lang) };
        const focusKey = dialog.contains(document.activeElement) ? document.activeElement.dataset.key : null;
        for (const [name, build] of Object.entries(PARTS)) {
            const html = build(view).trim();
            if (html !== drawn[name]) dialog.querySelector(`[data-part="${name}"]`).innerHTML = drawn[name] = html;
        }
        if (focusKey && !dialog.contains(document.activeElement)) (keyed(focusKey) || keyed("title")).focus({ preventScroll: true });
    }

    function showList() {
        if (!services.length || !hasPoint(getState().origin)) return;
        const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        dialog.querySelector('[data-part="list"]').scrollIntoView({ behavior: isCalm ? "auto" : "smooth", block: "start" });
    }

    async function askLocation() {
        if (status === "locating") return;
        status = "locating";
        draw();
        let origin = null;
        try {
            origin = { ...(await locate()), kind: "gps" };
            status = "";
        } catch (error) {
            status = error.code === "denied" ? "denied" : "unavailable";
        }
        if (origin) onOrigin(origin); // also draws this panel again
        if (!dialog.open) return;
        draw();
        if (origin) showList();
    }

    const actions = {
        close: () => dialog.close(),
        er: onEmergency,
        locate: askLocation,
        need(button) {
            const { need } = button.dataset;
            services = SERVICES.filter((key) => (key === need) !== services.includes(key));
            draw(); // stays here, so the next service can be chosen
        },
        plan(button) {
            dialog.close();
            onPlan(button.dataset.id, [...services]);
        },
        directions: (button) => onDirections(button.dataset.id),
        details: (button) => onDetails(button.dataset.id, services[0]),
        all() {
            dialog.close();
            onAll(services.length === 1 ? services[0] : "all");
        },
    };

    dialog.addEventListener("click", (e) => {
        // The content covers the whole panel, so a click on the dialog itself is a click on the backdrop
        if (e.target === dialog) return dialog.close();
        const button = e.target.closest("[data-action]");
        if (!button) return;
        button.focus({ preventScroll: true }); // Safari does not focus a button that is tapped
        actions[button.dataset.action](button);
    });

    return {
        // isReturn: back from "Plan My Visit", so the choices and the list are still there
        open({ isReturn = false } = {}) {
            if (status !== "locating") status = "";
            if (!isReturn) services = [];
            drawn = {};
            dialog.innerHTML = SHELL;
            draw();
            dialog.showModal();
            keyed("title").focus({ preventScroll: true });
            if (isReturn) showList();
        },
        refresh() {
            if (dialog.open) draw();
        },
        close: () => dialog.close(),
    };
}