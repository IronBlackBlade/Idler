let alchemyTimeoutId = null;

/* Tryb nadrabiania czasu offline: bez zapisów, odświeżeń i powiadomień przy każdej miksturze. */
let alchemyBatchMode = false;

/* Podczas nadrabiania zbiera wyniki ukończonych warzeń (do podsumowania). */
let alchemyBatchCollector = null;
let alchemyUiIntervalId = null;

function startAlchemyUiUpdates() {
    stopAlchemyUiUpdates();

    alchemyUiIntervalId =
        setInterval(() => {
            if (
                typeof updateAlchemyProgressUI ===
                "function"
            ) {
                updateAlchemyProgressUI();
            }
        }, 250);
}

function stopAlchemyUiUpdates() {
    if (
        alchemyUiIntervalId !== null
    ) {
        clearInterval(
            alchemyUiIntervalId
        );

        alchemyUiIntervalId = null;
    }
}

function getDefaultAlchemyStatistics() {
    return {
        totalCrafted: 0
    };
}

function getDefaultAlchemyState() {
    return {
        level: 1,
        exp: 0,
        expToNextLevel:
            getAlchemyExpToNextLevel(1),
        statistics:
            getDefaultAlchemyStatistics(),

        isCrafting: false,

        queue: [],
        activeJobId: null,
        activeRecipeId: null,
        craftingQuantity: 1,
        activeCompletedQuantity: 0,

        craftingStartedAt: 0,
        craftingDurationMs: 0,
        craftingFinishesAt: 0,

        lastResult: null
    };
}


function ensureAlchemyState() {
    if (
        !player.alchemy ||
        typeof player.alchemy !== "object"
    ) {
        player.alchemy =
            getDefaultAlchemyState();
    }

    if (
        !Number.isFinite(
            player.alchemy.level
        ) ||
        player.alchemy.level < 1
    ) {
        player.alchemy.level = 1;
    }

    if (
        !Number.isFinite(
            player.alchemy.activeCompletedQuantity
        ) ||
        player.alchemy.activeCompletedQuantity < 0
    ) {
        player.alchemy.activeCompletedQuantity = 0;
    }


    if (
        !Number.isFinite(
            player.alchemy.exp
        ) ||
        player.alchemy.exp < 0
    ) {
        player.alchemy.exp = 0;
    }

    player.alchemy.expToNextLevel =
        getAlchemyExpToNextLevel(
            player.alchemy.level
        );

    while (
        player.alchemy.exp >=
        player.alchemy.expToNextLevel
    ) {
        player.alchemy.exp -=
            player.alchemy.expToNextLevel;
        player.alchemy.level++;
        player.alchemy.expToNextLevel =
            getAlchemyExpToNextLevel(
                player.alchemy.level
            );
    }

    if (
        !player.alchemy.statistics ||
        typeof player.alchemy.statistics !==
        "object"
    ) {
        player.alchemy.statistics =
            getDefaultAlchemyStatistics();
    }

    player.alchemy.statistics.totalCrafted =
        Math.max(
            0,
            Math.floor(
                Number(
                    player.alchemy
                        .statistics
                        .totalCrafted
                ) || 0
            )
        );

    if (
        typeof player.alchemy.isCrafting !==
        "boolean"
    ) {
        player.alchemy.isCrafting = false;
    }

    if (
        !Number.isFinite(
            player.alchemy.craftingStartedAt
        )
    ) {
        player.alchemy.craftingStartedAt = 0;
    }

    if (
        !Number.isFinite(
            player.alchemy.craftingDurationMs
        )
    ) {
        player.alchemy.craftingDurationMs = 0;
    }

    if (
        !Number.isFinite(
            player.alchemy.craftingFinishesAt
        )
    ) {
        player.alchemy.craftingFinishesAt = 0;
    }

    if (
        !Number.isFinite(
            player.alchemy.craftingQuantity
        ) ||
        player.alchemy.craftingQuantity < 1
    ) {
        player.alchemy.craftingQuantity = 1;
    }

    if (!Array.isArray(player.alchemy.queue)) {
        player.alchemy.queue = [];
    }

    if (
        typeof player.alchemy.activeJobId !==
        "string"
    ) {
        player.alchemy.activeJobId = null;
    }

}

function recordAlchemyCraftingProgress(
    amount = 1
) {
    ensureAlchemyState();

    const craftedAmount =
        Math.max(
            0,
            Math.floor(
                Number(amount) || 0
            )
        );

    if (craftedAmount <= 0) {
        return;
    }

    player.alchemy
        .statistics
        .totalCrafted +=
        craftedAmount;

    if (
        typeof updateQuestMenuHighlight ===
        "function"
    ) {
        updateQuestMenuHighlight();
    }
}

function openAlchemyScreen() {
    ensureAlchemyState();

    showScreen(
        "screen-alchemy"
    );

    requestAnimationFrame(() => {
        if (
            typeof renderAlchemy ===
            "function"
        ) {
            renderAlchemy();
        }
    });
}

function getAlchemyExpToNextLevel(level) {
    const normalizedLevel =
        Math.max(
            1,
            Math.floor(
                Number(level) || 1
            )
        );

    const levelIndex =
        normalizedLevel - 1;

    return Math.floor(
        (110 +
            levelIndex * 9 +
            Math.pow(levelIndex, 1.7) * 5.3) *
            getProfessionRequirementScale(normalizedLevel, 61.52)
    );
}

function isAlchemyRecipeUnlocked(recipe) {
    ensureAlchemyState();

    return Boolean(
        recipe &&
        player.alchemy.level >=
        recipe.requiredAlchemyLevel
    );
}


function hasAlchemyIngredients(
    recipe,
    quantity = 1
) {
    if (
        !recipe ||
        !Array.isArray(recipe.ingredients)
    ) {
        return false;
    }

    const safeQuantity =
        Math.max(
            1,
            Math.floor(quantity || 1)
        );

    return recipe.ingredients.every(
        ingredient => {
            const requiredQuantity =
                ingredient.quantity *
                safeQuantity;

            return (
                getInventoryItemQuantity(
                    ingredient.itemId
                ) >= requiredQuantity
            );
        }
    );
}
function removeAlchemyIngredient(
    itemId,
    quantity
) {
    if (!Array.isArray(player.inventory)) {
        return false;
    }

    const inventoryItem =
        player.inventory.find(entry => {
            return entry.itemId === itemId;
        });

    if (
        !inventoryItem ||
        inventoryItem.quantity < quantity
    ) {
        return false;
    }

    inventoryItem.quantity -= quantity;

    if (inventoryItem.quantity <= 0) {
        player.inventory =
            player.inventory.filter(entry => {
                return entry.itemId !== itemId;
            });
    }

    return true;
}

function consumeAlchemyIngredients(
    recipe,
    quantity = 1
) {
    const safeQuantity =
        Math.max(
            1,
            Math.floor(quantity || 1)
        );

    if (
        !hasAlchemyIngredients(
            recipe,
            safeQuantity
        )
    ) {
        return false;
    }

    recipe.ingredients.forEach(
        ingredient => {
            removeAlchemyIngredient(
                ingredient.itemId,
                ingredient.quantity *
                safeQuantity
            );
        }
    );

    return true;
}


function startAlchemyCrafting(
    recipeId,
    requestedQuantity = 1
) {
    ensureAlchemyState();

    const recipe =
        getAlchemyRecipe(recipeId);

    if (!recipe) {
        console.warn(
            "Nie znaleziono receptury:",
            recipeId
        );

        return;
    }

    if (!isAlchemyRecipeUnlocked(recipe)) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Ta receptura wymaga " +
                recipe.requiredAlchemyLevel +
                " poziomu alchemii.",
                "error"
            );
        }

        return;
    }

    const quantity =
        Math.max(
            1,
            Math.floor(
                Number(requestedQuantity) ||
                1
            )
        );

    if (
        !hasAlchemyIngredients(
            recipe,
            quantity
        )
    ) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Brakuje składników do dodania mikstur do kolejki.",
                "error"
            );
        }

        return;
    }

    const ingredientsConsumed =
        consumeAlchemyIngredients(
            recipe,
            quantity
        );

    if (!ingredientsConsumed) {
        return;
    }

    player.alchemy.queue.push({
        id: createAlchemyJobId(),
        recipeId: recipe.id,
        quantity: quantity,
        addedAt: Date.now(),
    });

    if (
        typeof addSystemLog ===
        "function"
    ) {
        addSystemLog(
            "🧪 Dodano do kolejki: " +
            recipe.name +
            " x" +
            quantity +
            ".",
            "alchemy"
        );
    }

    if (
        typeof showNotification ===
        "function"
    ) {
        showNotification(
            "Dodano do kolejki: " +
            recipe.name +
            " x" +
            quantity +
            ".",
            "success"
        );
    }

    startNextAlchemyJob();

    saveGame();

    if (
        typeof renderAlchemy ===
        "function"
    ) {
        renderAlchemy();
    }

    if (
        typeof renderInventory ===
        "function"
    ) {
        renderInventory();
    }
}
function scheduleAlchemyCompletion() {
    ensureAlchemyState();

    if (alchemyTimeoutId !== null) {
        clearTimeout(alchemyTimeoutId);
        alchemyTimeoutId = null;
    }

    if (
        !player.alchemy.isCrafting ||
        !player.alchemy.activeRecipeId
    ) {
        return;
    }

    const remainingMilliseconds =
        Math.max(
            0,
            player.alchemy.craftingFinishesAt -
            Date.now()
        );

    alchemyTimeoutId =
        setTimeout(() => {
            completeAlchemyCrafting();
        }, remainingMilliseconds);
}

function completeAlchemyCrafting(completedAtArg) {
    ensureAlchemyState();

    const completedAt =
        Number.isFinite(completedAtArg)
            ? completedAtArg
            : Date.now();

    if (!player.alchemy.isCrafting) {
        return;
    }

    const recipe =
        getAlchemyRecipe(
            player.alchemy.activeRecipeId
        );

    if (!recipe) {
        clearAlchemyCraftingState();
        startNextAlchemyJob();
        return;
    }

    const baseResultQuantity =
        Math.max(
            1,
            Math.floor(
                Number(
                    recipe.resultQuantity
                ) || 1
            )
        );

    const extraPotionChance =
        typeof getProfessionToolBonus ===
            "function"
            ? getProfessionToolBonus(
                "alchemyKit",
                "extraPotionChancePercent"
            )
            : 0;

    const didCreateExtraPotion =
        Math.random() * 100 <
        Math.max(
            0,
            Number(
                extraPotionChance
            ) || 0
        ) + (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("alchemy", "extraPotionChancePercent") : 0);

    const resultQuantity =
        baseResultQuantity +
        (
            didCreateExtraPotion
                ? 1
                : 0
        );

    addItemToInventory(
        recipe.resultItemId,
        resultQuantity
    );

    /* Drzewko alchemii: szansa na odzyskanie składników użytych do tej mikstury. */
    if (
        Array.isArray(recipe.ingredients) &&
        Math.random() * 100 < (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("alchemy", "ingredientSaveChancePercent") : 0)
    ) {
        recipe.ingredients.forEach(ingredient => {
            addItemToInventory(
                ingredient.itemId,
                Math.max(1, Math.floor(Number(ingredient.quantity) || 1))
            );
        });
    }

    const gainedExp =
        getAlchemyRecipeExp(recipe);

    addAlchemyExp(gainedExp);
    recordAlchemyCraftingProgress(1);

    player.alchemy.activeCompletedQuantity++;

    if (alchemyBatchCollector) {
        alchemyBatchCollector.brews++;
        alchemyBatchCollector.exp += gainedExp;
        alchemyBatchCollector.lastRecipe = recipe;
        alchemyBatchCollector.lastCompletedAt = completedAt;
        alchemyBatchCollector.items.set(
            recipe.resultItemId,
            (alchemyBatchCollector.items.get(recipe.resultItemId) || 0) +
            resultQuantity
        );
    }

    player.alchemy.lastResult = {
        time: Date.now(),
        recipeId: recipe.id,
        resultItemId:
            recipe.resultItemId,
        resultQuantity:
            resultQuantity,
        alchemyExp: gainedExp,
        isToolBonus:
            didCreateExtraPotion
    };

    const resultItem =
        items[recipe.resultItemId];

    if (
        !alchemyBatchMode &&
        typeof addSystemLog ===
        "function"
    ) {
        addSystemLog(
            "🧪 Uwarzono: " +
            (
                resultItem?.name ||
                recipe.name
            ) +
            " x" +
            resultQuantity +
            ". +" +
            gainedExp +
            " EXP alchemii." +
            (
                didCreateExtraPotion
                    ? " ⚗️ Zestaw alchemika stworzył dodatkową miksturę!"
                    : ""
            ),
            "alchemy"
        );
    }

    const totalQuantity =
        Math.max(
            1,
            Math.floor(
                Number(
                    player.alchemy.craftingQuantity
                ) || 1
            )
        );

    const completedQuantity =
        Math.max(
            0,
            Math.floor(
                Number(
                    player.alchemy.activeCompletedQuantity
                ) || 0
            )
        );

    const hasMoreInStack =
        completedQuantity < totalQuantity;

    if (hasMoreInStack) {
        const now = completedAt;

        player.alchemy.craftingStartedAt =
            now;
        player.alchemy.craftingFinishesAt =
            now +
            player.alchemy.craftingDurationMs;

        if (alchemyBatchMode) {
            return;
        }

        scheduleAlchemyCompletion();
        startAlchemyUiUpdates();

        saveGame();

        if (
            typeof renderInventory ===
            "function"
        ) {
            renderInventory();
        }

        if (
            typeof renderAlchemy ===
            "function"
        ) {
            renderAlchemy();
        }

        return;
    }

    if (
        !alchemyBatchMode &&
        typeof showNotification ===
        "function"
    ) {
        showNotification(
            "Ukończono warzenie: " +
            (
                resultItem?.name ||
                recipe.name
            ) +
            " x" +
            totalQuantity +
            ".",
            "success"
        );
    }

    /* Licznik rośnie dokładnie raz na ukończoną sztukę (wyżej). */
    const stackFinished =
        player.alchemy.activeCompletedQuantity >=
        player.alchemy.craftingQuantity;

    if (stackFinished) {
        clearAlchemyCraftingState();
    } else {
        const durationMilliseconds =
            getAlchemyRecipeDurationMs(recipe);

        const now = completedAt;

        player.alchemy.craftingStartedAt = now;
        player.alchemy.craftingDurationMs =
            durationMilliseconds;
        player.alchemy.craftingFinishesAt =
            now + durationMilliseconds;

        scheduleAlchemyCompletion();
        startAlchemyUiUpdates();
    }

    if (!alchemyBatchMode) {
        saveGame();

        if (typeof renderInventory === "function") {
            renderInventory();
        }

        if (typeof renderAlchemy === "function") {
            renderAlchemy();
        }
    }

    if (stackFinished) {
        startNextAlchemyJob(completedAt);
    }
}

function clearAlchemyCraftingState() {
    if (alchemyTimeoutId !== null) {
        clearTimeout(alchemyTimeoutId);
        alchemyTimeoutId = null;
    }

    stopAlchemyUiUpdates();

    player.alchemy.isCrafting = false;
    player.alchemy.activeJobId = null;
    player.alchemy.activeRecipeId = null;
    player.alchemy.craftingQuantity = 1;
    player.alchemy.activeCompletedQuantity = 0;
    player.alchemy.activeCompletedQuantity = 0;
    player.alchemy.craftingStartedAt = 0;
    player.alchemy.craftingDurationMs = 0;
    player.alchemy.craftingFinishesAt = 0;
}


/*
 * Wspólne nadrabianie kolejki alchemii do wskazanego czasu.
 * Kończy każdą miksturę, na którą wystarczył czas: obsługuje serie
 * (craftingQuantity > 1, activeCompletedQuantity) i przechodzi przez kolejne
 * zlecenia z player.alchemy.queue. Każda mikstura liczy się od końca
 * poprzedniej, więc częściowo ukończona seria zostaje aktywna z prawidłowym
 * craftingFinishesAt. Nie zapisuje gry, nie renderuje i nie pokazuje powiadomień.
 *
 * Zwraca: { brews, exp, items: [{itemId, quantity}], lastRecipe,
 *           lastCompletedAt, remainingPotions, levelBefore, levelAfter }
 */
function advanceAlchemyQueueTo(targetTime, options = {}) {
    ensureAlchemyState();

    const target = Number(targetTime) || Date.now();

    const result = {
        brews: 0,
        exp: 0,
        items: [],
        lastRecipe: null,
        lastCompletedAt: 0,
        remainingPotions: 0,
        levelBefore: player.alchemy.level,
        levelAfter: player.alchemy.level
    };

    const previousBatchMode = alchemyBatchMode;
    const previousCollector = alchemyBatchCollector;
    const collector = {
        brews: 0,
        exp: 0,
        items: new Map(),
        lastRecipe: null,
        lastCompletedAt: 0
    };

    alchemyBatchMode = true;
    alchemyBatchCollector = collector;

    try {
        if (
            !player.alchemy.isCrafting &&
            player.alchemy.queue.length > 0
        ) {
            startNextAlchemyJob(
                Number.isFinite(options.fallbackStartedAt)
                    ? options.fallbackStartedAt
                    : target
            );
        }

        if (
            player.alchemy.isCrafting &&
            getAlchemyRecipe(player.alchemy.activeRecipeId) &&
            !(Number(player.alchemy.craftingFinishesAt) > 0)
        ) {
            const startedAt =
                Number(player.alchemy.craftingStartedAt) > 0
                    ? Number(player.alchemy.craftingStartedAt)
                    : Number.isFinite(options.fallbackStartedAt)
                        ? options.fallbackStartedAt
                        : target;

            player.alchemy.craftingStartedAt = startedAt;
            player.alchemy.craftingFinishesAt =
                startedAt +
                Math.max(
                    1000,
                    Number(player.alchemy.craftingDurationMs) ||
                    getAlchemyRecipeDurationMs(
                        getAlchemyRecipe(player.alchemy.activeRecipeId)
                    )
                );
        }

        let guard = 0;

        while (
            player.alchemy.isCrafting &&
            player.alchemy.craftingFinishesAt <= target &&
            guard < 200000
        ) {
            guard++;

            completeAlchemyCrafting(player.alchemy.craftingFinishesAt);
        }
    } finally {
        alchemyBatchMode = previousBatchMode;
        alchemyBatchCollector = previousCollector;
    }

    result.brews = collector.brews;
    result.exp = collector.exp;
    result.lastRecipe = collector.lastRecipe;
    result.lastCompletedAt = collector.lastCompletedAt;
    result.items = Array.from(collector.items.entries()).map(
        ([itemId, quantity]) => ({ itemId, quantity })
    );
    result.levelAfter = player.alchemy.level;

    if (player.alchemy.isCrafting) {
        result.remainingPotions += Math.max(
            0,
            player.alchemy.craftingQuantity -
            player.alchemy.activeCompletedQuantity
        );
    }

    player.alchemy.queue.forEach((job) => {
        result.remainingPotions += Math.max(
            0,
            Math.floor(Number(job.quantity) || 1) -
            Math.floor(Number(job.completedQuantity) || 0)
        );
    });

    return result;
}

/*
 * Nadrabia warzenie za czas, gdy karta była uśpiona (bez przeładowania strony).
 * Korzysta ze wspólnej advanceAlchemyQueueTo.
 */
function catchUpAlchemyCrafting() {
    ensureAlchemyState();

    const result = advanceAlchemyQueueTo(Date.now());

    if (result.brews > 0) {
        const summary = result.items
            .map((entry) => {
                return (items[entry.itemId]?.name || entry.itemId) + " x" + entry.quantity;
            })
            .join(", ");

        if (typeof addSystemLog === "function") {
            addSystemLog(
                "🧪 Podczas nieobecności uwarzono: " + summary + ".",
                "alchemy",
            );
        }

        if (typeof showNotification === "function") {
            showNotification(
                "Podczas nieobecności uwarzono: " + summary + ".",
                "success",
            );
        }
    }

    if (player.alchemy.isCrafting) {
        scheduleAlchemyCompletion();
        startAlchemyUiUpdates();
    } else {
        stopAlchemyUiUpdates();
    }

    saveGame();

    if (typeof renderInventory === "function") {
        renderInventory();
    }

    if (typeof renderAlchemy === "function") {
        renderAlchemy();
    }

    return result;
}

function resumeAlchemyCrafting() {
    ensureAlchemyState();

    if (player.alchemy.isCrafting) {
        const activeRecipe =
            getAlchemyRecipe(
                player.alchemy.activeRecipeId
            );

        if (!activeRecipe) {
            clearAlchemyCraftingState();
            startNextAlchemyJob();

            if (
                typeof renderAlchemy ===
                "function"
            ) {
                renderAlchemy();
            }

            return;
        }

        if (
            player.alchemy
                .craftingFinishesAt <=
            Date.now()
        ) {
            catchUpAlchemyCrafting();
            return;
        }

        startAlchemyUiUpdates();
        scheduleAlchemyCompletion();

        if (
            typeof renderAlchemy ===
            "function"
        ) {
            renderAlchemy();
        }

        return;
    }

    if (
        Array.isArray(
            player.alchemy.queue
        ) &&
        player.alchemy.queue.length > 0
    ) {
        startNextAlchemyJob();
    }

    if (
        typeof renderAlchemy ===
        "function"
    ) {
        renderAlchemy();
    }
}

function getAlchemyRecipeExp(recipe) {
    if (!recipe) {
        return 0;
    }

    const customExp = Math.floor(Number(recipe.alchemyExp) || 0);

    if (customExp > 0) {
        return customExp;
    }

    const durationSeconds =
        Math.max(
            1,
            Math.floor(
                Number(
                    recipe
                        .craftingDurationSeconds
                ) || 1
            )
        );

    return durationSeconds;
}

function addAlchemyExp(amount) {
    amount = scaleProfessionExpForProfession(amount, "alchemy");
    /* Drzewko alchemii: premia do EXP alchemii. */
    amount *= 1 + (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("alchemy", "expPercent") : 0) / 100;
    ensureAlchemyState();

    const gainedExp =
        Math.max(
            0,
            Math.floor(amount || 0)
        );

    if (gainedExp <= 0) {
        return;
    }

    player.alchemy.exp += gainedExp;

    while (
        player.alchemy.exp >=
        player.alchemy.expToNextLevel
    ) {
        player.alchemy.exp -=
            player.alchemy.expToNextLevel;

        player.alchemy.level++;

        player.alchemy.expToNextLevel =
            getAlchemyExpToNextLevel(
                player.alchemy.level
            );

        if (
            typeof addSystemLog ===
            "function"
        ) {
            addSystemLog(
                "⬆️ Osiągnięto " +
                player.alchemy.level +
                " poziom alchemii.",
                "alchemy-level"
            );
        }

        if (
            !alchemyBatchMode &&
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Poziom alchemii: " +
                player.alchemy.level +
                "!",
                "success"
            );
        }
    }
}

function getAlchemyCraftingProgressPercent() {
    ensureAlchemyState();

    if (
        !player.alchemy.isCrafting ||
        !player.alchemy.craftingStartedAt ||
        !player.alchemy.craftingDurationMs
    ) {
        return 0;
    }

    const elapsed =
        Date.now() -
        player.alchemy.craftingStartedAt;

    return Math.max(
        0,
        Math.min(
            100,
            elapsed /
            player.alchemy
                .craftingDurationMs *
            100
        )
    );
}

function getAlchemyRecipeDurationMs(
    recipe
) {
    if (!recipe) {
        return 0;
    }

    // Wersja 0.5.129: podstawowy czas warzenia skrócony o 50%.
    const baseDurationMilliseconds =
        Math.max(
            1000,
            (
                Number(
                    recipe
                        .craftingDurationSeconds
                ) || 60
            ) *
            500
        );

    const alchemySpeedBonus =
        typeof getProfessionToolBonus ===
            "function"
            ? getProfessionToolBonus(
                "alchemyKit",
                "alchemySpeedPercent"
            )
            : 0;

    const safeAlchemySpeedBonus =
        Math.max(
            0,
            Number(
                alchemySpeedBonus
            ) || 0
        );

    const potionAlchemySpeedBonus =
        typeof getActivePotionEffectValue ===
            "function"
            ? Math.max(
                0,
                Number(
                    getActivePotionEffectValue(
                        "alchemy_speed"
                    )
                ) || 0
            )
            : 0;

    const speedMultiplier =
        1 +
        (
            safeAlchemySpeedBonus +
            potionAlchemySpeedBonus +
            (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("alchemy", "speedPercent") : 0) +
            (typeof getSettlementBonus === "function" ? getSettlementBonus("productionSpeedPercent") : 0)
        ) /
        100;

    return Math.max(
        1000,
        Math.round(
            baseDurationMilliseconds /
            speedMultiplier
        )
    );
}

function getAlchemyTimeRemainingSeconds() {
    ensureAlchemyState();

    if (!player.alchemy.isCrafting) {
        return 0;
    }

    return Math.max(
        0,
        Math.ceil(
            (
                player.alchemy
                    .craftingFinishesAt -
                Date.now()
            ) / 1000
        )
    );
}

function getAlchemyTotalQueueRemainingSeconds() {
    ensureAlchemyState();

    let totalRemainingMilliseconds = 0;

    if (
        player.alchemy.isCrafting &&
        player.alchemy
            .craftingFinishesAt >
        0
    ) {
        totalRemainingMilliseconds +=
            Math.max(
                0,
                player.alchemy
                    .craftingFinishesAt -
                Date.now()
            );

        const activeTotal =
            Math.max(
                1,
                Math.floor(
                    Number(
                        player.alchemy.craftingQuantity
                    ) || 1
                )
            );

        const activeCompleted =
            Math.max(
                0,
                Math.floor(
                    Number(
                        player.alchemy.activeCompletedQuantity
                    ) || 0
                )
            );

        const remainingAfterCurrent =
            Math.max(
                0,
                activeTotal -
                activeCompleted -
                1
            );

        totalRemainingMilliseconds +=
            remainingAfterCurrent *
            player.alchemy.craftingDurationMs;
    }

    /*
     * Pełny czas wszystkich mikstur,
     * które dopiero czekają.
     */
    if (
        Array.isArray(
            player.alchemy.queue
        )
    ) {
        player.alchemy.queue.forEach(
            job => {
                const recipe =
                    getAlchemyRecipe(
                        job.recipeId
                    );

                if (!recipe) {
                    return;
                }

                const jobQuantity =
                    Math.max(
                        1,
                        Math.floor(
                            Number(job.quantity) || 1
                        )
                    );

                totalRemainingMilliseconds +=
                    getAlchemyRecipeDurationMs(
                        recipe
                    ) * jobQuantity;
            }
        );
    }

    return Math.max(
        0,
        Math.ceil(
            totalRemainingMilliseconds /
            1000
        )
    );
}

function getMaxCraftableAlchemyQuantity(
    recipe
) {
    if (
        !recipe ||
        !Array.isArray(recipe.ingredients) ||
        recipe.ingredients.length === 0
    ) {
        return 0;
    }

    const possibleQuantities =
        recipe.ingredients.map(
            ingredient => {
                const ownedQuantity =
                    getInventoryItemQuantity(
                        ingredient.itemId
                    );

                return Math.floor(
                    ownedQuantity /
                    ingredient.quantity
                );
            }
        );

    return Math.max(
        0,
        Math.min(
            ...possibleQuantities
        )
    );
}

function createAlchemyJobId() {
    return (
        "alchemy_job_" +
        Date.now() +
        "_" +
        Math.random()
            .toString(36)
            .slice(2, 9)
    );
}

function startNextAlchemyJob(startedAtArg) {
    ensureAlchemyState();

    if (player.alchemy.isCrafting) {
        return;
    }

    if (player.alchemy.queue.length === 0) {
        return;
    }

    const nextJob =
        player.alchemy.queue.shift();

    const jobQuantity = Math.max(
        1,
        Math.floor(
            Number(nextJob.quantity) || 1,
        ),
    );

    const recipe =
        getAlchemyRecipe(
            nextJob.recipeId
        );

    if (!recipe) {
        startNextAlchemyJob(startedAtArg);
        return;
    }

    const durationMilliseconds =
        getAlchemyRecipeDurationMs(
            recipe
        );

    const now =
        Number.isFinite(startedAtArg)
            ? startedAtArg
            : Date.now();

    player.alchemy.isCrafting = true;

    player.alchemy.activeJobId =
        nextJob.id;

    player.alchemy.activeRecipeId =
        recipe.id;

    player.alchemy.craftingQuantity =
        jobQuantity;

    player.alchemy.activeCompletedQuantity = 0;

    player.alchemy.craftingQuantity =
        Math.max(
            1,
            Math.floor(
                Number(nextJob.quantity) || 1
            )
        );

    player.alchemy.activeCompletedQuantity =
        Math.max(
            0,
            Math.floor(
                Number(nextJob.completedQuantity) || 0
            )
        );

    player.alchemy.craftingStartedAt =
        now;

    player.alchemy.craftingDurationMs =
        durationMilliseconds;

    player.alchemy.craftingFinishesAt =
        now + durationMilliseconds;

    scheduleAlchemyCompletion();
    startAlchemyUiUpdates();

    if (alchemyBatchMode) {
        return;
    }

    saveGame();

    if (
        typeof renderAlchemy ===
        "function"
    ) {
        renderAlchemy();
    }
}

function refundAlchemyIngredients(
    recipe,
    quantity = 1
) {
    if (
        !recipe ||
        !Array.isArray(recipe.ingredients)
    ) {
        return;
    }

    recipe.ingredients.forEach(
        ingredient => {
            addItemToInventory(
                ingredient.itemId,
                ingredient.quantity *
                quantity
            );
        }
    );
}

function cancelActiveAlchemyJob(
    writeLog = true
) {
    ensureAlchemyState();

    if (
        !player.alchemy.isCrafting ||
        !player.alchemy.activeRecipeId
    ) {
        return false;
    }

    const activeRecipe =
        getAlchemyRecipe(
            player.alchemy.activeRecipeId
        );

    /*
        Zwracamy składniki tylko aktualnie
        warzonej mikstury.
    */
    if (activeRecipe) {
        const remainingQuantity =
            Math.max(
                1,
                Math.floor(
                    Number(
                        player.alchemy.craftingQuantity
                    ) || 1
                ) -
                Math.max(
                    0,
                    Math.floor(
                        Number(
                            player.alchemy.activeCompletedQuantity
                        ) || 0
                    )
                )
            );

        refundAlchemyIngredients(
            activeRecipe,
            remainingQuantity
        );
    }


    clearAlchemyCraftingState();

    if (
        writeLog &&
        typeof addSystemLog === "function"
    ) {
        addSystemLog(
            "↩️ Anulowano aktualne warzenie: " +
            (
                activeRecipe?.name ||
                "nieznana mikstura"
            ) +
            ". Składniki zostały zwrócone.",
            "alchemy"
        );
    }

    if (
        writeLog &&
        typeof showNotification ===
        "function"
    ) {
        showNotification(
            "Anulowano aktualną miksturę. Składniki wróciły do plecaka.",
            "success"
        );
    }

    /*
        Uruchamiamy następną miksturę,
        jeżeli jakaś czeka w kolejce.
    */
    startNextAlchemyJob();

    saveGame();

    if (
        typeof renderAlchemy ===
        "function"
    ) {
        renderAlchemy();
    }

    if (
        typeof renderInventory ===
        "function"
    ) {
        renderInventory();
    }

    return true;
}

function refundAllAlchemyIngredients() {
    ensureAlchemyState();

    let refundedPotionsCount = 0;

    /*
        Aktywna mikstura została już wyjęta
        z kolejki przez startNextAlchemyJob().
    */
    if (
        player.alchemy.isCrafting &&
        player.alchemy.activeRecipeId
    ) {
        const activeRecipe =
            getAlchemyRecipe(
                player.alchemy.activeRecipeId
            );

        if (activeRecipe) {
            const remainingQuantity =
                Math.max(
                    0,
                    Math.floor(
                        Number(
                            player.alchemy.craftingQuantity
                        ) || 1
                    ) -
                    Math.max(
                        0,
                        Math.floor(
                            Number(
                                player.alchemy.activeCompletedQuantity
                            ) || 0
                        )
                    )
                );

            if (remainingQuantity > 0) {
                refundAlchemyIngredients(
                    activeRecipe,
                    remainingQuantity
                );

                refundedPotionsCount +=
                    remainingQuantity;
            }
        }
    }

    /*
        Zwracamy składniki wszystkich mikstur,
        które nadal oczekują w kolejce.
    */
    player.alchemy.queue.forEach(job => {
        const recipe =
            getAlchemyRecipe(
                job.recipeId
            );

        if (!recipe) {
            return;
        }

        const jobQuantity =
            Math.max(
                1,
                Math.floor(
                    Number(job.quantity) || 1
                )
            );

        refundAlchemyIngredients(
            recipe,
            jobQuantity
        );

        refundedPotionsCount +=
            jobQuantity;
    });

    return refundedPotionsCount;
}

function cancelAlchemyActivity(
    writeLog = true
) {
    ensureAlchemyState();

    const hasActivePotion =
        player.alchemy.isCrafting;

    const hasQueuedPotions =
        player.alchemy.queue.length > 0;

    if (
        !hasActivePotion &&
        !hasQueuedPotions
    ) {
        return false;
    }

    const refundedPotionsCount =
        refundAllAlchemyIngredients();

    /*
        Zatrzymujemy timer aktywnej mikstury
        i czyścimy dane aktualnego warzenia.
    */
    clearAlchemyCraftingState();

    /*
        Usuwamy wszystkie oczekujące pozycje.
    */
    player.alchemy.queue = [];

    if (
        writeLog &&
        typeof addSystemLog === "function"
    ) {
        addSystemLog(
            "↩️ Anulowano alchemię. Zwrócono składniki za " +
            refundedPotionsCount +
            " mikstur.",
            "alchemy"
        );
    }

    if (
        writeLog &&
        typeof showNotification ===
        "function"
    ) {
        showNotification(
            "Alchemia została anulowana. Składniki wróciły do plecaka.",
            "success"
        );
    }

    saveGame();

    if (
        typeof renderAlchemy ===
        "function"
    ) {
        renderAlchemy();
    }

    if (
        typeof renderInventory ===
        "function"
    ) {
        renderInventory();
    }

    return true;
}

function moveAlchemyQueueJob(
    jobId,
    targetIndex,
) {
    ensureAlchemyState();

    const queue = player.alchemy.queue;

    const sourceIndex = queue.findIndex(
        (job) => {
            return job.id === jobId;
        },
    );

    if (sourceIndex === -1) {
        return false;
    }

    const safeTargetIndex = Math.max(
        0,
        Math.min(
            queue.length - 1,
            Math.floor(Number(targetIndex)),
        ),
    );

    if (sourceIndex === safeTargetIndex) {
        return false;
    }

    const movedJobs = queue.splice(
        sourceIndex,
        1,
    );

    const movedJob = movedJobs[0];

    queue.splice(
        safeTargetIndex,
        0,
        movedJob,
    );

    saveGame();

    return true;
}

function removeAlchemyQueueItem(jobId) {
    ensureAlchemyState();

    const jobIndex =
        player.alchemy.queue.findIndex(
            job => job.id === jobId
        );

    if (jobIndex === -1) {
        return;
    }

    const removedJob =
        player.alchemy.queue[
        jobIndex
        ];

    const recipe =
        getAlchemyRecipe(
            removedJob.recipeId
        );

    player.alchemy.queue.splice(
        jobIndex,
        1
    );

    if (recipe) {
        refundAlchemyIngredients(
            recipe,
            Math.max(
                1,
                Math.floor(
                    Number(removedJob.quantity) || 1
                )
            )
        );
    }

    if (
        typeof addSystemLog ===
        "function"
    ) {
        addSystemLog(
            "↩️ Usunięto z kolejki: " +
            (
                recipe?.name ||
                removedJob.recipeId
            ) +
            ". Składniki zostały zwrócone.",
            "alchemy"
        );
    }

    if (
        typeof showNotification ===
        "function"
    ) {
        showNotification(
            "Usunięto pozycję z kolejki alchemii.",
            "success"
        );
    }

    saveGame();

    if (
        typeof renderAlchemy ===
        "function"
    ) {
        renderAlchemy();
    }

    if (
        typeof renderInventory ===
        "function"
    ) {
        renderInventory();
    }
}

/*
 * Telefon usypia liczniki po zablokowaniu ekranu lub zmianie karty.
 * Po powrocie nadrabiamy warzenie za cały ten czas.
 */
document.addEventListener("visibilitychange", () => {
    if (
        document.visibilityState === "visible" &&
        typeof player !== "undefined" &&
        player.alchemy &&
        player.alchemy.isCrafting &&
        player.alchemy.craftingFinishesAt <= Date.now()
    ) {
        catchUpAlchemyCrafting();
    }
});
