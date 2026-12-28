// The names of the services and the colored crowd level label, shared by the desk and the shift handoff
import { escapeHtml } from "./escape-html.js";

const SERVICE_LABELS = {
    consultation: "General Consultation",
    prenatal: "Prenatal Care",
    vaccination: "Child Vaccination",
    dental: "Dental",
    refill: "Medicine Refill",
    lab: "Lab Tests",
    medcert: "Medical Certificate",
};

export const serviceLabel = (key) => SERVICE_LABELS[key] ?? key;

export function crowdBadge(crowd, t, compact = false) {
    const styles = {
        "Not Busy": "bg-[#17734A] text-white",
        Busy: "bg-[#8F5200] text-white",
        "Very Busy": "bg-[#B3261E] text-white",
        Unknown: "bg-stone-200 text-stone-700",
    };
    const label = t.badges[crowd] || crowd;
    const sizeCls = compact
        ? "px-2 py-0.5 text-xs tracking-wide"
        : "px-3 py-1 text-xs tracking-wider";
    return `<span class="inline-flex items-center shrink-0 rounded-full font-bold whitespace-nowrap ${sizeCls} ${styles[crowd] || styles.Unknown}">${escapeHtml(label)}</span>`;
}
