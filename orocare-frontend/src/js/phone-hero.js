// Phones only: the name tag over the pin that is up now, with how many services are available there.
// city-map.js says which pin is up. On wider screens the map draws the name itself.
import { escapeHtml } from "./escape-html.js";

const TAG_GAP = 50; // px from the foot of a pin to the bottom of its tag

// Full enough to recognise, because few people know the codes (JRBGH, NMMC). The rest use their short name.
const PLAIN_NAMES = {
    jrbgh: "J.R. Borja",
    nmmc: "Northern Mindanao",
    "cdo-cho": "City Health Office",
    "carmen-bhc": "Carmen Health Center",
    madonna: "Madonna and Child",
    cumc: "Capitol University",
};

// getPlace(id) gives { name, level }, where level is HTML. Returns a function that redraws the tag after a new status.
export function bindPinTag(hero, getPlace) {
    const tag = hero.querySelector("#pin-tag");
    let id = null;
    let shown = "";

    const draw = () => {
        const pin = hero.querySelector(".city-pin.is-up");
        const place = id && getPlace(id);
        if (!pin || !place) return;
        const { left, top } = pin.style;
        const key = [id, left, top, hero.clientWidth, place.level].join();
        if (key === shown) return;
        shown = key;
        tag.innerHTML = `${escapeHtml(PLAIN_NAMES[id] || place.name)}${place.level}`;
        const half = tag.offsetWidth / 2 + 10; // keeps the whole tag on the screen
        tag.style.left = `${Math.min(hero.clientWidth - half, Math.max(half, parseFloat(left)))}px`;
        tag.style.top = `${parseFloat(top) - TAG_GAP}px`;
        tag.classList.toggle("pr-3.5", !place.level);
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        tag.getAnimations().forEach((old) => old.cancel());
        tag.animate(
            [{ opacity: 0, transform: "translate(-50%, -80%)" }, { opacity: 1, transform: "translate(-50%, -100%)" }],
            { duration: 350, delay: 150, easing: "ease-out", fill: "backwards" }
        );
    };

    hero.addEventListener("mapplace", (e) => {
        id = e.detail;
        requestAnimationFrame(draw); // the pins are in their new place by then
    });
    return draw;
}
