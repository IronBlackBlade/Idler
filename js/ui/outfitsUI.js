/* Zakładka „Zawód” w Wytwarzaniu. */
/* Opisy premii stroju i biżuterii: [klucz, nazwa w texts, jednostka]. */
const OUTFIT_BONUS_LABELS = [
    ["expPercent", "exp", "%"],
    ["doubleYieldChancePercent", "yield", "%"],
    ["extraPotionChancePercent", "extra", "%"],
    ["ingredientSaveChancePercent", "save", "%"],
    ["materialRefundChancePercent", "refund", "%"],
    ["speedPercent", "speed", "%"],
    ["rareChanceBonus", "rare", " pkt proc."],
    ["oreBonusChance", "previous", "%"],
    ["exceptionalChanceBonus", "exceptional", " pkt proc."],
    ["treasureChanceBonus", "treasure", " pkt proc."],
    ["rareDoubleChancePercent", "doubleFind", "%"]
];

function formatOutfitBonuses(professionId, stats) {
    const texts = professionOutfits[professionId].texts;
    return OUTFIT_BONUS_LABELS.filter(([key]) => stats[key]).map(([key, label, unit]) => {
        const value = String(Math.round(stats[key] * 10) / 10).replace(".", ",");
        return key === "oreBonusChance"
            ? value + "% " + texts[label]
            : texts[label] + " +" + value + unit;
    }).join(", ");
}

function formatOutfitPieceBonus(professionId, piece, level) {
    return formatOutfitBonuses(professionId, Object.fromEntries(
        Object.entries(piece.effects).map(([key, value]) => [key, value * level])
    ));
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
        "<p>" + (outfit.passive
            ? "Działa zawsze po uszyciu, także w tle. Nie trzeba go zakładać i nie zajmuje miejsca w ekwipunku."
            : "Zakładasz go w panelu bohatera. Przykrywa broń, tarczę, hełm, zbroję, spodnie, buty i rękawice; " +
                "gdy masz biżuterię " + outfit.texts.jewelry + ", zastępuje ona Twój pierścień, amulet i talizman. " +
                "Do walki i innych prac zdejmuje się sam, a " + outfit.texts.work + " wraca.") + "</p>" +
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
        piece.name + "</h4><small>" + (level ? (professionOutfits[professionId].passive ? "Działa zawsze" : "Zakładany razem ze strojem") : "Jeszcze nie wytworzony") +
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
