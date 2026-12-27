// The moving map behind the hero. Pins drop onto a tilted city, the camera travels low from one to the next,
// rises to the view from above, dives back down, and the trip repeats.
// Phones get a light version: the map is drawn once, and the pins take turns floating up.
// Every facility with a lat and lng in facilities.js gets a pin by itself.
// Distances are in map units: thousandths of a degree, about 110 meters.
import { CITY_DETAIL, CITY_SIMPLE, RIVER } from "../data/city-outline.js";
import { finderText } from "./finder-text.js";
import { hasPoint } from "./geo.js";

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

// The order the camera visits the places: starts at the one farthest out, then keeps the trip short
export function visitOrder(points) {
    if (points.length < 3) return points.map((_, i) => i);
    const gap = (a, b) => Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]);
    const all = points.map((_, i) => i);
    const farness = (i) => all.reduce((sum, j) => sum + gap(i, j), 0);
    const order = [all.reduce((a, b) => (farness(b) > farness(a) ? b : a))];
    while (order.length < all.length) {
        const last = order.at(-1);
        order.push(all.filter((i) => !order.includes(i)).reduce((a, b) => (gap(last, b) < gap(last, a) ? b : a)));
    }
    // Turns a part of the trip around whenever that makes it shorter
    for (let isShorter = true; isShorter; ) {
        isShorter = false;
        for (let i = 1; i < order.length - 1; i++) {
            for (let j = i + 1; j < order.length; j++) {
                const end = order[j + 1];
                const before = gap(order[i - 1], order[i]) + (end === undefined ? 0 : gap(order[j], end));
                const after = gap(order[i - 1], order[j]) + (end === undefined ? 0 : gap(order[i], end));
                if (after >= before - 1e-6) continue;
                order.splice(i, j - i + 1, ...order.slice(i, j + 1).reverse());
                isShorter = true;
            }
        }
    }
    return order;
}

const LAND = CITY_DETAIL.map((p) => project(...p));
const RIVER_HALF = 0.8;

// One long shape per river. Drawing it piece by piece took most of the time of every frame.
function toRibbon(line, half) {
    const sides = line.map((p, i) => {
        const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [(-(b[1] - a[1]) / long) * half, ((b[0] - a[0]) / long) * half];
    });
    const left = line.map((p, i) => [p[0] + sides[i][0], p[1] + sides[i][1]]);
    const right = line.map((p, i) => [p[0] - sides[i][0], p[1] - sides[i][1]]);
    return [...left, ...right.reverse()];
}
const RIVERS = RIVER.map((line) => toRibbon(line.map((p) => project(...p)), RIVER_HALF));
const COLORS = { sea: "#BDE8D8", land: "#F7FDFA", coast: "#0E5A47", river: "#8FD8BF", grid: "#D3ECE2", path: "#F5B27E", oro: "#F0802B", pine: "#0E5A47" };
const MARKER = `<svg xmlns="http://www.w3.org/2000/svg" width="298" height="354" viewBox="26 12 149 177"><path fill="#fff" stroke="#fff" stroke-width="30" stroke-linejoin="round" d="M108 24.500A60 60 0 0 0 40 84C40 124 82 148 100 172C118 148 160 124 160 84C160 50 138 26 108 24.500Z"/><path fill="none" stroke="#2FA67C" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" d="M108 24.500A60 60 0 0 0 40 84C40 124 82 148 100 176C118 148 160 124 160 84H138L126 106L109 62L98 84H82"/><path fill="#F0802B" stroke="#F0802B" stroke-width="4" stroke-linejoin="round" d="M143 20h12v13h13v12h-13v13h-12V45h-13V33h13Z"/></svg>`;
const PAUSE_ICON = `<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M2 1h3v10H2zM7 1h3v10H7z"/></svg>`;
const PLAY_ICON = `<svg viewBox="0 0 12 12" aria-hidden="true"><path fill="currentColor" d="M3 1l8 5-8 5z"/></svg>`;

const DOWN = Math.PI / 2; // looking straight down
const LOW = (13 * Math.PI) / 180;
const LOW_DISTANCE = 8.5;
const DROP_AT = 0.7; // seconds
const DROP_GAP = 0.27;
const DROP_TIME = 0.55;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const soft = (t) => t * t * (3 - 2 * t);
const FULL_TURN = 2 * Math.PI;
const turn = (from, to, t) => {
    const gap = ((((to - from + Math.PI) % FULL_TURN) + FULL_TURN) % FULL_TURN) - Math.PI; // the short way around
    return from + gap * t;
};
const headingTo = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1]);

// The whole trip as a list of moves. A camera looks at (x, y) from a distance, tilted down by pitch, facing heading.
// focus is the part of the hero that the words leave free.
export function planTrip(points, focus) {
    const box = boxOf(points);
    const lens = focus.height * 1.02;
    const top = fitBox(box, focus.width, focus.height, [48, 36, 20, 36]);
    const above = { x: top.x, y: top.y, distance: lens / top.scale, pitch: DOWN, heading: 0 };
    const wideDistance = 62 * Math.max(1, (1.4 * focus.height) / focus.width) * Math.max((box.right - box.left) / 51, (box.bottom - box.top) / 41, 0.4);
    const wide = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2, distance: wideDistance, pitch: 0.66, heading: 0 };
    const wideEnd = { ...wide, distance: wideDistance * 0.94, pitch: 0.63 };

    const headings = points.map((p, i) => (i ? headingTo(points[i - 1], p) : headingTo(p, points[1] || [p[0], p[1] - 1])));
    const at = (i, heading) => ({ x: points[i][0], y: points[i][1], distance: LOW_DISTANCE, pitch: LOW, heading });
    const moves = [];
    let length = 0;
    const add = (seconds, from, to, { stop = null, isDrift = false } = {}) => {
        moves.push({ start: length, seconds, from, to, stop, isDrift });
        length += seconds;
    };

    add(DROP_AT + points.length * DROP_GAP + 1.1, wide, wideEnd, { isDrift: true });
    add(2.6, wideEnd, at(0, headings[0]));
    const loopStart = length; // the pins drop only the first time
    points.forEach((p, i) => {
        const next = headings[i + 1] ?? headings[i];
        add(1.5, at(i, headings[i]), at(i, next), { stop: i, isDrift: true });
        if (i === points.length - 1) return;
        const far = Math.hypot(points[i + 1][0] - p[0], points[i + 1][1] - p[1]);
        add(clamp(1.1 + far * 0.055, 1.3, 3), at(i, next), at(i + 1, next));
    });
    add(2.4, at(points.length - 1, headings.at(-1)), above);
    add(2.2, above, above, { isDrift: true });
    add(3, above, at(0, headings[0]));
    return { moves, loopStart, length };
}

const TURN_MS = 3500;
const MAX_DOTS = 1.3e6;
const SLOW_FRAME = 0.04; // seconds, so under 25 pictures a second
const SLOW_COUNT = 15;
const MAX_STEP = 0.5; // seconds. A slow computer skips ahead, so the trip never turns into slow motion.

// For phones: one tilted view, as close as it can be with every pin inside the free part of the hero.
// Returns the camera and the free part, moved so that the pins are in the middle.
export function phoneView(points, focus) {
    const box = boxOf(points);
    const camera = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2, pitch: 0.66, heading: 0, stop: null, nameAlpha: 0 };
    const room = { width: focus.width - 56, height: focus.height - 74 }; // a floating pin needs space above
    for (let distance = 12; ; distance += 1) {
        const lens = createLens({ ...camera, distance }, focus);
        const seen = points.map(lens.see);
        const { left, top, right, bottom } = boxOf(seen.map(lens.toScreen));
        const fits = seen.every(([, , depth]) => depth > NEAR) && right - left <= room.width && bottom - top <= room.height;
        if (!fits && distance < 400) continue;
        const moved = { left: focus.left + focus.width / 2 - (left + right) / 2, top: focus.top + 54 + room.height / 2 - (top + bottom) / 2 };
        return { camera: { ...camera, distance }, focus: { ...focus, left: focus.left + moved.left, top: focus.top + moved.top } };
    }
}

// Where the camera is at a time in seconds
export function cameraAt({ moves, loopStart, length }, seconds) {
    const time = seconds < length ? seconds : loopStart + ((seconds - loopStart) % (length - loopStart));
    const move = moves.findLast(({ start }) => start <= time);
    const { from, to, stop } = move;
    const part = clamp((time - move.start) / move.seconds, 0, 1);
    const eased = move.isDrift ? soft(part) : ease(part);
    const distance = from.distance * (to.distance / from.distance) ** eased;
    const zoomed = to.distance - from.distance;
    const moved = Math.abs(zoomed) < 0.01 ? eased : (distance - from.distance) / zoomed; // keeps the target in view
    return {
        x: mix(from.x, to.x, moved),
        y: mix(from.y, to.y, moved),
        distance,
        pitch: mix(from.pitch, to.pitch, eased),
        heading: turn(from.heading, to.heading, eased),
        stop,
        nameAlpha: stop === null ? 0 : Math.min(1, part * 6, (1 - part) * 6),
    };
}

// Turns map points into places on the screen for one camera
function createLens(camera, focus) {
    const [sinP, cosP, sinH, cosH] = [Math.sin(camera.pitch), Math.cos(camera.pitch), Math.sin(camera.heading), Math.cos(camera.heading)];
    const zoom = focus.height * 1.02;
    const lowness = clamp((DOWN - camera.pitch) / (DOWN - LOW), 0, 1); // 1 = near the ground, 0 = from above
    const centerX = focus.left + focus.width / 2;
    const centerY = focus.top + focus.height * mix(0.5, 0.66, lowness);
    const eyeX = camera.x - sinH * cosP * camera.distance;
    const eyeY = camera.y + cosH * cosP * camera.distance;
    const eyeZ = sinP * camera.distance;
    return {
        zoom,
        lowness,
        sinP,
        eyeZ,
        horizon: centerY - zoom * Math.tan(Math.min(camera.pitch, 1.5)),
        // [right, up, depth] as the camera sees a point on the ground
        see([x, y]) {
            const dx = x - eyeX;
            const dy = y - eyeY;
            const ahead = dx * sinH - dy * cosH;
            return [dx * cosH + dy * sinH, ahead * sinP - eyeZ * cosP, ahead * cosP + eyeZ * sinP];
        },
        toScreen: ([right, up, depth]) => [centerX + (zoom * right) / depth, centerY - (zoom * up) / depth],
    };
}

const NEAR = 0.4;

// Cuts off what is behind the camera, which would otherwise be drawn upside down
function clipNear(seen) {
    const kept = [];
    seen.forEach((a, i) => {
        const b = seen[(i + 1) % seen.length];
        if (a[2] >= NEAR) kept.push(a);
        if (a[2] >= NEAR === b[2] >= NEAR) return;
        const t = (NEAR - a[2]) / (b[2] - a[2]);
        kept.push([mix(a[0], b[0], t), mix(a[1], b[1], t), NEAR]);
    });
    return kept;
}

function createPainter(g, lens, { width, height }) {
    const { see, toScreen, zoom } = lens;
    // Most of the grid is past the edges, and leaving that out saves a lot of time
    const isOutside = (spots) =>
        spots.every(([x]) => x < 0) || spots.every(([x]) => x > width) || spots.every(([, y]) => y < 0) || spots.every(([, y]) => y > height);
    function trace(points) {
        const shape = clipNear(points.map(see));
        if (shape.length < 3) return;
        const spots = shape.map(toScreen);
        if (isOutside(spots)) return;
        spots.forEach((spot, i) => g[i ? "lineTo" : "moveTo"](...spot));
        g.closePath();
    }
    // Everything of one color goes to the screen in one step. Hundreds of small steps are slow on wide screens.
    function fillAll(fill, traceAll) {
        g.beginPath();
        traceAll();
        g.fillStyle = fill;
        g.fill();
    }
    function area(points, fill, stroke) {
        fillAll(fill, () => trace(points));
        if (!stroke) return;
        g.strokeStyle = stroke;
        g.lineWidth = 2;
        g.stroke();
    }
    return {
        area,
        // From high up the strips are thinner than a dot. Plain lines look the same there and are many times faster.
        strips(lines, half, fill, distance) {
            const wide = (2 * half * zoom) / distance;
            if (wide < 1.1) {
                g.beginPath();
                for (const [a, b] of lines) {
                    const ends = clipNear([see(a), see(b)]);
                    const spots = ends.map(toScreen);
                    if (spots.length < 2 || isOutside(spots)) continue;
                    g.moveTo(...spots[0]);
                    g.lineTo(...spots[1]);
                }
                g.strokeStyle = fill;
                g.lineWidth = wide;
                return g.stroke();
            }
            fillAll(fill, () => lines.forEach((line) => trace(toRibbon(line, half))));
        },
        discs(points, radius, fill) {
            fillAll(fill, () => points.forEach((point) => {
                const seen = see(point);
                if (seen[2] < NEAR) return;
                const size = (zoom * radius) / seen[2];
                const [x, y] = toScreen(seen);
                g.moveTo(x + size, y);
                g.ellipse(x, y, size, size * Math.max(0.12, lens.eyeZ / Math.hypot(...seen)), 0, 0, FULL_TURN);
            }));
        },
    };
}

const GRID_STEP = 3;

// Reaches past every edge of the hero. From high up only every second line stays, or it would look like fog.
function drawGrid(g, painter, camera, size, lens) {
    const reach = Math.max(80, (Math.max(size.width, size.height) / lens.zoom) * camera.distance * 1.6);
    const half = 0.02 + 0.0007 * camera.distance;
    const inBetween = clamp((40 - camera.distance) / 20, 0, 1);
    const count = Math.ceil(reach / GRID_STEP);
    const midX = Math.round(camera.x / GRID_STEP);
    const midY = Math.round(camera.y / GRID_STEP);
    const steps = Array.from({ length: 2 * count + 1 }, (_, i) => i - count);
    const across = (n) => [[n * GRID_STEP, camera.y - reach], [n * GRID_STEP, camera.y + reach]];
    const along = (n) => [[camera.x - reach, n * GRID_STEP], [camera.x + reach, n * GRID_STEP]];
    for (const [middle, line] of [[midX, across], [midY, along]]) {
        const all = steps.map((i) => middle + i);
        g.globalAlpha = 1;
        painter.strips(all.filter((n) => n % 2 === 0).map(line), half, COLORS.grid, camera.distance);
        if (!inBetween) continue;
        g.globalAlpha = inBetween;
        painter.strips(all.filter((n) => n % 2 !== 0).map(line), half, COLORS.grid, camera.distance);
    }
    g.globalAlpha = 1;
}

// The sky and the mist belong to the view near the ground. From higher up they would be a pale band over the sea.
function drawSky(g, { horizon, lowness }, { width, height }) {
    const strength = clamp((lowness - 0.72) / 0.2, 0, 1);
    const haze = height * 0.13;
    if (horizon > 0) {
        g.fillStyle = COLORS.sea;
        g.fillRect(0, 0, width, horizon);
    }
    g.globalAlpha = strength;
    if (horizon > 0) {
        const sky = g.createLinearGradient(0, 0, 0, horizon);
        sky.addColorStop(0, "#A9E0CB");
        sky.addColorStop(1, "#EAF8F2");
        g.fillStyle = sky;
        g.fillRect(0, 0, width, horizon);
    }
    if (horizon > -haze) {
        const mist = g.createLinearGradient(0, horizon, 0, horizon + haze);
        mist.addColorStop(0, "rgba(234,248,242,1)");
        mist.addColorStop(1, "rgba(234,248,242,0)");
        g.fillStyle = mist;
        g.fillRect(0, Math.max(0, horizon - 1), width, haze + 1);
    }
    g.globalAlpha = 1;
}

function drawGround(g, painter, camera, size, lens, stops, hasGrid = true) {
    g.fillStyle = COLORS.sea;
    g.fillRect(0, 0, size.width, size.height);
    painter.area(LAND, COLORS.land, COLORS.coast);
    if (hasGrid) drawGrid(g, painter, camera, size, lens);
    for (const river of RIVERS) painter.area(river, COLORS.river);
    const path = [];
    for (let i = 1; i < stops.length; i++) {
        const [a, b] = [stops[i - 1].point, stops[i].point];
        const dots = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.1);
        for (let n = 1; n < dots; n++) {
            path.push([mix(a[0], b[0], n / dots), mix(a[1], b[1], n / dots)]);
        }
    }
    painter.discs(path, mix(0.24, 0.13, lens.lowness), COLORS.path);
}

function drawRing(g, x, y, size, flatness, alpha) {
    g.globalAlpha = alpha;
    g.strokeStyle = COLORS.oro;
    g.lineWidth = 2.5;
    g.beginPath();
    g.ellipse(x, y, size, size * flatness, 0, 0, FULL_TURN);
    g.stroke();
}

// Returns where the name goes, when the camera is stopped at this pin
function drawPin(g, logo, lens, focus, { index, seen }, camera, seconds) {
    const sinceDrop = seconds - DROP_AT - index * DROP_GAP;
    if (sinceDrop <= 0) return null;
    const fallen = clamp(sinceDrop / DROP_TIME, 0, 1);
    const landed = sinceDrop - DROP_TIME;
    const [x, y] = lens.toScreen(seen);
    const depth = seen[2];
    // Real size close by, but still easy to see from far away
    const smallest = mix(15, 34, clamp((camera.distance - 9) / 30, 0, 1));
    const size = clamp((lens.zoom * 3) / depth, smallest, focus.height * 0.42);
    const alpha = clamp((depth - 2.5) / 2.5, 0, 1); // fades as the camera goes past
    const flatness = Math.max(0.22, lens.sinP);

    if (landed > 0 && landed < 0.6) drawRing(g, x, y, landed * 50, flatness, 1 - landed / 0.6);
    const isStop = camera.stop === index;
    const pulse = (seconds % 1.4) / 1.4;
    if (isStop) drawRing(g, x, y, size * (0.2 + pulse * 0.6), flatness, (1 - pulse) * camera.nameAlpha);
    g.globalAlpha = alpha;
    g.fillStyle = "rgba(12,42,34,0.2)";
    g.beginPath();
    g.ellipse(x, y, size * 0.24 * fallen, size * 0.24 * flatness * fallen, 0, 0, FULL_TURN);
    g.fill();

    const squash = landed > 0 && landed < 0.35 ? 1 - 0.16 * Math.sin((landed / 0.35) * Math.PI) : 1;
    const tall = size * squash;
    const wide = size * 0.84 * (2 - squash);
    const above = (1 - fallen * fallen) * (y + size);
    if (logo.width) g.drawImage(logo, x - wide / 2, y - above - tall * 0.95, wide, tall);
    g.globalAlpha = 1;
    return isStop ? { x, y: y - tall - 12 } : null;
}

function drawName(g, name, { x, y }, alpha, width) {
    g.globalAlpha = alpha;
    g.font = "600 15px Figtree, sans-serif";
    const wide = g.measureText(name).width + 26;
    const left = clamp(x - wide / 2, 8, width - wide - 8);
    const top = Math.max(10, y - 30);
    g.fillStyle = COLORS.pine;
    g.beginPath();
    g.roundRect(left, top, wide, 30, 15);
    g.fill();
    g.fillStyle = "#fff";
    g.textBaseline = "middle";
    g.fillText(name, left + 13, top + 16);
    g.globalAlpha = 1;
}

// The page redraws its HTML, so this keeps one map and moves it into each new hero.
// Making a new map each time would start the trip over.
export function createCityMap(facilities) {
    const places = placesOnMap(facilities);
    const stops = visitOrder(places.map(pointOf)).map((i) => ({ id: places[i].id, point: pointOf(places[i]), name: places[i].shortName || places[i].name }));
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 767px)"); // the same width as in styles.css
    // Kept as a ready picture, because Firefox works an SVG out again each time it is drawn
    const logo = document.createElement("canvas");
    logo.width = 0;
    const logoSource = new Image();
    logoSource.src = `data:image/svg+xml;utf8,${encodeURIComponent(MARKER)}`;

    const el = document.createElement("div");
    el.className = "city-map";
    el.setAttribute("role", "img");
    el.innerHTML = `<canvas></canvas>${stops.map(() => `<span class="city-pin">${MARKER}</span>`).join("")}`;
    const [canvas, ...pins] = el.children;
    const g = canvas.getContext("2d", { alpha: false });
    const pauseButton = document.createElement("button");
    pauseButton.type = "button";
    pauseButton.className = "city-pause";
    pauseButton.innerHTML = "<span></span>";

    let hero = null;
    let slot = null; // the part of the hero that the words leave free
    let size = { width: 0, height: 0 };
    let focus = null;
    let trip = null;
    let lang = "en";
    let seconds = 0;
    let lastFrame = null;
    let savings = 0; // 0 = full detail, 1 = less sharp, 2 = also without the grid. Goes up on a computer that cannot keep up.
    let slowFrames = 0;
    let isPaused = false;
    let hasPressedPlay = false; // someone who asked their device for less motion can still choose to watch the map
    let frame = 0;
    let turnTimer = 0;
    let turnIndex = 0;

    function measure() {
        size = { width: el.clientWidth, height: el.clientHeight };
        if (!size.width || !slot.offsetWidth || stops.length === 0) return void (trip = null);
        // Not getBoundingClientRect: the words and the slot shrink while the page slides over the hero
        let left = 0;
        let top = 0;
        for (let part = slot; part && part !== hero; part = part.offsetParent) {
            left += part.offsetLeft;
            top += part.offsetTop;
        }
        focus = { left, top, width: slot.offsetWidth, height: slot.offsetHeight };
        trip = planTrip(stops.map(({ point }) => point), focus);
        // A wide, sharp screen has more dots than a laptop can fill 60 times a second
        const sharpness = Math.min(2, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(MAX_DOTS / (size.width * size.height)))) * (savings ? 0.7 : 1);
        canvas.width = Math.round(size.width * sharpness);
        canvas.height = Math.round(size.height * sharpness);
        g.setTransform(sharpness, 0, 0, sharpness, 0, 0);
        draw();
    }

    const isCalm = () => calm.matches && !hasPressedPlay && !phone.matches;

    function draw() {
        if (!trip) return;
        if (phone.matches) return drawPhone();
        // Without movement: the tilted city with every pin down
        const time = isCalm() ? trip.moves[0].seconds - 0.01 : seconds;
        const camera = cameraAt(trip, time);
        const lens = createLens(camera, focus);
        drawGround(g, createPainter(g, lens, size), camera, size, lens, stops, savings < 2);
        drawSky(g, lens, size);

        let label = null;
        stops
            .map(({ point }, index) => ({ index, seen: lens.see(point) }))
            .filter(({ seen }) => seen[2] > 1.5)
            .sort((a, b) => b.seen[2] - a.seen[2])
            .forEach((pin) => (label = drawPin(g, logo, lens, focus, pin, camera, time) || label));
        if (label) drawName(g, stops[camera.stop].name, label, camera.nameAlpha, size.width);
    }

    function drawPhone() {
        const view = phoneView(stops.map(({ point }) => point), focus);
        const lens = createLens(view.camera, view.focus);
        drawGround(g, createPainter(g, lens, size), view.camera, size, lens, stops);
        // Only the shadows are drawn here. The pins are page elements, so that one can float without drawing the map again.
        g.fillStyle = "rgba(12,42,34,0.22)";
        stops.forEach(({ point }, index) => {
            const [x, y] = lens.toScreen(lens.see(point));
            g.beginPath();
            g.ellipse(x, y, 6, 3, 0, 0, FULL_TURN);
            g.fill();
            pins[index].style.left = `${x}px`;
            pins[index].style.top = `${y}px`;
            pins[index].style.zIndex = Math.round(y); // nearer pins in front
        });
        showTurn();
    }

    // phone-hero.js puts a name tag over the pin
    function showTurn() {
        pins.forEach((pin, index) => pin.classList.toggle("is-up", index === turnIndex));
        hero.dispatchEvent(new CustomEvent("mapplace", { detail: stops[turnIndex].id }));
    }

    function nextTurn() {
        if (!isSeen()) return;
        turnIndex = (turnIndex + 1) % stops.length;
        showTurn();
    }

    // The page slides over the map, so being on the screen is not enough: look at what is on top
    function isSeen() {
        if (!trip || document.hidden) return false;
        const box = hero.getBoundingClientRect();
        return hero.contains(document.elementFromPoint(box.left + focus.left + focus.width / 2, box.top + focus.top + focus.height / 3));
    }

    // One slow moment is normal, for example while the page loads, so it takes several in a row
    function saveWork(frameSeconds) {
        slowFrames = frameSeconds > SLOW_FRAME ? slowFrames + 1 : Math.max(0, slowFrames - 1);
        if (slowFrames < SLOW_COUNT || savings === 2) return;
        savings++;
        slowFrames = 0;
        measure();
    }

    function tick(now) {
        // Nobody is looking, so wait and save the battery
        if (isSeen()) {
            if (lastFrame !== null) {
                const passed = (now - lastFrame) / 1000;
                seconds += Math.min(MAX_STEP, passed);
                saveWork(passed);
            }
            lastFrame = now;
            draw();
        } else lastFrame = null;
        frame = requestAnimationFrame(tick);
    }

    function updateMotion() {
        cancelAnimationFrame(frame);
        clearInterval(turnTimer);
        lastFrame = null;
        if (phone.matches) {
            el.classList.toggle("is-paused", isPaused);
            if (!isPaused) turnTimer = setInterval(nextTurn, TURN_MS);
            return draw();
        }
        if (isPaused || isCalm()) draw();
        else frame = requestAnimationFrame(tick);
    }

    function updateLabels() {
        const x = finderText(lang);
        const isStill = isPaused || isCalm();
        el.setAttribute("aria-label", x.mapLabel(places.length));
        pauseButton.setAttribute("aria-label", isStill ? x.mapPlay : x.mapPause);
        pauseButton.firstElementChild.innerHTML = isStill ? PLAY_ICON : PAUSE_ICON;
    }

    function refresh() {
        updateLabels();
        updateMotion();
    }

    pauseButton.addEventListener("click", () => {
        if (isCalm()) {
            hasPressedPlay = true;
            isPaused = false;
        } else isPaused = !isPaused;
        refresh();
    });
    calm.addEventListener("change", refresh);
    phone.addEventListener("change", refresh);
    logoSource.addEventListener("load", () => {
        logo.width = logoSource.width;
        logo.height = logoSource.height;
        logo.getContext("2d").drawImage(logoSource, 0, 0);
        draw();
    });
    // Also runs when the map is first put on the page
    const sizes = new ResizeObserver(measure);

    return {
        count: places.length,
        attach(newHero, newLang) {
            hero = newHero;
            slot = hero.querySelector("#hero-map");
            lang = newLang;
            hero.prepend(el);
            slot.append(pauseButton);
            sizes.disconnect();
            sizes.observe(el);
            sizes.observe(slot);
            refresh();
        },
    };
}
