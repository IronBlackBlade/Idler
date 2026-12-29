/* Zakładka „Zawód” w Wytwarzaniu. */
function formatOutfitPieceBonus(piece, level) {
    const value = (key) => String(Math.round((piece.effects[key] || 0) * level * 10) / 10).replace(".", ",");
    const parts = [];
    if (piece.effects.speedPercent) parts.push("szybkość kopania +" + value("speedPercent") + "%");
    if (piece.effects.rareChanceBonus) parts.push("rzadkie surowce +" + value("rareChanceBonus") + " pkt proc.");
    if (piece.effects.exceptionalChanceBonus) {
        parts.push("wyjątkowe +" + value("exceptionalChanceBonus") + " pkt proc.");
    }
    if (piece.effects.rareDoubleChancePercent) {
        parts.push("podwójne klejnoty i znaleziska +" + value("rareDoubleChancePercent") + "%");
    }
    return parts.join(", ");
}

function formatOutfitBonuses(tier) {
    const parts = [
        "EXP kopania +" + tier.expPercent + "%",
        "podwójny surowiec +" + tier.doubleYieldChancePercent + "%"
    ];
    if (tier.oreBonusChance) {
        parts.push(tier.oreBonusChance + "% szansy na surowiec z poprzedniego szybu");
    }
    if (tier.exceptionalChanceBonus) {
        parts.push("wyjątkowy surowiec +" + String(tier.exceptionalChanceBonus).replace(".", ",") + " pkt proc.");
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
        "gdy masz biżuterię górnika, zastępuje ona Twój pierścień, amulet i talizman. Do walki i innych prac zdejmuje się sam, " +
        "a przy kopaniu wraca.</p>" +
        (current ? '<p class="outfit-bonus"><b>Teraz:</b> ' + formatOutfitBonuses(current) + "</p>" : "");

    if (next) {
        html += '<p class="outfit-bonus"><b>Stopień ' + (tier + 1) + ":</b> " + formatOutfitBonuses(next) + "</p>" +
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
        (level ? '<p class="outfit-bonus"><b>Teraz:</b> ' + formatOutfitPieceBonus(piece, level) + "</p>" : "");

    if (next) {
        const locked = getOutfitTier(professionId) < piece.unlockTier;
        html += '<p class="outfit-bonus"><b>Poziom ' + (level + 1) + ":</b> " +
            formatOutfitPieceBonus(piece, level + 1) + "</p>" +
            (locked ? "" : getOutfitCostHtml(next)) +
            '<button type="button" ' + (ready ? "" : "disabled ") +
            "onclick=\"upgradeOutfitPieceFromUI('" + professionId + "','" + slot + "')\">" +
            (blocker || (ready ? (level ? "Ulepsz" : "Wytwórz") : "Brakuje zasobów")) + "</button>";
    }
    return html + "</article>";
}

function getOutfitPanelHtml() {
    return '<div class="outfit-grid">' + getOutfitCardHtml("mining") +
        Object.keys(professionOutfits.mining.pieces).map((slot) => getOutfitPieceCardHtml("mining", slot)).join("") +
        "</div>";
}

function upgradeOutfitFromUI(professionId) {
    if (upgradeOutfit(professionId)) renderCrafting();
}

function upgradeOutfitPieceFromUI(professionId, slot) {
    if (upgradeOutfitPiece(professionId, slot)) renderCrafting();
}
