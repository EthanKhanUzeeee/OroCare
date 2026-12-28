import { DEMO_CLOCK, nowMinutes } from "./clock.js";
import { checkCutoff, formatTime } from "./cutoff.js";
import { escapeHtml } from "./escape-html.js";
import { finderText } from "./finder-text.js";
import { distanceKm, formatKm, hasPoint } from "./geo.js";
import { bindPinTag } from "./phone-hero.js";
import { matchPhrase } from "./phrase-search.js";
import { planText } from "./plan-text.js";
import { isOpenNow, orderPlaces } from "./recommend.js";
import { serviceArt } from "./service-art.js";
import { doctorToday, manilaTime, serviceStatus, updatedAt, updatedText } from "./service-status.js";
import { trustedBadge } from "./trusted-bar.js";

const SERVICE_CATEGORIES = [
    {
        key: "all",
        labels: { en: "All services", bis: "Tanang serbisyo", fil: "Lahat ng serbisyo" },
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
        headline: "Check before You Go.",
        subtitle: "See which clinics and hospitals in Cagayan de Oro are open, how busy they are, and when walk-ins end.",
        phoneSubtitle: "See which services are open and how busy they are.",
        searchPlaceholder: "Hospital or Symptom",
        searchBtn: "Search",
        filterAll: "All Facilities",
        filterPublic: "Public",
        filterPrivate: "Private",
        showAll: "Show all facilities",
        emptyState: "No facilities match your selected service and filters.",
        badges: {
        "Not Busy": "Not Busy",
        Busy: "Busy",
        "Very Busy": "Very Busy",
        Unknown: "Line unknown",
        },
    },
    bis: {
        headline: "Susiha Una ka Molakaw.",
        subtitle: "Tan-awa kung asa nga klinika ug ospital sa Cagayan de Oro ang bukas, unsa ka busy, ug kanus-a mahuman ang walk-in.",
        phoneSubtitle: "Tan-awa kung unsang mga serbisyo ang bukas ug unsa ka busy.",
        searchPlaceholder: "Ospital o gibati",
        searchBtn: "Pangita",
        filterAll: "Tanang Pasilidad",
        filterPublic: "Publiko",
        filterPrivate: "Pribado",
        showAll: "Ipakita tanang pasilidad",
        emptyState: "Walay pasilidad nga tugma sa imong gipili nga serbisyo.",
        badges: {
        "Not Busy": "Dili busy",
        Busy: "Busy",
        "Very Busy": "Busy kaayo",
        Unknown: "Wala mahibaloi ang linya",
        },
    },
    fil: {
        headline: "Alamin Bago Umalis.",
        subtitle: "Tingnan kung aling klinika at ospital sa Cagayan de Oro ang bukas, gaano ka-busy, at kung kailan natatapos ang walk-in.",
        phoneSubtitle: "Tingnan kung aling mga serbisyo ang bukas at gaano ka-busy.",
        searchPlaceholder: "Ospital o sintomas",
        searchBtn: "Hanapin",
        filterAll: "Lahat ng Pasilidad",
        filterPublic: "Pampubliko",
        filterPrivate: "Pribado",
        showAll: "Ipakita lahat ng pasilidad",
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
    en: { confirmed: "Confirmed today", scheduled: "Not confirmed yet, may change anytime", unavailable: "Not available today", unknown: "Not known today" },
    bis: { confirmed: "Kumpirmado karon", scheduled: "Wala pa makumpirma, mahimong mausab", unavailable: "Walay serbisyo karon", unknown: "Wala pa mahibaloi karong adlawa" },
    fil: { confirmed: "Kumpirmado ngayon", scheduled: "Hindi pa kumpirmado, maaaring magbago", unavailable: "Walang serbisyo ngayon", unknown: "Hindi pa alam ngayong araw" },
};

// "Confirmed today, 8:10 AM"
export function todayLabel({ today, todayAt }, lang) {
    const words = TODAY_TEXT[lang] || TODAY_TEXT.en;
    const text = words[today] || words.unknown;
    return today === "confirmed" && todayAt !== null ? `${text}, ${manilaTime(todayAt)}` : text;
}

const TODAY_LOOK = {
    confirmed: ['<circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.7 2.7L16 9.5" />', "text-[#17734A]"],
    scheduled: ['<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />', "text-[#5A4392]"],
    unavailable: ['<circle cx="12" cy="12" r="9" /><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" />', "text-[#B3261E]"],
    unknown: ['<circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 17v.01" />', "text-stone-600"],
};

export function todayLine(row, lang, compact = false) {
    const [paths, color] = TODAY_LOOK[row.today] || TODAY_LOOK.unknown;
    return `<span class="flex items-start gap-1.5 font-bold ${color} ${compact ? "text-sm leading-snug" : "text-base"}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 ${compact ? "w-4 h-4 mt-px" : "w-5 h-5 mt-0.5"}">${paths}</svg><span>${escapeHtml(todayLabel(row, lang))}</span></span>`;
}

// Shown above the results and in the panels when the status is not live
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
export function showNotice(line, state, text = liveNotice(state)) {
    if (line.textContent !== text) line.textContent = text;
}

export const LIVE_NOTICE_CLASS = "empty:hidden mb-3 rounded-xl border-2 border-[#8F5200] bg-white px-4 py-3 text-base font-semibold text-[#8F5200]";

export const SERVICES = SERVICE_CATEGORIES.map(({ key }) => key).filter((key) => key !== "all");

// The chosen services, in the order they were tapped. Some screens are about one service only and set just state.service.
export const chosenServices = (state) => state.services ?? (state.service === "all" ? [] : [state.service]);

const TILE_MARK = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" class="tile-mark"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg>';

// Four in the first row and three in the second. On phones the short name is shown.
function serviceTile(key, state) {
    const full = serviceLabel(key, state.lang);
    const short = (TILE_TEXT[state.lang] || TILE_TEXT.en).names[key] || full;
    return `<button type="button" data-service="${key}" aria-pressed="${chosenServices(state).includes(key)}" aria-label="${full}" class="tile">${serviceArt(key)}<span class="max-w-full sm:hidden">${short}</span><span class="hidden max-w-full sm:block">${full}</span>${TILE_MARK}</button>`;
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
        return (f) => chosenServices(state).length > 0 || services.some((key) => matchesSelectedService(f.services, key));
    }
    return () => emergency;
}

// Can a patient still go to this service here today? Without live status nobody knows, so then offering it is enough.
const isAvailable = (f, service, state) =>
    offers(f, service) && (!hasAnswer(state) || isOpenNow(serviceStatus(f, service), nowMinutes()));

// Nobody at the facility has said yes or no to this service yet today
const isUnconfirmed = (f, service, state) => hasAnswer(state) && offeredServices(f, service).some((row) => hiddenToday(row) === "waiting");

// With services chosen: "all" of them are available here, "some" are, or none is but one is "waiting" for the facility to confirm it.
// null when the patient cannot count on this place for any of them.
function groupOfPlace(f, state) {
    const chosen = chosenServices(state);
    const open = chosen.filter((service) => isAvailable(f, service, state)).length;
    if (open === chosen.length) return "all";
    if (open) return "some";
    return chosen.some((service) => isUnconfirmed(f, service, state)) ? "waiting" : null;
}

// The facilities to show, in order. With services chosen, only places where at least one of them is available or may still be.
function filterFacilities(facilities, state) {
    const matchesSearch = searchTest(facilities, state);
    const chosen = chosenServices(state);
    const matching = facilities.filter((f) => {
        if (state.type !== "all" && f.type !== state.type) return false;
        if (!groupOfPlace(f, state)) return false;
        return matchesSearch(f);
    });
    return orderPlaces(matching, { services: chosen, origin: state.origin }, nowMinutes());
}

// Bisaya and Filipino are drafts for a native speaker to check.
const CARD_TEXT = {
    en: { fees: "Private, fees apply", call: "Call", noDoctor: "No doctor today", shortClosed: "Closed today", confirmCall: "Call to confirm" },
    bis: { fees: "Pribado, adunay bayad", call: "Tawag", noDoctor: "Walay doktor karon", shortClosed: "Sirado na", confirmCall: "Tawag aron masiguro" },
    fil: { fees: "Pribado, may bayad", call: "Tawagan", noDoctor: "Walang doktor ngayon", shortClosed: "Sarado na", confirmCall: "Tumawag para makasiguro" },
};

// Bisaya and Filipino are drafts for a native speaker to check.
const BOOKING_TEXT = {
    en: { noNumber: "No confirmed number.", checked: "Contact details checked 23 Dec 2026. Call to confirm." },
    bis: { noNumber: "Walay kumpirmadong numero.", checked: "Gisusi ang mga detalye sa kontak niadtong 23 Dis 2026. Tawag aron masiguro." },
    fil: { noNumber: "Walang kumpirmadong numero.", checked: "Sinuri ang mga detalye ng contact noong 23 Dis 2026. Tumawag para makasiguro." },
};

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

export const isClosed = (cutoff) => checkCutoff(cutoff, nowMinutes()).status === "closed";

// Full class names, because Tailwind drops any it cannot find in the code
const LEVEL_CLASS = { "Not Busy": "crowd-1", Busy: "crowd-2", "Very Busy": "crowd-3" };

// How busy a service is now. When it is not confirmed today, says that instead.
export function stateTag(row, lang) {
    if (row.today !== "confirmed") return todayLine(row, lang);
    const level = LEVEL_CLASS[row.crowd];
    return `<span class="crowd ${level ?? "crowd-0"}">${level ? '<i aria-hidden="true"><span></span><span></span><span></span></i>' : ""}<span>${escapeHtml(crowdLabel(row.crowd, lang))}</span></span>`;
}

// "Public · 3.3 km". Before the person shares a location, the area instead of the distance.
export function whereLine(f, state, t = TRANSLATIONS[state.lang] || TRANSLATIONS.en, c = CARD_TEXT[state.lang] || CARD_TEXT.en) {
    const km = hasPoint(state.origin) && hasPoint(f) ? `${formatKm(distanceKm(state.origin, f))} km` : f.barangay;
    return [f.type === "Private" ? c.fees : t.filterPublic, km]
        .map((part) => `<span class="inline-block">${escapeHtml(part)}</span>`).join(" · ");
}

// Short words for the service tiles, where "Not confirmed yet, may change anytime" does not fit. Bis and fil are drafts to check.
const TILE_TEXT = {
    en: { title: "How Busy Now", closed: "Closed", unavailable: "Not available", scheduled: "Not confirmed", unknown: "Unknown", updated: "Last Updated:", old: "This may have changed. Call before you go.", noneNow: "No more services today.",
        names: { consultation: "Consultation", prenatal: "Prenatal", vaccination: "Vaccination", refill: "Refill", medcert: "Med. certificate" } },
    bis: { title: "Unsa ka Busy Karon", closed: "Sirado na", unavailable: "Dili available", scheduled: "Wala pa masiguro", unknown: "Wala mahibaloi", updated: "Katapusang update:", old: "Basin nausab na kini. Tawag una sa dili pa ka molakaw.", noneNow: "Wala nay serbisyo karong adlawa.",
        names: { prenatal: "Prenatal", vaccination: "Bakuna", dental: "Ngipon", refill: "Tambal", medcert: "Med. certificate" } },
    fil: { title: "Gaano Ka-busy Ngayon", closed: "Sarado na", unavailable: "Hindi available", scheduled: "Di pa sigurado", unknown: "Hindi alam", updated: "Huling update:", old: "Baka nagbago na ito. Tumawag muna bago pumunta.", noneNow: "Wala nang serbisyo ngayong araw.",
        names: { prenatal: "Prenatal", vaccination: "Bakuna", dental: "Ngipin", refill: "Gamot", medcert: "Med. certificate" } },
};

// Says that a row or tile opens something
export const chevron = (size) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 text-pine ${size}"><path d="M9 5l7 7-7 7" /></svg>`;

// Closes the details and "In a Rush". data-action="close" is handled by the panel.
export const closeButton = (text) => `<button type="button" data-key="close" data-action="close" class="panel-close"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" class="h-4 w-4 shrink-0"><path d="M6 6l12 12M18 6L6 18" /></svg>${text}</button>`;

const LEVEL_TILE = { "Not Busy": "is-calm", Busy: "is-busy", "Very Busy": "is-full" };

// Whether the level is true right now, and the short words for when it is not
function busyNow(row, lang) {
    const x = TILE_TEXT[lang] || TILE_TEXT.en;
    const isOff = row.today === "unavailable" || isClosed(row.cutoff);
    return {
        isWaiting: !isOff && row.today === "scheduled",
        isLive: !isOff && row.today === "confirmed" && row.crowd in LEVEL_TILE,
        off: row.today === "unavailable" ? x.unavailable : isClosed(row.cutoff) ? x.closed : row.today === "scheduled" ? x.scheduled : x.unknown,
    };
}

// Services that cannot be counted on today stay off the cards. The details list them (facility-details.js).
// Returns "off" (staff said No), "closed" (its walk-in cutoff has passed), "waiting" (not confirmed yet) or null.
export function hiddenToday(row) {
    if (row.today === "unavailable") return "off";
    if (isClosed(row.cutoff)) return "closed";
    return row.today === "scheduled" ? "waiting" : null;
}

// How busy one service is, in a few words. "Not confirmed" has a clock and its own color, because it can still change today.
function shortState(row, lang) {
    const { isLive, isWaiting, off } = busyNow(row, lang);
    if (isWaiting) return `<span class="crowd crowd-wait"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4 shrink-0">${TODAY_LOOK.scheduled[0]}</svg>${off}</span>`;
    return isLive ? stateTag(row, lang) : `<span class="crowd crowd-0">${off}</span>`;
}

// The chosen service at one place, in a few words. null with no service chosen, because no single level stands for a whole place.
// text is null when the status is not known. ago is how old the level is, isOld when that is an hour or more.
export function shortStatus(f, state) {
    if (state.service === "all") return null;
    const x = TILE_TEXT[state.lang] || TILE_TEXT.en;
    const name = x.names[state.service] || serviceLabel(state.service, state.lang);
    const row = offeredServices(f, state.service)[0];
    if (!row) return { name, text: planText(state.lang).notHere };
    if (!hasAnswer(state)) return { name, text: null };
    const { isLive, off } = busyNow(row, state.lang);
    if (!isLive) return { name, text: off };
    return { name, text: crowdLabel(row.crowd, state.lang), level: row.crowd, ago: updatedText(row, state.lang), isOld: row.isOld };
}

// One chosen service at one place. A color and bars only for a level that is true right now.
// Pressing it opens the small window of that service (service-details.js). A service the place does not have cannot be pressed.
function busyTile(f, key, lang) {
    const x = TILE_TEXT[lang] || TILE_TEXT.en;
    const name = x.names[key] || serviceLabel(key, lang);
    const [row] = offeredServices(f, key);
    const art = `<span class="busy-art">${serviceArt(key)}</span>`;
    if (!row) return `<li><div class="busy is-off">${art}<span class="min-w-0 flex-1"><span class="busy-name">${name}</span> <span class="crowd crowd-0">${planText(lang).notHere}</span></span></div></li>`;
    const { isLive } = busyNow(row, lang);
    return `
        <li>
            <button type="button" id="busy-${f.id}-${key}" data-busy="${key}" data-at="${f.id}" aria-haspopup="dialog" class="busy ${isLive ? LEVEL_TILE[row.crowd] : hiddenToday(row) ? "is-off" : ""}">
                ${art}
                <span class="min-w-0 flex-1">
                    <span class="busy-name">${name}</span><span class="sr-only">, </span>
                    ${shortState(row, lang)}
                    <span class="sr-only">, ${escapeHtml(f.name)}</span>
                </span>
                ${chevron("hidden sm:block h-4 w-4")}
            </button>
        </li>`;
}

// "Last Updated: 23m ago". For several services it is the oldest time, so none of them looks fresher than it is.
// A level that already expired is not shown anymore, so its time only counts when there is no other.
export function updatedLine(rows, lang, name = "") {
    const all = rows.filter((row) => updatedAt(row) !== null);
    const live = all.filter((row) => busyNow(row, lang).isLive);
    const timed = live.length ? live : all;
    if (!timed.length) return "";
    const oldest = timed.reduce((a, b) => (updatedAt(b) < updatedAt(a) ? b : a));
    return `<p class="text-sm text-stone-600">${name && `${name} · `}${(TILE_TEXT[lang] || TILE_TEXT.en).updated} ${escapeHtml(updatedText(oldest, lang))}</p>`;
}

// Said once when any of these levels is an hour old or more. Nothing for a service that cannot be visited anymore.
export function oldLine(rows, lang) {
    const isOld = rows.some((row) => row.isOld && busyNow(row, lang).isLive);
    return isOld ? `<p class="text-[15px] font-semibold text-[#8F5200]">${(TILE_TEXT[lang] || TILE_TEXT.en).old}</p>` : "";
}

// Nothing the patient asked about is confirmed today: the number to call, and what to do in an emergency.
// isNone: the facility has not confirmed any service at all, so say that too.
function callFirst(f, state, isNone) {
    const x = finderText(state.lang);
    const target = callTarget(f);
    return `
        <div class="call-first">
            ${isNone ? `<p class="font-semibold text-[#5A4392]">${x.noneConfirmed}</p>` : ""}
            <p>${target ? `${x.callFirst} <a id="first-${f.id}" href="tel:${escapeHtml(target.tel)}" class="call-first-number">${escapeHtml(target.phone)}</a>` : x.noNumber}</p>
            <button type="button" id="er-${f.id}" data-open-er aria-haspopup="dialog" class="call-first-er">${x.er}${chevron("h-4 w-4 !text-current")}</button>
        </div>`;
}

// The chosen services and how busy they are. With several, also the ones that are not available, so nobody has to guess.
// With none chosen, only how many are available: the details list them.
function busyGrid(f, state) {
    if (!hasAnswer(state)) return "";
    const x = TILE_TEXT[state.lang] || TILE_TEXT.en;
    const chosen = chosenServices(state);
    const isOpen = (row) => isOpenNow(row, nowMinutes());
    if (!chosen.length) {
        const all = offeredServices(f, "all");
        const open = all.filter(isOpen).length;
        if (open) return `<button type="button" id="open-${f.id}" data-details="${f.id}" aria-haspopup="dialog" class="open-count"><span aria-hidden="true" class="h-2.5 w-2.5 shrink-0 rounded-full bg-[#2FA36B]"></span><span class="min-w-0 flex-1">${finderText(state.lang).openNow(open)}<span class="sr-only">, ${escapeHtml(f.name)}</span></span>${chevron("h-4 w-4")}</button>`;
        return all.some((row) => hiddenToday(row) === "waiting") ? callFirst(f, state, true) : `<p class="text-[15px] text-stone-600">${x.noneNow}</p>`;
    }
    const rows = chosen.flatMap((key) => offeredServices(f, key)).filter(isOpen);
    return `
        ${rows.length ? `<div class="flex flex-wrap items-baseline justify-between gap-x-3">
            <h5 class="font-semibold text-pine">${x.title}</h5>
            ${updatedLine(rows, state.lang)}
        </div>` : ""}
        ${oldLine(rows, state.lang)}
        <ul class="busy-grid ${rows.length ? "" : "!mt-0"} ${chosen.length === 1 ? "is-one" : ""}">${chosen.map((key) => busyTile(f, key, state.lang)).join("")}</ul>
        ${groupOfPlace(f, state) === "waiting" ? `<div class="mt-2.5">${callFirst(f, state, !offeredServices(f, "all").some(isOpen))}</div>` : ""}`;
}

// The walk-in cutoff of the chosen service. In the last hour, also how much time is left.
export function timeBox(f, chosen, state) {
    if (!chosen || hiddenToday(chosen) || !hasAnswer(state)) return "";
    const x = finderText(state.lang);
    const { status, left } = checkCutoff(chosen.cutoff, nowMinutes());
    const time = escapeHtml(chosen.cutoff);
    if (status === "unknown") return `<span class="font-semibold">${x.ask}</span>`;
    if (status === "closed") return `<span>${x.ended}</span><b class="is-bad">${time}</b>`;
    if (status === "open") return `<span>${x.walkIn}</span><b>${time}</b>`;
    return `<span>${x.walkIn}</span><b class="is-tight">${time}</b><span class="time-left">${x.left(left)} ${x.checkMap}</span>`;
}

// Takes a list that is already filtered (see filterFacilities).
// Each data-live part is redrawn in place when the status or the time changes. It must be fully empty to be hidden.
function buildFacilityRows(list, state, t) {
    if (list.length === 0) {
        return `
        <div class="rounded-2xl border border-stoneborder bg-white p-8 sm:p-10 text-center space-y-4">
            <p class="font-medium">${chosenServices(state).length && hasAnswer(state) ? finderText(state.lang).noneOpen : t.emptyState}</p>
            <button type="button" id="btn-show-all" class="btn">${t.showAll}</button>
        </div>
        `;
    }
    const cards = (places) => places.map((f) => buildCard(f, state, t)).join("");
    if (!chosenServices(state).length || !hasAnswer(state)) return cards(list);
    // Headings and cards are side by side in the list, so refreshTimes can move a card to another group.
    // A card without a group is only still here because it has the focus.
    return ["all", "some", "waiting"].map((group) => {
        const places = list.filter((f) => (groupOfPlace(f, state) ?? "some") === group);
        return places.length ? groupHeading(group, places.length, state) + cards(places) : "";
    }).join("");
}

// The places that have all the chosen services, the ones that have some, and the ones to call first.
// With one service the first group needs no heading: the title of the list already says it.
function groupHeading(group, count, state) {
    const x = finderText(state.lang);
    const chosen = chosenServices(state).length;
    if (chosen === 1 && group !== "waiting") return "";
    const text = { all: x.hasAll(chosen), some: x.hasSome, waiting: x.waiting }[group];
    return `<h3 data-group="${group}" class="group-title ${group === "waiting" ? "is-waiting" : ""}">${text} <span>${x.places(count)}</span></h3>`;
}

// Only what helps to choose a place. Everything else is in the details panel (facility-details.js).
function buildCard(f, state, t) {
    const c = CARD_TEXT[state.lang] || CARD_TEXT.en;
    const x = finderText(state.lang);
    const chosen = state.service === "all" ? null : offeredServices(f, state.service)[0];
    const target = callTarget(f); // can be another office. Only the label for screen readers says so.
    const action = (word) => `aria-label="${escapeHtml(`${word}: ${f.name}`)}"`;

    return `
        <article data-facility-card="${f.id}" tabindex="-1" aria-labelledby="facility-${f.id}" class="place">
            <div class="place-body">
                <div class="place-top">
                    <img src="${f.image}" alt="" class="place-photo" onerror="this.style.visibility='hidden'" />
                    <div class="min-w-0">
                        <div data-live class="mb-1.5 text-sm empty:hidden">${f.id === state.trustedId ? trustedBadge(f, planText(state.lang)) : ""}</div>
                        <h4 id="facility-${f.id}" class="place-name">${f.name}</h4>
                        <p data-live class="mt-1 text-[15px] text-stone-600">${whereLine(f, state, t, c)}</p>
                        <div data-live class="mt-1 font-semibold text-[#B3261E] empty:hidden">${doctorToday(f) === false ? c.noDoctor : ""}</div>
                    </div>
                    <div data-live class="place-time">${timeBox(f, chosen, state)}</div>
                </div>

                <div data-live class="mt-5 empty:hidden">${busyGrid(f, state)}</div>

                <div class="place-acts">
                    ${target ? `<a href="tel:${target.tel}" aria-label="${escapeHtml(`${c.call}: ${target.name || f.name}, ${target.phone}`)}" class="btn btn-call">${c.call}</a>` : ""}
                    <button type="button" data-directions="${f.id}" ${action(x.directions)} class="btn">${x.directions}</button>
                    <button type="button" data-details="${f.id}" ${action(x.details)} aria-haspopup="dialog" class="btn">${x.details}</button>
                </div>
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
        title: "What to Bring", confirm: "Requirements differ. Call the facility to confirm.",
        consultation: ["Valid ID", "PhilHealth ID, if you have one", "Your medicines or a list of them", "Old test results"],
        prenatal: ["Valid ID", "PhilHealth ID, if you have one", "Mother and Child Book", "Past ultrasound and lab results"],
        vaccination: ["Child's vaccination record or Mother and Child Book", "Parent or guardian's valid ID"],
        dental: ["Valid ID", "PhilHealth ID, if you have one", "Your medicines or a list of them"],
        refill: ["Prescription", "Valid ID", "Medicine box or packet"],
        lab: ["Doctor's lab request", "Valid ID", "Ask first if you need to fast"],
        medcert: ["Valid ID", "Any form from your school or employer", "Money for a possible fee"],
    },
    bis: {
        title: "Unsay Dad-on", confirm: "Lahi-lahi ang kinahanglan. Tawag usa sa pasilidad.",
        consultation: ["Valid ID", "PhilHealth ID, kung naa", "Imong tambal o lista niini", "Daan nga resulta sa test"],
        prenatal: ["Valid ID", "PhilHealth ID, kung naa", "Mother and Child Book", "Daan nga resulta sa ultrasound ug lab"],
        vaccination: ["Rekord sa bakuna o Mother and Child Book", "Valid ID sa ginikanan o guardian"],
        dental: ["Valid ID", "PhilHealth ID, kung naa", "Imong tambal o lista niini"],
        refill: ["Reseta", "Valid ID", "Kahon o pakete sa tambal"],
        lab: ["Lab request gikan sa doktor", "Valid ID", "Pangutana kung kinahanglan mag-fasting"],
        medcert: ["Valid ID", "Porma gikan sa eskwelahan o trabaho", "Kwarta kung naay bayad"],
    },
    fil: {
        title: "Mga Dadalhin", confirm: "Iba-iba ang kailangan. Tumawag muna sa pasilidad.",
        consultation: ["Valid ID", "PhilHealth ID, kung mayroon", "Iyong mga gamot o listahan nito", "Mga lumang resulta ng test"],
        prenatal: ["Valid ID", "PhilHealth ID, kung mayroon", "Mother and Child Book", "Mga dating resulta ng ultrasound at lab"],
        vaccination: ["Rekord ng bakuna o Mother and Child Book", "Valid ID ng magulang o guardian"],
        dental: ["Valid ID", "PhilHealth ID, kung mayroon", "Iyong mga gamot o listahan nito"],
        refill: ["Reseta", "Valid ID", "Kahon o pakete ng gamot"],
        lab: ["Lab request mula sa doktor", "Valid ID", "Itanong kung kailangang mag-fasting"],
        medcert: ["Valid ID", "Form mula sa paaralan o trabaho", "Pambayad kung may bayad"],
    },
};

// Travel time words. Bisaya and Filipino are drafts for a native speaker to check.
const clockText = (state) => (DEMO_CLOCK ? `${finderText(state.lang).clock} ${formatTime(nowMinutes())}.` : "");

export const offers = (f, service) => offeredServices(f, service).length > 0;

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
    if (emergency || !services.length || chosenServices(state).length) return "";
    const x = SEARCH_TEXT[state.lang] || SEARCH_TEXT.en;
    return `<div class="mt-3 rounded-xl bg-pine-light p-3 space-y-2"><p class="text-base font-semibold text-ink">${x.mean}</p><div class="flex flex-wrap gap-2">${services.map((key) => `<button type="button" data-suggest="${key}" class="${HELP_BUTTON} border-2 border-pine bg-white hover:bg-pine-light text-pine focus-visible:ring-pine">${serviceLabel(key, state.lang)}</button>`).join("")}</div></div>`;
}

function resultsTitle(state) {
    const x = finderText(state.lang);
    const chosen = chosenServices(state);
    const what = !chosen.length ? x.all : chosen.length > 2 ? x.several(chosen.length) : chosen.map((key) => serviceLabel(key, state.lang)).join(" + ");
    return hasPoint(state.origin) ? x.nearYou(what) : x.inCity(what);
}

function resultsNote(list, state) {
    const x = finderText(state.lang);
    const isChosen = chosenServices(state).length > 0 && hasAnswer(state);
    const waiting = isChosen ? list.filter((f) => groupOfPlace(f, state) === "waiting").length : 0;
    const byLevel = isChosen && list.length > waiting;
    const hint = hasPoint(state.origin) ? (byLevel ? x.sorted : x.sortedKm) : byLevel ? x.sortedBusy : "";
    return [isChosen ? x.found(list.length - waiting, waiting).trim() : `${x.places(list.length)}.`, hint, clockText(state)].filter(Boolean).join(" ");
}

const OVERLAP_PX = 112; // how far the sheet sits over the hero before any scrolling (-mt-28 in styles.css)

// Returns a function that refreshes the times in place. Give it the facilities again when their status changed.
export function renderPatientView(container, facilities, state, callbacks) {
    const t = TRANSLATIONS[state.lang] || TRANSLATIONS.en;
    const x = finderText(state.lang);
    const chip = (attribute, isOn, label) => `<button type="button" ${attribute} aria-pressed="${isOn}" class="chip whitespace-nowrap">${label}</button>`;

    container.innerHTML = `
        <!-- The place the patient saved, or the offer to save one (trusted-bar.js) -->
        <div id="trusted-place" class="contents"></div>

        <div id="hero" class="hero bg-pine-light pb-28 md:pb-36">
            <div class="wrap hero-grid relative">
                <div>
                    <h1 class="hero-title">${t.headline}</h1>
                    <p class="hero-lead md:hidden">${t.phoneSubtitle}</p>
                    <p class="mt-3 hidden max-w-[30em] text-lg md:block">${t.subtitle}</p>
                    <p class="mt-3 hidden md:block">${x.mapCount(callbacks.mapCount)}</p>
                </div>
                <div class="relative min-w-0">
                    <div id="hero-map"></div>
                    <p class="absolute bottom-1.5 left-0 w-fit rounded bg-white/80 px-1.5 text-[11px] text-[#3F6257] md:static md:px-2 md:py-0.5 md:text-xs md:ml-auto md:mt-1.5"><span class="hidden md:inline">Map data </span>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" class="underline underline-offset-2">OpenStreetMap contributors</a></p>
                </div>
            </div>
            <!-- Phones only: the name of the pin that is up now (phone-hero.js) -->
            <span id="pin-tag" aria-hidden="true" class="pin-tag"></span>
        </div>

        <div class="sheet"><div class="wrap">
            <section class="finder" aria-labelledby="finder-title">
                <div class="tiles-top">
                    <h2 id="finder-title">${x.title}</h2>
                    <button type="button" id="btn-clear-services" class="btn-text">${x.clear}</button>
                </div>
                <div role="group" aria-labelledby="finder-title" class="tiles tiles-7">
                    ${SERVICES.map((key) => serviceTile(key, state)).join("")}
                </div>
                <!-- "Plan My Visit", only with two or more services chosen. Always on the page, so screen readers announce it. -->
                <div id="plan-offer" role="status"></div>
                <form id="hero-search-form" class="mt-4">
                    <div class="flex gap-2">
                        <input id="service-search" type="search" value="${escapeHtml(state.searchQuery)}" placeholder="${t.searchPlaceholder}" aria-label="${t.searchPlaceholder}" class="field min-w-0 flex-1 placeholder:text-stone-500" />
                        <button type="submit" class="btn">${t.searchBtn}</button>
                    </div>
                    <!-- Always on the page, so screen readers announce what appears inside -->
                    <div id="search-emergency" role="alert">${emergencyPanel(state)}</div>
                    <div id="search-suggest" role="status">${suggestionPanel(state)}</div>
                </form>

            </section>
        </div>
        <div class="wrap">
            <section id="results" aria-labelledby="results-title" class="mt-7 min-w-0 scroll-mt-24 pb-14">
                <h2 id="results-title" class="text-xl sm:text-2xl font-semibold leading-tight text-pine"></h2>
                <p id="results-count" role="status" class="mt-1 text-[15px] text-stone-600"></p>

                <div class="mt-4 mb-4 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    ${chip('data-type="all"', state.type === "all", t.filterAll)}
                    ${chip('data-type="Public"', state.type === "Public", t.filterPublic)}
                    ${chip('data-type="Private"', state.type === "Private", t.filterPrivate)}
                </div>

                <p id="live-notice" role="status" class="${LIVE_NOTICE_CLASS}">${liveNotice(state)}</p>
                <div id="facility-list" class="place-list"></div>
                <p class="mt-6 text-sm text-stone-600">${(BOOKING_TEXT[state.lang] || BOOKING_TEXT.en).checked}</p>
            </section>
        </div></div>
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
    // No single level stands for a whole place, so the tag says how many services are available
    const updateTag = bindPinTag(hero, (id) => {
        const f = facilities.find((place) => place.id === id);
        if (!f) return null;
        const open = hasAnswer(state) ? offeredServices(f, "all").filter((row) => isOpenNow(row, nowMinutes())).length : 0;
        return { name: f.shortName || f.name, level: open ? `<span class="crowd crowd-1">${x.tagOpen(open)}</span>` : "" };
    });
    const listEl = $("#facility-list");

    // Screen readers read the count out, so touch it only when it changes
    const setText = (selector, text) => {
        const el = $(selector);
        if (el.textContent !== text) el.textContent = text;
    };

    const updateSummary = (list) => {
        setText("#results-title", resultsTitle(state));
        setText("#results-count", resultsNote(list, state));
    };

    // Draws the whole list again. For a new service, search or filter.
    const updateListOnly = () => {
        const list = filterFacilities(facilities, state);
        listEl.innerHTML = buildFacilityRows(list, state, t);
        $("#btn-show-all")?.addEventListener("click", callbacks.onResetFilters);
        updateSummary(list);
    };
    updateListOnly();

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
        chooseServices([key]);
        // The button that was pressed is gone, so move to the tile it chose
        $(`[data-service="${key}"]`).focus();
        showChoice();
    });

    // After choosing a service: the services at the top of the screen and the hospitals right under them,
    // so the change can be seen and another service is one tap away
    const isCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const showChoice = () => $(".tiles-top").scrollIntoView({ behavior: isCalm() ? "auto" : "smooth", block: "start" });

    const showResults = () => {
        // Do not scroll the emergency panel out of sight
        const target = helpShown.emergency ? emergencyEl : $("#results");
        target.scrollIntoView({ behavior: isCalm() ? "auto" : "smooth", block: helpShown.emergency ? "center" : "start" });
    };
    $("#hero-search-form").addEventListener("submit", (e) => {
        e.preventDefault();
        showResults();
    });

    // Update in place (no full re-render) so keyboard focus stays on the tile
    let shownOffer = "";
    const drawChoice = () => {
        const chosen = chosenServices(state);
        container.querySelectorAll("[data-service]").forEach((tile) => tile.setAttribute("aria-pressed", String(chosen.includes(tile.dataset.service))));
        $("#btn-clear-services").classList.toggle("hidden", !chosen.length);
        const offer = chosen.length < 2 ? "" : `
            <div class="plan-offer">
                <div class="min-w-0 flex-1"><h3>${x.planTitle(chosen.length)}</h3><p>${x.planText}</p></div>
                <button type="button" id="btn-plan" class="btn btn-main w-full sm:w-auto">${planText(state.lang).open}</button>
            </div>`;
        if (offer !== shownOffer) $("#plan-offer").innerHTML = shownOffer = offer;
    };
    const chooseServices = (services) => {
        callbacks.onChangeServices(services);
        drawChoice();
        updateSearchHelp();
        updateListOnly();
    };
    // Each tap adds a service, or takes it away again
    container.querySelectorAll("[data-service]").forEach((tile) => {
        tile.addEventListener("click", () => {
            const key = tile.dataset.service;
            const chosen = chosenServices(state);
            chooseServices(chosen.includes(key) ? chosen.filter((other) => other !== key) : [...chosen, key]);
            showChoice();
        });
    });
    $("#btn-clear-services").addEventListener("click", () => {
        chooseServices([]);
        $("[data-service]").focus({ preventScroll: true }); // the button that was pressed is gone
    });
    drawChoice();

    const typeChips = container.querySelectorAll("[data-type]");
    typeChips.forEach((button) => {
        button.addEventListener("click", () => {
            state.type = button.dataset.type;
            typeChips.forEach((other) => other.setAttribute("aria-pressed", String(other.dataset.type === state.type)));
            updateListOnly();
        });
    });

    $("#plan-offer").addEventListener("click", (e) => e.target.closest("#btn-plan") && callbacks.onOpenPlan());

    listEl.addEventListener("click", (e) => {
        const directions = e.target.closest("[data-directions]");
        if (directions) return callbacks.onDirections(directions.dataset.directions);
        const busy = e.target.closest("[data-busy]");
        if (busy) {
            busy.focus({ preventScroll: true }); // Safari does not focus a button that is tapped
            return callbacks.onService(busy.dataset.at, busy.dataset.busy);
        }
        if (e.target.closest("[data-open-er]")) return callbacks.onOpenEr();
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
        updateTag();
        showNotice($("#live-notice"), state);

        // A service that closes can take its facility out of the "Not Busy" list, so match cards by facility.
        // A card that holds focus stays until the person has moved on.
        const cards = new Map([...listEl.querySelectorAll("[data-facility-card]")].map((card) => [card.dataset.facilityCard, card]));
        const matching = filterFacilities(facilities, state);
        const kept = facilities.filter((f) => !matching.includes(f) && cards.get(f.id)?.contains(document.activeElement));
        const list = [...matching, ...kept];
        updateSummary(matching);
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
        listEl.querySelectorAll("[data-group]").forEach((title) => title.remove()); // The fresh ones have the new counts
        [...fresh.content.children].forEach((freshCard, i) => {
            const card = cards.get(freshCard.dataset.facilityCard) || freshCard;
            if (card !== freshCard) refreshCard(card, freshCard);
            if (listEl.children[i] !== card) listEl.insertBefore(card, listEl.children[i] || null);
        });
        // Moving a card drops its focus
        if (focused?.isConnected && document.activeElement !== focused) focused.focus({ preventScroll: true });
    }

    return refreshTimes;
}