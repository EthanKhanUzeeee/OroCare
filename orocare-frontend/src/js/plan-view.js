// "Plan My Visit": one facility and everything the patient needs there, on one page.
// It shows the facts and points out what matters (plan-rules.js). The patient chooses the order.
// The choices stay in state.plan until the page is closed. They are never saved.
import { nowMinutes } from "./clock.js";
import { escapeHtml } from "./escape-html.js";
import { finderText } from "./finder-text.js";
import { bringFor, callTarget, hasAnswer, hiddenToday, isClosed, LIVE_NOTICE_CLASS, liveNotice, offeredServices, offers, oldLine, serviceLabel, SERVICES, stateTag, timeBox, updatedLine, whereLine } from "./patientView.js";
import { planNotes, sortByCutoff } from "./plan-rules.js";
import { planText } from "./plan-text.js";
import { isOpenNow, orderPlaces } from "./recommend.js";
import { serviceArt } from "./service-art.js";
import { doctorToday } from "./service-status.js";
import { trustedBadge } from "./trusted-bar.js";
import { isHealthCenter, trustedFirst } from "./trusted-place.js";

// trustedId is filled in as the place to go, and the patient can still change it
export const createPlan = (services, trustedId = null) => ({ facilityId: trustedId, needs: [...services], fromRush: false });

const CARD = "rounded-2xl border border-stoneborder bg-white p-4 sm:p-6";
const step = (n, text) => `<h2 class="flex items-center gap-3 text-xl font-semibold leading-tight text-pine"><span aria-hidden="true" class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pine text-base text-white">${n}</span>${text}</h2>`;
// On a tile that can be chosen together with others
export const SELECTED_MARK = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="absolute right-2 top-2 hidden h-6 w-6 rounded-full bg-pine p-1 text-white group-aria-pressed:block"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg>';
const RING = "focus:outline-none focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2";

// "2 of 3 available now", so nobody picks a place without knowing what it has today
function fitLine(place, { state, t }) {
    const { needs } = state.plan;
    if (!needs.length || !hasAnswer(state)) return "";
    const rows = needs.flatMap((key) => offeredServices(place, key));
    const open = rows.filter((row) => isOpenNow(row, nowMinutes())).length;
    const waiting = rows.filter((row) => hiddenToday(row) === "waiting").length;
    return `<span class="mt-1 text-[15px] font-semibold ${open === needs.length ? "text-[#17734A]" : open ? "text-[#8F5200]" : "text-stone-600"}">${t.fit(open, needs.length, waiting)}</span>`;
}

function whereHtml(view) {
    const { f, facilities, state, t } = view;
    const badge = (place, look) => (place.id === state.trustedId ? `<span class="block ${look}">${trustedBadge(place, t)}</span>` : "");
    if (f) return `
        ${step(1, t.where)}
        <div class="mt-4 flex items-center justify-between gap-3">
            <div class="min-w-0">
                ${badge(f, "mb-2")}
                <p class="font-serif text-lg font-semibold leading-tight">${escapeHtml(f.name)}</p>
                <p class="mt-1 text-[15px] text-stone-600">${whereLine(f, state)}</p>
            </div>
            <button type="button" data-key="change" data-change class="btn shrink-0">${t.change}</button>
        </div>`;
    return `
        ${step(1, t.where)}
        <ul class="mt-4 grid gap-2.5 sm:grid-cols-2">${trustedFirst(orderPlaces(facilities, { services: state.plan.needs, origin: state.origin }, nowMinutes()), state.trustedId).map((place) => `
            <li><button type="button" data-key="at-${escapeHtml(place.id)}" data-at="${escapeHtml(place.id)}" class="flex h-full min-h-[60px] w-full flex-col justify-center rounded-xl bg-paper px-4 py-3 text-left transition-colors hover:bg-pine-light ${RING}">
                ${badge(place, "mb-1.5")}
                <span class="font-semibold leading-snug">${escapeHtml(place.name)}</span>
                <span class="mt-0.5 text-[15px] text-stone-600">${whereLine(place, state)}</span>
                ${fitLine(place, view)}
            </button></li>`).join("")}
        </ul>`;
}

// What the chosen place cannot do today. The patient decides: go for the rest, or choose another place.
function lacksHtml({ f, lacks, state, t, say }) {
    if (!lacks.length) return "";
    const kind = f.id !== state.trustedId ? "place" : isHealthCenter(f) ? "center" : "hospital";
    return `
        <p class="font-semibold text-[#8A3A12]">${t.lacks[kind]}</p>
        <ul class="mt-2 list-disc space-y-1.5 pl-5">${lacks.map((note) => `<li>${say(note)}</li>`).join("")}</ul>
        <button type="button" data-key="other" data-change class="btn mt-3">${t.other}</button>`;
}

function needHtml({ f, state, t }) {
    if (!f) return "";
    return `
        ${step(2, t.need)}
        <div role="group" aria-label="${t.need}" class="tiles mt-4">${SERVICES.map((key) => (offers(f, key) ? `
            <button type="button" data-key="need-${key}" data-need="${key}" aria-pressed="${state.plan.needs.includes(key)}" class="tile group relative">${serviceArt(key)}<span class="max-w-full">${serviceLabel(key, state.lang)}</span>${SELECTED_MARK}</button>` : `
            <div class="tile is-off">${serviceArt(key)}<span class="max-w-full">${serviceLabel(key, state.lang)}</span><span class="tile-why">${t.notHere}</span></div>`)).join("")}
        </div>`;
}

function serviceCard(row, { f, state }) {
    const isPast = row.today !== "unavailable" && isClosed(row.cutoff);
    return `
        <li class="flex items-start gap-3.5 rounded-2xl border border-stoneborder bg-white p-4">
            ${serviceArt(row.key)}
            <div class="min-w-0 flex-1">
                <h3 class="text-lg font-semibold leading-tight">${serviceLabel(row.key, state.lang)}</h3>
                ${hasAnswer(state) ? `
                <div class="mt-1.5 space-y-1 empty:hidden">${isPast ? "" : `${stateTag(row, state.lang)}${updatedLine([row], state.lang)}${oldLine([row], state.lang)}`}</div>
                <p class="place-time mt-3 sm:!flex sm:!max-w-none sm:!bg-paper sm:!px-3.5 sm:!py-2.5 sm:!text-left">${timeBox(f, row, state)}</p>` : ""}
            </div>
        </li>`;
}

function visitHtml(view) {
    const { f, rows, lacks, notes, state, t, say } = view;
    if (!f) return "";
    if (!rows.length) return lacks.length ? "" : `<p class="font-medium">${t.needNone}</p>`;
    const x = finderText(state.lang);
    const isLive = hasAnswer(state);
    const lists = rows.map(({ key }) => bringFor(key, state.lang)).filter(Boolean);
    const items = [...new Set(lists.flatMap((list) => list.items))]; // the same paper is named only once
    const target = callTarget(f);
    return `
        <h2 class="text-2xl font-semibold leading-tight text-pine">${t.visit}</h2>
        <p class="mt-1 text-stone-600">${t.order}</p>
        ${liveNotice(state) ? `<p class="${LIVE_NOTICE_CLASS} mt-4">${liveNotice(state)}</p>` : ""}
        ${notes.length ? `
        <div class="mt-4 rounded-2xl bg-oro-light p-4 sm:p-5">
            <h3 class="font-semibold text-[#8A3A12]">${t.know}</h3>
            <ul class="mt-2 list-disc space-y-1.5 pl-5">${notes.map((note) => `<li>${say(note)}</li>`).join("")}</ul>
        </div>` : ""}
        <ul class="mt-4 grid gap-3 sm:grid-cols-2">${(isLive ? sortByCutoff(rows, nowMinutes()) : rows).map((row) => serviceCard(row, view)).join("")}</ul>
        <div class="${CARD} mt-4">
            <h3 class="text-xl font-semibold leading-tight text-pine">${t.bring}</h3>
            <ul class="mt-3 grid list-disc gap-x-8 gap-y-2 pl-5 marker:text-oro-dark sm:grid-cols-2">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
            <p class="mt-4 border-t border-stoneborder pt-3 text-[15px] text-stone-600">${t.confirm}</p>
        </div>
        <div class="mt-5 grid gap-3 sm:flex">
            <button type="button" data-key="directions" data-directions class="btn btn-main min-h-[52px] sm:min-w-[200px]">${x.directions}</button>
            ${target ? `<a href="tel:${escapeHtml(target.tel)}" data-key="call" class="btn min-h-[52px] sm:min-w-[200px]">${escapeHtml(`${t.call} ${target.phone}`)}</a>` : ""}
        </div>
        <p class="mt-4 text-[15px] text-stone-600">${t.guide}</p>`;
}

const PARTS = { where: whereHtml, lacks: lacksHtml, need: needHtml, visit: visitHtml };

// Returns a function that refreshes the statuses in place. Give it the facilities again when they changed.
export function renderPlanView(container, facilities, state, { onBack, onDirections }) {
    const t = planText(state.lang);
    const { plan } = state;
    let drawn = {}; // the HTML now on screen, by part

    container.innerHTML = `
        <div class="wrap pb-16 pt-6 sm:pt-8">
            <button type="button" data-back class="btn-text"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5 shrink-0"><path d="M19 12H5M11 6l-6 6 6 6" /></svg><span>${plan.fromRush ? t.backToList : t.back}</span></button>
            <h1 id="plan-title" tabindex="-1" class="mt-2 text-[30px] font-semibold leading-tight text-pine focus:outline-none sm:text-[38px]">${t.open}</h1>
            <p class="mt-2 max-w-[36em]">${t.intro}</p>
            <section data-part="where" class="${CARD} mt-5 scroll-mt-24"></section>
            <section data-part="lacks" role="status" class="mt-4 rounded-2xl border-2 border-[#E9B08F] bg-oro-light p-4 empty:hidden sm:p-5"></section>
            <section data-part="need" class="${CARD} mt-4 scroll-mt-24 empty:hidden"></section>
            <section data-part="visit" aria-live="polite" class="mt-7 empty:hidden"></section>
        </div>`;

    const keyed = (key) => [...container.querySelectorAll("[data-key]")].find((element) => element.dataset.key === key);

    // Replaces only the parts that changed, so a tap or a screen reader is not interrupted every minute
    function draw() {
        const f = facilities.find(({ id }) => id === plan.facilityId) ?? null;
        const rows = f ? offeredServices(f, "all").filter(({ cat }) => plan.needs.includes(cat.key)).map((row) => ({ ...row, key: row.cat.key })) : [];
        const notOffered = f ? plan.needs.filter((key) => !rows.some((row) => row.key === key)).map((key) => ({ code: "notOffered", key })) : [];
        const all = f && hasAnswer(state) ? planNotes(rows, { nowMins: nowMinutes(), doctorIn: doctorToday(f) }) : [];
        const isLack = ({ code }) => code === "unavailable" || code === "closed";
        const say = ({ code, key, time }) => escapeHtml(t.note[code](key && serviceLabel(key, state.lang), time));
        const view = { f, rows, lacks: [...notOffered, ...all.filter(isLack)], notes: all.filter((note) => !isLack(note)), say, facilities, state, t };
        const focusKey = container.contains(document.activeElement) ? document.activeElement.dataset.key : null;
        for (const [name, build] of Object.entries(PARTS)) {
            const html = build(view).trim();
            if (html !== drawn[name]) container.querySelector(`[data-part="${name}"]`).innerHTML = drawn[name] = html;
        }
        if (focusKey && !container.contains(document.activeElement)) keyed(focusKey)?.focus({ preventScroll: true });
    }

    const show = (name) => {
        const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        container.querySelector(`[data-part="${name}"]`).scrollIntoView({ behavior: isCalm ? "auto" : "smooth", block: "start" });
    };

    // Assigned, not added: the main page draws into the same container
    container.onclick = (e) => {
        const button = e.target.closest("button");
        if (!button) return;
        const { at, need } = button.dataset;
        if ("back" in button.dataset) return onBack();
        if ("directions" in button.dataset) return onDirections(plan.facilityId);
        button.focus({ preventScroll: true }); // Safari does not focus a button that is tapped
        if ("change" in button.dataset) {
            plan.facilityId = null;
            plan.fromRush = false; // another place than the one from the list
            container.querySelector("[data-back] span").textContent = t.back;
            draw();
            container.querySelector("[data-at]").focus({ preventScroll: true });
        } else if (at) {
            plan.facilityId = at;
            draw();
            keyed("change").focus({ preventScroll: true });
            show("where");
        } else if (need) {
            plan.needs = plan.needs.includes(need) ? plan.needs.filter((key) => key !== need) : [...plan.needs, need];
            draw();
        }
    };

    draw();
    return (latest = facilities) => {
        facilities = latest;
        // The minutes left change all the time, so only a tap is read aloud by a screen reader
        const visit = container.querySelector('[data-part="visit"]');
        visit.setAttribute("aria-live", "off");
        draw();
        setTimeout(() => visit.setAttribute("aria-live", "polite"), 1000);
    };
}