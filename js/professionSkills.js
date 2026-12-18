/*
 * Drzewka umiejętności zawodów: logika (dane w js/data/professionSkillsData.js).
 *
 * Punkty zawodu NIE są przechowywane: dostępne = (poziom zawodu - 1) - suma kosztów nauczonych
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

function getProfessionSkillPointsEarned(treeId) {
    return Math.max(0, getProfessionLevel(treeId) - 1);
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

/* Suma bonusów danego klucza ze wszystkich nauczonych umiejętności drzewka. */
function getProfessionSkillBonus(treeId, effectKey) {
    const tree = getProfessionSkillTree(treeId);
    if (!tree || !player) {
        return 0;
    }
    return tree.skills.reduce((sum, skill) => {
        const perLevel = Number(skill.effect && skill.effect[effectKey]) || 0;
        return perLevel ? sum + perLevel * getProfessionSkillLevel(skill.id) : sum;
    }, 0);
}
