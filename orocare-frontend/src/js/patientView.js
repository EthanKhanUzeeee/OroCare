import { DEMO_CLOCK, nowMinutes } from "./clock.js";
import { checkTrip, formatTime, leaveBy, MAX_TRIP_MINUTES, parseTripMinutes } from "./cutoff.js";
import { escapeHtml } from "./escape-html.js";
import { finderText } from "./finder-text.js";
import { distanceKm, formatKm, hasPoint } from "./geo.js";
import { bindLocation, buildLocation, refreshLocation } from "./nearby-section.js";
import { matchPhrase } from "./phrase-search.js";
import { planText } from "./plan-text.js";
import { orderPlaces, recommend, tripMinutes } from "./recommend.js";
import { serviceArt } from "./service-art.js";
import { doctorToday, manilaDate, manilaTime, realNow, serviceStatus, updatedAt, updatedText } from "./service-status.js";

const SERVICE_CATEGORIES = [
    {
        key: "all",
        labels: { en: "Show all facilities", bis: "Ipakita tanang pasilidad", fil: "Ipakita lahat ng pasilidad" },
        matches: [],
    },
    {
        key: "consultation",
        labels: { en: "General Consultation", bis: "Konsulta", fil: "Konsultasyon" },
        matches: ["outpatient", "general checkup", "internal med"],
    },
    {
        key: "prenatal",
        labels: { en: "Prenatal Care", bis: "Prenatal (mabdos)", fil: "Prenatal (buntis)" },
        matches: ["prenatal", "maternity", "ob-gyn"],
    },
    {
        key: "vaccination",
        labels: { en: "Child Vaccination", bis: "Bakuna sa bata", fil: "Bakuna sa bata" },
        matches: ["vaccination", "immunization"],
    },
    {
        key: "dental",
        labels: { en: "Dental", bis: "Ngipon (Dental)", fil: "Ngipin (Dental)" },
        matches: ["dental"],
    },
    {
        key: "refill",
        labels: { en: "Medicine Refill", bis: "Refill sa tambal", fil: "Refill ng gamot" },
        matches: ["pharmacy", "medicine refill"],
    },
    {
        key: "lab",
        labels: { en: "Lab Tests", bis: "Lab test", fil: "Lab test" },
        matches: ["lab", "x-ray", "ct scan", "ultrasound"],
    },
    {
        key: "medcert",
        labels: { en: "Medical Certificate", bis: "Medical certificate", fil: "Medical certificate" },
        matches: ["medical certificate"],
    },
];

const TRANSLATIONS = {
    en: {
        headline: "Check before you go.",
        subtitle: "See which clinics and hospitals in Cagayan de Oro are open, how busy they are, and when to leave.",
        searchPlaceholder: "Hospital or symptom",
        searchBtn: "Search",
        filterNotBusy: "Not Busy",
        filterPublic: "Public",
        filterPrivate: "Private",
        clearFilters: "Reset filters",
        emptyState: "No facilities match your selected service and filters.",
        badges: {
        "Not Busy": "Not Busy",
        Busy: "Busy",
        "Very Busy": "Very Busy",
        Unknown: "Line unknown",
        },
    },
    bis: {
        headline: "Susiha una ka molakaw.",
        subtitle: "Tan-awa kung asa nga klinika ug ospital sa Cagayan de Oro ang bukas, unsa ka busy, ug kanus-a molakaw.",
        searchPlaceholder: "Ospital o gibati",
        searchBtn: "Pangita",
        filterNotBusy: "Dili busy",
        filterPublic: "Publiko",
        filterPrivate: "Pribado",
        clearFilters: "I-reset",
        emptyState: "Walay pasilidad nga tugma sa imong gipili nga serbisyo.",
        badges: {
        "Not Busy": "Dili busy",
        Busy: "Busy",
        "Very Busy": "Busy kaayo",
        Unknown: "Wala mahibaloi ang linya",
        },
    },
    fil: {
        headline: "Alamin bago umalis.",
        subtitle: "Tingnan kung aling klinika at ospital sa Cagayan de Oro ang bukas, gaano ka-busy, at kung kailan aalis.",
        searchPlaceholder: "Ospital o sintomas",
        searchBtn: "Hanapin",
        filterNotBusy: "Hindi busy",
        filterPublic: "Pampubliko",
        filterPrivate: "Pribado",
        clearFilters: "I-reset",
        emptyState: "Walang pasilidad na tugma sa napiling serbisyo.",
        badges: {
        "Not Busy": "Hindi busy",
        Busy: "Busy",
        "Very Busy": "Sobrang busy",
        Unknown: "Hindi alam ang pila",
        },
    },
};

export function serviceLabel(key, lang) {
    const { labels } = SERVICE_CATEGORIES.find((c) => c.key === key);
    return labels[lang] || labels.en;
}

export function crowdLabel(crowd, lang) {
    return (TRANSLATIONS[lang] || TRANSLATIONS.en).badges[crowd] || crowd;
}

// Today's state in words. Bisaya and Filipino are drafts for a native speaker to check.
const TODAY_TEXT = {
    en: { confirmed: "Confirmed today", scheduled: "Scheduled, not confirmed", unavailable: "Not available today", unknown: "Not known today" },
    bis: { confirmed: "Kumpirmado karon", scheduled: "Naka-iskedyul, wala pa makumpirma", unavailable: "Walay serbisyo karon", unknown: "Wala pa mahibaloi karong adlawa" },
    fil: { confirmed: "Kumpirmado ngayon", scheduled: "Nakaiskedyul, hindi pa kumpirmado", unavailable: "Walang serbisyo ngayon", unknown: "Hindi pa alam ngayong araw" },
};

// "Confirmed today, 8:10 AM"
export function todayLabel({ today, todayAt }, lang) {
    const words = TODAY_TEXT[lang] || TODAY_TEXT.en;
    const text = words[today] || words.unknown;
    return today === "confirmed" && todayAt !== null ? `${text}, ${manilaTime(todayAt)}` : text;
}

const TODAY_LOOK = {
    confirmed: ['<circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.7 2.7L16 9.5" />', "text-[#17734A]"],
    scheduled: ['<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />', "text-[#8F5200]"],
    unavailable: ['<circle cx="12" cy="12" r="9" /><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" />', "text-[#B3261E]"],
    unknown: ['<circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 17v.01" />', "text-stone-600"],
};

export function todayLine(row, lang, compact = false) {
    const [paths, color] = TODAY_LOOK[row.today] || TODAY_LOOK.unknown;
    return `<span class="flex items-start gap-1.5 font-bold ${color} ${compact ? "text-sm leading-snug" : "text-base"}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 ${compact ? "w-4 h-4 mt-px" : "w-5 h-5 mt-0.5"}">${paths}</svg><span>${escapeHtml(todayLabel(row, lang))}</span></span>`;
}

// Shown above the results and on the compare screen when the status is not live
const LIVE_TEXT = {
    en: {
        loading: "Loading live status...",
        offline: "Live status is not available right now. Call the facility before you go.",
        stale: "Live status is not available right now. You are seeing the last update. Call the facility before you go.",
    },
    bis: {
        loading: "Gikarga ang live status...",
        offline: "Walay live status karon. Tawag sa pasilidad sa dili pa ka molakaw.",
        stale: "Walay live status karon. Ang imong nakita mao ang katapusang update. Tawag sa pasilidad sa dili pa ka molakaw.",
    },
    fil: {
        loading: "Kinukuha ang live status...",
        offline: "Walang live status ngayon. Tumawag sa pasilidad bago ka umalis.",
        stale: "Walang live status ngayon. Ang huling update ang nakikita mo. Tumawag sa pasilidad bago ka umalis.",
    },
};

// state.live: "loading" and "offline" = no answer yet, "ok" = up to date, "stale" = the last refresh failed
export function liveNotice(state) {
    return (LIVE_TEXT[state.lang] || LIVE_TEXT.en)[state.live] || "";
}

export const hasAnswer = (state) => state.live === "ok" || state.live === "stale";

// Setting the same text again would make screen readers repeat it
export function showNotice(line, state) {
    const text = liveNotice(state);
    if (line.textContent !== text) line.textContent = text;
}

export const LIVE_NOTICE_CLASS = "empty:hidden mb-3 rounded-xl border-2 border-[#8F5200] bg-white px-4 py-3 text-base font-semibold text-[#8F5200]";

const SERVICES = SERVICE_CATEGORIES.map(({ key }) => key).filter((key) => key !== "all");

// Grid order. The "View all services" tile comes first (top left), then these. The extra ones show after it is pressed.
const MAIN_SERVICES = ["consultation", "refill", "lab", "medcert", "vaccination"];
const EXTRA_SERVICES = ["prenatal", "dental", "all"];

const MORE_LABELS = {
    en: { more: "View all services", less: "Show less" },
    bis: { more: "Tan-awa ang tanang serbisyo", less: "Gamay ra" },
    fil: { more: "Tingnan lahat ng serbisyo", less: "Mas kaunti" },
};

function moreTile(state) {
    const label = MORE_LABELS[state.lang] || MORE_LABELS.en;
    return `
        <button type="button" id="btn-more-services" aria-expanded="${state.servicesExpanded}" aria-controls="extra-services" class="tile group bg-pine-light">
            ${serviceArt("more")}
            <span class="group-aria-expanded:hidden">${label.more}</span>
            <span class="hidden group-aria-expanded:inline">${label.less}</span>
        </button>`;
}

// The selected look comes from aria-pressed, so updating the attribute is enough
function serviceTile(key, state) {
    return `<button type="button" data-service="${key}" aria-pressed="${state.service === key}" class="tile">${serviceArt(key)}<span class="max-w-full">${serviceLabel(key, state.lang)}</span></button>`;
}

function matchesSelectedService(facilityServices, serviceKey) {
    if (!serviceKey || serviceKey === "all") return true;
    const category = SERVICE_CATEGORIES.find((c) => c.key === serviceKey);
    if (!category || category.matches.length === 0) return true;
    return facilityServices.some((svc) =>
        category.matches.some((kw) => svc.toLowerCase().includes(kw))
    );
}

export function crowdBadge(crowd, t, compact = false) {
    const styles = {
        "Not Busy": "bg-[#17734A] text-white",
        Busy: "bg-[#8F5200] text-white",
        "Very Busy": "bg-[#B3261E] text-white",
        Unknown: "bg-stone-200 text-stone-700",
    };
    const label = t.badges[crowd] || crowd;
    const sizeCls = compact
        ? "px-2 py-0.5 text-xs tracking-wide"
        : "px-3 py-1 text-xs tracking-wider";
    return `<span class="inline-flex items-center shrink-0 rounded-full font-bold whitespace-nowrap ${sizeCls} ${styles[crowd] || styles.Unknown}">${escapeHtml(label)}</span>`;
}


const inFacilityText = (f, q) =>
    [f.name, f.shortName, f.barangay, f.landmark, f.type, ...f.services].join(" ").toLowerCase().includes(q);

// Says if a facility matches the typed text. A typed phrase like "magpabakuna" is in no facility's text, so when
// nothing matches, use the services it means. An emergency phrase never hides a facility.
function searchTest(facilities, state) {
    const q = state.searchQuery.trim().toLowerCase();
    if (!q || facilities.some((f) => inFacilityText(f, q))) return (f) => inFacilityText(f, q);
    const { emergency, services } = matchPhrase(state.searchQuery);
    if (services.length) {
        return (f) => state.service !== "all" || services.some((key) => matchesSelectedService(f.services, key));
    }
    return () => emergency;
}

// The facilities to show, best first
function filterFacilities(facilities, state) {
    const matchesSearch = searchTest(facilities, state);
    const matching = facilities.filter((f) => {
        if (state.calmOnly && !isNotBusyNow(f, state.service)) return false;
        if (state.type !== "all" && f.type !== state.type) return false;
        if (!matchesSelectedService(f.services, state.service)) return false;
        return matchesSearch(f);
    });
    return orderPlaces(matching, state, nowMinutes(), offers);
}

// Bisaya and Filipino are drafts for a native speaker to check.
const CARD_TEXT = {
    en: { fees: "Private, fees apply", call: "Call", noDoctor: "No doctor today", shortClosed: "Closed today", confirmCall: "Call to confirm" },
    bis: { fees: "Pribado, adunay bayad", call: "Tawag", noDoctor: "Walay doktor karon", shortClosed: "Sirado na", confirmCall: "Tawag aron masiguro" },
    fil: { fees: "Pribado, may bayad", call: "Tawagan", noDoctor: "Walang doktor ngayon", shortClosed: "Sarado na", confirmCall: "Tumawag para makasiguro" },
};

// Bisaya and Filipino are drafts for a native speaker to check.
const BOOKING_TEXT = {
    en: { noNumber: "No confirmed number.", callOther: "Call", checked: "Contact details checked 23 Dec 2026. Call to confirm." },
    bis: { noNumber: "Walay kumpirmadong numero.", callOther: "Tawag sa", checked: "Gisusi ang mga detalye sa kontak niadtong 23 Dis 2026. Tawag aron masiguro." },
    fil: { noNumber: "Walang kumpirmadong numero.", callOther: "Tawagan ang", checked: "Sinuri ang mga detalye ng contact noong 23 Dis 2026. Tumawag para makasiguro." },
};

// Picks the one website button for a card: the page for the chosen service, else the doctor list, else the home page
export function resolveBookingLink(booking, service) {
    const servicePage = booking?.servicePages?.[service];
    if (servicePage) return { kind: "service", url: servicePage };
    if (booking?.doctorsUrl) return { kind: "doctors", url: booking.doctorsUrl };
    if (booking?.website) return { kind: "website", url: booking.website };
    return null;
}

// Who to call for a facility: itself, or the office that answers for it
export function callTarget(f) {
    if (f.tel) return { tel: f.tel, phone: f.phone, name: "" };
    return f.booking?.referTo?.tel ? f.booking.referTo : null;
}

// The services (from the buttons) this facility offers, each with its own state today, crowd level, cutoff and times
export function offeredServices(f, selected) {
    return SERVICE_CATEGORIES.filter(
        (cat) => cat.key !== "all" && (selected === "all" || cat.key === selected) &&
            f.services.some((svc) => cat.matches.some((kw) => svc.toLowerCase().includes(kw)))
    ).map((cat) => ({ cat, ...serviceStatus(f, cat.key) }));
}

export const isClosed = (cutoff) => checkTrip(cutoff, null, nowMinutes()).status === "closed";

// True when the chosen service is confirmed today, Not Busy and not past its cutoff. For "all", one such service is enough.
function isNotBusyNow(f, selected) {
    return offeredServices(f, selected).some(
        ({ today, crowd, cutoff }) => today === "confirmed" && crowd === "Not Busy" && !isClosed(cutoff)
    );
}

// Full class names, because Tailwind drops any it cannot find in the code
const LEVEL_CLASS = { "Not Busy": "crowd-1", Busy: "crowd-2", "Very Busy": "crowd-3" };

// How busy a service is now. When it is not confirmed today, says that instead.
export function stateTag(row, lang) {
    if (row.today !== "confirmed") return todayLine(row, lang);
    const level = LEVEL_CLASS[row.crowd];
    return `<span class="crowd ${level ?? "crowd-0"}">${level ? '<i aria-hidden="true"><span></span><span></span><span></span></i>' : ""}<span>${escapeHtml(crowdLabel(row.crowd, lang))}</span></span>`;
}

// "Public · 3.3 km · about 10 min". Before the person says where they are, the area instead of the distance.
export function whereLine(f, state, t = TRANSLATIONS[state.lang] || TRANSLATIONS.en, c = CARD_TEXT[state.lang] || CARD_TEXT.en) {
    const x = finderText(state.lang);
    const trip = tripMinutes(f, state);
    const km = hasPoint(state.origin) && hasPoint(f) ? `${formatKm(distanceKm(state.origin, f))} km` : f.barangay;
    return [f.type === "Private" ? c.fees : t.filterPublic, km, trip === null ? "" : x.minAway(trip)]
        .filter(Boolean).map((part) => `<span class="inline-block">${escapeHtml(part)}</span>`).join(" · ");
}

// Short words for the service tiles, where "Scheduled, not confirmed" does not fit. Bis and fil are drafts to check.
const TILE_TEXT = {
    en: { title: "How busy now", closed: "Closed", unavailable: "Not today", scheduled: "Not confirmed", unknown: "Unknown", updated: "Updated", oldest: "Oldest update:",
        names: { consultation: "Consultation", prenatal: "Prenatal", vaccination: "Vaccination", refill: "Refill", medcert: "Med. certificate" } },
    bis: { title: "Unsa ka busy karon", closed: "Sirado na", unavailable: "Wala karon", scheduled: "Wala pa masiguro", unknown: "Wala mahibaloi", updated: "Gi-update", oldest: "Pinakakaraan nga update:",
        names: { prenatal: "Prenatal", vaccination: "Bakuna", dental: "Ngipon", refill: "Tambal", medcert: "Med. certificate" } },
    fil: { title: "Gaano ka-busy ngayon", closed: "Sarado na", unavailable: "Wala ngayon", scheduled: "Di pa sigurado", unknown: "Hindi alam", updated: "Na-update", oldest: "Pinakalumang update:",
        names: { prenatal: "Prenatal", vaccination: "Bakuna", dental: "Ngipin", refill: "Gamot", medcert: "Med. certificate" } },
};

// Says that a row or tile opens something
export const chevron = (size) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 text-pine ${size}"><path d="M9 5l7 7-7 7" /></svg>`;

const LEVEL_TILE = { "Not Busy": "is-calm", Busy: "is-busy", "Very Busy": "is-full" };

// Whether the level is true right now, and the short words for when it is not
function busyNow(row, lang) {
    const x = TILE_TEXT[lang] || TILE_TEXT.en;
    const isOff = row.today === "unavailable" || isClosed(row.cutoff);
    return {
        isLive: !isOff && row.today === "confirmed" && row.crowd in LEVEL_TILE,
        off: row.today === "unavailable" ? x.unavailable : isClosed(row.cutoff) ? x.closed : row.today === "scheduled" ? x.scheduled : x.unknown,
    };
}

// One service of a place in a few words: the chosen one, or its first one when it does not have that service
export function shortStatus(f, state) {
    const row = offeredServices(f, state.service)[0] || offeredServices(f, "all")[0];
    if (!row) return { name: "", level: { key: "", text: "" }, isLive: false };
    const { isLive, off } = busyNow(row, state.lang);
    const { names } = TILE_TEXT[state.lang] || TILE_TEXT.en;
    return {
        name: names[row.cat.key] || serviceLabel(row.cat.key, state.lang),
        level: { key: row.crowd, text: isLive ? crowdLabel(row.crowd, state.lang) : off },
        isLive,
    };
}

// A color and bars only for a level that is true right now. Closed, not today and unknown stay grey.
// Pressing it opens that service at this facility.
function busyTile(f, row, isChosen, lang) {
    const x = TILE_TEXT[lang] || TILE_TEXT.en;
    const { isLive, off } = busyNow(row, lang);
    return `
        <li>
            <button type="button" id="busy-${f.id}-${row.cat.key}" data-busy="${row.cat.key}" data-at="${f.id}" aria-haspopup="dialog" class="busy ${isLive ? LEVEL_TILE[row.crowd] : ""} ${isChosen ? "is-chosen" : ""}">
                <span class="busy-art">${serviceArt(row.cat.key)}</span>
                <span class="min-w-0 flex-1">
                    <span class="busy-name">${x.names[row.cat.key] || serviceLabel(row.cat.key, lang)}</span><span class="sr-only">, </span>
                    ${isLive ? stateTag(row, lang) : `<span class="crowd crowd-0">${off}</span>`}
                    <span class="sr-only">, ${escapeHtml(f.name)}</span>
                </span>
                ${chevron("h-3 w-3 sm:h-4 sm:w-4")}
            </button>
        </li>`;
}

// Phones: the place on the map now, with the chosen service, or its first one when it does not have that service
function placeBar(f, state) {
    const row = offeredServices(f, state.service)[0] || offeredServices(f, "all")[0];
    if (!row) return { service: null, html: "" };
    const { isLive, off } = busyNow(row, state.lang);
    const { names } = TILE_TEXT[state.lang] || TILE_TEXT.en;
    const level = isLive ? stateTag(row, state.lang) : `<span class="crowd crowd-0">${off}</span>`;
    return {
        service: row.cat.key,
        html: `
            <span class="min-w-0 flex-1">
                <span class="place-bar-name">${escapeHtml(f.shortName || f.name)}</span><span class="sr-only">, </span>
                <span class="block truncate text-sm text-pine-light">${escapeHtml(names[row.cat.key] || serviceLabel(row.cat.key, state.lang))}</span>
            </span>
            ${hasAnswer(state) ? `<span class="place-bar-level">${level}</span>` : ""}
            ${chevron("h-4 w-4 !text-white")}`,
    };
}

// Every service here and how busy it is, the chosen one first
function busyGrid(f, state) {
    if (!hasAnswer(state)) return "";
    const x = TILE_TEXT[state.lang] || TILE_TEXT.en;
    const isChosen = (row) => row.cat.key === state.service;
    const rows = offeredServices(f, "all").sort((a, b) => isChosen(b) - isChosen(a));
    if (rows.length === 0) return "";
    // The oldest time, so no tile looks fresher than it is
    const timed = rows.filter((row) => updatedAt(row) !== null).sort((a, b) => updatedAt(a) - updatedAt(b));
    const isSame = timed.length > 0 && updatedText(timed[0], state.lang) === updatedText(timed.at(-1), state.lang);
    return `
        <div class="flex flex-wrap items-baseline justify-between gap-x-3">
            <h4 class="font-semibold text-pine">${x.title}</h4>
            ${timed.length > 0 ? `<p class="text-sm text-stone-600">${isSame ? x.updated : x.oldest} ${escapeHtml(updatedText(timed[0], state.lang))}</p>` : ""}
        </div>
        <ul class="busy-grid">${rows.map((row) => busyTile(f, row, isChosen(row), state.lang)).join("")}</ul>`;
}

// The time that matters most for the chosen service: when to leave, or else its cutoff
export function timeBox(f, chosen, state) {
    if (!chosen || chosen.today === "unavailable" || !hasAnswer(state)) return "";
    const x = finderText(state.lang);
    const trip = tripMinutes(f, state);
    const { status, cutoff } = checkTrip(chosen.cutoff, trip, nowMinutes());
    const time = escapeHtml(chosen.cutoff);
    if (status === "unknown") return `<span class="font-semibold">${x.ask}</span>`;
    if (status === "closed") return `<span>${x.ended}</span><b class="is-bad">${time}</b>`;
    if (status === "late") return `<span>${x.miss}</span><b class="is-bad">${time}</b>`;
    if (status === "open") return `<span>${x.walkIn}</span><b>${time}</b>`;
    const leave = leaveBy(cutoff, trip, nowMinutes());
    return `${leave === null ? "" : `<span>${x.leaveBy}</span>`}<b class="${status === "soon" ? "is-tight" : ""}">${leave === null ? x.leaveNow : formatTime(leave)}</b><span>${x.cutoff} ${time}</span>`;
}

// Takes a list that is already filtered (see filterFacilities).
// Each data-live part is redrawn in place when the status or the time changes. It must be fully empty to be hidden.
function buildFacilityRows(list, state, t) {
    if (list.length === 0) {
        return `
        <div class="rounded-2xl border border-stoneborder bg-white p-8 sm:p-10 text-center space-y-4">
            <p class="font-medium">${t.emptyState}</p>
            <button type="button" id="btn-reset-empty" class="btn">${t.clearFilters}</button>
        </div>
        `;
    }
    const best = bestMatch(list, state);
    return list.map((f) => buildCard(f, best?.facility === f ? best : null, state, t)).join("");
}

export const bestMatch = (list, state) => recommend(list, state.service, state.origin, nowMinutes(), offers, 1, state.travelMins)[0] || null;

// Only what helps to choose a place. Everything else is in the details panel (facility-details.js).
function buildCard(f, best, state, t) {
    const c = CARD_TEXT[state.lang] || CARD_TEXT.en;
    const x = finderText(state.lang);
    const b = BOOKING_TEXT[state.lang] || BOOKING_TEXT.en;
    const chosen = state.service === "all" ? null : offeredServices(f, state.service)[0];
    const target = callTarget(f);
    const isPicked = state.picks.includes(f.id);
    const action = (word) => `aria-label="${escapeHtml(`${word}: ${f.name}`)}"`;

    return `
        <article data-facility-card="${f.id}" tabindex="-1" aria-labelledby="facility-${f.id}" class="place ${best ? "is-best" : ""}">
            <div data-live>${best ? `<p class="place-why">${x.best}</p>` : ""}</div>
            <div class="place-body">
                <div class="place-top">
                    <img src="${f.image}" alt="" class="place-photo" onerror="this.style.visibility='hidden'" />
                    <div class="min-w-0">
                        <h3 id="facility-${f.id}" class="place-name">${f.name}</h3>
                        <p data-live class="mt-1 text-[15px] text-stone-600">${whereLine(f, state, t, c)}</p>
                        <div data-live class="mt-1 font-semibold text-[#B3261E] empty:hidden">${doctorToday(f) === false ? c.noDoctor : ""}</div>
                    </div>
                    <div data-live class="place-time">${timeBox(f, chosen, state)}</div>
                </div>

                <div data-live class="mt-5 empty:hidden">${busyGrid(f, state)}</div>

                <div class="place-acts">
                    ${target ? `<a href="tel:${target.tel}" aria-label="${escapeHtml(`${c.call}: ${target.name || f.name}, ${target.phone}`)}" class="btn btn-call ${target.name ? "is-long" : ""}">${target.name ? `${b.callOther} ${target.name}` : c.call}</a>` : ""}
                    <button type="button" data-directions="${f.id}" ${action(x.directions)} class="btn">${x.directions}</button>
                    <button type="button" data-details="${f.id}" ${action(x.details)} aria-haspopup="dialog" class="btn">${x.details}</button>
                </div>
                <label class="place-pick">
                    <input type="checkbox" data-pick="${f.id}" ${action(x.compare)} class="w-5 h-5 accent-pine" ${isPicked ? "checked" : ""} ${!isPicked && state.picks.length >= 2 ? "disabled" : ""} />
                    <span>${x.compareThis}</span>
                </label>
            </div>
        </article>`;
}

// What to bring for a service: { title, items, confirm }, or null with no service chosen
export function bringFor(service, lang) {
    const { title, confirm, [service]: items } = BRING[lang] || BRING.en;
    return items ? { title, items, confirm } : null;
}

// General starting list, not yet confirmed with any facility. Bisaya and Filipino are drafts.
const BRING = {
    en: {
        title: "What to bring", confirm: "Requirements differ. Call the facility to confirm.",
        consultation: ["Valid ID", "PhilHealth ID, if you have one", "Your medicines or a list of them", "Old test results"],
        prenatal: ["Valid ID", "PhilHealth ID, if you have one", "Mother and Child Book", "Past ultrasound and lab results"],
        vaccination: ["Child's vaccination record or Mother and Child Book", "Parent or guardian's valid ID"],
        dental: ["Valid ID", "PhilHealth ID, if you have one", "A list of your medicines"],
        refill: ["Prescription", "Valid ID", "Medicine box or packet"],
        lab: ["Doctor's lab request", "Valid ID", "Ask first if you need to fast"],
        medcert: ["Valid ID", "Any form from your school or employer", "Money for a possible fee"],
    },
    bis: {
        title: "Unsay dad-on", confirm: "Lahi-lahi ang kinahanglan. Tawag usa sa pasilidad.",
        consultation: ["Valid ID", "PhilHealth ID, kung naa", "Imong tambal o lista niini", "Daan nga resulta sa test"],
        prenatal: ["Valid ID", "PhilHealth ID, kung naa", "Mother and Child Book", "Daan nga resulta sa ultrasound ug lab"],
        vaccination: ["Rekord sa bakuna o Mother and Child Book", "Valid ID sa ginikanan o guardian"],
        dental: ["Valid ID", "PhilHealth ID, kung naa", "Lista sa imong tambal"],
        refill: ["Reseta", "Valid ID", "Kahon o pakete sa tambal"],
        lab: ["Lab request gikan sa doktor", "Valid ID", "Pangutana kung kinahanglan mag-fasting"],
        medcert: ["Valid ID", "Porma gikan sa eskwelahan o trabaho", "Kwarta kung naay bayad"],
    },
    fil: {
        title: "Mga dadalhin", confirm: "Iba-iba ang kailangan. Tumawag muna sa pasilidad.",
        consultation: ["Valid ID", "PhilHealth ID, kung mayroon", "Iyong mga gamot o listahan nito", "Mga lumang resulta ng test"],
        prenatal: ["Valid ID", "PhilHealth ID, kung mayroon", "Mother and Child Book", "Mga dating resulta ng ultrasound at lab"],
        vaccination: ["Rekord ng bakuna o Mother and Child Book", "Valid ID ng magulang o guardian"],
        dental: ["Valid ID", "PhilHealth ID, kung mayroon", "Listahan ng iyong mga gamot"],
        refill: ["Reseta", "Valid ID", "Kahon o pakete ng gamot"],
        lab: ["Lab request mula sa doktor", "Valid ID", "Itanong kung kailangang mag-fasting"],
        medcert: ["Valid ID", "Form mula sa paaralan o trabaho", "Pambayad kung may bayad"],
    },
};

// Words in the saved file only. Bisaya and Filipino are drafts for a native speaker to check.
const SUMMARY_TEXT = {
    en: { title: "OroCare visit summary", facility: "Facility", address: "Address", phone: "Phone", service: "Service", none: "no service chosen", today: "Today", crowd: "Line", cutoff: "Walk-in cutoff", updated: "Updated", noTime: "not updated yet", saved: "Saved", sample: "Sample data for the beta. Do not use it to decide where to go for care.", warning: "Call to confirm before you travel. This file does not update." },
    bis: { title: "Summary sa bisita sa OroCare", facility: "Pasilidad", address: "Adres", phone: "Telepono", service: "Serbisyo", none: "walay gipili nga serbisyo", today: "Karong adlawa", crowd: "Linya", cutoff: "Cutoff sa walk-in", updated: "Gi-update", noTime: "wala pa ma-update", saved: "Gi-save", sample: "Sampol nga datos para sa beta. Ayaw kini gamita sa pagpili kung asa magpatambal.", warning: "Tawag aron masiguro sa dili pa mobiyahe. Dili ma-update kini nga file." },
    fil: { title: "Buod ng pagbisita sa OroCare", facility: "Pasilidad", address: "Address", phone: "Telepono", service: "Serbisyo", none: "walang piniling serbisyo", today: "Ngayong araw", crowd: "Pila", cutoff: "Cutoff ng walk-in", updated: "Na-update", noTime: "hindi pa na-update", saved: "Na-save", sample: "Sample na datos para sa beta. Huwag itong gamitin sa pagpili kung saan magpapagamot.", warning: "Tumawag para makasiguro bago bumiyahe. Hindi naa-update ang file na ito." },
};

// A clock time, not "8 minutes ago", because the file stays the same
const dateAndTime = (ms) => `${manilaDate(ms)} ${manilaTime(ms)}`;

function summaryStatus(row, state, s, c) {
    const lines = [`${s.today}: ${todayLabel(row, state.lang)}`, `${s.crowd}: ${crowdLabel(row.crowd, state.lang)}`];
    if (row.today !== "unavailable") {
        lines.push(`${s.cutoff}: ${row.cutoff ?? c.confirmCall}${isClosed(row.cutoff) ? ` (${c.shortClosed})` : ""}`);
    }
    const at = updatedAt(row);
    return [...lines, `${s.updated}: ${at === null ? s.noTime : dateAndTime(at)}`];
}

// The plain text a patient can keep or send to family
export function visitSummary(f, state) {
    const s = SUMMARY_TEXT[state.lang] || SUMMARY_TEXT.en;
    const c = CARD_TEXT[state.lang] || CARD_TEXT.en;
    const b = BRING[state.lang] || BRING.en;
    const rows = offeredServices(f, state.service);
    const isAll = state.service === "all";
    const other = f.booking?.referTo;
    const noNumber = (BOOKING_TEXT[state.lang] || BOOKING_TEXT.en).noNumber;
    const phone = f.phone || [noNumber, other && `${other.name} ${other.phone}`].filter(Boolean).join(" ");
    const status = rows.flatMap((row) => {
        const lines = summaryStatus(row, state, s, c);
        return isAll ? ["", serviceLabel(row.cat.key, state.lang), ...lines.map((line) => `  ${line}`)] : lines;
    });
    return [
        s.title, "",
        `${s.facility}: ${f.name}`,
        `${s.address}: ${f.landmark}, ${f.barangay}, Cagayan de Oro`,
        `${s.phone}: ${phone}`,
        `${s.service}: ${isAll ? s.none : serviceLabel(state.service, state.lang)}`,
        ...status, "",
        `${b.title}:`,
        ...(b[state.service] || []).map((item) => `- ${item}`),
        b.confirm, "",
        `${s.saved}: ${dateAndTime(realNow())}`,
        ...(rows.some((row) => row.sample) ? [s.sample] : []),
        s.warning, "",
    ].join("\r\n");
}

export function downloadSummary(f, state) {
    // The mark at the start tells older text apps to read ñ correctly
    const url = URL.createObjectURL(new Blob(["\uFEFF", visitSummary(f, state)], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `orocare-${f.id}-${manilaDate(realNow())}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000); // Some phones start the download a moment later
}

// Travel time words. Bisaya and Filipino are drafts for a native speaker to check.
const BAR_TEXT = {
    en: { custom: "Other travel time", min: "min" },
    bis: { custom: "Ubang oras sa biyahe", min: "min" },
    fil: { custom: "Ibang oras ng biyahe", min: "min" },
};

const TRAVEL_PRESETS = [20, 45, 75];

const clockText = (state) => (DEMO_CLOCK ? `${finderText(state.lang).clock} ${formatTime(nowMinutes())}.` : "");

function buildTravel(state) {
    const b = BAR_TEXT[state.lang] || BAR_TEXT.en;
    const x = finderText(state.lang);
    const isOther = state.travelOther;
    return `
        <details id="travel" ${state.travelMins !== null || isOther ? "open" : ""}>
            <summary class="inline-flex min-h-[44px] cursor-pointer items-center font-semibold text-pine underline underline-offset-4 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-pine">${x.setTravel}</summary>
            <div class="mt-1 flex max-w-sm gap-2">
                <select id="travel-time" aria-label="${x.travel}" class="field min-w-0 flex-1">
                    <option value="">${x.estimate}</option>
                    ${TRAVEL_PRESETS.map((mins) => `<option value="${mins}" ${!isOther && state.travelMins === mins ? "selected" : ""}>${mins} ${x.minutes}</option>`).join("")}
                    <option value="other" ${isOther ? "selected" : ""}>${x.other}</option>
                </select>
                <label id="travel-custom-box" class="${isOther ? "" : "hidden"} field !w-28 flex items-center gap-1 focus-within:ring-2 focus-within:ring-pine">
                    <span class="sr-only">${b.custom}</span>
                    <input id="travel-custom" type="number" inputmode="numeric" min="1" max="${MAX_TRIP_MINUTES}" step="1" placeholder="60" value="${escapeHtml(state.travelCustom)}" class="w-full min-w-0 bg-transparent text-right placeholder:text-stone-500 focus:outline-none" />
                    <span>${b.min}</span>
                </label>
            </div>
        </details>`;
}

export const offers = (f, service) => offeredServices(f, service).length > 0;

// The service to compare two facilities on: the chosen one if both have it, else the first both have, else null
export function sharedService(facilities, state) {
    const pair = state.picks.map((id) => facilities.find((f) => f.id === id));
    if (pair.length < 2) return null;
    return [state.service, ...SERVICES].find((key) => key !== "all" && pair.every((f) => offers(f, key))) ?? null;
}

function compareBar(facilities, state) {
    if (!state.comparing) return "";
    const x = finderText(state.lang);
    const isReady = sharedService(facilities, state) !== null;
    let words = [x.pickTwo, x.pickOne][state.picks.length];
    if (!words) words = isReady ? x.picked : x.noShared;
    return `
        <div class="wrap flex items-center justify-between gap-3">
            <p role="status">${words}</p>
            <div class="flex shrink-0 gap-2">
                <button type="button" id="btn-compare-clear" class="btn-quiet text-white hover:bg-white/15 focus-visible:ring-white focus-visible:ring-offset-0">${x.cancel}</button>
                ${isReady ? `<button type="button" id="btn-compare" class="btn btn-main focus-visible:ring-white focus-visible:ring-offset-0">${x.compare}</button>` : ""}
            </div>
        </div>`;
}

// Under the search box. Bisaya and Filipino are drafts for a native speaker to check.
const SEARCH_TEXT = {
    en: { emergency: "This may be an emergency", act: "Call 911 now or go to the nearest ER.", call: "Call 911", contacts: "Show emergency contacts", mean: "Do you mean …?" },
    bis: { emergency: "Basin emergency kini", act: "Tawag dayon sa 911 o adto sa pinakaduol nga ER.", call: "Tawag sa 911", contacts: "Ipakita ang emergency contacts", mean: "Kini ba imong pasabot?" },
    fil: { emergency: "Maaaring emergency ito", act: "Tumawag agad sa 911 o pumunta sa pinakamalapit na ER.", call: "Tawagan ang 911", contacts: "Ipakita ang emergency contacts", mean: "Ito ba ang ibig mong sabihin?" },
};

const HELP_BUTTON = "inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-lg text-base font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

function emergencyPanel(state) {
    if (!matchPhrase(state.searchQuery).emergency) return "";
    const x = SEARCH_TEXT[state.lang] || SEARCH_TEXT.en;
    return `<div class="mt-3 rounded-xl border-2 border-[#B3261E] bg-[#FDF2F2] p-4 space-y-3"><div><p class="text-lg font-bold text-[#B3261E]">${x.emergency}</p><p class="text-base font-semibold text-ink">${x.act}</p></div><div class="flex flex-wrap gap-2"><a href="tel:911" class="${HELP_BUTTON} bg-[#B3261E] hover:bg-[#8F1D17] text-white focus-visible:ring-[#B3261E]">${x.call}</a><button type="button" data-open-er class="${HELP_BUTTON} border-2 border-[#B3261E] bg-white hover:bg-[#FDF2F2] text-[#B3261E] focus-visible:ring-[#B3261E]">${x.contacts}</button></div></div>`;
}

// Only asks. The patient chooses.
function suggestionPanel(state) {
    const { emergency, services } = matchPhrase(state.searchQuery);
    if (emergency || !services.length || state.service !== "all") return "";
    const x = SEARCH_TEXT[state.lang] || SEARCH_TEXT.en;
    return `<div class="mt-3 rounded-xl bg-pine-light p-3 space-y-2"><p class="text-base font-semibold text-ink">${x.mean}</p><div class="flex flex-wrap gap-2">${services.map((key) => `<button type="button" data-suggest="${key}" class="${HELP_BUTTON} border-2 border-pine bg-white hover:bg-pine-light text-pine focus-visible:ring-pine">${serviceLabel(key, state.lang)}</button>`).join("")}</div></div>`;
}

const isFiltered = (state) => state.service !== "all" || state.type !== "all" || state.calmOnly || Boolean(state.searchQuery);

function resultsTitle(state) {
    const x = finderText(state.lang);
    const what = state.service === "all" ? x.all : serviceLabel(state.service, state.lang);
    return hasPoint(state.origin) ? x.nearYou(what) : x.inCity(what);
}

function resultsNote(count, state) {
    const x = finderText(state.lang);
    const isOne = state.service !== "all";
    const hint = hasPoint(state.origin) ? (isOne && hasAnswer(state) ? x.sorted : x.sortedKm) : x.prompt;
    return `${x.places(count)}. ${hint} ${clockText(state)}`;
}

// The answer to "where should I go?", right under the questions. Until both are answered, it says what is missing.
function answerPanel(list, state) {
    const x = finderText(state.lang);
    const hint = (text) => `<p class="answer-hint">${text}</p>`;
    if (!hasAnswer(state)) return hint(liveNotice(state));
    if (state.service === "all") return hint(hasPoint(state.origin) ? x.askService : x.askBoth);
    if (!hasPoint(state.origin)) return hint(x.askPlace);

    if (list.length === 0) return hint((TRANSLATIONS[state.lang] || TRANSLATIONS.en).emptyState);

    const f = bestMatch(list, state)?.facility;
    if (!f) return hint(x.noBest);
    const c = CARD_TEXT[state.lang] || CARD_TEXT.en;
    const b = BOOKING_TEXT[state.lang] || BOOKING_TEXT.en;
    const row = offeredServices(f, state.service)[0];
    const target = callTarget(f);
    return `
        <div class="answer">
            <p class="font-semibold text-pine">${x.goHere}</p>
            <div class="answer-top">
                <div class="min-w-0">
                    <p class="font-serif text-[22px] font-semibold leading-tight text-ink">${f.name}</p>
                    <p class="mt-1 text-[15px]">${whereLine(f, state, TRANSLATIONS[state.lang] || TRANSLATIONS.en, c)}</p>
                    <div class="mt-1.5">${stateTag(row, state.lang)}</div>
                </div>
                <div class="place-time">${timeBox(f, row, state)}</div>
            </div>
            <div class="mt-4 grid gap-2 sm:flex">
                <button type="button" data-directions="${f.id}" class="btn btn-main sm:min-w-[160px]">${x.directions}</button>
                ${target ? `<a href="tel:${target.tel}" class="btn bg-white sm:min-w-[120px]">${target.name ? `${b.callOther} ${target.name}` : c.call}</a>` : ""}
            </div>
        </div>`;
}

// The best few come first, so a long list opens only when asked for.
// Without a service there is no order of merit, and a search is already narrow, so those show in full.
const TOP_COUNT = 3;

const OVERLAP_PX = 112; // how far the sheet sits over the hero before any scrolling (-mt-28 in styles.css)

function visiblePart(list, state) {
    const isShort = state.service !== "all" && !state.searchQuery.trim() && !state.showAll && list.length > TOP_COUNT + 1;
    return isShort ? list.slice(0, TOP_COUNT) : list;
}

// Returns a function that refreshes the times in place. Give it the facilities again when their status changed.
export function renderPatientView(container, facilities, state, callbacks) {
    const t = TRANSLATIONS[state.lang] || TRANSLATIONS.en;
    const x = finderText(state.lang);
    const place = buildLocation(state);
    const chip = (attribute, isOn, label) => `<button type="button" ${attribute} aria-pressed="${isOn}" class="chip whitespace-nowrap">${label}</button>`;

    container.innerHTML = `
        <!-- The place the patient trusts, or the offer to save one (trusted-bar.js) -->
        <div id="trusted-place" class="contents"></div>

        <div id="hero" class="hero bg-pine-light pt-4 pb-[122px] md:pt-12 md:pb-36">
            <div class="wrap hero-grid relative">
                <div>
                    <h1 class="font-semibold text-[30px] sm:text-[40px] md:text-[58px] leading-[1.04] tracking-[-0.025em] text-pine">${t.headline}</h1>
                    <p class="mt-3 hidden max-w-[30em] text-lg md:block">${t.subtitle}</p>
                    <p class="mt-3 hidden md:block">${x.mapCount(callbacks.mapCount)}</p>
                </div>
                <div class="relative min-w-0">
                    <div id="hero-map"></div>
                    <p class="absolute bottom-2 right-12 w-fit rounded-md bg-white/80 px-2 py-0.5 text-xs text-[#3F6257] md:static md:ml-auto md:mt-1.5"><span class="hidden md:inline">Map data </span>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" class="underline underline-offset-2">OpenStreetMap contributors</a></p>
                </div>
                <!-- Phones only: the place the map is showing now -->
                <button type="button" id="place-bar" aria-haspopup="dialog" class="place-bar"></button>
            </div>
        </div>

        <div class="sheet"><div class="wrap">
            <section class="finder" aria-labelledby="finder-title">
                <h2 id="finder-title" class="mb-4 text-xl font-semibold text-pine">${x.title}</h2>
                <form id="hero-search-form">
                    <div class="flex gap-2">
                        <input id="service-search" type="search" value="${escapeHtml(state.searchQuery)}" placeholder="${t.searchPlaceholder}" aria-label="${t.searchPlaceholder}" class="field min-w-0 flex-1 placeholder:text-stone-500" />
                        <button type="submit" class="btn">${t.searchBtn}</button>
                    </div>
                    <!-- Always on the page, so screen readers announce what appears inside -->
                    <div id="search-emergency" role="alert">${emergencyPanel(state)}</div>
                    <div id="search-suggest" role="status">${suggestionPanel(state)}</div>
                </form>

                <div role="group" aria-labelledby="finder-title" class="tiles mt-4">
                    ${moreTile(state)}
                    ${MAIN_SERVICES.map((key) => serviceTile(key, state)).join("")}
                    <div id="extra-services" class="${state.servicesExpanded ? "contents" : "hidden"}">${EXTRA_SERVICES.map((key) => serviceTile(key, state)).join("")}</div>
                </div>

                <button type="button" id="btn-plan" aria-describedby="plan-open-hint" class="btn btn-main mt-4 min-h-[52px] w-full text-lg">${planText(state.lang).open}</button>
                <p id="plan-open-hint" class="mt-2 text-center text-stone-600">${planText(state.lang).openHint}</p>

                <div class="mt-8">
                    ${place.controls}
                    ${place.message}
                    ${buildTravel(state)}
                </div>
                <div id="answer" role="status" class="mt-5"></div>
                <p class="mt-4 text-sm text-stone-600">${place.notes}</p>
            </section>

            <section id="results" aria-labelledby="results-title" class="mt-12 min-w-0 scroll-mt-24 pb-28">
                <div class="flex items-start justify-between gap-4">
                    <h2 id="results-title" class="text-2xl sm:text-[28px] font-semibold leading-tight text-pine"></h2>
                    <button type="button" id="btn-reset-top" class="btn-text shrink-0">${t.clearFilters}</button>
                </div>
                <p id="results-count" role="status" class="mt-2 text-stone-600"></p>

                <div class="mt-5 mb-6 flex flex-wrap gap-2">
                    ${chip("data-calm", state.calmOnly, t.filterNotBusy)}
                    ${chip('data-type="Public"', state.type === "Public", t.filterPublic)}
                    ${chip('data-type="Private"', state.type === "Private", t.filterPrivate)}
                    <button type="button" id="btn-comparing" aria-pressed="${state.comparing}" class="btn-text sm:ml-auto">${x.comparePlaces}</button>
                </div>

                <p id="live-notice" role="status" class="${LIVE_NOTICE_CLASS}">${liveNotice(state)}</p>
                <div id="facility-list" class="space-y-4"></div>
                <button type="button" id="btn-show-all" class="btn mt-5 min-h-[48px] w-full"></button>
                <p class="mt-6 text-sm text-stone-600">${(BOOKING_TEXT[state.lang] || BOOKING_TEXT.en).checked}</p>
            </section>
        </div></div>
        <div id="compare-bar" class="print:hidden fixed inset-x-0 bottom-0 z-30 bg-[#0C2A22] py-3 text-white empty:hidden">${compareBar(facilities, state)}</div>
    `;

    const $ = (selector) => container.querySelector(selector);
    const searchInput = $("#service-search");

    // The hero stays in place while the page slides over it. The CSS needs its height to know where to stop.
    const hero = $("#hero");
    new ResizeObserver(() => hero.style.setProperty("--hero-height", `${hero.offsetHeight}px`)).observe(hero);
    // It shrinks back once the sheet covers part of it, and pops out again on the way up.
    // Two different limits, or it would flicker when the scroll stops right at one.
    const sheet = $(".sheet");
    const tuckHero = () => {
        if (!hero.isConnected) return window.removeEventListener("scroll", tuckHero); // the page was drawn again
        const room = hero.offsetHeight - OVERLAP_PX;
        if (room <= 0) return; // hidden behind the Staff Desk
        const covered = (hero.getBoundingClientRect().bottom - OVERLAP_PX - sheet.getBoundingClientRect().top) / room;
        const isTucked = hero.classList.contains("is-tucked");
        hero.classList.toggle("is-tucked", covered > (isTucked ? 0.25 : 0.35));
    };
    window.addEventListener("scroll", tuckHero, { passive: true });
    // Someone using the keyboard could reach a button that is covered, so bring the hero back
    hero.addEventListener("focusin", (e) => {
        if (e.target.matches(":focus-visible")) window.scrollTo(0, 0);
    });
    // city-map.js says which place it is at
    const barEl = $("#place-bar");
    let barPlace = null;
    let barService = null;
    let barShown = "";
    const updateBar = () => {
        const f = facilities.find(({ id }) => id === barPlace);
        if (!f) return;
        const { service, html } = placeBar(f, state);
        barService = service;
        if (html !== barShown) barEl.innerHTML = barShown = html;
    };
    hero.addEventListener("mapplace", (e) => {
        barPlace = e.detail;
        updateBar();
    });
    barEl.addEventListener("click", () => {
        if (!barPlace) return;
        barEl.focus({ preventScroll: true }); // Safari does not focus a button that is tapped
        callbacks.onDetails(barPlace, barService);
    });
    const listEl = $("#facility-list");

    // Screen readers read the count out, so touch it only when it changes
    const setText = (selector, text) => {
        const el = $(selector);
        if (el.textContent !== text) el.textContent = text;
    };

    const updateSummary = (count, shown) => {
        setText("#results-title", resultsTitle(state));
        setText("#results-count", resultsNote(count, state));
        setText("#btn-show-all", x.showAll(count));
        $("#btn-show-all").classList.toggle("hidden", shown >= count);
        $("#btn-reset-top").classList.toggle("hidden", !isFiltered(state));
    };

    // Redrawn only when it changes, or screen readers repeat it every minute
    const answerEl = $("#answer");
    let answerShown = "";
    const updateAnswer = (list) => {
        const html = answerPanel(list, state);
        if (html === answerShown) return;
        const hadFocus = answerEl.contains(document.activeElement);
        answerEl.innerHTML = answerShown = html;
        if (hadFocus) answerEl.querySelector("button")?.focus({ preventScroll: true });
    };
    answerEl.addEventListener("click", (e) => {
        const button = e.target.closest("[data-directions]");
        if (button) callbacks.onDirections(button.dataset.directions);
    });

    // Draws the whole list again. For a new service, search or filter.
    const updateListOnly = () => {
        const list = filterFacilities(facilities, state);
        const shown = visiblePart(list, state);
        listEl.innerHTML = buildFacilityRows(shown, state, t);
        $("#btn-reset-empty")?.addEventListener("click", callbacks.onResetFilters);
        updateSummary(list.length, shown.length);
        updateAnswer(list);
        refreshLocation(container, state);
    };
    updateListOnly();

    $("#btn-reset-top").addEventListener("click", callbacks.onResetFilters);
    $("#btn-show-all").addEventListener("click", () => {
        const next = listEl.children.length;
        state.showAll = true;
        updateListOnly();
        listEl.children[next]?.focus({ preventScroll: true }); // The button is gone, so go on from the first new card
    });

    const emergencyEl = $("#search-emergency");
    const suggestEl = $("#search-suggest");

    // Touch a panel only when it changes, or screen readers repeat it on every key
    const helpShown = { emergency: emergencyPanel(state), suggest: suggestionPanel(state) };
    const updateSearchHelp = () => {
        const emergency = emergencyPanel(state);
        const suggest = suggestionPanel(state);
        if (emergency !== helpShown.emergency) emergencyEl.innerHTML = emergency;
        if (suggest !== helpShown.suggest) suggestEl.innerHTML = suggest;
        Object.assign(helpShown, { emergency, suggest });
    };

    searchInput.addEventListener("input", (e) => {
        callbacks.onSearch(e.target.value);
        updateSearchHelp();
        updateListOnly();
    });

    emergencyEl.addEventListener("click", (e) => {
        if (e.target.closest("[data-open-er]")) callbacks.onOpenEr();
    });

    suggestEl.addEventListener("click", (e) => {
        const key = e.target.closest("[data-suggest]")?.dataset.suggest;
        if (!key) return;
        callbacks.onSearch("");
        searchInput.value = "";
        if (EXTRA_SERVICES.includes(key)) showExtraServices(true);
        selectService(key);
        // The button that was pressed is gone, so move to the tile it chose
        $(`[data-service="${key}"]`).focus();
        callbacks.onOpenService();
    });

    const showResults = () => {
        const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        // Do not scroll the emergency panel out of sight
        const target = helpShown.emergency ? emergencyEl : $("#results");
        target.scrollIntoView({ behavior: isCalm ? "auto" : "smooth", block: helpShown.emergency ? "center" : "start" });
    };
    $("#hero-search-form").addEventListener("submit", (e) => {
        e.preventDefault();
        showResults();
    });

    // Update in place (no full re-render) so keyboard focus stays on the tile
    const selectService = (key) => {
        callbacks.onChangeService(key);
        state.showAll = false;
        container.querySelectorAll("[data-service]").forEach((tile) => {
            tile.setAttribute("aria-pressed", String(tile.dataset.service === key));
        });
        updateSearchHelp();
        updateListOnly();
        updateBar();
        updateCompare();
    };
    container.querySelectorAll("[data-service]").forEach((tile) => {
        // Pressing the chosen service again opens its places again. "Reset filters" clears the choice.
        tile.addEventListener("click", () => {
            selectService(tile.dataset.service);
            if (state.service === "all") showResults(); // No single service to list, so go to all the places
            else callbacks.onOpenService();
        });
    });

    const moreButton = $("#btn-more-services");
    function showExtraServices(expanded) {
        state.servicesExpanded = expanded;
        moreButton.setAttribute("aria-expanded", String(expanded));
        $("#extra-services").classList.toggle("contents", expanded);
        $("#extra-services").classList.toggle("hidden", !expanded);
    }
    moreButton.addEventListener("click", () => {
        showExtraServices(!state.servicesExpanded);
        // Do not leave the list filtered by a tile that is no longer visible
        if (!state.servicesExpanded && EXTRA_SERVICES.includes(state.service)) selectService("all");
    });

    const typeChips = container.querySelectorAll("[data-type]");
    $("[data-calm]").addEventListener("click", (e) => {
        state.calmOnly = !state.calmOnly;
        e.currentTarget.setAttribute("aria-pressed", String(state.calmOnly));
        updateListOnly();
    });
    typeChips.forEach((button) => {
        button.addEventListener("click", () => {
            state.type = state.type === button.dataset.type ? "all" : button.dataset.type;
            typeChips.forEach((other) => other.setAttribute("aria-pressed", String(other.dataset.type === state.type)));
            updateListOnly();
        });
    });

    const travelSelect = $("#travel-time");
    const customInput = $("#travel-custom");
    // Update in place so focus, the text being typed and any open details all stay
    const setTravel = (mins, customText) => {
        callbacks.onChangeTravel(mins, customText);
        refreshTimes();
    };
    travelSelect.addEventListener("change", () => {
        state.travelOther = travelSelect.value === "other";
        $("#travel-custom-box").classList.toggle("hidden", !state.travelOther);
        customInput.value = "";
        setTravel(state.travelOther ? null : parseTripMinutes(travelSelect.value), "");
        if (state.travelOther) customInput.focus();
    });
    customInput.addEventListener("input", () => setTravel(parseTripMinutes(customInput.value), customInput.value));
    // Once typing is finished, show the number actually used (1 to 300)
    customInput.addEventListener("change", () => {
        customInput.value = parseTripMinutes(customInput.value) ?? "";
        setTravel(parseTripMinutes(customInput.value), customInput.value);
    });

    bindLocation(container, state, callbacks.onOrigin);
    $("#btn-plan").addEventListener("click", callbacks.onOpenPlan);

    const compareEl = $("#compare-bar");
    function updateCompare() {
        compareEl.innerHTML = compareBar(facilities, state);
        listEl.classList.toggle("is-comparing", state.comparing);
        $("#btn-comparing").setAttribute("aria-pressed", String(state.comparing));
        listEl.querySelectorAll("[data-pick]").forEach((box) => {
            box.checked = state.picks.includes(box.dataset.pick);
            box.disabled = !box.checked && state.picks.length >= 2;
        });
    }
    compareEl.addEventListener("click", (e) => {
        if (e.target.closest("#btn-compare")) return callbacks.onOpenCompare();
        if (!e.target.closest("#btn-compare-clear")) return;
        setComparing(false);
        $("#btn-comparing").focus({ preventScroll: true }); // The bar is gone
    });
    const setComparing = (isOn) => {
        state.comparing = isOn;
        if (!isOn) state.picks = [];
        updateCompare();
    };
    $("#btn-comparing").addEventListener("click", () => setComparing(!state.comparing));
    updateCompare();

    // On the list itself, because the cards inside it are redrawn while typing or changing service
    listEl.addEventListener("change", (e) => {
        const id = e.target.dataset.pick;
        if (!id) return;
        state.picks = e.target.checked ? [...state.picks, id].slice(0, 2) : state.picks.filter((other) => other !== id);
        updateCompare();
    });
    listEl.addEventListener("click", (e) => {
        const directions = e.target.closest("[data-directions]");
        if (directions) return callbacks.onDirections(directions.dataset.directions);
        const busy = e.target.closest("[data-busy]");
        if (busy) {
            busy.focus({ preventScroll: true }); // Safari does not focus a button that is tapped
            return callbacks.onDetails(busy.dataset.at, busy.dataset.busy);
        }
        const details = e.target.closest("[data-details]");
        if (details) callbacks.onDetails(details.dataset.details);
    });

    // Only the parts of a card that depend on the status or the time change.
    function refreshCard(card, freshCard) {
        card.className = freshCard.className;
        const freshParts = freshCard.querySelectorAll("[data-live]");
        card.querySelectorAll("[data-live]").forEach((part, i) => {
            if (part.innerHTML === freshParts[i].innerHTML) return;
            const focusedId = part.contains(document.activeElement) ? document.activeElement.id : "";
            part.innerHTML = freshParts[i].innerHTML;
            if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
        });
    }

    function refreshTimes(latest = facilities) {
        facilities = latest;
        updateBar();
        showNotice($("#live-notice"), state);
        refreshLocation(container, state);

        // A service that closes can take its facility out of the "Not Busy" list, so match cards by facility.
        // A card that holds focus stays until the person has moved on.
        const cards = new Map([...listEl.querySelectorAll("[data-facility-card]")].map((card) => [card.dataset.facilityCard, card]));
        const matching = filterFacilities(facilities, state);
        const kept = facilities.filter((f) => !matching.includes(f) && cards.get(f.id)?.contains(document.activeElement));
        const shown = visiblePart(matching, state);
        const list = [...shown, ...matching.filter((f) => !shown.includes(f) && cards.get(f.id)?.contains(document.activeElement)), ...kept];
        updateSummary(matching.length, shown.length);
        updateAnswer(matching);
        if (list.length === 0 || cards.size === 0) {
            if (list.length || cards.size) updateListOnly();
            return;
        }

        const fresh = document.createElement("template");
        fresh.innerHTML = buildFacilityRows(list, state, t);
        cards.forEach((card, id) => {
            if (!list.some((f) => f.id === id)) card.remove();
        });
        const focused = listEl.contains(document.activeElement) ? document.activeElement : null;
        [...fresh.content.querySelectorAll("[data-facility-card]")].forEach((freshCard, i) => {
            const card = cards.get(freshCard.dataset.facilityCard) || freshCard;
            if (card !== freshCard) refreshCard(card, freshCard);
            if (listEl.children[i] !== card) listEl.insertBefore(card, listEl.children[i] || null);
        });
        // Moving a card drops its focus
        if (focused?.isConnected && document.activeElement !== focused) focused.focus({ preventScroll: true });
    }

    return refreshTimes;
}
