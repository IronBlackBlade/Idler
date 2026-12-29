/* Zakładka „Zawód” w Wytwarzaniu. */
function formatOutfitPieceBonus(professionId, piece, level) {
    const texts = professionOutfits[professionId].texts;
    const value = (key) => String(Math.round((piece.effects[key] || 0) * level * 10) / 10).replace(".", ",");
    const parts = [];
    if (piece.effects.speedPercent) parts.push(texts.speed + " +" + value("speedPercent") + "%");
    if (piece.effects.rareChanceBonus) parts.push(texts.rare + " +" + value("rareChanceBonus") + " pkt proc.");
    if (piece.effects.exceptionalChanceBonus) {
        parts.push("wyjątkowe +" + value("exceptionalChanceBonus") + " pkt proc.");
    }
    if (piece.effects.treasureChanceBonus) {
        parts.push(texts.treasure + " +" + value("treasureChanceBonus") + " pkt proc.");
    }
    if (piece.effects.rareDoubleChancePercent) {
        parts.push(texts.doubleFind + " +" + value("rareDoubleChancePercent") + "%");
    }
    return parts.join(", ");
}

function formatOutfitBonuses(professionId, tier) {
    const texts = professionOutfits[professionId].texts;
    const parts = [
        texts.exp + " +" + tier.expPercent + "%",
        texts.yield + " +" + tier.doubleYieldChancePercent + "%"
    ];
    if (tier.oreBonusChance) {
        parts.push(tier.oreBonusChance + "% " + texts.previous);
    }
    if (tier.exceptionalChanceBonus) {
        parts.push(texts.exceptional + " +" + String(tier.exceptionalChanceBonus).replace(".", ",") + " pkt proc.");
    }
    if (tier.treasureChanceBonus) {
        parts.push(texts.treasure + " +" + String(tier.treasureChanceBonus).replace(".", ",") + " pkt proc.");
    }
    return parts.join(", ");
}

function getOutfitCostHtml(cost) {
    return '<ul class="outfit-cost">' + getOutfitCostEntries(cost).map((entry) =>
        '<li class="' + (entry.owned >= entry.required ? "has-enough" : "needs-more") + '"><span>' + entry.label +
        "</span><strong>" + formatCompactNumber(entry.owned) + "/" + formatCompactNumber(entry.required) + "</strong></li>"
    ).join("") + "</ul>";
}

function getOutfitCardHtml(professionId) {
    const outfit = professionOutfits[professionId];
    const tier = getOutfitTier(professionId);
    const current = getOutfitStats(professionId);
    const next = outfit.tiers[tier];
    const name = tier === outfit.tiers.length ? outfit.finalName : outfit.name;
    const stage = outfit.stageNames[tier >= 8 ? 2 : tier >= 5 ? 1 : 0];
    const blocker = next ? getOutfitUpgradeBlocker(professionId) : "";
    const ready = Boolean(next) && !blocker && canPayOutfitCost(next);

    let html = '<article class="outfit-card"><header><span class="outfit-icon">' + outfit.icon + "</span><div>" +
        "<h4>" + name + "</h4><small>" + (tier ? "Etap: " + stage : "Jeszcze nie uszyty") + "</small></div>" +
        '<strong class="outfit-tier">' + tier + " / " + outfit.tiers.length + "</strong></header>" +
        "<p>Zakładasz go w panelu bohatera. Przykrywa broń, tarczę, hełm, zbroję, spodnie, buty i rękawice; " +
        "gdy masz biżuterię " + outfit.texts.jewelry + ", zastępuje ona Twój pierścień, amulet i talizman. " +
        "Do walki i innych prac zdejmuje się sam, a " + outfit.texts.work + " wraca.</p>" +
        (current ? '<p class="outfit-bonus"><b>Teraz:</b> ' + formatOutfitBonuses(professionId, current) + "</p>" : "");

    if (next) {
        html += '<p class="outfit-bonus"><b>Stopień ' + (tier + 1) + ":</b> " + formatOutfitBonuses(professionId, next) + "</p>" +
            getOutfitCostHtml(next) +
            '<button type="button" ' + (ready ? "" : "disabled ") +
            "onclick=\"upgradeOutfitFromUI('" + professionId + "')\">" +
            (blocker || (ready ? (tier ? "Ulepsz strój" : "Uszyj strój") : "Brakuje zasobów")) + "</button>";
    }
    return html + "</article>";
}

function getOutfitPieceCardHtml(professionId, slot) {
    const piece = professionOutfits[professionId].pieces[slot];
    const level = getOutfitPieceLevel(professionId, slot);
    const next = piece.tiers[level];
    const blocker = next ? getOutfitPieceBlocker(professionId, slot) : "";
    const ready = Boolean(next) && !blocker && canPayOutfitCost(next);

    let html = '<article class="outfit-card"><header><span class="outfit-icon">' + piece.icon + "</span><div><h4>" +
        piece.name + "</h4><small>" + (level ? "Zakładany razem ze strojem" : "Jeszcze nie wytworzony") +
        '</small></div><strong class="outfit-tier">' + level + " / " + piece.tiers.length + "</strong></header>" +
        (level ? '<p class="outfit-bonus"><b>Teraz:</b> ' + formatOutfitPieceBonus(professionId, piece, level) + "</p>" : "");

    if (next) {
        const locked = getOutfitTier(professionId) < piece.unlockTier;
        html += '<p class="outfit-bonus"><b>Poziom ' + (level + 1) + ":</b> " +
            formatOutfitPieceBonus(professionId, piece, level + 1) + "</p>" +
            (locked ? "" : getOutfitCostHtml(next)) +
            '<button type="button" ' + (ready ? "" : "disabled ") +
            "onclick=\"upgradeOutfitPieceFromUI('" + professionId + "','" + slot + "')\">" +
            (blocker || (ready ? (level ? "Ulepsz" : "Wytwórz") : "Brakuje zasobów")) + "</button>";
    }
    return html + "</article>";
}

/* Wybrana podzakładka (zawód) w zakładce „Zawód”. */
let currentOutfitTab = null;

function getOutfitPanelHtml() {
    const professionId = currentOutfitTab || getWornOutfit() || "mining";
    const tabs = Object.entries(professionOutfits).map(([id, outfit]) =>
        '<button type="button" class="hero-tab-button crafting-tab-button' + (id === professionId ? " active" : "") +
        '" data-outfit-tab="' + id + '" onclick="setOutfitTab(\'' + id + '\')">' +
        outfit.tabIcon + " " + outfit.tabName + "</button>"
    ).join("");

    return '<div class="hero-tabs crafting-tabs outfit-tabs">' + tabs + "</div>" +
        '<div class="outfit-grid">' + getOutfitCardHtml(professionId) +
        Object.keys(professionOutfits[professionId].pieces)
            .map((slot) => getOutfitPieceCardHtml(professionId, slot)).join("") +
        "</div>";
}

function setOutfitTab(professionId) {
    currentOutfitTab = professionId;
    renderCrafting();
}

function upgradeOutfitFromUI(professionId) {
    if (upgradeOutfit(professionId)) renderCrafting();
}

function upgradeOutfitPieceFromUI(professionId, slot) {
    if (upgradeOutfitPiece(professionId, slot)) renderCrafting();
}
