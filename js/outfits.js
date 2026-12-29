/*
 * Stroje zawodowe – logika. Strój zakłada się w panelu bohatera (player.wornOutfit).
 * Założony przykrywa broń, tarczę, hełm, zbroję, spodnie, buty i rękawice (zostają
 * w player.equipment, tylko ich nie widać) i daje premie w swoim zawodzie.
 * Pierścień, amulet i talizman działają dalej. Przy innej aktywności strój sam schodzi
 * (js/activityLoadouts.js), więc w walce zawsze działa zwykły ekwipunek.
 */
function getOutfitTier(professionId) {
    const outfit = professionOutfits[professionId];
    const tier = Math.floor(Number(player?.outfits?.[professionId]) || 0);
    return outfit ? Math.max(0, Math.min(outfit.tiers.length, tier)) : 0;
}

function getOutfitStats(professionId) {
    const tier = getOutfitTier(professionId);
    return tier > 0 ? professionOutfits[professionId].tiers[tier - 1] : null;
}

function getWornOutfit() {
    const professionId = player?.wornOutfit;
    return professionId && getOutfitTier(professionId) > 0 ? professionId : null;
}

/* Czy gracz chce nosić ten strój podczas pracy (dopóki sam go nie zdejmie). */
function isOutfitPreferred(professionId) {
    return getOutfitTier(professionId) > 0 && player.outfitPreference?.[professionId] !== false;
}

/* Ręczne założenie / zdjęcie w panelu bohatera. */
function setOutfitWorn(professionId, worn) {
    if (!getOutfitTier(professionId)) {
        return false;
    }
    if (worn && typeof isFighting !== "undefined" && isFighting) {
        if (typeof showNotification === "function") {
            showNotification("Nie możesz się przebrać w trakcie walki.", "error");
        }
        return false;
    }
    player.outfitPreference = { ...(player.outfitPreference || {}), [professionId]: worn };
    player.wornOutfit = worn ? professionId : null;
    return true;
}

/* Używane przez getProfessionSkillBonus (online, offline i szacunki EXP). */
function getOutfitBonus(professionId, effectKey) {
    if (getWornOutfit() !== professionId) {
        return 0;
    }
    return Number(getOutfitStats(professionId)?.[effectKey]) || 0;
}

/* Ekwipunek, którego premie liczą się przy pracy w zawodzie ze strojem. */
function getEquipmentWithoutOutfitSlots(professionId, equipment) {
    if (getWornOutfit() !== professionId || !equipment) {
        return equipment;
    }
    const visible = { ...equipment };
    OUTFIT_COVERED_SLOTS.forEach((slot) => { visible[slot] = null; });
    return visible;
}

function getMasteredMiningAreaCount() {
    return miningAreas.filter((area) => getGatheringMasteryPercent("mining", area.id) >= 100).length;
}

/* Od 5. stopnia: szansa na dodatkowy zwykły surowiec z poprzedniego szybu. */
function rollOutfitMiningBonusDrop(area) {
    const chance = getOutfitBonus("mining", "oreBonusChance");
    const index = miningAreas.findIndex((entry) => entry.id === area?.id);
    if (!chance || index < 0 || Math.random() * 100 >= chance) {
        return null;
    }
    const source = miningAreas[Math.max(0, index - 1)];
    const drop = chooseWeightedMiningDrop(source.basicDrops);
    /* Bez dodatkowego EXP: to premia do surowców. */
    return drop ? { ...drop, miningExp: 0, rarityGroup: "basic", isToolBonus: true } : null;
}

function getOutfitCostEntries(cost) {
    return [
        { itemId: null, label: "Złoto", owned: Math.max(0, Number(player.gold) || 0), required: cost.gold },
        ...Object.entries(cost.materials).map(([itemId, required]) => ({
            itemId,
            label: items[itemId]?.name || itemId,
            owned: getInventoryItemQuantity(itemId),
            required
        }))
    ];
}

function canPayOutfitCost(cost) {
    return getOutfitCostEntries(cost).every((entry) => entry.owned >= entry.required);
}

function payOutfitCost(cost) {
    player.gold -= cost.gold;
    Object.entries(cost.materials).forEach(([itemId, quantity]) => removeItemFromInventory(itemId, quantity));
}

/* Co blokuje następny stopień (poza kosztem). Pusty napis = nic. */
function getOutfitUpgradeBlocker(professionId) {
    const next = professionOutfits[professionId]?.tiers[getOutfitTier(professionId)];
    if (!next) {
        return "Najwyższy stopień";
    }
    if ((Number(player[professionId]?.level) || 1) < next.level) {
        return "Wymaga poziomu kopania " + next.level;
    }
    if (next.masteredAreas && getMasteredMiningAreaCount() < next.masteredAreas) {
        return "Wymaga opanowanych szybów: " + getMasteredMiningAreaCount() + "/" + next.masteredAreas;
    }
    return "";
}

function announceOutfit(message) {
    if (typeof addSystemLog === "function") addSystemLog("🦺 " + message, "crafting");
    if (typeof showNotification === "function") showNotification(message, "success");
    saveGame();
}

function upgradeOutfit(professionId) {
    const outfit = professionOutfits[professionId];
    const tier = getOutfitTier(professionId);
    const next = outfit?.tiers[tier];
    if (!next || getOutfitUpgradeBlocker(professionId) || !canPayOutfitCost(next)) {
        return false;
    }
    payOutfitCost(next);
    player.outfits = { ...(player.outfits || {}), [professionId]: tier + 1 };
    /* Świeżo uszyty strój zakładamy od razu, jeśli gracz akurat nie robi nic innego. */
    const busy = (typeof isFighting !== "undefined" && isFighting) ||
        player.herbalism?.isGathering || player.fishing?.isFishing;
    if (tier === 0 && !busy) {
        setOutfitWorn(professionId, true);
    }
    announceOutfit(tier === 0
        ? "Uszyto: " + outfit.name + "."
        : outfit.name + " ulepszony na stopień " + (tier + 1) + ".");
    return true;
}

function hasOutfitRelic(professionId) {
    return player?.outfitRelics?.[professionId] === true;
}

function craftOutfitRelic(professionId) {
    const outfit = professionOutfits[professionId];
    if (!outfit || hasOutfitRelic(professionId) || getOutfitTier(professionId) < outfit.tiers.length ||
        !canPayOutfitCost(outfit.relicCost)) {
        return false;
    }
    payOutfitCost(outfit.relicCost);
    player.outfitRelics = { ...(player.outfitRelics || {}), [professionId]: true };
    announceOutfit("Zdobyto część legendarnego talizmanu: " + outfit.relicName + ".");
    return true;
}
