// Turns everyday words (Bisaya, Filipino, English or a mix) into OroCare service keys, and flags possible emergencies.
// Everything runs on the phone: no AI, no network. It never names an illness.
// DRAFT word lists: a nurse and native speakers must review them.
//
// HOW TO ADD A WORD
//   Type it into the right list below, in any spelling. These already count as the same, so one spelling is enough:
//     capitals, accents, hyphens, double letters, o/u, e/i, c/k, v/b, ph/f, z/s
//   Beware of look-alikes this creates: "die" reads as "di" (not), "burn" as "born", "hello" as "hilo".
//   A word matches whole words only. Add * for "anything here": "bakuna*" also finds "bakunahan".
//   After every change run: node --test server/phrase-search.test.js

const MAX_LENGTH = 500; // Long pasted text would slow down typing.
const MAX_SERVICES = 2;

// ---------- Words used by several rules ----------

const NOT = ["not", "no", "cant", "cannot", "can not", "wont", "doesnt", "isnt", "didnt", "stopped", "unable", "dili", "dli", "di", "d", "wala", "walay", "way", "hindi", "hnd", "hndi", "hinde", "walang", "ayaw", "ayoko", "ayokong", "tumigil", "huminto", "mihunong"];
// Without "no" and "wala", so "no appointment, can I talk to a doctor" stays quiet.
const CANT = ["cant", "cannot", "can not", "couldnt", "unable", "not able", "stopped", "dili", "dli", "di", "hindi", "hnd", "hndi"];
const HARD = ["hard", "hardly", "difficult*", "trouble", "struggl*", "short", "shortness", "labored", "lisod", "*lisod", "lisdan", "naglisod", "hrap", "*hirap*", "kapos", "kinakapos", "hubak", "hutoy", "kulang", "paspas", "mabilis"];
const SEVERE = ["severe*", "extreme*", "unbearable", "worst", "terrible", "grabe*", "kusog", "sobra", "sobrang", "matindi", "matinding", "malala", "malalang", "dili maagwanta", "di makaya", "dili makaya", "hindi makayanan"];
const VERY = ["kaayo", "kaau", "kayo", "very", "so much", "really bad"];
const PAIN = ["*sakit*", "skit", "pain", "pains", "painful*", "hurt", "hurts", "hurting", "ache", "aches", "aching", "*kirot*"];
// "blood" and "dugo" are not here: "blood test" and "high blood" are routine.
const BLEED = ["bleed*", "nagdugo", "gidugo", "gadugo", "nidugo", "midugo", "pagdugo", "dinugo", "dinudugo", "dumudugo", "*durugo", "duguan", "nagdudugo"];
const NOT_STOPPING = ["nonstop", "non stop", "wont stop", "not stopping", "not stop", "doesnt stop", "cant stop", "hunong", "muhunong", "mohunong", "maundang", "muundang", "maampat", "tumitigil", "tumigil", "tigil", "huminto", "humihinto", "hinto"];
const A_LOT = ["daghan*", "daming", "marami", "maraming", "kusog", "grabe*", "malakas"];
const SWOLLEN = ["swell*", "swollen", "*hubag", "maga", "namaga", "namamaga", "pamamaga", "nangamaga"];
const BABY = ["baby", "babies", "bb", "bby", "sanggol", "bata", "batang", "infant", "newborn", "toddler", "child", "kid", "son", "daughter", "anak", "masuso"];
const PREGNANT = ["pregnan*", "preggy", "preggo", "buntis*", "*buntis", "bntis", "mabdos", "*mabdos", "buros", "*buros", "nagdadalang tao", "expecting a baby"];
const BELLY = ["tiyan", "tyan", "tian", "puson", "pus on", "belly", "stomach", "tummy", "abdomen", "abdominal", "cramp*"];
const FACE = ["face", "nawong", "mukha", "muka", "mouth", "bibig", "baba"];
const THROAT = ["throat", "lalamunan", "tutunlan", "tilaukan"];
const MOVE = ["move", "moving", "makalihok", "mulihok", "nalihok", "galihok", "naglihok", "lihok", "makagalaw", "gumagalaw", "magalaw", "gumalaw", "makakilos", "maigalaw", "malihok"];
const BITE = ["bite", "bites", "bit me", "bit my", "bit him", "bit her", "got bit", "bitten", "*kagat*", "paak", "gipaak", "napaak", "mapaak", "kapaak", "*tuklaw*"];
const MEDICINE = ["medicine*", "medication*", "meds", "med", "tablet*", "tabletas", "pills", "capsule*", "gamot", "gmot", "tambal", "tmbal", "paracetamol", "biogesic"];
const SWALLOW = ["drank", "drink", "drunk", "swallow*", "ate a", "ate the", "ate some", "ate too", "eaten", "ingest*", "took", "taken", "*inom*", "*tulon*", "*lunok*", "*laklak*", "nakakain", "kumain", "nakakaon", "nikaon", "nakaon", "*tumar*"];

// ---------- Emergencies ----------
// any: one of these words or phrases is enough.
// all: one word from EVERY list must be there, in any order.

const EMERGENCIES = [
    { name: "asked for urgent help", any: ["emergency", "emerhensya", "emergensya", "ambulance", "ambulansya", "dying", "naghihingalo", "himalatyon", "mamamatay na", "mamatay na"] },

    { name: "chest pain", any: ["heart attack", "atake sa puso", "atake sa kasingkasing", "inatake", "giatake", "chest pressure", "pressure in my chest", "pressure on my chest"] },
    { name: "chest pain", all: [[...PAIN, "tight*", "squeez*", "heavy", "gipiit", "napiit", "piit", "gipislit", "nakadagan", "gidat ugan", "nadat ugan", "*ipit", "*sikip*", "*nikip*", "*huot*", "guot", "mabigat", "bug at", "crushing"], ["chest", "dughan", "dibdib", "dib dib", "heart", "puso", "kasingkasing"]] },

    { name: "trouble breathing", any: ["gasping*", "dmakahinga", "breathless", "out of breath", "suffocat*", "asthma attack", "atake sa hika", "atake ng hika", "inaatake ng hika", "gihubak", "gihutoy", "hinihingal", "hinahapo", "gihapo", "*hangos"] },
    { name: "trouble breathing", all: [[...NOT, ...HARD], ["breath*", "*ginhaw*", "*hininga", "hinga", "huminga", "humihinga", "makahinga", "mkahinga", "makhinga", "makakahinga", "nakakahinga", "nakahinga", "paghinga"]] },

    { name: "stroke signs", any: ["stroke", "istrok", "naistrok", "nastroke", "gistroke", "slurred", "slurring", "paralyz*", "paralis*", "face droop*"] },
    { name: "stroke signs", all: [FACE, ["droop*", "crooked", "numb", "kiwi", "nakiwi", "hiwi", "nahiwi", "*ngiwi", "tabingi", "tumabingi", "manhid", "namamanhid"]] },
    { name: "stroke signs", all: [["one side", "half", "kalahati", "kalahating", "pikas", "katunga", "kabilang"], ["numb*", "weak*", "*manhid*", "nanghina", "nanghihina", "maluya", "luya", "naluya", "binhod", "mibinhod"]] },
    { name: "stroke signs", all: [CANT, ["speak", "talk", "makasulti", "kasulti", "makatingog", "makapagsalita", "makasalita", ...MOVE]] },
    { name: "stroke signs", all: [["bulol", "nabulol", "nabubulol", "utal", "nautal"], ["bigla*", "suddenly", "kalit"]] },

    { name: "unconscious", any: ["unconscious*", "unresponsive", "passed out", "pass out", "faint", "fainted", "collapsed", "blacked out", "bumagsak", "natumba ug", "hinimatay", "*himatay*", "*kuyap*", "nawalan ng malay", "nawad an sa panimuot"] },
    { name: "unconscious", all: [NOT, ["conscious", "responding", "respond", "malay", "panimuot", "wake", "waking", "magising", "nagigising", "gumising", "gumigising", "momata", "makamata", "nagmata", "magmata", "mapukaw", "tumutugon", "sumasagot", "mutubag", "motubag", "gatubag", "nitubag"]] },

    { name: "seizure", any: ["seizure*", "convuls*", "*kombuls*", "*kisay*", "*ngisay*", "patol", "gipatol", "nagpatol", "gapatol", "having fits", "having a fit", "nangisog", "ninigas", "naninigas", "gikumbulsyon"] },
    { name: "seizure", all: [["mata", "eyes"], ["tumitirik", "tumirik", "nakatirik", "puti na", "namuti", "mitutok", "rolled back", "rolling back"]] },
    { name: "seizure", all: [["shaking", "*nginig", "*ngurog"], [...NOT, ...SEVERE, "uncontrollabl*"]] },

    { name: "heavy bleeding", any: ["hemorrhag*", "losing blood", "lost a lot of blood", "lots of blood", "so much blood", "too much blood", "a lot of blood", "blood everywhere", "in blood", "naliligo sa dugo", "vomit* blood", "throwing up blood", "cough* blood", "cough* up blood"] },
    { name: "heavy bleeding", all: [BLEED, [...SEVERE, ...VERY, ...A_LOT, ...NOT_STOPPING, "heavy", "heavily", "lots", "lot"]] },
    { name: "heavy bleeding", all: [["dugo"], [...A_LOT, ...NOT_STOPPING]] },
    { name: "heavy bleeding", all: [["blood"], NOT_STOPPING] },
    { name: "heavy bleeding", all: [["dugo"], ["*suka", "ubo", "giubo", "gaubo", "inuubo", "umuubo"]] },

    { name: "pregnancy danger", all: [PREGNANT, [...BLEED, "spotting", "may dugo", "naay dugo", "may lumabas na dugo", "nigawas nga dugo", "gigawsan og dugo", "seeing blood", "blood clot*", "blood coming", "there is blood", "some blood"]] },
    { name: "pregnancy danger", all: [PREGNANT, PAIN, [...BELLY, ...SEVERE]] },
    { name: "pregnancy danger", all: [PREGNANT, NOT, MOVE] },
    { name: "pregnancy danger", all: [PREGNANT, ["blurred", "blurry", "malabo", "nanlalabo", "hanap ang panan aw", "hanap akong panan aw", "cramp*", "hilab", "humihilab", "naghilab"]] },
    { name: "labor", any: ["in labor", "contraction*", "water broke", "water has broken", "giving birth now", "panubigan", "manganganak na", "manganak na", "nanganganak na", "nanganak na", "mianak na", "cord is out", "baby is coming", "nagbati na", "*labor na"] },

    { name: "poisoning", any: ["poison*", "overdos*", "over dose*", "nalason", "nakalason", "na od", "nahilo sa pagkaon", "nahilo sa kinaon"] },
    { name: "poisoning", all: [SWALLOW, ["lason", "hilo", "makahilo", "bleach", "zonrox", "clorox", "muriatic", "kerosene", "gaas", "gasolina", "gasoline", "petrolyo", "pesticide*", "insecticide*", "cleaner", "lysol", "racumin", "baygon", "thinner", "battery", "batteries", "baterya", "chemical*", "kemikal", "detergent", "sabon", "domex", "acid", "asido", "isopropyl", "rubbing alcohol"]] },
    { name: "poisoning", all: [SWALLOW, MEDICINE, ["too many", "too much", "daghan*", "sobra", "sobrang", "napadami", "napadaghan", "marami", "maraming", "ang daming", "daming", "bottle", "banig", "lots", "a lot"]] },

    { name: "swallowed object", all: [["swallow*", "*tulon*", "*lunok*"], ["coin", "coins", "sinsilyo", "barya", "magnet*", "lansang", "pako", "needle", "dagom"]] },

    { name: "severe allergy", any: ["anaphyla*", "allergic reaction"] },
    { name: "severe allergy", all: [["*allerg*", "*alerhi*", "alerdyi*"], [...SEVERE, ...VERY]] },
    { name: "severe allergy", all: [[...SWOLLEN, "closing"], [...THROAT, "face", "nawong", "mukha", "lip", "lips", "labi", "ngabil", "tongue", "dila"]] },

    { name: "accident", any: ["accident*", "*aksidente*", "disgrasya", "nadisgrasya", "nabangga*", "nakabangga", "banggaan", "nagbangga", "*bundol*", "*sagasa*", "naligsan", "naligis", "naligsa", "car crash", "crashed", "hit by a*", "run over", "*semplang", "gunshot", "been shot", "got shot", "stabbed", "nasaksak", "sinaksak", "gidunggab", "nadunggaban", "nabaril", "binaril", "gipusil", "napusilan", "head injury"] },
    { name: "accident", all: [["naputol", "naputlan", "cut off", "severed"], ["daliri", "tudlo", "kamay", "kamot", "paa", "tiil", "finger*", "hand", "foot", "arm", "leg"]] },
    { name: "accident", all: [["fell", "fallen", "nahulog", "nalaglag", "nahagbong", "natagak"], ["stairs", "roof", "tree", "ladder", "height", "building", "motor", "motorcycle", ...BABY, "hagdan*", "bubong", "atop", "puno", "kahoy", "punoan"]] },
    { name: "accident", all: [["ulo", "head"], ["nabagok", "nauntog", "naigo", "nabuak", "nabasag", "hit", "injured", "nakabangga", "nabunalan"]] },
    { name: "accident", all: [["bone", "buto", "bukog"], ["broke", "broken", "nabali", "bali", "nabuak", "sticking"]] },
    { name: "accident", all: [["wound", "cut", "gash", "samad", "sugat", "hiwa"], [...SEVERE, "deep", "malalim", "lawom", "lalom"]] },
    { name: "firecracker", any: ["naputukan*", "naputokan*", "nabuthan*", "nabutohan*", "naboom*"] },
    { name: "firecracker", all: [["firecracker*", "firework*", "paputok", "labintador", "kwitis", "piccolo"], ["injur*", "hurt", "hit", "wound*", "burn*", "exploded", "nasugatan", "sugat", "nasamdan", "samad", "napaso", "nasunog", "natamaan", "naigo", "tinamaan", "sumabog", "mibuto", "nibuto", "hand", "kamay", "kamot", "eye", "eyes", "mata", "face", "mukha", "nawong", ...BLEED]] },
    { name: "burn", any: ["burned", "burnt", "scald*", "nasunog*", "*lapnos*", "third degree"] },
    { name: "burn", all: [["burn", "burns", "napaso", "paso", "nabukalan"], [...SEVERE, ...VERY, "face", "nawong", "mukha", "boiling", "hot water", "hot oil", "kumukulo*", "gabukal", "nagbukal", "init nga tubig", "mainit na tubig", "mantika"]] },
    // "burn" is left out here: it reads the same as "born", as in "my child was born".
    { name: "burn", all: [["napaso", "nabukalan"], BABY] },

    { name: "suicidal intent", any: ["suicid*", "kill myself", "end my life", "ending my life", "end it all", "take my own life", "better off dead", "want to die", "wants to die", "wanna die", "wish i was dead", "dont want to live", "not want to live", "no reason to live", "unalive", "self harm", "hurt myself", "harm myself", "magpakamatay", "magpapakamatay", "nagpakamatay", "magpatiwakal", "maghikog", "naghikog", "hikog", "saktan ang sarili*", "laslas", "naglaslas", "maglaslas", "tapusin ang buhay", "tapusin na ang buhay", "taposon ang akong kinabuhi", "tapuson akong kinabuhi"] },
    { name: "suicidal intent", all: [["gusto", "gustong"], ["mamatay", "matay", "patay"]] },
    { name: "suicidal intent", all: [NOT, ["mabuhay", "mabuhi"]] },

    { name: "choking", any: ["choke", "chokes", "choked", "choking", "*bulunan", "*bilaukan", "*tuk an", "natukan", "nabilaran"] },
    { name: "choking", all: [["stuck", "bumara", "nakabara", "nabara", "nasangit", "nabikil", "blocked"], THROAT] },
    { name: "drowning", any: ["drown*", "*lunod", "nalumos", "nalumsan", "malumos"] },
    { name: "electric shock", any: ["electrocut*", "electric shock", "electrical shock", "*kuryente", "*kuryentehan", "naground"] },

    { name: "baby in danger", all: [BABY, ["blue", "bluish", "asul", "nangingitim", "nangitim", "nangitom", "limp", "malata", "lupaypay", "lantay"]] },

    { name: "snake bite", all: [BITE, ["snake", "bitin", "halas", "ahas", "cobra"]] },
    { name: "bite with danger signs", all: [BITE, [...BLEED, ...SEVERE, ...FACE, "neck", "leeg", "liog", "deep", "malalim", "lawom", ...SWOLLEN]] },
    { name: "bite with danger signs", any: ["foaming", "bumubula ang bibig", "nagbula ang baba"] },
];

// ---------- Services ----------
// A higher score is shown first. Words that only hint at a service score lower.

const SYMPTOMS = [
    "fever*", "pever", "*lagnat", "lgnat", "hilanat", "gihilantan", "*hilantan", "kalintura", "ubo", "giubo", "gaubo", "nagubo", "inuubo", "umuubo", "cough*", "sipon", "sinisipon", "sip on", "gisip on", "cold", "colds", "flu", "trangkaso", "headache", "migraine",
    "ulo", "labad", "dizzy", "dizziness", "nahilo", "nahihilo", "lipong", "*lipong", "vomit*", "*suka", "diarrhea", "lbm", "kalibanga", "*kalibanga", "*tatae", "*tatai", ...BELLY,
    "rash*", "pantal*", "katol", "*katol", "makati", "nangangati", "kati", "itch*", "wound", "samad", "sugat", "sore throat", ...THROAT, "tonsil*", "uti", "highblood", "high blood", "hypertension", "diabetes", "diabetic",
    "init ang lawas", "init akong lawas", "mainit ang katawan", "gikapoy", "kapoy", "tired", "fatigue", "walay gana", "walang gana", "runny nose",
    "asthma", "hubak", "hika", "blood pressure", "mataas ang dugo", "taas akong dugo", "bp", "burning", "regla", "insomnia", "makatulog", "arthritis", "rayuma", "dengue", "tb", ...BITE, "rabies", "family planning", "contracepti*",
];
const CHRONIC = ["highblood", "high blood", "hypertension", "alta presyon", "diabetes", "diabetic", "diabetis", "asthma", "hika", "hubak", "cholesterol", "monthly", "binuwan", "buwanan"];

const SERVICE_RULES = [
    { service: "medcert", score: 4, any: ["medcert*", "med cert*", "medical cert*", "medikal cert*", "medical sertipiko", "medikal na sertipiko", "medico legal", "health certificate", "health card", "fit to work", "medical clearance", "excuse letter", "doctors note", "doctor note", "sick note"] },
    { service: "medcert", score: 4, all: [["certificate", "sertipiko", "sertipikasyon", "cert"], ["doctor", "medical", "medikal", "health", "work", "trabaho", "school", "eskwela*", "skwela*"]] },
    { service: "medcert", score: 2, any: ["medical exam*", "pamedical", "physical exam*", "pre employment"] },

    { service: "prenatal", score: 3, any: ["prenatal*", "pre natal*", "antenatal", "ob gyn*", "obgyn*", "ob"] },
    { service: "prenatal", score: 2.5, any: [...PREGNANT, "midwife", "komadrona", "kumadrona", "mananabang"] },

    { service: "vaccination", score: 3, any: ["*bakuna*", "bkuna", "vaccin*", "vacin*", "vaksin*", "vax", "vaxx", "immuni*", "imyuni*", "imuni*", "bcg", "mmr", "pentavalent", "anti polio", "polio", "booster", "flu shot"] },
    { service: "vaccination", score: 2, any: ["shot", "shots", "injection", "inject", "*turok*", "indeksyon", "indyeksyon", "injeksyon"] },

    { service: "dental", score: 3, any: ["dental", "dentist*", "dentista", "dntist", "tooth*", "teeth", "ngipon", "ngpon", "ngipin", "ngpin", "ipin", "gums", "gilagid", "lagos", "bagang", "braces", "pustiso", "cavity", "cavities", "*bunot", "ibot", "paibot", "pangibot", "*papasta"] },

    { service: "lab", score: 3, any: ["lab", "labs", "*laborator*", "blood test*", "blood chem*", "urinalysis", "urine", "xray*", "x ray*", "ultrasound", "cbc", "ecg", "fbs", "fecalysis", "stool exam"] },
    { service: "lab", score: 3, all: [["test", "tests", "testing", "patest", "tes", "eksamin", "exam", "examin", "pa test"], ["blood", "dugo", "ihi", "tae", "tai", "stool", "sugar", "plema", "cholesterol"]] },
    { service: "lab", score: 3, any: ["check my blood sugar", "check blood sugar", "check my sugar", "pa check sa sugar", "pacheck ng sugar"] },

    { service: "refill", score: 3, any: ["refill*", "repil*", "re fill", "maintenance", "mentenance", "reseta", "prescription*", "insulin", "losartan", "amlodipine", "metformin", "renew my med*"] },
    { service: "refill", score: 3, all: [MEDICINE, [...CHRONIC, "nahurot", "hurot", "naubos*", "ubos", "paubos", "ran out", "run out", "running out", "out of", "kuha", "*kuha", "libre", "libreng", "free", "pangayo", "mangayo", "hingi", "humingi"]] },
    { service: "refill", score: 1, any: MEDICINE },

    { service: "consultation", score: 2, any: SYMPTOMS },
];

// These alone mean "see a doctor", but next to a clearer word ("prenatal checkup") they add nothing.
const GENERAL_VISIT = [
    "doctor", "doc", "doktora", "doctora", "checkup*", "check up*", "check ap", "chekap", "chkup", "tsekap", "tsek ap", "*pacheckup", "*pacheck", "patsek*", "magpatsek*", "consult*", "*konsult*", "*patingin", "patan aw", "magpatan aw",
    ...PAIN, "sick", "feel ill", "im ill", "is ill", "maysakit", "masama ang pakiramdam", "masama pakiramdam", "dili maayo ang akong gibati", "daot akong lawas", "unwell", "not feeling well", "not feel well", "dont feel well", "dont feel good", "feel sick", "lain akong gibati", "lain ang akong gibati", "lain akong lawas",
];

// ---------- Matching ----------

/** Lower case, no accents, letters and digits only. Hyphens stay, because they can mean "one word" or "two words". */
function clean(text) {
    return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'\u2018\u2019`]/g, "")
        .replace(/[\u2010-\u2015]/g, "-").replace(/[^a-z0-9*-]+/g, " ").trim();
}

/** Makes common spellings equal, so "lisud/lisod" and "check/chek" need one entry. */
function foldSpelling(text) {
    return text.replace(/ck/g, "k").replace(/c/g, "k").replace(/ph/g, "f").replace(/v/g, "b").replace(/z/g, "s")
        .replace(/o/g, "u").replace(/e/g, "i").replace(/([a-z])\1+/g, "$1");
}

// Texters split these off: "magpa bakuna", "na kuryente".
const SPLIT_PREFIX = /\b(magpa|nagpa|mag|nag|naka|maka|pa|na|ma|gi|ga|ka) (?=[a-z])/g;

/** The same text read three ways: hyphens as spaces, hyphens removed, and split prefixes joined. */
function readings(text) {
    const cleaned = clean(text).replace(/\*/g, " ");
    const spaced = cleaned.replace(/-/g, " ");
    const versions = new Set([spaced, cleaned.replace(/-/g, ""), spaced.replace(SPLIT_PREFIX, "$1")]
        .map((version) => foldSpelling(version.replace(/ +/g, " ").trim())));
    return ` ${[...versions].join(" | ")} `;
}

function toPattern(words) {
    const parts = words.map((word) => foldSpelling(clean(word).replace(/-/g, " ")).replace(/\*/g, "[a-z0-9]*"));
    return new RegExp(` (?:${[...new Set(parts)].join("|")})(?= )`);
}

const prepare = (rule) => ({ ...rule, patterns: (rule.all ?? [rule.any]).map(toPattern) });
const applies = (rule, text) => rule.patterns.every((pattern) => pattern.test(text));

// Built once when the page loads, so each keystroke only runs the ready patterns.
const emergencyRules = EMERGENCIES.map(prepare);
const serviceRules = SERVICE_RULES.map(prepare);
const generalVisit = toPattern(GENERAL_VISIT);

function findServices(text) {
    const scores = new Map();
    for (const rule of serviceRules) {
        if (applies(rule, text)) scores.set(rule.service, Math.max(rule.score, scores.get(rule.service) ?? 0));
    }
    if (scores.size === 0 && generalVisit.test(text)) return ["consultation"];
    return [...scores].sort((a, b) => b[1] - a[1]).slice(0, MAX_SERVICES).map(([service]) => service);
}

/**
 * Returns { emergency, services }: services is best match first, at most two.
 * An emergency still lists services, so the page can show both.
 */
export function matchPhrase(text) {
    if (typeof text !== "string") return { emergency: false, services: [] };
    const ready = readings(text.slice(0, MAX_LENGTH));
    return {
        emergency: emergencyRules.some((rule) => applies(rule, ready)),
        services: findServices(ready),
    };
}
