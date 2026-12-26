// Finds places by what people type. No page code here.

// "Brgy. 40" -> "barangay40", "Brgy. Carmen" -> "carmen", "Canito-an" -> "canitoan", "Santo Niño" -> "santonino"
const simplify = (text) =>
    String(text ?? "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[^a-z0-9]/g, "")
        .replace(/^(brgy|bgy)/, "barangay")
        .replace(/^barangay(?=[a-z])/, "");

// Words that find a place but are not local names, so they are never shown as the reason for a match
const areaWords = (place) => [place.group === "up" ? "Uptown" : "", place.province];

// Returns [{ place, hit }] in the order given. "hit" is the local name that matched
// when the place's own name does not have the words in it, like "Macanhan" for Carmen.
export function findPlaces(query, places) {
    const words = simplify(query);
    const matches = (name) => simplify(name).includes(words);

    return places.flatMap((place) => {
        if (matches(place.name) || areaWords(place).some(matches)) return [{ place, hit: "" }];
        const hit = place.also?.find(matches);
        return hit ? [{ place, hit }] : [];
    });
}
