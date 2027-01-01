const BOSS_CHANCE_START_KILL =
    26;

const BOSS_CHANCE_PER_KILL =
    0.25;

const BOSS_CHANCE_MAX =
    20;

function formatBossChance(
    value
) {
    const safeValue =
        Math.max(
            0,
            Number(value) || 0
        );

    return safeValue
        .toFixed(2)
        .replace(/\.?0+$/, "")
        .replace(".", ",") +
        "%";
}

var equipmentSetCombatIndicatorUiState = {
    commander: "",
    dragon: ""
};

function getEquipmentSetCombatIndicatorModels() {
    const combatState =
        typeof getEquipmentSetCombatState === "function"
            ? getEquipmentSetCombatState()
            : {};

    const commanderEffect =
        typeof getActiveEquipmentSetUniqueEffect === "function"
            ? getActiveEquipmentSetUniqueEffect(
                "commander_unyielding_defense"
            )
            : null;

    const dragonEffect =
        typeof getActiveEquipmentSetUniqueEffect === "function"
            ? getActiveEquipmentSetUniqueEffect(
                "dragon_wrath_burn"
            )
            : null;

    let commander = null;

    if (commanderEffect) {
        const maxCharges = Math.max(
            1,
            Math.floor(
                Number(commanderEffect.hitCount) || 3
            )
        );

        const remainingCharges = Math.max(
            0,
            Math.floor(
                Number(
                    combatState.commanderDefenseCharges
                ) || 0
            )
        );

        if (remainingCharges > 0) {
            commander = {
                mode: "active",
                status:
                    "Aktywna · pozostało " +
                    remainingCharges +
                    "/" +
                    maxCharges +
                    " bloków"
            };
        } else if (
            combatState.commanderDefenseTriggered === true
        ) {
            commander = {
                mode: "spent",
                status: "Wykorzystana w tej walce"
            };
        } else {
            commander = {
                mode: "ready",
                status:
                    "Gotowa · aktywacja poniżej " +
                    Math.max(
                        1,
                        Math.floor(
                            Number(
                                commanderEffect.hpThresholdPercent
                            ) || 35
                        )
                    ) +
                    "% HP"
            };
        }
    }

    let dragon = null;

    if (dragonEffect) {
        const maxTicks = Math.max(
            1,
            Math.floor(
                Number(dragonEffect.tickCount) || 3
            )
        );

        const remainingTicks = Math.max(
            0,
            Math.floor(
                Number(
                    combatState.dragonBurnTicksRemaining
                ) || 0
            )
        );

        const damagePerTick = Math.max(
            0,
            Math.round(
                Number(
                    combatState.dragonBurnDamagePerTick
                ) || 0
            )
        );

        if (remainingTicks > 0) {
            dragon = {
                mode: "active",
                status:
                    "Podpalenie · " +
                    remainingTicks +
                    "/" +
                    maxTicks +
                    " tur · " +
                    damagePerTick +
                    " obrażeń/turę"
            };
        } else {
            dragon = {
                mode: "ready",
                status: "Gotowy · podpala po trafieniu krytycznym"
            };
        }
    }

    return {
        commander,
        dragon
    };
}

function renderEquipmentSetCombatIndicator(
    elementId,
    model,
    stateKey
) {
    const element = document.getElementById(
        elementId
    );

    if (!element) return;

    if (!model) {
        element.hidden = true;
        equipmentSetCombatIndicatorUiState[stateKey] = "";
        return;
    }

    const previousSignature =
        equipmentSetCombatIndicatorUiState[stateKey];

    const currentSignature =
        model.mode + "|" + model.status;

    const previousMode =
        previousSignature.split("|")[0];

    const statusElement = element.querySelector(
        "[data-set-effect-status]"
    );

    element.hidden = false;
    element.dataset.state = model.mode;

    if (statusElement) {
        statusElement.textContent = model.status;
    }

    if (element.classList) {
        element.classList.remove(
            "is-ready",
            "is-active",
            "is-spent",
            "is-activating",
            "is-expiring",
            "is-updating"
        );

        element.classList.add(
            "is-" + model.mode
        );

        if (
            previousSignature &&
            previousSignature !== currentSignature
        ) {
            void element.offsetWidth;

            if (
                previousMode !== "active" &&
                model.mode === "active"
            ) {
                element.classList.add(
                    "is-activating"
                );
            } else if (
                previousMode === "active" &&
                model.mode !== "active"
            ) {
                element.classList.add(
                    "is-expiring"
                );
            } else if (model.mode === "active") {
                element.classList.add(
                    "is-updating"
                );
            }
        }
    }

    equipmentSetCombatIndicatorUiState[stateKey] =
        currentSignature;
}

function renderEquipmentSetCombatIndicators() {
    const models =
        getEquipmentSetCombatIndicatorModels();

    renderEquipmentSetCombatIndicator(
        "commander-defense-indicator",
        models.commander,
        "commander"
    );

    renderEquipmentSetCombatIndicator(
        "dragon-wrath-indicator",
        models.dragon,
        "dragon"
    );
}

function renderAutoHealingPanel() {
    if (
        typeof ensureAutoHealingState !==
        "function"
    ) {
        return;
    }

    ensureAutoHealingState();

    const slot =
        document.getElementById(
            "auto-healing-slot"
        );

    const potionSelect =
        document.getElementById(
            "auto-healing-potion-select"
        );

    const thresholdSelect =
        document.getElementById(
            "auto-healing-threshold-select"
        );

    const potionName =
        document.getElementById(
            "auto-healing-potion-name"
        );

    const quantityElement =
        document.getElementById(
            "auto-healing-quantity"
        );

    const statusElement =
        document.getElementById(
            "auto-healing-status"
        );

    if (
        !slot ||
        !potionSelect ||
        !thresholdSelect ||
        !potionName ||
        !quantityElement ||
        !statusElement
    ) {
        return;
    }

    const healingPotions =
        typeof getHealingPotionItems ===
            "function"
            ? getHealingPotionItems()
            : [];

    const optionsSignature =
        "v2|" +
        healingPotions
            .map(potion => {
                return (
                    potion.id +
                    ":" +
                    potion.healingPercent
                );
            })
            .join("|");

    if (
        potionSelect.dataset
            .optionsSignature !==
        optionsSignature
    ) {
        potionSelect.innerHTML = `
            <option value="">
                Wyłączone
            </option>

            <option
                value="${AUTO_HEALING_STRONGEST_MODE}"
            >
                ✨ Najsilniejsza dostępna
            </option>

            <option
                value="${AUTO_HEALING_WEAKEST_MODE}"
            >
                🔽 Od najsłabszej
            </option>
        `;

        healingPotions.forEach(
            potion => {
                const option =
                    document.createElement(
                        "option"
                    );

                option.value =
                    potion.id;

                option.textContent =
                    potion.name +
                    " · +" +
                    potion.healingPercent +
                    "% HP";

                potionSelect.appendChild(
                    option
                );
            }
        );

        potionSelect.dataset
            .optionsSignature =
            optionsSignature;
    }

    const selectedPotionId =
        player.autoHealing
            .selectedPotionId ||
        "";

    const weakestModeSelected =
        selectedPotionId ===
        AUTO_HEALING_WEAKEST_MODE;

    const strongestModeSelected =
        selectedPotionId ===
            AUTO_HEALING_STRONGEST_MODE ||
        weakestModeSelected;

    /*
     * W trybie automatycznym pobieramy
     * prawdziwą, najmocniejszą dostępną
     * miksturę z plecaka.
     */
    const selectedPotion =
        weakestModeSelected
            ? (
                typeof getWeakestFirstHealingPotion ===
                    "function"
                    ? getWeakestFirstHealingPotion(
                        getCurrentHpPercentForAutoHealing()
                    )
                    : null
            )
            : strongestModeSelected
            ? (
                typeof getStrongestAvailableHealingPotion ===
                    "function"
                    ? getStrongestAvailableHealingPotion()
                    : null
            )
            : selectedPotionId
                ? items[selectedPotionId]
                : null;

    /*
     * Ilość liczymy z ID prawdziwego
     * przedmiotu, a nie ze specjalnego
     * identyfikatora trybu automatycznego.
     */
    const quantity =
        selectedPotion &&
            typeof getInventoryItemQuantity ===
            "function"
            ? getInventoryItemQuantity(
                selectedPotion.id
            )
            : 0;

    const combatIsActive =
        player.isFighting ===
        true ||
        (
            typeof isFighting !==
            "undefined" &&
            isFighting === true
        );

    potionSelect.value =
        selectedPotionId;

    /* Nie nadpisujemy liczby, którą gracz właśnie wpisuje. */
    if (document.activeElement !== thresholdSelect) {
        thresholdSelect.value =
            String(
                player.autoHealing
                    .thresholdPercent
            );
    }

    potionSelect.disabled =
        combatIsActive;

    thresholdSelect.disabled =
        combatIsActive;

    potionName.textContent =
        strongestModeSelected
            ? selectedPotion
                ? "Auto: " +
                selectedPotion.name
                : "Auto: brak mikstur"
            : selectedPotion?.name ||
            "Brak wybranej mikstury";

    quantityElement.textContent =
        "W plecaku: " +
        quantity;

    /*
     * Najpierw czyścimy poprzednie
     * kolory i stany kafelka.
     */
    slot.classList.remove(
        "healing-potion-ready",
        "healing-potion-cooldown",
        "healing-potion-empty"
    );

    /*
     * Automat jest całkowicie wyłączony.
     */
    if (
        !selectedPotionId
    ) {
        const ownedHealingPotions =
            healingPotions.reduce(
                (sum, potion) => {
                    return sum +
                        (
                            typeof getInventoryItemQuantity ===
                                "function"
                                ? getInventoryItemQuantity(
                                    potion.id
                                )
                                : 0
                        );
                },
                0
            );

        statusElement.textContent =
            ownedHealingPotions > 0
                ? "Wyłączone — wybierz miksturę przed walką"
                : "Wyłączone";

        quantityElement.textContent =
            "W plecaku: " +
            ownedHealingPotions;

        slot.classList.add(
            "healing-potion-empty"
        );

        return;
    }

    /*
     * Tryb automatyczny jest włączony,
     * ale gracz nie ma żadnej mikstury.
     */
    if (
        strongestModeSelected &&
        !selectedPotion
    ) {
        statusElement.textContent =
            "Brak mikstur";

        quantityElement.textContent =
            "W plecaku: 0";

        slot.classList.add(
            "healing-potion-empty"
        );

        return;
    }

    /*
     * Wybrano konkretną miksturę,
     * ale przedmiot już nie istnieje.
     */
    if (!selectedPotion) {
        statusElement.textContent =
            "Brak mikstury";

        quantityElement.textContent =
            "W plecaku: 0";

        slot.classList.add(
            "healing-potion-empty"
        );

        return;
    }

    /*
     * Wybrana mikstura istnieje,
     * ale nie ma jej już w plecaku.
     */
    if (quantity <= 0) {
        statusElement.textContent =
            strongestModeSelected
                ? "Brak mikstur"
                : "Brak mikstury";

        slot.classList.add(
            "healing-potion-empty"
        );

        return;
    }

    /*
     * Mikstura jest gotowa.
     */
    statusElement.textContent =
        strongestModeSelected
            ? "Auto · Gotowa"
            : "Gotowa";

    slot.classList.add(
        "healing-potion-ready"
    );
}

function formatCombatFoodTime(
    seconds
) {
    const safeSeconds =
        Math.max(
            0,
            Math.ceil(
                Number(seconds) || 0
            )
        );

    const hours =
        Math.floor(
            safeSeconds / 3600
        );

    const minutes =
        Math.floor(
            (
                safeSeconds % 3600
            ) / 60
        );

    const remainingSeconds =
        safeSeconds % 60;

    if (hours > 0) {
        return (
            hours +
            " godz. " +
            minutes +
            " min"
        );
    }

    return (
        String(minutes)
            .padStart(2, "0") +
        ":" +
        String(
            remainingSeconds
        ).padStart(2, "0")
    );
}

function renderCombatFoodPanel() {
    if (
        typeof ensureCombatFoodState !==
        "function"
    ) {
        return;
    }

    ensureCombatFoodState();

    const slot =
        document.getElementById(
            "combat-food-slot"
        );

    const foodSelect =
        document.getElementById(
            "combat-food-select"
        );

    const foodName =
        document.getElementById(
            "combat-food-name"
        );

    const activeFoodName =
        document.getElementById(
            "combat-food-active-name"
        );

    const activeFoodTime =
        document.getElementById(
            "combat-food-active-time"
        );

    const quantityElement =
        document.getElementById(
            "combat-food-quantity"
        );

    const statusElement =
        document.getElementById(
            "combat-food-status"
        );

    const useButton =
        document.getElementById(
            "combat-food-use-button"
        );

    if (
        !slot ||
        !foodSelect ||
        !foodName ||
        !activeFoodName ||
        !activeFoodTime ||
        !quantityElement ||
        !statusElement ||
        !useButton
    ) {
        return;
    }

    const foodItems =
        typeof getFoodItems ===
            "function"
            ? getFoodItems()
            : [];

    const optionsSignature =
        foodItems
            .map(food => {
                const quantity =
                    typeof getInventoryItemQuantity ===
                        "function"
                        ? getInventoryItemQuantity(
                            food.id
                        )
                        : 0;

                return (
                    food.id +
                    ":" +
                    food.durationSeconds +
                    ":" +
                    quantity
                );
            })
            .join("|");
    if (
        foodSelect.dataset
            .optionsSignature !==
        optionsSignature
    ) {
        foodSelect.innerHTML = `
            <option value="">
                Brak potrawy
            </option>
        `;

        foodItems.forEach(
            food => {
                const option =
                    document.createElement(
                        "option"
                    );

                option.value =
                    food.id;

                const quantity =
                    typeof getInventoryItemQuantity ===
                        "function"
                        ? getInventoryItemQuantity(
                            food.id
                        )
                        : 0;

                option.textContent =
                    (
                        food.foodIcon ||
                        "🍲"
                    ) +
                    " " +
                    food.name +
                    " (" +
                    quantity +
                    ")";
                foodSelect.appendChild(
                    option
                );
            }
        );

        foodSelect.dataset
            .optionsSignature =
            optionsSignature;
    }

    const selectedFoodId =
        player.combatFood
            .selectedFoodId ||
        "";

    const selectedFood =
        selectedFoodId
            ? items[selectedFoodId]
            : null;

    const selectedQuantity =
        selectedFoodId
            ? getInventoryItemQuantity(
                selectedFoodId
            )
            : 0;

    const activeFood =
        typeof getActiveFoodEffect ===
            "function"
            ? getActiveFoodEffect()
            : null;

    const activeFoodSeconds =
        typeof getActiveFoodRemainingSeconds ===
            "function"
            ? getActiveFoodRemainingSeconds()
            : 0;

    foodSelect.value =
        selectedFoodId;

    foodName.textContent =
        selectedFood?.name ||
        "Brak wybranej potrawy";

    quantityElement.textContent =
        "W plecaku: " +
        selectedQuantity;

    activeFoodName.textContent =
        activeFood
            ? (
                activeFood.icon ||
                "🍲"
            ) +
            " " +
            activeFood.name
            : "Brak";

    activeFoodTime.textContent =
        activeFood
            ? "Czas: " +
            formatCombatFoodTime(
                activeFoodSeconds
            )
            : "Czas: —";

    slot.classList.remove(
        "combat-food-ready",
        "combat-food-cooldown",
        "combat-food-empty",
        "combat-food-unselected"
    );

    if (!selectedFood) {
        statusElement.textContent =
            "Nie wybrano";

        useButton.textContent =
            "🍴 Wybierz potrawę";

        useButton.disabled = true;

        slot.classList.add(
            "combat-food-unselected"
        );

        return;
    }

    if (selectedQuantity <= 0) {
        statusElement.textContent =
            "Brak potraw";

        useButton.textContent =
            "🍴 Brak w plecaku";

        useButton.disabled = true;

        slot.classList.add(
            "combat-food-empty"
        );

        return;
    }



    const sameFoodIsActive =
        activeFood &&
        (
            activeFood.sourceItemId ===
            selectedFoodId
        );

    statusElement.textContent =
        sameFoodIsActive
            ? "Możesz wydłużyć"
            : "Gotowa";

    useButton.textContent =
        sameFoodIsActive
            ? "🍴 Zjedz ponownie"
            : activeFood
                ? "🍴 Zmień potrawę"
                : "🍴 Zjedz";

    useButton.disabled = false;

    slot.classList.add(
        "combat-food-ready"
    );
}

function renderCombat() {
    const currentLocationName = document.getElementById("current-location-name");

    const enemyName =
        document.getElementById(
            "enemy-name"
        );

    const enemyIcon =
        document.getElementById(
            "enemy-icon"
        );
    const enemyModifierDescription =
        document.getElementById(
            "enemy-modifier-description"
        );
    const enemyHp = document.getElementById("enemy-hp");
    const enemyAttack = document.getElementById("enemy-attack");
    const enemyFill = document.getElementById("enemy-fill");

    const bossChance = document.getElementById("boss-chance");
    const bossKillsCounter = document.getElementById("boss-kills-counter");
    const bossChanceProgress =
        document.getElementById(
            "boss-chance-progress"
        );

    const bossChanceFill =
        document.getElementById(
            "boss-chance-fill"
        );

    const bossChanceMessage =
        document.getElementById(
            "boss-chance-message"
        );
    const bossLabel = document.getElementById("boss-label");
    const enemyCard = document.getElementById("enemy-card");

    // Stan wyszukiwania synchronizujemy przy każdym renderowaniu walki.
    // Dzięki temu panel nie zależy od osobnego timera odpytywanego co 100 ms.
    if (enemyCard) {
        const isSearchingForNextEnemy =
            !(typeof getDungeonPreparationId === "function" && getDungeonPreparationId()) &&
            typeof isFighting !== "undefined" &&
            isFighting === true &&
            typeof isRespawning !== "undefined" &&
            isRespawning !== true &&
            typeof nextFightAllowedAt !== "undefined" &&
            Date.now() < Number(nextFightAllowedAt || 0);

        enemyCard.classList.toggle(
            "enemy-searching",
            isSearchingForNextEnemy
        );

        // W lochu używamy jego własnej grafiki głównej (coverImage).
        // Jeśli loch nie ma osobnej okładki, wykorzystujemy grafikę pierwszego pomieszczenia.
        // Poza lochami pozostaje tło regionu polowania.
        const activeDungeonForSearch =
            typeof getActiveDungeonState === "function"
                ? getActiveDungeonState()
                : null;
        // Podczas przejścia między przeciwnikami stan aktywnego pomieszczenia
        // może być chwilowo niedostępny. Id lochu zapisane w aktualnym wrogu
        // pozostaje wtedy pewniejszym źródłem niż player.location (region polowania).
        const searchDungeonId =
            (typeof enemy !== "undefined" && enemy?.isDungeonEncounter
                ? enemy?.dungeonId
                : null) ||
            activeDungeonForSearch?.dungeonId ||
            (typeof getActiveDungeonId === "function" ? getActiveDungeonId() : null) ||
            (typeof getDungeonPreparationId === "function" ? getDungeonPreparationId() : null);
        const searchDungeon =
            searchDungeonId && typeof getDungeonDefinition === "function"
                ? getDungeonDefinition(searchDungeonId)
                : activeDungeonForSearch?.dungeon || null;
        const dungeonBackground = searchDungeon
            ? (
                searchDungeon.coverImage ||
                searchDungeon.rooms?.[0]?.image ||
                null
            )
            : null;
        const locationBackgrounds = {
            forest: "assets/locations/forest.webp",
            cave: "assets/locations/cave.webp",
            ruins: "assets/locations/ruins.webp",
            ice: "assets/locations/ice.webp",
            volcano: "assets/locations/volcano.webp",
            abyss: "assets/locations/abyss.webp"
        };
        const locationBackground =
            dungeonBackground || locationBackgrounds[player?.location];
        if (locationBackground) {
            enemyCard.style.setProperty(
                "--enemy-search-location-image",
                // Pełny adres: względny url() w zmiennej CSS liczy się od folderu css/.
                `url("${new URL(locationBackground, document.baseURI).href}")`
            );
        } else {
            enemyCard.style.removeProperty("--enemy-search-location-image");
        }
    }

    const fightButton = document.getElementById("fight-btn");
    const respawnTimer = document.getElementById("respawn-timer");

    const activeDungeon =
        typeof getActiveDungeonState === "function"
            ? getActiveDungeonState()
            : null;

    const preparedDungeonId =
        !activeDungeon && typeof getDungeonPreparationId === "function"
            ? getDungeonPreparationId()
            : null;
    const preparedDungeon =
        preparedDungeonId ? getDungeonDefinition(preparedDungeonId) : null;

    // W lochach postęp pomieszczeń jest pokazany na grafice pomieszczenia.
    // Nie opieramy ukrywania panelu wyłącznie na obiekcie activeDungeon,
    // ponieważ podczas przejścia między pokojami może on być chwilowo pusty.
    const dungeonEncounterActive = Boolean(
        activeDungeon ||
        preparedDungeon ||
        (typeof isDungeonRunActive === "function" && isDungeonRunActive()) ||
        (typeof getActiveDungeonId === "function" && getActiveDungeonId()) ||
        (typeof enemy !== "undefined" && enemy?.isDungeonEncounter) ||
        player?.dungeonPreparationId
    );
    const bossChancePanel = document.querySelector("#screen-combat .boss-chance-panel");
    if (bossChancePanel) {
        bossChancePanel.hidden = dungeonEncounterActive;
        if (dungeonEncounterActive) {
            bossChancePanel.style.setProperty("display", "none", "important");
        } else {
            bossChancePanel.style.removeProperty("display");
        }
    }

    if (currentLocationName && preparedDungeon) {
        currentLocationName.textContent =
            preparedDungeon.icon + " " + preparedDungeon.name + " · Przygotowanie do wyprawy";
    } else if (currentLocationName && activeDungeon) {
        currentLocationName.textContent =
            activeDungeon.dungeon.icon + " " +
            activeDungeon.dungeon.name + " · Pomieszczenie " +
            activeDungeon.roomNumber + "/" +
            activeDungeon.roomCount;
    } else if (currentLocationName && locations[player.location]) {
        currentLocationName.textContent = locations[player.location].name;
    }

    const firstRoom = preparedDungeon ? preparedDungeon.rooms[0] : null;

    if (firstRoom) {
        if (enemyName) enemyName.textContent = firstRoom.name;
        if (enemyHp) enemyHp.textContent = firstRoom.hp + "/" + firstRoom.hp;
        if (enemyAttack) enemyAttack.textContent = firstRoom.attack || 0;
        if (enemyFill) enemyFill.style.width = "100%";
    } else if (enemyName) {
        enemyName.textContent = enemy.name;
    }
    if (enemyIcon) {
        const forestEnemyImages = {
            goblin_chief: "assets/enemies/forest_guardian.webp",
            goblin_watcher: "assets/enemies/bandit_guard.webp",
            goblin_guard: "assets/enemies/bandit_looter.webp",
            goblin_shaman: "assets/enemies/bandit_mercenary.webp",
            goblin_brute: "assets/enemies/bandit_enforcer.webp",
            goblin_king: "assets/enemies/bandit_chieftain.webp",
            beetle: "assets/enemies/beetle.webp",
            sheep: "assets/enemies/grazer.webp",
            rat: "assets/enemies/scavenger.webp",
            wolf: "assets/enemies/wolf.webp",
            goblin: "assets/enemies/goblin.webp",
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
            flame_tyrant: "assets/enemies/flame_tyrant.webp",
            // Ziemie Pękniętej Rzeczywistości (Polowanie 6).
            memory_devourer: "assets/enemies/memory_devourer.webp",
            dimension_weaver: "assets/enemies/dimension_weaver.webp",
            nameless_observer: "assets/enemies/nameless_observer.webp",
            void_herald: "assets/enemies/void_herald.webp",
            rift_architect: "assets/enemies/rift_architect.webp",
            abyss_lord: "assets/enemies/abyss_lord.webp",
            // Forteca Pękniętej Rzeczywistości (Loch 6).
            memory_keeper: "assets/enemies/memory_keeper.webp",
            rift_stalker: "assets/enemies/rift_stalker.webp",
            void_seer: "assets/enemies/void_seer.webp",
            chaos_colossus: "assets/enemies/chaos_colossus.webp",
            abyss_citadel_sovereign: "assets/enemies/abyss_citadel_sovereign.webp"
        };
        // Podczas przygotowania lochu renderujemy pierwszą salę, zanim enemy
        // zostanie zastąpiony przeciwnikiem z tej sali. Wtedy źródłem ID jest firstRoom.
        const portraitEnemyId = firstRoom?.id || enemy.id;
        const forestImage = forestEnemyImages[portraitEnemyId];

        if (forestImage) {
            // renderCombat jest wywoływany również po każdym ataku.
            // Nie twórz ponownie elementu <img>, jeśli przeciwnik się nie zmienił,
            // bo przeglądarka ponownie inicjuje wtedy wyświetlanie grafiki.
            let portrait = enemyIcon.querySelector("img");
            if (!portrait || portrait.getAttribute("src") !== forestImage) {
                portrait = document.createElement("img");
                portrait.src = forestImage;
                portrait.loading = "eager";
                portrait.decoding = "async";
                enemyIcon.replaceChildren(portrait);
            }
            portrait.alt = firstRoom?.name || enemy.name;
            enemyIcon.setAttribute("aria-label", firstRoom?.name || enemy.name);
        } else {
            enemyIcon.textContent =
                typeof getEnemyIcon === "function"
                    ? getEnemyIcon(enemy.id)
                    : "👹";
            enemyIcon.removeAttribute("aria-label");
        }
    }

    if (enemyHp && !firstRoom) enemyHp.textContent = enemy.hp + "/" + enemy.maxHp;
    if (enemyAttack && !firstRoom) enemyAttack.textContent = enemy.attack || 0;

    if (enemyFill && !firstRoom) {
        const enemyHpPercent = Math.max(
            0,
            Math.min(100, (enemy.hp / enemy.maxHp) * 100)
        );

        enemyFill.style.width = enemyHpPercent + "%";
    }

    const progress =
        getCurrentLocationProgress();

    const currentBossChance =
        Math.max(
            0,
            Number(
                progress.bossChance
            ) || 0
        );

    const currentBossKills =
        Math.max(
            0,
            Math.floor(
                Number(
                    progress
                        .bossKillsCounter
                ) || 0
            )
        );

    const bossChanceFillPercent =
        Math.min(
            100,
            (
                currentBossChance /
                BOSS_CHANCE_MAX
            ) * 100
        );

    if (bossChance) {
        bossChance.textContent = activeDungeon
            ? activeDungeon.roomNumber + "/" + activeDungeon.roomCount
            : formatBossChance(currentBossChance);
    }

    if (bossKillsCounter) {
        bossKillsCounter.textContent = activeDungeon
            ? activeDungeon.roomNumber
            : currentBossKills;
    }

    if (bossChanceProgress) {
        bossChanceProgress.textContent = activeDungeon
            ? "Pomieszczenie " + activeDungeon.roomNumber +
                " z " + activeDungeon.roomCount
            : formatBossChance(currentBossChance) +
                " / " +
                formatBossChance(BOSS_CHANCE_MAX);
    }

    if (bossChanceFill) {
        bossChanceFill.style.width = activeDungeon
            ? (activeDungeon.roomNumber / activeDungeon.roomCount) * 100 + "%"
            : bossChanceFillPercent + "%";

        bossChanceFill.classList.toggle(
            "has-chance",
            activeDungeon || currentBossChance > 0
        );
    }

    if (bossChanceMessage) {
        if (preparedDungeon) {
            bossChanceMessage.textContent =
                "🗝️ Wybierz zaklęcia, miksturę i jedzenie, potem rozpocznij wyprawę (klucz i opłata zostaną pobrane przy starcie).";
        } else if (activeDungeon) {
            bossChanceMessage.textContent =
                activeDungeon.room.isBoss
                    ? "👑 Finałowy boss lochu!"
                    : "🗝️ Pokonaj przeciwnika, aby przejść dalej.";
        } else if (player.isBossFight) {
            bossChanceMessage.textContent =
                "👑 Boss pojawił się w walce!";
        } else if (
            currentBossKills <
            BOSS_CHANCE_START_KILL
        ) {
            bossChanceMessage.textContent =
                "Pierwszy wzrost szansy: " +
                currentBossKills +
                "/" +
                BOSS_CHANCE_START_KILL +
                " zwycięstw.";
        } else if (
            currentBossChance >=
            BOSS_CHANCE_MAX
        ) {
            bossChanceMessage.textContent =
                "Osiągnięto maksymalną szansę 20%.";
        } else {
            bossChanceMessage.textContent =
                "Każde kolejne zwycięstwo: +" +
                formatBossChance(
                    BOSS_CHANCE_PER_KILL
                ) +
                " szansy.";
        }
    }

    const encounterType =
        preparedDungeon
            ? "normal"
            : activeDungeon?.room?.isBoss
            ? "boss"
            : player.isBossFight
            ? "boss"
            : (
                enemy.encounterType ||
                "normal"
            );

    if (bossLabel) {
        const hasEncounterLabel =
            encounterType === "boss" ||
            encounterType === "elite" ||
            encounterType === "strong" ||
            encounterType === "rare";

        bossLabel.hidden = !hasEncounterLabel;

        if (encounterType === "boss") {
            bossLabel.textContent =
                "👑 BOSS";
        } else if (
            encounterType === "elite"
        ) {
            bossLabel.textContent =
                "💠 ELITA" +
                (
                    enemy.eliteModifierLabel
                        ? " · " +
                        enemy.eliteModifierLabel
                        : ""
                );

            bossLabel.title =
                enemy
                    .eliteModifierDescription ||
                "";
        } else if (
            encounterType === "strong"
        ) {
            bossLabel.textContent =
                "⭐ SILNY";
        } else if (
            encounterType === "rare"
        ) {
            bossLabel.textContent =
                "✨ ZŁOTY POTWÓR";
        } else {
            bossLabel.textContent = "";
        }
        if (encounterType !== "elite") {
            bossLabel.title = "";
        }
    }
    if (enemyModifierDescription) {
        const shouldShowModifier =
            encounterType === "elite" &&
            Boolean(
                enemy
                    .eliteModifierDescription
            );

        enemyModifierDescription.hidden =
            !shouldShowModifier;

        enemyModifierDescription.textContent =
            shouldShowModifier
                ? enemy
                    .eliteModifierDescription
                : "";
    }
    if (enemyCard) {
        enemyCard.classList.remove(
            "boss-card",
            "strong-card",
            "elite-card",
            "rare-card"
        );

        if (encounterType === "boss") {
            enemyCard.classList.add(
                "boss-card"
            );
        } else if (
            encounterType === "elite"
        ) {
            enemyCard.classList.add(
                "elite-card"
            );
        } else if (
            encounterType === "strong"
        ) {
            enemyCard.classList.add(
                "strong-card"
            );
        } else if (
            encounterType === "rare"
        ) {
            enemyCard.classList.add(
                "rare-card"
            );
        }
    }

    if (fightButton) {
        const cooldownSeconds =
            typeof getCombatCooldownSecondsLeft ===
                "function"
                ? getCombatCooldownSecondsLeft()
                : 0;

        if (preparedDungeon) {
            fightButton.textContent =
                "🚪 ROZPOCZNIJ WYPRAWĘ ▶️";

            fightButton.disabled =
                false;
        } else if (isFighting) {
            fightButton.textContent =
                "STOP WALKI ⏸️";

            fightButton.disabled =
                false;
        } else if (
            cooldownSeconds > 0
        ) {
            fightButton.textContent =
                "START ZA " +
                cooldownSeconds +
                " s";

            fightButton.disabled =
                true;
        } else {
            fightButton.textContent =
                "START WALKI ▶️";

            fightButton.disabled =
                false;
        }

        fightButton.classList.toggle(
            "fight-active",
            !preparedDungeon && isFighting === true
        );

        fightButton.classList.toggle(
            "fight-cooldown",
            !preparedDungeon &&
            !isFighting &&
            cooldownSeconds > 0
        );
    }

    if (respawnTimer) {
        if (isRespawning) {
            const safeRespawnTime = Math.max(
                0,
                Number(respawnTimeLeft) || 0
            );

            const respawnTimeText =
                Number.isInteger(safeRespawnTime)
                    ? String(safeRespawnTime)
                    : safeRespawnTime
                        .toFixed(1)
                        .replace(".", ",");

            respawnTimer.textContent =
                "⏳ Odrodzenie za: " +
                respawnTimeText +
                " s";
        } else {
            respawnTimer.textContent = "";
        }
    }

    renderEquipmentSetCombatIndicators();
    renderAutoHealingPanel();
    renderCombatFoodPanel();
}
