/* Zakładka „Zawód” w Wytwarzaniu. */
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
        "pierścień, amulet i talizman działają dalej. Do walki i innych prac zdejmuje się sam, " +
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

function getOutfitRelicCardHtml(professionId) {
    const outfit = professionOutfits[professionId];
    const owned = hasOutfitRelic(professionId);
    const unlocked = getOutfitTier(professionId) === outfit.tiers.length;
    const ready = !owned && unlocked && canPayOutfitCost(outfit.relicCost);
    return '<article class="outfit-card"><header><span class="outfit-icon">🏔️</span><div><h4>' + outfit.relicName +
        "</h4><small>Część legendarnego talizmanu (1 z 6)</small></div></header>" +
        "<p>Pozostałe części dojdą razem ze strojami kolejnych zawodów.</p>" +
        (owned ? '<p class="outfit-bonus">✅ Zdobyte</p>' :
            (unlocked ? getOutfitCostHtml(outfit.relicCost) : "") +
            '<button type="button" ' + (ready ? "" : "disabled ") +
            "onclick=\"craftOutfitRelicFromUI('" + professionId + "')\">" +
            (!unlocked ? "Wymaga stroju na " + outfit.tiers.length + ". stopniu" : ready ? "Wytwórz" : "Brakuje zasobów") +
            "</button>") +
        "</article>";
}

function getOutfitPanelHtml() {
    return '<div class="outfit-grid">' + getOutfitCardHtml("mining") + getOutfitRelicCardHtml("mining") + "</div>";
}

function upgradeOutfitFromUI(professionId) {
    if (upgradeOutfit(professionId)) renderCrafting();
}

function craftOutfitRelicFromUI(professionId) {
    if (craftOutfitRelic(professionId)) renderCrafting();
}
