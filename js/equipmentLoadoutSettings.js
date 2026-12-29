/*
 * Zapisane komplety – ustawienia gracza razem z przedmiotami.
 *
 * Do kompletu (js/ui/equipmentUI.js) zapisujemy dodatkowo, osobno od przedmiotów:
 *   - narzędzia zawodów (kilof, sierp, wędka, zestaw alchemika, narzędzia kucharza, młotek),
 *   - towarzysza, wybrane czary (ofensywny / defensywny),
 *   - miksturę leczącą z progiem, jedzenie bojowe, przynętę wędkarską.
 * Zapis: player.equipmentLoadoutSettings = { "<id kompletu>": { ... } }.
 * Przy zakładaniu ustawiamy tylko to, co zapisano i co gracz nadal może użyć;
 * pominięte elementy są wypisywane w komunikacie.
 */
const EQUIPMENT_LOADOUT_TOOL_TYPES = [
    "pickaxe", "sickle", "fishingRod", "alchemyKit", "cookingTools", "craftingHammer"
];

function ensureEquipmentLoadoutSettingsState() {
    if (
        !player.equipmentLoadoutSettings ||
        typeof player.equipmentLoadoutSettings !== "object" ||
        Array.isArray(player.equipmentLoadoutSettings)
    ) {
        player.equipmentLoadoutSettings = {};
    }

    return player.equipmentLoadoutSettings;
}

/* Aktualne ustawienia gracza w formie do zapisania. Puste pola = null. */
function captureEquipmentLoadoutSettings() {
    const tools = {};

    EQUIPMENT_LOADOUT_TOOL_TYPES.forEach(toolType => {
        const itemId = player.professionTools?.[toolType];
        tools[toolType] = typeof itemId === "string" && itemId ? itemId : null;
    });

    const companionId =
        typeof getCompanionState === "function"
            ? getCompanionState().activeId || null
            : null;
    const potionId = player.autoHealing?.selectedPotionId;
    const foodId = player.combatFood?.selectedFoodId;
    const baitId = player.fishing?.selectedBaitId;

    return {
        tools,
        companionId: typeof companionId === "string" ? companionId : null,
        spells: {
            offensive: player.selectedSpells?.offensive || null,
            defensive: player.selectedSpells?.defensive || null
        },
        autoHealing: {
            selectedPotionId: typeof potionId === "string" && potionId ? potionId : null,
            thresholdPercent: Number(player.autoHealing?.thresholdPercent) || 40
        },
        combatFoodId: typeof foodId === "string" && foodId ? foodId : null,
        baitId: typeof baitId === "string" && baitId ? baitId : null,
        /* "none" = zapisano bez stroju (tylko gdy gracz ma już jakiś strój). */
        outfit: getWornOutfit() ||
            (Object.keys(professionOutfits).some(id => !isOutfitPassive(id) && getOutfitTier(id) > 0) ? "none" : null)
    };
}

/* Czyści dane z zapisu: nieznane klucze znikają, pola mają poprawny typ. */
function normalizeEquipmentLoadoutSettings(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return null;
    }

    const text = value => (typeof value === "string" && value ? value : null);
    const tools = {};

    EQUIPMENT_LOADOUT_TOOL_TYPES.forEach(toolType => {
        tools[toolType] = text(raw.tools?.[toolType]);
    });

    return {
        tools,
        companionId: text(raw.companionId),
        spells: {
            offensive: text(raw.spells?.offensive),
            defensive: text(raw.spells?.defensive)
        },
        autoHealing: {
            selectedPotionId: text(raw.autoHealing?.selectedPotionId),
            thresholdPercent: Math.min(100, Math.max(1, Number(raw.autoHealing?.thresholdPercent) || 40))
        },
        combatFoodId: text(raw.combatFoodId),
        baitId: text(raw.baitId),
        outfit: text(raw.outfit)
    };
}

function getEquipmentLoadoutSettings(loadoutId) {
    return normalizeEquipmentLoadoutSettings(ensureEquipmentLoadoutSettingsState()[loadoutId]);
}

/* Ile "elementów ustawień" zapisano (do pokazania na karcie). */
function getEquipmentLoadoutSettingsSummary(settings) {
    if (!settings) {
        return { tools: 0, companion: false, spells: 0, potion: false, food: false, bait: false, outfit: false, total: 0 };
    }

    const tools = EQUIPMENT_LOADOUT_TOOL_TYPES.filter(type => settings.tools[type]).length;
    const spells = [settings.spells.offensive, settings.spells.defensive].filter(Boolean).length;
    const summary = {
        tools,
        companion: !!settings.companionId,
        spells,
        potion: !!settings.autoHealing.selectedPotionId,
        food: !!settings.combatFoodId,
        bait: !!settings.baitId,
        outfit: !!settings.outfit && settings.outfit !== "none"
    };

    summary.total =
        tools + spells + (summary.outfit ? 1 : 0) +
        (summary.companion ? 1 : 0) + (summary.potion ? 1 : 0) +
        (summary.food ? 1 : 0) + (summary.bait ? 1 : 0);

    return summary;
}

function formatEquipmentLoadoutSettingsSummary(settings) {
    const s = getEquipmentLoadoutSettingsSummary(settings);

    if (s.total === 0) {
        return "";
    }

    const parts = [];

    if (s.outfit) parts.push("🦺 strój");
    if (s.tools) parts.push("🧰 narzędzia: " + s.tools);
    if (s.companion) parts.push("🐾 towarzysz");
    if (s.spells) parts.push("🔮 czary: " + s.spells);
    if (s.potion) parts.push("🧪 mikstura");
    if (s.food) parts.push("🍖 jedzenie");
    if (s.bait) parts.push("🎣 przynęta");

    return parts.join(" · ");
}

/* Czy bieżące ustawienia gracza zgadzają się ze wszystkim, co zapisano w komplecie. */
function isEquipmentLoadoutSettingsApplied(settings) {
    if (!settings) {
        return true;
    }

    const current = captureEquipmentLoadoutSettings();

    return (
        EQUIPMENT_LOADOUT_TOOL_TYPES.every(type => !settings.tools[type] || settings.tools[type] === current.tools[type]) &&
        (!settings.companionId || settings.companionId === current.companionId) &&
        (!settings.spells.offensive || settings.spells.offensive === current.spells.offensive) &&
        (!settings.spells.defensive || settings.spells.defensive === current.spells.defensive) &&
        (!settings.autoHealing.selectedPotionId ||
            (settings.autoHealing.selectedPotionId === current.autoHealing.selectedPotionId &&
                settings.autoHealing.thresholdPercent === current.autoHealing.thresholdPercent)) &&
        (!settings.combatFoodId || settings.combatFoodId === current.combatFoodId) &&
        (!settings.baitId || settings.baitId === current.baitId) &&
        (!settings.outfit || settings.outfit === (getWornOutfit() || "none"))
    );
}

/* Ustawia zapisane ustawienia. Zwraca { applied: [...], skipped: [...] } (teksty po polsku). */
function applyEquipmentLoadoutSettings(settings) {
    const result = { applied: [], skipped: [] };

    if (!settings) {
        return result;
    }

    const inCombat =
        (typeof isFighting !== "undefined" && isFighting === true) ||
        player.isFighting === true;

    if (typeof ensureProfessionToolsState === "function") {
        ensureProfessionToolsState();
    }

    if (settings.outfit && settings.outfit !== (getWornOutfit() || "none")) {
        const professionId = settings.outfit === "none" ? getWornOutfit() : settings.outfit;

        if (!inCombat && professionOutfits[professionId] && getOutfitTier(professionId) > 0) {
            player.wornOutfit = settings.outfit === "none" ? null : professionId;
            result.applied.push(settings.outfit === "none" ? "zwykłe wyposażenie" : "strój");
        }
    }

    EQUIPMENT_LOADOUT_TOOL_TYPES.forEach(toolType => {
        const itemId = settings.tools[toolType];

        if (!itemId || player.professionTools?.[toolType] === itemId) {
            return;
        }

        const item = items[itemId];
        const hasTool =
            typeof getInventoryItemQuantity === "function" &&
            getInventoryItemQuantity(itemId) > 0;
        const levelOk =
            typeof getProfessionLevelForTool === "function"
                ? getProfessionLevelForTool(toolType) >= Math.max(1, Number(item?.requiredProfessionLevel) || 1)
                : true;

        if (!item || item.type !== "profession_tool" || item.toolType !== toolType || !hasTool || !levelOk) {
            result.skipped.push(item?.name || itemId);
            return;
        }

        player.professionTools[toolType] = itemId;
        result.applied.push(item.name);
    });

    if (settings.companionId && typeof activateCompanion === "function") {
        const current = getCompanionState().activeId;

        if (current !== settings.companionId) {
            const outcome = activateCompanion(settings.companionId);

            if (outcome.ok) {
                result.applied.push("towarzysz");
            } else {
                result.skipped.push("towarzysz (" + outcome.reason + ")");
            }
        }
    }

    ["offensive", "defensive"].forEach(type => {
        const spellId = settings.spells[type];

        if (!spellId || player.selectedSpells?.[type] === spellId) {
            return;
        }

        const spell = typeof skills !== "undefined" ? skills[spellId] : null;
        const learned = typeof getSkillLevel === "function" && getSkillLevel(spellId) > 0;

        if (!spell || spell.spellType !== type || !learned || inCombat) {
            result.skipped.push(spell?.name || spellId);
            return;
        }

        if (!player.selectedSpells) {
            player.selectedSpells = { offensive: null, defensive: null };
        }

        player.selectedSpells[type] = spellId;
        result.applied.push(spell.name);
    });

    if (settings.autoHealing.selectedPotionId) {
        if (!player.autoHealing) {
            player.autoHealing = { selectedPotionId: null, thresholdPercent: 40, cooldownUntil: 0 };
        }

        const mode = settings.autoHealing.selectedPotionId;
        const knownMode =
            (typeof isAutoHealingAutomaticMode === "function" && isAutoHealingAutomaticMode(mode)) ||
            items[mode]?.type === "potion";

        if (knownMode) {
            player.autoHealing.selectedPotionId = mode;
            player.autoHealing.thresholdPercent = settings.autoHealing.thresholdPercent;
            result.applied.push("mikstura leczenia");
        } else {
            result.skipped.push(items[mode]?.name || mode);
        }
    }

    if (settings.combatFoodId) {
        if (!player.combatFood) {
            player.combatFood = { selectedFoodId: null, cooldownUntil: 0 };
        }

        if (items[settings.combatFoodId]) {
            player.combatFood.selectedFoodId = settings.combatFoodId;
            result.applied.push("jedzenie bojowe");
        } else {
            result.skipped.push(settings.combatFoodId);
        }
    }

    if (settings.baitId && player.fishing && player.fishing.selectedBaitId !== settings.baitId) {
        const hasBait = typeof getFishingBaitQuantity === "function" && getFishingBaitQuantity(settings.baitId) > 0;

        if (hasBait) {
            player.fishing.selectedBaitId = settings.baitId;
            result.applied.push("przynęta");
        } else {
            result.skipped.push(items[settings.baitId]?.name || settings.baitId);
        }
    }

    return result;
}
