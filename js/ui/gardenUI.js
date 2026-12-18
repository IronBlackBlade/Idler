function openGardenScreen() {
    ensureGardenState();
    showScreen("screen-garden");
    setGardenMenuActive();
    renderGarden();
}

function setGardenMenuActive() {
    document
        .querySelectorAll(
            "#menu [data-menu-section]"
        )
        .forEach(button => {
            button.classList.remove(
                "menu-active"
            );
        });

    const gardenButton =
        document.querySelector(
            '#menu [data-menu-section="garden"]'
        );

    if (gardenButton) {
        gardenButton.classList.add(
            "menu-active"
        );
    }
}

function formatGardenTime(totalSeconds) {
    const safeSeconds = Math.max(
        0,
        Math.ceil(Number(totalSeconds) || 0)
    );

    const hours =
        Math.floor(safeSeconds / 3600);

    const minutes =
        Math.floor((safeSeconds % 3600) / 60);

    const seconds =
        safeSeconds % 60;

    if (hours > 0) {
        return hours + " godz. " + minutes + " min";
    }

    if (minutes > 0) {
        return minutes + " min " + seconds + " s";
    }

    return seconds + " s";
}

/* Do czego służy roślina: wyniki przepisów alchemii i gotowania, w których jest składnikiem. */
function getGardenPlantUses(plantItemId) {
    const names = [];

    [
        typeof alchemyRecipes !== "undefined" ? alchemyRecipes : [],
        typeof cookingRecipes !== "undefined" ? cookingRecipes : []
    ].forEach(list => {
        list.forEach(recipe => {
            const used = (recipe.ingredients || []).some(i => i.itemId === plantItemId);
            const name = items[recipe.resultItemId]?.name || recipe.name;

            if (used && name && !names.includes(name)) {
                names.push(name);
            }
        });
    });

    return names;
}

function getGardenPlantUsesText(plantItemId, limit = 2) {
    const names = getGardenPlantUses(plantItemId);

    if (names.length === 0) {
        return "";
    }

    return names.slice(0, limit).join(", ") +
        (names.length > limit ? " i inne" : "");
}

function getGardenSeedOptionsHtml() {
    const seedInventory =
        getGardenSeedInventoryItems();

    if (seedInventory.length === 0) {
        return `
            <option value="">
                Brak nasion
            </option>
        `;
    }

    return seedInventory
        .map(inventoryItem => {
            const item =
                items[inventoryItem.itemId];

            const growthTime =
                formatGardenTime(
                    getGardenGrowthSeconds(item)
                );

            return `
                <option value="${inventoryItem.itemId}">
                    ${item.name} x${inventoryItem.quantity}
                    — ${growthTime} — ${getGardenMaxHarvests(item)} zbiory${player.garden.level < getGardenSeedRequiredLevel(item) ? " — wymaga poz. ogrodu " + getGardenSeedRequiredLevel(item) : ""}${getGardenPlantUsesText(item.sourceItemId) ? " — do: " + getGardenPlantUsesText(item.sourceItemId) : ""}
                </option>
            `;
        })
        .join("");
}

function getGardenPlotHtml(plot, index) {
    if (!plot.seedItemId) {
        return `
            <div class="garden-plot garden-plot-empty">
                <strong>
                    Grządka ${index + 1}
                </strong>

                <select
                    id="garden-seed-select-${index}"
                    class="garden-seed-select"
                >
                    ${getGardenSeedOptionsHtml()}
                </select>

                <button
                    type="button"
                    class="garden-action-button"
                    onclick="plantGardenSeedFromUI(${index})"
                >
                    Zasadź
                </button>
            </div>
        `;
    }

    const sourceItem =
        items[plot.sourceItemId];

    const isReady =
        isGardenPlotReady(plot);

    const remainingSeconds =
        getGardenPlotRemainingSeconds(plot);

    return `
        <div class="garden-plot ${isReady ? "garden-plot-ready" : ""
        }">
            <div class="garden-plant-main">
                <strong>
                    🌿 ${sourceItem?.name || plot.sourceItemId}
                </strong>

                <span
                    class="garden-plant-time"
                    data-garden-timer="${index}"
                >
                    ${isReady
            ? "Gotowe do zebrania"
            : "Zbiór za: " + formatGardenTime(
                remainingSeconds
            )
        }
                </span>

                ${getGardenPlantUsesText(plot.sourceItemId) ? `<span class="garden-plant-harvests">Składnik: ${getGardenPlantUsesText(plot.sourceItemId)}</span>` : ""}

                <span class="garden-plant-harvests">
                    Pozostało zbiorów: ${plot.harvestsRemaining}/${plot.maxHarvests}${isReady && getGardenDueHarvests(plot) > 1
            ? " (gotowe: " + getGardenDueHarvests(plot) + ")"
            : ""
        }
                </span>

<button
    type="button"
    class="garden-action-button"
    data-garden-harvest="${index}"
    onclick="harvestGardenPlot(${index})"
    ${isReady ? "" : "disabled"}
>
    Zbierz
</button>
            </div>
        </div>
    `;
}

function plantGardenSeedFromUI(plotIndex) {
    const select =
        document.getElementById(
            "garden-seed-select-" + plotIndex
        );

    if (!select || !select.value) {
        if (typeof showNotification === "function") {
            showNotification(
                "Wybierz nasiono.",
                "error"
            );
        }

        return;
    }

    plantGardenSeed(
        plotIndex,
        select.value
    );
}

function renderGarden() {
    ensureGardenState();

    const container =
        document.getElementById("garden-panel");

    if (!container) {
        return;
    }
    const unlockedPlotCount =
        getGardenUnlockedPlotCount();

    const plotsHtml =
        player.garden.plots
            .slice(0, unlockedPlotCount)
            .map((plot, index) => {
                return getGardenPlotHtml(
                    plot,
                    index
                );
            })
            .join("");

    const gardenLevel =
        player.garden.level;

    const gardenExp =
        player.garden.exp;

    const gardenExpNeeded =
        player.garden.expToNextLevel;

    const gardenProgress =
        gardenExpNeeded > 0
            ? Math.min(
                100,
                gardenExp /
                gardenExpNeeded *
                100
            )
            : 0;

    const greenhouseLevel =
        player.garden.upgrades
            .greenhouseLevel;

    const greenhouseCost =
        getGardenGreenhouseCost();

    const greenhouseMaxed =
        greenhouseLevel >=
        GARDEN_GREENHOUSE_MAX_LEVEL;

    const greenhouseBonus =
        greenhouseLevel *
        GARDEN_GREENHOUSE_SPEED_PER_LEVEL;

    const soilLevel =
        player.garden.upgrades.fertileSoilLevel;

    const soilCost =
        getGardenSoilCost();

    const soilMaxed =
        soilLevel >= GARDEN_SOIL_MAX_LEVEL;

    const soilBonus =
        soilLevel *
        GARDEN_SOIL_BONUS_CHANCE_PER_LEVEL;
    const seedChestLevel =
        player.garden.upgrades.seedChestLevel;

    const seedChestCost =
        getGardenSeedChestCost();

    const seedChestMaxed =
        seedChestLevel >=
        GARDEN_SEED_CHEST_MAX_LEVEL;

    const seedRecoveryChance =
        getGardenSeedRecoveryChance();

    const expansionLevel =
        player.garden.expansionLevel;
    const expansionMaxed =
        expansionLevel >=
        GARDEN_MAX_EXPANSION_LEVEL;

    const expansionCost =
        getGardenExpansionCost();


    container.innerHTML = `
        <div class="garden-level-panel">
            <div class="garden-level-label">
                <span>
                    Ogrodnictwo
                </span>

                <strong>
                    Poziom ${gardenLevel}
                    · ${gardenExp}/${gardenExpNeeded} EXP
                </strong>
            </div>

            <div class="garden-level-bar">
                <div
                    class="garden-level-fill"
                    style="width: ${gardenProgress}%"
                ></div>
            </div>

            <small>
                Odblokowane grządki:
                ${unlockedPlotCount}/${GARDEN_MAX_PLOT_COUNT}
            </small>
        </div>

        <div class="game-card garden-card">
            <div class="garden-header">
                <span>Ogród</span>

                <p>
                    Sadź nasiona zdobyte podczas zielarstwa
                    i zbieraj rośliny po czasie.
                </p>
            </div>
<div class="garden-bulk-actions">
    <div class="garden-bulk-plant">
        <select
            id="garden-bulk-seed-select"
            class="garden-seed-select"
        >
            ${getGardenSeedOptionsHtml()}
        </select>

        <button
            type="button"
            class="garden-action-button"
            onclick="plantAllGardenPlotsFromUI()"
        >
            Zasadź wszystko
        </button>
    </div>

    <button type="button" class="profession-skills-open-button"
        onclick="openProfessionSkillsPanel('garden')">🌳 Umiejętności ogrodu</button>

    <button
        type="button"
        class="garden-action-button garden-harvest-all-button"
        onclick="harvestAllGardenPlots()"
    >
        Zbierz wszystko
    </button>
</div>
            <div class="garden-plots">
                ${plotsHtml}
            </div>
        </div>
</div>
<div class="garden-upgrades-grid">
<div class="garden-upgrade-card">
    <div>
        <strong>🌾 Żyzna gleba</strong>

        <span>
            Poziom ${soilLevel}/${GARDEN_SOIL_MAX_LEVEL}
        </span>

        <small>
            Szansa na +1 plonu przy każdym zbiorze: ${soilBonus}%
        </small>
    </div>

    <button
        type="button"
        class="garden-upgrade-button"
        onclick="buyGardenSoilUpgrade()"
        ${soilMaxed || !isGardenUpgradeLevelMet("soil") ? "disabled" : ""}
    >
        ${soilMaxed
            ? "Maksymalny poziom"
            : !isGardenUpgradeLevelMet("soil")
            ? "🔒 Wymaga poziomu ogrodu " + getGardenUpgradeRequiredLevel("soil")
            : "Ulepsz za " + soilCost + " 💰"
        }
    </button>
</div>

<div class="garden-upgrade-card">
    <div>
        <strong>🏡 Szklarnia</strong>

        <span>
            Poziom ${greenhouseLevel}/${GARDEN_GREENHOUSE_MAX_LEVEL}
        </span>

        <small>
            Czas wzrostu: -${greenhouseBonus}%, odrost: -${greenhouseLevel * GARDEN_GREENHOUSE_REGROW_SPEED_PER_LEVEL}% więcej
        </small>
    </div>

    <button
        type="button"
        class="garden-upgrade-button"
        onclick="buyGardenGreenhouseUpgrade()"
        ${greenhouseMaxed || !isGardenUpgradeLevelMet("greenhouse") ? "disabled" : ""}
    >
        ${greenhouseMaxed
            ? "Maksymalny poziom"
            : !isGardenUpgradeLevelMet("greenhouse")
            ? "🔒 Wymaga poziomu ogrodu " + getGardenUpgradeRequiredLevel("greenhouse")
            : "Ulepsz za " +
            greenhouseCost +
            " 💰"
        }
    </button>
</div>

<div class="garden-upgrade-card">
    <div>
        <strong>🧰 Skrzynia nasion</strong>

        <span>
            Poziom ${seedChestLevel}/
            ${GARDEN_SEED_CHEST_MAX_LEVEL}
        </span>

        <small>
            Szansa odzyskania nasiona po ostatnim zbiorze (maks. ${GARDEN_SEED_RECOVERY_MAX_CHANCE}%):
            ${seedRecoveryChance}%
        </small>
    </div>

    <button
        type="button"
        class="garden-upgrade-button"
        onclick="buyGardenSeedChestUpgrade()"
        ${seedChestMaxed || !isGardenUpgradeLevelMet("seedChest") ? "disabled" : ""}
    >
        ${seedChestMaxed
            ? "Maksymalny poziom"
            : !isGardenUpgradeLevelMet("seedChest")
            ? "🔒 Wymaga poziomu ogrodu " + getGardenUpgradeRequiredLevel("seedChest")
            : "Ulepsz za " +
            seedChestCost +
            " 💰"
        }
    </button>
</div>
<div class="garden-upgrade-card">
    <div>
        <strong>🧱 Rozbudowa ogrodu</strong>

        <span>
            Poziom ${expansionLevel}/
            ${GARDEN_MAX_EXPANSION_LEVEL}
        </span>

        <small>
            Każdy poziom odblokowuje jedną dodatkową grządkę.
        </small>

        <small>
            Dodatkowe grządki: +${expansionLevel}
        </small>
    </div>

    <button
        type="button"
        class="garden-upgrade-button"
        onclick="buyGardenExpansionUpgrade()"
        ${expansionMaxed || !isGardenUpgradeLevelMet("expansion") ? "disabled" : ""}
    >
        ${expansionMaxed
            ? "Maksymalny poziom"
            : !isGardenUpgradeLevelMet("expansion")
            ? "🔒 Wymaga poziomu ogrodu " + getGardenUpgradeRequiredLevel("expansion")
            : "Ulepsz za " + expansionCost + " 💰"
        }
    </button>
</div>
</div>
    `;
}

function updateGardenTimers() {
    const gardenScreen =
        document.getElementById("screen-garden");

    if (
        !gardenScreen ||
        window.getComputedStyle(gardenScreen).display ===
        "none"
    ) {
        return;
    }

    document
        .querySelectorAll("[data-garden-timer]")
        .forEach(timerElement => {
            const plotIndex =
                Number(
                    timerElement.dataset.gardenTimer
                );

            const plot =
                player.garden?.plots?.[plotIndex];

            if (!plot || !plot.seedItemId) {
                return;
            }

            const harvestButton =
                document.querySelector(
                    `[data-garden-harvest="${plotIndex}"]`
                );

            if (isGardenPlotReady(plot)) {
                timerElement.textContent =
                    "Gotowe do zebrania";

                if (harvestButton) {
                    harvestButton.disabled = false;
                }

                timerElement
                    .closest(".garden-plot")
                    ?.classList.add(
                        "garden-plot-ready"
                    );

                return;
            }

            timerElement.textContent =
                "Zbiór za: " + formatGardenTime(
                    getGardenPlotRemainingSeconds(plot)
                );
        });
}

setInterval(
    updateGardenTimers,
    1000
);

function initializeGardenUI() {
    if (
        typeof player === "undefined" ||
        typeof ensureGardenState !== "function"
    ) {
        return;
    }

    ensureGardenState();
    renderGarden();
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeGardenUI
    );
} else {
    initializeGardenUI();
}

function plantAllGardenPlotsFromUI() {
    const select =
        document.getElementById(
            "garden-bulk-seed-select"
        );

    if (!select || !select.value) {
        if (typeof showNotification === "function") {
            showNotification(
                "Wybierz nasiono.",
                "error"
            );
        }

        return;
    }

    plantAllGardenPlots(
        select.value
    );
}