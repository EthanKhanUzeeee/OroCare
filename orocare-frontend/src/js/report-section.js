// The Linya Check section: a short guide, and "I'm here now" for people already at a facility.
import { escapeHtml } from "./escape-html.js";
import { reportText } from "./report-text.js";

const RING = "focus:outline-none focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2";

const step = (number, text) => `
    <li class="flex items-center gap-3">
        <span aria-hidden="true" class="w-7 h-7 shrink-0 rounded-full bg-pine text-white text-base font-bold flex items-center justify-center">${number}</span>
        <span class="flex-1 min-w-0 text-base text-ink">${escapeHtml(text)}</span>
    </li>`;

export function buildReportSection(facilities, state) {
    const x = reportText(state.lang);
    const options = facilities.map(
        (f) => `<option value="${f.id}" ${state.reportFacility === f.id ? "selected" : ""}>${escapeHtml(f.name)}</option>`
    );
    return `
        <section id="report-section" aria-labelledby="report-title" class="bg-surface border-2 border-pine/40 rounded-xl p-3.5 sm:p-5 space-y-4">
            <div class="space-y-1">
                <h2 id="report-title" class="text-lg font-bold text-ink leading-snug">${escapeHtml(x.title)}</h2>
                <p class="text-base text-stone-700">${escapeHtml(x.intro)}</p>
            </div>
            <ol class="space-y-2.5">${[x.step1, x.step2, x.step3].map((text, i) => step(i + 1, text)).join("")}</ol>
            <div class="rounded-lg bg-pine-light p-3 space-y-2">
                <label for="report-facility" class="block text-base font-semibold text-ink">${escapeHtml(x.alreadyThere)}</label>
                <div class="grid sm:grid-cols-[1fr_auto] gap-2">
                    <select id="report-facility" aria-describedby="report-error"
                        class="w-full min-w-0 min-h-[48px] px-3 rounded-lg border border-pine/40 bg-white text-base text-ink ${RING}">
                        <option value="">${escapeHtml(x.facilityPlaceholder)}</option>
                        ${options.join("")}
                    </select>
                    <button type="button" data-report="here"
                        class="min-h-[48px] px-6 py-2 rounded-lg bg-pine hover:bg-pine-dark text-white text-base font-semibold transition-colors ${RING}">${escapeHtml(x.here)}</button>
                </div>
                <p id="report-error" role="alert" class="text-base font-semibold text-[#B92B2B] empty:hidden"></p>
            </div>
            <p class="text-sm text-stone-600">${escapeHtml(x.note)}</p>
        </section>`;
}

export function bindReportSection(container, state, { onChooseFacility, onOpenReport }) {
    const section = container.querySelector("#report-section");
    const select = section.querySelector("#report-facility");
    const error = section.querySelector("#report-error");

    select.addEventListener("change", () => {
        error.textContent = "";
        onChooseFacility(select.value);
    });
    section.addEventListener("click", (e) => {
        const button = e.target.closest("[data-report]");
        if (!button) return;
        if (select.value) return onOpenReport(select.value, button.dataset.report);
        error.textContent = reportText(state.lang).facilityMissing;
        select.focus();
    });
}
