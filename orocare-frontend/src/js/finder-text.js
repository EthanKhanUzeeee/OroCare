// Words for the finder and the cards on the patient page.
// Bisaya and Filipino are drafts for a native speaker to check (see TRANSLATIONS-TO-CHECK.md).
const TEXT = {
    en: {
        title: "What do you need today?",
        clock: "Demo time:",
        all: "All places", inCity: (what) => `${what} in Cagayan de Oro`, nearYou: (what) => `${what} near you`,
        sorted: "Nearest and least busy first.", sortedKm: "Nearest first.", sortedBusy: "Least busy first.",
        canGo: "Can go now", callFirst: "Call first", cannotGo: "Walk-ins ended or not available",
        cutoff: "Cutoff", walkIn: "Walk in before", ended: "Walk-ins ended", left: (n) => `${n} ${n === 1 ? "minute" : "minutes"} left.`, checkMap: "Check the travel time in Directions.", ask: "Call to confirm the cutoff",
        directions: "Directions",
        details: "Details",
        places: (n) => `${n} ${n === 1 ? "place" : "places"}`,
        mapCount: (n) => `<strong>${n} health ${n === 1 ? "facility" : "facilities"}</strong> on the map`, mapLabel: (n) => `Map of Cagayan de Oro with ${n} health ${n === 1 ? "facility" : "facilities"}`,
        mapPause: "Pause the map animation", mapPlay: "Play the map animation",
    },
    bis: {
        title: "Unsa ang kinahanglan nimo karon?",
        clock: "Demo nga oras:",
        all: "Tanang lugar", inCity: (what) => `${what} sa Cagayan de Oro`, nearYou: (what) => `${what} duol nimo`,
        sorted: "Una ang pinakaduol ug dili kaayo busy.", sortedKm: "Una ang pinakaduol.", sortedBusy: "Una ang dili kaayo busy.",
        canGo: "Pwede nang adtoan karon", callFirst: "Tawag una", cannotGo: "Nahuman na ang walk-in o walay serbisyo",
        cutoff: "Cutoff", walkIn: "Adto sa wala pa ang", ended: "Nahuman na ang walk-in", left: (n) => `${n} ka minuto na lang.`, checkMap: "Tan-awa ang oras sa biyahe sa Direksyon.", ask: "Tawag aron masiguro ang cutoff",
        directions: "Direksyon",
        details: "Detalye",
        places: (n) => `${n} ka lugar`,
        mapCount: (n) => `<strong>${n} ka pasilidad sa panglawas</strong> ang naa sa mapa`, mapLabel: (n) => `Mapa sa Cagayan de Oro nga adunay ${n} ka pasilidad sa panglawas`,
        mapPause: "Ihunong ang lihok sa mapa", mapPlay: "Padayona ang lihok sa mapa",
    },
    fil: {
        title: "Ano ang kailangan mo ngayon?",
        clock: "Demo na oras:",
        all: "Lahat ng lugar", inCity: (what) => `${what} sa Cagayan de Oro`, nearYou: (what) => `${what} malapit sa iyo`,
        sorted: "Una ang pinakamalapit at hindi gaanong busy.", sortedKm: "Una ang pinakamalapit.", sortedBusy: "Una ang hindi gaanong busy.",
        canGo: "Pwede nang puntahan ngayon", callFirst: "Tumawag muna", cannotGo: "Tapos na ang walk-in o walang serbisyo",
        cutoff: "Cutoff", walkIn: "Pumunta bago ang", ended: "Tapos na ang walk-in", left: (n) => `${n} minuto na lang.`, checkMap: "Tingnan ang oras ng biyahe sa Direksyon.", ask: "Tumawag para makasiguro sa cutoff",
        directions: "Direksyon",
        details: "Detalye",
        places: (n) => `${n} lugar`,
        mapCount: (n) => `<strong>${n} pasilidad pangkalusugan</strong> ang nasa mapa`, mapLabel: (n) => `Mapa ng Cagayan de Oro na may ${n} pasilidad pangkalusugan`,
        mapPause: "Ihinto ang galaw ng mapa", mapPlay: "Ituloy ang galaw ng mapa",
    },
};

export const finderText = (lang) => TEXT[lang] || TEXT.en;