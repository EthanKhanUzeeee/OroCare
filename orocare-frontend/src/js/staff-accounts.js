// The "Staff accounts" part of the Staff Desk. Only managers see it, and the server checks that again.
import { escapeHtml } from "./escape-html.js";
import { ICONS, initials } from "./desk-tabs.js";
import { addStaff, getStaff, setStaffActive } from "./staff-api.js";

const MIN_PASSWORD = 12;
const MAX_PASSWORD = 128;

const RING = "focus:outline-none focus-visible:ring-2 focus-visible:ring-pine focus-visible:ring-offset-2";
const LABEL_CLASS = "block text-sm font-semibold text-ink mb-1.5";
const FIELD_CLASS =
    "w-full min-h-[44px] bg-white border border-stoneborder rounded-lg px-3 py-2 text-sm text-ink " +
    "focus:outline-none focus:border-pine focus-visible:ring-2 focus-visible:ring-pine aria-[invalid=true]:border-[#B92B2B]";
const MAIN_BUTTON = `min-h-[44px] px-5 py-2 bg-pine hover:bg-pine-dark text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 ${RING}`;
const PLAIN_BUTTON = `min-h-[44px] px-4 py-2 rounded-lg border border-pine/40 bg-white hover:bg-pine-light text-pine text-sm font-semibold transition-colors disabled:opacity-60 ${RING}`;

const roleText = (role) => (role === "manager" ? "Manager" : "Staff");

function personHtml(person, myId) {
    const name = escapeHtml(person.name);
    const action = person.active ? "Turn Off Access" : "Turn On Access";
    const control = person.id === myId
        ? `<span class="desk-pill">You</span>`
        : person.role === "manager" ? "" // only the project owner can change a manager's access
        : `<button type="button" data-user="${escapeHtml(person.id)}" class="${person.active ? "access-off" : "access-on"}">${action}<span class="sr-only"> for ${name}</span></button>`;
    return `
        <li class="flex flex-wrap items-center gap-x-3 gap-y-3 py-4">
            <span aria-hidden="true" class="desk-avatar ${person.active ? "" : "opacity-50"}">${escapeHtml(initials(person.name))}</span>
            <div class="min-w-0 flex-1 basis-[200px]">
                <p class="text-base font-semibold text-ink break-words">${name}</p>
                <p class="text-sm text-stone-600 break-all">${escapeHtml(person.email)}</p>
                <p class="mt-1.5 flex flex-wrap gap-1.5"><span class="desk-pill">${roleText(person.role)}</span><span class="desk-pill ${person.active ? "is-on" : "is-off"}">${person.active ? "Access On" : "Access Off"}</span></p>
            </div>
            ${control}
        </li>`;
}

const field = (name, label, attributes, help = "") => `
    <div>
        <label for="staff-${name}" class="${LABEL_CLASS}">${label}</label>
        <input id="staff-${name}" name="${name}" ${attributes} ${help ? `aria-describedby="staff-${name}-help"` : ""} class="${FIELD_CLASS}" />
        ${help ? `<p id="staff-${name}-help" class="mt-1 text-sm text-stone-600">${help}</p>` : ""}
    </div>`;

const pageHtml = () => `
    <div class="flex items-center gap-3"><span class="desk-icon">${ICONS.people}</span><h2 class="font-serif font-bold text-lg sm:text-xl leading-tight text-ink">Staff Accounts</h2></div>
    <p data-list-msg role="status" class="empty:hidden text-sm font-semibold"></p>
    <ul data-list class="divide-y divide-stoneborder/70"><li class="py-3 text-sm text-stone-600">Loading...</li></ul>
    <details data-add class="border-t border-stoneborder/70 pt-2">
        <summary class="cursor-pointer min-h-[44px] py-2.5 text-sm font-semibold text-pine rounded ${RING}">Add a Staff Account</summary>
        <form novalidate class="max-w-md space-y-4 pt-2">
            ${field("name", "Name", `type="text" autocomplete="off" maxlength="80"`)}
            ${field("email", "Email", `type="email" autocomplete="off" maxlength="254"`)}
            ${field("password", "Temporary Password", `type="password" autocomplete="new-password" maxlength="${MAX_PASSWORD}"`,
                `At least ${MIN_PASSWORD} characters. Share it privately, in person or by phone. Ask them to change it after they sign in.`)}
            <p data-add-msg role="alert" class="empty:hidden text-sm font-semibold text-[#B92B2B]"></p>
            <button type="submit" class="${MAIN_BUTTON}">Add Account</button>
        </form>
    </details>`;

// The first problem in the form, as [field name, message], or null
function findProblem({ name, email, password }) {
    if (!name) return ["name", "Type the person's name."];
    if (!/^\S+@\S+\.\S+$/.test(email)) return ["email", "Type a full email address, like ana@example.com."];
    if (password.length < MIN_PASSWORD) return ["password", `The temporary password needs at least ${MIN_PASSWORD} characters.`];
    return null;
}

// confirm(title, text, button) asks first and resolves to true or false.
// onSignedOut() is called when the session has ended.
export function createStaffAccounts(box, { facility, myId, confirm, onSignedOut }) {
    let staff = [];
    box.innerHTML = pageHtml();
    const list = box.querySelector("[data-list]");
    const form = box.querySelector("form");

    function showMessage(text, good) {
        const message = box.querySelector("[data-list-msg]");
        message.className = `empty:hidden text-sm font-semibold ${good ? "text-[#1E7E3E]" : "text-[#B92B2B]"}`;
        message.textContent = text;
    }

    // Sign-in is the only place to go when the session has ended
    function showProblem(error, show) {
        if (!box.isConnected) return;
        if (error.status === 401) onSignedOut();
        else show(error.message);
    }

    // Returns false when the list could not be read, so an old list is never shown as new
    async function load() {
        try {
            staff = await getStaff(facility);
        } catch (error) {
            list.innerHTML = `<li class="py-3"><button type="button" data-retry class="${PLAIN_BUTTON}">Load staff accounts again</button></li>`;
            showProblem(error, (text) => showMessage(text, false));
            return false;
        }
        list.innerHTML = staff.map((person) => personHtml(person, myId)).join("");
        return true;
    }

    async function toggle(button) {
        const person = staff.find((p) => String(p.id) === button.dataset.user);
        const active = !person.active;
        const agreed = active
            ? await confirm("Turn On Access?", `${person.name} will be able to sign in and change statuses here.`, "Turn On Access")
            : await confirm("Turn Off Access?", `${person.name} will not be able to use this desk. You can turn it on again later.`, "Turn Off Access");
        if (!agreed) return;
        button.disabled = true;
        showMessage("", true);
        try {
            await setStaffActive(facility, person.id, active);
        } catch (error) {
            button.disabled = false;
            return showProblem(error, (text) => showMessage(text, false));
        }
        if (await load()) showMessage(`Access is ${active ? "on" : "off"} for ${person.name}.`, true);
        // The list was drawn again, so the button that had focus is gone
        list.querySelector(`[data-user="${CSS.escape(String(person.id))}"]`)?.focus();
    }

    function showFormProblem(name, text) {
        ["name", "email", "password"].forEach((key) => form.elements[key].setAttribute("aria-invalid", String(key === name)));
        form.querySelector("[data-add-msg]").textContent = text;
        if (name) form.elements[name].focus();
    }

    async function add() {
        const person = {
            name: form.elements.name.value.trim(),
            email: form.elements.email.value.trim(),
            password: form.elements.password.value,
        };
        const problem = findProblem(person);
        if (problem) return showFormProblem(...problem);
        showFormProblem(null, "");
        const button = form.querySelector("button");
        button.disabled = true;
        try {
            await addStaff({ facility, ...person });
        } catch (error) {
            return showProblem(error, (text) => showFormProblem(null, text));
        } finally {
            button.disabled = false;
        }
        form.reset();
        box.querySelector("[data-add]").open = false;
        box.querySelector("summary").focus();
        if (await load()) {
            // The server does not say if the email already had an account, so this covers both
            showMessage(`Added ${person.name}. Give them the temporary password privately. If they already have an OroCare account, they sign in with their own password instead.`, true);
        }
    }

    list.addEventListener("click", (e) => {
        if (e.target.closest("[data-retry]")) {
            showMessage("", true);
            load();
        }
        const button = e.target.closest("[data-user]");
        if (button) toggle(button);
    });
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!form.querySelector("button").disabled) add();
    });
    load();
}
