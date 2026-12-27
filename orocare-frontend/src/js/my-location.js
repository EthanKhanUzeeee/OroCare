// The "You are in ..." card under "Use my location": the barangay's name and a small map with the person in the middle.
// The map is drawn from our own borders, so the location stays in the browser. Google only gets it when the link is tapped.
import { RIVER } from "../data/city-outline.js";
import { initialFacilities } from "../data/facilities.js";
import { escapeHtml } from "./escape-html.js";
import { distanceKm, hasPoint } from "./geo.js";

const ROUGH_M = 500; // From here on the point can be in the next barangay, so say "near"
const TOO_ROUGH_M = 5000; // From here on a barangay's name would be a guess
const MAP_HEIGHT = 220; // px
const KM_PER_DEGREE = 111.195;
const LETTER_PX = 7.2; // average width of a letter in the labels
const MAX_LABELS = 5; // more than this looks crowded
const TOWNS = ["Baungon", "Iligan City", "Libona", "Manolo Fortich", "Opol", "Tagoloan", "Talakag"];
const isNumbered = (name) => name.startsWith("Barangay "); // The 40 small ones downtown, drawn as one area

// Bisaya and Filipino are drafts for a native speaker to check.
const HERE_TEXT = {
    en: {
        inside: (name) => `You are in ${name}`, near: (name) => `You are near ${name}`,
        rough: "We only found your rough area", outside: "You are outside Cagayan de Oro", found: "We found your location",
        accurate: (size) => `Accurate to about ${size}.`,
        maybeOff: (size) => `This can be off by about ${size}. If it looks wrong, try again, or use a phone.`,
        noMap: "The map could not load.", you: "You", centre: "City centre", facility: "Health facility", google: "See it on Google Maps", newTab: "opens in a new tab",
    },
    bis: {
        inside: (name) => `Naa ka sa ${name}`, near: (name) => `Duol ka sa ${name}`,
        rough: "Ang banabana ra sa imong lugar ang among nakita", outside: "Naa ka sa gawas sa Cagayan de Oro", found: "Nakita na ang imong lokasyon",
        accurate: (size) => `Mga ${size} ang posible nga kalainan.`,
        maybeOff: (size) => `Mahimong masayop og mga ${size}. Kung dili sakto, sulayi pag-usab, o gamit og telepono.`,
        noMap: "Wala ma-load ang mapa.", you: "Ikaw", centre: "Sentro sa lungsod", facility: "Pasilidad sa panglawas", google: "Tan-awa sa Google Maps", newTab: "moabli sa bag-ong tab",
    },
    fil: {
        inside: (name) => `Nasa ${name} ka`, near: (name) => `Malapit ka sa ${name}`,
        rough: "Tantiyang lugar mo lang ang nahanap namin", outside: "Nasa labas ka ng Cagayan de Oro", found: "Nahanap na ang iyong lokasyon",
        accurate: (size) => `Mga ${size} ang posibleng pagkakaiba.`,
        maybeOff: (size) => `Maaaring magkamali nang mga ${size}. Kung mali, subukan ulit, o gumamit ng phone.`,
        noMap: "Hindi ma-load ang mapa.", you: "Ikaw", centre: "Sentro ng lungsod", facility: "Pasilidad pangkalusugan", google: "Tingnan sa Google Maps", newTab: "magbubukas sa bagong tab",
    },
};

// Large file, so it loads only when someone shares a location. A failed load is tried again next time.
let shapes = null;
export function loadShapes() {
    shapes ||= import("../data/barangay-shapes.js").catch((error) => {
        shapes = null;
        throw error;
    });
    return shapes;
}

// Counts how many borders lie to the right of the point: an odd number means it is inside
function isInside({ lat, lng }, rings) {
    let inside = false;
    for (const ring of rings) {
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const [x1, y1] = ring[i];
            const [x2, y2] = ring[j];
            if (y1 > lat !== y2 > lat && lng < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) inside = !inside;
        }
    }
    return inside;
}

// The name of the barangay or nearby town at a point, or null when it is in none of them
export const areaAt = (point, areas) => Object.keys(areas).find((name) => isInside(point, areas[name].shape)) || null;

// Metres as text: "20 m", "350 m", "1.4 km"
export const formatSize = (metres) => (metres < 995 ? `${Math.max(10, Math.round(metres / 10) * 10)} m` : `${Number((metres / 1000).toFixed(1))} km`);

// What the card says. area is null outside the map, and undefined when the borders did not load.
export function describe({ accuracy }, area, lang) {
    const x = HERE_TEXT[lang] || HERE_TEXT.en;
    const known = Number.isFinite(accuracy);
    const isRough = known && accuracy > ROUGH_M;
    let title = x.found;
    if (known && accuracy > TOO_ROUGH_M) title = x.rough;
    else if (area) title = (isRough ? x.near : x.inside)(area);
    else if (area === null) title = x.outside;
    return { title, note: known ? (isRough ? x.maybeOff : x.accurate)(formatSize(accuracy)) : "" };
}

// The person is at 0,0 and 1 unit is 1 px. The box is wider than any screen, so the map fills its frame without stretching.
// area is the barangay to colour in, or null for none.
function mapSvg(origin, area, { AREAS, LAND }, width, x) {
    const nearest = Math.min(...initialFacilities.filter(hasPoint).map((f) => distanceKm(origin, f)));
    const reach = Math.min(6, Math.max(0.8, nearest * 1.3, ((origin.accuracy || 0) / 1000) * 1.2)); // km from the middle to the top
    const pxPerKm = MAP_HEIGHT / 2 / reach;
    const kmPerLng = KM_PER_DEGREE * Math.cos((origin.lat * Math.PI) / 180);
    const spot = ([lng, lat]) => [(lng - origin.lng) * kmPerLng * pxPerKm, (origin.lat - lat) * KM_PER_DEGREE * pxPerKm];
    const line = (points) => `M${points.map((point) => spot(point).map((n) => n.toFixed(1)).join(" ")).join("L")}`;
    const path = (rings) => rings.map((ring) => `${line(ring)}Z`).join("");

    const pins = initialFacilities.filter(hasPoint).map((f) => spot([f.lng, f.lat]));
    // Labels already placed, as [left, top, right, bottom]. A new one shows only where it covers nothing.
    const taken = [[-34, -36, 34, 14], ...pins.map(([px, py]) => [px - 8, py - 8, px + 8, py + 8])];
    const all = Object.entries(AREAS);
    const downtown = all.filter(([name]) => isNumbered(name));
    const middle = [0, 1].map((side) => downtown.reduce((sum, [, { at }]) => sum + at[side], 0) / downtown.length);
    const labels = [[x.centre, { at: middle }], ...all.filter(([name]) => !isNumbered(name))]
        .map(([name, { at }]) => ({ name, at: spot(at) }))
        .sort((a, b) => Math.hypot(...a.at) - Math.hypot(...b.at))
        .filter(({ name, at: [px, py] }) => {
            const half = (name.length * LETTER_PX) / 2 + 3;
            const box = [px - half, py - 9, px + half, py + 9];
            if (box[0] < -width / 2 || box[2] > width / 2 || Math.abs(py) > MAP_HEIGHT / 2 - 12) return false;
            if (taken.some((other) => box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1])) return false;
            taken.push(box);
            return true;
        })
        .slice(0, MAX_LABELS);
    const shapes = (list, look) => `<path d="${list.map(([, { shape }]) => path(shape)).join("")}" stroke-linejoin="round" ${look}/>`;

    return `
        <svg aria-hidden="true" viewBox="-600 ${-MAP_HEIGHT / 2} 1200 ${MAP_HEIGHT}" preserveAspectRatio="xMidYMid slice" class="block w-full bg-[#DDEFF5]" style="height:${MAP_HEIGHT}px">
            <path d="${path(LAND)}" fill="#F4F3ED"/>
            ${shapes(all.filter(([name]) => TOWNS.includes(name)), `fill="#F4F3ED" stroke="#fff" stroke-width="2"`)}
            ${shapes(all.filter(([name]) => !TOWNS.includes(name) && !isNumbered(name)), `fill="#E3F3EC" stroke="#fff" stroke-width="2"`)}
            ${shapes(downtown, `fill="#fff" stroke="#fff" stroke-width="4"`)}
            ${shapes(downtown, `fill="#E3F3EC" stroke="#E3F3EC"`)}
            ${shapes(all.filter(([name]) => name === area), `fill="#BDE8D5" stroke="#fff" stroke-width="2"`)}
            ${RIVER.map((points) => `<path d="${line(points)}" fill="none" stroke="#B5DCEA" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`).join("")}
            ${origin.accuracy ? `<circle r="${((origin.accuracy / 1000) * pxPerKm).toFixed(1)}" fill="#F0802B" fill-opacity=".14"/>` : ""}
            ${pins.map(([px, py]) => `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5.5" fill="#0E5A47" stroke="#fff" stroke-width="2"/>`).join("")}
            <g font-size="13" font-weight="500" text-anchor="middle" fill="#3F6257">
                ${labels.map(({ name, at: [px, py] }) => `<text x="${px.toFixed(1)}" y="${(py + 4).toFixed(1)}">${escapeHtml(name)}</text>`).join("")}
            </g>
            <circle r="17" fill="#F0802B" fill-opacity=".22"/>
            <circle r="9" fill="#F0802B" stroke="#fff" stroke-width="3"/>
            <text y="-22" font-size="14" font-weight="700" text-anchor="middle" fill="#C2410C" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${x.you}</text>
        </svg>`;
}

function cardHtml(origin, data, width, lang) {
    const x = HERE_TEXT[lang] || HERE_TEXT.en;
    const area = data ? areaAt(origin, data.AREAS) : undefined;
    const { title, note } = describe(origin, area, lang);
    const google = `https://www.google.com/maps/search/?api=1&query=${origin.lat},${origin.lng}`;
    // Outside every border there is nothing to draw around the dot
    // Phones show only the words, because this map would push the answer off the screen
    const map = data && area ? `<div class="hidden md:block">
        ${mapSvg(origin, origin.accuracy > TOO_ROUGH_M ? null : area, data, width, x)}
        <p class="flex flex-wrap items-center gap-x-3 border-t border-stoneborder px-4 py-1.5 text-xs text-stone-600">
            <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-pine"></span>${x.facility}</span>
            <span>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" class="underline underline-offset-2">OpenStreetMap</a>, PSA</span>
        </p></div>` : "";
    return `
        <div class="mt-4 overflow-hidden rounded-xl border-[1.5px] border-stoneborder bg-white">
            <div class="px-4 pt-3 pb-1">
                <p class="font-serif text-lg font-semibold leading-snug text-pine">${escapeHtml(title)}</p>
                <p class="text-stone-600">${note}${data ? "" : ` ${x.noMap}`}</p>
                <a href="${google}" target="_blank" rel="noopener" class="btn-text"><span>${x.google} <span class="sr-only">(${x.newTab})</span></span></a>
            </div>
            ${map}
        </div>`;
}

// Fills box with the card when the origin is the phone's location, and empties it for anything else.
// Safe to call on every refresh: it draws again only when the location or the language changed.
// The promise ends when the card is drawn.
const drawings = new WeakMap();
export function showMyLocation(box, origin, lang) {
    const isGps = origin?.kind === "gps" && hasPoint(origin);
    const key = isGps ? [origin.lat, origin.lng, origin.accuracy, lang].join() : "";
    if ((box.dataset.shown || "") === key) return drawings.get(box);
    box.dataset.shown = key;
    if (!isGps) box.innerHTML = "";
    const drawing = isGps && loadShapes().catch(() => null).then((data) => {
        if (box.dataset.shown === key) box.innerHTML = cardHtml(origin, data, box.clientWidth, lang);
    });
    drawings.set(box, drawing);
    return drawing;
}
