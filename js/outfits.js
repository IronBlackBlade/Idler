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

/* Alchemia, gotowanie i wytwarzanie: strój działa bez zakładania. */
function isOutfitPassive(professionId) {
    return professionOutfits[professionId]?.passive === true;
}

/* Czy gracz chce nosić ten strój podczas pracy (dopóki sam go nie zdejmie). */
function isOutfitPreferred(professionId) {
    return getOutfitTier(professionId) > 0 && player.outfitPreference?.[professionId] !== false;
}

/* Ręczne założenie / zdjęcie w panelu bohatera. */
function setOutfitWorn(professionId, worn) {
    if (!getOutfitTier(professionId) || isOutfitPassive(professionId)) {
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

function getOutfitPieceLevel(professionId, slot) {
    const piece = professionOutfits[professionId]?.pieces[slot];
    const level = Math.floor(Number(player?.outfitPieces?.[professionId]?.[slot]) || 0);
    return piece ? Math.max(0, Math.min(piece.tiers.length, level)) : 0;
}

function getOutfitPieceBonus(professionId, effectKey) {
    return Object.entries(professionOutfits[professionId]?.pieces || {}).reduce((sum, [slot, piece]) => {
        return sum + (Number(piece.effects[effectKey]) || 0) * getOutfitPieceLevel(professionId, slot);
    }, 0);
}

/* Używane przez getProfessionSkillBonus (online, offline i szacunki EXP). */
function getOutfitBonus(professionId, effectKey) {
    const active = isOutfitPassive(professionId)
        ? getOutfitTier(professionId) > 0
        : getWornOutfit() === professionId;
    if (!active) {
        return 0;
    }
    return (Number(getOutfitStats(professionId)?.[effectKey]) || 0) + getOutfitPieceBonus(professionId, effectKey);
}

/* Ekwipunek, którego premie liczą się przy pracy w zawodzie ze strojem. */
function getEquipmentWithoutOutfitSlots(professionId, equipment) {
    if (getWornOutfit() !== professionId || !equipment) {
        return equipment;
    }
    const visible = { ...equipment };
    const pieceSlots = Object.keys(professionOutfits[professionId].pieces)
        .filter((slot) => getOutfitPieceLevel(professionId, slot) > 0);
    OUTFIT_COVERED_SLOTS.concat(pieceSlots).forEach((slot) => { visible[slot] = null; });
    return visible;
}

function getOutfitAreas(professionId) {
    if (professionId === "fishing") return fishingAreas;
    return professionId === "herbalism" ? herbalismAreas : miningAreas;
}

function getMasteredOutfitAreaCount(professionId) {
    return getOutfitAreas(professionId)
        .filter((area) => getGatheringMasteryPercent(professionId, area.id) >= 100).length;
}

/* Od 5. stopnia: szansa na dodatkowy zwykły surowiec z poprzedniego obszaru. */
function getOutfitPreviousAreaDrops(professionId, area) {
    const chance = getOutfitBonus(professionId, "oreBonusChance");
    const areas = getOutfitAreas(professionId);
    const index = areas.findIndex((entry) => entry.id === area?.id);
    if (!chance || index < 0 || Math.random() * 100 >= chance) {
        return null;
    }
    return areas[Math.max(0, index - 1)].basicDrops;
}

function rollOutfitHerbalismBonusDrop(area) {
    const drops = getOutfitPreviousAreaDrops("herbalism", area);
    const drop = drops && chooseWeightedHerbalismDrop(drops);
    return drop ? { ...drop, herbalismExp: 0, rarityGroup: "basic", isToolBonus: true } : null;
}

function rollOutfitFishingBonusDrop(area) {
    const drops = getOutfitPreviousAreaDrops("fishing", area);
    const drop = drops && chooseWeightedFishingDrop(drops);
    return drop ? { ...drop, fishingExp: 0, rarityGroup: "basic", isBonusCatch: true } : null;
}

function rollOutfitMiningBonusDrop(area) {
    const drops = getOutfitPreviousAreaDrops("mining", area);
    const drop = drops && chooseWeightedMiningDrop(drops);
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
    const texts = professionOutfits[professionId].texts;
    if ((Number(player[professionId]?.level) || 1) < next.level) {
        return "Wymaga poziomu " + texts.level + " " + next.level;
    }
    if (next.masteredAreas && getMasteredOutfitAreaCount(professionId) < next.masteredAreas) {
        return "Wymaga opanowanych " + texts.areas + ": " +
            getMasteredOutfitAreaCount(professionId) + "/" + next.masteredAreas;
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
    const activity = player.mining?.isMining ? "mining"
        : player.herbalism?.isGathering ? "herbalism"
            : player.fishing?.isFishing ? "fishing" : null;
    const busy = (typeof isFighting !== "undefined" && isFighting) ||
        (activity ? activity !== professionId : Boolean(getWornOutfit()));
    if (tier === 0 && !busy) {
        setOutfitWorn(professionId, true);
    }
    Object.values(outfit.pieces)
        .filter((piece) => piece.unlockTier === tier + 1)
        .forEach((piece) => announceOutfit("Odblokowano do wytworzenia: " + piece.name + "."));
    announceOutfit(tier === 0
        ? "Uszyto: " + outfit.name + "."
        : outfit.name + " ulepszony na stopień " + (tier + 1) + ".");
    return true;
}

/* Co blokuje następny poziom biżuterii (poza kosztem). Pusty napis = nic. */
function getOutfitPieceBlocker(professionId, slot) {
    const piece = professionOutfits[professionId]?.pieces[slot];
    const level = getOutfitPieceLevel(professionId, slot);
    if (!piece || level >= piece.tiers.length) {
        return "Najwyższy poziom";
    }
    const requiredTier = Math.max(piece.unlockTier, level + 1);
    return getOutfitTier(professionId) < requiredTier
        ? "Wymaga stroju na " + requiredTier + ". stopniu"
        : "";
}

function upgradeOutfitPiece(professionId, slot) {
    const piece = professionOutfits[professionId]?.pieces[slot];
    const level = getOutfitPieceLevel(professionId, slot);
    const next = piece?.tiers[level];
    if (!next || getOutfitPieceBlocker(professionId, slot) || !canPayOutfitCost(next)) {
        return false;
    }
    payOutfitCost(next);
    player.outfitPieces = {
        ...(player.outfitPieces || {}),
        [professionId]: { ...(player.outfitPieces?.[professionId] || {}), [slot]: level + 1 }
    };
    announceOutfit(level === 0
        ? "Wytworzono: " + piece.name + "."
        : piece.name + " ulepszony na poziom " + (level + 1) + ".");
    return true;
}

/* „Serce Góry” zostało zastąpione biżuterią: oddajemy koszt, jeśli ktoś je wytworzył. */
function refundRemovedOutfitRelic() {
    if (player.outfitRelics?.mining) {
        player.gold = (Number(player.gold) || 0) + 1000000;
        Object.entries({ mine_amber: 40, pure_crystal: 35, ancient_fossil: 30, burning_crystal: 25,
            earth_core_shard: 30, crystal_heart: 20 }).forEach(([id, quantity]) => addItemToInventory(id, quantity));
    }
    delete player.outfitRelics;
}
