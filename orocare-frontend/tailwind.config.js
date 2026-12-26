/** @type {import('tailwindcss').Config} */
export default {
    content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx,html}"],
    theme: {
        extend: {
        fontFamily: {
            serif: ['"Outfit"', "system-ui", "sans-serif"], // headings
            sans: ['"Figtree"', "system-ui", "sans-serif"],
            brand: ['"Outfit"', "system-ui", "sans-serif"], // logo name
            // Same typeface, but digits line up in columns
            mono: [['"Figtree"', "system-ui", "sans-serif"], { fontFeatureSettings: '"tnum"' }],
        },
        colors: {
            paper: "#F3FAF7",
            surface: "#FFFFFF",
            ink: "#1B2A41",
            brand: {
            DEFAULT: "#5CCB9F", // Spring mint: too light for text on white
            dark: "#0E5A47", // logo name
            },
            pine: {
            DEFAULT: "#0E5A47",
            dark: "#0C2A22",
            light: "#DCF4EA",
            },
            oro: {
            DEFAULT: "#F0802B", // graphics and accents only
            dark: "#C2410C", // use behind white text or for orange text
            light: "#FDEEE0",
            },
            stoneborder: "#CFE3DB",
        },
        },
    },
    plugins: [],
};