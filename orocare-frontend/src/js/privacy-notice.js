// The beta banner, the footer button and the privacy notice window.
// bis and fil are drafts. A native speaker must check them (see TRANSLATIONS-TO-CHECK.md).
const WORDS = {
    en: {
        banner: "Beta with sample data. Do not use it to decide where to go for care.",
        title: "Privacy notice",
        close: "Close",
        points: [
            "OroCare does not ask for your name or contact details.",
            "What you type in the search box stays in your browser and is not saved.",
            "If you share your location, it is used only to show where you are, sort nearby places and plan your visit. OroCare does not save it. Opening a map sends it to Google Maps.",
            "If you save a trusted place, only which place it is stays in this browser. Anyone who uses this phone or computer can see it. You can remove it at any time.",
            "Opening Google Maps, a facility's website, Facebook page or a phone link takes you out of OroCare. They have their own privacy rules.",
            "A saved visit summary or a printed comparison can reveal the health service you chose. Keep it private.",
            "Staff accounts store a name, a work email and a record of the changes they make.",
            "Statuses can change after you check. Call the facility before you travel. In an emergency, call 911.",
        ],
        draft: "Draft notice for the pilot. It still needs a legal review.",
    },
    bis: {
        banner: "Beta kini nga adunay sampol nga datos. Ayaw kini gamita sa pagpili kung asa magpatambal.",
        title: "Pahibalo sa privacy",
        close: "Isira",
        points: [
            "Ang OroCare dili mangayo sa imong ngalan o contact details.",
            "Ang imong gi-type sa search box magpabilin sa imong browser ug dili i-save.",
            "Kung imong ipaambit ang imong lokasyon, gamiton lang kini sa pagpakita kung asa ka, sa paghan-ay sa duol nga mga lugar ug sa pagplano sa imong bisita. Dili kini i-save sa OroCare. Kung moabli ka og mapa, ipadala kini sa Google Maps.",
            "Kung mag-save ka og gisaligan nga lugar, kung asa ra nga lugar ang magpabilin niini nga browser. Makita kini ni bisan kinsa nga mogamit niini nga telepono o computer. Pwede nimo kini tangtangon bisan kanus-a.",
            "Kung moabli ka sa Google Maps, website sa pasilidad, Facebook page o link sa telepono, mogawas ka sa OroCare. Aduna silay kaugalingong mga lagda sa privacy.",
            "Ang na-save nga summary sa bisita o giimprinta nga pagtandi mahimong magpakita sa serbisyo sa panglawas nga imong gipili. Ayaw kini ipakita sa uban.",
            "Ang mga account sa staff nagtipig og ngalan, email sa trabaho ug rekord sa mga kausaban nga ilang gihimo.",
            "Mahimong mausab ang status human nimo kini tan-awa. Tawagi ang pasilidad sa dili pa ka molakaw. Kung emerhensya, tawag sa 911.",
        ],
        draft: "Draft pa kini nga pahibalo para sa pilot. Kinahanglan pa kini susihon sa abogado.",
    },
    fil: {
        banner: "Beta ito na may sample na datos. Huwag itong gamitin sa pagpili kung saan magpapagamot.",
        title: "Paunawa sa privacy",
        close: "Isara",
        points: [
            "Hindi hinihingi ng OroCare ang iyong pangalan o contact details.",
            "Ang tina-type mo sa search box ay nananatili sa iyong browser at hindi sine-save.",
            "Kung ibabahagi mo ang iyong lokasyon, gagamitin lang ito para ipakita kung nasaan ka, ayusin ang mga kalapit na lugar at iplano ang iyong pagbisita. Hindi ito sine-save ng OroCare. Kapag nagbukas ka ng mapa, ipapadala ito sa Google Maps.",
            "Kung magse-save ka ng pinagkakatiwalaang lugar, kung aling lugar lang ang mananatili sa browser na ito. Makikita ito ng sinumang gagamit ng phone o computer na ito. Pwede mo itong alisin anumang oras.",
            "Kapag binuksan mo ang Google Maps, website ng pasilidad, Facebook page o link sa telepono, lalabas ka sa OroCare. May sarili silang mga patakaran sa privacy.",
            "Maaaring makita sa na-save na buod ng pagbisita o naka-print na paghahambing ang serbisyong pangkalusugan na pinili mo. Panatilihin itong pribado.",
            "Ang mga account ng staff ay nagtatago ng pangalan, email sa trabaho at talaan ng mga pagbabagong ginawa nila.",
            "Maaaring magbago ang status pagkatapos mong tumingin. Tawagan ang pasilidad bago bumiyahe. Kung emergency, tumawag sa 911.",
        ],
        draft: "Draft pa ang paunawang ito para sa pilot. Kailangan pa itong suriin ng abogado.",
    },
};

// Every word here is our own text, so nothing needs escaping.
function noticeHtml(t) {
    return `
        <div class="p-5 sm:p-6 space-y-4">
            <div class="flex items-center justify-between gap-3 border-b border-stoneborder pb-3">
                <h2 id="privacy-title" tabindex="-1" class="text-xl sm:text-2xl font-bold tracking-tight focus:outline-none">${t.title}</h2>
                <button type="button" data-privacy-close class="min-h-[44px] px-4 shrink-0 border border-stoneborder rounded-lg text-sm font-semibold hover:bg-paper focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pine">${t.close}</button>
            </div>
            <ul class="list-disc pl-5 space-y-2.5 text-base leading-relaxed">${t.points.map((point) => `<li>${point}</li>`).join("")}</ul>
            <p class="border-t border-stoneborder pt-3 text-sm font-semibold">${t.draft}</p>
        </div>`;
}

export function setupPrivacyNotice({ getLang }) {
    const banner = document.getElementById("beta-banner");
    const button = document.getElementById("btn-privacy");
    const dialog = document.getElementById("privacy-notice");

    function refresh() {
        const t = WORDS[getLang()] || WORDS.en;
        banner.textContent = t.banner;
        button.textContent = t.title;
        dialog.innerHTML = noticeHtml(t);
    }

    button.addEventListener("click", () => {
        dialog.showModal();
        dialog.scrollTop = 0;
        // Start at the title so a screen reader reads the notice from the top, not from Close.
        dialog.querySelector("#privacy-title").focus({ preventScroll: true });
    });

    dialog.addEventListener("click", (e) => {
        if (e.target === dialog || e.target.closest("[data-privacy-close]")) dialog.close();
    });

    // Also runs after Esc. Safari does not always give focus back by itself.
    dialog.addEventListener("close", () => button.focus());

    refresh();
    return { refresh };
}
