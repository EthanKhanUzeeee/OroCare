// The places a trip can start from, for the lists inside the panels and the planner. The finder uses the map in place-picker.js.
import { BARANGAYS, GROUPS } from "../data/barangays.js";
import { escapeHtml } from "./escape-html.js";
import { placeText } from "./place-text.js";

// The options of a select, grouped like the map. picked is a place name or "".
export function placeOptions(picked, lang) {
    const titles = placeText(lang).groups;
    const option = ({ name }) => `<option value="${escapeHtml(name)}" ${name === picked ? "selected" : ""}>${escapeHtml(name)}</option>`;
    return GROUPS.map((group) =>
        `<optgroup label="${escapeHtml(titles[group])}">${BARANGAYS.filter((place) => place.group === group).map(option).join("")}</optgroup>`).join("");
}

// What state.origin holds for a place, or null when there is none
export const originOf = (place) => (place ? { lat: place.lat, lng: place.lng, label: place.name, kind: "barangay" } : null);

export const originNamed = (name) => originOf(BARANGAYS.find((place) => place.name === name));
