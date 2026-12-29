/*
 * Zapisane komplety zakładane same przy wejściu w aktywność.
 * Brakujące elementy są pomijane, a w pustych miejscach zostaje to, co gracz ma na sobie.
 * Alchemia, gotowanie i wytwarzanie działają w tle, więc nie przebierają bohatera.
 */
const ACTIVITY_LOADOUT_IDS = Object.freeze({
    hunting: ["hunting", "combat"],
    combat: ["combat", "hunting"],
    mining: ["mining"],
    herbalism: ["herbalism"],
    fishing: ["fishing"]
});

/* true podczas wznawiania gry po wczytaniu: wtedy niczego nie przebieramy. */
let activityLoadoutSuppressed = false;

/* Zakłada z kompletu to, co gracz ma i może nosić. Zwraca nazwy założonych i brakujących. */
function equipAvailableLoadoutItems(loadout) {
    const result = { equipped: [], missing: [] };
    const equipmentBefore = { ...player.equipment };

    equipmentLoadoutSlots.forEach(slot => {
        const itemId = loadout[slot];
        if (!itemId || player.equipment[slot] === itemId) {
            return;
        }
        const item = items[itemId];
        const usable = item && isEquipmentLoadoutItemCompatible(item, slot) &&
            (Number(player.level) || 1) >= (Number(item.requiredLevel) || 1) &&
            getInventoryItemQuantity(itemId) > 0;
        if (!usable) {
            result.missing.push(item?.name || itemId);
            return;
        }
        if (player.equipment[slot]) {
            addItemToInventory(player.equipment[slot]);
        }
        removeItemFromInventory(itemId, 1);
        player.equipment[slot] = itemId;
        result.equipped.push(item.name);
    });

    if (result.equipped.length && typeof notifyEquipmentSetThresholdChanges === "function") {
        notifyEquipmentSetThresholdChanges(equipmentBefore, player.equipment);
    }
    return result;
}

/* activity: "hunting" | "combat" (loch) | "mining" | "herbalism" | "fishing". */
function applyActivityLoadout(activity) {
    if (activityLoadoutSuppressed || !ACTIVITY_LOADOUT_IDS[activity]) {
        return;
    }

    ensureEquipmentLoadouts();
    const wornBefore = player.wornOutfit || null;

    /* Strój innego zawodu (także w walce) zawsze schodzi. */
    if (player.wornOutfit && player.wornOutfit !== activity) {
        player.wornOutfit = null;
    }

    const loadoutId = ACTIVITY_LOADOUT_IDS[activity].find(id => player.equipmentLoadouts[id]);
    let changed = [];
    let missing = [];

    if (loadoutId) {
        const settings = getEquipmentLoadoutSettings(loadoutId);
        const equipped = equipAvailableLoadoutItems(player.equipmentLoadouts[loadoutId]);
        const applied = applyEquipmentLoadoutSettings(settings);
        changed = equipped.equipped.concat(applied.applied);
        missing = equipped.missing.concat(applied.skipped);
    }

    /* Bez kompletu (albo przy komplecie sprzed strojów) wraca ostatni wybór gracza. */
    const savedOutfit = loadoutId ? getEquipmentLoadoutSettings(loadoutId)?.outfit : null;
    if (professionOutfits[activity] && !savedOutfit && isOutfitPreferred(activity)) {
        player.wornOutfit = activity;
    }

    if ((player.wornOutfit || null) !== wornBefore) {
        changed.push("strój");
    }
    if (!changed.length && !missing.length) {
        return;
    }

    if (loadoutId && typeof addSystemLog === "function") {
        addSystemLog(
            "🧰 Komplet „" + getEquipmentLoadoutDefinition(loadoutId).name + "” założony automatycznie" +
            (missing.length ? " (brakuje: " + missing.slice(0, 3).join(", ") + ")" : "") + ".",
            "equipment"
        );
    }

    saveGame();
    if (typeof render === "function") render();
    if (typeof refreshHeroEquipmentView === "function") refreshHeroEquipmentView();
    if (typeof refreshProfessionToolsView === "function") refreshProfessionToolsView();
    renderEquipmentLoadouts();
}

function toggleOutfitFromHero(professionId) {
    if (!setOutfitWorn(professionId, getWornOutfit() !== professionId)) {
        return;
    }
    saveGame();
    render();
    if (typeof refreshHeroEquipmentView === "function") refreshHeroEquipmentView();
    renderEquipmentSlots();
    renderEquipmentLoadouts();
}
