const SETTLEMENT_BUILDING_ICONS = Object.freeze({
    town_hall: "🏛️",
    workshop: "🛠️",
    library: "📚",
    watchtower: "🗼",
    barracks: "🛡️",
    market: "🪙",
    training_ground: "⚔️",
    mining_guild: "⛏️",
    herbalist_hut: "🌿",
    fishing_dock: "🎣",
    greenhouse: "🌱",
    alchemy_lab: "⚗️",
    cookhouse: "🍲",
    artisans_guild: "🔨"
});

const SETTLEMENT_BONUS_LABELS = Object.freeze({
    productionSpeedPercent: "Szybkość produkcji",
    professionExpPercent: "EXP profesji",
    gatheringRareChanceBonus: "Szansa na rzadki materiał",
    combatMaxHpPercent: "Maksymalne zdrowie",
    goldRewardPercent: "Złoto z nagród",
    attackPercent: "Atak",
    miningExpPercent: "EXP kopania",
    herbalismExpPercent: "EXP zielarstwa",
    fishingExpPercent: "EXP łowienia",
    gardenExpPercent: "EXP ogrodu",
    alchemyExpPercent: "EXP alchemii",
    cookingExpPercent: "EXP gotowania",
    craftingExpPercent: "EXP wytwarzania"
});

function formatSettlementNumber(value) {
    return Math.max(0, Number(value) || 0).toLocaleString("pl-PL", {
        maximumFractionDigits: 2
    });
}

function getSettlementBuildingBonusText(building) {
    const [bonusKey, bonusPerLevel] = Object.entries(building.bonusesPerLevel || {})[0] || [];
    if (!bonusKey) {
        return "Ratusz pozwala rozwijać pozostałe budynki do poziomu " + building.level + ".";
    }

    const currentBonus = getSettlementBonus(bonusKey);
    const unit = bonusKey === "gatheringRareChanceBonus" ? " pkt proc." : "%";
    return SETTLEMENT_BONUS_LABELS[bonusKey] + ": <strong>+" + formatSettlementNumber(currentBonus) + unit +
        "</strong> <span class=\"settlement-next-bonus\">(+" + formatSettlementNumber(bonusPerLevel) + unit + " za poziom)</span>";
}

function getSettlementBuildingCardHtml(building, isOpen) {
    const atBuildingLimit = building.level >= SETTLEMENT_BUILDINGS[building.id].maxLevel;
    const atTownHallLimit = building.level >= building.maxLevel && !atBuildingLimit;
    const costLines = [
        {
            label: "Złoto",
            owned: Math.max(0, Number(player.gold) || 0),
            required: building.cost.gold,
            enough: (Number(player.gold) || 0) >= building.cost.gold
        },
        ...building.cost.materials.map((material) => {
            const owned = getInventoryItemQuantity(material.itemId);
            return {
                label: items[material.itemId]?.name || material.itemId,
                owned,
                required: material.quantity,
                enough: owned >= material.quantity
            };
        })
    ];
    const costHtml = costLines.map((cost) => {
        return '<li class="' + (cost.enough ? "has-enough" : "needs-more") + '">' +
            "<span>" + cost.label + "</span><strong>" + formatSettlementNumber(cost.owned) + "/" + formatSettlementNumber(cost.required) + "</strong></li>";
    }).join("");
    const unmetPrerequisites = building.prerequisites.filter((prerequisite) => {
        return prerequisite.currentLevel < prerequisite.requiredLevel;
    });
    const prerequisitesHtml = building.prerequisites.length
        ? '<div class="settlement-building-prerequisites"><h4>Wymagany poziom budynków</h4><ul>' +
            building.prerequisites.map((prerequisite) => {
                const enough = prerequisite.currentLevel >= prerequisite.requiredLevel;
                return '<li class="' + (enough ? "has-enough" : "needs-more") + '"><span>' + prerequisite.name +
                    '</span><strong>' + prerequisite.currentLevel + "/" + prerequisite.requiredLevel + "</strong></li>";
            }).join("") + '</ul></div>'
        : "";
    const buttonDisabled = atBuildingLimit || atTownHallLimit || !building.canUpgrade;
    const buttonLabel = atBuildingLimit
        ? "Maksymalny poziom"
        : atTownHallLimit
            ? "Ulepsz najpierw Ratusz"
            : unmetPrerequisites.length
                ? "Rozwiń wymagane budynki"
                : building.canUpgrade
                    ? "Ulepsz budynek"
                    : "Brakuje zasobów";
    const statusLabel = atBuildingLimit
        ? "Maksymalny poziom"
        : atTownHallLimit
            ? "Wymagany wyższy Ratusz"
            : unmetPrerequisites.length
                ? "Wymagany rozwój innych budynków"
                : building.canUpgrade
                    ? "Gotowe do ulepszenia"
                    : "Brakuje zasobów";

    return '<details class="settlement-building-card' + (building.canUpgrade ? " is-affordable" : "") + '"' +
        ' data-building-id="' + building.id + '"' + (isOpen ? " open" : "") + '>' +
        '<summary class="settlement-building-header"><span class="settlement-building-icon">' + SETTLEMENT_BUILDING_ICONS[building.id] + '</span>' +
        '<div class="settlement-building-summary-text"><h3>' + building.name + '</h3>' +
        '<small class="settlement-resource-source">' + building.resourceSource + '</small>' +
        '<small class="settlement-building-status' + (building.canUpgrade ? " is-ready" : "") + '">' + statusLabel + '</small></div>' +
        '<span class="settlement-level" aria-label="Poziom ' + building.level + ' z ' + building.maxLevel + '">' + building.level + ' / ' + building.maxLevel + '</span></summary>' +
        '<div class="settlement-building-details"><p class="settlement-building-description">' + building.description + '</p>' +
        '<p class="settlement-building-bonus">' + getSettlementBuildingBonusText(building) + '</p>' +
        prerequisitesHtml +
        '<div class="settlement-building-cost"><h4>Koszt następnego poziomu</h4><ul>' + costHtml + '</ul></div>' +
        '<button type="button" class="settlement-upgrade-button" onclick="upgradeSettlementBuildingFromUI(\'' + building.id + '\')" ' +
        (buttonDisabled ? "disabled" : "") + ">" + buttonLabel + "</button></div></details>";
}

function renderSettlementScreen() {
    const container = document.getElementById("settlement-content");
    if (!container) {
        return;
    }

    const buildings = getSettlementBuildingInfo();
    const townHall = buildings.find((building) => building.id === "town_hall");
    // Przerysowanie ekranu nie może zwijać kafelków, które gracz rozwinął.
    const openIds = new Set(Array.from(container.querySelectorAll("details[open][data-building-id]"),
        (card) => card.dataset.buildingId));
    container.innerHTML =
        '<div class="settlement-overview"><div><span class="settlement-eyebrow">Poziom osady</span>' +
        '<strong>' + townHall.level + '</strong></div><p>Ratusz odblokowuje kolejne poziomy, a część budynków wymaga rozwoju innych. Premie działają stale, także poza ekranem osady.</p></div>' +
        '<div class="settlement-building-grid">' + buildings.map((building) => getSettlementBuildingCardHtml(building, openIds.has(building.id))).join("") + '</div>';
}

function openSettlementScreen() {
    showScreen("screen-settlement");
}

function upgradeSettlementBuildingFromUI(buildingId) {
    const result = upgradeSettlementBuilding(buildingId);
    if (!result.ok && typeof showNotification === "function") {
        showNotification("Nie udało się ulepszyć budynku. Sprawdź wymagany poziom Ratusza i zasoby.", "error");
    }
    renderSettlementScreen();
}
