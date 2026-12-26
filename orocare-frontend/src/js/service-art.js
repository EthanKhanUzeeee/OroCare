// Line drawings for the service tiles, all drawn by the same rules:
// 64x64 canvas, 2.5 outline with rounded ends, artwork inside about 52x52.
// Pale mint fills sit low and to the right of their outline. One orange detail names the service.
const TINT = "fill-[#BFEBD9]";

const ART = {
    // Stethoscope with an orange chest piece
    consultation: `
        <path class="${TINT}" d="M29.5 7.6C33.5 8.5 35 11 35 15c0 9-5 14.5-13 18.5-5-2.5-8.7-5.5-10.8-9.5C22 24 29 17.5 29.5 7.6z" />
        <path class="stroke-pine" d="M16.5 7.5C11 7.5 9 10.5 9 15c0 9 5 14.5 13 18.5C30 29.5 35 24 35 15c0-4.5-2-7.5-7.5-7.5M22 33.5V44a13 13 0 0 0 26 0v-7" />
        <path class="stroke-pine" stroke-width="5" d="M17 7.5h.5M26.5 7.5h.5" />
        <circle class="fill-oro-light stroke-oro" cx="48" cy="28" r="8.5" />
        <circle class="fill-oro" cx="48" cy="28" r="2.5" />`,
    // Pregnant woman from the side, hand on her belly, with a heart
    prenatal: `
        <path class="${TINT}" d="M22 58c1-6 1-11 0-16-1.5-7-1-14 5-16 4-1 7-.5 10 1 .2 1.5 1 2 2.5 2.2C46 30 51 34 51 40s-5.5 10.5-13 11c-.3 2.5.2 4.8 1.5 7z" />
        <path class="stroke-pine" d="M26.5 20.5c-6 1-9.5 5-9.5 12 0 7.5 2.5 10 1.5 16.5-.5 3.5-1.5 6-2 9h23c-1.3-2-1.8-4-1.2-6 .3-.9.9-1.2 1.9-1.3 6.8-.8 11.3-5 11.3-10.7 0-6-5-10-11.5-10.8-1.5-.2-2.3-.7-2.5-2.2-.4-3-2-5.5-5-6.5" />
        <circle class="${TINT} stroke-pine" cx="21" cy="8.5" r="2.8" />
        <circle class="stroke-pine" cx="30" cy="12.5" r="6.5" />
        <path class="stroke-pine" d="M25 29.5c-2 6-1.5 11.5 1.5 13.8l7.5 4" />
        <path class="fill-oro" d="M41.5 46c-3.8-2.5-5.8-4.7-5.8-7.1a3.1 3.1 0 0 1 5.8-1.5 3.1 3.1 0 0 1 5.8 1.5c0 2.4-2 4.6-5.8 7.1z" />`,
    // Slender syringe with a shield for protection
    vaccination: `
        <g transform="rotate(45 32 32)">
            <path class="fill-oro" d="M28.5 25.5h7V35a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5z" />
            <path class="stroke-pine" d="M26 0h12M32 0v10M21 10h22M25 10v27a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V10M25 15.5h5M25 21h5M32 40v21" />
        </g>
        <path class="${TINT}" d="M57.5 42.5V48c0 5-3.3 8.3-8.5 10.3-3-1.2-5-3.8-5-7.3v-5.5l7-3z" />
        <path class="stroke-pine" d="M49 38.5l8.5 3.2V48c0 5-3.3 8.3-8.5 10.3-5.2-2-8.5-5.3-8.5-10.3v-6.3z" />`,
    // Molar with a sparkle
    dental: `
        <path class="${TINT}" d="M25 43c3.5 0 4.4 6 5.6 11.3.9 3.8 5.1 3.8 6.2 0C38.2 49.5 38.4 44 40 39.5c1.5-4 3.5-7 3.5-12 0-5.5-2.5-10.2-8-10.7-1-.1-2 0-3 .2C35 30 26 39 10.5 41c1.2 4 1.5 9 2.7 13.3 1.1 3.8 5.3 3.8 6.2 0C20.6 49 21.5 43 25 43z" />
        <path class="stroke-pine" d="M25 20c-4-2.6-7.5-3.5-10.5-3.2C9 17.3 6.5 22 6.5 27.5c0 5 2 8 3.5 12 1.6 4.5 1.8 10 3.2 14.8 1.1 3.8 5.3 3.8 6.2 0C20.6 49 21.5 43 25 43s4.4 6 5.6 11.3c.9 3.8 5.1 3.8 6.2 0C38.2 49.5 38.4 44 40 39.5c1.5-4 3.5-7 3.5-12 0-5.5-2.5-10.2-8-10.7-3-.3-6.5.6-10.5 3.2z" />
        <path class="stroke-pine" d="M12.5 28.5c0-3.5 1-5.3 3.5-5.7" />
        <path class="fill-oro" d="M51 5c1.2 5.8 2.2 6.8 8 8-5.8 1.2-6.8 2.2-8 8-1.2-5.8-2.2-6.8-8-8 5.8-1.2 6.8-2.2 8-8z" />`,
    // Capsule inside a refill arrow
    refill: `
        <g transform="rotate(-45 32 32)">
            <path class="${TINT}" d="M27.5 32H40v9.5a8 8 0 0 1-8 8c-3 0-4.5-2.5-4.5-6z" />
            <rect class="stroke-pine" x="24" y="14.5" width="16" height="35" rx="8" />
            <path class="stroke-pine" d="M24 32h16" />
        </g>
        <path class="stroke-pine" d="M54.5 40.5A24 24 0 0 1 9.5 40.5M9 50.5v-10h10" />
        <path class="stroke-oro" d="M9.5 23.5A24 24 0 0 1 54.5 23.5M55 13.5v10H45" />`,
    // Two test tubes in a rack, one holding the sample
    lab: `
        <path class="${TINT}" d="M18.5 32H27v10a6 6 0 0 1-6 6c-1.7-1.2-2.5-3-2.5-6z" />
        <path class="fill-oro" d="M40 25h6v17a3 3 0 0 1-6 0z" />
        <path class="stroke-pine" d="M13 8h16M35 8h16M15 8v34a6 6 0 0 0 12 0V8M37 8v34a6 6 0 0 0 12 0V8M15 20H8v37M27 20h10M49 20h7v37M6 57h52" />`,
    // Document with a ribbon seal
    medcert: `
        <path class="${TINT}" d="M14 12h15v7a3 3 0 0 0 3 3h13v5c-8 0-13 6-13 13 0 6 1.5 11 2.5 16H14z" />
        <path class="stroke-pine" d="M33 56H15a5 5 0 0 1-5-5V12a5 5 0 0 1 5-5h18l12 12v8M33 7v9a3 3 0 0 0 3 3h9M18 27h16M18 35h10M18 43h8" />
        <path class="fill-oro-light stroke-oro" d="M41 47v11l5-3 5 3V47" />
        <circle class="fill-oro-light stroke-oro" cx="46" cy="40" r="9" />
        <path class="stroke-oro" d="M42.5 40.5l2.5 2.5 4.5-5" />`,
    // Clinic building with a cross
    all: `
        <path class="${TINT}" d="M22 14h23v42h-6V45H27v11h-5z" />
        <path class="stroke-pine" d="M18 56V12a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v44M18 28h-6a4 4 0 0 0-4 4v24M46 28h6a4 4 0 0 1 4 4v24M6 56h52M26 56V46a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v10M13 37v3M13 46v3M51 37v3M51 46v3" />
        <path class="fill-oro-light stroke-oro" d="M29.5 16h5v5h5v5h-5v5h-5v-5h-5v-5h5z" />`,
    // 2x2 grid. The orange tile has a plus, or an up arrow once the row is open.
    more: `
        <path class="${TINT}" d="M29 14v10a5 5 0 0 1-5 5H13c8.500 0 14.500-6 16-15zM56 14v10a5 5 0 0 1-5 5H40c8.500 0 14.500-6 16-15zM29 41v10a5 5 0 0 1-5 5H13c8.500 0 14.500-6 16-15z" />
        <rect class="stroke-pine" x="8" y="8" width="21" height="21" rx="5" />
        <rect class="stroke-pine" x="35" y="8" width="21" height="21" rx="5" />
        <rect class="stroke-pine" x="8" y="35" width="21" height="21" rx="5" />
        <rect class="fill-oro-light stroke-oro" x="35" y="35" width="21" height="21" rx="5" />
        <path class="stroke-oro group-aria-expanded:hidden" d="M45.500 41v9M41 45.500h9" />
        <path class="hidden stroke-oro group-aria-expanded:inline" d="M41 47.500l4.500-4.500 4.500 4.500" />`,
};

export function serviceArt(key) {
    return `<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-9 h-9 sm:w-11 sm:h-11 shrink-0">${ART[key]}</svg>`;
}
