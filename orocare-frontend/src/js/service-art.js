// Flat pictures for the services, all drawn by the same rules:
// 96x96 canvas with a free edge of about 8, light from the top left, so the right side of each thing is darker.
// Greens do the work. Orange is only the one detail that names the service.
const PINE = "#0E5A47", DEEP = "#0A4537", MINT = "#5CCB9F", LEAF = "#3DAF84", PALE = "#C5EBDB", CREAM = "#FFF8EE", SAND = "#EBDCC6";
const ORO = "#F0802B", RUST = "#CF6212", SKIN = "#DDA077", TAN = "#C58358", HAIR = "#2A2F3D", FUR = "#C99464", FURDARK = "#AD7647";

const ART = {
    // Doctor in scrubs with a stethoscope
    consultation: `
        <path fill="${HAIR}" d="M27 33C26 17 35 8 48 8c14 0 22 10 21 25-.5 8-2 13-5 17H32c-3-4-4.600-10-5-17z" />
        <path fill="${MINT}" d="M10 88c0-18 9-26 27-30h22c18 4 27 12 27 30z" />
        <path fill="${LEAF}" d="M59 58c18 4 27 12 27 30H66c1-12-1-21-7-30z" />
        <path fill="${TAN}" d="M40 46h16v12c0 6-4 11-8 13-4-2-8-7-8-13z" />
        <path fill="${SKIN}" d="M32 31c0-9 6-14 16-14s16 5 16 14c0 13-7 22-16 22s-16-9-16-22z" />
        <path fill="${HAIR}" d="M30 34c0-12 7-19 18-19 12 0 19 7 18 19-3-3-5-7-6-11-7 4-17 5-24 4-2 2-4 4-6 7z" />
        <path stroke="${HAIR}" stroke-width="3" d="M42 35v1M54 35v1" />
        <path stroke="${RUST}" stroke-width="2.200" d="M44 43.500c2.500 2 5.500 2 8 0" />
        <path stroke="${PINE}" stroke-width="3.600" d="M35 59c0 10 5 16 13 16s13-6 13-16M48 75c0 6 4 8 9 6" />
        <circle fill="${ORO}" cx="62" cy="79" r="5.500" /><circle fill="${CREAM}" cx="62" cy="79" r="2" />`,
    // Medicine bottle with a capsule and a tablet in front
    refill: `
        <path fill="${PINE}" d="M20 34c0-5 3-7 6-9h30c3 2 6 4 6 9v44a8 8 0 0 1-8 8H28a8 8 0 0 1-8-8z" />
        <path fill="${DEEP}" d="M52 25h4c3 2 6 4 6 9v44a8 8 0 0 1-8 8h-6c3-2 4-5 4-8z" />
        <rect fill="${MINT}" x="22" y="9" width="38" height="14" rx="4" />
        <path stroke="${LEAF}" stroke-width="2.500" d="M31 13v6M39 13v6M47 13v6M54 13v6" />
        <path fill="${CREAM}" d="M20 41h42v29H20z" /><path fill="${SAND}" d="M52 41h10v29H52z" />
        <path stroke="${LEAF}" stroke-width="3.200" d="M28 50h17M28 58h10" />
        <g transform="rotate(-38 68 70)"><rect fill="${ORO}" x="48" y="61" width="40" height="19" rx="9.500" /><path fill="${CREAM}" d="M68 61h10.500a9.500 9.500 0 0 1 0 19H68z" /><path fill="${SAND}" d="M68 74h18.500a9.500 9.500 0 0 1-8 6H68z" /><path fill="${RUST}" d="M49.500 74H68v6H57.500a9.500 9.500 0 0 1-8-6z" /></g>`,
    // Microscope
    lab: `
        <path stroke="${PINE}" stroke-width="8" d="M56 31c15 4 21 16 18 28-2 8-7 14-15 18" />
        <path fill="${DEEP}" d="M18 84c0-5 3-8 8-8h46c5 0 8 3 8 8 0 2-1 3-3 3H21c-2 0-3-1-3-3z" />
        <rect fill="${MINT}" x="21" y="62" width="47" height="6.500" rx="3.200" />
        <path fill="${LEAF}" d="M36 68h8v9h-8z" />
        <path fill="${ORO}" d="M30 58.500h14a2 2 0 0 1 0 3.500H30a2 2 0 0 1 0-3.500z" />
        <g transform="rotate(24 46 32)"><rect fill="${PINE}" x="40" y="5" width="13" height="9" rx="2.500" /><rect fill="${MINT}" x="37" y="13" width="19" height="29" rx="4" /><path fill="${LEAF}" d="M49 13h3a4 4 0 0 1 4 4v21a4 4 0 0 1-4 4h-3z" /><path fill="${PINE}" d="M40 42h13l-2 10h-9z" /><path fill="${CREAM}" d="M41 18h3v16h-3z" /></g>
        <circle fill="${CREAM}" cx="70" cy="50" r="4.500" />`,
    // Signed paper with a seal
    medcert: `
        <g transform="rotate(-5 44 48)">
            <path fill="${PALE}" d="M22 13h42a5 5 0 0 1 5 5v62a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5V18a5 5 0 0 1 5-5z" />
        </g>
        <path fill="${CREAM}" stroke="${SAND}" stroke-width="1.500" d="M24 9h31l17 17v53a5 5 0 0 1-5 5H24a5 5 0 0 1-5-5V14a5 5 0 0 1 5-5z" />
        <path fill="${SAND}" d="M55 9l17 17H59a4 4 0 0 1-4-4z" />
        <path fill="${MINT}" d="M34 18h6v5h5v6h-5v5h-6v-5h-5v-6h5z" />
        <path stroke="${PALE}" stroke-width="4" d="M30 44h32M30 53h24" />
        <path stroke="${PINE}" stroke-width="2.600" d="M29 71c3-7 6-8 6-4s-3 6 0 5 4-6 6-5 0 5 3 4l4-2" />
        <path fill="${RUST}" d="M60 70h16v19l-8-5-8 5z" />
        <path fill="${ORO}" d="M68 51l4 3 5-.5 2 4.500 4.500 2-.5 5 3 4-3 4 .5 5-4.500 2-2 4.500-5-.5-4 3-4-3-5 .5-2-4.500-4.500-2 .5-5-3-4 3-4-.5-5 4.500-2 2-4.500 5 .5z" transform="translate(6.800 6.900) scale(.9)" />
        <path stroke="${CREAM}" stroke-width="3.400" d="M62.500 69.500l4 4 7.500-8" />`,
    // Teddy bear with a plaster, next to a syringe
    vaccination: `
        <circle fill="${FURDARK}" cx="19" cy="31" r="10" /><circle fill="${FURDARK}" cx="55" cy="31" r="10" /><circle fill="${SAND}" cx="19.500" cy="32" r="5" /><circle fill="${SAND}" cx="54.500" cy="32" r="5" />
        <path fill="${MINT}" d="M14 88c0-13 9-21 23-21s23 8 23 21z" /><path fill="${LEAF}" d="M46 68c9 3 14 10 14 20H47c1-8 1-14-1-20z" />
        <path fill="${FUR}" d="M10 49c0-15 11-25 27-25s27 10 27 25-11 24-27 24-27-9-27-24z" />
        <ellipse fill="${CREAM}" cx="37" cy="58" rx="12" ry="9.500" />
        <path fill="${HAIR}" d="M32.500 52h9c1 0 1.500 1 1 2-1 2-3 3.500-5.500 3.500S32.500 56 31.500 54c-.5-1 0-2 1-2z" /><path stroke="${HAIR}" stroke-width="2.200" d="M37 57v3.500" />
        <path stroke="${HAIR}" stroke-width="4.600" d="M25 46v.5M49 46v.5" />
        <g transform="rotate(-24 27 34)"><rect fill="${ORO}" x="17" y="30" width="20" height="8.500" rx="4.200" /><rect fill="${CREAM}" x="23.500" y="30" width="7" height="8.500" /></g>
        <g transform="translate(77 46) rotate(12)"><path stroke="${PINE}" stroke-width="3.400" d="M-7-34H7M0-34v10M0 24v12" /><path stroke="${PINE}" stroke-width="4" d="M-10-22h20" /><path fill="${PALE}" d="M-7-20H7v34a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4z" /><path fill="${LEAF}" d="M-7-4H7v18a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4z" /><path fill="${PINE}" d="M-3 18h6v7h-6z" /><path stroke="${PINE}" stroke-width="2" d="M2-13h5M2-5h5M2 3h5" /></g>`,
    // Mother holding her belly
    prenatal: `
        <circle fill="${HAIR}" cx="29" cy="19" r="7.500" />
        <path fill="${TAN}" d="M38 29h11v14H38z" />
        <path fill="${PINE}" d="M35 39c4 3 11 3 15 0 7 2 10 8 11 14 9 1 16 7 16 16 0 8-5 14-12 15.500V88H25c0-10 3-17 2-27-2-11 0-19 8-22z" />
        <path fill="${DEEP}" d="M61 53c9 1 16 7 16 16 0 8-5 14-12 15.500V88H52c14-6 18-20 9-35z" />
        <path fill="${SKIN}" d="M35 20c0-7 5-11 11-11s11 4 11 11c0 9-4 15-11 15s-11-6-11-15z" />
        <path fill="${HAIR}" d="M31 25c-1-12 5-19 15-19 7 0 12 4 12 11-6 1-12-1-15-4-1 6-3 9-6 12 0 3-1 5-2 6-2-1-4-3-4-6z" />
        <path stroke="${HAIR}" stroke-width="2.600" d="M52 22v.8" />
        <path stroke="${SKIN}" stroke-width="7" d="M35 48c-3 11-1 20 6 24 5 2 11 2 16 0" />
        <path stroke="${MINT}" stroke-width="9" d="M35.500 46c-1.500 5-2 9-1.500 13" />
        <path fill="${ORO}" d="M65 70c-5-3.500-7-6-7-9a4 4 0 0 1 7-2.300 4 4 0 0 1 7 2.300c0 3-2 5.500-7 9z" />`,
    // Tooth and toothbrush
    dental: `
        <path fill="${PALE}" d="M33 14c-14 0-21 9-21 22 0 10 4 15 6 25 2 11 3 25 11 25 9 0 7-23 15-23s6 23 15 23c8 0 9-14 11-25 2-10 6-15 6-25 0-13-7-22-21-22-5 0-7 3-11 3s-6-3-11-3z" />
        <path fill="${MINT}" d="M55 14c14 0 21 9 21 22 0 10-4 15-6 25-2 11-3 25-11 25-4 0-6-5-7-11 8-6 12-20 13-34 .7-12-3-22-10-27z" />
        <path stroke="${CREAM}" stroke-width="5" d="M22 38c-.5-8 3-13 9-14.500" />
        <g transform="rotate(38 62 52)"><rect fill="${PINE}" x="57.500" y="6" width="10" height="84" rx="5" /><path fill="${CREAM}" d="M46 11h11.500v24H46a2 2 0 0 1-2-2V13a2 2 0 0 1 2-2z" /><path stroke="${SAND}" stroke-width="1.800" d="M45 17h11M45 23h11M45 29h11" /><path fill="${ORO}" d="M57.500 52h10v18h-10z" /></g>`,
    // Clinic with a tree
    all: `
        <ellipse fill="${PALE}" cx="48" cy="86" rx="41" ry="4" />
        <path fill="${PALE}" d="M46 40h32a3 3 0 0 1 3 3v43H46z" /><path fill="${MINT}" d="M46 37h34a3 3 0 0 1 3 3v5H46z" />
        <path fill="${PINE}" d="M22 16a4 4 0 0 1 4-4h28a4 4 0 0 1 4 4v70H22z" /><path fill="${DEEP}" d="M50 12h4a4 4 0 0 1 4 4v70h-8z" />
        <path fill="${ORO}" d="M36.500 19h7v6h6v7h-6v6h-7v-6h-6v-7h6z" />
        <path fill="${CREAM}" d="M29 46h8v8h-8zM43 46h8v8h-8zM64 52h11v9H64zM64 68h11v9H64z" />
        <path fill="${MINT}" d="M31 65a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v21H31z" /><path stroke="${PINE}" stroke-width="2" d="M40 63v23" />
        <path stroke="${FURDARK}" stroke-width="3.600" d="M13 72v14" /><path fill="${LEAF}" d="M13 48c6 0 9 6 9 14s-4 13-9 13-9-5-9-13 3-14 9-14z" />`,
    // Four shapes. The orange one has a plus, or an up arrow once the row is open.
    more: `
        <rect fill="${PINE}" x="11" y="11" width="34" height="34" rx="9" /><path fill="${CREAM}" d="M25 19h6v6h6v6h-6v6h-6v-6h-6v-6h6z" />
        <circle fill="${MINT}" cx="68" cy="28" r="17" /><path stroke="${PINE}" stroke-width="3.600" d="M57 29h6l3.500-7 5 13 3-6h5" />
        <path fill="${PALE}" d="M28 50c9 9 16 15 16 22a16 16 0 0 1-32 0c0-7 7-13 16-22z" /><path stroke="${LEAF}" stroke-width="3.600" d="M20 72c0 5 3 8 7 9" />
        <rect fill="${ORO}" x="51" y="51" width="34" height="34" rx="9" />
        <path class="group-aria-expanded:hidden" stroke="${CREAM}" stroke-width="4.500" d="M68 60v16M60 68h16" />
        <path class="hidden group-aria-expanded:inline" stroke="${CREAM}" stroke-width="4.500" d="M60 72l8-8 8 8" />`,
};

export function serviceArt(key) {
    return `<svg aria-hidden="true" viewBox="0 0 96 96" fill="none" stroke-linecap="round" stroke-linejoin="round" class="w-[52px] h-[52px] sm:w-16 sm:h-16 shrink-0">${ART[key]}</svg>`;
}
