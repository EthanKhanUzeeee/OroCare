// Google Maps directions to a facility. No key needed. On phones this can open the Maps app.
// It searches by name, so check each facility once and make sure the pin is right.
export function mapUrl(facility) {
    const place = `${facility.name}, ${facility.barangay}, Cagayan de Oro, Philippines`;
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}`;
}

// Call this only from a tap, or the browser blocks the new tab
export function openMap(facility) {
    window.open(mapUrl(facility), "_blank", "noopener");
}
