// The small window of one service at one facility. It opens from a service on a card and is only about that service:
// how busy it is, the walk-in cutoff, what to bring, and its doctors. The whole facility is in facility-details.js.
import { nowMinutes } from "./clock.js";
import { checkCutoff } from "./cutoff.js";
import { escapeHtml } from "./escape-html.js";
import { bringHtml, byState, currentCopy, doctorHtml, icon, LEVEL_BACK, listHeading, TEXT } from "./facility-details.js";
import { finderText } from "./finder-text.js";
import { closeButton, hasAnswer, hiddenToday, liveNotice, offeredServices, oldLine, serviceLabel, stateTag, updatedLine } from "./patientView.js";
import { serviceArt } from "./service-art.js";
import { doctorsOf } from "./service-status.js";

const DIALOG_CLASS = "m-auto w-[calc(100%-1.75rem)] max-w-[480px] max-h-[82dvh] p-0 overflow-hidden rounded-[18px] bg-white text-ink text-base open:flex open:flex-col backdrop:bg-[#0C2A22]/60";
const CARD_CLASS = "space-y-2.5 rounded-2xl border border-stoneborder p-4";

// The level and the cutoff, or why patients cannot go now
function statusHtml(row, state, t) {
    if (!hasAnswer(state)) return `<section class="${CARD_CLASS} bg-white"><p class="font-semibold text-[#8F5200]">${escapeHtml(liveNotice(state))}</p></section>`;
    const kind = hiddenToday(row);
    if (kind === "waiting") return `<section class="${CARD_CLASS} bg-[#F3F0FB]">${listHeading(t.waiting, "clock", "text-[#5A4392]")}<p>${t.waitingHelp}</p></section>`;
    if (kind === "closed") return `<section class="${CARD_CLASS} bg-[#FBF5EA]">${listHeading(t.closed, "door", "text-[#8F5200]")}<p>${escapeHtml((row.today === "confirmed" ? t.wasOpen : t.ended)(row.cutoff))}</p></section>`;
    if (kind === "off") return `<section class="${CARD_CLASS} bg-[#F1F3F2]">${listHeading(t.off, "off", "text-stone-700")}<p class="break-words">${row.reason ? `<span class="font-semibold">${t.why}:</span> ${escapeHtml(row.reason)}` : t.noReason}</p></section>`;

    const x = finderText(state.lang);
    const { status, left } = checkCutoff(row.cutoff, nowMinutes());
    const isSoon = status === "soon";
    const cutoff = status === "unknown"
        ? `<p class="font-semibold">${x.ask}</p>`
        : `<p class="flex items-center gap-2.5">${icon("clock", isSoon ? "text-[#8F5200]" : "text-pine")}<span>${t.before} <b class="whitespace-nowrap font-semibold tabular-nums ${isSoon ? "text-[#8F5200]" : ""}">${escapeHtml(row.cutoff)}</b></span></p>`;
    return `
        <section class="${CARD_CLASS} ${LEVEL_BACK[row.crowd] ?? "bg-[#F1F4F3]"}">
            <p class="text-lg">${stateTag(row, state.lang)}</p>
            ${cutoff}
            ${isSoon ? `<p><b class="font-semibold text-[#8F5200]">${x.left(left)}</b> ${x.checkMap}</p>` : ""}
            ${updatedLine([row], state.lang)}${oldLine([row], state.lang)}
        </section>`;
}

function doctorsHtml(f, row, state, t) {
    if (!hasAnswer(state)) return "";
    const doctors = doctorsOf(f, row.cat.key);
    const kind = hiddenToday(row);
    const isOff = kind === "off" || kind === "closed"; // gray, and without a status
    return `
        <section class="doc-box ${isOff ? "is-off" : ""}">
            <h3 class="font-serif text-xl font-semibold leading-tight text-pine">${t.tabs[1]}</h3>
            ${doctors.length ? "" : `<p class="mb-2 mt-1.5 text-stone-600">${t.noneListed}</p>`}
            ${doctors.some(({ placeholder }) => placeholder) ? `<p class="mt-1 text-[15px] text-stone-600">${t.placeholder}</p>` : ""}
            <ul class="mt-1 divide-y divide-stoneborder/70 empty:hidden">${[...doctors].sort(byState).map((doctor) => doctorHtml(doctor, isOff, t)).join("")}</ul>
        </section>`;
}

// The HTML under the title, or "" when the facility does not have the service
export function buildServiceDetails(f, service, state) {
    const [row] = offeredServices(f, service);
    if (!row) return "";
    const t = TEXT[state.lang] || TEXT.en;
    const bring = bringHtml(row, state.lang, "font-serif text-xl leading-tight text-pine").trim();
    return `${statusHtml(row, state, t)}${bring ? `<section class="${CARD_CLASS} bg-white">${bring}</section>` : ""}${doctorsHtml(f, row, state, t)}`;
}

// dialog is an empty <dialog aria-labelledby="service-details-title">
export function createServiceDetails(dialog, { getState, getFacilities }) {
    let shown = null; // { id, service }
    let opener = null;
    let drawn = "";

    dialog.className = DIALOG_CLASS;

    // Only the part under the title changes, so the focus on the title or on Close stays
    function draw() {
        const f = getFacilities().find(({ id }) => id === shown.id);
        const html = f ? buildServiceDetails(f, shown.service, getState()) : "";
        if (!html || html === drawn) return;
        const body = dialog.querySelector("[data-body]");
        const { scrollTop } = body;
        body.innerHTML = drawn = html;
        body.scrollTop = scrollTop;
    }

    function open(id, service) {
        const f = getFacilities().find((facility) => facility.id === id);
        if (!f || !offeredServices(f, service).length) return;
        const { lang } = getState();
        opener = document.activeElement;
        shown = { id, service };
        drawn = "";
        dialog.innerHTML = `
            <header class="panel-top !px-4 !py-3.5">
                <div class="flex min-w-0 items-center gap-3">
                    <span class="off-art shrink-0 rounded-xl bg-white p-1">${serviceArt(service)}</span>
                    <div class="min-w-0">
                        <h2 id="service-details-title" tabindex="-1" class="!text-xl">${escapeHtml(serviceLabel(service, lang))}</h2>
                        <p class="!mt-0.5">${escapeHtml(f.name)}</p>
                    </div>
                </div>
                ${closeButton((TEXT[lang] || TEXT.en).close)}
            </header>
            <div data-body tabindex="0" role="region" aria-labelledby="service-details-title" class="min-h-0 flex-auto space-y-3 overflow-y-auto overscroll-contain bg-paper p-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pine"></div>`;
        draw();
        dialog.showModal();
        dialog.querySelector("h2").focus({ preventScroll: true });
    }

    dialog.addEventListener("click", (e) => {
        // The content covers the whole window, so a click on the dialog itself is a click on the backdrop
        if (e.target === dialog || e.target.closest("[data-action=close]")) dialog.close();
    });
    // Also runs after Esc. The card can have been drawn again in the meantime.
    dialog.addEventListener("close", () => {
        currentCopy(opener)?.focus({ preventScroll: true });
        shown = opener = null;
    });

    return { open, refresh: () => dialog.open && draw() };
}
