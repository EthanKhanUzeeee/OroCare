import "../css/styles.css";
import "../css/place-picker.css";
import { initialFacilities } from "../data/facilities.js";
import { createCityMap } from "./city-map.js";
import { onEachMinute } from "./clock.js";
import { createComparison, renderCompareView } from "./compare-view.js";
import { escapeHtml } from "./escape-html.js";
import { distanceKm, hasPoint } from "./geo.js";
import { createFacilityDetails } from "./facility-details.js";
import { cancelLocate } from "./nearby-section.js";
import { downloadSummary, renderPatientView } from "./patientView.js";
import { createPlacePicker } from "./place-picker.js";
import { renderPlanView } from "./plan-view.js";
import { setupPrivacyNotice } from "./privacy-notice.js";
import { createRouteMap } from "./route-map.js";
import { createServicePanel } from "./service-panel.js";
import { syncClock, withStatus } from "./service-status.js";
import { createStaffDesk } from "./staff-desk.js";
import { createStatusLoader, keepLoading } from "./status-api.js";
import { createPlan, STOPS } from "./trip-plan.js";

// Before the backend, statuses were saved in this browser. Remove them, so nobody reads them by mistake.
try {
    localStorage.removeItem("orocare_facilities_v3");
} catch {
    // Storage is blocked, so there is nothing to remove
}

// Phone numbers and booking details come from facilities.js, the status from the backend
let facilities = withStatus(initialFacilities, null);

const state = {
    view: "patient",
    lang: "en",
    searchQuery: "",
    service: "all",
    servicesExpanded: false, // true after "View all services"
    calmOnly: false,
    type: "all", // or "Public" or "Private"
    showAll: false, // true after "Show all places"
    comparing: false, // true while choosing places to compare
    picks: [], // up to 2 facilities to compare
    travelMins: null, // null = the person has not said how long their trip is
    travelOther: false, // true when they chose to type the minutes
    travelCustom: "", // what is typed in the custom minutes box
    origin: null, // where the trip starts: the phone's location or a barangay. Never saved.
    comparison: null, // set while the compare screen is open
    planning: false, // true while "Plan my visit" is open
    plan: null, // the answers and the plan. Kept until the page is closed, never saved.
    live: "loading", // see liveNotice in patientView.js
};

// Updates the status and times on the patient or compare screen without redrawing it
let refreshScreen = () => {};
const refreshTimes = () => {
    refreshScreen(facilities);
    servicePanel.refresh();
    details.refresh();
};
let resultsScrollY = 0;

const patientSection = document.getElementById("view-patient");
const staffSection = document.getElementById("view-staff");
const tabPatient = document.getElementById("tab-patient");
const tabStaff = document.getElementById("tab-staff");
const langSelect = document.getElementById("lang-select");
const erModal = document.getElementById("er-modal");
const btnErModal = document.getElementById("btn-er-modal");
const closeErModal = document.getElementById("close-er-modal");
const footerStaff = document.getElementById("footer-staff");

const details = createFacilityDetails(document.getElementById("facility-details"), {
    getState: () => state,
    getFacilities: () => facilities,
    onDirections: openDirections,
    onShowOther: (id, service) => details.open(id, service),
    onShowPlaces: (service) => servicePanel.open(service),
    onOrigin: changeOrigin,
    onSave: (id, service) => downloadSummary(facilities.find((f) => f.id === id), service ? { ...state, service } : state),
});

const servicePanel = createServicePanel(document.getElementById("service-panel"), {
    getState: () => state,
    getFacilities: () => facilities,
    onDetails: (id, service) => details.open(id, service),
    onOrigin: changeOrigin,
});

// A barangay picked inside a panel
function changeOrigin(origin) {
    cancelLocate();
    state.origin = origin;
    refreshTimes();
}

const loadStatus = createStatusLoader((answer) => {
    if (answer) {
        syncClock(answer.now);
        facilities = withStatus(initialFacilities, answer);
        state.live = "ok";
    } else {
        // Keep the last answer if there is one. Its levels still expire by themselves.
        state.live = ["ok", "stale"].includes(state.live) ? "stale" : "offline";
    }
    refreshTimes();
});

const staffDesk = createStaffDesk(staffSection, { facilities: initialFacilities, onStatusChanged: loadStatus });
const cityMap = createCityMap(initialFacilities);
const privacyNotice = setupPrivacyNotice({ getLang: () => state.lang });

const routeMap = createRouteMap(document.getElementById("route-map"), {
    getLang: () => state.lang,
    getOrigin: () => state.origin,
    onOrigin(origin) {
        state.origin = origin;
        refreshTimes();
    },
});

const placePicker = createPlacePicker(document.getElementById("place-picker"), {
    getLang: () => state.lang,
    getFacilities: () => facilities,
});

function updateTabs() {
    const isPatient = state.view === "patient";
    patientSection.classList.toggle("hidden", !isPatient);
    staffSection.classList.toggle("hidden", isPatient);

    // Only the way to the other page shows. Phones have no room for it in the patient header, so it is in the footer.
    tabPatient.classList.toggle("hidden", isPatient);
    tabStaff.classList.toggle("sm:inline-flex", isPatient);
    footerStaff.classList.toggle("hidden", !isPatient);
    // On the Staff Desk, phones show only the logo mark, to make room for the button back
    document.getElementById("brand-name").classList.toggle("max-sm:sr-only", !isPatient);
}

function render() {
    updateTabs();

    if (state.planning) refreshScreen = renderPlanView(patientSection, facilities, state, closePlan);
    else if (state.comparison) refreshScreen = renderCompareView(patientSection, facilities, state, closeCompare);
    else refreshScreen = renderPatient();
}

function openPlan() {
    // Start with what the person already chose on the page
    if (!state.plan) {
        state.plan = createPlan(STOPS.filter((stop) => stop === state.service));
        if (state.origin?.kind === "barangay") state.plan.barangay = state.origin.label;
    }
    state.planning = true;
    render();
    window.scrollTo(0, 0);
    document.getElementById("plan-title").focus({ preventScroll: true });
}

function closePlan() {
    state.planning = false;
    render();
    document.getElementById("btn-plan").focus();
}

function openDirections(facilityId) {
    routeMap.open(facilities.find((f) => f.id === facilityId));
}

function openCompare() {
    resultsScrollY = window.scrollY;
    state.comparison = createComparison(facilities, state);
    render();
    window.scrollTo(0, 0);
    document.getElementById("compare-title").focus({ preventScroll: true });
}

function closeCompare() {
    state.comparison = null;
    render();
    document.getElementById("btn-compare")?.focus({ preventScroll: true });
    window.scrollTo(0, resultsScrollY);
}

function renderPatient() {
    const refresh = renderPatientView(patientSection, facilities, state, {
        mapCount: cityMap.count,
        onSearch(query) {
        state.searchQuery = query;
        },
        onChangeService(service) {
        state.service = service;
        },
        onOpenService: () => servicePanel.open(),
        onChangeTravel(mins, customText) {
        state.travelMins = mins;
        state.travelCustom = customText;
        },
        onOpenCompare: openCompare,
        onOpenPlan: openPlan,
        // Everything open is refreshed, because a location can arrive while a panel is open
        onOrigin(origin) {
        state.origin = origin;
        refreshTimes();
        },
        onOpenPlaces: (options) => placePicker.open(options),
        onOpenEr: openEr,
        onDetails: (id, service) => details.open(id, service),
        onDirections: openDirections,
        onResetFilters() {
        state.service = "all";
        clearFilters();
        render();
        document.getElementById("results").scrollIntoView();
        },
    });
    cityMap.attach(document.getElementById("hero"), state.lang);
    return refresh;
}

function clearFilters() {
    state.searchQuery = "";
    state.calmOnly = false;
    state.type = "all";
}

// Header controls
tabPatient.addEventListener("click", () => {
    state.view = "patient";
    render();
    // The plan may have changed meanwhile, and the message about it is at the top
    if (state.planning) window.scrollTo(0, 0);
});

function openStaffDesk() {
    // Already here: keep whatever is being typed
    if (state.view === "staff") return;
    state.view = "staff";
    render();
    window.scrollTo(0, 0);
    staffDesk.open();
}
tabStaff.addEventListener("click", openStaffDesk);
footerStaff.addEventListener("click", openStaffDesk);

langSelect.addEventListener("change", (e) => {
    state.lang = e.target.value;
    render();
    privacyNotice.refresh();
});

// Emergency window
const isEr = ({ services }) => services.some((service) => /\bER\b/.test(service));

// Nearest first once the person has said where they are
function erRows() {
    const from = state.origin;
    const km = (facility) => (hasPoint(from) && hasPoint(facility) ? distanceKm(from, facility) : 0);
    return initialFacilities.filter(isEr).sort((a, b) => km(a) - km(b)).map((f) => `
        <li class="flex items-center justify-between gap-3 py-2.5">
            <p class="min-w-0"><span class="font-semibold">${escapeHtml(f.name)}</span><br /><span class="text-sm text-stone-600">${escapeHtml(f.barangay)}</span></p>
            ${f.tel ? `<a href="tel:${escapeHtml(f.tel)}" aria-label="${escapeHtml(`Call ${f.name}, ${f.phone}`)}" class="btn shrink-0">Call</a>` : ""}
        </li>`).join("");
}

// A dialog gives the focus back by itself, and closes with Esc
function openEr() {
    document.getElementById("er-list").innerHTML = erRows();
    erModal.showModal();
    erModal.scrollTop = 0;
    document.getElementById("er-title").focus({ preventScroll: true });
}

btnErModal.addEventListener("click", openEr);
closeErModal.addEventListener("click", () => erModal.close());
erModal.addEventListener("click", (e) => {
    if (e.target === erModal) erModal.close();
});

render();

// Also runs when the person returns to the tab
onEachMinute(() => {
    refreshTimes();
    if (state.view === "staff") staffDesk.refresh();
});
keepLoading(loadStatus);
window.addEventListener("beforeprint", () => refreshTimes());
