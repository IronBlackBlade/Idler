/*
 * Ekran „Towarzysze”: aktywny towarzysz, jaja, kolekcja, Dobry nastrój (karmienie) i talenty.
 * Logika w js/companions.js i js/core/companionCore.js, dane talentów w js/data/companionTalents.js.
 */
let companionFeedOpenId = null;
const companionDetailOpenIds = new Set();
let companionTalentModalId = null;
const companionTalentPrompted = new Set();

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

function notifyCompanionError(reason) {
    if (reason && typeof showNotification === "function") {
        showNotification(reason, "error");
    }
}

function formatCompanionBonusValue(key, value) {
    const info = COMPANION_BONUS_INFO[key];
    const decimals = info.decimals || (Number.isInteger(Math.round(value * 10) / 10) ? 0 : 1);
    const text = (Math.round(value * 100) / 100).toFixed(decimals).replace(".", ",");
    return "+" + text + (info.unit.startsWith("%") ? "" : " ") + info.unit;
}

/* Wiersze bonusów: aktualna wartość (baza + talenty, z nastrojem) i wkład talentów. */
function buildCompanionBonusLines(def, entry) {
    const level = getCompanionProgress(entry).level;
    const total = getCompanionBonusValues(def.id, level, entry);
    const talents = getCompanionTalentBonusValues(def.id, entry);
    const multiplier = getMoodMultiplier(entry);
    const keys = Object.keys(def.bonuses);
    Object.keys(talents).forEach(key => {
        if (!keys.includes(key)) {
            keys.push(key);
        }
    });
    return keys.map(key => {
        const info = COMPANION_BONUS_INFO[key];
        let line = info.icon + " " + info.label + ": " + formatCompanionBonusValue(key, total[key] || 0);
        if (talents[key]) {
            line += " (talent " + formatCompanionBonusValue(key, talents[key] * multiplier) + ")";
        }
        return line;
    });
}

function buildCompanionBar(label, value, max) {
    const wrap = companionEl("div", "companion-exp");
    const bar = companionEl("div", "companion-exp-bar");
    const fill = companionEl("div", "companion-exp-fill");
    fill.style.width = (max > 0 ? Math.min(100, (value / max) * 100) : 100) + "%";
    bar.appendChild(fill);
    wrap.appendChild(bar);
    wrap.appendChild(companionEl("span", "companion-exp-text", max > 0 ? label + ": " + value + " / " + max : label));
    return wrap;
}

/* Sekcja zdolności specjalnej towarzysza (jeśli ją ma). */
function buildCompanionAbilitySection(def, owned, isActive, isExpanded = false) {
    const ability = getCompanionAbility(def.id);
    if (!ability) {
        return null;
    }
    const level = getCompanionProgress(owned).level;
    const current = getCompanionAbilityTier(def.id, level);
    const box = companionEl("div", "companion-ability companion-ability-compact");
    box.appendChild(companionEl("p", "companion-ability-title", ability.icon + " " + ability.name));
    box.appendChild(companionEl("p", "companion-ability-description", ability.description));
    const markedEagleTarget = def.id === "eagle" && typeof enemy !== "undefined" && enemy?.eagleScoutMarked === true;
    box.appendChild(companionEl(
        "p",
        "companion-ability-state",
        markedEagleTarget && !isActive
            ? "✓ Oznaczenie celu pozostaje aktywne po zmianie towarzysza"
            : isActive
                ? "✓ Zdolność aktywna"
                : "💤 Wymaga aktywnego towarzysza"
    ));

    // Wszystkie trzy progi są widoczne po rozwinięciu karty.
    const tiers = companionEl("div", "companion-ability-tiers");
    ability.tiers.forEach(tier => {
        const marker = current && current.level === tier.level ? "▶ " : (level >= tier.level ? "✓ " : "🔒 ");
        const chip = companionEl(
            "span",
            "companion-ability-tier" + (current && current.level === tier.level ? " is-current" : ""),
            marker + "Poz. " + tier.level + ": " + ability.describeTier(tier)
        );
        tiers.appendChild(chip);
    });
    box.appendChild(tiers);

    box.appendChild(companionEl("p", "companion-ability-condition", "Warunek: " + ability.condition));

    if (def.id === "wolf") {
        const status = companionEl("p", "companion-exp-text companion-wolf-status");
        status.dataset.wolfStatus = "1";
        status.textContent = describeWolfStatus();
        box.appendChild(status);
    }
    if (def.id === "phoenix") {
        const status = companionEl("p", "companion-exp-text companion-phoenix-status");
        status.dataset.phoenixStatus = "1";
        status.textContent = describePhoenixStatus();
        box.appendChild(status);
    }
    if (def.id === "owl" && current) {
        const owlState = getOwlProphecyState();
        const progress = Math.min(current.durationMs, owlState.progressMs);
        const bar = buildCompanionBar("Przepowiednia", Math.floor(progress / 1000), Math.floor(current.durationMs / 1000));
        bar.dataset.owlProphecy = "1";
        box.appendChild(bar);
        const remainingMs = Math.max(0, current.durationMs - progress);
        const remainingMinutes = Math.ceil(remainingMs / 60000);
        const hours = Math.floor(remainingMinutes / 60);
        const minutes = remainingMinutes % 60;
        box.appendChild(companionEl("p", "companion-exp-text companion-owl-status",
            (isActive ? "🔮 Następna przepowiednia za: " : "💤 Sowa nieaktywna · postęp wstrzymany · pozostało: ") +
            (hours ? hours + " godz. " : "") + minutes + " min. · aktywność +50%"));
    }
    if (def.id === "fox" && current) {
        const needed = getFoxTrailNeeded(current, getFoxCurrentMoodShare());
        const trail = Math.min(needed, getFoxTrail());
        const progress = buildCompanionBar("Trop", trail, needed);
        progress.dataset.foxTrail = "1";
        box.appendChild(progress);
        if (!isActive) {
            box.appendChild(companionEl("p", "companion-exp-text companion-fox-status", "💤 Lis nieaktywny · trop nie przyrasta"));
        }
    }
    if (def.id === "eagle") {
        const status = getEagleScoutStatus();
        const progress = buildCompanionBar("Zwiad", Math.min(status.count, status.required), status.required);
        progress.dataset.eagleScout = "1";
        box.appendChild(progress);
        const statusLine = companionEl("p", "companion-exp-text companion-eagle-status", "🦅 " + status.label);
        statusLine.dataset.eagleScoutStatus = "1";
        box.appendChild(statusLine);
    }
    return box;
}

/* Status Instynktu przetrwania: cooldown trwa także, gdy Wilk nie jest aktywny. */
function describeWolfStatus() {
    const remaining = getWolfCooldownRemainingMs();
    if (remaining > 0) {
        const seconds = Math.ceil(remaining / 1000);
        return "⏳ Instynkt przetrwania: cooldown " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    }
    return getActiveWolfAbility()
        ? "✔ Instynkt przetrwania: gotowy"
        : "💤 Wilk nieaktywny: zdolność nie działa";
}

/* Status Ostatniego płomienia: cooldown trwa także, gdy Feniks nie jest aktywny. */
function describePhoenixStatus() {
    const remaining = getPhoenixCooldownRemainingMs();
    if (remaining > 0) {
        const seconds = Math.ceil(remaining / 1000);
        return "⏳ Ostatni płomień: cooldown " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    }
    return getActivePhoenixAbility()
        ? "✔ Ostatni płomień: gotowy"
        : "💤 Feniks nieaktywny: zdolność nie działa";
}

function describeCompanionMood(moodMs) {
    return "😊 Dobry nastrój +" + COMPANION_RULES.moodBonusPercent + "% · zostało " + formatCompanionDuration(moodMs);
}

/* Co sekundę odświeża licznik nastroju bez przerysowywania ekranu. */
function updateCompanionTimers() {
    const state = getCompanionState();
    const wolfStatus = document.querySelector(".companion-wolf-status[data-wolf-status]");
    if (wolfStatus && typeof describeWolfStatus === "function") {
        wolfStatus.textContent = describeWolfStatus();
    }
    const phoenixStatus = document.querySelector(".companion-phoenix-status[data-phoenix-status]");
    if (phoenixStatus && typeof describePhoenixStatus === "function") {
        phoenixStatus.textContent = describePhoenixStatus();
    }

    const foxBar = document.querySelector(".companion-exp[data-fox-trail]");
    const foxEntry = state.owned.fox;
    const foxTier = foxEntry
        ? getCompanionAbilityTier("fox", getCompanionProgress(foxEntry).level)
        : null;
    if (foxBar && foxTier) {
        const needed = getFoxTrailNeeded(foxTier, getFoxCurrentMoodShare());
        const trail = Math.min(needed, getFoxTrail());
        const fill = foxBar.querySelector(".companion-exp-fill");
        const text = foxBar.querySelector(".companion-exp-text");
        if (fill) fill.style.width = Math.min(100, trail / needed * 100) + "%";
        if (text) text.textContent = "Trop: " + trail + " / " + needed;
    }

    const owlBar = document.querySelector(".companion-exp[data-owl-prophecy]");
    const owlEntry = state.owned.owl;
    const owlTier = owlEntry
        ? getCompanionAbilityTier("owl", getCompanionProgress(owlEntry).level)
        : null;
    if (owlBar && owlTier) {
        const owlState = getOwlProphecyState();
        const progress = Math.min(owlTier.durationMs, owlState.progressMs);
        const fill = owlBar.querySelector(".companion-exp-fill");
        const text = owlBar.querySelector(".companion-exp-text");
        if (fill) fill.style.width = Math.min(100, progress / owlTier.durationMs * 100) + "%";
        if (text) text.textContent = "Przepowiednia: " + Math.floor(progress / 1000) + " / " + Math.floor(owlTier.durationMs / 1000);
        const status = document.querySelector(".companion-owl-status");
        if (status) {
            const remainingMinutes = Math.ceil(Math.max(0, owlTier.durationMs - progress) / 60000);
            const hours = Math.floor(remainingMinutes / 60);
            const minutes = remainingMinutes % 60;
            const active = state.activeId === "owl";
            status.textContent = (active ? "🔮 Następna przepowiednia za: " : "💤 Sowa nieaktywna · postęp wstrzymany · pozostało: ") +
                (hours ? hours + " godz. " : "") + minutes + " min. · aktywność +50%";
        }
    }

    const eagleStatus = document.querySelector(".companion-eagle-status[data-eagle-scout-status]");
    const eagleBar = document.querySelector(".companion-exp[data-eagle-scout]");
    if (eagleStatus && typeof getEagleScoutStatus === "function") {
        const status = getEagleScoutStatus();
        eagleStatus.textContent = "🦅 " + status.label;
        if (eagleBar) {
            const fill = eagleBar.querySelector(".companion-exp-fill");
            const text = eagleBar.querySelector(".companion-exp-text");
            if (fill) fill.style.width = Math.min(100, status.count / status.required * 100) + "%";
            if (text) text.textContent = "Zwiad: " + Math.min(status.count, status.required) + " / " + status.required;
        }
    }

    document.querySelectorAll(".companion-mood-timer[data-companion-id]").forEach(element => {
        const entry = state.owned[element.dataset.companionId];
        const moodMs = entry ? getCompanionProgress(entry).moodMs : 0;
        if (moodMs > 0) {
            element.textContent = describeCompanionMood(moodMs);
        } else if (element.dataset.active === "1") {
            renderCompanionsScreen();
        }
    });
}

function getFeedableInventoryEntries(companionId) {
    const entries = [];
    (player.inventory || []).forEach(entry => {
        const quantity = Math.floor(Number(entry.quantity) || 0);
        const moodMs = quantity > 0 ? getFeedMoodMs(companionId, items[entry.itemId]) : 0;
        if (moodMs > 0) {
            entries.push({ itemId: entry.itemId, quantity, moodMs });
        }
    });
    const def = getCompanionDefinition(companionId);
    entries.sort((a, b) => {
        const favA = items[a.itemId].companionFood === def.favorite ? 0 : 1;
        const favB = items[b.itemId].companionFood === def.favorite ? 0 : 1;
        return favA - favB || a.itemId.localeCompare(b.itemId);
    });
    return entries;
}

function getCompanionFavoriteLabel(type) {
    return {
        herb: "karma ziołowa",
        food: "karma pełnoporcjowa",
        fish: "karma rybna",
        processed_material: "karma mineralna",
        crafting_material: "karma rzemieślnicza"
    }[type] || type;
}

function describeCompanionFavorite(def) {
    return "⭐ Ulubiona: " + getCompanionFavoriteLabel(def.favorite) + " (" +
        (COMPANION_RULES.moodFavoriteDurationMs / 3600000) + " godz. nastroju zamiast " +
        (COMPANION_RULES.moodDurationMs / 3600000) + ")";
}

function buildCompanionFeedPanel(def) {
    const panel = companionEl("div", "companion-feed");
    const entries = getFeedableInventoryEntries(def.id);

    panel.appendChild(companionEl(
        "p",
        "companion-feed-hint",
        "Karma z Gotowania daje Dobry nastrój (limit " + (COMPANION_RULES.moodMaxMs / 3600000) + " godz.). Opcjonalne – awans nie wymaga karmienia."
    ));

    const favoriteFood = Object.values(items).find(item => item.type === "companion_food" && item.companionFood === def.favorite);
    const hasFavorite = entries.some(entry => items[entry.itemId].companionFood === def.favorite);

    if (!hasFavorite) {
        const cookRow = companionEl("div", "companion-feed-cook");
        cookRow.appendChild(companionEl(
            "span",
            "companion-feed-cook-text",
            (entries.length === 0 ? "Nie masz karmy. " : "") +
            "Ulubiona: " + (favoriteFood ? favoriteFood.name : getCompanionFavoriteLabel(def.favorite)) + " (brak w plecaku)."
        ));
        const feedRecipe = favoriteFood && typeof cookingRecipes !== "undefined"
            ? cookingRecipes.find(recipe => recipe.resultItemId === favoriteFood.id)
            : null;

        if (feedRecipe) {
            cookRow.appendChild(companionEl(
                "span",
                "companion-feed-cook-ingredients",
                "Składniki: " + feedRecipe.ingredients.map(ingredient => {
                    const have = getInventoryItemQuantity(ingredient.itemId);
                    const name = items[ingredient.itemId]?.name || ingredient.itemId;
                    return (have >= ingredient.quantity ? "✔ " : "✖ ") + name + " " + Math.min(have, ingredient.quantity) + "/" + ingredient.quantity;
                }).join(", ")
            ));
        }

        const cookButton = companionEl("button", "companion-small-button", "🍳 Do Gotowania");
        cookButton.type = "button";
        cookButton.onclick = () => openCookingScreen();
        cookRow.appendChild(cookButton);
        panel.appendChild(cookRow);
    }

    if (entries.length === 0) {
        return panel;
    }

    entries.slice(0, 40).forEach(entry => {
        const item = items[entry.itemId];
        const row = companionEl("div", "companion-feed-row");
        const favorite = item.companionFood === def.favorite;
        row.appendChild(companionEl(
            "span",
            "companion-feed-name" + (favorite ? " is-favorite" : ""),
            (favorite ? "⭐ " : "") + item.name + " ×" + entry.quantity
        ));
        row.appendChild(companionEl("span", "companion-feed-exp", "+" + (entry.moodMs / 3600000) + " godz."));

        [[1, "1"], [entry.quantity, "Wszystko"]].forEach(([amount, label]) => {
            if (label !== "1" && amount < 2) {
                return;
            }
            const button = companionEl("button", "companion-small-button", label);
            button.type = "button";
            button.onclick = () => notifyCompanionError(feedCompanion(def.id, entry.itemId, amount).reason);
            row.appendChild(button);
        });
        panel.appendChild(row);
    });

    return panel;
}

/* ---------- Talenty ---------- */

function describeTalentEffects(talent) {
    return Object.entries(talent.effects)
        .map(([key, value]) => COMPANION_BONUS_INFO[key].icon + " " + COMPANION_BONUS_INFO[key].label + " " + formatCompanionBonusValue(key, value))
        .join(", ");
}

function buildCompanionTalentChips(def, entry) {
    const row = companionEl("div", "companion-talents");
    const progress = getCompanionProgress(entry);
    COMPANION_TALENT_LEVELS.forEach(tierLevel => {
        const talent = getCompanionTalentById(def.id, (entry.talents || {})[tierLevel]);
        let text;
        let className = "companion-talent-chip";
        if (talent) {
            text = tierLevel + ": " + talent.icon + " " + talent.name;
            className += " is-chosen";
        } else if (progress.level >= tierLevel) {
            text = tierLevel + ": wybierz!";
            className += " is-pending";
        } else {
            text = tierLevel + ": 🔒";
            className += " is-locked";
        }
        row.appendChild(companionEl("span", className, text));
        if (talent) {
            const detail = companionEl("p", "companion-talent-detail",
                talent.description + " Efekt: " + describeTalentEffects(talent) + ".");
            detail.dataset.talentLevel = String(tierLevel);
            row.appendChild(detail);
        }
    });
    return row;
}

function closeCompanionTalentModal() {
    companionTalentModalId = null;
    const existing = document.getElementById("companion-talent-modal");
    if (existing) {
        existing.remove();
    }
}

function renderCompanionTalentModal() {
    const old = document.getElementById("companion-talent-modal");
    if (old) {
        old.remove();
    }
    const id = companionTalentModalId;
    const def = id ? getCompanionDefinition(id) : null;
    const entry = id ? getCompanionState().owned[id] : null;
    if (!def || !entry) {
        companionTalentModalId = null;
        return;
    }
    const level = getCompanionProgress(entry).level;

    const backdrop = companionEl("div", "companion-modal-backdrop");
    backdrop.id = "companion-talent-modal";
    backdrop.onclick = event => {
        if (event.target === backdrop) {
            closeCompanionTalentModal();
        }
    };
    const box = companionEl("div", "companion-modal");
    box.appendChild(companionEl("h3", "", def.icon + " " + def.name + " — talenty"));
    box.appendChild(companionEl(
        "p",
        "companion-feed-hint",
        "Na poziomach 3, 6 i 9 wybierasz jeden z dwóch talentów. Wybór trwa do resetu (reset jest darmowy, ale tylko poza walką)."
    ));

    COMPANION_TALENT_LEVELS.forEach(tierLevel => {
        const section = companionEl("div", "companion-modal-tier");
        const chosenId = (entry.talents || {})[tierLevel];
        const unlocked = level >= tierLevel;
        section.appendChild(companionEl(
            "h4",
            "",
            "Poziom " + tierLevel + (chosenId ? " ✔" : unlocked ? " — wybierz talent" : " 🔒 (odblokuje się na poziomie " + tierLevel + ")")
        ));
        const options = companionEl("div", "companion-modal-options");
        getCompanionTalentOptions(def.id, tierLevel).forEach(talent => {
            const button = companionEl("button", "companion-talent-option" + (chosenId === talent.id ? " is-chosen" : ""));
            button.type = "button";
            button.disabled = !unlocked || Boolean(chosenId);
            button.appendChild(companionEl("strong", "", talent.icon + " " + talent.name));
            button.appendChild(companionEl("span", "companion-talent-desc", talent.description));
            button.appendChild(companionEl("span", "companion-talent-effect", describeTalentEffects(talent)));
            button.onclick = () => {
                const result = selectCompanionTalent(def.id, tierLevel, talent.id);
                notifyCompanionError(result.reason);
                renderCompanionTalentModal();
            };
            options.appendChild(button);
        });
        section.appendChild(options);
        box.appendChild(section);
    });

    const actions = companionEl("div", "companion-actions");
    const reset = companionEl("button", "", "Resetuj talenty (za darmo)");
    reset.type = "button";
    reset.disabled = Object.keys(entry.talents || {}).length === 0;
    reset.onclick = () => {
        notifyCompanionError(resetCompanionTalentsFree(def.id).reason);
        renderCompanionTalentModal();
    };
    const close = companionEl("button", "", "Zamknij");
    close.type = "button";
    close.onclick = closeCompanionTalentModal;
    actions.appendChild(reset);
    actions.appendChild(close);
    box.appendChild(actions);
    backdrop.appendChild(box);
    document.body.appendChild(backdrop);
}

function openCompanionTalentModal(id) {
    companionTalentModalId = id;
    renderCompanionTalentModal();
}

/* Po awansie na 3/6/9 otwieramy wybór raz; potem przypomina przycisk na karcie. */
function maybePromptCompanionTalent(state) {
    const container = document.getElementById("companions-content");
    if (!container || container.offsetParent === null || companionTalentModalId) {
        return;
    }
    const ids = Object.keys(state.owned).sort((a, b) => (b === state.activeId) - (a === state.activeId));
    for (const id of ids) {
        const tierLevel = getPendingTalentLevel(state.owned[id]);
        const key = id + ":" + tierLevel;
        if (tierLevel && !companionTalentPrompted.has(key)) {
            companionTalentPrompted.add(key);
            openCompanionTalentModal(id);
            return;
        }
    }
}

/* ---------- Karta ---------- */

function buildCompanionCard(def, state) {
    const owned = state.owned[def.id];
    const isActive = state.activeId === def.id;
    const expanded = companionDetailOpenIds.has(def.id);
    const card = companionEl("div", "companion-card" + (isActive ? " is-active" : "") + (owned ? "" : " is-locked") + (def.tier === "rare" ? " is-rare" : ""));

    if (!owned) {
        card.appendChild(companionEl("div", "companion-icon", "❓"));
        card.appendChild(companionEl("h3", "", def.tier === "rare" ? "Rzadki towarzysz" : "Nieodkryty towarzysz"));
        card.appendChild(companionEl("p", "companion-desc", "Wykluj jajo, by go poznać."));
        return card;
    }

    const progress = getCompanionProgress(owned);
    const pendingLevel = getPendingTalentLevel(owned);

    const head = companionEl("div", "companion-head");
    head.appendChild(companionEl("div", "companion-icon", def.icon));
    const title = companionEl("div", "companion-title");
    title.appendChild(companionEl("h3", "", def.name + " — poz. " + progress.level + "/" + COMPANION_MAX_LEVEL));
    if (isActive) title.appendChild(companionEl("span", "companion-badge", "Aktywny"));
    if (def.tier === "rare") title.appendChild(companionEl("span", "companion-badge is-rare", "Rzadki"));
    if (pendingLevel) title.appendChild(companionEl("span", "companion-badge is-talent", "Talent do wyboru"));
    head.appendChild(title);
    card.appendChild(head);

    card.appendChild(buildCompanionBar(
        progress.isMax ? "Więź: poziom maksymalny" : "Więź (EXP)",
        progress.exp,
        progress.isMax ? 0 : progress.expToNext
    ));

    card.appendChild(companionEl("p", "companion-desc", def.description));

    // Bonusy pasywne i zdolność są widoczne od razu na każdej karcie,
    // niezależnie od tego, który towarzysz jest aktualnie aktywny.
    const passive = companionEl("div", "companion-passive-list");
    passive.appendChild(companionEl("span", "companion-passive-label", "Bonus pasywny · działa, gdy towarzysz jest aktywny"));
    buildCompanionBonusLines(def, owned).forEach(line => {
        passive.appendChild(companionEl("p", "companion-bonus", line));
    });
    card.appendChild(passive);

    // Widok zwinięty pozostawia kompaktowe podsumowanie:
    // nagłówek, EXP, opis oraz bonus pasywny. Zdolność, talenty
    // i dodatkowe informacje pojawiają się po rozwinięciu karty.
    if (expanded) {
        const abilitySection = buildCompanionAbilitySection(def, owned, isActive, true);
        if (abilitySection) card.appendChild(abilitySection);

        card.appendChild(buildCompanionTalentChips(def, owned));

        const detailPanel = companionEl("div", "companion-expanded-details");
        if (isActive) {
            const mood = companionEl("p", "companion-mood companion-mood-timer" + (progress.moodMs > 0 ? " is-on" : ""));
            mood.dataset.companionId = def.id;
            mood.dataset.active = progress.moodMs > 0 ? "1" : "0";
            mood.textContent = progress.moodMs > 0
                ? describeCompanionMood(progress.moodMs)
                : "😊 Dobry nastrój: brak (nakarm, by zyskać +" + COMPANION_RULES.moodBonusPercent + "% bonusów)";
            detailPanel.appendChild(mood);
        } else if (progress.moodMs > 0) {
            detailPanel.appendChild(companionEl("p", "companion-mood is-on",
                "😊 Dobry nastrój: " + describeCompanionMood(progress.moodMs) + " (towarzysz nieaktywny)"));
        }
        const nextTalent = getNextTalentLevel(owned);
        detailPanel.appendChild(companionEl(
            "p",
            "companion-exp-text",
            pendingLevel
                ? "Masz niewybrany talent z poziomu " + pendingLevel + "."
                : nextTalent
                    ? "Następny talent: poziom " + nextTalent
                    : "Wszystkie progi talentów osiągnięte."
        ));
        detailPanel.appendChild(companionEl("p", "companion-exp-text", describeCompanionFavorite(def)));
        card.appendChild(detailPanel);
    }

    const actions = companionEl("div", "companion-actions");
    const activate = companionEl("button", "", isActive ? "Zdejmij" : "Aktywuj");
    activate.type = "button";
    activate.onclick = () => notifyCompanionError(activateCompanion(isActive ? null : def.id).reason);
    actions.appendChild(activate);

    const talents = companionEl("button", pendingLevel ? "is-highlight" : "", pendingLevel ? "Wybierz talent" : "Talenty");
    talents.type = "button";
    talents.onclick = () => openCompanionTalentModal(def.id);
    actions.appendChild(talents);

    const details = companionEl("button", "companion-details-toggle", expanded ? "Zwiń" : "Szczegóły");
    details.type = "button";
    details.setAttribute("aria-expanded", expanded ? "true" : "false");
    details.onclick = () => {
        if (companionDetailOpenIds.has(def.id)) {
            companionDetailOpenIds.delete(def.id);
            if (companionFeedOpenId === def.id) companionFeedOpenId = null;
        } else {
            companionDetailOpenIds.add(def.id);
        }
        renderCompanionsScreen();
    };
    actions.appendChild(details);

    if (isActive) {
        const feed = companionEl("button", "", companionFeedOpenId === def.id ? "Zwiń karmienie" : "Nakarm");
        feed.type = "button";
        feed.onclick = () => {
            if (companionFeedOpenId === def.id) {
                companionFeedOpenId = null;
            } else {
                companionDetailOpenIds.add(def.id);
                companionFeedOpenId = def.id;
            }
            renderCompanionsScreen();
        };
        actions.appendChild(feed);
    }
    card.appendChild(actions);

    if (expanded && isActive && companionFeedOpenId === def.id) {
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
        "Aktywny towarzysz zdobywa EXP więzi z zabójstw i pracy w zawodach, a po progu awansuje od razu (poziomy 1–10). " +
        "Na poziomach 3, 6 i 9 wybierasz talent. Jedzenie jest opcjonalne i daje Dobry nastrój: +" + COMPANION_RULES.moodBonusPercent + "% do bonusów na " +
        (COMPANION_RULES.moodDurationMs / 3600000) + " godz. Aktywnego zmienisz poza walką."
    ));

    container.appendChild(buildCompanionEggSection(state));

    const section = companionEl("div", "companion-section");
    section.appendChild(companionEl("h2", "", "🐾 Kolekcja (" + Object.keys(state.owned).length + "/" + COMPANIONS.length + ")"));
    const grid = companionEl("div", "companion-grid");
    // Aktywny na początku.
    COMPANIONS.slice()
        .sort((a, b) => (b.id === state.activeId) - (a.id === state.activeId))
        .forEach(def => grid.appendChild(buildCompanionCard(def, state)));
    section.appendChild(grid);
    container.appendChild(section);

    if (companionTalentModalId) {
        renderCompanionTalentModal();
    } else {
        maybePromptCompanionTalent(state);
    }
}
