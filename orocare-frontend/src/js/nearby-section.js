// "Where are you?" in the finder: the patient shares a location or picks a barangay. The list uses it (orderPlaces in recommend.js).
import { escapeHtml } from "./escape-html.js";
import { finderText } from "./finder-text.js";
import { locate } from "./geo.js";
import { originOf } from "./place-options.js";
import { planText } from "./plan-text.js";

// Bisaya and Filipino are drafts for a native speaker to check.
const NEARBY_TEXT = {
    en: {
        useLocation: "Use my location",
        locating: "Finding your location...",
        denied: "Location is turned off for this site. Choose your barangay instead.",
        unavailable: "We could not find your location. Choose your barangay instead.",
    },
    bis: {
        useLocation: "Gamita ang akong lokasyon",
        locating: "Gipangita ang imong lokasyon...",
        denied: "Wala gitugotan ang lokasyon para ani nga site. Pilia na lang ang imong barangay.",
        unavailable: "Wala namo makit-i ang imong lokasyon. Pilia na lang ang imong barangay.",
    },
    fil: {
        useLocation: "Gamitin ang lokasyon ko",
        locating: "Hinahanap ang iyong lokasyon...",
        denied: "Hindi pinayagan ang lokasyon para sa site na ito. Piliin na lang ang iyong barangay.",
        unavailable: "Hindi namin mahanap ang iyong lokasyon. Piliin na lang ang iyong barangay.",
    },
};

const textFor = (lang) => NEARBY_TEXT[lang] || NEARBY_TEXT.en;

// "locating", "denied", "unavailable" or "". Kept here so a full redraw of the page does not lose it.
let locateStatus = "";
let locateRun = 0;
let failedOrigin = null; // state.origin when the last try failed

// The line under the controls: only what went wrong with finding the location. The answer panel says the rest.
function messageFor(state) {
    const x = textFor(state.lang);
    if (locateStatus === "locating") return x.locating;
    // The error goes away once a new origin is set, also when the map screen sets it
    return ((state.origin || null) === failedOrigin && x[locateStatus]) || "";
}

// A barangay chosen anywhere wins over a location search that is still running
export function cancelLocate() {
    locateRun++;
    locateStatus = "";
}

const pickedBarangay = (state) => (state.origin?.kind === "barangay" ? state.origin.label : "");
const placeLabel = (state) => pickedBarangay(state) || planText(state.lang).pickBarangay;
// A long place name is cut to one line. The invitation to choose wraps instead, so it can always be read in full.
const labelClass = (state) => `min-w-0 leading-tight ${pickedBarangay(state) ? "truncate" : ""}`;

export function buildLocation(state) {
    const x = textFor(state.lang);
    return {
        controls: `
            <h3 id="nearby-title" class="block mb-3 font-serif text-xl font-semibold text-pine">${finderText(state.lang).where}</h3>
            <div class="grid grid-cols-2 gap-2 sm:gap-3">
                <button type="button" id="nearby-barangay" aria-haspopup="dialog" aria-labelledby="nearby-title nearby-label" class="field flex items-center justify-between gap-2 py-1.5 text-left">
                    <span id="nearby-label" data-nearby-label class="${labelClass(state)}">${escapeHtml(placeLabel(state))}</span>
                    <svg aria-hidden="true" class="w-4 h-4 text-pine shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" /></svg>
                </button>
                <button type="button" data-nearby-locate aria-disabled="${locateStatus === "locating"}" class="btn min-h-[48px] !px-2 aria-disabled:opacity-60">${x.useLocation}</button>
            </div>`,
        message: `<p data-nearby-message role="status" class="mt-3 font-semibold empty:hidden">${escapeHtml(messageFor(state))}</p>`,
        notes: `${finderText(state.lang).safety}`,
    };
}

// Updates only the message and the chosen place, so both buttons keep their focus
export function refreshLocation(container, state) {
    const line = container.querySelector("[data-nearby-message]");
    const message = messageFor(state);
    // Setting the same text again would make screen readers repeat it
    if (line.textContent !== message) line.textContent = message;
    const label = container.querySelector("[data-nearby-label]");
    if (label.textContent !== placeLabel(state)) {
        label.textContent = placeLabel(state);
        label.className = labelClass(state);
    }
    container.querySelector("[data-nearby-locate]").setAttribute("aria-disabled", String(locateStatus === "locating"));
}

// Call once after each time buildLocation's HTML is put on the page.
// onOrigin(origin) must save it to state.origin and refresh the page. It also runs with the unchanged origin
// (maybe null) when only the "finding your location" message changed.
// openPicker({ picked, onPick }) must open the place picker (place-picker.js).
export function bindLocation(container, state, onOrigin, openPicker) {
    container.querySelector("[data-nearby-locate]").addEventListener("click", async () => {
        if (locateStatus === "locating") return;
        const run = ++locateRun;
        locateStatus = "locating";
        onOrigin(state.origin); // Same origin, only to redraw the message
        let origin = null;
        let status = "";
        try {
            origin = { ...(await locate()), kind: "gps" };
        } catch (error) {
            status = error.code === "denied" ? "denied" : "unavailable";
        }
        if (run !== locateRun) return; // A barangay was picked while waiting
        locateStatus = status;
        failedOrigin = state.origin || null;
        onOrigin(origin || state.origin);
    });

    container.querySelector("#nearby-barangay").addEventListener("click", (e) => {
        e.currentTarget.focus({ preventScroll: true }); // Safari does not focus a button that is tapped, so the focus could not come back
        openPicker({
            picked: pickedBarangay(state),
            onPick(place) {
                cancelLocate();
                onOrigin(originOf(place));
            },
        });
    });
}
