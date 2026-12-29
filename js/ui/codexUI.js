/* ======================================================
   KODEKS VELMORY - ekran (wersja 0.4.0+)
   Działy Kroniki i Atlas. Pozostałe działy (CODEX_SECTIONS z ready:false)
   nie są pokazywane, dopóki nie dostaną własnego interfejsu.
   Tekst wstawiany jest przez textContent (bez innerHTML).
   ====================================================== */

let codexActiveSection = "chronicles";
const codexBestiaryFilters = { category: "all", region: "all", kind: "all", search: "" };

function codexEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function codexCard(icon, title, bodyBuilder, options = {}) {
    const card = codexEl("details", "codex-card" + (options.locked ? " codex-card-locked" : ""));
    card.dataset.codexEntry = options.entryId || "";
    if (options.open) card.open = true;

    const summary = codexEl("summary", "codex-card-title");
    summary.appendChild(codexEl("span", "codex-card-icon", icon));
    summary.appendChild(codexEl("span", "", title));
    card.appendChild(summary);

    const body = codexEl("div", "codex-card-body");
    bodyBuilder(body);
    card.appendChild(body);
    return card;
}

function codexParagraphs(body, list) {
    list.forEach(text => body.appendChild(codexEl("p", "", text)));
}

function renderCodexChronicles(root) {
    WORLD_LORE.chronicles.forEach(entry => {
        if (!isCodexEntryDiscovered(entry.id)) {
            root.appendChild(codexCard("❓", "Nieznana kronika", body => {
                body.appendChild(codexEl("p", "codex-hint", entry.hint || "Tej wiedzy jeszcze nie posiadasz."));
            }, { locked: true, entryId: entry.id }));
            return;
        }

        root.appendChild(codexCard(entry.icon, entry.title, body => {
            codexParagraphs(body, entry.paragraphs);

            if (entry.kind === "forces") {
                WORLD_LORE.forces.forEach(force => {
                    const row = codexEl("div", "codex-sub");
                    row.appendChild(codexEl("strong", "", force.icon + " " + force.name));
                    row.appendChild(codexEl("p", "", force.text));
                    body.appendChild(row);
                });
            }

            if (entry.kind === "eras") {
                WORLD_LORE.eras.forEach(era => {
                    /* Era Upadku zdradza dopiero wpis o Rozdarciu. */
                    const hidden = era.id === "era_fall" && !isCodexEntryDiscovered("chronicle_rift");
                    const row = codexEl("div", "codex-sub");
                    row.appendChild(codexEl(
                        "strong",
                        "",
                        era.number + ". " + (hidden ? "Era zatarta w pamięci" : era.name) +
                        (era.id === "era_rebuilding" ? " (obecna)" : "")
                    ));
                    row.appendChild(codexEl(
                        "p",
                        "",
                        hidden ? "Kroniki z tego okresu są niekompletne. Szukaj dalszych śladów." : era.text
                    ));
                    body.appendChild(row);
                });
            }
        }, { entryId: entry.id, open: entry.id === "chronicle_world" }));
    });
}

function renderCodexAtlas(root) {
    getCodexRegionKeys().forEach(locationId => {
        const entryId = "region_" + locationId;
        const location = locations[locationId];

        if (!isCodexEntryDiscovered(entryId)) {
            root.appendChild(codexCard("❓", "Nieodkryty region", body => {
                body.appendChild(codexEl(
                    "p",
                    "codex-hint",
                    "Ten region odkryjesz, gdy po raz pierwszy tam wejdziesz."
                ));
            }, { locked: true, entryId }));
            return;
        }

        const lore = REGION_LORE[locationId];
        const regionIcons = {
            forest: "🌲",
            cave: "⛰️",
            ruins: "🏛️",
            ice: "❄️",
            volcano: "🌋",
            abyss: "🌀",
            sunkenKingdom: "🌊",
            crystalPeaks: "💎",
            forgottenDepths: "⚒️",
            stormySkies: "🌩️"
        };
        const icon = regionIcons[locationId] || "🗺️";

        const card = codexCard(icon, lore.loreName, body => {
            body.appendChild(codexEl("p", "codex-region-name", "W grze: " + location.name));
            body.appendChild(codexEl("p", "", lore.worldText));
            body.appendChild(codexEl("strong", "", "Historia"));
            body.appendChild(codexEl("p", "", lore.history));

            if (lore.riftConnection) {
                body.appendChild(codexEl("strong", "", "Ślady Rozdarcia"));
                body.appendChild(codexEl(
                    "p",
                    "",
                    isCodexEntryDiscovered("chronicle_rift")
                        ? lore.riftConnection
                        : "Coś tu jest nie tak, ale nie wiesz jeszcze, co to znaczy."
                ));
            }

            body.appendChild(codexEl("p", "codex-atmosphere", "„" + lore.atmosphere + "”"));
        }, { entryId });
        card.classList.add("codex-region-entry", "codex-region-" + locationId);
        root.appendChild(card);
    });
}

function renderCodex() {
    const root = document.getElementById("codex-content");
    if (!root) return;

    root.replaceChildren();

    if (!isCodexUnlocked()) {
        root.appendChild(codexEl(
            "p",
            "codex-hint",
            "Kodeks otworzy się po odebraniu nagrody za pierwsze zadanie."
        ));
        return;
    }

    const readySections = CODEX_SECTIONS.filter(section => section.ready);

    if (!readySections.some(section => section.id === codexActiveSection)) {
        codexActiveSection = readySections[0].id;
    }

    const overview = codexEl("div", "codex-overview");
    const seal = codexEl("div", "codex-overview-seal", "✧");
    seal.setAttribute("aria-hidden", "true");
    const overviewText = codexEl("div", "codex-overview-copy");
    overviewText.appendChild(codexEl("span", "codex-eyebrow", "ARCHIWUM WIEDZY"));
    overviewText.appendChild(codexEl("strong", "", "Ślady pozostawione w Velmorze"));
    overviewText.appendChild(codexEl("p", "", "Kroniki, regiony i istoty, które udało Ci się poznać podczas wędrówki."));
    overview.appendChild(seal);
    overview.appendChild(overviewText);
    root.appendChild(overview);

    const tabs = codexEl("div", "journal-tabs codex-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Działy Kodeksu Velmory");
    readySections.forEach(section => {
        const active = section.id === codexActiveSection;
        const button = codexEl("button", active ? "active" : "", section.icon + " " + section.name);
        button.type = "button";
        button.dataset.codexTab = section.id;
        button.setAttribute("role", "tab");
        button.setAttribute("aria-selected", active ? "true" : "false");
        button.setAttribute("aria-pressed", active ? "true" : "false");
        button.addEventListener("click", () => openCodexSection(section.id));
        tabs.appendChild(button);
    });
    root.appendChild(tabs);

    if (codexActiveSection === "bestiary") {
        renderCodexBestiary(root);
        return;
    }

    const list = codexEl("div", "codex-list");
    if (codexActiveSection === "atlas") {
        list.classList.add("codex-atlas-grid");
        renderCodexAtlas(list);
    } else {
        list.classList.add("codex-chronicles-list");
        renderCodexChronicles(list);
    }
    root.appendChild(list);
}

function openCodexSection(sectionId) {
    codexActiveSection = sectionId;
    renderCodex();
}

function openCodex() {
    showScreen("screen-codex");
}

if (typeof updateCodexMenuVisibility === "function") updateCodexMenuVisibility();


/* ======================================================
   BESTIARIUSZ w Kodeksie (wersja 0.4.0)
   Dane fabularne: js/data/bestiaryLoreData.js + js/data/bestiaryLore/*.js
   Postęp gracza: player.codex.bestiary (js/codex.js)
   ====================================================== */

let codexBestiaryNameCache = null;

/* Nazwa i kolejność z danych gry (nie kopiujemy ich do lore). */
function getCodexBestiaryIndex() {
    if (codexBestiaryNameCache) return codexBestiaryNameCache;

    const names = {};
    const order = [];
    const locationIds = Object.keys(locations).sort(
        (a, b) => (Number(locations[a].requiredLevel) || 1) - (Number(locations[b].requiredLevel) || 1)
    );

    locationIds.forEach(locationId => {
        const location = locations[locationId];
        (location.enemies || []).forEach(enemyData => {
            names[enemyData.id] = enemyData.name;
            order.push(enemyData.id);
        });
        if (location.boss) {
            names[location.boss.id] = location.boss.name;
            order.push(location.boss.id);
        }

        Object.keys(BESTIARY_DUNGEON_REGIONS)
            .filter(dungeonId => BESTIARY_DUNGEON_REGIONS[dungeonId] === locationId && dungeons[dungeonId])
            .forEach(dungeonId => {
                dungeons[dungeonId].rooms.forEach(room => {
                    names[room.id] = room.name;
                    order.push(room.id);
                });
            });
    });

    codexBestiaryNameCache = { names, order: order.filter(id => BESTIARY_LORE[id]) };
    return codexBestiaryNameCache;
}

function codexBestiaryRegionLabel(lore) {
    const parts = lore.regions.map(id => (locations[id] ? locations[id].name : id));
    if (lore.dungeonId && dungeons[lore.dungeonId]) {
        parts.push("loch: " + dungeons[lore.dungeonId].name);
    }
    return parts.join(", ");
}

function codexBestiaryFact(body, label, text) {
    if (!text) return;
    const row = codexEl("p", "codex-fact");
    row.appendChild(codexEl("strong", "", label + ": "));
    row.appendChild(document.createTextNode(text));
    body.appendChild(row);
}

function codexBestiaryCard(id, lore, status, name) {
    const category = BESTIARY_CATEGORIES.find(item => item.id === lore.type);
    const defeated = status === "defeated";
    const title = (lore.isBoss ? "👑 " : "") + name;

    const card = codexCard(category ? category.icon : "❓", title, body => {
        const forestPortraits = {
            beetle: "assets/enemies/beetle.webp",
            sheep: "assets/enemies/grazer.webp",
            rat: "assets/enemies/scavenger.webp",
            wolf: "assets/enemies/wolf.webp",
            goblin: "assets/enemies/goblin.webp",
            goblin_chief: "assets/enemies/forest_guardian.webp",
            goblin_watcher: "assets/enemies/bandit_guard.webp",
            goblin_guard: "assets/enemies/bandit_looter.webp",
            goblin_shaman: "assets/enemies/bandit_mercenary.webp",
            goblin_brute: "assets/enemies/bandit_enforcer.webp",
            goblin_king: "assets/enemies/bandit_chieftain.webp",
            bat: "assets/enemies/bat.webp",
            cave_spider: "assets/enemies/cave_spider.webp",
            skeleton: "assets/enemies/skeleton.webp",
            kobold: "assets/enemies/kobold.webp",
            stone_golem: "assets/enemies/stone_golem.webp",
            kobold_king: "assets/enemies/kobold_king.webp",
            kobold_scout: "assets/enemies/deep_crevice_scout.webp",
            kobold_sapper: "assets/enemies/stone_crawler.webp",
            kobold_shaman: "assets/enemies/crystal_feeder.webp",
            kobold_champion: "assets/enemies/deep_breaker.webp",
            kobold_tunnel_king: "assets/enemies/deep_matriarch.webp",
            runic_sentinel: "assets/enemies/alliance_tomb_guardian.webp",
            guardian_phantom: "assets/enemies/alliance_risen_soldier.webp",
            ancient_arbiter: "assets/enemies/alliance_spectral_commander.webp",
            sanctum_colossus: "assets/enemies/alliance_knight.webp",
            eternal_guardian: "assets/enemies/alliance_last_guardian.webp",
            // Cytadela Ostatniego Przymierza (Polowanie 3).
            ruins_scarab: "assets/enemies/ruins_scarab.webp",
            ruin_scavenger: "assets/enemies/ruin_scavenger.webp",
            animated_armor: "assets/enemies/animated_armor.webp",
            ruin_sentinel: "assets/enemies/ruin_sentinel.webp",
            spectral_knight: "assets/enemies/spectral_knight.webp",
            ancient_guardian: "assets/enemies/ancient_guardian.webp",
            // Białe Rubieże (Polowanie 4).
            frost_wisp: "assets/enemies/frost_wisp.webp",
            ice_wolf: "assets/enemies/ice_wolf.webp",
            frozen_warrior: "assets/enemies/frozen_warrior.webp",
            frost_giant: "assets/enemies/frost_giant.webp",
            ice_elemental: "assets/enemies/ice_elemental.webp",
            frost_queen: "assets/enemies/frost_queen.webp",
            // Opuszczona Strażnica Białych Rubieży (Loch 4).
            ice_warg: "assets/enemies/ice_warg.webp",
            wild_frost_guardian: "assets/enemies/wild_frost_guardian.webp",
            frost_crawler: "assets/enemies/frost_crawler.webp",
            frost_knight: "assets/enemies/frost_knight.webp",
            ice_regent: "assets/enemies/ice_regent.webp",
            // Pogranicze Popiołów (Polowanie 5).
            ash_scorpion: "assets/enemies/ash_scorpion.webp",
            lava_hound: "assets/enemies/lava_hound.webp",
            charred_skeleton: "assets/enemies/charred_skeleton.webp",
            magma_golem: "assets/enemies/magma_golem.webp",
            fire_elemental: "assets/enemies/fire_elemental.webp",
            volcanic_dragon: "assets/enemies/volcanic_dragon.webp",
            // Serce Wulkanu (Loch 5).
            magma_warrior: "assets/enemies/magma_warrior.webp",
            ember_stalker: "assets/enemies/ember_stalker.webp",
            obsidian_sage: "assets/enemies/obsidian_sage.webp",
            inferno_colossus: "assets/enemies/inferno_colossus.webp",
            flame_tyrant: "assets/enemies/flame_tyrant.webp"
        };
        const portraitSrc = forestPortraits[id];
        if (portraitSrc) {
            const portrait = document.createElement("img");
            portrait.className = "codex-bestiary-portrait";
            portrait.src = portraitSrc;
            portrait.alt = name;
            portrait.loading = "lazy";
            portrait.decoding = "async";
            body.appendChild(portrait);
        }

        const badges = codexEl("p", "codex-badges");
        badges.appendChild(codexEl("span", "codex-badge" + (defeated ? " codex-badge-done" : ""), defeated ? "Zbadany" : "Spotkany"));
        if (lore.isBoss) badges.appendChild(codexEl("span", "codex-badge codex-badge-boss", "Boss"));
        if (category) badges.appendChild(codexEl("span", "codex-badge", category.name));
        body.appendChild(badges);

        codexBestiaryFact(body, "Występowanie", codexBestiaryRegionLabel(lore));

        if (lore.isBoss) {
            codexBestiaryFact(body, "Opowieść", lore.encounter.story);
            codexBestiaryFact(body, "Miejsce", lore.encounter.place);
            codexBestiaryFact(body, "Znaczenie", lore.encounter.meaning);
        } else {
            codexBestiaryFact(body, "Wygląd", lore.encounter.look);
            codexBestiaryFact(body, "Charakterystyka", lore.encounter.trait);
        }

        if (!defeated) {
            body.appendChild(codexEl("p", "codex-hint", "🔒 Pełną historię odkryjesz po pierwszym pokonaniu."));
            return;
        }

        const d = lore.defeat;
        body.appendChild(codexEl("strong", "codex-section-title", "Pełna historia"));
        codexBestiaryFact(body, "Usposobienie", BESTIARY_AGGRESSION_LABELS[lore.aggression]);

        if (lore.isBoss) {
            codexBestiaryFact(body, "Pochodzenie", d.origin);
            codexBestiaryFact(body, "Rola w regionie", d.role);
            codexBestiaryFact(body, "Dlaczego musisz go pokonać", d.reason);
            codexBestiaryFact(body, "Dawne cywilizacje", d.ancient);
            codexBestiaryFact(body, "Przepływ i Echo", d.flowEcho);
            codexBestiaryFact(body, "Historia miejsca", d.placeHistory);
            codexBestiaryFact(body, "Prawdziwa natura", d.trueNature);
            codexBestiaryFact(body, "Tajemnica", d.secret);
            codexBestiaryFact(body, "Znaczenie pokonania", d.outcome);
        } else {
            codexBestiaryFact(body, "Pochodzenie", d.origin);
            codexBestiaryFact(body, "Środowisko", d.habitat);
            codexBestiaryFact(body, "Zachowanie", d.behavior);
            codexBestiaryFact(body, "Pożywienie", d.food);
            codexBestiaryFact(body, "Przepływ", d.flow);
            codexBestiaryFact(body, "Echo i Rozdarcie", d.echo);
            codexBestiaryFact(body, "Ciekawostka", d.trivia);
        }
    }, { entryId: "bestiary_" + id });

    card.classList.add("codex-bestiary-card", "codex-kind-" + lore.type);
    if (lore.isBoss) card.classList.add("codex-bestiary-boss");
    return card;
}

function codexBestiarySelect(label, key, options, onChange) {
    const wrap = codexEl("label", "codex-filter");
    wrap.appendChild(codexEl("span", "", label));
    const select = document.createElement("select");
    select.dataset.codexFilter = key;
    options.forEach(([value, text]) => {
        const option = codexEl("option", "", text);
        option.value = value;
        if (codexBestiaryFilters[key] === value) option.selected = true;
        select.appendChild(option);
    });
    select.addEventListener("change", () => {
        codexBestiaryFilters[key] = select.value;
        onChange();
    });
    wrap.appendChild(select);
    return wrap;
}

function renderCodexBestiaryList(list, summary, progressFill, progressLabel) {
    list.replaceChildren();

    const { names, order } = getCodexBestiaryIndex();
    const filters = codexBestiaryFilters;
    let discovered = 0;
    let defeatedCount = 0;
    let hiddenUnknown = 0;
    let shown = 0;

    order.forEach(id => {
        const lore = BESTIARY_LORE[id];
        const category = BESTIARY_CATEGORIES.find(item => item.id === lore.type);
        const status = getCodexBestiaryStatus(id);
        if (status !== "unknown") discovered += 1;
        if (status === "defeated") defeatedCount += 1;

        if (filters.kind === "boss" && !lore.isBoss) return;
        if (filters.kind === "normal" && lore.isBoss) return;
        if (filters.region !== "all" && !lore.regions.includes(filters.region)) return;

        if (status === "unknown") {
            /* Nieznanych nie pokazujemy pojedynczo (ujawniłoby nazwę i kategorię). */
            if (filters.category === "all") hiddenUnknown += 1;
            return;
        }

        if (filters.category !== "all" && lore.type !== filters.category) return;

        const name = names[id] || id;
        const searchTerm = String(filters.search || "").trim().toLocaleLowerCase("pl-PL");
        if (searchTerm) {
            const searchable = [
                name,
                codexBestiaryRegionLabel(lore),
                category ? category.name : "",
                lore.encounter.look || "",
                lore.encounter.trait || "",
                lore.encounter.story || ""
            ].join(" ").toLocaleLowerCase("pl-PL");
            if (!searchable.includes(searchTerm)) return;
        }

        list.appendChild(codexBestiaryCard(id, lore, status, name));
        shown += 1;
    });

    if (hiddenUnknown > 0 && !String(filters.search || "").trim()) {
        list.appendChild(codexCard("❓", "Nieznane stworzenia: " + hiddenUnknown, body => {
            body.appendChild(codexEl(
                "p",
                "codex-hint",
                "Spotkaj te stworzenia w walce, aby poznać ich wygląd. Pokonaj je, aby poznać historię."
            ));
        }, { locked: true, entryId: "bestiary_unknown" }));
    } else if (shown === 0) {
        list.appendChild(codexEl("p", "codex-hint", "Brak wpisów dla wybranych filtrów."));
    }

    summary.textContent =
        "Odkryto " + discovered + " z " + order.length + ", zbadano " + defeatedCount + ".";

    const percent = order.length ? Math.round((discovered / order.length) * 100) : 0;
    if (progressFill) progressFill.style.width = percent + "%";
    if (progressLabel) progressLabel.textContent = percent + "% odkryć";
}

function renderCodexBestiary(root) {
    const progressPanel = codexEl("div", "codex-progress-panel");
    const summary = codexEl("p", "codex-bestiary-summary");
    const progressTop = codexEl("div", "codex-progress-top");
    progressTop.appendChild(codexEl("strong", "", "Postęp badań"));
    const progressLabel = codexEl("span", "codex-progress-label", "0% odkryć");
    progressTop.appendChild(progressLabel);
    const progressTrack = codexEl("div", "codex-progress-track");
    const progressFill = codexEl("div", "codex-progress-fill");
    progressTrack.appendChild(progressFill);
    progressPanel.appendChild(progressTop);
    progressPanel.appendChild(progressTrack);
    progressPanel.appendChild(summary);

    const list = codexEl("div", "codex-list codex-bestiary-grid");
    const refresh = () => renderCodexBestiaryList(list, summary, progressFill, progressLabel);

    const bar = codexEl("div", "codex-filters");
    const searchWrap = codexEl("label", "codex-search-wrap");
    searchWrap.appendChild(codexEl("span", "", "Szukaj odkrytego wpisu"));
    const search = document.createElement("input");
    search.type = "search";
    search.className = "codex-search";
    search.placeholder = "Nazwa stworzenia lub region...";
    search.setAttribute("aria-label", "Szukaj odkrytego wpisu Bestiariusza");
    search.value = codexBestiaryFilters.search || "";
    search.addEventListener("input", () => {
        codexBestiaryFilters.search = search.value;
        refresh();
    });
    searchWrap.appendChild(search);
    bar.appendChild(searchWrap);
    bar.appendChild(codexBestiarySelect("Kategoria", "category",
        [["all", "Wszystkie"]].concat(BESTIARY_CATEGORIES.map(c => [c.id, c.icon + " " + c.name])), refresh));
    const regionOptions = [["all", "Wszystkie regiony"]].concat(
        Object.keys(locations)
            .sort((a, b) => (Number(locations[a].requiredLevel) || 1) - (Number(locations[b].requiredLevel) || 1))
            .map(id => [id, locations[id].name])
    );
    bar.appendChild(codexBestiarySelect("Region", "region", regionOptions, refresh));
    bar.appendChild(codexBestiarySelect("Rodzaj", "kind",
        [["all", "Wszystkie"], ["normal", "Zwykłe stworzenia"], ["boss", "Bossowie"]], refresh));

    root.appendChild(progressPanel);
    root.appendChild(bar);
    root.appendChild(list);
    refresh();
}
