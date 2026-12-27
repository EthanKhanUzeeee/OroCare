// "8 minutes ago" in the chosen language. Bisaya and Filipino are drafts for a native speaker to check.
const AGO = {
    en: ["just now", (n) => `${n} ${n === 1 ? "minute" : "minutes"} ago`, (n) => `${n} ${n === 1 ? "hour" : "hours"} ago`],
    bis: ["karon lang", (n) => `${n} ka minuto na ang milabay`, (n) => `${n} ka oras na ang milabay`],
    fil: ["ngayon lang", (n) => `${n} minuto ang nakalipas`, (n) => `${n} oras ang nakalipas`],
};

export function timeAgo(minutes, lang) {
    const [justNow, minuteText, hourText] = AGO[lang] || AGO.en;
    if (minutes < 1) return justNow;
    return minutes < 60 ? minuteText(minutes) : hourText(Math.floor(minutes / 60));
}

// "23m ago", for the patient page
const AGO_SHORT = {
    en: ["just now", (time) => `${time} ago`],
    bis: ["karon lang", (time) => `${time} na ang milabay`],
    fil: ["ngayon lang", (time) => `${time} ang nakalipas`],
};

export function timeAgoShort(minutes, lang) {
    const [justNow, text] = AGO_SHORT[lang] || AGO_SHORT.en;
    if (minutes < 1) return justNow;
    return text(minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h`);
}