// The hero map: starts on the whole city, then glides down to the facilities.
// Every facility with a lat and lng in facilities.js gets a marker by itself.
import { CITY_DETAIL, CITY_SIMPLE, RIVER } from "../data/city-outline.js";
import { finderText } from "./finder-text.js";
import { hasPoint } from "./geo.js";

const DRAW_MS = 2300; // the outline draws, then rests
const FLY_MS = 1700;
const POP_GAP_MS = 130;
const NAME_MS = 2300;
const NAME_GAP_MS = 350;
const SMALL_WIDTH = 400; // narrower maps get smaller markers

const LNG_SCALE = Math.cos((8.4 * Math.PI) / 180); // a degree of longitude is a bit shorter than one of latitude here
const project = (lng, lat) => [(lng - 124.62) * LNG_SCALE * 1000, (8.33 - lat) * 1000];
const pointOf = ({ lng, lat }) => project(lng, lat);

function boxOf(points) {
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}
const CITY_BOX = boxOf(CITY_SIMPLE.map((p) => project(...p)));

// A mistyped lat or lng would zoom the whole map out, so a place outside the city gets no marker
export function placesOnMap(facilities) {
    return facilities.filter((facility) => {
        if (!hasPoint(facility)) return false;
        const [x, y] = pointOf(facility);
        return x >= CITY_BOX.left && x <= CITY_BOX.right && y >= CITY_BOX.top && y <= CITY_BOX.bottom;
    });
}

// The camera that fits a box in a width x height panel: scale, and the map point at the center
export function fitBox(box, width, height, [top, right, bottom, left]) {
    const MIN_SIZE = 20; // keeps one lone facility from zooming in without end
    const scale = Math.min(
        (width - left - right) / Math.max(box.right - box.left, MIN_SIZE),
        (height - top - bottom) / Math.max(box.bottom - box.top, MIN_SIZE)
    );
    return {
        scale,
        x: (box.left + box.right) / 2 - (left - right) / 2 / scale,
        y: (box.top + box.bottom) / 2 - (top - bottom) / 2 / scale,
    };
}

// Pushes markers apart so none hide each other. The dot stays on the true spot.
export function spread(points, minGap) {
    const moved = points.map((p) => [...p]);
    for (let round = 0; round < 80; round++) {
        for (let i = 0; i < moved.length; i++) {
            for (let j = i + 1; j < moved.length; j++) {
                let dx = moved[j][0] - moved[i][0];
                const dy = moved[j][1] - moved[i][1];
                if (!dx && !dy) dx = 0.01; // the same building: push sideways
                const gap = Math.hypot(dx, dy);
                if (gap >= minGap) continue;
                const push = (minGap - gap) / 2 / gap;
                moved[i][0] -= dx * push;
                moved[i][1] -= dy * push;
                moved[j][0] += dx * push;
                moved[j][1] += dy * push;
            }
        }
    }
    return moved;
}

const toPath = (points) => "M" + points.map((p) => project(...p).map((v) => v.toFixed(2)).join(" ")).join("L");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

// The logo mark on a white backing, so it reads on the map
const MARKER = `<svg viewBox="26 12 149 177"><path fill="#fff" stroke="#fff" stroke-width="30" stroke-linejoin="round" d="M108 24.500A60 60 0 0 0 40 84C40 124 82 148 100 172C118 148 160 124 160 84C160 50 138 26 108 24.500Z"/><path fill="none" stroke="#2FA67C" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" d="M108 24.500A60 60 0 0 0 40 84C40 124 82 148 100 176C118 148 160 124 160 84H138L126 106L109 62L98 84H82"/><path fill="#F0802B" stroke="#F0802B" stroke-width="4" stroke-linejoin="round" d="M143 20h12v13h13v12h-13v13h-12V45h-13V33h13Z"/></svg>`;
const PAUSE_ICON = `<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M2 1h3v10H2zM7 1h3v10H7z"/></svg>`;
const PLAY_ICON = `<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M3 1l8 5-8 5z"/></svg>`;

function mapHtml() {
    const { left, top, right, bottom } = CITY_BOX;
    return `
        <svg class="city-base" aria-hidden="true">
            <g data-camera>
                <path data-land d="${toPath(CITY_DETAIL)}Z" pathLength="1" fill="#F7FDFA" stroke="#0E5A47" stroke-linejoin="round" />
                <path data-river d="${RIVER.map(toPath).join("")}" fill="none" stroke="#8FD8BF" stroke-linecap="round" />
            </g>
            <text data-sea class="city-sea">Macajalar Bay</text>
            <g data-marks></g>
        </svg>
        <div class="city-mini" aria-hidden="true">
            <svg viewBox="${left - 6} ${top - 6} ${right - left + 12} ${bottom - top + 12}">
                <path d="${toPath(CITY_SIMPLE)}Z" fill="#BDE8D8" stroke="#0E5A47" stroke-width="5" />
                <rect data-view fill="#F0802B33" stroke="#F0802B" stroke-width="9" rx="4" />
            </svg>
        </div>
        <div data-pins aria-hidden="true"></div>
        <div class="city-tag" data-tag aria-hidden="true"></div>
        <button type="button" class="city-pause" data-pause><span></span></button>`;
}

// The page redraws its HTML, so this keeps one map and moves it into each new hero.
// Making a new map each time would start the animation over.
export function createCityMap(facilities) {
    const places = placesOnMap(facilities);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const el = document.createElement("div");
    el.className = "city-map";
    el.setAttribute("role", "group");
    el.innerHTML = mapHtml();
    const part = (name) => el.querySelector(`[data-${name}]`);
    const [cameraEl, landEl, riverEl, seaEl, marksEl, miniView, pinsEl, tagEl, pauseEl] =
        ["camera", "land", "river", "sea", "marks", "view", "pins", "tag", "pause"].map(part);

    const pins = places.map(() => {
        const pin = document.createElement("div");
        pin.className = "city-pin";
        pin.innerHTML = `<span>${MARKER}</span>`;
        pinsEl.append(pin);
        const mark = document.createElementNS("http://www.w3.org/2000/svg", "g");
        mark.innerHTML = `<path class="city-stalk" /><circle class="city-ring" r="4" /><circle class="city-dot" r="0" />`;
        marksEl.append(mark);
        const [stalk, ring, dot] = mark.children;
        return { pin, stalk, ring, dot };
    });

    let width = 0;
    let height = 0;
    let camera = null;
    let spots = []; // where each marker is drawn, in pixels
    let lang = "en";
    let run = 0; // goes up to stop whatever animation is playing
    let started = false;
    let paused = false;

    const wholeCity = () => fitBox(CITY_BOX, width, height, [16, 16, 16, 16]);
    // Room on top for a grown marker, and below for the corner map
    const facilitiesView = () => (places.length ? fitBox(boxOf(places.map(pointOf)), width, height, [62, 44, 34, 40]) : wholeCity());
    const pinSize = () => (width < SMALL_WIDTH ? 25 : 32);

    function draw(next) {
        camera = next;
        const { scale, x, y } = camera;
        const toScreen = ([px, py]) => [(px - x) * scale + width / 2, (py - y) * scale + height / 2];

        cameraEl.setAttribute("transform", `translate(${width / 2 - x * scale} ${height / 2 - y * scale}) scale(${scale})`);
        landEl.style.strokeWidth = 2.5 / scale;
        riverEl.style.strokeWidth = 5 / scale;
        miniView.setAttribute("x", x - width / scale / 2);
        miniView.setAttribute("y", y - height / scale / 2);
        miniView.setAttribute("width", width / scale);
        miniView.setAttribute("height", height / scale);

        const [seaX, seaY] = toScreen(project(124.69, 8.4925));
        seaEl.setAttribute("x", Math.min(seaX, width - 106));
        seaEl.setAttribute("y", Math.max(20, Math.min(seaY, 30)));

        const dots = places.map((place) => toScreen(pointOf(place)));
        spots = spread(dots, pinSize() * 1.15);
        pins.forEach(({ pin, stalk, ring, dot }, i) => {
            const [dotX, dotY] = dots[i];
            const [pinX, pinY] = spots[i];
            pin.style.transform = `translate(${pinX}px, ${pinY}px)`;
            pin.style.setProperty("--size", `${pinSize()}px`);
            stalk.setAttribute("d", `M${dotX} ${dotY}L${pinX} ${pinY}`);
            for (const circle of [ring, dot]) {
                circle.setAttribute("cx", dotX);
                circle.setAttribute("cy", dotY);
            }
        });
    }

    // The page slides over the map, so being on the screen is not enough: look at what is on top
    function isSeen() {
        const box = el.getBoundingClientRect();
        return !document.hidden && el.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
    }

    function showPin(i, isShown) {
        const { pin, stalk, dot } = pins[i];
        pin.classList.toggle("is-in", isShown);
        stalk.classList.toggle("is-in", isShown);
        dot.setAttribute("r", isShown ? 4 : 0);
    }

    // Grows one marker and shows its name. null = none.
    function spotlight(index) {
        pins.forEach(({ pin, ring }, i) => {
            pin.classList.toggle("is-on", i === index);
            ring.classList.toggle("is-on", i === index);
        });
        tagEl.classList.toggle("is-in", index !== null);
        if (index === null) return;
        tagEl.textContent = places[index].shortName || places[index].name;
        const [x, y] = spots[index];
        const tagWidth = tagEl.offsetWidth;
        const isLow = y > height - 46; // no room under the marker, so the name goes over it
        tagEl.style.left = `${Math.max(6, Math.min(width - tagWidth - 6, x - tagWidth / 2))}px`;
        tagEl.style.top = `${isLow ? y - pinSize() * 1.8 - 34 : y + 10}px`;
    }

    function settle() {
        run++;
        for (const line of [landEl, riverEl]) line.getAnimations().forEach((animation) => animation.cancel());
        draw(facilitiesView());
        spotlight(null);
        el.classList.add("is-ready");
        pins.forEach((_, i) => showPin(i, true));
    }

    // Zooms evenly, and moves so the target stays in view all the way down
    function fly(isCurrent) {
        const from = camera;
        const start = performance.now();
        return new Promise((resolve) => {
            const step = (now) => {
                if (!isCurrent()) return resolve();
                const to = facilitiesView(); // asked again on each step, because the phone may be turned
                const time = Math.min(1, Math.max(0, now - start) / FLY_MS);
                const eased = ease(time);
                const scale = from.scale * (to.scale / from.scale) ** eased;
                const moved = Math.abs(to.scale - from.scale) < 1e-6 ? eased : (1 / from.scale - 1 / scale) / (1 / from.scale - 1 / to.scale);
                draw({ scale, x: from.x + (to.x - from.x) * moved, y: from.y + (to.y - from.y) * moved });
                if (time < 1) requestAnimationFrame(step);
                else resolve();
            };
            requestAnimationFrame(step);
        });
    }

    async function playIntro() {
        const id = ++run;
        const isCurrent = () => id === run;
        draw(wholeCity());
        landEl.animate(
            [
                { strokeDasharray: "1 1", strokeDashoffset: 1, fillOpacity: 0 },
                { strokeDasharray: "1 1", strokeDashoffset: 0, fillOpacity: 0, offset: 0.75 },
                { strokeDasharray: "1 1", strokeDashoffset: 0, fillOpacity: 1 },
            ],
            { duration: 1700 }
        );
        riverEl.animate([{ opacity: 0 }, { opacity: 0, offset: 0.75 }, { opacity: 1 }], { duration: 1700 });
        await wait(DRAW_MS);
        if (!isCurrent()) return;
        await fly(isCurrent);
        if (!isCurrent()) return;
        el.classList.add("is-ready");
        for (let i = 0; i < pins.length; i++) {
            showPin(i, true);
            await wait(POP_GAP_MS);
            if (!isCurrent()) return;
        }
        await wait(900);
        if (isCurrent()) cycleNames();
    }

    async function cycleNames() {
        const id = ++run;
        for (let i = 0; id === run && places.length; ) {
            // Nobody is looking, so save the battery
            if (!isSeen()) {
                await wait(500);
                continue;
            }
            spotlight(i);
            await wait(NAME_MS);
            if (id !== run) return;
            spotlight(null);
            await wait(NAME_GAP_MS);
            i = (i + 1) % places.length;
        }
    }

    function updateLabels() {
        const x = finderText(lang);
        el.setAttribute("aria-label", x.mapLabel(places.length));
        pauseEl.setAttribute("aria-label", paused ? x.mapPlay : x.mapPause);
        pauseEl.firstElementChild.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    }

    pauseEl.addEventListener("click", () => {
        paused = !paused;
        updateLabels();
        settle();
        if (!paused) cycleNames();
    });

    calm.addEventListener("change", () => {
        if (!started) return;
        settle();
        if (!calm.matches && !paused) cycleNames();
    });

    // Also runs when the map is first put on the page. The size is 0 while it is off the page.
    new ResizeObserver(() => {
        const { clientWidth, clientHeight } = el;
        if (!clientWidth || (clientWidth === width && clientHeight === height)) return;
        width = clientWidth;
        height = clientHeight;
        if (started) {
            draw(el.classList.contains("is-ready") ? facilitiesView() : wholeCity());
            tagEl.classList.remove("is-in"); // its place is out of date
            return;
        }
        started = true;
        if (calm.matches) settle();
        else playIntro();
    }).observe(el);

    return {
        count: places.length,
        attach(slot, newLang) {
            lang = newLang;
            updateLabels();
            slot.append(el);
        },
    };
}
