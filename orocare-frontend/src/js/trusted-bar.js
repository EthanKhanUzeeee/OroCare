// The place the patient saved ("My hospital"), in a slim bar at the top of the patient page, and the window where the patient chooses it.
// The choice is saved by trusted-place.js.
import { escapeHtml } from "./escape-html.js";
import { chevron, closeButton, hasAnswer, shortStatus } from "./patientView.js";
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

// One slim line that stays under the page header. All of it opens the details.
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

// Fills container, which is new after each full draw. Returns a function that refreshes the status in place.
// onDetails(id) opens the details.
export function renderTrustedBar(container, facilities, state, { onDetails }) {
    let shown = "";
    function refresh(latest) {
        const f = latest.find(({ id }) => id === state.trustedId);
        const html = f ? barHtml(f, state) : ""; // nothing before a place is saved. The details have the button to save one.
        if (html === shown) return;
        const focusedId = container.contains(document.activeElement) ? document.activeElement.id : "";
        container.innerHTML = shown = html;
        if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
    }
    container.addEventListener("click", (e) => {
        const button = e.target.closest("[data-trusted]");
        if (!button) return;
        button.focus({ preventScroll: true }); // Safari does not focus a button that is tapped
        onDetails(state.trustedId);
    });
    refresh(facilities);
    return refresh;
}

// The window to choose the saved place. It opens on top of the details. dialog is an empty <dialog aria-labelledby="trusted-title">.
// Pressing a place saves it, and pressing the saved one again unsaves it. The window stays open until the patient closes it.
// onPick(id) gets null to unsave, and returns false when it could not be saved.
export function createTrustedPicker(dialog, { getState, getFacilities, onPick }) {
    let back = null; // finds the button that opened it. The details may have drawn a new copy of it.

    dialog.className = "m-auto w-[calc(100%-1.75rem)] max-w-[480px] max-h-[82dvh] p-0 overflow-hidden rounded-[18px] bg-white text-ink text-base open:flex open:flex-col backdrop:bg-[#0C2A22]/60";

    function draw() {
        const { lang, trustedId } = getState();
        const t = planText(lang);
        dialog.querySelector("ul").innerHTML = getFacilities().map((f) => {
            const isSaved = f.id === trustedId;
            return `
                <li><button type="button" data-trust="${escapeHtml(f.id)}" aria-pressed="${isSaved}" class="trust-row">
                    <span aria-hidden="true" class="text-2xl leading-none text-oro">${isSaved ? "★" : "☆"}</span>
                    <span class="min-w-0 flex-1"><span class="block font-semibold leading-snug">${escapeHtml(f.name)}</span><span class="block text-[15px] text-stone-600">${escapeHtml(f.barangay)}</span></span>
                    ${isSaved ? `<span class="shrink-0 text-[15px] font-semibold text-pine">${t.trusted[isHealthCenter(f) ? "center" : "hospital"]}</span>` : ""}
                </button></li>`;
        }).join("");
    }

    function open() {
        const t = planText(getState().lang);
        const opener = document.activeElement;
        const parent = opener.closest("dialog") ?? document;
        const { key } = opener.dataset;
        back = () => (opener.isConnected ? opener : parent.querySelector(`[data-key="${key}"]`) ?? parent.querySelector('[data-key="trusted"]'));
        dialog.innerHTML = `
            <header class="panel-top !px-4 !py-3.5"><h2 id="trusted-title" tabindex="-1" class="!text-xl">${t.trustTitle}</h2>${closeButton(t.close)}</header>
            <div class="min-h-0 flex-auto overflow-y-auto overscroll-contain bg-paper p-3.5">
                <p class="font-semibold">${t.trustHow}</p>
                <p data-failed role="alert" class="mt-2 font-semibold text-[#B3261E] empty:hidden"></p>
                <ul class="mt-3 space-y-2"></ul>
                <p class="mt-3 text-[15px] text-stone-600">${t.trustHint}</p>
            </div>`;
        draw();
        dialog.showModal();
        dialog.querySelector("h2").focus({ preventScroll: true });
    }

    dialog.addEventListener("click", (e) => {
        if (e.target === dialog || e.target.closest("[data-action=close]")) return dialog.close();
        const id = e.target.closest("[data-trust]")?.dataset.trust;
        if (!id) return;
        const isSaved = onPick(id === getState().trustedId ? null : id);
        // It still works until the page is closed, so only say so
        dialog.querySelector("[data-failed]").textContent = isSaved ? "" : planText(getState().lang).trustFailed;
        draw();
        dialog.querySelector(`[data-trust="${id}"]`).focus({ preventScroll: true });
    });
    dialog.addEventListener("close", () => back?.()?.focus({ preventScroll: true }));

    return { open };
}
