// The green bar at the top of the Staff Desk, with its three tabs. Only one panel shows at a time.
// Hidden panels stay in the page, so anything typed there is kept.
import { escapeHtml } from "./escape-html.js";

const icon = (paths) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;

export const ICONS = {
    services: icon(`<rect x="5" y="4" width="14" height="17" rx="3" /><path d="M9 4a3 3 0 0 1 6 0M9 11h6M9 15.500h4" />`),
    doctors: icon(`<path d="M6 3.500H4.500V9a4.500 4.500 0 0 0 9 0V3.500H12M9 13.500V16a5 5 0 0 0 10 0v-2" /><circle cx="19" cy="11.500" r="2.200" />`),
    account: icon(`<circle cx="12" cy="8" r="4" /><path d="M4.500 20.500c.6-4 3.600-6 7.500-6s6.900 2 7.500 6" />`),
    level: icon(`<path d="M5 20v-5M12 20V10M19 20V4" />`),
    note: icon(`<path d="M4 10v4a1.500 1.500 0 0 0 1.500 1.500H8l8 4.500V4L8 8.500H5.500A1.500 1.500 0 0 0 4 10zM19.500 9.500a4 4 0 0 1 0 5" />`),
    handoff: icon(`<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" />`),
    key: icon(`<circle cx="8" cy="15" r="4.500" /><path d="m11.500 11.500 8-8M16 7l3 3" />`),
    page: icon(`<rect x="3.500" y="4.500" width="17" height="15" rx="3" /><path d="M3.500 9.500h17M7 7h.01" />`),
    signout: icon(`<path d="M10 4H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h3M15 8l4 4-4 4M19 12H10" />`),
    people: icon(`<circle cx="9" cy="8.500" r="3.500" /><path d="M2.500 20c.5-3.700 3-5.500 6.500-5.500s6 1.800 6.500 5.500M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.800c2 .7 3.200 2.400 3.500 5.200" />`),
    next: icon(`<path d="m9 5 7 7-7 7" />`),
    check: icon(`<path d="m5 12.500 4.500 4.500L19 7.500" />`),
};

const TABS = [["services", "Services"], ["doctors", "Doctors"], ["account", "Account"]];

export const initials = (name) =>
    name.replace(/^Dr\.?\s+/i, "").split(/\s+/).filter(Boolean).map((word) => word[0]).filter((_, i, all) => i === 0 || i === all.length - 1).join("").toUpperCase();

export const tabBarHtml = (title, person) => `
    <header class="desk-bar">
        <div class="desk-bar-name">
            <span class="desk-logo"><img src="/images/logo-mark.svg" alt="" width="37" height="44" /></span>
            <div class="min-w-0">
                <h1 data-title tabindex="-1">${escapeHtml(title)}</h1>
                <p>Staff Desk <span aria-hidden="true">•</span> ${escapeHtml(person)}</p>
            </div>
        </div>
        <div role="tablist" aria-label="Staff Desk" class="desk-tabs" data-index="0">
            ${TABS.map(([key, label], i) => `
                <button type="button" role="tab" id="tab-${key}" aria-controls="panel-${key}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" class="desk-tab">
                    ${ICONS[key]}<span>${label}</span><span data-dot="${key}" hidden class="desk-tab-dot"><span class="sr-only">, has changes that are not saved</span></span>
                </button>`).join("")}
        </div>
    </header>`;

export const panelHtml = (key, content) =>
    `<div role="tabpanel" id="panel-${key}" aria-labelledby="tab-${key}" class="space-y-5" ${key === "services" ? "" : "hidden"}>${content}</div>`;

// onShow(key) runs after a panel becomes visible
export function createTabs(box, onShow) {
    const list = box.querySelector("[role=tablist]");
    const tabs = [...list.querySelectorAll("[role=tab]")];

    function show(key) {
        const index = TABS.findIndex(([name]) => name === key);
        if (list.dataset.index === String(index)) return;
        list.dataset.index = index;
        tabs.forEach((tab, i) => {
            tab.setAttribute("aria-selected", String(i === index));
            tab.tabIndex = i === index ? 0 : -1;
            box.querySelector(`#${tab.getAttribute("aria-controls")}`).hidden = i !== index;
        });
        window.scrollTo(0, 0);
        onShow(key);
    }

    list.addEventListener("click", (e) => {
        const tab = e.target.closest("[role=tab]");
        if (tab) show(TABS[tabs.indexOf(tab)][0]);
    });
    list.addEventListener("keydown", (e) => {
        const at = tabs.indexOf(document.activeElement);
        const next = { ArrowRight: (at + 1) % tabs.length, ArrowLeft: (at + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        show(TABS[next][0]);
        tabs[next].focus();
    });
    return {
        show,
        // A dot on a tab with changes that are not saved, because its panel can be hidden
        mark: (key, isUnsaved) => (list.querySelector(`[data-dot=${key}]`).hidden = !isUnsaved),
    };
}
