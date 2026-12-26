// The full-screen "Where are you?" picker: a map of the city beside a list of places with a search box.
import { BARANGAYS, GROUPS } from "../data/barangays.js";
import { RIVER } from "../data/city-outline.js";
import { escapeHtml } from "./escape-html.js";
import { distanceKm, formatKm, hasPoint } from "./geo.js";
import { findPlaces } from "./place-search.js";
import { placeText } from "./place-text.js";

const NARROW_MAP = 500; // px. Below this the map is on a phone, above the list.
const HIDDEN_MAP = 40; // px. The map has no height while someone types on a phone.
const DOT_ZOOM = 7; // from this zoom on, the Uptown places show as dots
const CLOSEST_FIT = 30;
const CLOSEST_ZOOM = 40;
const TAP_SLIP = 8; // px a finger may move and still count as a tap
const MOVE_MS = 550;
const CROWDED_WIDTH = 150; // px. When the numbered barangays are narrower than this, they are too small to tap.

const placeAt = (target) => {
    const element = target.closest?.("[data-place]");
    return element ? BARANGAYS[element.dataset.place] : null;
};
const barangayNumber = (place) => place.name.replace("Barangay ", "");

// ---- Places on a flat map. Boxes are [left, top, right, bottom]. ----

const LNG_SCALE = Math.cos((8.4 * Math.PI) / 180); // a degree of longitude is a bit shorter than one of latitude
const mapX = (lng) => (lng - 124.4) * 1000 * LNG_SCALE;
const mapY = (lat) => (8.6 - lat) * 1000;

const linePath = (points) => `M${points.map(([lng, lat]) => `${mapX(lng).toFixed(2)} ${mapY(lat).toFixed(2)}`).join("L")}`;
const areaPath = (rings) => rings.map((ring) => `${linePath(ring)}Z`).join("");

const boxAround = ([x, y], size) => [x - size, y - size, x + size, y + size];
const boxWidth = (box) => box[2] - box[0];
const boxHeight = (box) => box[3] - box[1];
const boxMiddle = (box) => [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
const joinBoxes = (boxes) => [0, 1, 2, 3].map((side) => Math[side < 2 ? "min" : "max"](...boxes.map((box) => box[side])));
const boxOfRings = (rings) => {
    const xs = rings.flat().map(([lng]) => mapX(lng));
    const ys = rings.flat().map(([, lat]) => mapY(lat));
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

// Turns the outlines into drawing data. Done once, because it is the same every time the map opens.
function prepareMap({ AREAS, UPTOWN, LAND }) {
    const items = BARANGAYS.map((place, index) => {
        const area = AREAS[place.name];
        const point = [mapX(place.lng), mapY(place.lat)];
        return {
            place,
            index,
            point,
            path: area ? areaPath(area.shape) : "",
            labelPoint: area ? [mapX(area.at[0]), mapY(area.at[1])] : point,
            box: area ? boxOfRings(area.shape) : boxAround(point, 1.1),
        };
    });
    const inGroup = (group) => items.filter(({ place }) => place.group === group);
    const cityItems = items.filter(({ place }) => !["town", "up"].includes(place.group));
    const isTown = (item) => Number(item.place.group === "town");
    const size = ({ box }) => boxWidth(box) * boxHeight(box);
    const uptownBox = boxOfRings([UPTOWN]);

    return {
        items,
        cityBox: joinBoxes(cityItems.map(({ box }) => box)),
        groupBoxes: Object.fromEntries(GROUPS.map((group) => [group, group === "up" ? uptownBox : joinBoxes(inGroup(group).map(({ box }) => box))])),
        // Big places get their label first, towns last
        labelOrder: items.slice().sort((a, b) => isTown(a) - isTown(b) || size(b) - size(a)),
        layers: drawLayers({ cityItems, inGroup, UPTOWN, LAND }),
    };
}

// The wide city edge hides hairline gaps between the two map sources and draws the city border
function drawLayers({ cityItems, inGroup, UPTOWN, LAND }) {
    const shape = ({ path, index, place }, classes) => `<path data-place="${index}" class="${classes} pp-group-${place.group}" d="${path}"/>`;
    const dot = ({ point, index }) => ["pp-spot pp-spot-touch", "pp-spot"].map((classes) => `<path data-place="${index}" class="${classes}" d="M${point.join(" ")}h0"/>`).join("");
    return `
        <path class="pp-land" d="${areaPath(LAND)}"/>
        ${inGroup("town").map((item) => shape(item, "pp-town")).join("")}
        <path class="pp-edge" d="${cityItems.map(({ path }) => path).join("")}"/>
        ${cityItems.map((item) => shape(item, "pp-area")).join("")}
        ${RIVER.map((line) => `<path class="pp-river" d="${linePath(line)}"/>`).join("")}
        <path class="pp-uptown" d="${areaPath([UPTOWN])}"/>
        ${inGroup("up").map(dot).join("")}`;
}

// ---- The map ----

// frame is the box the map lives in, surface is the empty part of it that gets the drawing.
// onChoose(place) runs when someone taps a place. Call destroy() when the picker closes.
function createPlaceMap(frame, surface, { data, facilities, x, onChoose }) {
    const { items, cityBox, groupBoxes, labelOrder } = data;
    const crowdedBox = groupBoxes.pob;
    let camera = null; // { x, y, scale }, or null until the map has a size
    let selected = null;
    let animation = 0;
    let labelWidths = null;

    const labelClass = (group) => ({ town: "pp-label-town", up: "pp-label-box" })[group] || "";
    surface.innerHTML = `
        <svg aria-hidden="true"><g>${data.layers}</g></svg>
        <div aria-hidden="true">
            ${facilities.map(() => `<div class="pp-pin"></div>`).join("")}
            ${items.map(({ place }) => `<div class="pp-label ${labelClass(place.group)}">${escapeHtml(place.group === "pob" ? barangayNumber(place) : place.name)}</div>`).join("")}
            <div class="pp-label pp-label-box">${x.uptown}</div>
            <div class="pp-label pp-label-box">${x.numbered}</div>
        </div>`;
    const layers = surface.querySelector("g");
    const pins = [...surface.querySelectorAll(".pp-pin")];
    const labels = [...surface.querySelectorAll(".pp-label")];
    const [uptownLabel, numberedLabel] = labels.slice(items.length);
    // The last path of a place is the one people see. The first one of a dot is only its touch area.
    const paths = [];
    layers.querySelectorAll("[data-place]").forEach((path) => { paths[path.dataset.place] = path; });

    const itemOf = (place) => items[BARANGAYS.indexOf(place)];
    const isVisible = () => frame.clientWidth > 0 && frame.clientHeight > HIDDEN_MAP;
    const isNarrow = () => frame.clientWidth < NARROW_MAP;
    const toScreen = ([px, py]) => [px * camera.scale + camera.x, py * camera.scale + camera.y];
    const isCrowded = () => boxWidth(crowdedBox) * camera.scale < CROWDED_WIDTH;

    // ---- Drawing ----

    function draw() {
        if (!camera || !isVisible()) return;
        layers.setAttribute("transform", `translate(${camera.x} ${camera.y}) scale(${camera.scale})`);
        layers.classList.toggle("pp-far", camera.scale <= DOT_ZOOM);
        facilities.forEach((facility, i) => {
            const [left, top] = toScreen([mapX(facility.lng), mapY(facility.lat)]);
            pins[i].style.transform = `translate(${left}px, ${top}px)`;
        });
        drawLabels();
    }

    // Shows a label only where it does not cover one that is already there
    function drawLabels() {
        labelWidths ||= labels.map((label) => label.offsetWidth);
        const width = frame.clientWidth;
        const height = frame.clientHeight;
        const taken = [];
        const isFree = ([left, top, right, bottom]) => !taken.some((box) => left < box[2] && right > box[0] && top < box[3] && bottom > box[1]);

        const hide = (index) => { labels[index].style.visibility = "hidden"; };
        const show = (index, [middleX, middleY], always = false) => {
            const half = labelWidths[index] / 2;
            const box = [middleX - half - 2, middleY - 9, middleX + half + 2, middleY + 9];
            const isInside = box[2] > 0 && box[0] < width && box[3] > 0 && box[1] < height;
            if (!isInside || !(always || isFree(box))) return hide(index);
            taken.push(box);
            labels[index].style.visibility = "visible";
            labels[index].style.transform = `translate(${middleX - half}px, ${middleY - 8}px)`;
        };

        const showsDots = camera.scale > DOT_ZOOM;
        const group = selected?.place.group;
        const uptownIndex = labels.indexOf(uptownLabel);
        const numberedIndex = labels.indexOf(numberedLabel);

        if (!showsDots && (!selected || group === "town")) show(uptownIndex, toScreen(boxMiddle(groupBoxes.up)));
        else hide(uptownIndex);

        const ordered = selected ? [selected, ...labelOrder.filter((item) => item !== selected)] : labelOrder;
        for (const item of ordered) {
            const isSelected = item === selected;
            const [left, top] = toScreen(item.labelPoint);
            labels[item.index].classList.toggle("pp-label-on", isSelected);
            if (item.place.group === "up") {
                // Under the dot, not on it
                if (showsDots || isSelected) show(item.index, [left, top + (isSelected ? 22 : 18)], isSelected);
                else hide(item.index);
            } else if (isSelected || fitsInside(item)) show(item.index, [left, top], isSelected);
            else hide(item.index);
        }

        if (isCrowded() && group !== "pob") show(numberedIndex, toScreen(boxMiddle(crowdedBox)));
        else hide(numberedIndex);
    }

    function fitsInside({ place, box, index }) {
        const width = boxWidth(box) * camera.scale;
        if (place.group === "town") return true;
        if (place.group === "pob") return !isCrowded() && width >= labelWidths[index] + 4;
        return width >= labelWidths[index] * 0.8;
    }

    // ---- Moving ----

    // The camera that shows the whole box, with room around it
    function fit(box, padding) {
        const width = frame.clientWidth;
        const height = frame.clientHeight - (isNarrow() ? 26 : 0); // the map credit covers the bottom on phones
        const scale = Math.min((width - padding * 2) / boxWidth(box), (height - padding * 2) / boxHeight(box), CLOSEST_FIT);
        const [middleX, middleY] = boxMiddle(box);
        return { scale, x: width / 2 - middleX * scale, y: height / 2 - middleY * scale };
    }
    const wholeCity = () => fit(cityBox, isNarrow() ? 14 : 44);

    const stopMoving = () => cancelAnimationFrame(animation);

    function moveTo(target) {
        stopMoving();
        if (!isVisible()) return; // resize() puts the camera right when the map comes back
        if (!camera || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) {
            camera = target;
            return draw();
        }
        const halfWidth = frame.clientWidth / 2;
        const halfHeight = frame.clientHeight / 2;
        const middleOf = ({ x: left, y: top, scale }) => ({ scale, x: (halfWidth - left) / scale, y: (halfHeight - top) / scale });
        const from = middleOf(camera);
        const to = middleOf(target);
        const startedAt = performance.now();

        const step = (now) => {
            const time = Math.max(0, Math.min(1, (now - startedAt) / MOVE_MS));
            const eased = 1 - (1 - time) ** 3;
            const scale = from.scale * (to.scale / from.scale) ** eased;
            // Slides in step with the zoom, so the place does not swing out of view on the way
            const slide = Math.abs(to.scale - from.scale) < 1e-6 ? eased : (1 / from.scale - 1 / scale) / (1 / from.scale - 1 / to.scale);
            const middleX = from.x + (to.x - from.x) * slide;
            const middleY = from.y + (to.y - from.y) * slide;
            camera = { scale, x: halfWidth - middleX * scale, y: halfHeight - middleY * scale };
            draw();
            if (time < 1) animation = requestAnimationFrame(step);
        };
        step(startedAt);
    }

    // The camera after zooming by "times" while the point under (left, top) stays where it is
    function zoomed(left, top, times) {
        const scale = Math.max(wholeCity().scale * 0.6, Math.min(CLOSEST_ZOOM, camera.scale * times));
        const ratio = scale / camera.scale;
        return { scale, x: left - (left - camera.x) * ratio, y: top - (top - camera.y) * ratio };
    }

    function zoomAt(clientX, clientY, times) {
        if (!camera) return;
        stopMoving();
        const { left, top } = frame.getBoundingClientRect();
        camera = zoomed(clientX - left, clientY - top, times);
        draw();
    }

    function cameraFor({ place, point, box }) {
        // A town is shown together with the whole city, so people see how far out it is
        if (place.group === "town") return fit(joinBoxes([cityBox, boxAround(point, 0)]), 44);
        if (place.group === "up") return fit(boxAround(point, 13), 0);
        const size = Math.max(boxWidth(box), boxHeight(box)) * (place.group === "pob" ? 2 : 1.1);
        return fit(boxAround(boxMiddle(box), size), 0);
    }

    function select(place) {
        paths[selected?.index]?.classList.remove("pp-on");
        selected = itemOf(place);
        paths[selected.index].classList.add("pp-on");
        highlight(null);
        moveTo(cameraFor(selected));
    }

    function highlight(place) {
        const index = place && place !== selected?.place ? BARANGAYS.indexOf(place) : -1;
        paths.forEach((path, i) => path.classList.toggle("pp-hot", i === index));
    }

    function showGroup(group) {
        if (group === "town") moveTo(fit(cityBox, isNarrow() ? 40 : 100));
        else moveTo(fit(groupBoxes[group], 24));
    }

    function resize() {
        if (!isVisible()) return;
        camera ||= wholeCity();
        if (selected) return moveTo(cameraFor(selected));
        stopMoving();
        camera = wholeCity();
        draw();
    }

    // ---- Fingers and mouse ----

    const fingers = new Map(); // pointerId -> [x, y]
    let movedBy = 0;
    let pressed = null;

    frame.addEventListener("pointerdown", (e) => {
        if (e.button || !camera || e.target.closest("[data-pp-over]")) return;
        if (!fingers.size) {
            movedBy = 0;
            pressed = placeAt(e.target);
        }
        stopMoving();
        fingers.set(e.pointerId, [e.clientX, e.clientY]);
        frame.setPointerCapture(e.pointerId);
    });

    frame.addEventListener("pointermove", (e) => {
        const before = fingers.get(e.pointerId);
        if (!before) return highlight(e.pointerType === "mouse" ? placeAt(e.target) : null);
        const now = [e.clientX, e.clientY];
        movedBy += Math.hypot(now[0] - before[0], now[1] - before[1]);
        if (fingers.size === 1) {
            camera = { ...camera, x: camera.x + now[0] - before[0], y: camera.y + now[1] - before[1] };
            draw();
        } else {
            const [, still] = [...fingers].find(([id]) => id !== e.pointerId);
            const distance = (point) => Math.hypot(point[0] - still[0], point[1] - still[1]);
            movedBy = Infinity; // a pinch is never a tap
            zoomAt(still[0], still[1], distance(now) / (distance(before) || 1));
        }
        fingers.set(e.pointerId, now);
    });

    frame.addEventListener("pointerup", (e) => {
        if (!fingers.delete(e.pointerId) || fingers.size || movedBy > TAP_SLIP || !pressed) return;
        // Too small to tap exactly: go closer first
        if (pressed.group === "pob" && isCrowded()) moveTo(fit(crowdedBox, 16));
        else onChoose(pressed);
    });
    frame.addEventListener("pointercancel", (e) => fingers.delete(e.pointerId));
    frame.addEventListener("pointerleave", () => highlight(null));
    frame.addEventListener("wheel", (e) => {
        e.preventDefault();
        zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
    }, { passive: false });

    resize();
    const sizeWatcher = new ResizeObserver(resize);
    sizeWatcher.observe(frame);
    // Labels change width when the web font arrives
    document.fonts?.ready.then(() => {
        labelWidths = null;
        draw();
    });

    return {
        select,
        highlight,
        showGroup,
        showWholeCity: () => moveTo(wholeCity()),
        zoomBy: (times) => camera && moveTo(zoomed(frame.clientWidth / 2, frame.clientHeight / 2, times)),
        destroy() {
            stopMoving();
            sizeWatcher.disconnect();
        },
    };
}

// ---- The list ----

const choiceAttributes = (place, selected) => `data-place="${BARANGAYS.indexOf(place)}" aria-pressed="${place === selected}"`;

function placeNote(place, hit, x) {
    if (hit) return x.isHere(hit);
    if (place.road) return x.road;
    if (place.inside) return x.inside(place.inside);
    if (place.beside?.length) return x.beside(place.beside);
    return place.province || "";
}

function drawRow({ place, hit }, selected, x) {
    const note = placeNote(place, hit, x);
    return `<button type="button" class="pp-row" ${choiceAttributes(place, selected)}>${escapeHtml(place.name)}${note ? `<small>${escapeHtml(note)}</small>` : ""}</button>`;
}

function drawNumbers(results, selected) {
    const buttons = results.map(({ place }) => `<button type="button" class="pp-number" ${choiceAttributes(place, selected)} aria-label="${escapeHtml(place.name)}">${escapeHtml(barangayNumber(place))}</button>`);
    return `<div class="pp-numbers">${buttons.join("")}</div>`;
}

function drawList(query, selected, x) {
    const results = findPlaces(query, BARANGAYS);
    if (!results.length) return `<p class="pp-none">${x.noResult}</p>`;
    const isSearching = results.length < BARANGAYS.length;

    return GROUPS.map((group) => {
        const found = results.filter(({ place }) => place.group === group);
        if (!found.length) return "";
        return `
            <button type="button" class="pp-group" data-group="${group}"><span class="pp-swatch pp-group-${group}"></span>${x.groups[group]}<span class="pp-count">${found.length}</span></button>
            ${group === "pob" && !isSearching ? drawNumbers(found, selected) : found.map((result) => drawRow(result, selected, x)).join("")}`;
    }).join("");
}

const nearestFacility = (place, facilities) =>
    facilities.map((facility) => ({ name: facility.name, km: distanceKm(place, facility) })).sort((a, b) => a.km - b.km)[0];

// ---- The whole screen ----

const drawShell = (x) => `
    <div class="pp-head">
        <div class="pp-top">
            <h2 id="place-picker-title" tabindex="-1">${x.title}</h2>
            <button type="button" class="pp-close" data-pp-close aria-label="${x.close}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
        </div>
        <input type="search" class="pp-search" autocomplete="off" placeholder="${x.search}" aria-label="${x.search}" />
    </div>
    <div class="pp-map">
        <div class="pp-surface"></div>
        <div class="pp-zoom" data-pp-over>
            <button type="button" data-pp-zoom="1.8" aria-label="${x.zoomIn}">+</button>
            <button type="button" data-pp-zoom="${1 / 1.8}" aria-label="${x.zoomOut}">&minus;</button>
            <button type="button" class="pp-whole" data-pp-whole>${x.wholeCity}</button>
        </div>
        <div class="pp-key" data-pp-over><span class="pp-key-dot"></span>${x.healthFacility} &nbsp; &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>, PSA</div>
    </div>
    <div class="pp-list"></div>
    <div class="pp-foot">
        <p class="pp-info" role="status"></p>
        <button type="button" class="pp-use" data-pp-use hidden></button>
    </div>`;

// dialog is an empty <dialog id="place-picker">. getFacilities() gives the places for the red dots and "Nearest".
export function createPlacePicker(dialog, { getLang, getFacilities }) {
    // The picker that is open now, or null. A late map checks that its view is still the open one.
    let view = null;
    let mapData = null; // kept after the first load
    let oldOverflow = "";

    const part = (name) => dialog.querySelector(`.pp-${name}`);

    function showList() {
        part("list").innerHTML = drawList(part("search").value, view.selected, view.x);
    }

    function showChoice() {
        const { selected, facilities, x } = view;
        part("use").hidden = !selected;
        if (!selected) {
            part("info").textContent = x.prompt;
            return;
        }
        const nearest = nearestFacility(selected, facilities);
        part("info").innerHTML = `<b>${escapeHtml(selected.name)}</b>${nearest ? escapeHtml(x.nearest(nearest.name, formatKm(nearest.km))) : ""}`;
        part("use").textContent = x.use(selected.name);
    }

    function choose(place, { fromMap = false } = {}) {
        view.selected = place;
        dialog.classList.remove("pp-typing");
        if (fromMap && part("search").value) {
            part("search").value = ""; // so the place is in the list
            showList();
        }
        dialog.querySelectorAll(".pp-list [data-place]").forEach((button) => button.setAttribute("aria-pressed", String(placeAt(button) === place)));
        showChoice();
        if (fromMap) scrollToChoice();
        view.map?.select(place);
    }

    const scrollToChoice = () => dialog.querySelector('.pp-list [aria-pressed="true"]')?.scrollIntoView({ block: "center" });

    // The outlines are a big file, so they come only when the picker opens. The list works without them.
    async function addMap(mine) {
        if (!mapData) {
            let shapes;
            try {
                shapes = await import("../data/barangay-shapes.js");
            } catch {
                return; // The next open tries again
            }
            mapData ||= prepareMap(shapes);
        }
        if (view !== mine) return; // The picker was closed while waiting
        mine.map = createPlaceMap(part("map"), part("surface"), {
            data: mapData, facilities: mine.facilities, x: mine.x, onChoose: (place) => choose(place, { fromMap: true }),
        });
        if (mine.selected) mine.map.select(mine.selected);
    }

    function cleanUp() {
        if (!view) return;
        view.map?.destroy();
        view = null;
        dialog.innerHTML = "";
        dialog.classList.remove("pp-typing");
        document.documentElement.style.overflow = oldOverflow;
    }

    function close() {
        if (dialog.open) dialog.close();
        cleanUp();
    }

    function open({ picked = "", onPick }) {
        close();
        view = {
            x: placeText(getLang()), onPick, map: null,
            facilities: getFacilities().filter(hasPoint),
            selected: BARANGAYS.find(({ name }) => name === picked) || null,
        };
        dialog.innerHTML = drawShell(view.x);
        showList();
        showChoice();
        oldOverflow = document.documentElement.style.overflow;
        document.documentElement.style.overflow = "hidden";
        dialog.showModal();
        // Not the search box: on a phone that would open the keyboard over the list
        dialog.querySelector("#place-picker-title").focus();
        scrollToChoice();
        addMap(view);
    }

    function confirm() {
        const { selected, onPick } = view;
        if (!selected) return;
        onPick(selected);
        close();
    }

    dialog.addEventListener("click", (e) => {
        const button = e.target.closest("button");
        if (!view || !button) return;
        const { group, ppZoom } = button.dataset;
        if (button.matches("[data-pp-close]")) close();
        else if (button.matches("[data-pp-use]")) confirm();
        else if (button.matches("[data-pp-whole]")) view.map?.showWholeCity();
        else if (ppZoom) view.map?.zoomBy(Number(ppZoom));
        else if (group) view.map?.showGroup(group);
        else if (placeAt(button)) choose(placeAt(button));
    });
    dialog.addEventListener("input", (e) => {
        if (!view || !e.target.matches(".pp-search")) return;
        dialog.classList.toggle("pp-typing", Boolean(e.target.value));
        showList();
        part("list").scrollTop = 0;
    });
    // Pointing at a name in the list shows where it is. The map does this for its own places.
    dialog.addEventListener("pointerover", (e) => {
        if (!view || e.target.closest(".pp-map")) return;
        view.map?.highlight(e.pointerType === "mouse" ? placeAt(e.target) : null);
    });
    // Esc closes the dialog without close(). The event comes late, so skip it if the picker is already open again.
    dialog.addEventListener("close", () => {
        if (!dialog.open) cleanUp();
    });

    return { open, close };
}
