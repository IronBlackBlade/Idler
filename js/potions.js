const MAX_POTION_EFFECT_DURATION_MS =
    8 * 60 * 60 * 1000;

/* Mikstury leczenia nie mają czasu odnowienia. */
const AUTO_HEALING_COOLDOWN_MS =
    0;
const AUTO_HEALING_STRONGEST_MODE =
    "__strongest_available__";

/* Tryb C: zaczyna od najsłabszej posiadanej mikstury. */
const AUTO_HEALING_WEAKEST_MODE =
    "__weakest_first__";

/* Poniżej tego odsetka HP tryb "od najsłabszej" sięga po najmocniejszą miksturę. */
const AUTO_HEALING_WEAKEST_MODE_CRITICAL_HP_PERCENT =
    25;

function isAutoHealingAutomaticMode(modeId) {
    return (
        modeId === AUTO_HEALING_STRONGEST_MODE ||
        modeId === AUTO_HEALING_WEAKEST_MODE
    );
}

/*
 * Wybór mikstury w trybie "od najsłabszej".
 * potions: [{ id, healingPercent, quantity }] posortowane od najsłabszej.
 * 1) najsłabsza, która pokrywa brakujące HP,
 * 2) przy krytycznie niskim HP – najmocniejsza posiadana,
 * 3) w pozostałych przypadkach – najsłabsza posiadana.
 */
function chooseWeakestFirstPotion(potions, currentHpPercent) {
    const owned = (potions || []).filter(
        potion => Number(potion.quantity) > 0
    );

    if (owned.length === 0) {
        return null;
    }

    const missingPercent = Math.max(
        0,
        100 - Number(currentHpPercent)
    );

    const covering = owned.find(
        potion => Number(potion.healingPercent) >= missingPercent
    );

    if (covering) {
        return covering;
    }

    if (
        Number(currentHpPercent) <=
        AUTO_HEALING_WEAKEST_MODE_CRITICAL_HP_PERCENT
    ) {
        return owned[owned.length - 1];
    }

    return owned[0];
}

function getWeakestFirstHealingPotion(currentHpPercent) {
    const potions = getHealingPotionItems().map(potion => ({
        id: potion.id,
        item: potion,
        healingPercent: Number(potion.healingPercent) || 0,
        quantity: getInventoryItemQuantity(potion.id)
    }));

    const chosen = chooseWeakestFirstPotion(
        potions,
        currentHpPercent
    );

    return chosen ? chosen.item : null;
}

/* Własny próg użycia mikstury: dowolna liczba całkowita od 1 do 99 (% HP). */
const AUTO_HEALING_MIN_THRESHOLD = 1;
const AUTO_HEALING_MAX_THRESHOLD = 99;
const AUTO_HEALING_DEFAULT_THRESHOLD = 40;

function normalizeAutoHealingThreshold(value) {
    const number = Math.round(Number(value));

    if (
        !Number.isFinite(number) ||
        number < AUTO_HEALING_MIN_THRESHOLD ||
        number > AUTO_HEALING_MAX_THRESHOLD
    ) {
        return AUTO_HEALING_DEFAULT_THRESHOLD;
    }

    return number;
}

function getDefaultAutoHealingState() {
    return {
        selectedPotionId: null,
        thresholdPercent: 40,
        cooldownUntil: 0
    };
}

function ensureAutoHealingState() {
    if (
        !player.autoHealing ||
        typeof player.autoHealing !==
        "object"
    ) {
        player.autoHealing =
            getDefaultAutoHealingState();
    }

    const selectedPotionId =
        typeof player.autoHealing
            .selectedPotionId ===
            "string"
            ? player.autoHealing
                .selectedPotionId
            : null;

    const automaticModeSelected =
        isAutoHealingAutomaticMode(
            selectedPotionId
        );

    const selectedPotion =
        selectedPotionId &&
            !automaticModeSelected
            ? items[selectedPotionId]
            : null;

    if (
        selectedPotionId &&
        !automaticModeSelected &&
        (
            !selectedPotion ||
            selectedPotion.type !==
            "potion" ||
            Number(
                selectedPotion
                    .healingPercent
            ) <= 0
        )
    ) {
        player.autoHealing
            .selectedPotionId =
            null;
    }

    player.autoHealing
        .thresholdPercent =
        normalizeAutoHealingThreshold(
            player.autoHealing
                .thresholdPercent
        );

    player.autoHealing.cooldownUntil =
        Math.max(
            0,
            Number(
                player.autoHealing
                    .cooldownUntil
            ) || 0
        );
}

function getHealingPotionItems() {
    if (
        typeof items ===
        "undefined"
    ) {
        return [];
    }

    return Object.values(
        items
    )
        .filter(item => {
            return (
                item?.type ===
                "potion" &&
                Number(
                    item.healingPercent
                ) > 0
            );
        })
        .sort(
            (
                firstPotion,
                secondPotion
            ) => {
                return (
                    Number(
                        firstPotion
                            .healingPercent
                    ) -
                    Number(
                        secondPotion
                            .healingPercent
                    )
                );
            }
        );
}

function getStrongestAvailableHealingPotion() {
    const healingPotions =
        getHealingPotionItems();

    return healingPotions
        .filter(potionItem => {
            return (
                getInventoryItemQuantity(
                    potionItem.id
                ) > 0
            );
        })
        .sort(
            (
                firstPotion,
                secondPotion
            ) => {
                return (
                    Number(
                        secondPotion
                            .healingPercent
                    ) -
                    Number(
                        firstPotion
                            .healingPercent
                    )
                );
            }
        )[0] || null;
}

function getCurrentHpPercentForAutoHealing() {
    const maximumHp = Math.max(
        1,
        Number(getDerivedStats().maxHp) || 1
    );

    return (
        Math.max(0, Number(player.hp) || 0) /
        maximumHp *
        100
    );
}

function getSelectedAutoHealingPotion() {
    ensureAutoHealingState();

    const selectedPotionId =
        player.autoHealing
            .selectedPotionId;

    if (
        selectedPotionId ===
        AUTO_HEALING_STRONGEST_MODE
    ) {
        return (
            getStrongestAvailableHealingPotion()
        );
    }

    if (
        selectedPotionId ===
        AUTO_HEALING_WEAKEST_MODE
    ) {
        return getWeakestFirstHealingPotion(
            getCurrentHpPercentForAutoHealing()
        );
    }

    const potionItem =
        selectedPotionId
            ? items[selectedPotionId]
            : null;

    if (
        !potionItem ||
        potionItem.type !==
        "potion" ||
        Number(
            potionItem
                .healingPercent
        ) <= 0
    ) {
        return null;
    }

    return potionItem;
}

function getAutoHealingCooldownSecondsLeft() {
    ensureAutoHealingState();

    return Math.max(
        0,
        Math.ceil(
            (
                player.autoHealing
                    .cooldownUntil -
                Date.now()
            ) /
            1000
        )
    );
}

function isAutoHealingConfigurationLocked() {
    return (
        player.isFighting ===
        true ||
        (
            typeof isFighting !==
            "undefined" &&
            isFighting === true
        )
    );
}

function setAutoHealingPotion(
    potionItemId
) {
    ensureAutoHealingState();

    const strongestModeSelected =
        isAutoHealingAutomaticMode(
            potionItemId
        );

    const potionItem =
        potionItemId &&
            !strongestModeSelected
            ? items[potionItemId]
            : null;

    const validHealingPotion =
        Boolean(
            potionItem &&
            potionItem.type ===
            "potion" &&
            Number(
                potionItem
                    .healingPercent
            ) > 0
        );

    player.autoHealing
        .selectedPotionId =
        strongestModeSelected
            ? potionItemId
            : validHealingPotion
                ? potionItemId
                : null;

    if (
        typeof saveGame ===
        "function"
    ) {
        saveGame();
    }

    if (
        typeof renderAutoHealingPanel ===
        "function"
    ) {
        renderAutoHealingPanel();
    }
}

function setAutoHealingThreshold(
    thresholdPercent
) {
    ensureAutoHealingState();

    if (
        isAutoHealingConfigurationLocked()
    ) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Próg leczenia można zmienić tylko poza walką.",
                "error"
            );
        }

        if (
            typeof renderAutoHealingPanel ===
            "function"
        ) {
            renderAutoHealingPanel();
        }

        return;
    }

    player.autoHealing
        .thresholdPercent =
        normalizeAutoHealingThreshold(
            thresholdPercent
        );

    if (
        typeof saveGame ===
        "function"
    ) {
        saveGame();
    }

    if (
        typeof renderAutoHealingPanel ===
        "function"
    ) {
        renderAutoHealingPanel();
    }
}

function useHealingPotion(
    potionItemId,
    automatic = false
) {
    ensureAutoHealingState();

    const potionItem =
        items[potionItemId];

    if (
        !potionItem ||
        potionItem.type !==
        "potion" ||
        Number(
            potionItem.healingPercent
        ) <= 0
    ) {
        return {
            used: false,
            healing: 0
        };
    }

    /*
     * Mikstura nie może uratować
     * bohatera po śmiertelnym ciosie.
     */
    if (
        Number(player.hp) <= 0
    ) {
        return {
            used: false,
            healing: 0
        };
    }

    const cooldownSeconds =
        getAutoHealingCooldownSecondsLeft();

    if (cooldownSeconds > 0) {
        if (
            !automatic &&
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Mikstura leczenia będzie gotowa za " +
                cooldownSeconds +
                " s.",
                "error"
            );
        }

        return {
            used: false,
            healing: 0
        };
    }

    const inventoryEntry =
        player.inventory.find(
            entry => {
                return (
                    entry.itemId ===
                    potionItemId
                );
            }
        );

    if (
        !inventoryEntry ||
        inventoryEntry.quantity <= 0
    ) {
        if (
            !automatic &&
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Nie posiadasz tej mikstury.",
                "error"
            );
        }

        return {
            used: false,
            healing: 0
        };
    }

    const derived =
        getDerivedStats();

    const maximumHp =
        Math.max(
            1,
            Number(
                derived.maxHp
            ) || 1
        );

    const previousHp =
        Math.max(
            0,
            Number(player.hp) || 0
        );

    if (previousHp >= maximumHp) {
        if (
            !automatic &&
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Bohater ma już pełne zdrowie.",
                "error"
            );
        }

        return {
            used: false,
            healing: 0
        };
    }

    const requestedHealing =
        Math.max(
            1,
            Math.floor(
                maximumHp *
                Number(
                    potionItem
                        .healingPercent
                ) /
                100
            )
        );

    player.hp =
        Math.min(
            maximumHp,
            previousHp +
            requestedHealing
        );

    const actualHealing =
        player.hp -
        previousHp;

    inventoryEntry.quantity -= 1;

    if (
        inventoryEntry.quantity <= 0
    ) {
        player.inventory =
            player.inventory.filter(
                entry => {
                    return (
                        entry.itemId !==
                        potionItemId
                    );
                }
            );
    }

    player.autoHealing
        .cooldownUntil =
        Date.now() +
        AUTO_HEALING_COOLDOWN_MS;

    const remainingQuantity =
        Math.max(
            0,
            Number(
                inventoryEntry.quantity
            ) || 0
        );

    if (
        typeof addCombatLog ===
        "function"
    ) {
        addCombatLog(
            "🧪 " +
            potionItem.name +
            " przywraca " +
            actualHealing +
            " HP. Pozostało: " +
            remainingQuantity +
            "."
        );
    }

    if (
        !automatic &&
        typeof showNotification ===
        "function"
    ) {
        showNotification(
            "Przywrócono " +
            actualHealing +
            " HP.",
            "success"
        );
    }

    /*
     * Podczas automatycznej walki
     * zapis wykona battle.js.
     */
    if (
        !automatic &&
        typeof saveGame ===
        "function"
    ) {
        saveGame();
    }

    if (
        !automatic &&
        typeof renderInventory ===
        "function"
    ) {
        renderInventory();
    }

    if (
        typeof renderAutoHealingPanel ===
        "function"
    ) {
        renderAutoHealingPanel();
    }

    return {
        used: true,
        healing: actualHealing,
        remainingQuantity:
            remainingQuantity
    };
}

function tryUseAutoHealingPotion() {
    ensureAutoHealingState();

    const potionItem =
        getSelectedAutoHealingPotion();

    const selectedPotionId =
        potionItem?.id || null;

    if (
        !potionItem ||
        !selectedPotionId
    ) {
        return false;
    }

    /*
     * Nie leczymy po śmiertelnym
     * uderzeniu przeciwnika.
     */
    if (
        Number(player.hp) <= 0
    ) {
        return false;
    }

    const derived =
        getDerivedStats();

    const maximumHp =
        Math.max(
            1,
            Number(
                derived.maxHp
            ) || 1
        );

    const currentHpPercent =
        Math.max(
            0,
            Number(player.hp) || 0
        ) /
        maximumHp *
        100;

    if (
        currentHpPercent >
        player.autoHealing
            .thresholdPercent
    ) {
        return false;
    }

    if (
        getAutoHealingCooldownSecondsLeft() >
        0
    ) {
        return false;
    }

    const result =
        useHealingPotion(
            selectedPotionId,
            true
        );

    return result.used === true;
}


function usePotion(potionItemId) {
    const potionItem =
        items[potionItemId];

    if (
        !potionItem ||
        potionItem.type !== "potion"
    ) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Ten przedmiot nie jest miksturą.",
                "error"
            );
        }

        return;
    }

    /*
     * Mikstury lecznicze nie tworzą
     * efektu czasowego.
     */
    if (
        Number(
            potionItem.healingPercent
        ) > 0
    ) {
        useHealingPotion(
            potionItemId,
            false
        );

        return;
    }

    const inventoryEntry =
        player.inventory.find(entry => {
            return (
                entry.itemId ===
                potionItemId
            );
        });

    if (
        !inventoryEntry ||
        inventoryEntry.quantity <= 0
    ) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Nie posiadasz tej mikstury.",
                "error"
            );
        }

        renderInventory();
        return;
    }

    if (!potionItem.potionEffectId) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Ta mikstura nie ma przypisanego efektu.",
                "error"
            );
        }

        return;
    }

    if (
        !player.activeEffects ||
        typeof player.activeEffects !==
        "object"
    ) {
        player.activeEffects = {};
    }

    if (
        !player.activeEffects.potionEffects ||
        typeof player.activeEffects
            .potionEffects !== "object"
    ) {
        player.activeEffects.potionEffects =
            {};
    }

    const currentTime = Date.now();

    const durationSeconds =
        Math.max(
            1,
            Number(
                potionItem.durationSeconds
            ) || 300
        );

    const existingEffect =
        player.activeEffects.potionEffects[
        potionItem.potionEffectId
        ];

    const wasAlreadyActive =
        existingEffect &&
        existingEffect.expiresAt >
        currentTime;

    const newEffectValue =
        Number(
            potionItem.effectValue
        ) || 0;

    const existingEffectValue =
        Number(
            existingEffect?.value
        ) || 0;

    if (
        wasAlreadyActive &&
        existingEffectValue >
        newEffectValue
    ) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Masz już aktywny silniejszy efekt tego rodzaju.",
                "error"
            );
        }

        return;
    }

    const effectWasUpgraded =
        wasAlreadyActive &&
        newEffectValue >
        existingEffectValue;

    const effectCanStack =
        wasAlreadyActive &&
        newEffectValue ===
        existingEffectValue;

    const potionDurationMs =
        durationSeconds * 1000;

    const currentRemainingMs =
        wasAlreadyActive
            ? Math.max(
                0,
                Number(
                    existingEffect.expiresAt
                ) -
                currentTime
            )
            : 0;

    /*
     * Przy pełnych 8 godzinach
     * nie zużywamy kolejnej mikstury.
     */
    if (
        effectCanStack &&
        currentRemainingMs >=
        MAX_POTION_EFFECT_DURATION_MS
    ) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Ten efekt ma już maksymalny czas działania: 8 godzin.",
                "error"
            );
        }

        return;
    }

    const nextExpiresAt =
        effectCanStack
            ? Math.min(
                currentTime +
                MAX_POTION_EFFECT_DURATION_MS,

                Number(
                    existingEffect.expiresAt
                ) +
                potionDurationMs
            )
            : currentTime +
            Math.min(
                potionDurationMs,
                MAX_POTION_EFFECT_DURATION_MS
            );

    player.activeEffects.potionEffects[
        potionItem.potionEffectId
    ] = {
        itemId: potionItemId,
        value: newEffectValue,

        /*
         * Przy stackowaniu zachowujemy
         * pierwotny moment aktywacji.
         */
        startedAt:
            effectCanStack
                ? (
                    Number(
                        existingEffect.startedAt
                    ) ||
                    currentTime
                )
                : currentTime,

        expiresAt:
            nextExpiresAt
    };

    inventoryEntry.quantity -= 1;

    if (inventoryEntry.quantity <= 0) {
        player.inventory =
            player.inventory.filter(
                entry => {
                    return (
                        entry.itemId !==
                        potionItemId
                    );
                }
            );
    }



    if (
        typeof showNotification ===
        "function"
    ) {
        showNotification(
            (
                effectWasUpgraded
                    ? "Wzmocniono efekt: "
                    : effectCanStack
                        ? "Wydłużono działanie: "
                        : "Użyto: "
            ) +
            potionItem.name +
            ".",
            "success"
        );
    }

    if (
        typeof addSystemLog ===
        "function"
    ) {
        addSystemLog(
            "🧪 " +
            (
                effectWasUpgraded
                    ? "Wzmocniono działanie "
                    : effectCanStack
                        ? "Wydłużono działanie "
                        : "Użyto mikstury "
            ) +
            potionItem.name +
            ".",
            "potion"
        );
    }

    if (
        typeof saveGame === "function"
    ) {
        saveGame();
    }

    renderInventory();

    if (
        typeof renderActivityHud ===
        "function"
    ) {
        renderActivityHud();
    }
}

/*
 * Wypija kilka mikstur czasowych naraz (czasy działania się sumują, maks. 8 godzin).
 * Mikstury lecznicze mają odnowienie, więc piją się pojedynczo.
 */
function usePotionMultiple(potionItemId, count) {
    const potionItem = items[potionItemId];

    if (
        !potionItem ||
        potionItem.type !== "potion" ||
        Number(potionItem.healingPercent) > 0
    ) {
        return usePotion(potionItemId);
    }

    const getQuantity = () =>
        Number(
            player.inventory.find(entry => entry.itemId === potionItemId)
                ?.quantity
        ) || 0;

    const wanted = Math.min(Math.max(1, Math.floor(Number(count) || 1)), getQuantity());
    const originalNotify = window.showNotification;
    let drunk = 0;
    let lastMessage = "";
    let lastType = "success";

    // Zbieramy powiadomienia, żeby nie zasypać ekranu jednym na każdą miksturę.
    window.showNotification = (message, type) => {
        lastMessage = message;
        lastType = type || "success";
    };

    try {
        for (let index = 0; index < wanted; index++) {
            const before = getQuantity();

            usePotion(potionItemId);

            if (getQuantity() >= before) {
                break;
            }

            drunk++;
        }
    } finally {
        window.showNotification = originalNotify;
    }

    if (typeof showNotification === "function") {
        if (drunk > 0) {
            showNotification(
                "Wypito mikstur: " + drunk + " × " + potionItem.name + ".",
                "success"
            );
        } else if (lastMessage) {
            showNotification(lastMessage, lastType);
        }
    }

    if (typeof renderInventory === "function") {
        renderInventory();
    }

    if (typeof renderActivePotionEffects === "function") {
        renderActivePotionEffects();
    }

    return drunk;
}

window.usePotionMultiple = usePotionMultiple;
