// "Where are you?" in the finder: the patient shares a location or picks a barangay. The list uses it (orderPlaces in recommend.js).
import { BARANGAYS } from "../data/barangays.js";
import { escapeHtml } from "./escape-html.js";
import { finderText } from "./finder-text.js";
import { locate } from "./geo.js";
import { loadShapes, showMyLocation } from "./my-location.js";

// Bisaya and Filipino are drafts for a native speaker to check.
const NEARBY_TEXT = {
    en: {
        useLocation: "Use my location", pick: "Barangay",
        locating: "Finding your location...",
        denied: "Location is turned off for this site. Choose your barangay instead.",
        unavailable: "We could not find your location. Choose your barangay instead.",
    },
    bis: {
        useLocation: "Gamita ang akong lokasyon", pick: "Barangay",
        locating: "Gipangita ang imong lokasyon...",
        denied: "Wala gitugotan ang lokasyon para ani nga site. Pilia na lang ang imong barangay.",
        unavailable: "Wala namo makit-i ang imong lokasyon. Pilia na lang ang imong barangay.",
    },
    fil: {
        useLocation: "Gamitin ang lokasyon ko", pick: "Barangay",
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

export function buildLocation(state) {
    const x = textFor(state.lang);
    const picked = pickedBarangay(state);
    const options = BARANGAYS.map(({ name }) =>
        `<option value="${escapeHtml(name)}" ${name === picked ? "selected" : ""}>${escapeHtml(name)}</option>`).join("");
    return {
        controls: `
            <label for="nearby-barangay" class="block mb-3 font-serif text-xl font-semibold text-pine">${finderText(state.lang).where}</label>
            <div class="grid grid-cols-2 gap-2 sm:gap-3">
                <select id="nearby-barangay" class="field"><option value="">${x.pick}</option>${options}</select>
                <button type="button" data-nearby-locate aria-disabled="${locateStatus === "locating"}" class="btn min-h-[48px] !px-2 aria-disabled:opacity-60">${x.useLocation}</button>
            </div>`,
        message: `<p data-nearby-message role="status" class="mt-3 font-semibold empty:hidden">${escapeHtml(messageFor(state))}</p>
            <div data-nearby-here role="status" class="scroll-mt-24"></div>`,
        notes: `${finderText(state.lang).safety}`,
    };
}

// Updates only the message and the chosen values, so the button and the barangay list keep their focus
export function refreshLocation(container, state) {
    const line = container.querySelector("[data-nearby-message]");
    const message = messageFor(state);
    // Setting the same text again would make screen readers repeat it
    if (line.textContent !== message) line.textContent = message;
    container.querySelector("#nearby-barangay").value = pickedBarangay(state);
    container.querySelector("[data-nearby-locate]").setAttribute("aria-disabled", String(locateStatus === "locating"));
    return showMyLocation(container.querySelector("[data-nearby-here]"), state.origin, state.lang);
}

// Call once after each time buildLocation's HTML is put on the page.
// onOrigin(origin) must save it to state.origin and refresh the page. It also runs with the unchanged origin
// (maybe null) when only the "finding your location" message changed.
export function bindLocation(container, state, onOrigin) {
    container.querySelector("[data-nearby-locate]").addEventListener("click", async () => {
        if (locateStatus === "locating") return;
        const run = ++locateRun;
        locateStatus = "locating";
        loadShapes().catch(() => {}); // Starts early, so the map is ready with the location. The card handles a failure.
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
        if (!origin) return;
        await refreshLocation(container, state); // Waits until the card is drawn
        container.querySelector("[data-nearby-here]").scrollIntoView({ block: "nearest" });
    });

    container.querySelector("#nearby-barangay").addEventListener("change", (e) => {
        const barangay = BARANGAYS.find(({ name }) => name === e.target.value);
        cancelLocate();
        onOrigin(barangay ? { lat: barangay.lat, lng: barangay.lng, label: barangay.name, kind: "barangay" } : null);
    });
}
