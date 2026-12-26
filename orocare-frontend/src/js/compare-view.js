import { DEMO_CLOCK, nowMinutes, todayText } from "./clock.js";
import { checkTrip, formatTime, MAX_TRIP_MINUTES, parseTripMinutes } from "./cutoff.js";
import { escapeHtml } from "./escape-html.js";
import { LIVE_NOTICE_CLASS, liveNotice, offeredServices, serviceLabel, sharedService, showNotice, stateTag } from "./patientView.js";
import { tripMinutes } from "./recommend.js";
import { doctorToday, updatedText } from "./service-status.js";

const COLUMN_LETTERS = ["A", "B"];
const NOTHING = "—";

// Bisaya and Filipino are drafts for a native speaker to check.
const COMPARE_TEXT = {
    en: {
        back: "Back to results", demo: "Demo",
        intro: "Enter your minutes to each place, with waiting and walking.",
        warning: "Sample data. Nothing is reserved. Not for care decisions.",
        facility: "Facility", verdict: "Will you make it?", desk: "Line", minutes: "Travel minutes",
        arrival: "You arrive", cutoff: "Walk-in cutoff", doctor: "Doctor today", call: "Call",
        status: {
            ask: "How long is your trip?",
            ok: "You should make it",
            soon: "Cutting it close",
            late: "You may miss the cutoff",
            closed: "Walk-ins closed for today",
            unavailable: "Not available today",
            unknown: "Call to confirm the cutoff",
        },
        tomorrow: "tomorrow", reported: "Updated", yes: "Yes", no: "No", doctorUnknown: "Not confirmed",
        callConfirm: "Call to confirm", noNumber: "No confirmed number",
        ask: "Ask the desk", question: "“Will you still take walk-ins when I arrive? What should I bring?”",
        note: "A printout cannot update. Recheck before traveling.", print: "Print for family", printed: "Printed",
    },
    bis: {
        back: "Balik sa mga resulta", demo: "Demo",
        intro: "Ibutang ang imong minuto padulong sa matag lugar, apil ang paghulat ug paglakaw.",
        warning: "Pananglitan lang kini. Walay gireserba. Dili para sa mga desisyon sa pagpatambal.",
        facility: "Pasilidad", verdict: "Makaabot ba ka?", desk: "Linya", minutes: "Minuto sa biyahe",
        arrival: "Imong pag-abot", cutoff: "Cutoff sa walk-in", doctor: "Doktor karon", call: "Tawag",
        status: {
            ask: "Unsa kadugay imong biyahe?",
            ok: "Makaabot ra ka",
            soon: "Hapit na ang cutoff",
            late: "Basin dili ka makaabot sa cutoff",
            closed: "Sirado na ang walk-in karong adlawa",
            unavailable: "Walay serbisyo karon",
            unknown: "Tawag aron masiguro ang cutoff",
        },
        tomorrow: "ugma", reported: "Gi-update", yes: "Oo", no: "Wala", doctorUnknown: "Wala pa makumpirma",
        callConfirm: "Tawag aron masiguro", noNumber: "Walay kumpirmadong numero",
        ask: "Pangutana sa desk", question: "“Modawat pa ba mo og walk-in inig-abot nako? Unsa ang akong dad-on?”",
        note: "Dili ma-update ang giprinta. Susiha pag-usab sa dili pa mobiyahe.", print: "I-print para sa pamilya", printed: "Giprinta",
    },
    fil: {
        back: "Bumalik sa mga resulta", demo: "Demo",
        intro: "Ilagay ang iyong minuto papunta sa bawat lugar, kasama ang paghihintay at paglalakad.",
        warning: "Halimbawa lang ito. Walang nakareserba. Hindi para sa mga desisyon sa pagpapagamot.",
        facility: "Pasilidad", verdict: "Aabot ka ba?", desk: "Pila", minutes: "Minuto ng biyahe",
        arrival: "Iyong pagdating", cutoff: "Cutoff ng walk-in", doctor: "Doktor ngayon", call: "Tawagan",
        status: {
            ask: "Gaano katagal ang biyahe mo?",
            ok: "Aabot ka",
            soon: "Gahol sa oras",
            late: "Baka hindi ka umabot sa cutoff",
            closed: "Sarado na ang walk-in ngayong araw",
            unavailable: "Walang serbisyo ngayon",
            unknown: "Tumawag para makasiguro sa cutoff",
        },
        tomorrow: "bukas", reported: "Na-update", yes: "Oo", no: "Wala", doctorUnknown: "Hindi pa kumpirmado",
        callConfirm: "Tumawag para makasiguro", noNumber: "Walang kumpirmadong numero",
        ask: "Magtanong sa desk", question: "“Tumatanggap pa ba kayo ng walk-in pagdating ko? Ano ang kailangan kong dalhin?”",
        note: "Hindi naa-update ang naka-print. Suriin muli bago bumiyahe.", print: "I-print para sa pamilya", printed: "Na-print",
    },
};

function icon(paths, sizeClass) {
    return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${sizeClass} shrink-0">${paths}</svg>`;
}

const ARROW_LEFT = '<path d="M19 12H5M11 6l-6 6 6 6" />';
const CHEVRON_DOWN = '<path d="M6 9l6 6 6-6" />';
const PRINTER = '<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" /><rect x="7" y="14" width="10" height="7" rx="1" />';
const INFO = '<circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.01" />';
const CHECK = '<circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.7 2.7L16 9.5" />';
const CLOCK = '<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />';
const ALERT = '<path d="M12 4 2.5 20h19L12 4z" /><path d="M12 10v4M12 17v.01" />';

const STATUS_LOOK = {
    ask: [INFO, "bg-paper border-stoneborder text-ink"],
    unknown: [INFO, "bg-paper border-stoneborder text-ink"],
    ok: [CHECK, "bg-pine-light border-pine/30 text-pine-dark"],
    soon: [CLOCK, "bg-oro-light border-[#8F5200]/30 text-[#8F5200]"],
    unavailable: [ALERT, "bg-[#FDF2F2] border-[#B3261E]/30 text-[#B3261E]"],
    late: [ALERT, "bg-[#FDF2F2] border-[#B3261E]/30 text-[#B3261E]"],
    closed: [ALERT, "bg-[#FDF2F2] border-[#B3261E]/30 text-[#B3261E]"],
};

const facilitiesOffering = (facilities, service) => facilities.filter((f) => offeredServices(f, service).length > 0);

// What the screen starts with: the two facilities in state.picks, and the trip to each if it is known. The caller keeps this object, so language and tab changes do not lose it.
export function createComparison(facilities, state) {
    return {
        service: sharedService(facilities, state),
        cards: state.picks.map((facilityId) => {
            const minutes = tripMinutes(facilities.find((f) => f.id === facilityId), state);
            return { facilityId, minutes: String(minutes ?? "") };
        }),
    };
}

function verdictHtml(kind, t) {
    const [paths, look] = STATUS_LOOK[kind];
    return `
        <div class="flex flex-1 flex-col gap-1.5 rounded-xl border px-3 py-3 sm:flex-row sm:items-center sm:gap-2.5 ${look}">
            ${icon(paths, "w-5 h-5")}<span class="text-base font-bold leading-snug">${t.status[kind]}</span>
        </div>`;
}

// The verdict already says "closed" or "not available", so the line is left out then
function lineHtml(desk, kind, lang, t) {
    const line = kind === "closed" || kind === "unavailable" ? NOTHING : stateTag(desk, lang);
    const updated = updatedText(desk, lang);
    return `<div>${line}</div>${updated ? `<p class="mt-1 text-sm text-stone-600">${t.reported} ${escapeHtml(updated)}</p>` : ""}`;
}

const timeHtml = (text) => `<span class="whitespace-nowrap text-xl font-bold tabular-nums">${escapeHtml(text)}</span>`;

function arrivalHtml(arrival, t) {
    if (arrival === null) return NOTHING;
    return timeHtml(formatTime(arrival)) + (arrival >= 1440 ? `<span class="text-sm font-semibold">${t.tomorrow}</span>` : "");
}

// An unavailable service shows no cutoff
function cutoffHtml(desk, cutoff, t) {
    if (desk.today === "unavailable") return NOTHING;
    return cutoff === null ? escapeHtml(desk.cutoff ?? t.callConfirm) : timeHtml(desk.cutoff);
}

function doctorText(f, t) {
    const doctor = doctorToday(f);
    if (doctor === null) return t.doctorUnknown;
    return doctor ? t.yes : t.no;
}

function phoneHtml(f, t) {
    const link = (tel, label) => `<a href="tel:${tel}" class="btn w-full max-w-[240px] px-2">${label}</a>`;
    if (f.tel) return link(f.tel, f.phone);
    const other = f.booking?.referTo;
    return `<p>${t.noNumber}</p>${other?.tel ? `<div class="mt-2">${link(other.tel, `${other.name} ${other.phone}`)}</div>` : ""}`;
}

// Everything in a column that depends on the choice of facility, the minutes, the status or the clock
function columnContent(f, card, service, lang, t) {
    const [desk] = offeredServices(f, service);
    const isUnavailable = desk.today === "unavailable";
    const minutes = parseTripMinutes(card.minutes);
    const { status, cutoff, arrival } = checkTrip(isUnavailable ? null : desk.cutoff, minutes, nowMinutes());
    let kind = status === "open" ? "ask" : status;
    if (isUnavailable) kind = "unavailable";

    return {
        kind,
        parts: {
            name: escapeHtml(f.name),
            verdict: verdictHtml(kind, t),
            line: lineHtml(desk, kind, lang, t),
            minutes: String(minutes ?? NOTHING),
            arrival: arrivalHtml(arrival, t),
            cutoff: cutoffHtml(desk, cutoff, t),
            doctor: doctorText(f, t),
            phone: phoneHtml(f, t),
        },
    };
}

// The select is invisible on top of the name, because a select cuts long names off in a narrow column
function chooserHtml(card, index, options, t) {
    return `
        <div class="relative flex flex-1 items-center justify-between gap-1 min-h-[52px] rounded-xl border-[1.5px] border-[#7E9C91] bg-white px-3 py-2 focus-within:ring-2 focus-within:ring-pine print:border-0 print:p-0">
            <span data-part="name" data-col="${index}" aria-hidden="true" class="min-w-0 break-words text-base font-bold leading-snug text-ink"></span>
            <span class="text-pine print:hidden">${icon(CHEVRON_DOWN, "w-5 h-5")}</span>
            <select id="compare-facility-${index}" aria-label="${t.facility} ${COLUMN_LETTERS[index]}" class="absolute inset-0 h-full w-full cursor-pointer text-base opacity-0 print:hidden">
                ${options.map((f) => `<option value="${f.id}" ${f.id === card.facilityId ? "selected" : ""}>${escapeHtml(f.name)}</option>`).join("")}
            </select>
        </div>`;
}

function minutesHtml(card, index, t) {
    return `
        <input id="compare-minutes-${index}" aria-label="${t.minutes}, ${t.facility} ${COLUMN_LETTERS[index]}" type="number" inputmode="numeric" min="1" max="${MAX_TRIP_MINUTES}" step="1" value="${escapeHtml(card.minutes)}"
            class="field max-w-[120px] text-xl font-bold print:hidden" />
        <span data-part="minutes" data-col="${index}" class="hidden print:inline"></span>`;
}

const ROW_CLASS = "grid grid-cols-2 gap-x-3 gap-y-1.5 py-4 sm:grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)] sm:gap-x-6 print:grid-cols-[130px_minmax(0,1fr)_minmax(0,1fr)] print:py-2.5";
const LABEL_CLASS = "col-span-2 text-left text-sm font-semibold text-stone-600 sm:col-span-1 sm:self-center sm:text-base print:col-span-1";
const CELL_CLASS = "flex min-w-0 flex-col text-left text-base font-normal text-ink sm:justify-center";

// Browsers drop table meaning when a table is laid out as a grid, so the roles are written out
function tableHtml(cards, options, t) {
    const row = (label, cell) => `
        <tr role="row" class="${ROW_CLASS}">
            <th role="rowheader" scope="row" class="${LABEL_CLASS}">${label}</th>
            ${cards.map(cell).join("")}
        </tr>`;
    const factRow = (label, part) => row(label, (_, i) => `<td role="cell" data-part="${part}" data-col="${i}" class="${CELL_CLASS}"></td>`);

    return `
        <table role="table" aria-labelledby="compare-title" class="block rounded-2xl border border-stoneborder bg-white px-3 sm:px-6 print:border-0 print:p-0">
            <thead role="rowgroup" class="block">
                <tr role="row" class="${ROW_CLASS}">
                    <th role="columnheader" scope="col" class="${LABEL_CLASS}">${t.facility}</th>
                    ${cards.map((card, i) => `<th role="columnheader" scope="col" id="compare-column-${i}" class="${CELL_CLASS}">${chooserHtml(card, i, options, t)}</th>`).join("")}
                </tr>
            </thead>
            <tbody role="rowgroup" class="block divide-y divide-stoneborder border-t border-stoneborder">
                ${factRow(t.verdict, "verdict")}
                ${factRow(t.desk, "line")}
                ${row(t.minutes, (card, i) => `<td role="cell" class="${CELL_CLASS}">${minutesHtml(card, i, t)}</td>`)}
                ${factRow(t.arrival, "arrival")}
                ${factRow(t.cutoff, "cutoff")}
                ${factRow(t.doctor, "doctor")}
                ${factRow(t.call, "phone")}
            </tbody>
        </table>`;
}

function screenHtml(state, options, t) {
    const { service, cards } = state.comparison;
    return `
        <div id="compare-screen" class="wrap py-5 sm:py-8 print:p-0">
            <div class="flex flex-wrap items-center justify-between gap-x-4">
                <button type="button" id="btn-compare-back" class="btn-text print:hidden">${icon(ARROW_LEFT, "w-5 h-5")}<span>${t.back}</span></button>
                <p id="compare-now" class="text-sm text-stone-600"></p>
            </div>

            <h1 id="compare-title" tabindex="-1" class="mt-2 text-[28px] font-semibold leading-tight text-pine focus:outline-none">${serviceLabel(service, state.lang)}</h1>
            <p class="mt-2 text-base text-ink print:hidden">${t.intro}</p>
            <p id="compare-live-notice" role="status" class="mt-4 ${LIVE_NOTICE_CLASS}">${liveNotice(state)}</p>
            <p id="compare-announcer" aria-live="polite" class="sr-only"></p>

            <div class="mt-6 print:mt-3">${tableHtml(cards, options, t)}</div>
            <p class="mt-3 text-sm text-[#8F5200]">${t.warning}</p>

            <div class="mt-8 print:mt-4">
                <h2 class="text-lg font-bold text-ink">${t.ask}</h2>
                <p class="mt-1 text-base text-ink">${t.question}</p>
            </div>
            <button type="button" id="btn-print" class="btn-text mt-6 print:hidden">${icon(PRINTER, "w-5 h-5")}<span>${t.print}</span></button>
            <p class="hidden print:block mt-3 text-sm">${t.note} <span id="compare-printed"></span></p>
        </div>`;
}

// state.comparison comes from createComparison and is updated as the person types or chooses.
// Returns a function that refreshes the times in place. Give it the facilities again when their status changed.
export function renderCompareView(container, facilities, state, onBack) {
    const { lang } = state;
    const t = COMPARE_TEXT[lang] || COMPARE_TEXT.en;
    const { service, cards } = state.comparison;

    container.innerHTML = screenHtml(state, facilitiesOffering(facilities, service), t);

    const announcer = container.querySelector("#compare-announcer");
    const selects = cards.map((_, i) => container.querySelector(`#compare-facility-${i}`));
    const shown = cards.map(() => ({ kind: null, parts: {} }));

    // Changes only what is different, so focus and typed text stay. Returns what to read out, if anything.
    function updateColumn(index) {
        const card = cards[index];
        const facility = facilities.find((f) => f.id === card.facilityId);
        const { kind, parts } = columnContent(facility, card, service, lang, t);
        const before = shown[index];

        Object.entries(parts).forEach(([name, html]) => {
            if (before.parts[name] !== html) container.querySelector(`[data-part="${name}"][data-col="${index}"]`).innerHTML = html;
        });
        shown[index] = { kind, parts };

        // Without this, screen readers would read every option as the column's name
        container.querySelector(`#compare-column-${index}`).setAttribute("aria-label", facility.name);
        // The other column's facility cannot be chosen here too
        const other = cards[1 - index]?.facilityId;
        [...selects[index].options].forEach((option) => {
            option.disabled = option.value === other;
        });
        return before.kind !== null && before.kind !== kind ? `${facility.name}: ${t.status[kind]}.` : "";
    }

    function refresh() {
        showNotice(container.querySelector("#compare-live-notice"), state);
        const time = formatTime(nowMinutes());
        container.querySelector("#compare-now").textContent = [DEMO_CLOCK && t.demo, todayText(), time].filter(Boolean).join(" · ");
        container.querySelector("#compare-printed").textContent = `${t.printed} ${todayText()} ${time}${DEMO_CLOCK ? ` (${t.demo.toLowerCase()})` : ""}`;
        const news = cards.map((_, index) => updateColumn(index)).filter(Boolean);
        if (news.length) announcer.textContent = news.join(" ");
    }

    cards.forEach((card, index) => {
        const input = container.querySelector(`#compare-minutes-${index}`);

        selects[index].addEventListener("change", (e) => {
            card.facilityId = e.target.value;
            announcer.textContent = ""; // it may name the facility that was just replaced
            refresh();
        });

        input.addEventListener("input", () => {
            card.minutes = input.value;
            refresh();
        });
        // Once typing is finished, show the number actually used (1 to 300)
        input.addEventListener("change", () => {
            card.minutes = String(parseTripMinutes(input.value) ?? "");
            input.value = card.minutes;
            refresh();
        });
    });

    container.querySelector("#btn-compare-back").addEventListener("click", onBack);
    container.querySelector("#btn-print").addEventListener("click", () => window.print());

    refresh();
    return (latest = facilities) => {
        facilities = latest;
        refresh();
    };
}
