import "../css/styles.css";
import { initialFacilities } from "../data/facilities.js";
import { createCityMap } from "./city-map.js";
import { onEachMinute } from "./clock.js";
import { escapeHtml } from "./escape-html.js";
import { distanceKm, hasPoint } from "./geo.js";
import { createFacilityDetails } from "./facility-details.js";
import { createServiceDetails } from "./service-details.js";
import { renderPatientView } from "./patientView.js";
import { createPlan, renderPlanView } from "./plan-view.js";
import { setupPrivacyNotice } from "./privacy-notice.js";
import { createRouteMap } from "./route-map.js";
import { createRushPanel, rushLabel } from "./rush-panel.js";
import { syncClock, withStatus } from "./service-status.js";
import { createStaffDesk } from "./staff-desk.js";
import { createStatusLoader, keepLoading } from "./status-api.js";
import { renderTrustedBar, renderTrustedPicker } from "./trusted-bar.js";
import { loadTrusted, planPlaceAfterChange, saveTrusted } from "./trusted-place.js";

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
    services: [], // the services chosen on the main page, in the order they were tapped
    // For screens that are about one service
    get service() {
        return this.services.length === 1 ? this.services[0] : "all";
    },
    type: "all", // or "Public" or "Private"
    origin: null, // where the trip starts: the phone's location, once shared. Never saved.
    planning: false, // true while "Plan my visit" is open
    plan: null, // the chosen facility and services. Kept until the page is closed, never saved.
    trustedId: loadTrusted(initialFacilities), // the place shown at the top, or null. Saved in this browser only.
    choosingTrusted: false, // true while that place is being chosen
    live: "loading", // see liveNotice in patientView.js
};

// Updates the status and times on the patient page without redrawing it
let refreshScreen = () => {};
const refreshTimes = () => {
    refreshScreen(facilities);
    details.refresh();
    serviceDetails.refresh();
    rush.refresh();
};

const patientSection = document.getElementById("view-patient");
const staffSection = document.getElementById("view-staff");
const topbar = document.getElementById("topbar");
const btnRush = document.getElementById("btn-rush");
const langSelect = document.getElementById("lang-select");
const langName = document.getElementById("lang-name");
const erModal = document.getElementById("er-modal");
const btnErModal = document.getElementById("btn-er-modal");
const closeErModal = document.getElementById("close-er-modal");

const details = createFacilityDetails(document.getElementById("facility-details"), {
    getState: () => state,
    getFacilities: () => facilities,
    onDirections: openDirections,
    onPlan: planAtTrusted,
    onSaveTrusted(id) {
        const isSaved = setTrusted(id);
        if (state.choosingTrusted) render(); // the screen to choose is behind the details
        else refreshTimes(); // the bar and the star on the card
        return isSaved;
    },
    onChangeTrusted: openTrusted,
});

const serviceDetails = createServiceDetails(document.getElementById("service-details"), {
    getState: () => state,
    getFacilities: () => facilities,
});

const rush = createRushPanel(document.getElementById("rush-panel"), {
    getState: () => state,
    getFacilities: () => facilities,
    onOrigin: changeOrigin,
    onDirections: openDirections,
    onDetails: (id, service) => details.open(id, service),
    // Several services: the chosen place and services are filled in already
    onPlan(facilityId, needs) {
        state.plan = { facilityId, needs, fromRush: true };
        planButton = "btn-plan";
        showPlan();
    },
    onEmergency: openEr,
    // Nothing is Not Busy, so show every place with that service on the main page
    onAll(service) {
        state.choosingTrusted = false;
        state.planning = false;
        clearFilters();
        state.services = [service];
        render();
        document.getElementById("results").scrollIntoView();
    },
});

// A location is only asked for on the directions map and in "In a rush"
function changeOrigin(origin) {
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

const staffDesk = createStaffDesk(staffSection, {
    facilities: initialFacilities, onStatusChanged: loadStatus, onLeave: openPatientPage,
});
const cityMap = createCityMap(initialFacilities);
const privacyNotice = setupPrivacyNotice({ getLang: () => state.lang });

const routeMap = createRouteMap(document.getElementById("route-map"), {
    getLang: () => state.lang,
    getOrigin: () => state.origin,
    onOrigin: changeOrigin,
});

function updateTabs() {
    const isPatient = state.view === "patient";
    patientSection.classList.toggle("hidden", !isPatient);
    staffSection.classList.toggle("hidden", isPatient);

    // Everything in the bar is for patients
    topbar.classList.toggle("hidden", !isPatient);
    document.getElementById("rush-label").textContent = rushLabel(state.lang);
    langName.textContent = langSelect.selectedOptions[0].textContent;
}

function render() {
    updateTabs();
    patientSection.onclick = null; // the planner sets its own

    if (state.choosingTrusted) refreshScreen = renderTrustedPicker(patientSection, facilities, state, { onPick: setTrusted, onClose: closeTrusted });
    else if (state.planning) refreshScreen = renderPlanView(patientSection, facilities, state, { onBack: closePlan, onDirections: openDirections });
    else refreshScreen = renderPatient();
}

let planButton = "btn-plan"; // gets the focus back when the plan closes

function openPlan() {
    // Start with what the person already chose on the page, at the place they trust
    if (!state.plan) state.plan = createPlan(state.services, state.trustedId);
    state.plan.fromRush = false;
    planButton = "btn-plan";
    showPlan();
}

// From the details of the trusted place, which can be open over the plan or "In a Rush"
function planAtTrusted() {
    rush.close();
    if (!state.plan) state.plan = createPlan(state.services);
    Object.assign(state.plan, { facilityId: state.trustedId, fromRush: false });
    planButton = "btn-trusted-details";
    showPlan();
}

function setTrusted(id) {
    if (state.plan) state.plan.facilityId = planPlaceAfterChange(state.plan.facilityId, state.trustedId, id);
    state.trustedId = id;
    return saveTrusted(id);
}

// The choice always ends on the main page
function openTrusted() {
    rush.close();
    state.planning = false;
    state.choosingTrusted = true;
    render();
    window.scrollTo(0, 0);
    document.getElementById("trusted-title").focus({ preventScroll: true });
}

function closeTrusted() {
    state.choosingTrusted = false;
    render();
    window.scrollTo(0, 0);
    document.getElementById(state.trustedId ? "btn-trusted-details" : "btn-trusted").focus({ preventScroll: true });
}

function showPlan() {
    state.choosingTrusted = false; // "In a Rush" can open over that screen
    state.planning = true;
    render();
    window.scrollTo(0, 0);
    document.getElementById("plan-title").focus({ preventScroll: true });
}

function closePlan() {
    state.planning = false;
    render();
    (document.getElementById(planButton) ?? document.getElementById("btn-plan")).focus();
    if (state.plan.fromRush) rush.open({ isReturn: true });
}

function openDirections(facilityId) {
    routeMap.open(facilities.find((f) => f.id === facilityId));
}

function renderPatient() {
    const refresh = renderPatientView(patientSection, facilities, state, {
        mapCount: cityMap.count,
        onSearch(query) {
        state.searchQuery = query;
        },
        onChangeServices(services) {
        state.services = services;
        refreshTrusted(facilities); // it shows the chosen service
        },
        onOpenPlan: openPlan,
        onOpenEr: openEr,
        onDetails: (id) => details.open(id),
        onService: (id, service) => serviceDetails.open(id, service),
        onDirections: openDirections,
        onResetFilters() {
        state.services = [];
        clearFilters();
        render();
        document.getElementById("results").scrollIntoView();
        },
    });
    cityMap.attach(document.getElementById("hero"), state.lang);
    const refreshTrusted = renderTrustedBar(document.getElementById("trusted-place"), facilities, state, {
        onDetails: (id) => details.open(id),
        onChoose: openTrusted,
    });
    return (latest) => {
        refresh(latest);
        refreshTrusted(latest);
    };
}

function clearFilters() {
    state.searchQuery = "";
    state.type = "all";
}

// Header controls
function openPatientPage() {
    if (location.hash === "#staff") history.replaceState(null, "", location.pathname + location.search);
    state.view = "patient";
    render();
    window.scrollTo(0, 0);
}

function openStaffDesk() {
    // Already here: keep whatever is being typed
    if (state.view === "staff") return;
    state.view = "staff";
    render();
    window.scrollTo(0, 0);
    staffDesk.open();
}
// Patients see no button for it. Staff add #staff to the address of the website.
// The browser's Back button leaves it again.
const openFromAddress = () => {
    if (location.hash === "#staff") openStaffDesk();
    else if (state.view === "staff") openPatientPage();
};
window.addEventListener("hashchange", openFromAddress);

function openRush() {
    btnRush.classList.add("is-seen"); // the bolt has done its job, so it stops moving
    rush.open();
}
btnRush.addEventListener("click", openRush);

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
openFromAddress();

// Also runs when the person returns to the tab
onEachMinute(() => {
    refreshTimes();
    if (state.view === "staff") staffDesk.refresh();
});
keepLoading(loadStatus);
window.addEventListener("beforeprint", () => refreshTimes());