/*
 * Ekran „Towarzysze”: aktywny towarzysz, jaja, kolekcja i karmienie.
 * Logika w js/companions.js i js/core/companionCore.js.
 */
let companionFeedOpenId = null;

function companionEl(tag, className, text) {
    const element = document.createElement(tag);
    if (className) {
        element.className = className;
    }
    if (text !== undefined) {
        element.textContent = text;
    }
    return element;
}

function formatCompanionBonusValue(key, value) {
    const info = COMPANION_BONUS_INFO[key];
    const decimals = info.decimals || (Number.isInteger(value) ? 0 : 1);
    return "+" + value.toFixed(decimals).replace(".", ",") + (info.unit.startsWith("%") ? "" : " ") + info.unit;
}

function buildCompanionBonusLines(def, level) {
    const lines = [];
    const current = getCompanionBonusValues(def.id, level);
    Object.keys(def.bonuses).forEach(key => {
        const info = COMPANION_BONUS_INFO[key];
        const now = current[key] || 0;
        const max = def.bonuses[key];
        lines.push(
            info.icon + " " + info.label + ": " +
            (level > 0 ? formatCompanionBonusValue(key, now) : "—") +
            " (maks. " + formatCompanionBonusValue(key, max) + ")"
        );
    });
    return lines;
}

function buildCompanionBar(label, value, max, fillClass) {
    const wrap = companionEl("div", "companion-exp");
    const bar = companionEl("div", "companion-exp-bar");
    const fill = companionEl("div", "companion-exp-fill " + fillClass);
    fill.style.width = (max > 0 ? Math.min(100, (value / max) * 100) : 100) + "%";
    bar.appendChild(fill);
    wrap.appendChild(bar);
    wrap.appendChild(companionEl("span", "companion-exp-text", label + ": " + value + " / " + max + (value >= max ? " ✔" : "")));
    return wrap;
}

function describeCompanionGrowth(remainingMs, targetLevel) {
    return "🌱 Rośnie: poziom " + targetLevel + " za " + formatCompanionDuration(remainingMs);
}

/* Co sekundę odświeża liczniki wzrostu bez przerysowywania ekranu. */
function updateCompanionTimers() {
    const state = getCompanionState();
    document.querySelectorAll(".companion-growth[data-companion-id]").forEach(element => {
        const entry = state.owned[element.dataset.companionId];
        if (entry && entry.growthRemainingMs > 0) {
            element.textContent = describeCompanionGrowth(entry.growthRemainingMs, Number(element.dataset.targetLevel));
        }
    });
}

/* Dwa paski: awans wymaga obu naraz, potem trwa wzrost. */
function buildCompanionProgress(entry, id) {
    const progress = getCompanionProgress(entry);
    const wrap = companionEl("div", "companion-progress");
    if (progress.isMax) {
        wrap.appendChild(companionEl("span", "companion-exp-text", "Maksymalny poziom"));
        return wrap;
    }
    wrap.appendChild(buildCompanionBar("EXP z aktywności", progress.exp, progress.expToNext, "is-exp"));
    wrap.appendChild(buildCompanionBar("Nakarmienie", progress.fed, progress.fedToNext, "is-fed"));
    if (progress.isGrowing) {
        const growth = companionEl("p", "companion-growth");
        growth.dataset.companionId = id;
        growth.dataset.targetLevel = String(progress.level + 1);
        growth.textContent = describeCompanionGrowth(progress.growthRemainingMs, progress.level + 1);
        wrap.appendChild(growth);
        return wrap;
    }
    wrap.appendChild(companionEl(
        "span",
        "companion-exp-text",
        progress.exp >= progress.expToNext && progress.fed < progress.fedToNext
            ? "Brakuje nakarmienia do awansu."
            : progress.fed >= progress.fedToNext && progress.exp < progress.expToNext
                ? "Brakuje EXP-a z aktywności do awansu."
                : "Awans wymaga obu pasków naraz."
    ));
    return wrap;
}

function getFeedableInventoryEntries(companionId) {
    const entries = [];
    (player.inventory || []).forEach(entry => {
        const quantity = Math.floor(Number(entry.quantity) || 0);
        const exp = quantity > 0 ? getFeedExp(companionId, items[entry.itemId]) : 0;
        if (exp > 0) {
            entries.push({ itemId: entry.itemId, quantity, exp });
        }
    });
    const def = getCompanionDefinition(companionId);
    entries.sort((a, b) => {
        const favA = items[a.itemId].type === def.favorite ? 0 : 1;
        const favB = items[b.itemId].type === def.favorite ? 0 : 1;
        return favA - favB || b.exp - a.exp;
    });
    return entries;
}

function handleCompanionFeed(companionId, itemId, quantity) {
    const result = feedCompanion(companionId, itemId, quantity);
    if (!result.ok && typeof showNotification === "function") {
        showNotification(result.reason, "error");
    }
}

function buildCompanionFeedPanel(def) {
    const panel = companionEl("div", "companion-feed");
    const entries = getFeedableInventoryEntries(def.id);

    if (entries.length === 0) {
        panel.appendChild(companionEl("p", "companion-empty", "Nie masz nic, czym można go nakarmić."));
        return panel;
    }

    panel.appendChild(companionEl(
        "p",
        "companion-feed-hint",
        "Ulubione: " + getCompanionFavoriteLabel(def.favorite) + " (daje 4× więcej pokarmu niż inne jedzenie)."
    ));

    entries.slice(0, 40).forEach(entry => {
        const item = items[entry.itemId];
        const row = companionEl("div", "companion-feed-row");
        const favorite = item.type === def.favorite;
        row.appendChild(companionEl(
            "span",
            "companion-feed-name" + (favorite ? " is-favorite" : ""),
            (favorite ? "⭐ " : "") + item.name + " ×" + entry.quantity
        ));
        row.appendChild(companionEl("span", "companion-feed-exp", "+" + entry.exp + " pokarmu"));

        [[1, "1"], [10, "10"], [entry.quantity, "Wszystko"]].forEach(([amount, label]) => {
            if (amount < 1 || (label !== "1" && amount < 2)) {
                return;
            }
            const button = companionEl("button", "companion-small-button", label);
            button.type = "button";
            button.onclick = () => handleCompanionFeed(def.id, entry.itemId, Math.min(amount, entry.quantity));
            row.appendChild(button);
        });
        panel.appendChild(row);
    });

    return panel;
}

function getCompanionFavoriteLabel(type) {
    return {
        herb: "zioła",
        food: "potrawy",
        fish: "ryby",
        processed_material: "wytopione materiały",
        crafting_material: "materiały rzemieślnicze"
    }[type] || type;
}

function buildCompanionCard(def, state) {
    const owned = state.owned[def.id];
    const isActive = state.activeId === def.id;
    const card = companionEl("div", "companion-card" + (isActive ? " is-active" : "") + (owned ? "" : " is-locked") + (def.tier === "rare" ? " is-rare" : ""));

    if (!owned) {
        card.appendChild(companionEl("div", "companion-icon", "❓"));
        card.appendChild(companionEl("h3", "", def.tier === "rare" ? "Rzadki towarzysz" : "Nieodkryty towarzysz"));
        card.appendChild(companionEl("p", "companion-desc", "Wykluj jajo, by go poznać."));
        return card;
    }

    const progress = getCompanionProgress(owned);
    const head = companionEl("div", "companion-head");
    head.appendChild(companionEl("div", "companion-icon", def.icon));
    const title = companionEl("div", "companion-title");
    title.appendChild(companionEl("h3", "", def.name + " — poz. " + progress.level + "/" + COMPANION_MAX_LEVEL));
    if (isActive) {
        title.appendChild(companionEl("span", "companion-badge", "Aktywny"));
    }
    if (def.tier === "rare") {
        title.appendChild(companionEl("span", "companion-badge is-rare", "Rzadki"));
    }
    head.appendChild(title);
    card.appendChild(head);

    card.appendChild(companionEl("p", "companion-desc", def.description));
    buildCompanionBonusLines(def, progress.level).forEach(line => {
        card.appendChild(companionEl("p", "companion-bonus", line));
    });
    card.appendChild(buildCompanionProgress(owned, def.id));

    const actions = companionEl("div", "companion-actions");
    const activate = companionEl("button", "", isActive ? "Zdejmij" : "Aktywuj");
    activate.type = "button";
    activate.onclick = () => {
        const result = activateCompanion(isActive ? null : def.id);
        if (!result.ok && typeof showNotification === "function") {
            showNotification(result.reason, "error");
        }
    };
    actions.appendChild(activate);

    const feed = companionEl("button", "", companionFeedOpenId === def.id ? "Zwiń karmienie" : "Nakarm");
    feed.type = "button";
    feed.onclick = () => {
        companionFeedOpenId = companionFeedOpenId === def.id ? null : def.id;
        renderCompanionsScreen();
    };
    actions.appendChild(feed);
    card.appendChild(actions);

    if (companionFeedOpenId === def.id) {
        card.appendChild(buildCompanionFeedPanel(def));
    }

    return card;
}

function buildCompanionEggSection(state) {
    const section = companionEl("div", "companion-section");
    section.appendChild(companionEl("h2", "", "🥚 Jaja (" + state.eggs.length + "/" + COMPANION_RULES.maxEggs + ")"));

    if (state.eggs.length === 0) {
        section.appendChild(companionEl(
            "p",
            "companion-empty",
            "Jaja wypadają z pokonanych bossów (ok. " + COMPANION_RULES.bossEggChance +
            "%) i ze skrzyń łowieckich (ok. " + COMPANION_RULES.chestEggChance +
            "%). Wykluwają się po " + COMPANION_RULES.eggHatchKills + " zabitych wrogach."
        ));
        return section;
    }

    state.eggs.forEach((egg, index) => {
        const row = companionEl("div", "companion-egg" + (egg.tier === "rare" ? " is-rare" : ""));
        row.appendChild(companionEl("span", "", egg.tier === "rare" ? "🥚✨ Rzadkie jajo" : "🥚 Jajo"));
        row.appendChild(companionEl(
            "span",
            "companion-egg-progress",
            index === 0
                ? egg.kills + " / " + COMPANION_RULES.eggHatchKills + " zabójstw"
                : "czeka w kolejce"
        ));
        section.appendChild(row);
    });
    return section;
}

function renderCompanionsScreen() {
    const container = document.getElementById("companions-content");
    if (!container) {
        return;
    }

    const state = getCompanionState();
    container.replaceChildren();

    container.appendChild(companionEl(
        "p",
        "companion-intro",
        "Aby awansować, towarzysz musi jednocześnie zdobyć EXP (zabicia wrogów, praca w zawodach – tylko gdy jest aktywny) i zostać nakarmiony. Potem rośnie (od 1 godziny na poziom 2 do 7 dni na poziom 10; czas płynie podczas gry i za czas nieobecności, tak jak inne postępy offline). " +
        "Aktywny może być tylko jeden – zmianę wykonasz poza walką."
    ));

    container.appendChild(buildCompanionEggSection(state));

    const section = companionEl("div", "companion-section");
    section.appendChild(companionEl("h2", "", "🐾 Kolekcja (" + Object.keys(state.owned).length + "/" + COMPANIONS.length + ")"));
    const grid = companionEl("div", "companion-grid");
    COMPANIONS.forEach(def => grid.appendChild(buildCompanionCard(def, state)));
    section.appendChild(grid);
    container.appendChild(section);
}
