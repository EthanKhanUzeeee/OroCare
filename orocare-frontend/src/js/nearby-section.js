// "Where are you?" in the finder: the patient shares a location. The list uses it (orderPlaces in recommend.js).
import { escapeHtml } from "./escape-html.js";
import { finderText } from "./finder-text.js";
import { locate } from "./geo.js";
import { loadShapes, showMyLocation } from "./my-location.js";

// Bisaya and Filipino are drafts for a native speaker to check.
const NEARBY_TEXT = {
    en: {
        useLocation: "Use my location",
        locating: "Finding your location...",
        denied: "Location is turned off for this site. Turn it on in your browser, then try again. You can still see all the places below.",
        unavailable: "We could not find your location. Try again. You can still see all the places below.",
    },
    bis: {
        useLocation: "Gamita ang akong lokasyon",
        locating: "Gipangita ang imong lokasyon...",
        denied: "Wala gitugotan ang lokasyon para ani nga site. I-on kini sa imong browser, unya sulayi pag-usab. Makita gihapon nimo ang tanang lugar sa ubos.",
        unavailable: "Wala namo makit-i ang imong lokasyon. Sulayi pag-usab. Makita gihapon nimo ang tanang lugar sa ubos.",
    },
    fil: {
        useLocation: "Gamitin ang lokasyon ko",
        locating: "Hinahanap ang iyong lokasyon...",
        denied: "Hindi pinayagan ang lokasyon para sa site na ito. I-on ito sa iyong browser, saka subukan ulit. Makikita mo pa rin ang lahat ng lugar sa ibaba.",
        unavailable: "Hindi namin mahanap ang iyong lokasyon. Subukan ulit. Makikita mo pa rin ang lahat ng lugar sa ibaba.",
    },
};

const textFor = (lang) => NEARBY_TEXT[lang] || NEARBY_TEXT.en;

// "locating", "denied", "unavailable" or "". Kept here so a full redraw of the page does not lose it.
let locateStatus = "";
let failedOrigin = null; // state.origin when the last try failed

// The line under the controls: only what went wrong with finding the location. The answer panel says the rest.
function messageFor(state) {
    const x = textFor(state.lang);
    if (locateStatus === "locating") return x.locating;
    // The error goes away once a new origin is set, also when the map screen sets it
    return ((state.origin || null) === failedOrigin && x[locateStatus]) || "";
}

export const isLocating = () => locateStatus === "locating";
export const locationWords = (state) => ({ button: textFor(state.lang).useLocation, message: messageFor(state) });

export function buildLocation(state) {
    return {
        controls: `
            <h3 class="mb-3 hidden font-serif text-xl font-semibold text-pine md:block">${finderText(state.lang).where}</h3>
            <button type="button" data-nearby-locate aria-disabled="${isLocating()}" class="btn min-h-[48px] w-full aria-disabled:opacity-60">${textFor(state.lang).useLocation}</button>`,
        message: `<p data-nearby-message role="status" class="mt-3 font-semibold empty:hidden">${escapeHtml(messageFor(state))}</p>
            <div data-nearby-here role="status" class="scroll-mt-24"></div>`,
        notes: `${finderText(state.lang).safety}`,
    };
}

// Updates only the message and the button's state, so the button keeps its focus
export function refreshLocation(container, state) {
    const line = container.querySelector("[data-nearby-message]");
    const message = messageFor(state);
    // Setting the same text again would make screen readers repeat it
    if (line.textContent !== message) line.textContent = message;
    container.querySelector("[data-nearby-locate]").setAttribute("aria-disabled", String(isLocating()));
    return showMyLocation(container.querySelector("[data-nearby-here]"), state.origin, state.lang);
}

// Finds the phone's location. onOrigin(origin) must save it to state.origin and refresh the page. It also runs with the
// unchanged origin (maybe null) when only the "finding your location" message changed. Gives true when it was found.
export async function findLocation(state, onOrigin) {
    if (isLocating()) return false;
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
    locateStatus = status;
    failedOrigin = state.origin || null;
    onOrigin(origin || state.origin);
    return Boolean(origin);
}

// Call once after each time buildLocation's HTML is put on the page.
export function bindLocation(container, state, onOrigin) {
    container.querySelector("[data-nearby-locate]").addEventListener("click", async () => {
        if (!(await findLocation(state, onOrigin))) return;
        await refreshLocation(container, state); // Waits until the card is drawn
        container.querySelector("[data-nearby-here]").scrollIntoView({ block: "nearest" });
    });
}
