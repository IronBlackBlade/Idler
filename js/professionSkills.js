/*
 * Drzewka umiejętności zawodów: logika (dane w js/data/professionSkillsData.js).
 *
 * Punkty zawodu NIE są przechowywane: dostępne = floor(poziom/3) + floor(poziom/10) - suma kosztów nauczonych
 * umiejętności tego zawodu. Dzięki temu reset jest darmowy, a punkty nigdy się nie rozjeżdżają.
 * Zapis: player.professionSkills = { "<id umiejętności>": poziom }.
 */

/* Skąd brać poziom zawodu dla danego drzewka. */
const PROFESSION_LEVEL_GETTERS = {
    mining: () => player.mining?.level,
    herbalism: () => player.herbalism?.level,
    fishing: () => player.fishing?.level,
    garden: () => player.garden?.level,
    alchemy: () => player.alchemy?.level,
    cooking: () => player.cooking?.level
};

function getProfessionSkillTree(treeId) {
    return professionSkillTrees[treeId] || null;
}

function getProfessionSkillDefinition(skillId) {
    for (const tree of Object.values(professionSkillTrees)) {
        const skill = tree.skills.find(entry => entry.id === skillId);
        if (skill) {
            return { tree, skill };
        }
    }
    return null;
}

function ensureProfessionSkillsState() {
    if (!player.professionSkills || typeof player.professionSkills !== "object" || Array.isArray(player.professionSkills)) {
        player.professionSkills = {};
    }
    return player.professionSkills;
}

function getProfessionLevel(treeId) {
    const getter = PROFESSION_LEVEL_GETTERS[treeId];
    return Math.max(1, Math.floor(Number(getter ? getter() : 1) || 1));
}

function getProfessionSkillLevel(skillId) {
    const found = getProfessionSkillDefinition(skillId);
    if (!found) {
        return 0;
    }
    const saved = Math.floor(Number(ensureProfessionSkillsState()[skillId]) || 0);
    return Math.max(0, Math.min(found.skill.maxLevel, saved));
}

/* 1 punkt zawodu za każde 3 poziomy zawodu (3, 6, 9, ...) + dodatkowy punkt za każde 10 poziomów. */
const PROFESSION_SKILL_LEVELS_PER_POINT = 3;
const PROFESSION_SKILL_LEVELS_PER_BONUS_POINT = 10;

function getProfessionSkillPointsForLevel(level) {
    const safeLevel = Math.max(0, Math.floor(Number(level) || 0));
    return Math.floor(safeLevel / PROFESSION_SKILL_LEVELS_PER_POINT) +
        Math.floor(safeLevel / PROFESSION_SKILL_LEVELS_PER_BONUS_POINT);
}

/* Ile poziomów zawodu brakuje do następnego punktu. */
function getProfessionLevelsToNextPoint(treeId) {
    const level = getProfessionLevel(treeId);
    const current = getProfessionSkillPointsForLevel(level);
    let next = level + 1;
    while (getProfessionSkillPointsForLevel(next) <= current && next < level + 20) {
        next++;
    }
    return next - level;
}

function getProfessionSkillPointsEarned(treeId) {
    return getProfessionSkillPointsForLevel(getProfessionLevel(treeId));
}

function getProfessionSkillPointsSpent(treeId) {
    const tree = getProfessionSkillTree(treeId);
    if (!tree) {
        return 0;
    }
    return tree.skills.reduce((sum, skill) => sum + getProfessionSkillLevel(skill.id) * skill.costPerLevel, 0);
}

function getProfessionSkillPointsAvailable(treeId) {
    return Math.max(0, getProfessionSkillPointsEarned(treeId) - getProfessionSkillPointsSpent(treeId));
}

/* Zwraca { ok, reason } – dlaczego (nie) można rozwinąć umiejętność. */
function canLearnProfessionSkill(skillId) {
    const found = getProfessionSkillDefinition(skillId);
    if (!found) {
        return { ok: false, reason: "Nieznana umiejętność." };
    }
    const { tree, skill } = found;
    const level = getProfessionSkillLevel(skillId);

    if (level >= skill.maxLevel) {
        return { ok: false, reason: "Maksymalny poziom." };
    }
    if (getProfessionLevel(tree.id) < skill.requiredLevel) {
        return { ok: false, reason: "Wymaga poziomu zawodu " + skill.requiredLevel + "." };
    }
    if (skill.prerequisite) {
        const required = getProfessionSkillDefinition(skill.prerequisite.skillId);
        if (getProfessionSkillLevel(skill.prerequisite.skillId) < skill.prerequisite.requiredSkillLevel) {
            return {
                ok: false,
                reason: "Wymaga: " + (required ? required.skill.name : skill.prerequisite.skillId) + " " + skill.prerequisite.requiredSkillLevel + "."
            };
        }
    }
    if (getProfessionSkillPointsAvailable(tree.id) < skill.costPerLevel) {
        return { ok: false, reason: "Brak punktów zawodu (koszt " + skill.costPerLevel + ")." };
    }
    return { ok: true, reason: "" };
}

function learnProfessionSkill(skillId) {
    const check = canLearnProfessionSkill(skillId);
    if (!check.ok) {
        return check;
    }
    ensureProfessionSkillsState()[skillId] = getProfessionSkillLevel(skillId) + 1;
    if (typeof saveGame === "function") {
        saveGame();
    }
    return { ok: true, reason: "" };
}

/* Darmowy reset jednego drzewka. */
function resetProfessionSkills(treeId) {
    const tree = getProfessionSkillTree(treeId);
    if (!tree) {
        return false;
    }
    const state = ensureProfessionSkillsState();
    tree.skills.forEach(skill => {
        delete state[skill.id];
    });
    if (typeof saveGame === "function") {
        saveGame();
    }
    return true;
}

/*
 * Reset z opłatą (przycisk w drzewku). Pierwszy reset każdego drzewka jest darmowy,
 * kolejne kosztują tyle samo co reset drzewka umiejętności:
 * 1000 + (wydane punkty)² × 250 + 25000 za każdy wcześniejszy płatny reset.
 */
function getProfessionSkillResetCount(treeId) {
    const counts = player && player.professionSkillResets;
    return Math.max(0, Math.floor(Number(counts && counts[treeId]) || 0));
}

function getProfessionSkillResetCost(treeId) {
    const spent = getProfessionSkillPointsSpent(treeId);
    const count = getProfessionSkillResetCount(treeId);
    if (spent <= 0 || count === 0) {
        return 0;
    }
    return Math.floor(1000 + spent * spent * 250 + (count - 1) * 25000);
}

function resetProfessionSkillsWithCost(treeId) {
    const tree = getProfessionSkillTree(treeId);
    if (!tree) {
        return { ok: false, reason: "Nie ma takiego drzewka." };
    }
    if (getProfessionSkillPointsSpent(treeId) <= 0) {
        return { ok: false, reason: "Nie masz wydanych punktów w tym drzewku." };
    }
    const cost = getProfessionSkillResetCost(treeId);
    const gold = Math.max(0, Number(player.gold) || 0);
    if (gold < cost) {
        return { ok: false, reason: "Potrzebujesz " + cost.toLocaleString("pl-PL") + " złota na reset drzewka." };
    }
    player.gold = gold - cost;
    if (!player.professionSkillResets || typeof player.professionSkillResets !== "object") {
        player.professionSkillResets = {};
    }
    player.professionSkillResets[treeId] = getProfessionSkillResetCount(treeId) + 1;
    resetProfessionSkills(treeId);
    if (typeof updateUI === "function") {
        updateUI();
    }
    return { ok: true, cost, reason: "" };
}

/* Suma bonusów danego klucza ze wszystkich nauczonych umiejętności drzewka. */
function getProfessionSkillBonus(treeId, effectKey) {
    const tree = getProfessionSkillTree(treeId);
    if (!tree || !player) {
        return 0;
    }
    const treeBonus = tree.skills.reduce((sum, skill) => {
        const perLevel = Number(skill.effect && skill.effect[effectKey]) || 0;
        return perLevel ? sum + perLevel * getProfessionSkillLevel(skill.id) : sum;
    }, 0);
    // Premie z opanowania obszaru (kopalnia, zielarstwo, łowienie).
    const masteryBonus = typeof getGatheringMasteryBonus === "function"
        ? getGatheringMasteryBonus(treeId, effectKey)
        : 0;
    // Premie ze stroju zawodowego.
    const outfitBonus = typeof getOutfitBonus === "function"
        ? getOutfitBonus(treeId, effectKey)
        : 0;
    return treeBonus + masteryBonus + outfitBonus;
}

/*
 * Jednorazowa migracja zapisów: stara gałąź „Zbieractwo” w drzewku Eksploracji została zastąpiona
 * drzewkami zawodów. Zwracamy punkty umiejętności i złoto wydane na te trzy umiejętności.
 */
const REMOVED_GATHERING_SKILLS = {
    experienced_gatherer: { costPerLevel: 1, goldCosts: [500, 1200, 3000, 7500, 18000] },
    skilled_hands: { costPerLevel: 1, goldCosts: [2500, 6000, 15000, 35000, 80000] },
    bountiful_harvest: { costPerLevel: 3, goldCosts: [150000] }
};

function migrateRemovedGatheringSkills() {
    if (!player || player.gatheringBranchMigrated === true) {
        return false;
    }

    let refundedPoints = 0;
    let refundedGold = 0;

    Object.keys(REMOVED_GATHERING_SKILLS).forEach(skillId => {
        const definition = REMOVED_GATHERING_SKILLS[skillId];
        const level = Math.max(0, Math.floor(Number(player.skills?.[skillId]) || 0));

        refundedPoints += level * definition.costPerLevel;

        for (let i = 0; i < level; i++) {
            refundedGold += Number(definition.goldCosts[i]) || 0;
        }

        if (player.skills) {
            delete player.skills[skillId];
        }
    });

    if (refundedPoints > 0) {
        player.skillPoints = Math.max(0, Number(player.skillPoints) || 0) + refundedPoints;
        player.skillGoldSpent = Math.max(0, (Number(player.skillGoldSpent) || 0) - refundedGold);

        if (typeof addLog === "function") {
            addLog(
                "🌳 Zbieractwo przeniesione do drzewek zawodów: zwrócono " + refundedPoints +
                " pkt umiejętności."
            );
        }
    }

    player.gatheringBranchMigrated = true;

    return refundedPoints > 0;
}

/*
 * Po zmianie zasad punktów (1 pkt / 5 poziomów) niektóre zapisy mogą mieć wydane więcej punktów,
 * niż teraz przysługuje. Takie drzewko resetujemy za darmo, żeby gracz mógł rozdać punkty od nowa.
 */
function sanitizeProfessionSkills() {
    if (!player || typeof professionSkillTrees === "undefined") {
        return false;
    }

    let changed = false;

    Object.keys(professionSkillTrees).forEach(treeId => {
        if (getProfessionSkillPointsSpent(treeId) > getProfessionSkillPointsEarned(treeId)) {
            const state = ensureProfessionSkillsState();
            professionSkillTrees[treeId].skills.forEach(skill => {
                delete state[skill.id];
            });
            changed = true;
        }
    });

    return changed;
}
