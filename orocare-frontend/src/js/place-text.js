// Words for the "Where are you?" screen (place-picker.js).
// Bisaya and Filipino are drafts for a native speaker to check (see TRANSLATIONS-TO-CHECK.md).
import { finderText } from "./finder-text.js";

// ["Libona", "Baungon", "Talakag"] -> "Libona, Baungon and Talakag"
const joinNames = (names, and) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${and} ${names.at(-1)}`);

const TEXT = {
    en: {
        groups: {
            near: "Around the centre", up: "Uptown", east: "East side", west: "West side", south: "South and uplands",
            pob: "City centre, Barangay 1 to 40", town: "Towns beside CDO",
        },
        search: "Search barangay, village or town", close: "Close",
        zoomIn: "Zoom in", zoomOut: "Zoom out", wholeCity: "Whole city", healthFacility: "Health facility",
        prompt: "Tap the map or pick a name from the list.",
        noResult: "No place with that name. Try a nearby barangay, or find yours on the map.",
        beside: (names) => `Beside ${joinNames(names, "and")}`, inside: (name) => `In Barangay ${name}`, road: "Main road through Uptown",
        isHere: (name) => `${name} is here`,
        nearest: (name, km) => `Nearest: ${name}, about ${km} km`, use: (name) => `Use ${name}`,
        uptown: "Uptown", numbered: "Barangay 1 to 40",
    },
    bis: {
        groups: {
            near: "Duol sa sentro", up: "Uptown", east: "Sidlakan nga bahin", west: "Kasadpan nga bahin", south: "Habagatan ug kabukiran",
            pob: "Sentro sa siyudad, Barangay 1 hangtod 40", town: "Mga lungsod tupad sa CDO",
        },
        search: "Pangitaa ang barangay, village o lungsod", close: "Isira",
        zoomIn: "Padak-a ang mapa", zoomOut: "Pagamya ang mapa", wholeCity: "Tibuok siyudad", healthFacility: "Pasilidad sa panglawas",
        prompt: "Pinduta ang mapa o pagpili og ngalan sa lista.",
        noResult: "Walay lugar nga ingon ana ang ngalan. Sulayi ang duol nga barangay, o pangitaa ang imoha sa mapa.",
        beside: (names) => `Tupad sa ${joinNames(names, "ug")}`, inside: (name) => `Sa Barangay ${name}`, road: "Dakong dalan nga moagi sa Uptown",
        isHere: (name) => `Naa dinhi ang ${name}`,
        nearest: (name, km) => `Pinakaduol: ${name}, mga ${km} km`, use: (name) => `Gamita ang ${name}`,
        uptown: "Uptown", numbered: "Barangay 1 hangtod 40",
    },
    fil: {
        groups: {
            near: "Malapit sa sentro", up: "Uptown", east: "Silangang bahagi", west: "Kanlurang bahagi", south: "Timog at kabundukan",
            pob: "Sentro ng lungsod, Barangay 1 hanggang 40", town: "Mga bayan sa tabi ng CDO",
        },
        search: "Maghanap ng barangay, village o bayan", close: "Isara",
        zoomIn: "Palakihin ang mapa", zoomOut: "Paliitin ang mapa", wholeCity: "Buong lungsod", healthFacility: "Pasilidad pangkalusugan",
        prompt: "Pindutin ang mapa o pumili ng pangalan sa listahan.",
        noResult: "Walang lugar na may ganyang pangalan. Subukan ang kalapit na barangay, o hanapin ang sa iyo sa mapa.",
        beside: (names) => `Katabi ng ${joinNames(names, "at")}`, inside: (name) => `Nasa Barangay ${name}`, road: "Pangunahing daan sa Uptown",
        isHere: (name) => `Nandito ang ${name}`,
        nearest: (name, km) => `Pinakamalapit: ${name}, mga ${km} km`, use: (name) => `Gamitin ang ${name}`,
        uptown: "Uptown", numbered: "Barangay 1 hanggang 40",
    },
};

// The title is the same question as on the finder card
export const placeText = (lang) => ({ ...(TEXT[lang] || TEXT.en), title: finderText(lang).where });
