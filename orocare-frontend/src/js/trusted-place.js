// The one place the patient saved, called "My hospital" on the page. Only its id is kept, in this browser. It never goes to a server.
const KEY = "orocare_trusted_place";

// Storage can be blocked. Then the choice works until the page is closed.
export function loadTrusted(facilities, storage = () => localStorage) {
    try {
        const id = storage().getItem(KEY);
        return facilities.some((f) => f.id === id) ? id : null;
    } catch {
        return null;
    }
}

// id is null to forget the place. Returns false when it could not be saved.
export function saveTrusted(id, storage = () => localStorage) {
    try {
        if (id) storage().setItem(KEY, id);
        else storage().removeItem(KEY);
        return true;
    } catch {
        return false;
    }
}

// For the list of places in "Plan My Visit"
export const trustedFirst = (facilities, id) => [...facilities].sort((a, b) => (b.id === id) - (a.id === id));

// Where an open plan goes after the trusted place changed. A place the patient chose by hand stays.
export const planPlaceAfterChange = (planPlace, before, after) => (planPlace === null || planPlace === before ? after : planPlace);

// Decides between "hospital" and "health center" in the words
export const isHealthCenter = (f) => /health (center|office)/i.test(f.name);