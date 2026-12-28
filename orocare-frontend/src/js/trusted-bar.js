// The place the patient saved ("My hospital"), in a slim bar at the top of the patient page, and the screen where the patient chooses it.
// The choice is saved by trusted-place.js.
import { escapeHtml } from "./escape-html.js";
import { chevron, hasAnswer, shortStatus } from "./patientView.js";
import { planText } from "./plan-text.js";
import { doctorToday } from "./service-status.js";
import { isHealthCenter } from "./trusted-place.js";

// Full class names, because Tailwind drops any it cannot find in the code
const LEVEL_COLOR = { "Not Busy": "text-[#17734A]", Busy: "text-[#8F5200]", "Very Busy": "text-[#B3261E]" };

export const trustedBadge = (f, t) =>
    `<span class="inline-block rounded-full bg-brand px-3 py-1 font-serif font-semibold leading-tight text-pine-dark"><span aria-hidden="true">★ </span>${t.trusted[isHealthCenter(f) ? "center" : "hospital"]}</span>`;

// What the bar says under the name. No doctor comes first and takes the color, so a short line never looks like good news.
function statusHtml(f, state) {
    const status = shortStatus(f, state);
    if (!status || status.text === null) return "";
    const { name, text, level, ago, isOld } = status;
    const noDoctor = hasAnswer(state) && level && doctorToday(f) === false;
    const color = noDoctor || isOld ? "text-stone-600" : LEVEL_COLOR[level] || "text-stone-600";
    return `
                    <span class="block truncate text-sm leading-tight">${noDoctor ? `<span class="font-semibold text-[#B3261E]">${planText(state.lang).noDoctorToday}</span> · ` : ""}<span${noDoctor ? ' class="sr-only sm:not-sr-only"' : ""}>${escapeHtml(name)}: </span><span class="font-semibold ${color}">${escapeHtml(text)}</span>${ago ? ` · <span class="${isOld ? "font-semibold text-[#8F5200]" : "text-stone-600"}">${escapeHtml(ago)}</span>` : ""}</span>`;
}

// One slim line that stays under the page header. All of it opens the details, with "Plan My Visit".
function barHtml(f, state) {
    const t = planText(state.lang);
    return `
        <div class="trusted-bar is-saved">
            <button type="button" id="btn-trusted-details" data-trusted="details" aria-haspopup="dialog" class="trusted-pill">
                <span aria-hidden="true" class="text-xl leading-none text-oro">★</span><span class="sr-only">${t.trusted[isHealthCenter(f) ? "center" : "hospital"]}: </span>
                <span class="min-w-0 flex-1">
                    <span class="block truncate font-serif font-semibold leading-tight text-pine">${escapeHtml(f.name)}</span>${statusHtml(f, state)}
                </span>
                ${chevron("h-5 w-5")}
            </button>
        </div>`;
}

const offerHtml = (t) => `
    <div class="trusted-bar"><button type="button" id="btn-trusted" data-trusted="choose" class="trusted-pill"><span aria-hidden="true" class="text-xl leading-none text-oro">☆</span><span class="min-w-0 flex-1 font-semibold leading-tight text-pine">${t.trustOffer}</span>${chevron("h-5 w-5")}</button></div>`;

// Fills container, which is new after each full draw. Returns a function that refreshes the status in place.
// onDetails(id) and onChoose() open the other screens.
export function renderTrustedBar(container, facilities, state, { onDetails, onChoose }) {
    let shown = "";
    function refresh(latest) {
        const f = latest.find(({ id }) => id === state.trustedId);
        const html = f ? barHtml(f, state) : offerHtml(planText(state.lang));
        if (html === shown) return;
        const focusedId = container.contains(document.activeElement) ? document.activeElement.id : "";
        container.innerHTML = shown = html;
        if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
    }
    container.addEventListener("click", (e) => {
        const button = e.target.closest("[data-trusted]");
        if (!button) return;
        button.focus({ preventScroll: true }); // Safari does not focus a button that is tapped
        if (button.dataset.trusted === "details") onDetails(state.trustedId);
        else onChoose();
    });
    refresh(facilities);
    return refresh;
}

// The screen to choose the trusted place. onPick(id) gets null to forget it, and returns false when it could not be saved.
// onClose() goes back to the page.
export function renderTrustedPicker(container, facilities, state, { onPick, onClose }) {
    const t = planText(state.lang);
    const current = facilities.find(({ id }) => id === state.trustedId);
    container.innerHTML = `
        <div class="wrap py-5 sm:py-8">
            <button type="button" data-close class="btn-text">${t.back}</button>
            <h1 id="trusted-title" tabindex="-1" class="mt-2 text-[28px] font-semibold leading-tight text-pine focus:outline-none">${t.trustTitle}</h1>
            <p class="mt-2">${t.trustHint}</p>
            ${current ? `<button type="button" data-forget class="btn-text mt-1 text-left">${t.trustRemove(escapeHtml(current.name))}</button>` : ""}
            <p data-failed role="alert" class="mt-3 font-semibold text-[#B3261E] empty:hidden"></p>
            <ul class="mt-4 grid gap-2.5 sm:grid-cols-2">${facilities.map((f) => `
                <li><button type="button" data-trust="${f.id}" class="h-full w-full rounded-2xl border bg-white p-4 text-left hover:border-pine focus:outline-none focus-visible:ring-2 focus-visible:ring-pine ${f === current ? "border-2 border-pine" : "border-stoneborder"}">
                    ${f === current ? `<span class="mb-2 block">${trustedBadge(f, t)}</span>` : ""}
                    <span class="block font-serif text-lg font-semibold leading-tight text-pine">${escapeHtml(f.name)}</span>
                    <span class="mt-1 block text-stone-600">${escapeHtml(f.barangay)}</span>
                </button></li>`).join("")}</ul>
        </div>`;
    container.firstElementChild.addEventListener("click", (e) => {
        if (e.target.closest("[data-close]")) return onClose();
        const id = e.target.closest("[data-forget]") ? null : e.target.closest("[data-trust]")?.dataset.trust;
        if (id === undefined) return;
        // It still works until the page is closed, so say that instead of leaving
        if (onPick(id)) onClose();
        else container.querySelector("[data-failed]").textContent = t.trustFailed;
    });
    return () => {}; // nothing here depends on the status
}