// Ręcznie utrzymywany balans pancerza. Wartość oznacza sumę sześciu części:
// pancerz, hełm, spodnie, rękawice, buty i tarcza.
const fullSetArmorByLevel = [
    [1, 20],
    [10, 35],
    [20, 50],
    [35, 75],
    [50, 100],
    [75, 135],
    [100, 170],
];

// Docelowe obrażenia broni kupca według wymaganego poziomu.
const merchantWeaponDamageByLevel = [
    [1, 10],
    [10, 25],
    [20, 45],
    [35, 85],
    [50, 135],
    [75, 190],
    [100, 250],
];

// Podział zachowuje kolejność: pancerz > tarcza > spodnie = hełm > buty = rękawice.
const armorSlotsByLevel = [
    [1, { armor: 7, shield: 5, pants: 3, helmet: 3, boots: 1, gloves: 1 }],
    [10, { armor: 12, shield: 7, pants: 5, helmet: 5, boots: 3, gloves: 3 }],
    [20, { armor: 16, shield: 10, pants: 8, helmet: 8, boots: 4, gloves: 4 }],
    [35, { armor: 26, shield: 15, pants: 12, helmet: 12, boots: 5, gloves: 5 }],
    [50, { armor: 34, shield: 20, pants: 16, helmet: 16, boots: 7, gloves: 7 }],
    [75, { armor: 50, shield: 27, pants: 20, helmet: 20, boots: 9, gloves: 9 }],
    [100, { armor: 60, shield: 34, pants: 25, helmet: 25, boots: 13, gloves: 13 }],
];

function getMerchantWeaponDamageAtLevel(level) {
    const safeLevel = Math.max(1, Number(level) || 1);
    const first = merchantWeaponDamageByLevel[0];
    const last = merchantWeaponDamageByLevel.at(-1);

    if (safeLevel <= first[0]) return first[1];
    if (safeLevel >= last[0]) return last[1];

    for (let index = 1; index < merchantWeaponDamageByLevel.length; index++) {
        const [nextLevel, nextDamage] = merchantWeaponDamageByLevel[index];
        const [previousLevel, previousDamage] = merchantWeaponDamageByLevel[index - 1];

        if (safeLevel <= nextLevel) {
            const progress = (safeLevel - previousLevel) / (nextLevel - previousLevel);
            return Math.round(previousDamage + (nextDamage - previousDamage) * progress);
        }
    }

    return last[1];
}

// Od tego poziomu craft ma być lepszy także od przedmiotów kupca, które
// gracz kupi w ciągu najbliższych poziomów (inaczej gracz je pominie).
const CRAFTED_LOOKAHEAD_MIN_LEVEL = 20;
const CRAFTED_LOOKAHEAD_LEVELS = 10;
const CRAFTED_LOOKAHEAD_ADVANTAGE = 1.05;

// Wyrównanie krzywej (0.2.9): rangi, których obrażenia zostawały w tyle za trendem
// (+8–9% na rangę), podnosimy do wartości z tabeli. Tabela nigdy nie obniża wyniku.
// Wzmocnienie (poz. 110) i Burzowe hartowanie (poz. 120) liczą się od poziomu 100.
const craftedWeaponDamageFloorByLevel = {
    25: 92,
    30: 112,
    100: 286,
};

function getCraftedWeaponDamageAtLevel(level) {
    const safeLevel = Math.max(1, Number(level) || 1);
    const baseDamage = getMerchantWeaponDamageAtLevel(safeLevel);
    const interpolated = Math.max(
        getCraftedWeaponDamageBase(safeLevel, baseDamage),
        craftedWeaponDamageFloorByLevel[safeLevel] || 0
    );

    if (safeLevel < CRAFTED_LOOKAHEAD_MIN_LEVEL) {
        return interpolated;
    }

    const lookahead = Math.round(
        getMerchantWeaponDamageAtLevel(safeLevel + CRAFTED_LOOKAHEAD_LEVELS) *
        CRAFTED_LOOKAHEAD_ADVANTAGE
    );

    return Math.max(interpolated, lookahead);
}

function getCraftedWeaponDamageBase(safeLevel, baseDamage) {
    const nextTier = merchantWeaponDamageByLevel.find(([tierLevel]) => tierLevel > safeLevel);

    if (!nextTier) {
        return Math.round(baseDamage * 1.1);
    }

    const [, nextDamage] = nextTier;

    // Craft daje przewagę, ale nie dochodzi do wartości następnego progu.
    return Math.round(baseDamage + (nextDamage - baseDamage) * 0.55);
}

function getArmorDistribution(level) {
    const safeLevel = Math.max(1, Number(level) || 1);
    const first = armorSlotsByLevel[0];
    const last = armorSlotsByLevel.at(-1);

    if (safeLevel <= first[0]) return { ...first[1] };
    if (safeLevel >= last[0]) return { ...last[1] };

    for (let index = 1; index < armorSlotsByLevel.length; index++) {
        const [nextLevel, nextSlots] = armorSlotsByLevel[index];
        const [previousLevel, previousSlots] = armorSlotsByLevel[index - 1];

        if (safeLevel <= nextLevel) {
            const progress = (safeLevel - previousLevel) / (nextLevel - previousLevel);
            return Object.fromEntries(
                Object.keys(previousSlots).map(type => [
                    type,
                    Math.round(previousSlots[type] + (nextSlots[type] - previousSlots[type]) * progress),
                ])
            );
        }
    }

    return { ...last[1] };
}

function getCraftedArmorDistribution(level) {
    const safeLevel = Math.max(1, Number(level) || 1);
    const baseSlots = getArmorDistribution(safeLevel);
    const nextTier = armorSlotsByLevel.find(([tierLevel]) => tierLevel > safeLevel);

    if (!nextTier) {
        return Object.fromEntries(
            Object.entries(baseSlots).map(([type, armor]) => [
                type,
                Math.max(1, Math.round(armor * 1.1)),
            ])
        );
    }

    const [, nextSlots] = nextTier;
    const interpolated = Object.fromEntries(
        Object.keys(baseSlots).map(type => [
            type,
            Math.round(baseSlots[type] + (nextSlots[type] - baseSlots[type]) * 0.55),
        ])
    );

    if (safeLevel < CRAFTED_LOOKAHEAD_MIN_LEVEL) {
        return interpolated;
    }

    const lookaheadSlots = getArmorDistribution(safeLevel + CRAFTED_LOOKAHEAD_LEVELS);

    return Object.fromEntries(
        Object.keys(interpolated).map(type => [
            type,
            Math.max(
                interpolated[type],
                Math.ceil(lookaheadSlots[type] * CRAFTED_LOOKAHEAD_ADVANTAGE)
            ),
        ])
    );
}

function applyEquipmentArmorBalance() {
    if (typeof items === "undefined") return;

    Object.values(items).forEach(item => {
        if (!item || !Object.hasOwn(armorSlotsByLevel[0][1], item.type)) return;

        const distribution = getArmorDistribution(item.requiredLevel);
        item.armor = distribution[item.type];
    });
}

function applyMerchantWeaponBalance() {
    if (typeof items === "undefined" || !window.idlerMerchantPrices) return;

    Object.keys(merchantItems).forEach(itemId => {
        const item = items[itemId];

        if (!item || item.type !== "weapon") return;

        item.damage = getMerchantWeaponDamageAtLevel(item.requiredLevel);
    });
}

function applyCraftedWeaponBalance() {
    if (typeof items === "undefined" || typeof recipes === "undefined") return;

    recipes.forEach(recipe => {
        const item = items[recipe?.resultItemId];

        if (!item || item.type !== "weapon") return;

        item.damage = getCraftedWeaponDamageAtLevel(item.requiredLevel);
    });
}

function applyCraftedArmorBalance() {
    if (typeof items === "undefined" || typeof recipes === "undefined") return;

    recipes.forEach(recipe => {
        const item = items[recipe?.resultItemId];

        if (!item || !Object.hasOwn(armorSlotsByLevel[0][1], item.type)) return;

        item.armor = getCraftedArmorDistribution(item.requiredLevel)[item.type];
    });

    enforceCraftedArmorMinimumGrowth();
}

// Wyrównanie krzywej pancerza (0.2.9): od rangi 4 do 12 każda ranga danego elementu
// daje co najmniej +8% (i minimum +1) względem poprzedniej. Nigdy nie obniża
// wartości, a rangi 13–14 liczą się później od rangi 12.
const CRAFTED_ARMOR_MIN_GROWTH = 1.08;
const CRAFTED_ARMOR_FIRST_GROWTH_TIER = 4;
const CRAFTED_ARMOR_LAST_GROWTH_TIER = 12;

function enforceCraftedArmorMinimumGrowth() {
    const lines = {};

    recipes.forEach(recipe => {
        const item = items[recipe?.resultItemId];
        const tier = Number(recipe?.tier) || 0;

        if (!item || !Object.hasOwn(armorSlotsByLevel[0][1], item.type) || tier < 1) return;

        (lines[item.type] = lines[item.type] || {})[tier] = item;
    });

    Object.values(lines).forEach(byTier => {
        for (let tier = CRAFTED_ARMOR_FIRST_GROWTH_TIER; tier <= CRAFTED_ARMOR_LAST_GROWTH_TIER; tier++) {
            const previous = byTier[tier - 1];
            const current = byTier[tier];

            if (!previous || !current) continue;

            const minimum = Math.max(
                previous.armor + 1,
                Math.ceil(previous.armor * CRAFTED_ARMOR_MIN_GROWTH)
            );

            current.armor = Math.max(current.armor, minimum);
        }
    });
}

// Wyrównanie krzywej biżuterii (0.2.11). Statystyki pierścieni, amuletów i talizmanów
// są wpisane ręcznie, więc krzywa miała luki (rangi 3→4 bez wzrostu, skoki x2 przy 4→5
// i 6→7). Suma statystyk rangi 4–14 ma wzrosnąć o co najmniej 8% (i +1) względem
// poprzedniej, a rangi 4–6 dochodzą do tabeli minimów (trend między rangą 3 i 7).
// Statystyki są skalowane proporcjonalnie (zachowują układ), nigdy nie maleją.
const JEWELRY_STAT_KEYS = ["strength", "dexterity", "intelligence", "endurance", "luck"];
const CRAFTED_JEWELRY_MIN_GROWTH = 1.08;
const craftedJewelryStatTotalFloor = {
    ring: { 4: 14, 5: 21, 6: 32 },
    amulet: { 4: 18, 5: 27, 6: 40 },
    talisman: { 4: 19, 5: 28, 6: 42 },
};

function getJewelryStatTotal(item) {
    return JEWELRY_STAT_KEYS.reduce((sum, key) => sum + (Number(item[key]) || 0), 0);
}

function scaleJewelryStatsToTotal(item, target) {
    const current = getJewelryStatTotal(item);
    if (current <= 0 || target <= current) return;

    const factor = target / current;
    const entries = JEWELRY_STAT_KEYS
        .filter(key => Number(item[key]) > 0)
        .map(key => {
            const exact = item[key] * factor;
            return { key, value: Math.floor(exact), fraction: exact - Math.floor(exact) };
        });
    let remainder = target - entries.reduce((sum, entry) => sum + entry.value, 0);

    entries.sort((a, b) => b.fraction - a.fraction);
    for (let index = 0; remainder > 0; index = (index + 1) % entries.length) {
        entries[index].value += 1;
        remainder -= 1;
    }
    entries.forEach(entry => { item[entry.key] = entry.value; });
}

function enforceCraftedJewelryGrowth() {
    if (typeof items === "undefined" || typeof recipes === "undefined") return;

    const lines = {};
    recipes.forEach(recipe => {
        const item = items[recipe?.resultItemId];
        const tier = Number(recipe?.tier) || 0;
        if (!item || !craftedJewelryStatTotalFloor[item.type] || tier < 1) return;
        (lines[item.type] = lines[item.type] || {})[tier] = item;
    });

    Object.entries(lines).forEach(([type, byTier]) => {
        for (let tier = 4; tier <= 14; tier++) {
            const previous = byTier[tier - 1];
            const current = byTier[tier];
            if (!previous || !current) continue;

            const previousTotal = getJewelryStatTotal(previous);
            const target = Math.max(
                Math.ceil(previousTotal * CRAFTED_JEWELRY_MIN_GROWTH),
                previousTotal + 1,
                craftedJewelryStatTotalFloor[type][tier] || 0
            );
            scaleJewelryStatsToTotal(current, target);
        }
    });
}

applyEquipmentArmorBalance();
applyMerchantWeaponBalance();
applyCraftedWeaponBalance();
applyCraftedArmorBalance();

if (typeof window.applyReinforcedGearBalance === "function") {
    window.applyReinforcedGearBalance();
}

if (typeof window.applyStormforgedGearBalance === "function") {
    window.applyStormforgedGearBalance();
}

enforceCraftedJewelryGrowth();
