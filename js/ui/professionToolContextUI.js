function getProfessionToolContextDefinition(
    toolType
) {
    if (
        typeof professionToolDefinitions ===
        "undefined"
    ) {
        return null;
    }

    return (
        professionToolDefinitions.find(
            definition => {
                return (
                    definition.toolType ===
                    toolType
                );
            }
        ) || null
    );
}

function getProfessionToolContextOwnedTools(
    toolType
) {
    if (
        typeof getOwnedProfessionTools ===
        "function"
    ) {
        return getOwnedProfessionTools(
            toolType
        );
    }

    return [];
}

function getProfessionToolContextModel(
    toolType
) {
    const definition =
        getProfessionToolContextDefinition(
            toolType
        );

    if (!definition) {
        return null;
    }

    if (
        typeof ensureProfessionToolsState ===
        "function"
    ) {
        ensureProfessionToolsState();
    }

    const professionLevel =
        typeof getProfessionLevelForTool ===
        "function"
            ? getProfessionLevelForTool(
                toolType
            )
            : 1;
    const ownedTools =
        getProfessionToolContextOwnedTools(
            toolType
        );
    const activeToolId =
        getWorkingProfessionToolId(
            toolType
        );
    const queuedUpgrade =
        getQueuedProfessionToolUpgrade(
            toolType
        );

    const activeTool =
        activeToolId
            ? items[activeToolId]
            : null;
    const usableOwnedTools =
        ownedTools.filter(entry => {
            return (
                Number(
                    entry.tool
                        .requiredProfessionLevel
                ) <= professionLevel
            );
        });
    const bestOwnedEntry =
        usableOwnedTools[
            usableOwnedTools.length - 1
        ] || null;

    const upgradeRecipe =
        typeof professionToolUpgradeRecipes !==
        "undefined"
            ? professionToolUpgradeRecipes.find(
                recipe => {
                    if (activeTool) {
                        return (
                            recipe.upgradeFromItemId ===
                            activeTool.id
                        );
                    }

                    // Bez narzędzia: wytworzenie pierwszego poziomu.
                    return (
                        !recipe.upgradeFromItemId &&
                        items[recipe.resultItemId].toolType ===
                            toolType
                    );
                }
            ) || null
            : null;
    const nextTool =
        upgradeRecipe
            ? items[
                upgradeRecipe.resultItemId
            ]
            : null;
    const materialStates =
        upgradeRecipe
            ? upgradeRecipe.materials
                .filter(material => {
                    return (
                        material.itemId !==
                        upgradeRecipe
                            .upgradeFromItemId
                    );
                })
                .map(material => {
                    const owned =
                        typeof getCraftingItemQuantity ===
                        "function"
                            ? getCraftingItemQuantity(
                                material.itemId
                            )
                            : getInventoryItemQuantity(
                                material.itemId
                            );

                    return {
                        itemId: material.itemId,
                        item: items[material.itemId],
                        owned,
                        required:
                            material.quantity,
                        hasEnough:
                            owned >=
                            material.quantity
                    };
                })
            : [];
    const requiredCraftingLevel =
        upgradeRecipe
            ? typeof getRecipeRequiredCraftingLevel ===
                "function"
                ? getRecipeRequiredCraftingLevel(
                    upgradeRecipe
                )
                : Number(
                    upgradeRecipe
                        .requiredCraftingLevel
                ) || 1
            : 0;
    const craftingLevel =
        Math.max(
            1,
            Number(
                player.crafting?.level
            ) || 1
        );
    const goldCost =
        upgradeRecipe
            ? typeof getRecipeTotalGoldCost ===
                "function"
                ? getRecipeTotalGoldCost(
                    upgradeRecipe,
                    1
                )
                : Number(
                    upgradeRecipe.goldCost
                ) || 0
            : 0;
    const hasCraftingLevel =
        craftingLevel >=
        requiredCraftingLevel;
    const hasMaterials =
        materialStates.every(
            material => {
                return material.hasEnough;
            }
        );
    const hasGold =
        player.gold >= goldCost;

    return {
        definition,
        professionLevel,
        ownedTools,
        bestOwnedTool:
            bestOwnedEntry?.tool || null,
        activeTool,
        nextTool,
        upgradeRecipe,
        materialStates,
        craftingLevel,
        requiredCraftingLevel,
        goldCost,
        isQueued:
            Boolean(queuedUpgrade),
        hasCraftingLevel,
        hasMaterials,
        hasGold,
        canUpgrade:
            !queuedUpgrade &&
            Boolean(upgradeRecipe) &&
            hasCraftingLevel &&
            hasMaterials &&
            hasGold
    };
}

function getProfessionToolContextRankHtml(
    activeTier,
    targetTier = 0
) {
    return Array.from(
        {
            length:
                PROFESSION_TOOL_MAX_TIER
        },
        (_, index) => index + 1
    )
        .map(tier => {
            const classes = [];

            if (tier <= activeTier) {
                classes.push(
                    "is-complete"
                );
            }

            if (tier === targetTier) {
                classes.push(
                    "is-next"
                );
            }

            return `
                <span class="${classes.join(" ")}">
                    ${tier}
                </span>
            `;
        })
        .join("");
}

function getProfessionToolContextBonusesHtml(
    tool
) {
    if (!tool?.bonuses) {
        return "";
    }

    return Object.entries(
        tool.bonuses
    )
        .map(([bonusName, bonusValue]) => {
            const label =
                typeof professionToolsBonusLabels !==
                "undefined"
                    ? professionToolsBonusLabels[
                        bonusName
                    ] || bonusName
                    : bonusName;

            return `
                <span>
                    <em>${label}</em>
                    <strong>
                        +${Number(bonusValue) || 0}%
                    </strong>
                </span>
            `;
        })
        .join("");
}

function getProfessionToolContextUpgradeStatus(
    model
) {
    if (model.canUpgrade) {
        return {
            className: "is-ready",
            text: "✓ Ulepszenie dostępne"
        };
    }

    if (!model.hasCraftingLevel) {
        return {
            className: "is-locked",
            text:
                "🔒 Wytworzenie: Rzemiosło Lv. " +
                model.requiredCraftingLevel
        };
    }

    if (!model.hasMaterials) {
        return {
            className: "is-missing",
            text: "Brakuje materiałów"
        };
    }

    if (!model.hasGold) {
        return {
            className: "is-missing",
            text: "Brakuje złota"
        };
    }

    return {
        className: "",
        text: "Kolejna ranga"
    };
}

function formatMasteryPercent(value) {
    return String(Math.round((Number(value) || 0) * 100) / 100).replace(".", ",");
}

function getProfessionMasteryContextHtml(toolType) {
    const info =
        typeof getProfessionMasteryInfo === "function"
            ? getProfessionMasteryInfo(toolType)
            : null;

    if (!info) {
        return "";
    }

    const labels =
        typeof professionToolsBonusLabels !== "undefined"
            ? professionToolsBonusLabels
            : {};
    const primaryLabel = labels[info.primaryKey] || info.primaryKey;
    const secondaryLabel = labels[info.secondaryKey] || info.secondaryKey;

    return `
        <div class="profession-mastery-strip" title="Co ${PROFESSION_MASTERY_INTERVAL} poziomów profesji dostajesz stały bonus, niezależnie od narzędzia. Poziomy nie mają limitu.">
            <span class="profession-mastery-title">🏅 Mistrzostwo ×${info.milestones}</span>
            <span>${primaryLabel} <strong>+${formatMasteryPercent(info.primaryBonus)}%</strong></span>
            <span>${secondaryLabel} <strong>+${formatMasteryPercent(info.secondaryBonus)}%</strong></span>
            <span class="profession-mastery-next">Następny bonus: Lv. ${info.nextLevel}</span>
        </div>
    `;
}

function renderLegacyEmptyProfessionToolContext(
    container,
    model
) {
    const hasOwnedTool =
        Boolean(model.bestOwnedTool);
    const craftHtml =
        hasOwnedTool || !model.upgradeRecipe
            ? ""
            : model.isQueued
                ? `<p>⏳ ${model.nextTool.name} czeka w kolejce wytwarzania.</p>`
                : `<div class="profession-tool-context-materials">
                        ${model.materialStates.map(material => `
                            <span class="${material.hasEnough ? "is-ready" : "is-missing"}">
                                ${material.hasEnough ? "✓" : "✕"}
                                ${material.item?.name || material.itemId}
                                <strong>${material.owned}/${material.required}</strong>
                            </span>`).join("")}
                        <span class="${model.hasGold ? "is-ready" : "is-missing"}">
                            ${model.hasGold ? "✓" : "✕"}
                            Złoto
                            <strong>${Math.floor(player.gold)}/${model.goldCost}</strong>
                        </span>
                    </div>
                    <p>⏱️ ${formatCraftingTime(Math.ceil(getRecipeCraftingDurationMs(model.upgradeRecipe) / 1000))} · ⭐ +${previewProfessionExp(getRecipeCraftingExp(model.upgradeRecipe))} EXP</p>`;

    container.innerHTML = `
        <section class="profession-tool-context-card is-empty">
            <header class="profession-tool-context-header">
                <div class="profession-tool-context-title">
                    <span>${model.definition.icon}</span>
                    <div>
                        <small>NARZĘDZIE · ${model.definition.professionName}</small>
                        <strong>Brak aktywnego narzędzia</strong>
                    </div>
                </div>
                <span class="profession-tool-context-level">
                    Poziom profesji ${model.professionLevel}
                </span>
            </header>

            <div class="profession-tool-context-empty-body">
                <div>
                    <strong>
                        ${hasOwnedTool
                            ? "Masz narzędzie gotowe do użycia"
                            : "Wytwórz narzędzie podstawowe"
                        }
                    </strong>
                    <p>
                        ${hasOwnedTool
                            ? model.bestOwnedTool.name + " czeka w plecaku. Aktywuj je jednym kliknięciem."
                            : "Po wytworzeniu założy się samo, a kolejne rangi ulepszysz w tym panelu."
                        }
                    </p>
                </div>
                ${craftHtml}

                <button
                    type="button"
                    class="profession-tool-context-button ${model.canUpgrade ? "is-ready" : ""}"
                    onclick="${hasOwnedTool
                        ? "activateBestProfessionToolFromPanel"
                        : "upgradeProfessionToolFromPanel"
                    }('${model.definition.toolType}')"
                    ${!hasOwnedTool && model.isQueued ? "disabled" : ""}
                >
                    ${hasOwnedTool
                        ? "Załóż " + model.bestOwnedTool.name
                        : model.isQueued ? "W kolejce" : "Wytwórz"
                    }
                </button>
            </div>
            ${getProfessionMasteryContextHtml(model.definition.toolType)}
        </section>
    `;
}

function renderLegacyProfessionToolContextPanel(
    container,
    toolType
) {
    const model =
        getProfessionToolContextModel(
            toolType
        );

    if (!model) {
        container.innerHTML = "";
        return;
    }

    if (!model.activeTool) {
        renderLegacyEmptyProfessionToolContext(
            container,
            model
        );
        return;
    }

    const activeTier =
        Math.max(
            1,
            Number(
                model.activeTool.toolTier
            ) || 1
        );
    const targetTier =
        model.nextTool
            ? Math.max(
                1,
                Number(
                    model.nextTool.toolTier
                ) || activeTier + 1
            )
            : 0;
    const isMaster =
        activeTier >=
        PROFESSION_TOOL_MAX_TIER;
    const status =
        model.upgradeRecipe
            ? getProfessionToolContextUpgradeStatus(
                model
            )
            : null;
    const materialsHtml =
        model.materialStates
            .map(material => {
                return `
                    <span class="${material.hasEnough ? "is-ready" : "is-missing"}">
                        ${material.hasEnough ? "✓" : "✕"}
                        ${material.item?.name || material.itemId}
                        <strong>
                            ${material.owned}/${material.required}
                        </strong>
                    </span>
                `;
            })
            .join("");

    const requiredProfessionLevel =
        Number(model.nextTool?.requiredProfessionLevel) || 0;
    const hasProfessionLevel =
        model.professionLevel >= requiredProfessionLevel;
    const upgradeSummaryHtml =
        model.upgradeRecipe && !model.isQueued
            ? `<span class="profession-tool-context-status">⏱️ ${formatCraftingTime(Math.ceil(getRecipeCraftingDurationMs(model.upgradeRecipe) / 1000))}</span>
               <span class="profession-tool-context-status">⭐ +${previewProfessionExp(getRecipeCraftingExp(model.upgradeRecipe))} EXP</span>`
            : "";
    const statusBadges = model.isQueued
        ? `<span class="profession-tool-context-status is-ready">⏳ W kolejce · stary bonus działa</span>`
        : model.upgradeRecipe
        ? [
            `<span class="profession-tool-context-status ${model.hasCraftingLevel ? "is-ready" : "is-locked"}"
                title="Poziom rzemiosła (umiejętności wytwarzania przedmiotów) potrzebny, żeby wytworzyć to ulepszenie (masz ${model.craftingLevel})">
                ${model.hasCraftingLevel ? "✓" : "🔒"} Wytworzenie: Rzemiosło Lv. ${model.requiredCraftingLevel}
            </span>`,
            requiredProfessionLevel > 0
                ? `<span class="profession-tool-context-status ${hasProfessionLevel ? "is-ready" : "is-locked"}"
                    title="Poziom profesji potrzebny do używania nowej rangi narzędzia (masz ${model.professionLevel})">
                    ${hasProfessionLevel ? "✓" : "🔒"} Używanie: ${model.definition.professionName} Lv. ${requiredProfessionLevel}
                </span>`
                : "",
            !model.hasMaterials
                ? `<span class="profession-tool-context-status is-missing">Brakuje materiałów</span>`
                : "",
            model.hasMaterials && !model.hasGold
                ? `<span class="profession-tool-context-status is-missing">Brakuje złota</span>`
                : "",
            model.canUpgrade
                ? `<span class="profession-tool-context-status is-ready">✓ Ulepszenie dostępne</span>`
                : "",
            upgradeSummaryHtml
        ].join("")
        : "";

    container.innerHTML = `
        <section class="profession-tool-context-card tool-tier-${activeTier} ${isMaster ? "is-master" : ""}">
            <header class="profession-tool-context-header">
                <div class="profession-tool-context-title">
                    <span>${model.definition.icon}</span>
                    <div>
                        <small>AKTYWNE NARZĘDZIE · ${model.definition.professionName}</small>
                        <strong>${model.activeTool.name}</strong>
                    </div>
                </div>

                <div class="profession-tool-context-header-actions">
                    <span class="profession-tool-context-level">
                        Profesja Lv. ${model.professionLevel}
                    </span>
                    <button
                        type="button"
                        class="profession-tool-context-manage"
                        onclick="openProfessionToolsInventory()"
                    >
                        Zmień
                    </button>
                </div>
            </header>

            <div class="profession-tool-context-body">
                <div class="profession-tool-context-current">
                    <div class="profession-tool-context-rank-copy">
                        <span>${getProfessionToolTierLabel(model.activeTool)}</span>
                        <strong>${activeTier}/${PROFESSION_TOOL_MAX_TIER}</strong>
                    </div>

                    <div class="profession-tool-context-ranks">
                        ${getProfessionToolContextRankHtml(activeTier, targetTier)}
                    </div>

                    <div class="profession-tool-context-bonuses">
                        ${getProfessionToolContextBonusesHtml(model.activeTool)}
                    </div>
                </div>

                ${isMaster ? `
                    <div class="profession-tool-context-master">
                        <span>🏆</span>
                        <div>
                            <strong>Osiągnięto rangę mistrzowską</strong>
                            <p>To narzędzie jest rozwinięte do maksymalnej rangi.</p>
                        </div>
                    </div>
                ` : `
                    <div class="profession-tool-context-upgrade">
                        <div class="profession-tool-context-upgrade-title">
                            <div>
                                <small>NASTĘPNE ULEPSZENIE</small>
                                <strong>
                                    ${model.activeTool.name}
                                    <span>→</span>
                                    ${model.nextTool.name}
                                </strong>
                            </div>
                        </div>

                        ${model.isQueued ? "" : `<div class="profession-tool-context-materials">
                            ${materialsHtml}
                            <span class="${model.hasGold ? "is-ready" : "is-missing"}">
                                ${model.hasGold ? "✓" : "✕"}
                                Złoto
                                <strong>${Math.floor(player.gold)}/${model.goldCost}</strong>
                            </span>
                        </div>`}

                        <button
                            type="button"
                            class="profession-tool-context-button ${model.canUpgrade ? "is-ready" : ""}"
                            onclick="upgradeProfessionToolFromPanel('${model.definition.toolType}')"
                            ${model.isQueued ? "disabled" : ""}
                        >
                            ${model.isQueued ? "W kolejce" : "Ulepsz"}
                            <span>${model.isQueued ? "⏳" : "↑"}</span>
                        </button>
                    </div>
                    ${statusBadges
                        ? `<div class="profession-tool-context-status-group">${statusBadges}</div>`
                        : ""
                    }
                `}
            </div>
            ${getProfessionMasteryContextHtml(model.definition.toolType)}
        </section>
    `;
}

function renderProfessionToolContextPanel(
    container,
    toolType
) {
    renderLegacyProfessionToolContextPanel(
        container,
        toolType
    );
}

function renderProfessionToolContextPanels() {
    document
        .querySelectorAll(
            "[data-profession-tool-panel]"
        )
        .forEach(container => {
            renderProfessionToolContextPanel(
                container,
                container.dataset
                    .professionToolPanel
            );
        });
}

function getProfessionToolUpgradeBlockedMessage(
    model
) {
    if (model?.isQueued) {
        return "To narzędzie jest już w kolejce wytwarzania.";
    }

    if (!model.upgradeRecipe || !model.nextTool) {
        return "To narzędzie ma już rangę mistrzowską.";
    }

    if (!model.hasCraftingLevel) {
        return (
            "Wymagany poziom rzemiosła: " +
            model.requiredCraftingLevel +
            "."
        );
    }

    const missingMaterials =
        model.materialStates.filter(
            material => {
                return !material.hasEnough;
            }
        );

    if (missingMaterials.length > 0) {
        return (
            "Brakuje materiałów: " +
            missingMaterials
                .map(material => {
                    return (
                        (material.item?.name ||
                            material.itemId) +
                        " " +
                        material.owned +
                        "/" +
                        material.required
                    );
                })
                .join(", ") +
            "."
        );
    }

    if (!model.hasGold) {
        return (
            "Brakuje złota: " +
            Math.floor(player.gold) +
            "/" +
            model.goldCost +
            "."
        );
    }

    return "Nie można teraz ulepszyć tego narzędzia.";
}

function upgradeProfessionToolFromPanel(
    toolType
) {
    const model =
        getProfessionToolContextModel(
            toolType
        );

    if (!model?.canUpgrade) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                getProfessionToolUpgradeBlockedMessage(
                    model
                ),
                "error"
            );
        }

        return false;
    }

    if (
        typeof addCraftingQueueJob !==
        "function"
    ) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Mechanizm ulepszania jest chwilowo niedostępny.",
                "error"
            );
        }

        return false;
    }

    // Błędy (pełna kolejka, wymagania) zgłasza sama kolejka.
    const job =
        addCraftingQueueJob(
            model.upgradeRecipe,
            1
        );

    if (!job) {
        return false;
    }

    if (
        typeof showNotification ===
            "function"
    ) {
        showNotification(
            "Dodano do kolejki: " +
                model.nextTool.name +
                ".",
            "success"
        );
    }

    if (typeof render === "function") {
        render();
    }

    return true;
}

function openProfessionToolsInventory() {
    if (typeof showScreen === "function") {
        showScreen(
            "screen-hero"
        );
    }

    if (typeof showHeroTab === "function") {
        showHeroTab(
            "profession-tools"
        );
    }
}

function activateBestProfessionToolFromPanel(
    toolType
) {
    const model =
        getProfessionToolContextModel(
            toolType
        );

    if (
        !model?.bestOwnedTool ||
        typeof equipProfessionTool !==
        "function"
    ) {
        return;
    }

    equipProfessionTool(
        model.bestOwnedTool.id
    );
}

/*
 * Dziennik → Profesje: panel mistrzostwa (bonus co 25 poziomów profesji)
 * dopisywany do przeglądu wybranej profesji. Nie zmienia pliku dziennika,
 * tylko opakowuje renderJournalProfessions.
 */
(function () {
    function findToolTypeByProfessionName(name) {
        if (typeof professionToolTypeConfig === "undefined") {
            return null;
        }

        const entry = professionToolTypeConfig.find(function (item) {
            return item.professionName === name;
        });

        return entry ? entry.toolType : null;
    }

    function buildJournalMasteryHtml(toolType) {
        const info =
            typeof getProfessionMasteryInfo === "function"
                ? getProfessionMasteryInfo(toolType)
                : null;

        if (!info) {
            return "";
        }

        const labels =
            typeof professionToolsBonusLabels !== "undefined"
                ? professionToolsBonusLabels
                : {};
        const interval = PROFESSION_MASTERY_INTERVAL;
        const into = info.level % interval;
        const percent = Math.round((into / interval) * 100);
        const left = info.nextLevel - info.level;

        return `
            <div class="journal-mastery-panel">
                <div class="journal-mastery-head">
                    <span class="journal-mastery-title">🏅 Mistrzostwo ×${info.milestones}</span>
                    <span class="journal-mastery-next">Następny bonus za ${left} ${left === 1 ? "poziom" : "poziomów"} (Lv. ${info.nextLevel})</span>
                </div>
                <div class="journal-mastery-track"><div class="journal-mastery-fill" style="width:${percent}%"></div></div>
                <div class="journal-mastery-bonuses">
                    <span>${labels[info.primaryKey] || info.primaryKey} <strong>+${formatMasteryPercent(info.primaryBonus)}%</strong></span>
                    <span>${labels[info.secondaryKey] || info.secondaryKey} <strong>+${formatMasteryPercent(info.secondaryBonus)}%</strong></span>
                </div>
                <small>Co ${interval} poziomów dostajesz stały bonus, niezależnie od narzędzia. Poziomy nie mają limitu.</small>
            </div>
        `;
    }

    function addJournalMastery() {
        const overview = document.querySelector(".journal-profession-overview");

        if (!overview || overview.querySelector(".journal-mastery-panel")) {
            return;
        }

        const nameElement = overview.querySelector(".journal-profession-overview-header strong");
        const toolType = nameElement
            ? findToolTypeByProfessionName(nameElement.textContent.trim())
            : null;
        const html = toolType ? buildJournalMasteryHtml(toolType) : "";

        if (html) {
            overview.insertAdjacentHTML("beforeend", html);
        }
    }

    function install() {
        const original = window.renderJournalProfessions;

        if (typeof original !== "function" || original.__masteryWrapped) {
            return;
        }

        const wrapped = function () {
            const result = original.apply(this, arguments);
            try {
                addJournalMastery();
            } catch (error) {
                console.error("Mistrzostwo w dzienniku:", error);
            }
            return result;
        };

        wrapped.__masteryWrapped = true;
        window.renderJournalProfessions = wrapped;
    }

    if (document.readyState === "complete") {
        install();
    } else {
        window.addEventListener("load", install);
    }
})();
