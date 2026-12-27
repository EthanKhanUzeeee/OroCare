// Run with: npm test. Needs no internet.
import assert from "node:assert/strict";
import test from "node:test";
import { distanceKm, locate } from "../src/js/geo.js";
import { embedUrl, googleMapsUrl } from "../src/js/route-map.js";
const HERE = { lat: 8.48, lng: 124.64 };
const kmNorth = (km) => ({ lat: HERE.lat + km / 111.195, lng: HERE.lng });
test("distance", () => {
    assert.equal(distanceKm(HERE, HERE), 0);
    assert.ok(Math.abs(distanceKm(HERE, kmNorth(5)) - 5) < 0.01);
});

test("location: says when it is not available", async () => {
    await assert.rejects(locate(), { code: "unavailable" }); // Node has no geolocation
});

test("Google Maps links", () => {
    const f = { name: "A & B", barangay: "Carmen", placeId: "XYZ" };
    const text = "A%20%26%20B%2C%20Carmen%2C%20Cagayan%20de%20Oro%2C%20Philippines";
    assert.equal(embedUrl(f, HERE), `https://www.google.com/maps?saddr=8.48,124.64&daddr=${text}&dirflg=d&output=embed`);
    assert.equal(embedUrl(f, null), `https://www.google.com/maps?q=${text}&output=embed`);
    assert.equal(googleMapsUrl(f, HERE), `https://www.google.com/maps/dir/?api=1&origin=8.48,124.64&destination=${text}&destination_place_id=XYZ&travelmode=driving`);
    assert.equal(googleMapsUrl({ ...f, placeId: undefined }, null), `https://www.google.com/maps/dir/?api=1&destination=${text}&travelmode=driving`);
});