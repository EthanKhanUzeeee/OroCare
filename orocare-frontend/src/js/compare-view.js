import { DEMO_CLOCK, nowMinutes, todayText } from "./clock.js";
import { checkTrip, formatTime } from "./cutoff.js";
import { escapeHtml } from "./escape-html.js";
import { finderText } from "./finder-text.js";
import { distanceKm, formatKm, hasPoint } from "./geo.js";
import { callTarget, LIVE_NOTICE_CLASS, liveNotice, offeredServices, serviceLabel, sharedService, showNotice, stateTag } from "./patientView.js";
import { doctorToday, updatedText } from "./service-status.js";

const COLUMN_LETTERS = ["A", "B"];
const NOTHING = "—";

// Bisaya and Filipino are drafts for a native speaker to check.
const COMPARE_TEXT = {
    en: {
        back: "Back to results", demo: "Demo",
        warning: "Sample data. Nothing is reserved. Not for care decisions.",
        title: "Comparing for", change: "Change", walkIns: "Walk-ins", before: "Before", busy: "How busy now", distance: "Distance", cost: "Type", isPublic: "Public", fees: "Private, fees apply", noDistance: "Use your location to see this", go: "Go or call", directions: "Directions", goesTo: (name) => `Calls go to the ${name}.`,
        facility: "Facility",
        doctor: "Doctor today", call: "Call",
        status: {
            closed: "Walk-ins closed for today",
            unavailable: "Not available today",
            unknown: "Call to confirm the cutoff",
        },
        reported: "Updated", yes: "Yes", no: "No", doctorUnknown: "Not confirmed",
        noNumber: "No confirmed number",
        ask: "When you call, ask", question: "“Will you still take walk-ins when I arrive? What should I bring?”",
        note: "A printout cannot update. Recheck before traveling.", print: "Print for family", printed: "Printed",
    },
    bis: {
        back: "Balik sa mga resulta", demo: "Demo",
        warning: "Pananglitan lang kini. Walay gireserba. Dili para sa mga desisyon sa pagpatambal.",
        title: "Gitandi para sa", change: "Usba", walkIns: "Walk-in", before: "Sa wala pa ang", busy: "Unsa ka busy karon", distance: "Gilay-on", cost: "Matang", isPublic: "Publiko", fees: "Pribado, adunay bayad", noDistance: "Gamita ang imong lokasyon aron makita", go: "Adto o tawag", directions: "Direksyon", goesTo: (name) => `Ang tawag moadto sa ${name}.`,
        facility: "Pasilidad",
        doctor: "Doktor karon", call: "Tawag",
        status: {
            closed: "Sirado na ang walk-in karong adlawa",
            unavailable: "Walay serbisyo karon",
            unknown: "Tawag aron masiguro ang cutoff",
        },
        reported: "Gi-update", yes: "Oo", no: "Wala", doctorUnknown: "Wala pa makumpirma",
        noNumber: "Walay kumpirmadong numero",
        ask: "Kung motawag ka, ipangutana", question: "“Modawat pa ba mo og walk-in inig-abot nako? Unsa ang akong dad-on?”",
        note: "Dili ma-update ang giprinta. Susiha pag-usab sa dili pa mobiyahe.", print: "I-print para sa pamilya", printed: "Giprinta",
    },
    fil: {
        back: "Bumalik sa mga resulta", demo: "Demo",
        warning: "Halimbawa lang ito. Walang nakareserba. Hindi para sa mga desisyon sa pagpapagamot.",
        title: "Pinaghahambing para sa", change: "Palitan", walkIns: "Walk-in", before: "Bago ang", busy: "Gaano ka-busy ngayon", distance: "Layo", cost: "Uri", isPublic: "Pampubliko", fees: "Pribado, may bayad", noDistance: "Gamitin ang lokasyon mo para makita", go: "Pumunta o tumawag", directions: "Direksyon", goesTo: (name) => `Ang tawag ay mapupunta sa ${name}.`,
        facility: "Pasilidad",
        doctor: "Doktor ngayon", call: "Tawagan",
        status: {
            closed: "Sarado na ang walk-in ngayong araw",
            unavailable: "Walang serbisyo ngayon",
            unknown: "Tumawag para makasiguro sa cutoff",
        },
        reported: "Na-update", yes: "Oo", no: "Wala", doctorUnknown: "Hindi pa kumpirmado",
        noNumber: "Walang kumpirmadong numero",
        ask: "Kapag tumawag ka, itanong", question: "“Tumatanggap pa ba kayo ng walk-in pagdating ko? Ano ang kailangan kong dalhin?”",
        note: "Hindi naa-update ang naka-print. Suriin muli bago bumiyahe.", print: "I-print para sa pamilya", printed: "Na-print",
    },
};

function icon(paths, sizeClass) {
    return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${sizeClass} shrink-0">${paths}</svg>`;
}

const ARROW_LEFT = '<path d="M19 12H5M11 6l-6 6 6 6" />';
const PHONE = '<path d="M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z" />';
const PIN = '<path d="M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" />';
const PRINTER = '<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" /><rect x="7" y="14" width="10" height="7" rx="1" />';

const facilitiesOffering = (facilities, service) => facilities.filter((f) => offeredServices(f, service).length > 0);

// What the screen starts with: the two facilities in state.picks. The caller keeps this object, so language and tab changes do not lose it.
export function createComparison(facilities, state) {
    return {
        service: sharedService(facilities, state),
        cards: state.picks.map((facilityId) => ({ facilityId })),
    };
}

const isOff = (kind) => kind === "closed" || kind === "unavailable";

// Whether walk-ins are still taken today, and until when
function walkInsHtml(desk, kind, t) {
    if (kind !== "open") return `<b class="leading-snug ${isOff(kind) ? "text-[#B3261E]" : ""}">${t.status[kind]}</b>`;
    return `<span class="text-sm text-stone-600">${t.before}</span><b class="whitespace-nowrap font-serif text-2xl font-semibold leading-tight tabular-nums">${escapeHtml(desk.cutoff)}</b>`;
}

// The walk-ins row already says "closed" or "not available", so the level is left out then
function busyHtml(desk, kind, lang, t) {
    const updated = updatedText(desk, lang);
    return `<div>${isOff(kind) ? NOTHING : stateTag(desk, lang)}</div>${updated ? `<p class="mt-1 text-sm text-stone-600">${t.reported} ${escapeHtml(updated)}</p>` : ""}`;
}

function doctorText(f, t) {
    const doctor = doctorToday(f);
    if (doctor === null) return t.doctorUnknown;
    return doctor ? t.yes : t.no;
}

function distanceHtml(f, state, t) {
    if (!hasPoint(state.origin)) return `<span class="text-stone-600">${t.noDistance}</span>`;
    return hasPoint(f) ? escapeHtml(finderText(state.lang).kmAway(formatKm(distanceKm(state.origin, f)))) : NOTHING;
}

// Both columns have the same two buttons in the same order and size, so they always line up
function actionsHtml(f, t) {
    const target = callTarget(f);
    const button = "btn min-h-[52px] w-full px-2 print:hidden";
    const call = target
        ? `<a href="tel:${target.tel}" aria-label="${escapeHtml(`${t.call}: ${target.name || f.name}, ${target.phone}`)}" class="${button} btn-main">${icon(PHONE, "hidden h-5 w-5 sm:block")}<span><span class="block">${t.call}</span><span class="block whitespace-nowrap text-sm font-medium">${target.phone}</span></span></a>
            <span class="hidden print:block">${target.phone}</span>`
        : `<p class="grid min-h-[52px] place-items-center rounded-xl bg-paper px-2 text-center text-sm text-stone-600">${t.noNumber}</p>`;
    return `
        <div class="grid gap-2">
            ${call}
            <button type="button" data-directions="${f.id}" aria-label="${escapeHtml(`${t.directions}: ${f.name}`)}" class="${button}">${icon(PIN, "hidden h-5 w-5 sm:block")}${t.directions}</button>
            ${target?.name ? `<p class="text-sm text-stone-600">${t.goesTo(target.name)}</p>` : ""}
        </div>`;
}

// Everything in a column that depends on the choice of facility, the status or the clock
function columnContent(f, state, t) {
    const [desk] = offeredServices(f, state.comparison.service);
    const kind = desk.today === "unavailable" ? "unavailable" : checkTrip(desk.cutoff, null, nowMinutes()).status;
    return {
        kind,
        parts: {
            name: escapeHtml(f.name),
            walkIns: walkInsHtml(desk, kind, t),
            busy: busyHtml(desk, kind, state.lang, t),
            doctor: doctorText(f, t),
            distance: distanceHtml(f, state, t),
            type: f.type === "Private" ? t.fees : t.isPublic,
            actions: actionsHtml(f, t),
        },
    };
}

// The select is invisible on top of the name, because a select cuts long names off in a narrow column
function chooserHtml(card, index, options, t) {
    return `
        <div class="relative flex-1 rounded-lg focus-within:ring-2 focus-within:ring-pine focus-within:ring-offset-2">
            <span data-part="name" data-col="${index}" aria-hidden="true" class="line-clamp-3 break-words font-serif text-[17px] print:line-clamp-none font-semibold leading-tight text-pine-dark"></span>
            <span aria-hidden="true" class="mt-0.5 block text-sm font-semibold text-pine underline underline-offset-4 print:hidden">${t.change}</span>
            <select id="compare-facility-${index}" aria-label="${t.facility} ${COLUMN_LETTERS[index]}" class="absolute inset-0 h-full w-full cursor-pointer text-base opacity-0 print:hidden">
                ${options.map((f) => `<option value="${f.id}" ${f.id === card.facilityId ? "selected" : ""}>${escapeHtml(f.name)}</option>`).join("")}
            </select>
        </div>`;
}

const LABEL_CLASS = "col-span-2 text-left text-sm font-semibold text-stone-600 sm:col-span-1 sm:self-center sm:text-base";
const CELL_CLASS = "flex min-w-0 flex-col text-left text-base font-medium text-ink sm:justify-center";

// Browsers drop table meaning when a table is laid out as a grid, so the roles are written out
function tableHtml(cards, options, t) {
    const factRow = (label, part) => `
        <tr role="row" class="compare-row">
            <th role="rowheader" scope="row" class="${LABEL_CLASS}">${label}</th>
            ${cards.map((_, i) => `<td role="cell" data-part="${part}" data-col="${i}" class="${CELL_CLASS} ${part === "actions" ? "!justify-start" : ""}"></td>`).join("")}
        </tr>`;
    return `
        <table role="table" aria-labelledby="compare-title" class="block rounded-2xl border border-stoneborder bg-white print:border-0">
            <thead role="rowgroup" class="compare-names block">
                <tr role="row" class="compare-row">
                    <th role="columnheader" scope="col" class="${LABEL_CLASS} max-sm:sr-only">${t.facility}</th>
                    ${cards.map((card, i) => `<th role="columnheader" scope="col" id="compare-column-${i}" class="${CELL_CLASS} !justify-start">${chooserHtml(card, i, options, t)}</th>`).join("")}
                </tr>
            </thead>
            <tbody role="rowgroup" class="block divide-y divide-stoneborder">
                ${factRow(t.walkIns, "walkIns")}
                ${factRow(t.busy, "busy")}
                ${factRow(t.doctor, "doctor")}
                ${factRow(t.distance, "distance")}
                ${factRow(t.cost, "type")}
                ${factRow(t.go, "actions")}
            </tbody>
        </table>`;
}

function screenHtml(state, options, t) {
    const { service, cards } = state.comparison;
    return `
        <div id="compare-screen">
            <div class="compare-top">
                <div class="wrap flex min-h-[52px] items-center justify-between gap-3">
                    <button type="button" id="btn-compare-back" class="btn-text">${icon(ARROW_LEFT, "w-5 h-5")}<span>${t.back}</span></button>
                    <button type="button" id="btn-print" class="btn-text">${icon(PRINTER, "w-5 h-5")}<span>${t.print}</span></button>
                </div>
            </div>
            <div class="wrap pb-10 pt-5 sm:pt-7 print:p-0">
                <h1 id="compare-title" tabindex="-1" class="focus:outline-none"><span class="block font-sans text-base font-medium text-stone-600">${t.title}</span> <span class="block text-[28px] font-semibold leading-tight text-pine">${serviceLabel(service, state.lang)}</span></h1>
                <p id="compare-live-notice" role="status" class="mt-4 ${LIVE_NOTICE_CLASS}">${liveNotice(state)}</p>
                <p id="compare-announcer" aria-live="polite" class="sr-only"></p>

                <div class="mt-4">${tableHtml(cards, options, t)}</div>
                <div class="mt-4 rounded-2xl bg-pine-light px-4 py-3.5">
                    <h2 class="font-semibold text-pine">${t.ask}</h2>
                    <p class="mt-0.5 text-base text-ink">${t.question}</p>
                </div>
                <p class="mt-4 text-sm text-stone-600"><span id="compare-now"></span>. ${t.warning}</p>
                <p class="mt-3 hidden text-sm print:block">${t.note} <span id="compare-printed"></span></p>
            </div>
        </div>`;
}

// state.comparison comes from createComparison and is updated as the person chooses.
// Returns a function that refreshes the times in place. Give it the facilities again when their status changed.
export function renderCompareView(container, facilities, state, { onBack, onDirections }) {
    const { lang } = state;
    const t = COMPARE_TEXT[lang] || COMPARE_TEXT.en;
    const { service, cards } = state.comparison;

    container.innerHTML = screenHtml(state, facilitiesOffering(facilities, service), t);

    const announcer = container.querySelector("#compare-announcer");
    const selects = cards.map((_, i) => container.querySelector(`#compare-facility-${i}`));
    const shown = cards.map(() => ({ kind: null, parts: {} }));

    // Changes only what is different, so focus stays. Returns what to read out, if anything.
    function updateColumn(index) {
        const card = cards[index];
        const facility = facilities.find((f) => f.id === card.facilityId);
        const { kind, parts } = columnContent(facility, state, t);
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
        selects[index].addEventListener("change", (e) => {
            card.facilityId = e.target.value;
            announcer.textContent = ""; // it may name the facility that was just replaced
            refresh();
        });
    });

    container.querySelector("#btn-compare-back").addEventListener("click", onBack);
    container.querySelector("#compare-screen").addEventListener("click", (e) => {
        const button = e.target.closest("[data-directions]");
        if (button) onDirections(button.dataset.directions);
    });
    container.querySelector("#btn-print").addEventListener("click", () => window.print());

    refresh();
    return (latest = facilities) => {
        facilities = latest;
        refresh();
    };
}
