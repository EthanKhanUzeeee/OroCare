// "Plan my visit": what do you need, a few questions, then the plan. The answers stay in state.plan and are never saved.
// The planning rules are in plan-route.js, and trip-plan.js gives them the facts.
import { nowMinutes } from "./clock.js";
import { formatTime } from "./cutoff.js";
import { escapeHtml } from "./escape-html.js";
import { hasPoint } from "./geo.js";
import { showMyLocation } from "./my-location.js";
import { isLocating, locationWords } from "./nearby-section.js";
import { bringFor, callTarget, hasAnswer, LIVE_NOTICE_CLASS, liveNotice, offers, serviceLabel, showNotice, todayLine } from "./patientView.js";
import { planText } from "./plan-text.js";
import { googleMapsUrl } from "./route-map.js";
import { serviceArt } from "./service-art.js";
import { serviceStatus } from "./service-status.js";
import { trustedBadge } from "./trusted-bar.js";
import {
    createPlan, defaultLeaveAt, markDone, missingAnswers, OTHER_CLINIC, parseClock, planAgain, planTrip, questionsFor, STAY_MINUTES, statusChanges, STOPS, undoDone,
} from "./trip-plan.js";

const CARD = "rounded-2xl border border-stoneborder bg-white p-4 sm:p-6";
const ERROR = "mt-2 text-base font-semibold text-[#B3261E] empty:hidden";
const YES_NO = ["hasLabRequest", "hasPrescription", "waitForResults", "usesFreeBenefit"];
const NUMBERS = ["minutesPerStop"];

const MESSAGE_LOOK = {
    ready: ["border-[#17734A] bg-[#E3F5EB] text-[#17734A]", '<path d="M8 12.5l2.7 2.7L16 9.5" />'],
    callFirst: ["border-[#8F5200] bg-[#FDF0D9] text-[#8F5200]", '<path d="M12 7v6M12 16.5v.01" />'],
    partial: ["border-[#8F5200] bg-[#FDF0D9] text-[#8F5200]", '<path d="M12 7v6M12 16.5v.01" />'],
    doNotGo: ["border-[#B3261E] bg-[#FBE6E3] text-[#B3261E]", '<path d="M8.5 8.5l7 7M15.5 8.5l-7 7" />'],
};

MESSAGE_LOOK.restAnotherDay = MESSAGE_LOOK.partial;

const clockValue = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

// Step 1

function trustedHtml({ plan, trustedId }, facilities, t) {
    const f = facilities.find(({ id }) => id === trustedId);
    if (!f) return "";
    return `
        <label class="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-pine bg-white p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-pine sm:px-6">
            <input type="checkbox" name="useTrusted" ${plan.useTrusted ? "checked" : ""} class="mt-1 h-6 w-6 shrink-0 accent-pine focus:outline-none" />
            <span class="min-w-0">${trustedBadge(f, t)}
                <span class="mt-2 block font-serif text-lg font-semibold leading-tight text-pine">${escapeHtml(f.name)}</span>
                <span class="mt-1 block">${t.trustUse}</span>
            </span>
        </label>`;
}

function needHtml(state, facilities, t) {
    const { plan, lang } = state;
    const tile = (stop) => `
        <button type="button" data-stop="${stop}" aria-pressed="${plan.stops.includes(stop)}" class="tile group relative !text-base py-4">
            ${serviceArt(stop)}<span>${serviceLabel(stop, lang)}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="absolute right-2 top-2 hidden h-6 w-6 rounded-full bg-pine p-1 text-white group-aria-pressed:block"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </button>`;
    return `
        ${trustedHtml(state, facilities, t)}
        <div class="${CARD} mt-5">
            <p id="plan-hint">${t.needHint}</p>
            <div role="group" aria-labelledby="plan-title" aria-describedby="plan-hint" class="mt-4 grid grid-cols-2 auto-rows-fr gap-2.5 sm:grid-cols-4">${STOPS.map(tile).join("")}</div>
            <p data-error="stops" role="alert" class="${ERROR}"></p>
            <button type="button" data-go="ask" class="btn btn-main mt-5 min-h-[48px] w-full sm:w-auto sm:min-w-[200px]">${t.next}</button>
        </div>`;
}

// Step 2

function fieldHtml(name, { plan }, facilities, t) {
    const attributes = `id="plan-${name}" name="${name}" aria-describedby="plan-error-${name}" class="field"`;
    const option = (value, label) => `<option value="${escapeHtml(String(value))}" ${String(value) === String(plan[name]) ? "selected" : ""}>${escapeHtml(label)}</option>`;
    if (name === "leaveAt") return `<input type="time" ${attributes} value="${clockValue(plan.leaveAt ?? defaultLeaveAt(nowMinutes()))}" />`;
    const options = {
        minutesPerStop: () => STAY_MINUTES.map((n) => option(n, t.minutes(n))).join(""),
        registeredClinicId: () => option("", t.pickClinic) +
            facilities.filter((f) => offers(f, "consultation")).map((f) => option(f.id, f.name)).join("") + option(OTHER_CLINIC, t.otherClinic),
    }[name]();
    return `<select ${attributes}>${options}</select>`;
}

// Filled in by showSpot, so the button keeps its focus while the phone looks for the location
const spotHtml = (state, error, t) => `
    <div data-question="spot" role="group" aria-labelledby="plan-spot-label">
        <p id="plan-spot-label" class="mb-2 font-semibold">${t.ask.spot}</p>
        <button type="button" data-go="locate" aria-describedby="plan-spot-message plan-error-spot" class="btn min-h-[48px] w-full aria-disabled:opacity-60 sm:w-auto sm:min-w-[260px]">${locationWords(state).button}</button>
        <p id="plan-spot-message" role="status" class="mt-2 empty:hidden"></p>
        <div data-spot-here role="status"></div>
        <button type="button" data-go="withoutSpot" class="btn-text hidden">${t.withoutSpot}</button>
        ${error}
    </div>`;

function questionHtml(name, state, facilities, t) {
    const error = `<p id="plan-error-${name}" data-error="${name}" class="${ERROR}"></p>`;
    if (name === "spot") return spotHtml(state, error, t);
    if (!YES_NO.includes(name)) {
        return `<div data-question="${name}"><label for="plan-${name}" class="mb-2 block font-semibold">${t.ask[name]}</label>${fieldHtml(name, state, facilities, t)}${error}</div>`;
    }
    const choice = (value, label) => `
        <label class="chip flex cursor-pointer items-center gap-2.5 !rounded-xl has-[:checked]:border-pine has-[:checked]:bg-pine-light has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-pine">
            <input type="radio" name="${name}" value="${value}" ${state.plan[name] === value ? "checked" : ""} class="h-5 w-5 accent-pine focus:outline-none" />${label}
        </label>`;
    return `
        <fieldset data-question="${name}" aria-describedby="plan-error-${name}">
            <legend class="mb-2 font-semibold">${t.ask[name]}</legend>
            <div class="grid grid-cols-2 gap-2.5 sm:max-w-sm">${choice(true, t.yes)}${choice(false, t.no)}</div>
            ${error}
        </fieldset>`;
}

const QUESTIONS = ["spot", "leaveAt", "minutesPerStop", ...YES_NO, "registeredClinicId"];

function askHtml(state, facilities, t) {
    return `
        <form id="plan-form" novalidate class="${CARD} mt-5 space-y-6">
            ${QUESTIONS.map((name) => questionHtml(name, state, facilities, t)).join("")}
            <div>
                <p data-error="status" role="alert" class="${ERROR} mb-3"></p>
                <button type="submit" class="btn btn-main min-h-[48px] w-full sm:w-auto sm:min-w-[200px]">${t.make}</button>
            </div>
        </form>
        <p class="mt-4 text-sm text-stone-600">${t.private}</p>`;
}

// Step 3

function callHtml(f, t) {
    const target = callTarget(f);
    if (!target) return `<p class="text-stone-600">${t.noNumber}</p>`;
    const who = [target.name, target.phone].filter(Boolean).join(", ");
    return `<a href="tel:${escapeHtml(target.tel)}" class="btn">${t.call} ${escapeHtml(who)}</a>`;
}

// Why the plan is different from the one the patient saw before
function changesHtml({ plan, lang }, facilities, t) {
    const lines = plan.changes.map(({ code, stop, facilityId, cutoffAt }) => t.change[code]({
        what: stop && serviceLabel(stop, lang),
        where: escapeHtml(facilities.find(({ id }) => id === facilityId)?.name ?? ""),
        time: Number.isFinite(cutoffAt) ? formatTime(cutoffAt) : t.notKnown,
    }));
    return lines.length ? `
        <div id="plan-changes" tabindex="-1" class="mt-5 scroll-mt-24 rounded-2xl border-2 border-oro-dark bg-oro-light p-4 focus:outline-none">
            <h2 class="text-xl font-semibold leading-tight text-oro-dark">${t.changed}</h2>
            <ul class="mt-2 space-y-1.5">${lines.map((line) => `<li>${line}</li>`).join("")}</ul>
        </div>` : "";
}

// Only the newest finished stop can be undone, so the stops stay in the order they really happened
function doneHtml({ stop, facilityId, doneAt }, isNewest, { lang }, facilities, t) {
    const name = serviceLabel(stop, lang);
    return `
        <li class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-stoneborder bg-[#E3F5EB] p-4 sm:px-6">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="h-9 w-9 shrink-0 rounded-full bg-[#17734A] p-2 text-white"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            <div class="min-w-0 flex-1">
                <h3 class="text-lg font-semibold leading-tight text-pine">${name}</h3>
                <p>${escapeHtml(facilities.find(({ id }) => id === facilityId).name)}</p>
                <p class="font-semibold text-[#17734A]">${t.doneAt(formatTime(doneAt))}</p>
            </div>
            ${isNewest ? `<button type="button" data-undo="${stop}" aria-label="${t.undo}: ${name}" class="btn-text max-sm:basis-full max-sm:justify-start">${t.undo}</button>` : ""}
        </li>`;
}

// No starting point in the link, so Google Maps starts from where the phone really is
function directionsHtml(f, t) {
    return `<a href="${escapeHtml(googleMapsUrl(f))}" target="_blank" rel="noopener" class="btn">${t.directions} <span class="sr-only">(${t.opensMaps})</span></a>`;
}

// The first stop is open. The later ones are short until it is their turn.
function stopHtml(stop, index, state, facilities, t) {
    const { plan, lang } = state;
    const f = facilities.find(({ id }) => id === stop.facilityId);
    const bring = bringFor(stop.stop, lang);
    const hasPaper = stop.stop === "lab" ? plan.hasLabRequest : plan.hasPrescription;
    const paper = plan.stops.includes("consultation") && !hasPaper ? t.fromCheckup[stop.stop] : null;
    const isChanged = plan.changes.some((change) => change.stop === stop.stop);
    const number = plan.done.length + index + 1;
    const notes = [paper, ...stop.warnings.map((code) => t.warning[code])].filter(Boolean);
    const isCurrent = index === 0;
    const isHere = isCurrent && plan.done.at(-1)?.facilityId === f.id;
    const notesHtml = notes.map((note) => `<p class="mt-3 border-l-4 border-oro pl-3 font-semibold">${note}</p>`).join("");
    const bringList = `<ul class="mt-1 list-disc pl-5">${bring.items.map((item) => `<li>${item}</li>`).join("")}</ul>
            <p class="mt-1 text-sm text-stone-600">${bring.confirm}</p>
            <p class="mt-3"><span class="font-semibold">${t.cost}:</span> ${t.unknown}</p>`;
    const border = isChanged ? "!border-2 !border-oro-dark" : isCurrent ? "!border-2 !border-pine" : "";
    // Papers for a later stop have to leave home too, so they are one tap away
    const body = isCurrent ? `
            <div class="mt-4 rounded-xl bg-paper px-4 py-3">
                ${isHere ? "" : `<p class="font-serif text-xl font-semibold">${t.arrive(formatTime(stop.arriveAt))}</p>`}
                ${stop.startAt > stop.arriveAt ? `<p>${t.opens(formatTime(stop.startAt))}</p>` : ""}
                <p class="font-semibold">${t.before(formatTime(stop.cutoffAt))}</p>
            </div>
            <div data-status="${index}" class="mt-3"></div>
            ${notesHtml}
            <h4 class="mt-4 font-semibold">${bring.title}</h4>
            ${bringList}
            ${isHere ? `<p class="mt-4 rounded-xl bg-pine-light px-4 py-3 font-semibold text-pine-dark">${t.here}</p>` : ""}
            <div class="mt-4 grid gap-2.5 sm:grid-cols-2">
                ${isHere ? "" : directionsHtml(f, t)}
                ${callHtml(f, t)}
                <button type="button" data-done="${stop.stop}" aria-label="${t.done}: ${serviceLabel(stop.stop, lang)}" class="btn btn-main min-h-[48px] sm:col-span-2">${t.done}</button>
            </div>` : `
            <p class="mt-3 font-semibold">${t.later(formatTime(stop.arriveAt))}</p>
            <div data-status="${index}" class="mt-2"></div>
            <details class="mt-2">
                <summary class="flex min-h-[44px] cursor-pointer items-center font-semibold text-pine underline underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-pine">${bring.title}</summary>
                ${bringList}
                ${notesHtml}
                <div class="mt-4 grid">${callHtml(f, t)}</div>
            </details>`;
    return `
        <li class="${CARD} ${border}">
            ${isChanged ? `<p class="mb-3 inline-block rounded-full bg-oro-dark px-3 py-1 text-sm font-semibold text-white">${t.isChanged}</p>` : ""}
            <div class="flex items-start gap-3">
                <span aria-hidden="true" class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-pine font-serif text-lg font-semibold text-white">${number}</span>
                <div class="min-w-0">
                    <h3 data-heading="${stop.stop}" tabindex="-1" class="scroll-mt-28 text-xl font-semibold leading-tight text-pine focus:outline-none"><span class="sr-only">${number}. </span>${serviceLabel(stop.stop, lang)}</h3>
                    <p class="mt-1 font-semibold">${escapeHtml(f.name)}</p>
                    <p class="text-stone-600">${escapeHtml(f.landmark)}, ${escapeHtml(f.barangay)}</p>
                </div>
            </div>
            ${body}
        </li>`;
}

const CONFETTI = 18;

// Shown when every stop is done. The confetti is only decoration, and stays away for people who asked for less motion.
function finishedHtml(t) {
    const [title, detail] = t.message.finished;
    const pieces = Array.from({ length: CONFETTI }, (_, i) => `<i style="--i:${i}; left:${(i * 37 + 5) % 100}%"></i>`).join("");
    return `
        <div class="plan-finished mt-5 rounded-2xl border-2 border-brand bg-pine-light px-5 py-8 text-center">
            <div aria-hidden="true" class="confetti">${pieces}</div>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" class="plan-finished-check mx-auto h-20 w-20 rounded-full bg-pine p-4 text-white"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            <h2 id="plan-finished" tabindex="-1" class="mt-4 scroll-mt-72 text-[32px] font-semibold leading-tight text-pine focus:outline-none">${title}</h2>
            <p class="mt-2 text-lg font-semibold">${detail}</p>
            <p class="mx-auto mt-2 max-w-md">${t.care}</p>
            <button type="button" data-go="home" class="btn btn-main mt-5 min-h-[48px] w-full sm:w-auto sm:min-w-[240px]">${t.backHome}</button>
        </div>`;
}

function planHtml(state, facilities, t) {
    const { plan, lang } = state;
    const { result } = plan;
    const lastDone = plan.done.at(-1);
    const doneList = plan.done.length ? `<ul class="mt-5 space-y-3">${plan.done.map((stop) => doneHtml(stop, stop === lastDone, state, facilities, t)).join("")}</ul>` : "";
    if (result.message === "finished") {
        return `
        ${finishedHtml(t)}
        ${doneList}
        <button type="button" data-go="restart" class="btn-text mt-4">${t.restart}</button>
        <p class="mt-4 text-sm text-stone-600">${t.private}</p>`;
    }
    const [title, detail] = t.message[result.message];
    const [look, icon] = MESSAGE_LOOK[result.message];
    const from = lastDone ? facilities.find(({ id }) => id === lastDone.facilityId).name : "";
    return `
        ${changesHtml(state, facilities, t)}
        <div class="mt-5 flex items-start gap-3 rounded-2xl border-2 p-4 ${look}">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="h-7 w-7 shrink-0"><circle cx="12" cy="12" r="9" />${icon}</svg>
            <div><p class="font-serif text-xl font-semibold leading-tight">${title}</p><p class="mt-1 text-ink">${detail}</p></div>
        </div>
        <p class="mt-3 text-sm font-semibold text-[#8F5200]">${t.sample}</p>
        ${doneList}
        ${result.today.length ? `
            ${plan.withoutSpot && !lastDone ? "" : `<p class="mt-5 font-semibold">${t.leave(formatTime(result.leaveAt), escapeHtml(from))}</p>`}
            <ol class="mt-3 space-y-4">${result.today.map((stop, i) => stopHtml(stop, i, state, facilities, t)).join("")}</ol>
            <p class="mt-4 font-semibold">${t.finish(formatTime(result.endsAt))}</p>
            <p class="mt-1">${t.guide}</p>` : ""}
        ${result.anotherDay.length ? `
            <h2 class="mt-8 text-2xl font-semibold text-pine">${t.anotherDay}</h2>
            <ul class="mt-3 space-y-3">${result.anotherDay.map(({ stop, reason }) =>
                `<li class="${CARD}"><p class="font-semibold">${serviceLabel(stop, lang)}</p><p class="mt-1">${t.reason[reason]}</p></li>`).join("")}</ul>` : ""}
        <div class="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button type="button" data-go="update" class="btn btn-main min-h-[48px]">${t.update}</button>
            <button type="button" data-go="change" class="btn min-h-[48px]">${t.changeAnswers}</button>
            <button type="button" data-go="restart" class="btn-text">${t.restart}</button>
        </div>
        <p class="mt-4 text-sm text-stone-600">${t.private}</p>`;
}

const STEPS = { 1: [needHtml, "needTitle"], 2: [askHtml, "askTitle"], 3: [planHtml, "planTitle"] };

// state.plan comes from createPlan and is changed here as the person answers. onClose() goes back to the patient page.
// onLocate() finds the phone's location, saves it to state.origin and refreshes this screen.
// Returns a function that refreshes the statuses in place. Give it the facilities again when their status changed.
export function renderPlanView(container, facilities, state, { onClose, onLocate }) {
    const t = planText(state.lang);
    const $ = (selector) => container.querySelector(selector);

    function draw() {
        const [body, title] = STEPS[state.plan.step];
        container.innerHTML = `
            <div id="plan-screen" class="wrap py-5 sm:py-8">
                <button type="button" data-go="back" class="btn-text">${state.plan.step === 1 ? t.backHome : t.back}</button>
                <p class="mt-2 text-sm font-semibold text-stone-600">${t.step(state.plan.step)}</p>
                <h1 id="plan-title" tabindex="-1" class="mt-1 text-[28px] font-semibold leading-tight text-pine focus:outline-none">${t[title]}</h1>
                <p class="mt-2">${t.emergency}</p>
                <p id="plan-live-notice" role="status" class="mt-4 ${LIVE_NOTICE_CLASS}">${liveNotice(state)}</p>
                ${body(state, facilities, t)}
            </div>`;
        listen();
        if (state.plan.step === 2) showQuestions();
        refresh();
    }

    function goTo(step) {
        state.plan.step = step;
        draw();
        window.scrollTo(0, 0);
        $("#plan-title").focus({ preventScroll: true });
    }

    const setError = (name, text) => {
        const line = $(`[data-error="${name}"]`);
        if (line.textContent !== text) line.textContent = text;
    };

    // Only the questions that apply, in place, so the focus stays
    function showQuestions() {
        const asked = questionsFor(state.plan);
        QUESTIONS.forEach((name) => $(`[data-question="${name}"]`).classList.toggle("hidden", !asked.includes(name)));
    }

    // The location question. A location found anywhere on the site counts.
    function showSpot() {
        const { plan } = state;
        const isFound = hasPoint(state.origin);
        plan.spot = isFound ? state.origin : null;
        if (isFound) plan.withoutSpot = false;
        const { message } = locationWords(state);
        const hasFailed = !isFound && !isLocating() && message !== "";
        const text = isLocating() ? message : isFound ? "" : plan.withoutSpot ? t.withoutSpotOn : hasFailed ? t.noSpot : t.spotHint;
        const line = $("#plan-spot-message");
        // Setting the same text again would make screen readers repeat it
        if (line.textContent !== text) line.textContent = text;
        $('[data-go="locate"]').setAttribute("aria-disabled", String(isLocating()));
        $('[data-go="withoutSpot"]').classList.toggle("hidden", !hasFailed || plan.withoutSpot);
        $('label[for="plan-leaveAt"]').textContent = plan.withoutSpot ? t.ask.arriveAt : t.ask.leaveAt;
        showMyLocation($("[data-spot-here]"), state.origin, state.lang);
        if (isFound || plan.withoutSpot) setError("spot", "");
    }

    function makePlan() {
        const { plan } = state;
        // The answers are new, so there is no earlier plan to compare with
        plan.trustedId = plan.useTrusted ? state.trustedId : null;
        plan.done = plan.done.filter(({ stop }) => plan.stops.includes(stop));
        Object.assign(plan, { result: planTrip(facilities, plan, offers, nowMinutes()), changes: [] });
        goTo(3);
    }

    // Plans the stops that are left again and shows what changed. nextFocus is used when nothing did.
    function replan(nextFocus) {
        Object.assign(state.plan, planAgain(facilities, state.plan, offers, nowMinutes()));
        draw();
        // Behind the Staff Desk there is nothing to focus
        if (container.offsetHeight) ($("#plan-changes") ?? $(nextFocus) ?? $("#plan-title")).focus();
    }

    function finish(stop) {
        state.plan = markDone(state.plan, stop, nowMinutes());
        const next = state.plan.result.today.find((planned) => !state.plan.done.some((d) => d.stop === planned.stop));
        replan(next ? `[data-heading="${next.stop}"]` : "#plan-finished");
    }

    function undo(stop) {
        state.plan = undoDone(state.plan, stop);
        replan(`[data-heading="${stop}"]`);
    }

    function submit() {
        const missing = missingAnswers(state.plan, nowMinutes());
        QUESTIONS.forEach((name) => setError(name, missing.includes(name) ? (name === "leaveAt" ? t.passed : t.missing) : ""));
        setError("status", !missing.length && !hasAnswer(state) ? t.noStatus : "");
        if (missing.length) $(`[data-question="${missing[0]}"]`).querySelector("input, select, button").focus();
        else if (hasAnswer(state)) makePlan();
    }

    function refresh() {
        showNotice($("#plan-live-notice"), state);
        const { plan } = state;
        if (plan.step === 2) showSpot();
        if (plan.step === 2 && plan.leaveAt === null && document.activeElement?.id !== "plan-leaveAt") {
            $("#plan-leaveAt").value = clockValue(defaultLeaveAt(nowMinutes()));
        }
        if (plan.step !== 3) return;
        // Staff changed a stop that is still ahead
        if (statusChanges(plan.result, facilities).length) return replan("#plan-title");
        plan.result.today.forEach(({ stop, facilityId }, i) => {
            const row = serviceStatus(facilities.find(({ id }) => id === facilityId), stop);
            $(`[data-status="${i}"]`).innerHTML = todayLine(row, state.lang);
        });
    }

    const actions = {
        back: () => (state.plan.step === 1 ? onClose() : goTo(state.plan.step - 1)),
        home: onClose,
        ask: () => (state.plan.stops.length ? goTo(2) : setError("stops", t.needNone)),
        change: () => goTo(2),
        update: () => replan("#plan-title"),
        locate: onLocate,
        withoutSpot() {
            state.plan.withoutSpot = true;
            showSpot();
            $('[data-go="locate"]').focus(); // the button that was pressed is gone
        },
        restart() {
            state.plan = createPlan();
            goTo(1);
        },
    };

    // The container is shared with the other patient screens, so listen on this screen only
    function listen() {
        const screen = $("#plan-screen");
        screen.addEventListener("click", (e) => {
            const action = e.target.closest("[data-go]")?.dataset.go;
            if (action) return actions[action]();
            const { done, undo: undone } = e.target.closest("[data-done], [data-undo]")?.dataset ?? {};
            if (done) return finish(done);
            if (undone) return undo(undone);
            const tile = e.target.closest("[data-stop]");
            if (!tile) return;
            const { stops } = state.plan;
            const isOn = !stops.includes(tile.dataset.stop);
            state.plan.stops = STOPS.filter((stop) => (stop === tile.dataset.stop ? isOn : stops.includes(stop)));
            tile.setAttribute("aria-pressed", String(isOn));
            setError("stops", "");
        });
        screen.addEventListener("change", ({ target: { name, value, checked } }) => {
            if (name === "useTrusted") state.plan.useTrusted = checked;
            if (!QUESTIONS.includes(name)) return;
            if (name === "leaveAt") state.plan.leaveAt = parseClock(value);
            else if (YES_NO.includes(name)) state.plan[name] = value === "true";
            else state.plan[name] = NUMBERS.includes(name) ? Number(value) : value;
            setError(name, "");
            showQuestions();
        });
        screen.addEventListener("submit", (e) => {
            e.preventDefault();
            submit();
        });
    }

    draw();
    return (latest = facilities) => {
        facilities = latest;
        refresh();
    };
}
