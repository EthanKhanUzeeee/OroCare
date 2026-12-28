// SAMPLE DATA, made up for the beta. No facility gave these numbers.
// Cutoffs, notes and doctor values are copied from the website's own sample data
// (orocare-frontend/src/js/service-status.js and src/data/facilities.js).
// There is no crowd level here on purpose: seed.js works it out from "waiting", so the two always agree.
//
// today: "confirmed", "unavailable" or "scheduled" (nobody confirmed it yet)
// waiting: number of people, or null when nobody counted yet
// minutes: how long ago it was updated

const confirmed = (waiting, minutes, cutoff) => ({ today: "confirmed", waiting, minutes, cutoff });
const unavailable = (minutes, cutoff, reason) => ({ today: "unavailable", waiting: null, minutes, cutoff, reason });
const scheduled = (cutoff) => ({ today: "scheduled", waiting: null, minutes: 0, cutoff });

export const SAMPLE_FACILITIES = {
    "jrbgh": {
        doctorIn: true,
        note: "OPD triage closes early when daily quota is full.",
        services: {
            consultation: confirmed(22, 12, "4:00 PM"),
            prenatal: confirmed(11, 18, "2:00 PM"),
            dental: unavailable(45, "4:00 PM", "The dental chair is being repaired."),
            refill: confirmed(12, 25, "4:00 PM"),
            lab: confirmed(19, 9, "10:00 AM"),
            medcert: scheduled("4:00 PM"),
        },
    },
    "nmmc": {
        doctorIn: true,
        note: "Expect longer OPD queues; bring referral slip if available.",
        services: {
            consultation: confirmed(38, 8, "3:00 PM"),
            prenatal: confirmed(21, 14, "3:00 PM"),
            dental: confirmed(7, 32, "3:00 PM"),
            refill: confirmed(40, 11, "3:00 PM"),
            lab: confirmed(28, 16, "9:00 AM"),
            medcert: confirmed(13, 40, "3:00 PM"),
        },
    },
    "cdo-cho": {
        doctorIn: true,
        note: "Walk-in consultations open. Free medicines subject to stock.",
        services: {
            consultation: confirmed(3, 15, "4:30 PM"),
            prenatal: confirmed(2, 20, "2:30 PM"),
            vaccination: confirmed(9, 10, "12:30 PM"),
            dental: scheduled("11:30 AM"),
        },
    },
    "carmen-bhc": {
        doctorIn: true,
        note: "Senior citizen priority lane active.",
        services: {
            consultation: confirmed(4, 20, "4:00 PM"),
            prenatal: confirmed(5, 28, "2:00 PM"),
            vaccination: scheduled("12:00 PM"),
            dental: confirmed(1, 35, "11:00 AM"),
        },
    },
    "madonna": {
        doctorIn: true,
        note: "Short wait at outpatient clinic right now.",
        services: {
            consultation: confirmed(5, 10, "6:00 PM"),
            prenatal: confirmed(4, 22, "4:00 PM"),
            lab: confirmed(8, 30, "12:00 PM"),
        },
    },
    "st-francis": {
        doctorIn: true,
        note: "Call the hospital to confirm services and schedules.",
        services: {
            consultation: confirmed(9, 18, "5:30 PM"),
            vaccination: scheduled("1:30 PM"),
            refill: confirmed(6, 26, "5:30 PM"),
            lab: confirmed(null, 18, "11:30 AM"),
        },
    },
    "ace": {
        doctorIn: true,
        note: "Moderate queue at diagnostics; OPD doctors available.",
        services: {
            consultation: confirmed(17, 9, "6:00 PM"),
            prenatal: confirmed(6, 24, "6:00 PM"),
            dental: scheduled("6:00 PM"),
            refill: confirmed(10, 31, "6:00 PM"),
            lab: confirmed(18, 13, "12:00 PM"),
        },
    },
    "cumc": {
        doctorIn: true,
        note: "Smooth flow at OPD registration.",
        services: {
            consultation: confirmed(7, 25, "5:00 PM"),
            prenatal: confirmed(3, 38, "5:00 PM"),
            dental: confirmed(2, 27, "5:00 PM"),
            refill: scheduled("5:00 PM"),
            lab: confirmed(10, 19, "11:00 AM"),
        },
    },
    "maria-reyna": {
        doctorIn: true,
        note: "Specialist clinic hours vary—call desk before travelling.",
        services: {
            consultation: confirmed(19, 14, "5:00 PM"),
            prenatal: confirmed(8, 33, "3:00 PM"),
            refill: confirmed(17, 21, "5:00 PM"),
            lab: confirmed(14, 17, "11:00 AM"),
        },
    },
};

// PLACEHOLDER DOCTORS. These are not real people, and nobody at any facility works under these names here.
// Real names need the facility's agreement first.
const SPECIALTIES = {
    consultation: ["Family Medicine", "Internal Medicine", "General Practice"],
    prenatal: ["OB-GYN", "OB-GYN"],
    vaccination: ["Pediatrics", "Pediatrics"],
    dental: ["General Dentistry", "Oral Surgery"],
    refill: ["Family Medicine", "Internal Medicine"],
    lab: ["Pathology", "Pathology"],
    medcert: ["Family Medicine", "General Practice"],
};
const FIRST_NAMES = ["Alma", "Benjie", "Carla", "Dario", "Elena", "Felix", "Gina", "Hector", "Irene", "Jomar", "Karina", "Leo", "Mila"];
const LAST_NAMES = ["Abellar", "Bantilan", "Cordova", "Dumalag", "Estrella", "Fontanilla", "Galvez", "Hilario", "Ibarra", "Jacinto", "Lagrimas"];

// By place in the list, so the demo shows every status. Other services: the first is in, the second is out.
const SAMPLE_MARKS = {
    consultation: [["in", "Available until 3:00 PM"], ["break", "Back at 11:00 AM"], ["out", "Available from 1:00 PM"]],
    prenatal: [["in", ""], ["out", "Available from 1:00 PM"]],
    lab: [["in", ""], ["break", ""]],
};

// One entry per doctor. state: "in", "break", "out" or null (not marked yet), so it fits the sample status of the service
export function sampleDoctors(facility) {
    const start = Object.keys(SAMPLE_FACILITIES).indexOf(facility) * 17;
    let count = 0;
    return Object.entries(SAMPLE_FACILITIES[facility].services).flatMap(([service, { today }]) =>
        SPECIALTIES[service].map((specialty, place) => {
            const n = start + count++;
            const [state, note] = SAMPLE_MARKS[service]?.[place] ?? [place === 0 ? "in" : "out", ""];
            return {
                service, specialty, place,
                name: `Dr. ${FIRST_NAMES[n % FIRST_NAMES.length]} ${LAST_NAMES[n % LAST_NAMES.length]}`,
                ...(today === "confirmed" ? { state, note } : { state: today === "scheduled" ? null : "out", note: "" }),
            };
        }));
}
