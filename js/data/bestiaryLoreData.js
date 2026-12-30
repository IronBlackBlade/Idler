/* ======================================================
   VELMORA - BESTIARIUSZ: model danych (wersja 0.4.0)
   ------------------------------------------------------
   To są TYLKO teksty fabularne. Statystyki, dropy i walka zostają
   w js/data/locations/ i js/data/dungeonsData.js (nic tam nie zmieniamy).

   Klucz wpisu = istniejące ID przeciwnika lub bossa z gry
   (np. "beetle", "goblin_chief", "goblin_watcher").

   Wpisy dopisują pliki js/data/bestiaryLore/*.js za pomocą
   defineBestiaryCreature() i defineBestiaryBoss().

   Dwa stopnie odkrycia:
     1) spotkanie  -> pokazujemy: wygląd, region, krótką charakterystykę (pole "look", "trait")
     2) pokonanie  -> pełna historia (pola w "defeat")
   ====================================================== */

const BESTIARY_CATEGORIES = [
    { id: "nature", icon: "🐾", name: "Stworzenia naturalne" },
    { id: "flow", icon: "🌊", name: "Istoty zmienione przez Przepływ" },
    { id: "construct", icon: "⚙️", name: "Konstrukty dawnych cywilizacji" },
    { id: "anomaly", icon: "🔔", name: "Istoty Echa i anomalie" },
    { id: "undead", icon: "💀", name: "Nieumarli" }
];

/* Jak stworzenie zachowuje się wobec bohatera. */
const BESTIARY_AGGRESSION_LABELS = {
    aggressive: "Agresywne z natury",
    territorial: "Broni swojego terenu",
    passive: "Nie jest agresywne z natury"
};

/* Loch -> region, w którym leży jego wejście (do filtrowania po regionie). */
const BESTIARY_DUNGEON_REGIONS = {
    goblinHideout: "forest",
    koboldTunnels: "cave",
    guardianSanctum: "ruins",
    frostCitadel: "ice",
    volcanoHeart: "volcano",
    abyssCitadel: "abyss",
    deepPalace: "sunkenKingdom",
    prismaticSpire: "crystalPeaks",
    titanForge: "forgottenDepths",
    lightningCitadel: "stormySkies"
};

const BESTIARY_LORE = {};

/*
 * Zwykły przeciwnik.
 * fields: look (wygląd), trait (krótka charakterystyka) - widoczne po spotkaniu;
 *         origin, habitat, behavior, food, flow, echo, trivia - po pokonaniu
 *         (food/flow/echo/trivia są opcjonalne).
 */
function defineBestiaryCreature(id, type, regions, aggression, fields, dungeonId) {
    BESTIARY_LORE[id] = {
        id,
        type,
        isBoss: false,
        regions,
        dungeonId: dungeonId || null,
        aggression,
        encounter: { look: fields.look, trait: fields.trait },
        defeat: {
            origin: fields.origin,
            habitat: fields.habitat,
            behavior: fields.behavior,
            food: fields.food || null,
            flow: fields.flow || null,
            echo: fields.echo || null,
            trivia: fields.trivia || null
        }
    };
}

/*
 * Boss.
 * encounter: story (podstawowa historia), place (opis miejsca), meaning (znaczenie bossa)
 * defeat: origin, role, reason, ancient (dawne cywilizacje), flowEcho, placeHistory,
 *         trueNature, secret, outcome (znaczenie pokonania)
 */
function defineBestiaryBoss(id, type, regions, fields, dungeonId) {
    BESTIARY_LORE[id] = {
        id,
        type,
        isBoss: true,
        regions,
        dungeonId: dungeonId || null,
        aggression: fields.aggression || "territorial",
        encounter: { story: fields.story, place: fields.place, meaning: fields.meaning },
        defeat: {
            origin: fields.origin,
            role: fields.role,
            reason: fields.reason,
            ancient: fields.ancient,
            flowEcho: fields.flowEcho,
            placeHistory: fields.placeHistory,
            trueNature: fields.trueNature,
            secret: fields.secret,
            outcome: fields.outcome
        }
    };
}
