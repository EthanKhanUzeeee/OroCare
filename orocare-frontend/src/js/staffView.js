import { escapeHtml } from "./escape-html.js";
import { offeredServices, serviceLabel } from "./patientView.js";
import { CROWD_LEVELS, normaliseCutoff, serviceStatus, updatedText } from "./service-status.js";

const LABEL_CLASS = "block text-xs font-mono uppercase tracking-wider text-stone-500";
const FIELD_CLASS =
    "w-full min-h-[44px] bg-white border border-stoneborder rounded-lg px-3 py-2 text-sm text-ink " +
    "focus:outline-none focus:border-pine focus-visible:ring-2 focus-visible:ring-pine";
const BUTTON_CLASS =
    "min-h-[44px] px-5 py-2 bg-pine hover:bg-pine-dark text-white text-sm font-semibold rounded-lg transition-colors " +
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2";
// From sm up, every row uses the same columns, so one line of headings above them is enough
const ROW_GRID = "grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_150px_120px_140px] gap-x-3 sm:gap-x-4";

const CUTOFF_ERROR = "Type a time like 2:00\u00a0PM.";

const updatedLabel = (facility, service) => `Updated ${updatedText(serviceStatus(facility, service), "en")}`;

// Same idea: only the "Updated 3 minutes ago" words change
export function updateStaffTimes(container, facilities) {
    container.querySelectorAll("form[data-service]").forEach((form) => {
        const facility = facilities.find((f) => f.id === form.dataset.id);
        form.querySelector("[data-updated]").textContent = updatedLabel(facility, form.dataset.service);
    });
}

// The empty space for "Saved!" is always in the page, or screen readers would not announce it
const saveButton = (forWhat) => `
    <div class="flex items-center justify-end gap-3">
        <span data-save-msg role="status" class="text-xs font-semibold"></span>
        <button type="submit" class="${BUTTON_CLASS}">Save<span class="sr-only"> ${forWhat}</span></button>
    </div>`;

function serviceRow(f, { cat, crowd, cutoff }) {
    const id = `${f.id}-${cat.key}`;
    const name = escapeHtml(serviceLabel(cat.key, "en"));
    const forWhat = `${name}, ${escapeHtml(f.shortName)}`;
    return `
        <form data-id="${f.id}" data-service="${cat.key}" novalidate class="${ROW_GRID} gap-y-2 items-start py-4 sm:py-3">
            <div class="col-span-2 sm:col-span-1 min-w-0">
                <h3 class="text-base font-semibold text-ink">${name}</h3>
                <p data-updated class="text-xs font-mono text-stone-500">${escapeHtml(updatedLabel(f, cat.key))}</p>
            </div>
            <div class="min-w-0">
                <label for="crowd-${id}" class="${LABEL_CLASS} mb-1.5 sm:sr-only">Crowd Level<span class="sr-only">, ${forWhat}</span></label>
                <select id="crowd-${id}" name="crowd" class="${FIELD_CLASS} font-semibold">
                    ${CROWD_LEVELS.map((level) => `<option value="${level}" ${crowd === level ? "selected" : ""}>${level}</option>`).join("")}
                </select>
            </div>
            <div class="min-w-0">
                <label for="cutoff-${id}" class="${LABEL_CLASS} mb-1.5 sm:sr-only">Cutoff<span class="sr-only">, ${forWhat}</span></label>
                <input type="text" id="cutoff-${id}" name="cutoff" value="${escapeHtml(cutoff)}" autocomplete="off" aria-describedby="cutoff-error-${id}"
                    class="${FIELD_CLASS} font-mono aria-[invalid=true]:border-[#B92B2B]" />
                <p id="cutoff-error-${id}" data-cutoff-error role="alert" class="mt-1 empty:mt-0 text-sm font-semibold text-[#B92B2B]"></p>
            </div>
            <div class="col-span-2 sm:col-span-1">${saveButton(forWhat)}</div>
        </form>`;
}

function detailsForm(f) {
    const forWhat = escapeHtml(f.shortName);
    return `
        <form data-id="${f.id}" data-details class="grid sm:grid-cols-[auto_minmax(0,1fr)_140px] gap-x-6 gap-y-2 sm:items-end">
            <label class="inline-flex items-center gap-2 min-h-[44px] text-sm font-semibold text-ink cursor-pointer">
                <input type="checkbox" name="doctorIn" ${f.doctorIn ? "checked" : ""} class="w-4 h-4 accent-pine rounded" />
                <span>Doctor in today<span class="sr-only">, ${forWhat}</span></span>
            </label>
            <div class="min-w-0">
                <label for="note-${f.id}" class="${LABEL_CLASS} mb-1.5">Desk Advisory<span class="sr-only">, ${forWhat}</span></label>
                <input type="text" id="note-${f.id}" name="note" value="${escapeHtml(f.note)}" class="${FIELD_CLASS}" />
            </div>
            ${saveButton(`doctor and advisory, ${forWhat}`)}
        </form>`;
}

function showSaveMessage(form, saved) {
    const msg = form.querySelector("[data-save-msg]");
    clearTimeout(Number(msg.dataset.timer));
    msg.textContent = "";
    msg.className = `text-xs font-semibold ${saved ? "text-[#1E7E3E]" : "text-[#B92B2B]"}`;
    // Cleared first and set a moment later, so saving twice in a row is announced twice
    setTimeout(() => (msg.textContent = saved ? "Saved!" : "Not saved"), 50);
    if (saved) msg.dataset.timer = setTimeout(() => (msg.textContent = ""), 2000);
}

function showCutoffError(form, text) {
    form.cutoff.setAttribute("aria-invalid", String(Boolean(text)));
    form.querySelector("[data-cutoff-error]").textContent = text;
}

// onSaveService(id, service, { crowd, cutoff }) and onSaveDetails(id, { doctorIn, note }) return the
// updated facility, or null when the browser could not store it. Nothing here redraws the page after a save.
export function renderStaffView(container, facilities, { onSaveService, onSaveDetails, onOpenHandoff }) {
    container.innerHTML = `
        <div class="space-y-2 border-b border-stoneborder pb-5">
        <p class="font-mono text-xs uppercase tracking-[0.14em] text-pine font-semibold">Facility Staff Desk</p>
        <h1 class="font-serif font-bold text-3xl text-ink">Update Live Clinic Status</h1>
        <p class="text-sm text-stone-600">Changes appear immediately on the Patient board. Each Save button saves only its own row.</p>
        </div>

        <div class="space-y-4">
        ${facilities
            .map(
            (f) => `
            <section class="bg-surface border border-stoneborder rounded-xl p-4 sm:p-5 space-y-4">
                <div class="border-b border-stoneborder/70 pb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <div class="min-w-0">
                        <h2 class="font-serif font-bold text-lg text-ink">${f.name}</h2>
                        <p class="text-xs font-mono text-stone-500">${f.barangay} • ${f.type}</p>
                    </div>
                    <button type="button" data-handoff="${f.id}" class="min-h-[44px] px-4 py-2 rounded-lg border border-pine/40 bg-white hover:bg-pine-light text-pine text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2">Shift handoff<span class="sr-only">, ${escapeHtml(f.shortName)}</span></button>
                </div>
                ${detailsForm(f)}
                <div class="border-t border-stoneborder/70">
                    <div aria-hidden="true" class="hidden sm:grid ${ROW_GRID.replace("grid ", "")} pt-3">
                        <p class="${LABEL_CLASS}">Service</p><p class="${LABEL_CLASS}">Crowd Level</p><p class="${LABEL_CLASS}">Cutoff</p>
                    </div>
                    <div class="divide-y divide-stoneborder/70">
                        ${offeredServices(f, "all").map((row) => serviceRow(f, row)).join("")}
                    </div>
                </div>
            </section>
            `
            )
            .join("")}
        </div>
    `;

    container.querySelectorAll("form[data-service]").forEach((form) => {
        form.cutoff.addEventListener("input", () => showCutoffError(form, ""));
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const cutoff = normaliseCutoff(form.cutoff.value);
            if (!cutoff) {
                showCutoffError(form, CUTOFF_ERROR);
                form.cutoff.focus();
                return;
            }
            showCutoffError(form, "");
            const facility = onSaveService(form.dataset.id, form.dataset.service, { crowd: form.crowd.value, cutoff });
            if (facility) {
                form.cutoff.value = cutoff;
                form.querySelector("[data-updated]").textContent = updatedLabel(facility, form.dataset.service);
            }
            showSaveMessage(form, Boolean(facility));
        });
    });

    container.querySelectorAll("[data-handoff]").forEach((button) => {
        button.addEventListener("click", () => onOpenHandoff(button.dataset.handoff));
    });

    container.querySelectorAll("form[data-details]").forEach((form) => {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const facility = onSaveDetails(form.dataset.id, { doctorIn: form.doctorIn.checked, note: form.note.value.trim() });
            showSaveMessage(form, Boolean(facility));
        });
    });
}
