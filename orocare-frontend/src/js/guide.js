// Phones only: "How to use OroCare", a row of cards to swipe. A card opens a short explanation from the bottom of the screen.
// The pictures are pieces of OroCare itself and photos of the real places.
import { finderText } from "./finder-text.js";
import { bringFor, crowdLabel, serviceLabel } from "./patientView.js";

const BRING_ORDER = ["consultation", "refill", "lab", "medcert", "vaccination", "prenatal", "dental"];

// Bisaya and Filipino are drafts for a native speaker to check.
const TEXT = {
    en: {
        title: "How to use OroCare", previous: "Previous card", next: "Next card", more: "Show me how", close: "Close",
        choose: "Choose a service", browse: "Browse places", opens: "Opens", cutoff: "Cutoff",
        cards: {
            line: { title: "See the line", text: "Check how busy a place is before you leave home.", how: "Staff at each place update this during the day." },
            cutoff: { title: "Know the cutoff", text: "See when each place stops taking walk-ins.", how: "Places stop taking walk-ins before they close. Arrive before the time shown." },
            compare: { title: "Compare places", text: "Put two places side by side and pick one.", how: "In the list of places, tap Compare on two of them. Then tap Compare at the bottom of the screen." },
            bring: { title: "What to bring", text: "Get the list of papers for your visit." },
        },
        levels: ["Good time to go", "Expect to wait", "Try another place"],
    },
    bis: {
        title: "Unsaon paggamit ang OroCare", previous: "Miaging kard", next: "Sunod nga kard", more: "Ipakita kung unsaon", close: "Isira",
        choose: "Pili og serbisyo", browse: "Tan-awa ang mga lugar", opens: "Abli", cutoff: "Cutoff",
        cards: {
            line: { title: "Tan-awa ang linya", text: "Susiha kung unsa ka busy ang lugar sa dili pa ka molakaw.", how: "Ang mga staff sa matag lugar ang mag-update ani sulod sa adlaw." },
            cutoff: { title: "Hibaloi ang cutoff", text: "Tan-awa kung kanus-a mohunong ang walk-in sa matag lugar.", how: "Mohunong ang walk-in sa dili pa mosira ang lugar. Abot sa dili pa ang oras nga gipakita." },
            compare: { title: "Itandi ang mga lugar", text: "Itapad ang duha ka lugar ug pili og usa.", how: "Sa lista sa mga lugar, pinduta ang Itandi sa duha niini. Unya pinduta ang Itandi sa ubos sa screen." },
            bring: { title: "Unsay dad-on", text: "Tan-awa ang lista sa mga papeles para sa imong bisita." },
        },
        levels: ["Maayo nga moadto", "Lagmit maghulat", "Sulayi ang laing lugar"],
    },
    fil: {
        title: "Paano gamitin ang OroCare", previous: "Nakaraang card", next: "Susunod na card", more: "Ipakita kung paano", close: "Isara",
        choose: "Pumili ng serbisyo", browse: "Tingnan ang mga lugar", opens: "Bukas", cutoff: "Cutoff",
        cards: {
            line: { title: "Tingnan ang pila", text: "Alamin kung gaano ka-busy ang lugar bago ka umalis.", how: "Ang staff ng bawat lugar ang nag-a-update nito sa buong araw." },
            cutoff: { title: "Alamin ang cutoff", text: "Tingnan kung kailan tumitigil ang walk-in sa bawat lugar.", how: "Tumitigil ang walk-in bago magsara ang lugar. Dumating bago ang oras na nakalagay." },
            compare: { title: "Ikumpara ang mga lugar", text: "Pagtabihin ang dalawang lugar at pumili ng isa.", how: "Sa listahan ng mga lugar, pindutin ang Ikumpara sa dalawa. Pagkatapos, pindutin ang Ikumpara sa ibaba ng screen." },
            bring: { title: "Mga dadalhin", text: "Tingnan ang listahan ng mga papeles para sa iyong pagbisita." },
        },
        levels: ["Magandang pumunta", "Asahang maghintay", "Subukan ang ibang lugar"],
    },
};

const textFor = (lang) => TEXT[lang] || TEXT.en;

const LEVELS = ["Not Busy", "Busy", "Very Busy"];
const meter = (i, lang) => `<span class="crowd crowd-${i + 1}"><i aria-hidden="true"><span></span><span></span><span></span></i><span>${crowdLabel(LEVELS[i], lang)}</span></span>`;
const SAMPLE_TIME = "4:00";

const PICTURES = {
    line: (lang) => `<span class="show show-line">${LEVELS.map((_, i) => `<span class="show-row">${meter(i, lang)}</span>`).join("")}</span>`,
    cutoff: (lang) => `<span class="show show-time"><span>${finderText(lang).walkIn}</span><b>${SAMPLE_TIME} <small>PM</small></b><span class="show-bar"><i></i></span><span class="show-ends"><span>${textFor(lang).opens}</span><span>${textFor(lang).cutoff}</span></span></span>`,
    compare: () => `<span class="show show-two"><span><img src="/images/jrbgh.webp" alt="" loading="lazy" /><em>J.R. Borja</em></span><span><img src="/images/maria-reyna.jpg" alt="" loading="lazy" /><em>Maria Reyna</em></span></span>`,
    bring: (lang) => `<span class="show show-list">${bringFor("medcert", lang).items.slice(0, 1).concat(bringFor("consultation", lang).items.slice(1, 2), bringFor("refill", lang).items.slice(0, 1)).map((item, i) => `<span class="show-tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="${i < 2 ? "is-on" : ""}">${i < 2 ? '<path d="M6 12.5l4 4 8-9" />' : ""}</svg><span class="truncate">${item}</span></span>`).join("")}</span>`,
};

// What a card says once it is open. go: where its button leads.
const SHEETS = {
    line: { go: "finder", body: (lang) => `<ul class="mt-2 divide-y divide-stoneborder">${LEVELS.map((_, i) => `<li class="flex items-center justify-between gap-3 py-2.5">${meter(i, lang)}<span class="text-right text-[15px] text-stone-600">${textFor(lang).levels[i]}</span></li>`).join("")}</ul>` },
    cutoff: { go: "finder", body: (lang) => `<p class="mt-3 flex flex-wrap items-baseline gap-x-2 rounded-xl bg-paper px-4 py-3">${finderText(lang).walkIn} <b class="font-serif text-xl font-semibold tabular-nums">${SAMPLE_TIME} PM</b></p>` },
    compare: { go: "results", body: () => "" },
    bring: {
        body: (lang) => `${BRING_ORDER.map((key) => `<details class="border-b border-stoneborder"><summary class="guide-row">${serviceLabel(key, lang)}</summary><ul class="list-disc pb-3 pl-5">${bringFor(key, lang).items.map((item) => `<li>${item}</li>`).join("")}</ul></details>`).join("")}<p class="mt-3 text-[15px] text-stone-600">${bringFor("consultation", lang).confirm}</p>`,
    },
};
const KEYS = Object.keys(SHEETS);

const arrow = (step, label, path) => `<button type="button" data-swipe="${step}" aria-label="${label}" class="swipe-arrow"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5"><path d="${path}" /></svg></button>`;

export function buildGuide(lang) {
    const x = textFor(lang);
    return `
        <section id="guide" aria-labelledby="guide-title" class="guide">
            <div class="wrap mb-4 flex items-center gap-2">
                <h2 id="guide-title" class="mr-auto text-2xl font-semibold leading-tight text-pine">${x.title}</h2>
                ${arrow(-1, x.previous, "M15 5l-7 7 7 7")}
                ${arrow(1, x.next, "M9 5l7 7-7 7")}
            </div>
            <ul class="swipe">${KEYS.map((key) => `
                <li>
                    <button type="button" data-guide="${key}" aria-haspopup="dialog" class="swipe-card">
                        <span aria-hidden="true">${PICTURES[key](lang)}</span>
                        <span class="block p-4">
                            <span class="block font-serif text-xl font-semibold leading-tight text-pine">${x.cards[key].title}</span>
                            <span class="mt-1 block leading-snug text-stone-600">${x.cards[key].text}</span>
                            <span class="mt-3 block font-semibold text-pine underline underline-offset-4">${x.more}</span>
                        </span>
                    </button>
                </li>`).join("")}
            </ul>
            <div class="swipe-dots" aria-hidden="true">${KEYS.map(() => "<i></i>").join("")}</div>
            <dialog id="guide-sheet" aria-labelledby="guide-sheet-title" class="guide-sheet"></dialog>
        </section>`;
}

function sheetHtml(key, lang) {
    const x = textFor(lang);
    const { go, body } = SHEETS[key];
    const { title, how } = x.cards[key];
    return `
        <div class="p-5 pb-7">
            <div class="mb-3 flex items-center gap-3">
                <h2 id="guide-sheet-title" tabindex="-1" class="mr-auto text-2xl font-semibold leading-tight text-pine focus:outline-none">${title}</h2>
                <button type="button" data-close class="btn-quiet">${x.close}</button>
            </div>
            ${how ? `<p>${how}</p>` : ""}
            ${body(lang)}
            ${go ? `<button type="button" data-go="${go}" class="btn btn-main mt-5 min-h-[48px] w-full">${go === "finder" ? x.choose : x.browse}</button>` : ""}
        </div>`;
}

// Call once after each time buildGuide's HTML is put on the page. onGo("finder" or "results") moves the page there.
export function bindGuide(container, lang, onGo) {
    const guide = container.querySelector("#guide");
    const dialog = guide.querySelector("#guide-sheet");
    const row = guide.querySelector(".swipe");
    const [back, forward] = guide.querySelectorAll("[data-swipe]");
    const dots = [...guide.querySelectorAll(".swipe-dots i")];
    const stepSize = () => row.children[1].offsetLeft - row.children[0].offsetLeft;

    const update = () => {
        if (!row.clientWidth) return; // hidden on wider screens
        const isEnd = row.scrollLeft >= row.scrollWidth - row.clientWidth - 4;
        const at = isEnd ? dots.length - 1 : Math.round(row.scrollLeft / stepSize());
        dots.forEach((dot, i) => dot.classList.toggle("is-on", i === at));
        back.setAttribute("aria-disabled", String(row.scrollLeft < 4));
        forward.setAttribute("aria-disabled", String(isEnd));
    };
    row.addEventListener("scroll", update, { passive: true });
    new ResizeObserver(update).observe(row);

    guide.addEventListener("click", (e) => {
        const swipe = e.target.closest("[data-swipe]");
        if (swipe) {
            const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            return row.scrollBy({ left: Number(swipe.dataset.swipe) * stepSize(), behavior: isCalm ? "auto" : "smooth" });
        }
        const card = e.target.closest("[data-guide]");
        if (card) {
            card.focus({ preventScroll: true }); // Safari does not focus a button that is tapped
            dialog.innerHTML = sheetHtml(card.dataset.guide, lang);
            dialog.showModal();
            dialog.scrollTop = 0;
            return dialog.querySelector("h2").focus({ preventScroll: true });
        }
        const go = e.target.closest("[data-go]")?.dataset.go;
        if (go || e.target === dialog || e.target.closest("[data-close]")) dialog.close();
        if (go) onGo(go);
    });
}
