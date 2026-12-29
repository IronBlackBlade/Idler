/* ======================================================
   SZACOWANY EXP NA GODZINĘ: kopalnia, zielarstwo, łowienie (0.4.1)
   ------------------------------------------------------
   Tak jak przy polowaniu pokazujemy przybliżony zysk, tutaj liczymy
   ŚREDNI EXP PROFESJI jednego obszaru:
     EXP na cykl  = oczekiwany EXP z wypadających zasobów
                    (podstawowy + szansa na rzadki/wyjątkowy/skarb),
     cykli na godz. = 3600 s / czas jednego cyklu (z premiami do szybkości),
     EXP na godz.  = EXP na cykl x cykle na godzinę.
   Funkcje tylko CZYTAJĄ dane gry - nic nie zmieniają w postaci ani w grze.
   ====================================================== */

/* Skąd bierze się premia do szybkości (te same źródła, co w begin*Cycle). */
const GATHERING_EXP_ESTIMATE_CONFIG = {
    mining: {
        expField: "miningExp",
        potionEffect: "mining_speed",
        toolId: "pickaxe",
        toolBonus: "miningSpeedPercent",
        setBonus: "miningSpeedPercent",
        professionId: "mining"
    },
    herbalism: {
        expField: "herbalismExp",
        potionEffect: "herbalism_speed",
        toolId: "sickle",
        toolBonus: "herbalismSpeedPercent",
        setBonus: "herbalismSpeedPercent",
        professionId: "herbalism"
    },
    fishing: {
        expField: "fishingExp",
        potionEffect: "fishing_speed",
        toolId: "fishingRod",
        toolBonus: "fishingSpeedPercent",
        setBonus: null,
        professionId: "fishing"
    }
};

/* Średnia wartość pola z listy losowanej wagami (tak jak chooseWeighted...Drop). */
function getWeightedAverageDropValue(dropList, field) {
    if (!Array.isArray(dropList) || dropList.length === 0) return 0;

    const totalWeight = dropList.reduce((sum, drop) => sum + Math.max(0, Number(drop.weight) || 0), 0);

    if (totalWeight <= 0) return Number(dropList[0][field]) || 0;

    return dropList.reduce(
        (sum, drop) => sum + (Math.max(0, Number(drop.weight) || 0) / totalWeight) * (Number(drop[field]) || 0),
        0
    );
}

function getGatheringChanceFraction(percent) {
    return Math.min(1, Math.max(0, Number(percent) || 0) / 100);
}

function getGatheringSpeedBonusPercent(config) {
    const safe = value => Math.max(0, Number(value) || 0);

    const potion = typeof getActivePotionEffectValue === "function"
        ? getActivePotionEffectValue(config.potionEffect)
        : 0;
    const tool = typeof getProfessionToolBonus === "function"
        ? getProfessionToolBonus(config.toolId, config.toolBonus)
        : 0;
    const set = config.setBonus && typeof getActiveEquipmentSetActivityBonus === "function"
        ? getActiveEquipmentSetActivityBonus(config.setBonus)
        : 0;
    const skill = typeof getGatheringSpeedSkillBonus === "function"
        ? getGatheringSpeedSkillBonus()
        : 0;

    const profession = config.professionId && typeof getProfessionSkillBonus === "function"
        ? getProfessionSkillBonus(config.professionId, "speedPercent")
        : 0;

    return safe(potion) + safe(tool) + safe(set) + safe(skill) + safe(profession);
}

/* Szansa na rzadkie ryby i skarby zależy od przynęty i wędki (jak w completeFishingCycle). */
function getFishingEstimateChances(area) {
    const bait = typeof getFishingBait === "function" && player.fishing
        ? getFishingBait(player.fishing.activeBaitId)
        : null;
    const usedBait = bait && typeof getFishingBaitQuantity === "function" && getFishingBaitQuantity(bait.itemId) > 0
        ? bait
        : null;
    const toolRare = typeof getProfessionToolBonus === "function"
        ? getProfessionToolBonus("fishingRod", "rareFishChancePercent")
        : 0;
    const rare = Math.max(0, Number(area.rareChance) || 0)
        + Math.max(0, Number(usedBait && usedBait.rareChanceBonus) || 0)
        + Math.max(0, Number(toolRare) || 0);
    const baseTreasure = (Number(area.treasureChance) || 0) + (Number(usedBait && usedBait.treasureChanceBonus) || 0);
    const treasure = typeof getCompanionFishTreasureChance === "function"
        ? getCompanionFishTreasureChance(baseTreasure)
        : baseTreasure;

    return { rare, treasure };
}

/*
 * kind: "mining" | "herbalism" | "fishing", area: obszar z danych gry.
 * Zwraca { rawPerCycle, expPerCycle, cycleSeconds, expPerHour } albo null.
 */
function estimateGatheringAreaExp(kind, area) {
    const config = GATHERING_EXP_ESTIMATE_CONFIG[kind];

    if (!config || !area) return null;

    const field = config.expField;
    let raw = getWeightedAverageDropValue(area.basicDrops, field);

    if (kind === "fishing") {
        const chances = getFishingEstimateChances(area);
        raw += getGatheringChanceFraction(chances.rare) * getWeightedAverageDropValue(area.rareDrops, field);
        raw += getGatheringChanceFraction(chances.treasure) * getWeightedAverageDropValue(area.treasureDrops, field);
    } else {
        const rareChance = typeof getCompanionGatherRareChance === "function"
            ? getCompanionGatherRareChance(area.rareChance || 0)
            : (area.rareChance || 0);

        raw += getGatheringChanceFraction(rareChance) * getWeightedAverageDropValue(area.rareDrops, field);
        raw += getGatheringChanceFraction(area.exceptionalChance) * getWeightedAverageDropValue(area.exceptionalDrops, field);
    }

    const scale = typeof REWARD_SCALE !== "undefined" && REWARD_SCALE && Number(REWARD_SCALE.professionExp) > 0
        ? Number(REWARD_SCALE.professionExp)
        : 1;
    const withBonus = typeof applyProfessionExperienceBonus === "function"
        ? applyProfessionExperienceBonus(raw * scale)
        : raw * scale;

    const baseMs = Math.max(1000, (Number(area.durationSeconds) || 0) * 1000);
    const cycleMs = Math.max(1000, Math.round(baseMs / (1 + getGatheringSpeedBonusPercent(config) / 100)));

    return {
        rawPerCycle: raw,
        expPerCycle: withBonus,
        cycleSeconds: cycleMs / 1000,
        expPerHour: withBonus * (3600000 / cycleMs)
    };
}

/* Kafelek do karty obszaru (HTML jako tekst). */
function getGatheringAreaExpHtml(kind, area) {
    let estimate = null;

    try {
        estimate = estimateGatheringAreaExp(kind, area);
    } catch (error) {
        estimate = null;
    }

    const text = estimate && estimate.expPerHour > 0 && typeof formatLocationHourlyEstimate === "function"
        ? formatLocationHourlyEstimate(estimate.expPerHour) + " / h"
        : "—";

    return `<span class="gathering-exp-estimate" title="Średni EXP profesji na godzinę przy obecnych premiach do szybkości, szansach i umiejętnościach (przybliżenie)">
        Średni EXP:
        <strong>${text}</strong>
    </span>${kind !== "fishing" && typeof getGatheringAreaMasteryHtml === "function" ? getGatheringAreaMasteryHtml(kind, area) : ""}`;
}
