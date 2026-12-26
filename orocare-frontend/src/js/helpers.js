import { translations } from "../data/translations.js";

export const CROWD_EXPIRY_MIN = 120;

export const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function tr(lang) {
    const dict = translations[lang] || translations.en;
    return (key, vars = {}) => {
        const raw = dict[key] ?? translations.en[key] ?? key;
        return raw.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ""));
    };
}

/* ---------- time ---------- */
export function parseClock(str) {
    const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(str).trim());
    if (!m) return 0;
    let h = Number(m[1]) % 12;
    if (m[3].toUpperCase() === "PM") h += 12;
    return h * 60 + Number(m[2]);
}

export function fmtClock(total) {
    const m = ((Math.round(total) % 1440) + 1440) % 1440;
    const h24 = Math.floor(m / 60);
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(m % 60).padStart(2, "0")} ${h24 < 12 ? "AM" : "PM"}`;
}

export const minutesSince = (ts) => Math.max(0, Math.round((Date.now() - ts) / 60000));

export function agoText(t, mins) {
    if (mins < 1) return t("justNow");
    if (mins < 60) return t("agoMin", { n: mins });
    return t("agoHr", { n: Math.floor(mins / 60) });
}

/* ---------- links ---------- */
export const telHref = (phone) => "tel:" + phone.replace(/[^0-9+]/g, "");
export const mapsUrl = (name) =>
    "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(name + " Cagayan de Oro");

/* ---------- status ----------
   Two layers, as in the proposal:
   1. Is the service running today? (confirmed / scheduled / unavailable, plus closed hours and city notices)
   2. How busy is it? Only trusted for 2 hours after staff report it. */
export function serviceStatus(f, service, state) {
    const s = f.status[service];
    const open = parseClock(f.opens) <= state.clockMin && state.clockMin < parseClock(f.closes);

    if (state.announcement) return { phase: "city", open, rank: 5 };
    if (!open) return { phase: "closed", open, rank: 5 };
    if (s?.state === "unavailable") {
        return { phase: "unavailable", open, note: s.note || "", updatedMin: minutesSince(s.confirmedAt), rank: 5 };
    }
    if (!s || s.state !== "confirmed") return { phase: "scheduled", open, note: s?.note || "", rank: 4 };

    const crowdMin = s.crowd && s.crowdAt ? minutesSince(s.crowdAt) : null;
    const crowdFresh = s.crowd && crowdMin !== null && crowdMin <= CROWD_EXPIRY_MIN;
    const crowd = crowdFresh ? s.crowd : "Unknown";
    return {
        phase: "confirmed", open, crowd, crowdMin,
        crowdExpired: Boolean(s.crowd) && !crowdFresh,
        doctorIn: Boolean(s.doctorIn),
        confirmedMin: minutesSince(s.confirmedAt),
        note: s.note || "",
        rank: { Available: 0, Busy: 1, "Very busy": 2, Unknown: 3 }[crowd]
    };
}

/* Walk-in cutoff check. Arriving at the cutoff is too late. It does not reserve a place. */
export function cutoffCheck(f, state) {
    const arrival = state.clockMin + state.travelMins;
    const cutoff = parseClock(f.cutoff);
    const level = arrival >= cutoff ? "late" : cutoff - arrival <= 30 ? "soon" : "ok";
    return { level, arrival };
}

/* Demo version of the shift handoff. The live app asks Gemini for this order;
   here the same signals are scored with local rules so the demo works offline. */
export function buildHandoff(facility, state) {
    const items = facility.services.map((service, idx) => {
        const s = facility.status[service];
        let score = 0;
        const reasons = [];
        if (!s || s.state === "scheduled") {
            score += 50; reasons.push("Not confirmed yet today.");
        } else if (s.state === "confirmed") {
            const crowdMin = s.crowd && s.crowdAt ? minutesSince(s.crowdAt) : null;
            if (s.crowd && crowdMin > CROWD_EXPIRY_MIN) { score += 35; reasons.push(`Line report is ${Math.floor(crowdMin / 60)} h old and now shows as unknown.`); }
            if (!s.crowd) { score += 25; reasons.push("No line report yet."); }
            if (s.crowd === "Very busy") { score += 15; reasons.push("Marked very busy. Recount the line."); }
            const cMin = minutesSince(s.confirmedAt);
            if (cMin > 60) { score += 10; reasons.push(`Last confirmed ${Math.floor(cMin / 60)} h ago.`); }
        } else if (s.state === "unavailable") {
            const cMin = minutesSince(s.confirmedAt);
            if (cMin > 60) { score += 5; reasons.push("Marked unavailable over an hour ago. Check if that is still true."); }
        }
        if (state.announcement) { score += 5; reasons.push("City notice in effect. Check opening status."); }
        return { service, score, idx, reason: reasons.length ? reasons.join(" ") : "Looks current." };
    });
    return items.sort((a, b) => b.score - a.score || a.idx - b.idx);
}

/* ---------- icons (inline, 16px) ---------- */
const svg = (d, extra = "") =>
    `<svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const icons = {
    check: svg('<path d="M20 6 9 17l-5-5"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    alert: svg('<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17.5v.01"/>'),
    x: svg('<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>'),
    help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17v.01"/>'),
    phone: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
    pin: svg('<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
    doctor: svg('<circle cx="12" cy="8" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    bell: svg('<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7z"/><path d="M10 20a2 2 0 0 0 4 0"/>')
};
