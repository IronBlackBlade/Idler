/*
 * Talenty towarzyszy (dane konfiguracyjne).
 *
 * Każdy towarzysz ma dwie ścieżki specjalizacji. Na poziomach 3, 6 i 9 gracz wybiera
 * jeden z dwóch talentów (po jednym z każdej ścieżki), więc na każdym progu decyduje,
 * w którą stronę rozwinąć towarzysza. Talent dodaje stałą wartość do wskazanego bonusu
 * (klucze bonusów: COMPANION_BONUS_INFO w js/core/companionCore.js). Sumy talentów jednej
 * ścieżki to ok. 50–60% maksymalnego bonusu bazowego, więc specjalizują, a nie podwajają siłę.
 *
 * Format talentu (generowany z opisu ścieżek poniżej):
 *   { id, companionId, level, path, name, icon, description, effects: { klucz: wartość } }
 *
 * Nowy talent = nowy wpis w `tiers` ścieżki; nowa ścieżka = nowy wpis w `paths`.
 */
(function (root) {
    const TALENT_LEVELS = Object.freeze([3, 6, 9]);

    /* companionId → ścieżki; w każdej: klucz bonusu, ikona i 3 progi { name, text, value }. */
    const PATHS = {
        fox: [
            { key: "encounterLuck", icon: "🍀", tiers: [
                { name: "Wyczulony nos", text: "Wyczuwa rzadkie ślady na szlaku.", value: 5 },
                { name: "Łowca okazji", text: "Prowadzi Cię prosto do niezwykłych spotkań.", value: 8 },
                { name: "Szczęście lisa", text: "Fortuna sprzyja każdemu Twojemu krokowi.", value: 12 }
            ] },
            { key: "rareLoot", icon: "✨", tiers: [
                { name: "Łapczywe łapy", text: "Złoci przeciwnicy gubią więcej łupów.", value: 5 },
                { name: "Kieszonkowiec", text: "Wyciąga z potworów to, co najcenniejsze.", value: 8 },
                { name: "Skarbnik leśny", text: "Żaden błyszczący łup mu nie umknie.", value: 12 }
            ] }
        ],
        wolf: [
            { key: "hpRegen", icon: "🩹", tiers: [
                { name: "Ciepłe futro", text: "Lepiej goi Twoje rany na postoju.", value: 0.06 },
                { name: "Opiekun stada", text: "Pilnuje, byś szybko wracał do sił.", value: 0.09 },
                { name: "Wilczy instynkt", text: "Regeneracja jak u prawdziwego przywódcy watahy.", value: 0.12 }
            ] },
            { key: "bossDamage", icon: "🗡️", tiers: [
                { name: "Zew polowania", text: "Wzmacnia Twoje ciosy przeciw elitom i bossom.", value: 3 },
                { name: "Alfa", text: "Wataha atakuje razem z Tobą.", value: 5 },
                { name: "Pogromca bestii", text: "Wielkie potwory drżą na jego widok.", value: 8 }
            ] }
        ],
        owl: [
            { key: "offlineGold", icon: "💰", tiers: [
                { name: "Księgowa nocy", text: "Dolicza trochę złota za czas nieobecności.", value: 1.5 },
                { name: "Skarbnica", text: "Nocą pilnuje Twojego majątku.", value: 2 },
                { name: "Złote oko", text: "Nic nie ujdzie jej uwadze, gdy Cię nie ma.", value: 2.5 }
            ] },
            { key: "offlineExp", icon: "📘", tiers: [
                { name: "Nocny uczeń", text: "Za czas offline dopisuje Ci trochę EXP-a.", value: 1.5 },
                { name: "Mądrość puszczy", text: "Uczy Cię, gdy śpisz.", value: 2 },
                { name: "Wszechwiedząca", text: "Każda godzina nieobecności zamienia się w wiedzę.", value: 2.5 }
            ] }
        ],
        dragon: [
            { key: "dungeonKey", icon: "🔑", tiers: [
                { name: "Nos na klucze", text: "Wyczuwa klucze ukryte w łupach bossów.", value: 6 },
                { name: "Strażnik wrót", text: "Zna drogę do zamkniętych lochów.", value: 9 },
                { name: "Klucznik smoków", text: "Żaden loch nie oprze się jego pazurom.", value: 12 }
            ] },
            { key: "bossGold", icon: "👑", tiers: [
                { name: "Smocza łapczywość", text: "Boss gubi więcej złota.", value: 5 },
                { name: "Skarbiec bestii", text: "Wydobywa złoto z pokonanych bossów.", value: 8 },
                { name: "Władca skarbca", text: "Hojny łup z każdego bossa.", value: 12 }
            ] }
        ],
        otter: [
            { key: "baitSave", icon: "🎣", tiers: [
                { name: "Oszczędna łapka", text: "Częściej ratuje przynętę z haczyka.", value: 4 },
                { name: "Mistrz przynęt", text: "Wie, jak zagrać z rybą bez strat.", value: 6 },
                { name: "Rzeczny gospodarz", text: "Prawie nic z przynęty się nie marnuje.", value: 9 }
            ] },
            { key: "fishTreasure", icon: "💎", tiers: [
                { name: "Nurek", text: "Częściej wyławia skarby z dna.", value: 15 },
                { name: "Poszukiwacz wraków", text: "Zna miejsca, gdzie woda chowa skarby.", value: 25 },
                { name: "Skarb głębin", text: "Dno rzeki niczego przed nim nie ukrywa.", value: 40 }
            ] }
        ],
        bear: [
            { key: "gatherRare", icon: "💠", tiers: [
                { name: "Nos do rud", text: "Częściej znajduje rzadkie materiały.", value: 8 },
                { name: "Tropiciel żył", text: "Wskazuje najbogatsze złoża i zagajniki.", value: 12 },
                { name: "Serce góry", text: "Rzadkie materiały same wpadają w łapy.", value: 20 }
            ] },
            { key: "gatherExtra", icon: "📦", tiers: [
                { name: "Silne łapy", text: "Czasem wynosi dodatkową porcję zwykłych materiałów.", value: 3 },
                { name: "Juczny miś", text: "Dźwiga więcej, niż zdołałbyś sam.", value: 5 },
                { name: "Spichlerz zimowy", text: "Zawsze wraca z pełnymi łapami.", value: 7 }
            ] }
        ],
        eagle: [
            { key: "encounterLuck", icon: "🍀", tiers: [
                { name: "Sokole oko", text: "Wypatruje rzadkie spotkania z oddali.", value: 3 },
                { name: "Zwiadowca", text: "Znajduje okazje, zanim ktoś inny je zauważy.", value: 5 },
                { name: "Władca przestworzy", text: "Z góry widać każdą szansę.", value: 7 }
            ] },
            { key: "dungeonKey", icon: "🔑", tiers: [
                { name: "Posłaniec lochów", text: "Szuka kluczy w ruinach.", value: 3 },
                { name: "Strażnik klucza", text: "Przynosi je w szponach z najdalszych zakątków.", value: 5 },
                { name: "Orle wrota", text: "Otwiera drogę do kolejnych lochów.", value: 7 }
            ] }
        ],
        phoenix: [
            { key: "hpRegen", icon: "🩹", tiers: [
                { name: "Żar odrodzenia", text: "Rany zasklepiają się szybciej.", value: 0.03 },
                { name: "Płomień życia", text: "Ogrzewa Cię w czasie odpoczynku.", value: 0.05 },
                { name: "Wieczny ogień", text: "Zdrowie wraca niemal samo.", value: 0.07 }
            ] },
            { key: "offlineReward", icon: "🌙", tiers: [
                { name: "Popiół i żar", text: "Podczas nieobecności zbiera trochę więcej nagród.", value: 0.6 },
                { name: "Nocny płomień", text: "Pilnuje obozu aż do świtu.", value: 0.9 },
                { name: "Świt feniksa", text: "Każdy powrót to hojniejsza nagroda.", value: 1.5 }
            ] }
        ]
    };

    /* Rozwija opis ścieżek w listę talentów: companionId → { poziom: [talentA, talentB] }. */
    function buildTalents() {
        const result = {};
        Object.keys(PATHS).forEach(companionId => {
            result[companionId] = {};
            TALENT_LEVELS.forEach((level, tierIndex) => {
                result[companionId][level] = PATHS[companionId].map((path, pathIndex) => {
                    const tier = path.tiers[tierIndex];
                    return Object.freeze({
                        id: companionId + "_" + path.key + "_" + level,
                        companionId,
                        level,
                        path: pathIndex === 0 ? "A" : "B",
                        name: tier.name,
                        icon: path.icon,
                        description: tier.text,
                        effects: Object.freeze({ [path.key]: tier.value })
                    });
                });
            });
        });
        return result;
    }

    const COMPANION_TALENTS = buildTalents();

    const api = { COMPANION_TALENT_LEVELS: TALENT_LEVELS, COMPANION_TALENTS };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }

    Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this);
