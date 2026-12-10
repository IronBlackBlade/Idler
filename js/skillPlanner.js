/*
 * Planowanie punktów umiejętności (jak punkty atrybutów): kliknięcie "Rozwiń"
 * tylko dodaje krok do planu, a punkty, złoto i poziomy zmieniają się
 * naprawdę dopiero po "Zatwierdź". Plan to lista kroków, które można
 * cofnąć w odwrotnej kolejności - dzięki temu podgląd "przed → po"
 * liczą prawdziwe funkcje gry (getDerivedStats, getAttack...), a nie
 * osobne przybliżenia. Zapis gry nigdy nie zawiera niezatwierdzonych kroków.
 */
const SKILL_PLAN_CAPSTONE_FIELDS = [
    "selectedWarriorCapstone",
    "selectedHunterCapstone",
    "selectedMageCapstone",
    "selectedGuardianCapstone",
    "selectedRogueCapstone"
];

const skillPlan = {
    steps: [],
    suspended: false,
    staging: false
};

const SKILL_PLAN_STAT_ROWS = [
    { key: "attack", label: "Obrażenia", digits: 0, unit: "" },
    { key: "maxHp", label: "Maks. HP", digits: 0, unit: "" },
    { key: "maxMana", label: "Maks. mana", digits: 0, unit: "" },
    { key: "manaRegen", label: "Regeneracja many", digits: 1, unit: "/s" },
    { key: "armor", label: "Pancerz", digits: 0, unit: "" },
    { key: "dodge", label: "Unik", digits: 1, unit: "%" },
    { key: "crit", label: "Szansa na krytyk", digits: 1, unit: "%" },
    { key: "critDamage", label: "Obrażenia krytyczne", digits: 0, unit: "%" },
    { key: "loot", label: "Szansa na łup", digits: 1, unit: "%" }
];

const SKILL_PLAN_EFFECT_ROWS = {
    offensiveSpellDamagePercentPerLevel: "Obrażenia umiejętności ofensywnych",
    defensiveSpellPowerPercentPerLevel: "Siła umiejętności ochronnych",
    lootChancePercentPerLevel: "Szansa na łup (Eksploracja)",
    chestChancePercentPerLevel: "Szansa na skrzynię",
    rareHuntingLootChancePercentPerLevel: "Szansa na rzadki łup",
    monsterMaterialDoubleChancePercentPerLevel: "Podwójne materiały z potworów",
    professionExperiencePercentPerLevel: "Doświadczenie zawodów",
    gatheringSpeedPercentPerLevel: "Szybkość zbierania",
    bountifulHarvestChancePercentPerLevel: "Obfite zbiory",
    respawnTimeReductionPercentPerLevel: "Krótszy czas odrodzenia",
    craftingSpeedPercentPerLevel: "Szybkość craftingu",
    craftingExperiencePercentPerLevel: "Doświadczenie craftingu",
    craftingInstantCycleChancePercentPerLevel: "Natychmiastowy cykl craftingu",
    craftingSecondInstantCycleChancePercentPerLevel: "Drugi natychmiastowy cykl",
    craftingGoldReductionPercentPerLevel: "Tańszy crafting",
    craftingMaterialRecoveryChancePercentPerLevel: "Zwrot materiałów",
    craftingFullRecoveryChancePercentPerLevel: "Pełny zwrot materiałów",
    craftingExtraResultChancePercentPerLevel: "Dodatkowy wynik craftingu",
    buyPriceReductionPercentPerLevel: "Tańsze zakupy",
    sellPricePercentPerLevel: "Wyższa cena sprzedaży",
    bulkPurchaseReductionPercentPerLevel: "Tańsze zakupy hurtowe",
    merchantRefundChancePercentPerLevel: "Zwrot zakupu u kupca",
    equipmentSellPricePercentPerLevel: "Cena sprzedaży ekwipunku",
    hotMerchandiseChancePercentPerLevel: "Gorący towar",
    tradeOrderGoldRewardPercentPerLevel: "Złoto ze zleceń",
    questExperiencePercentPerLevel: "Doświadczenie z zadań"
};

function isSkillPlanActive() {
    return skillPlan.steps.length > 0 && !skillPlan.suspended;
}

function getSkillPlanCapstoneSnapshot() {
    const snapshot = {};
    SKILL_PLAN_CAPSTONE_FIELDS.forEach(field => {
        snapshot[field] = player[field] === undefined ? null : player[field];
    });
    return snapshot;
}

function recordSkillPlanStep(skillId, points, gold, capstonesBefore) {
    const step = { id: skillId, points, gold, field: null, prev: null, next: null };
    if (capstonesBefore) {
        SKILL_PLAN_CAPSTONE_FIELDS.forEach(field => {
            const now = player[field] === undefined ? null : player[field];
            if (now !== capstonesBefore[field]) {
                step.field = field;
                step.prev = capstonesBefore[field];
                step.next = now;
            }
        });
    }
    skillPlan.steps.push(step);
}

function undoSkillPlanStep(step) {
    player.skillPoints = (player.skillPoints || 0) + step.points;
    player.gold = (Number(player.gold) || 0) + step.gold;
    player.skillGoldSpent = Math.max(0, (Number(player.skillGoldSpent) || 0) - step.gold);
    const level = Math.max(0, (Number(player.skills[step.id]) || 0) - 1);
    if (level > 0) {
        player.skills[step.id] = level;
    } else {
        delete player.skills[step.id];
    }
    if (step.field && player[step.field] === step.next) {
        if (step.prev === null) {
            delete player[step.field];
        } else {
            player[step.field] = step.prev;
        }
    }
}

function redoSkillPlanStep(step) {
    player.skillPoints = Math.max(0, (player.skillPoints || 0) - step.points);
    player.gold = Math.max(0, (Number(player.gold) || 0) - step.gold);
    player.skillGoldSpent = (Number(player.skillGoldSpent) || 0) + step.gold;
    player.skills[step.id] = (Number(player.skills[step.id]) || 0) + 1;
    if (step.field && step.next !== null) {
        player[step.field] = step.next;
    }
}

/* Wykonuje funkcję na stanie sprzed planu (np. zapis gry albo podgląd "przed"). */
function withSkillPlanReversed(callback) {
    if (!isSkillPlanActive()) {
        return callback();
    }
    skillPlan.suspended = true;
    const steps = skillPlan.steps.slice();
    for (let i = steps.length - 1; i >= 0; i--) {
        undoSkillPlanStep(steps[i]);
    }
    try {
        return callback();
    } finally {
        steps.forEach(redoSkillPlanStep);
        skillPlan.suspended = false;
    }
}

function captureSkillPlanStats() {
    const derived = typeof getDerivedStats === "function" ? getDerivedStats() : {};
    const effects = {};
    Object.keys(SKILL_PLAN_EFFECT_ROWS).forEach(key => {
        effects[key] = typeof getSkillEffectValue === "function" ? getSkillEffectValue(key) : 0;
    });
    return {
        attack: typeof getAttack === "function" ? Number(getAttack()) || 0 : 0,
        maxHp: derived.maxHp || 0,
        maxMana: derived.maxMana || 0,
        manaRegen: typeof getManaRegenerationPerSecond === "function" ? getManaRegenerationPerSecond() || 0 : 0,
        armor: derived.armor || 0,
        dodge: derived.dodgeChance || 0,
        crit: derived.critChance || 0,
        critDamage: derived.critDamage || 0,
        loot: derived.lootBonus || 0,
        effects
    };
}

function formatSkillPlanNumber(value, digits) {
    return Number(value).toLocaleString("pl-PL", {
        minimumFractionDigits: 0,
        maximumFractionDigits: digits
    });
}

/* Czysta funkcja: zamienia dwa zrzuty statystyk na listę zmian "przed → po". */
function buildSkillPlanChanges(before, after) {
    const rows = [];
    SKILL_PLAN_STAT_ROWS.forEach(row => {
        const a = Number(before[row.key]) || 0;
        const b = Number(after[row.key]) || 0;
        if (Math.abs(a - b) < Math.pow(10, -row.digits) / 2) {
            return;
        }
        rows.push({
            label: row.label,
            before: formatSkillPlanNumber(a, row.digits) + row.unit,
            after: formatSkillPlanNumber(b, row.digits) + row.unit,
            better: b > a
        });
    });
    Object.keys(SKILL_PLAN_EFFECT_ROWS).forEach(key => {
        const a = Number((before.effects || {})[key]) || 0;
        const b = Number((after.effects || {})[key]) || 0;
        if (Math.abs(a - b) < 0.005) {
            return;
        }
        rows.push({
            label: SKILL_PLAN_EFFECT_ROWS[key],
            before: formatSkillPlanNumber(a, 1) + "%",
            after: formatSkillPlanNumber(b, 1) + "%",
            better: b > a
        });
    });
    return rows;
}

/*
 * Wynik czaru / umiejętności aktywnej na aktualnych statystykach (linia "Poz. N: ...")
 * - ta sama, którą pokazuje karta umiejętności.
 */
function captureSkillPlanSpellResults(items) {
    const results = {};
    if (typeof getSpellNumbersLines !== "function") {
        return results;
    }
    items.forEach(item => {
        const skill = skills[item.id];
        if (!skill || skill.type !== "active") {
            return;
        }
        const line = getSpellNumbersLines(skill).find(text => text.startsWith("🔢"));
        if (line) {
            results[item.id] = line.replace(/^🔢\s*Poz\.\s*\d+:\s*/, "");
        }
    });
    return results;
}

function getSkillPlanSummary() {
    const levels = {};
    let points = 0;
    let gold = 0;
    skillPlan.steps.forEach(step => {
        points += step.points;
        gold += step.gold;
        levels[step.id] = (levels[step.id] || 0) + 1;
    });
    const items = Object.keys(levels).map(id => {
        const to = typeof getSkillLevel === "function" ? getSkillLevel(id) : levels[id];
        return { id, name: skills[id]?.name || id, from: to - levels[id], to };
    });
    let changes = [];
    let spells = [];
    if (skillPlan.steps.length > 0) {
        const after = captureSkillPlanStats();
        const spellsAfter = captureSkillPlanSpellResults(items);
        const reversed = withSkillPlanReversed(() => ({
            stats: captureSkillPlanStats(),
            spells: captureSkillPlanSpellResults(items)
        }));
        changes = buildSkillPlanChanges(reversed.stats, after);
        spells = items
            .filter(item => spellsAfter[item.id])
            .map(item => ({
                name: item.name,
                from: item.from,
                to: item.to,
                before: item.from > 0 ? (reversed.spells[item.id] || "") : "nie masz",
                after: spellsAfter[item.id]
            }));
    }
    return { points, gold, items, changes, spells, stepCount: skillPlan.steps.length };
}

function getSkillPlannedLevels() {
    const levels = {};
    skillPlan.steps.forEach(step => {
        levels[step.id] = (levels[step.id] || 0) + 1;
    });
    return levels;
}

function refreshSkillPlanView() {
    if (typeof render === "function") {
        render();
    }
    if (typeof refreshSkillsView === "function") {
        refreshSkillsView();
    }
    if (typeof syncSkillPlanPanelVisibility === "function") {
        syncSkillPlanPanelVisibility();
    }
}

/* Dodaje jeden poziom do planu (nic nie jest jeszcze zapisane). */
function planSkillUpgrade(skillId) {
    const pointsBefore = player.skillPoints || 0;
    skillPlan.staging = true;
    try {
        upgradeSkill(skillId);
    } finally {
        skillPlan.staging = false;
    }
    if ((player.skillPoints || 0) === pointsBefore && skillPlan.steps.length === 0) {
        return;
    }
    refreshSkillPlanView();
}

function undoLastSkillPlanStep() {
    const step = skillPlan.steps.pop();
    if (!step) {
        return;
    }
    undoSkillPlanStep(step);
    refreshSkillPlanView();
}

function cancelSkillPlan(shouldRender = true) {
    while (skillPlan.steps.length > 0) {
        undoSkillPlanStep(skillPlan.steps.pop());
    }
    if (shouldRender) {
        refreshSkillPlanView();
    }
}

function confirmSkillPlan() {
    if (skillPlan.steps.length === 0) {
        if (typeof showNotification === "function") {
            showNotification("Nie zaplanowano żadnych umiejętności.", "error");
        }
        return;
    }
    const summary = getSkillPlanSummary();
    skillPlan.steps = [];
    const names = summary.items.map(item => item.name + " " + item.to).join(", ");
    if (typeof addSystemLog === "function") {
        addSystemLog("✨ Zatwierdzono umiejętności (" + summary.points + " pkt): " + names + ".", "skill");
    }
    if (typeof showNotification === "function") {
        showNotification("Zatwierdzono umiejętności: " + summary.points + " pkt.", "success");
    }
    if (typeof saveGame === "function") {
        saveGame();
    }
    refreshSkillPlanView();
}

if (typeof window !== "undefined") {
    window.skillPlan = skillPlan;
}
