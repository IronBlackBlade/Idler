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

function formatOutfitDuration(milliseconds) {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours) return hours + " godz. " + minutes + " min";
    return minutes ? minutes + " min " + (seconds % 60) + " s" : seconds + " s";
}

function getOutfitJobHtml() {
    const job = getOutfitJob();
    if (!job) return "";
    return '<div class="outfit-job"><p><b>W trakcie:</b> ' + getOutfitJobName(job) + " (" +
        (job.slot ? "poziom " : "stopień ") + job.level + ')</p><div class="outfit-job-track"><i></i></div>' +
        '<p class="outfit-job-remaining"></p>' +
        '<button type="button" onclick="cancelOutfitJobFromUI()">Anuluj (zwrot kosztów)</button></div>';
}

/* Odświeża sam pasek i czas, bez przerysowywania całej zakładki. */
function updateOutfitJobUI() {
    const job = getOutfitJob();
    const box = document.querySelector("#crafting-list .outfit-job");
    if (!job || !box) return;
    const total = Math.max(1, job.finishesAt - job.startedAt);
    const left = Math.max(0, job.finishesAt - Date.now());
    box.querySelector(".outfit-job-track i").style.width = Math.min(100, (1 - left / total) * 100) + "%";
    box.querySelector(".outfit-job-remaining").textContent = "Pozostało: " + formatOutfitDuration(left);
}

/* Rzadkość (kolor karty) rośnie ze stopniem, który powstanie. */
function getOutfitRarity(level) {
    return ["common", "uncommon", "rare", "epic", "legendary"][Math.max(0, Math.ceil(level / 2) - 1)];
}

function getOutfitMaterialsHtml(cost) {
    return '<div class="crafting-materials">' + Object.entries(cost.materials).map(([itemId, required]) => {
        const owned = getInventoryItemQuantity(itemId);
        return '<span class="crafting-material-link ' + (owned >= required ? "material-ok" : "material-missing") +
            '" data-crafting-material-id="' + itemId + '" role="button" tabindex="0" ' +
            'title="Pokaż, skąd zdobyć ten składnik">' + (owned >= required ? "✅" : "❌") + " " +
            (items[itemId]?.name || itemId) + ": " + formatCompactNumber(owned) + "/" +
            formatCompactNumber(required) + "</span>";
    }).join("") + "</div>";
}

/*
 * Karta w tym samym układzie co receptury wytwarzania (nagłówek ze znacznikami, zwijanie,
 * zielona „da się wytworzyć”, kafelki materiałów, przycisk).
 * entry: { id, name, note, level, max, next, blocker, slot, current, upcoming, buttonText, onclick }
 */
function getOutfitRecipeCardHtml(entry) {
    const next = entry.next;
    const level = next ? entry.level + 1 : entry.level;
    const rarity = getOutfitRarity(level);
    const job = getOutfitJob();

    let html = '<div class="crafting-item outfit-card rarity-' + rarity +
        (next && entry.blocker ? " crafting-level-locked" : "") + '" data-crafting-recipe-id="' + entry.id + '">';

    if (next && entry.blocker) {
        html += '<div class="crafting-level-lock-message">🔒 ' + entry.blocker + "</div>";
    }

    html += '<div class="crafting-item-header"><div class="crafting-item-title-row">' +
        '<strong class="crafting-item-name">' + entry.name + "</strong></div>" +
        '<div class="crafting-item-meta">' +
        '<span class="crafting-meta-badge crafting-rarity-badge rarity-' + rarity + '">' +
        getCraftingRarityLabel(rarity) + "</span>" +
        '<span class="crafting-meta-badge crafting-requirement-badge outfit-tier">' +
        (entry.slot ? "Poziom " : "Stopień ") + entry.level + " / " + entry.max + "</span>";

    if (next) {
        html += '<span class="crafting-meta-badge crafting-exp-badge">⭐ +' +
            formatCompactNumber(getOutfitJobBaseExp(level, entry.slot)) + " EXP</span>" +
            '<span class="crafting-meta-badge crafting-time-badge">⏱️ ' +
            formatOutfitDuration(getOutfitJobDurationMs(level, entry.slot)) + "</span>";
    }

    html += "</div></div>" +
        '<p class="crafting-item-description">' + entry.note + "</p>" +
        '<div class="crafting-item-stats">' +
        (entry.current ? "<span><b>Teraz:</b> " + entry.current + "</span>" : "") +
        (next ? "<span><b>" + (entry.slot ? "Poziom " : "Stopień ") + level + ":</b> " + entry.upcoming + "</span>" : "") +
        "</div>";

    if (next) {
        const affordable = canPayOutfitCost(next);
        const ready = !entry.blocker && !job && affordable;
        const gold = Math.max(0, Number(player.gold) || 0);

        html += '<div class="crafting-batch-panel"><div class="crafting-batch-row"><div class="crafting-batch-details-row">' +
            '<span class="crafting-batch-limit">Złoto: <strong>' + formatCompactNumber(gold) + "</strong></span>" +
            '<div class="crafting-batch-summary"><span title="Koszt w złocie">💰 <strong>' +
            formatCompactNumber(next.gold) + "</strong></span>" +
            '<button type="button" class="crafting-main-btn ' + (ready ? "" : "crafting-button-unavailable") +
            '" data-crafting-action="craft" ' + (ready ? "" : "disabled ") + 'onclick="' + entry.onclick + '">' +
            (entry.blocker ? "Zablokowane" : job ? "Trwa inne wytwarzanie"
                : affordable ? entry.buttonText : "Brakuje zasobów") +
            "</button></div></div></div></div>" + getOutfitMaterialsHtml(next);
    }

    return html + "</div>";
}

function getOutfitCardHtml(professionId) {
    const outfit = professionOutfits[professionId];
    const tier = getOutfitTier(professionId);
    const current = getOutfitStats(professionId);
    const next = outfit.tiers[tier];
    const stage = outfit.stageNames[tier >= 8 ? 2 : tier >= 5 ? 1 : 0];

    return getOutfitRecipeCardHtml({
        id: "outfit_" + professionId,
        name: outfit.icon + " " + (tier === outfit.tiers.length ? outfit.finalName : outfit.name),
        note: (tier ? "Etap: " + stage + ". " : "") + (outfit.passive
            ? "Działa zawsze po uszyciu, także w tle. Nie trzeba go zakładać i nie zajmuje miejsca w ekwipunku."
            : "Zakładasz go w panelu bohatera. Przykrywa broń, tarczę, hełm, zbroję, spodnie, buty i rękawice; " +
                "gdy masz biżuterię " + outfit.texts.jewelry + ", zastępuje ona Twój pierścień, amulet i talizman. " +
                "Do walki i innych prac zdejmuje się sam, a " + outfit.texts.work + " wraca."),
        level: tier,
        max: outfit.tiers.length,
        next,
        slot: null,
        blocker: next ? getOutfitUpgradeBlocker(professionId) : "",
        current: current ? formatOutfitBonuses(professionId, current) : "",
        upcoming: next ? formatOutfitBonuses(professionId, next) : "",
        buttonText: tier ? "Ulepsz strój" : "Uszyj strój",
        onclick: "upgradeOutfitFromUI('" + professionId + "')"
    });
}

function getOutfitPieceCardHtml(professionId, slot) {
    const outfit = professionOutfits[professionId];
    const piece = outfit.pieces[slot];
    const level = getOutfitPieceLevel(professionId, slot);
    const next = piece.tiers[level];

    return getOutfitRecipeCardHtml({
        id: "outfit_" + professionId + "_" + slot,
        name: piece.icon + " " + piece.name,
        note: outfit.passive ? "Działa zawsze po wytworzeniu." : "Zakładany razem ze strojem.",
        level,
        max: piece.tiers.length,
        next,
        slot,
        blocker: next ? getOutfitPieceBlocker(professionId, slot) : "",
        current: level ? formatOutfitPieceBonus(professionId, piece, level) : "",
        upcoming: next ? formatOutfitPieceBonus(professionId, piece, level + 1) : "",
        buttonText: level ? "Ulepsz" : "Wytwórz",
        onclick: "upgradeOutfitPieceFromUI('" + professionId + "','" + slot + "')"
    });
}

/* Wybrana podzakładka (zawód) w zakładce „Zawód”. */
let currentOutfitTab = null;

function getOutfitPanelHtml() {
    const professionId = currentOutfitTab || getWornOutfit() || "mining";
    const tabs = Object.entries(professionOutfits).map(([id, outfit]) =>
        '<button type="button" class="hero-tab-button crafting-subcategory-button' + (id === professionId ? " active" : "") +
        '" data-outfit-tab="' + id + '" onclick="setOutfitTab(\'' + id + '\')">' +
        outfit.tabIcon + " " + outfit.tabName + "</button>"
    ).join("");

    /* Pasek wypełniamy zaraz po wstawieniu HTML na stronę. */
    if (getOutfitJob()) setTimeout(updateOutfitJobUI, 0);

    return getOutfitJobHtml() + '<div class="hero-tabs crafting-subcategory-tabs outfit-tabs">' + tabs + "</div>" +
        '<div class="crafting-category-items">' + getOutfitCardHtml(professionId) +
        Object.keys(professionOutfits[professionId].pieces)
            .map((slot) => getOutfitPieceCardHtml(professionId, slot)).join("") +
        "</div>";
}

function setOutfitTab(professionId) {
    currentOutfitTab = professionId;
    renderCrafting();
}

function cancelOutfitJobFromUI() {
    if (cancelOutfitJob()) renderCrafting();
}

function upgradeOutfitFromUI(professionId) {
    if (upgradeOutfit(professionId)) renderCrafting();
}

function upgradeOutfitPieceFromUI(professionId, slot) {
    if (upgradeOutfitPiece(professionId, slot)) renderCrafting();
}
