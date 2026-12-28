// A designed dropdown on top of a normal <select>. Safari ignores the size of a normal one.
// The select stays in the form, hidden, and keeps the value, so everything else reads and changes it as usual.
// The html puts it in <div data-menu>, with a <label id="label-{id of the select}">.

const CHEVRON = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" class="menu-chevron"><path d="m6 9 6 6 6-6" /></svg>`;
const CHECK = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="menu-check"><path d="m5 12.500 4.500 4.500L19 7.500" /></svg>`;

// Returns { sync }. Call sync() after code changes the select's value or disabled state.
export function createSelectMenu(select) {
    const box = select.closest("[data-menu]");
    const { id } = select;
    select.hidden = true;
    // data-value gives each choice its color (styles.css)
    select.insertAdjacentHTML("afterend", `
        <button type="button" id="${id}-button" class="menu-button" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-list" aria-labelledby="label-${id} ${id}-value">
            <span class="menu-dot"></span><span id="${id}-value" class="menu-value"></span>${CHEVRON}
        </button>
        <ul id="${id}-list" role="listbox" tabindex="-1" aria-labelledby="label-${id}" class="menu-list" hidden>
            ${[...select.options].map((option, i) => `<li id="${id}-option-${i}" role="option" data-value="${option.value}" class="menu-option"><span class="menu-dot"></span><span class="menu-value">${option.textContent}</span>${CHECK}</li>`).join("")}
        </ul>`);
    const button = box.querySelector(".menu-button");
    const list = box.querySelector(".menu-list");
    const options = [...list.children];
    let active = 0;

    box.querySelector("label")?.setAttribute("for", button.id);
    select.focus = (how) => button.focus(how);
    const isOpen = () => !list.hidden;

    function sync() {
        button.dataset.value = select.value;
        button.querySelector(".menu-value").textContent = select.selectedOptions[0]?.textContent ?? "";
        button.disabled = select.disabled;
        button.classList.toggle("is-invalid", select.getAttribute("aria-invalid") === "true");
        options.forEach((option) => option.setAttribute("aria-selected", String(option.dataset.value === select.value)));
        if (select.disabled) close();
    }

    function setActive(index) {
        active = Math.max(0, Math.min(options.length - 1, index));
        options.forEach((option, i) => option.classList.toggle("is-active", i === active));
        list.setAttribute("aria-activedescendant", options[active].id);
    }

    function open() {
        list.hidden = false;
        button.setAttribute("aria-expanded", "true");
        // Opens upward when there is no room below
        const { top, bottom } = button.getBoundingClientRect();
        list.classList.toggle("is-above", window.innerHeight - bottom < list.offsetHeight + 12 && top > list.offsetHeight + 12);
        setActive(options.findIndex((option) => option.dataset.value === select.value));
        list.focus({ preventScroll: true });
    }

    function close() {
        list.hidden = true;
        button.setAttribute("aria-expanded", "false");
    }

    function closeToButton() {
        close();
        button.focus({ preventScroll: true });
    }

    function choose(index) {
        const { value } = options[index].dataset;
        closeToButton();
        if (value === select.value) return;
        select.value = value;
        sync();
        select.dispatchEvent(new Event("input", { bubbles: true }));
        select.dispatchEvent(new Event("change", { bubbles: true }));
    }

    button.addEventListener("click", () => (isOpen() ? closeToButton() : open()));
    button.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        open();
    });
    // Keeps the focus on the list, so a press on the button does not close it and open it again
    button.addEventListener("mousedown", (e) => isOpen() && e.preventDefault());
    list.addEventListener("focusout", close);
    list.addEventListener("pointermove", (e) => {
        const option = e.target.closest("[role=option]");
        if (option) setActive(options.indexOf(option));
    });
    list.addEventListener("click", (e) => {
        const option = e.target.closest("[role=option]");
        if (option) choose(options.indexOf(option));
    });
    list.addEventListener("keydown", (e) => {
        if (e.key === "Tab") return closeToButton(); // then Tab moves on from the button
        const moves = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: options.length - 1 };
        if (e.key in moves) setActive(moves[e.key]);
        else if (e.key === "Enter" || e.key === " ") choose(active);
        else if (e.key === "Escape") closeToButton();
        else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
            // A letter goes to the next choice that starts with it
            const order = options.map((_, i) => (active + 1 + i) % options.length);
            const found = order.find((i) => options[i].textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()));
            if (found !== undefined) setActive(found);
        } else return;
        e.preventDefault();
    });
    sync();
    return { sync };
}
