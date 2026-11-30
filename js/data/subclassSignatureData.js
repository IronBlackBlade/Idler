/*
 * Sygnaturowe umiejętności podklas: każda podklasa ma 2 pasywki z unikalną
 * MECHANIKĄ (a nie tylko kolejnym procentem), dzięki czemu dwie podklasy tej
 * samej klasy grają inaczej. Matematyka: js/core/signatureCore.js, podpięcie
 * w walce: js/subclassSignatures.js.
 *
 * Wiersz: [id, nazwa, kolumna, poziom postaci, maks. poziom, klucz mechaniki, wartość/poziom, opis]
 */
const SUBCLASS_SIGNATURE_ROWS = {
    warrior_berserker: [
        ["ber_blood_frenzy", "Szał krwi", "offense", 54, 3, "lowHpDamage", 1.5, "Za każde 10% brakującego HP zadajesz o 1,5% więcej obrażeń za każdy poziom."],
        ["ber_bloodlust", "Krwiożerczość", "support", 60, 3, "killHeal", 2, "Po pokonaniu przeciwnika odzyskujesz 2% maks. HP za każdy poziom."]
    ],
    warrior_slayer: [
        ["sl_beast_slayer", "Zabójca bestii", "offense", 60, 3, "bossDamage", 5, "Zadajesz o 5% więcej obrażeń bossom i elitom za każdy poziom."],
        ["sl_finisher", "Dobijanie", "offense", 56, 3, "executeDamage", 6, "Zadajesz o 6% więcej obrażeń przeciwnikom poniżej 30% HP za każdy poziom."]
    ],
    hunter_archer: [
        ["arc_focus", "Skupienie", "offense", 58, 3, "focusDamage", 1.5, "Każde kolejne trafienie tego samego przeciwnika zwiększa obrażenia o 1,5% za każdy poziom (maks. 5 ładunków)."],
        ["arc_evasive_shot", "Strzał z uniku", "support", 66, 3, "dodgeCounter", 6, "Po uniku następny atak zadaje o 6% więcej obrażeń za każdy poziom."]
    ],
    hunter_crossbowman: [
        ["xb_heavy_bolt", "Ciężki bełt", "offense", 56, 3, "openingStrike", 8, "Pierwszy atak na każdego przeciwnika zadaje o 8% więcej obrażeń za każdy poziom."],
        ["xb_blood_bolt", "Krwiopijca", "support", 62, 3, "critLifesteal", 4, "Trafienia krytyczne leczą Cię za 4% zadanych obrażeń za każdy poziom."]
    ],
    mage_warlock: [
        ["wl_arcane_overflow", "Przepełnienie arkanów", "offense", 56, 3, "fullManaDamage", 4, "Gdy masz co najmniej 70% many, zadajesz o 4% więcej obrażeń za każdy poziom."],
        ["wl_soul_siphon", "Wyssanie duszy", "support", 62, 3, "killMana", 3, "Po pokonaniu przeciwnika odzyskujesz 3% maks. many za każdy poziom."]
    ],
    mage_druid: [
        ["dr_wild_growth", "Dzika regeneracja", "support", 56, 3, "combatRegen", 0.4, "Co turę przeciwnika odnawiasz 0,4% maks. HP za każdy poziom."],
        ["dr_thorn_bark", "Kolczasta kora", "support", 62, 3, "thorns", 5, "Oddajesz atakującemu 5% otrzymanych obrażeń za każdy poziom."]
    ],
    guardian_bastion: [
        ["bas_shield_block", "Zasłona tarczą", "support", 56, 3, "blockChance", 4, "Masz 4% szansy za każdy poziom na zablokowanie połowy obrażeń."],
        ["bas_final_bulwark", "Ostatni bastion", "support", 64, 3, "lowHpReduction", 4, "Poniżej 40% HP otrzymujesz o 4% mniej obrażeń za każdy poziom."]
    ],
    guardian_light: [
        ["lt_holy_mending", "Święte uzdrowienie", "support", 56, 3, "damageHeal", 6, "Uzdrawiasz 6% otrzymanych obrażeń za każdy poziom."],
        ["lt_retribution", "Sprawiedliwy odwet", "offense", 62, 3, "retribution", 6, "Po otrzymaniu ciosu następny atak zadaje o 6% więcej obrażeń za każdy poziom."]
    ],
    rogue_poisoner: [
        ["po_venom_power", "Jad potęgi", "offense", 56, 3, "dotDamage", 10, "Obrażenia z krwawienia, podpalenia i trucizny są większe o 10% za każdy poziom."],
        ["po_weakening_toxin", "Osłabiająca toksyna", "support", 62, 3, "enemyWeaken", 3, "Przeciwnicy zadają Ci o 3% mniej obrażeń za każdy poziom."]
    ],
    rogue_assassin: [
        ["as_backstab", "Cios w plecy", "offense", 56, 3, "fullHpCrit", 4, "Masz dodatkowe 4% szansy na krytyk za każdy poziom przeciwko przeciwnikom z ponad 90% HP."],
        ["as_momentum", "Pęd zabójcy", "offense", 62, 3, "killMomentum", 6, "Po pokonaniu przeciwnika następny atak zadaje o 6% więcej obrażeń za każdy poziom."]
    ]
};

/*
 * Wyróżniające pasywki KLAS (bez podklasy), po jednej na klasę, od poziomu 16.
 * Wiersz: [id, nazwa, gałąź, poziom postaci, maks. poziom, klucz mechaniki, wartość/poziom, opis]
 */
const CLASS_SIGNATURE_ROWS = {
    warrior: [
        ["war_momentum", "Rozpęd", "offensive_arts", 16, 3, "streakDamage", 2, "Każde kolejne zabójstwo z rzędu zwiększa obrażenia o 2% za każdy poziom (maks. 5 ładunków, zerowane po śmierci)."]
    ],
    hunter: [
        ["hun_clear_shot", "Czysty strzał", "offensive_arts", 16, 3, "healthyDamage", 4, "Gdy masz co najmniej 90% HP, zadajesz o 4% więcej obrażeń za każdy poziom."]
    ],
    mage: [
        ["mag_mana_flow", "Przepływ many", "defensive_arts", 16, 3, "manaFlow", 1, "Co turę przeciwnika odzyskujesz 1% maks. many za każdy poziom."]
    ],
    guardian: [
        ["grd_bracing", "Zaparcie", "defensive_arts", 16, 3, "braceReduction", 2, "Każdy otrzymany cios w walce z jednym przeciwnikiem zmniejsza kolejne obrażenia o 2% za każdy poziom (maks. 5 ładunków)."]
    ],
    rogue: [
        ["rog_slippery", "Śliskie palce", "defensive_arts", 16, 3, "dodgeHeal", 1, "Każdy unik leczy Cię za 1% maks. HP za każdy poziom."]
    ]
};

/*
 * Wyświetlanie: ikona i szablon wartości dla każdego klucza mechaniki.
 * {v} = łączna wartość na danym poziomie umiejętności (poziom × wartość/poziom).
 */
const SIGNATURE_DISPLAY = {
    lowHpDamage: { icon: "🩸", text: "+{v}% obrażeń za każde 10% brakującego HP" },
    killHeal: { icon: "🍖", text: "+{v}% maks. HP po zabójstwie" },
    bossDamage: { icon: "👹", text: "+{v}% obrażeń bossom i elitom" },
    executeDamage: { icon: "🪓", text: "+{v}% obrażeń celom poniżej 30% HP" },
    focusDamage: { icon: "🎯", text: "+{v}% obrażeń za każde trafienie z rzędu (maks. 5×)" },
    dodgeCounter: { icon: "↩️", text: "+{v}% obrażeń następnego ataku po uniku" },
    openingStrike: { icon: "🔩", text: "+{v}% obrażeń pierwszego ataku" },
    critLifesteal: { icon: "🦇", text: "{v}% zadanych obrażeń krytycznych leczy" },
    fullManaDamage: { icon: "🔮", text: "+{v}% obrażeń przy ≥70% many" },
    killMana: { icon: "👻", text: "+{v}% maks. many po zabójstwie" },
    combatRegen: { icon: "🌿", text: "+{v}% maks. HP na turę wroga" },
    thorns: { icon: "🌵", text: "{v}% otrzymanych obrażeń wraca do wroga" },
    blockChance: { icon: "🛡️", text: "{v}% szansy na zablokowanie połowy obrażeń" },
    lowHpReduction: { icon: "🏰", text: "-{v}% otrzymywanych obrażeń poniżej 40% HP" },
    damageHeal: { icon: "💞", text: "{v}% otrzymanych obrażeń leczy" },
    retribution: { icon: "⚖️", text: "+{v}% obrażeń następnego ataku po otrzymaniu ciosu" },
    dotDamage: { icon: "☠️", text: "+{v}% obrażeń z krwawienia, podpalenia i trucizny" },
    enemyWeaken: { icon: "🧪", text: "-{v}% obrażeń zadawanych Ci przez wrogów" },
    fullHpCrit: { icon: "🗡️", text: "+{v}% szansy na krytyk przeciw celom >90% HP" },
    killMomentum: { icon: "💨", text: "+{v}% obrażeń następnego ataku po zabójstwie" },
    streakDamage: { icon: "🔥", text: "+{v}% obrażeń za każde zabójstwo z rzędu (maks. 5×)" },
    healthyDamage: { icon: "🏹", text: "+{v}% obrażeń przy ≥90% HP" },
    manaFlow: { icon: "🌀", text: "+{v}% maks. many na turę wroga" },
    braceReduction: { icon: "🧱", text: "-{v}% obrażeń za każdy otrzymany cios (maks. 5×)" },
    dodgeHeal: { icon: "🤸", text: "+{v}% maks. HP za każdy unik" }
};

function formatSignatureDetail(key, perLevel, level) {
    const display = SIGNATURE_DISPLAY[key];

    if (!display) return "";

    const total = Math.round(perLevel * level * 100) / 100;

    return display.text.replace("{v}", String(total).replace(".", ","));
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = { SUBCLASS_SIGNATURE_ROWS, CLASS_SIGNATURE_ROWS, SIGNATURE_DISPLAY, formatSignatureDetail };
}
