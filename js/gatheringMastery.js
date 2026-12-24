/*
 * Opanowanie obszarów zawodów zbierackich (kopalnia, zielarstwo, łowienie).
 *
 * Każdy obszar ma licznik zdobytych surowców (player.<zawód>.statistics.resourcesByArea).
 * Każda zdobyta sztuka dodaje 0,05% opanowania; po GATHERING_MASTERY_REQUIRED (2000) sztukach obszar jest opanowany w 100%, a kolejne progi
 * (25/50/75/100%) dają stałe premie, które działają podczas pracy w tym obszarze.
 * Premie są doliczane w getProfessionSkillBonus(), więc działają też offline.
 * Istniejące zapisy: licznik startuje od liczby ukończonych cykli (dolne oszacowanie).
 */

const GATHERING_MASTERY_REQUIRED = 2000; // każda sztuka = 0,05% opanowania

const GATHERING_MASTERY_PROFESSIONS = Object.freeze({
    mining: { statKey: "resourcesByArea", label: "surowców" },
    herbalism: { statKey: "resourcesByArea", label: "składników" },
    fishing: { statKey: "resourcesByArea", label: "ryb" }
});

const GATHERING_MASTERY_REWARDS = Object.freeze([
    { threshold: 25, label: "EXP zawodu +5%", bonuses: { expPercent: 5 } },
    { threshold: 50, label: "Szybkość +5%", bonuses: { speedPercent: 5 } },
    { threshold: 75, label: "Rzadkie +2%", bonuses: { rareChanceBonus: 2 } },
    { threshold: 100, label: "Podwójny zbiór +5%", bonuses: { doubleYieldChancePercent: 5 } }
]);

function getGatheringMasteryStatistics(professionId) {
    const config = GATHERING_MASTERY_PROFESSIONS[professionId];
    const state = typeof player !== "undefined" && player ? player[professionId] : null;
    if (!config || !state || !state.statistics || typeof state.statistics !== "object") {
        return null;
    }
    const statistics = state.statistics;
    if (!statistics.resourcesByArea || typeof statistics.resourcesByArea !== "object" || Array.isArray(statistics.resourcesByArea)) {
        const seeded = {};
        const cycles = statistics.cyclesByArea && typeof statistics.cyclesByArea === "object" ? statistics.cyclesByArea : {};
        Object.keys(cycles).forEach((areaId) => {
            seeded[areaId] = Math.max(0, Math.floor(Number(cycles[areaId]) || 0));
        });
        statistics.resourcesByArea = seeded;
    }
    return statistics;
}

function getGatheringMasteryCount(professionId, areaId) {
    const statistics = getGatheringMasteryStatistics(professionId);
    if (!statistics || !areaId) {
        return 0;
    }
    return Math.max(0, Math.floor(Number(statistics.resourcesByArea[areaId]) || 0));
}

function getGatheringMasteryPercent(professionId, areaId) {
    return Math.min(100, (getGatheringMasteryCount(professionId, areaId) / GATHERING_MASTERY_REQUIRED) * 100);
}

function recordGatheringMastery(professionId, areaId, quantity) {
    const statistics = getGatheringMasteryStatistics(professionId);
    const safe = Math.max(0, Math.floor(Number(quantity) || 0));
    if (!statistics || !areaId || safe <= 0) {
        return;
    }
    statistics.resourcesByArea[areaId] = (Number(statistics.resourcesByArea[areaId]) || 0) + safe;
}

/* Premia z opanowania aktywnego (albo wybranego) obszaru danego zawodu. */
function getGatheringMasteryBonus(professionId, effectKey) {
    const state = typeof player !== "undefined" && player ? player[professionId] : null;
    if (!state || !GATHERING_MASTERY_PROFESSIONS[professionId]) {
        return 0;
    }
    const areaId = state.activeAreaId || state.selectedAreaId;
    const percent = getGatheringMasteryPercent(professionId, areaId);
    return GATHERING_MASTERY_REWARDS
        .filter((reward) => percent >= reward.threshold)
        .reduce((sum, reward) => sum + (Number(reward.bonuses[effectKey]) || 0), 0);
}

function getGatheringAreaMasteryHtml(professionId, area) {
    if (!GATHERING_MASTERY_PROFESSIONS[professionId] || !area) {
        return "";
    }
    const count = getGatheringMasteryCount(professionId, area.id);
    const percent = getGatheringMasteryPercent(professionId, area.id);
    const shownPercent = (Math.round(percent * 100) / 100).toLocaleString("pl-PL", { maximumFractionDigits: 2 });
    const next = GATHERING_MASTERY_REWARDS.find((reward) => percent < reward.threshold);
    const earned = GATHERING_MASTERY_REWARDS.filter((reward) => percent >= reward.threshold)
        .map((reward) => reward.label).join(", ");

    return '<div class="gathering-mastery">' +
        '<div class="gathering-mastery-head"><span>Opanowanie obszaru</span><strong>' +
        shownPercent + "%</strong></div>" +
        '<div class="gathering-mastery-bar"><div style="width:' + percent.toFixed(2) + '%"></div></div>' +
        '<small>' + (earned ? "Premie: " + earned + ". " : "") +
        (next ? "Następna (" + next.threshold + "%): " + next.label + "." : "Obszar opanowany!") +
        "</small></div>";
}
