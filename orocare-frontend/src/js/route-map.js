// The screen that shows the way to one facility, using Google's own map.
import { escapeHtml } from "./escape-html.js";
import { distanceKm, estimateMinutes, formatKm, hasPoint, locate } from "./geo.js";

const RING = "focus:outline-none focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2";
const MAIN_BUTTON = `flex w-full min-h-[48px] items-center justify-center px-4 py-2 rounded-lg bg-pine hover:bg-pine-dark aria-disabled:opacity-60 text-white text-base font-semibold text-center transition-colors ${RING}`;
const SECOND_BUTTON = `flex w-full min-h-[48px] items-center justify-center px-4 py-2 rounded-lg border-2 border-pine bg-white hover:bg-pine-light text-pine text-base font-semibold text-center transition-colors ${RING}`;

// Bisaya and Filipino are drafts for a native speaker to check.
const MAP_TEXT = {
    en: {
        title: (name) => `Way to ${name}`, close: "Close", map: (name) => `Google map to ${name}`,
        loadingMap: "Loading the map...", hint: "Map not showing? Tap Start in Google Maps.",
        summary: (km, min) => `Estimate: about ${km} km, around ${min} min by car`,
        noOrigin: "Share your location to see the way there.", useLocation: "Use my location", here: "My location",
        locating: "Finding your location...",
        denied: "Location is turned off for this site. Close this map and choose your barangay instead.",
        unavailable: "We could not find your location. Close this map and choose your barangay instead.",
        fromMiddle: (name) => `The way starts from the middle of ${name}.`,
        google: "Start in Google Maps", newTab: "opens in a new tab", call: "Call",
    },
    bis: {
        title: (name) => `Dalan padulong sa ${name}`, close: "Isira", map: (name) => `Google map padulong sa ${name}`,
        loadingMap: "Gikuha ang mapa...", hint: "Wala mogawas ang mapa? Pinduta ang Sugdi sa Google Maps.",
        summary: (km, min) => `Banabana: mga ${km} km, mga ${min} min kung mag-sakyanan`,
        noOrigin: "Ipaambit ang imong lokasyon aron makita ang dalan.", useLocation: "Gamita ang akong lokasyon", here: "Akong lokasyon",
        locating: "Gipangita ang imong lokasyon...",
        denied: "Wala gitugotan ang lokasyon para ani nga site. Isira kini nga mapa ug pilia ang imong barangay.",
        unavailable: "Wala namo makit-i ang imong lokasyon. Isira kini nga mapa ug pilia ang imong barangay.",
        fromMiddle: (name) => `Ang dalan magsugod sa tunga sa ${name}.`,
        google: "Sugdi sa Google Maps", newTab: "moabli sa bag-ong tab", call: "Tawag",
    },
    fil: {
        title: (name) => `Daan papunta sa ${name}`, close: "Isara", map: (name) => `Google map papunta sa ${name}`,
        loadingMap: "Kinukuha ang mapa...", hint: "Hindi lumalabas ang mapa? Pindutin ang Simulan sa Google Maps.",
        summary: (km, min) => `Tantiya: mga ${km} km, mga ${min} min kung sasakyan`,
        noOrigin: "Ibahagi ang iyong lokasyon para makita ang daan.", useLocation: "Gamitin ang lokasyon ko", here: "Lokasyon ko",
        locating: "Hinahanap ang iyong lokasyon...",
        denied: "Hindi pinayagan ang lokasyon para sa site na ito. Isara ang mapang ito at piliin ang iyong barangay.",
        unavailable: "Hindi namin mahanap ang iyong lokasyon. Isara ang mapang ito at piliin ang iyong barangay.",
        fromMiddle: (name) => `Nagsisimula ang daan sa gitna ng ${name}.`,
        google: "Simulan sa Google Maps", newTab: "magbubukas sa bagong tab", call: "Tawagan",
    },
};

const textFor = (lang) => MAP_TEXT[lang] || MAP_TEXT.en;
const placeText = (f) => encodeURIComponent(`${f.name}, ${f.barangay}, Cagayan de Oro, Philippines`);
const pointText = ({ lat, lng }) => `${lat},${lng}`;

// The address of the map inside the page. With no origin it shows only the place.
export function embedUrl(facility, origin) {
    const place = placeText(facility);
    const key = import.meta.env?.VITE_GOOGLE_MAPS_KEY;
    if (key) {
        const target = facility.placeId ? `place_id:${encodeURIComponent(facility.placeId)}` : place;
        const base = "https://www.google.com/maps/embed/v1";
        return hasPoint(origin)
            ? `${base}/directions?key=${encodeURIComponent(key)}&origin=${pointText(origin)}&destination=${target}&mode=driving`
            : `${base}/place?key=${encodeURIComponent(key)}&q=${target}`;
    }
    return hasPoint(origin)
        ? `https://www.google.com/maps?saddr=${pointText(origin)}&daddr=${place}&dirflg=d&output=embed`
        : `https://www.google.com/maps?q=${place}&output=embed`;
}

// The address of the "Start in Google Maps" button
export function googleMapsUrl(facility, origin) {
    const from = hasPoint(origin) ? `&origin=${pointText(origin)}` : "";
    const id = facility.placeId ? `&destination_place_id=${encodeURIComponent(facility.placeId)}` : "";
    return `https://www.google.com/maps/dir/?api=1${from}&destination=${placeText(facility)}${id}&travelmode=driving`;
}

// dialogElement is an empty <dialog>. getOrigin() gives state.origin. onOrigin(origin) saves a new one.
export function createRouteMap(dialogElement, { getLang, getOrigin, onOrigin }) {
    const dialog = dialogElement;
    dialog.className = "w-full h-dvh max-w-none max-h-none m-0 p-0 overflow-hidden bg-surface text-ink sm:m-auto sm:w-[calc(100%-3rem)] sm:max-w-5xl sm:h-[min(760px,calc(100dvh-3rem))] sm:rounded-xl backdrop:bg-ink/60";
    dialog.setAttribute("aria-labelledby", "route-title");

    // The map that is open now, or null. A late location answer checks that its view is still the open one.
    let view = null;
    let oldOverflow = "";

    const part = (name) => dialog.querySelector(`[data-route="${name}"]`);

    function drawShell({ facility, x }) {
        dialog.innerHTML = `
            <div class="flex h-full flex-col">
                <div class="flex shrink-0 items-center gap-3 border-b border-stoneborder px-4 py-2">
                    <h2 id="route-title" tabindex="-1" class="min-w-0 flex-1 text-lg font-bold leading-snug text-ink break-words focus:outline-none">${escapeHtml(x.title(facility.name))}</h2>
                    <button type="button" data-route-close class="shrink-0 min-h-[48px] px-4 rounded-lg border border-stoneborder bg-white hover:bg-pine-light text-pine text-base font-semibold transition-colors ${RING}">${x.close}</button>
                </div>
                <div class="relative min-h-[120px] flex-1 bg-pine-light">
                    <p class="absolute inset-0 flex items-center justify-center p-4 text-center text-base text-stone-700">${x.loadingMap}</p>
                    <div data-route="map" class="absolute inset-0"></div>
                </div>
                <div class="max-h-[50%] shrink-0 space-y-2 overflow-y-auto border-t border-stoneborder p-4">
                    <p data-route="message" role="status" class="text-base font-bold text-ink empty:hidden"></p>
                    <div data-route="actions" class="space-y-2"></div>
                    <p class="text-base text-stone-700">${x.hint}</p>
                </div>
            </div>`;
    }

    // A new iframe each time: changing src on the old one would add a step to the phone's Back button
    function showMap() {
        const { facility, origin, x } = view;
        part("map").innerHTML = `<iframe title="${escapeHtml(x.map(facility.name))}" src="${escapeHtml(embedUrl(facility, origin))}"
            referrerpolicy="no-referrer-when-downgrade" allowfullscreen class="block h-full w-full border-0"></iframe>`;
    }

    // phase: noOrigin, locating, denied, unavailable or ready
    function setPhase(phase) {
        const { facility: f, origin, x } = view;
        view.phase = phase;
        let message = x[phase];
        if (phase === "ready") {
            const km = hasPoint(f) ? distanceKm(origin, f) : null;
            message = km === null ? "" : x.summary(formatKm(km), estimateMinutes(km));
        }
        part("message").textContent = message;

        const hadFocus = part("actions").contains(document.activeElement);
        part("actions").innerHTML = `
            ${origin?.kind === "barangay" ? `<p class="text-base text-stone-700">${escapeHtml(x.fromMiddle(origin.label))}</p>` : ""}
            ${phase === "ready" ? "" : `<button type="button" data-route-locate aria-disabled="${phase === "locating"}" class="${MAIN_BUTTON}">${x.useLocation}</button>`}
            <div class="grid gap-2 sm:grid-flow-col sm:auto-cols-fr">
                <a href="${escapeHtml(googleMapsUrl(f, origin))}" target="_blank" rel="noopener" class="${phase === "ready" ? MAIN_BUTTON : SECOND_BUTTON}"><span>${x.google} <span class="sr-only">(${x.newTab})</span></span></a>
                ${f.tel ? `<a href="tel:${escapeHtml(f.tel)}" class="${SECOND_BUTTON}">${x.call} ${escapeHtml(f.phone || f.tel)}</a>` : ""}
            </div>`;
        // The buttons were replaced, so put the focus back, or on the title when the button is gone
        if (hadFocus) (dialog.querySelector("[data-route-locate]") || dialog.querySelector("#route-title")).focus();
    }

    async function useLocation() {
        const mine = view;
        if (!mine || mine.phase === "locating") return;
        setPhase("locating");
        let point;
        try {
            point = await locate();
        } catch (error) {
            if (view === mine) setPhase(error.code === "denied" ? "denied" : "unavailable");
            return;
        }
        if (view !== mine) return; // The map was closed while waiting
        mine.origin = { ...point, label: mine.x.here, kind: "gps" };
        showMap();
        setPhase("ready");
        onOrigin(mine.origin);
    }

    function cleanUp() {
        if (!view) return;
        const { facility } = view;
        view = null;
        dialog.innerHTML = "";
        document.documentElement.style.overflow = oldOverflow;
        // If the button that opened the map was redrawn meanwhile, focus the new one
        if (document.activeElement === document.body) {
            document.querySelector(`[data-nearby-choose="${CSS.escape(facility.id)}"]`)?.focus({ preventScroll: true });
        }
    }

    function close() {
        if (dialog.open) dialog.close();
        cleanUp();
    }

    function open(facility) {
        close();
        const origin = getOrigin();
        view = { facility, origin: hasPoint(origin) ? origin : null, x: textFor(getLang()), phase: "" };
        drawShell(view);
        oldOverflow = document.documentElement.style.overflow;
        document.documentElement.style.overflow = "hidden";
        dialog.showModal();
        dialog.querySelector("#route-title").focus();
        showMap();
        setPhase(view.origin ? "ready" : "noOrigin");
    }

    dialog.addEventListener("click", (e) => {
        if (e.target === dialog || e.target.closest("[data-route-close]")) close();
        else if (e.target.closest("[data-route-locate]")) useLocation();
    });
    // Esc closes the dialog without close(). The event comes late, so skip it if a new map is already open.
    dialog.addEventListener("close", () => {
        if (!dialog.open) cleanUp();
    });

    return { open, close };
}
