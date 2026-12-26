// Distance and the phone's location. No page code here.

const EARTH_KM = 6371;
const ROAD_FACTOR = 1.4; // Roads are longer than a straight line
const CITY_SPEED_KMH = 20;
const WAIT_MS = 10000;

const rad = (degrees) => (degrees * Math.PI) / 180;

export const hasPoint = (place) => Number.isFinite(place?.lat) && Number.isFinite(place?.lng);

// Straight-line distance between two { lat, lng } points
export function distanceKm(a, b) {
    const dLat = rad(b.lat - a.lat);
    const dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Rough driving time from a straight-line distance. Never less than 1 minute.
export function estimateMinutes(km) {
    return Math.max(1, Math.round((km * ROAD_FACTOR * 60) / CITY_SPEED_KMH));
}

// Straight-line km -> estimated road km as text, like "3.3". Never shows "0.0".
export const formatKm = (km) => Math.max(0.1, km * ROAD_FACTOR).toFixed(1);

// Asks the phone for its location. accuracy is in metres. The error's code is "denied" or "unavailable".
export function locate() {
    return new Promise((resolve, reject) => {
        const fail = (code) => reject(Object.assign(new Error(`Location ${code}`), { code }));
        if (!globalThis.navigator?.geolocation) return fail("unavailable");
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
            (error) => fail(error.code === 1 ? "denied" : "unavailable"),
            { enableHighAccuracy: true, timeout: WAIT_MS, maximumAge: 60000 }
        );
    });
}
