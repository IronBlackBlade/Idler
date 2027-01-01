function getCookingExpToNextLevel(level) {
    const normalizedLevel = Math.max(1, Math.floor(Number(level) || 1));
    const levelIndex = normalizedLevel - 1;

    return Math.floor(
        (120 +
            levelIndex * 70 +
            Math.pow(levelIndex, 1.45) * 28) *
            getProfessionRequirementScale(normalizedLevel, 10.72)
    );
}

function getDefaultCookingStatistics() {
    return {
        totalMealsCooked: 0,
        mealsByItem: {},
        recipesById: {}
    };
}

function getTavernReputationToNextLevel(level) {
    const normalizedLevel = Math.max(1, Math.floor(Number(level) || 1));
    return 5 + (normalizedLevel - 1) * 2;
}

function getDefaultCookingTavernState() {
    return {
        level: 1,
        reputation: 0,
        reputationToNextLevel: getTavernReputationToNextLevel(1),
        completedOrders: 0,
        totalGoldEarned: 0,
        nextOrderSequence: 1,
        activeOrders: []
    };
}

function getDefaultCookingState() {
    return {
        level: 1,
        exp: 0,
        expToNextLevel: getCookingExpToNextLevel(1),
        statistics: getDefaultCookingStatistics(),
        lastResult: null,
        queue: [],
        activeStartedAt: 0
    };
}

function ensureCookingState() {
    if (!player.cooking || typeof player.cooking !== "object") {
        player.cooking = getDefaultCookingState();
    }

    player.cooking.level = Math.max(
        1,
        Math.floor(Number(player.cooking.level) || 1)
    );
    player.cooking.exp = Math.max(0, Number(player.cooking.exp) || 0);
    player.cooking.expToNextLevel = getCookingExpToNextLevel(
        player.cooking.level
    );

    while (
        player.cooking.exp >=
        player.cooking.expToNextLevel
    ) {
        player.cooking.exp -=
            player.cooking.expToNextLevel;
        player.cooking.level += 1;
        player.cooking.expToNextLevel =
            getCookingExpToNextLevel(
                player.cooking.level
            );
    }

    if (
        !player.cooking.statistics ||
        typeof player.cooking.statistics !== "object"
    ) {
        player.cooking.statistics = getDefaultCookingStatistics();
    }

    const statistics = player.cooking.statistics;
    statistics.totalMealsCooked = Math.max(
        0,
        Math.floor(Number(statistics.totalMealsCooked) || 0)
    );

    if (!statistics.mealsByItem || typeof statistics.mealsByItem !== "object") {
        statistics.mealsByItem = {};
    }

    if (!statistics.recipesById || typeof statistics.recipesById !== "object") {
        statistics.recipesById = {};
    }

    if (!Array.isArray(player.cooking.queue)) {
        player.cooking.queue = [];
    }

    player.cooking.queue = player.cooking.queue.filter(job => {
        return job && typeof job.recipeId === "string" &&
            Math.floor(Number(job.quantity) || 0) > 0;
    });
    player.cooking.activeStartedAt = player.cooking.queue.length > 0
        ? Math.max(0, Number(player.cooking.activeStartedAt) || 0)
        : 0;

    ensureCookingTavernState();
}

function getRandomInteger(minimum, maximum) {
    const safeMinimum = Math.floor(Number(minimum) || 0);
    const safeMaximum = Math.max(
        safeMinimum,
        Math.floor(Number(maximum) || safeMinimum)
    );

    return safeMinimum + Math.floor(
        Math.random() * (safeMaximum - safeMinimum + 1)
    );
}

function getAvailableTavernOrderTemplates() {
    const tavern = getTavernKitchen();

    return tavernOrderTemplates.filter(template => {
        return (
            player.cooking.level >= template.requiredCookingLevel &&
            tavern.level >= template.requiredTavernLevel
        );
    });
}

/* Goście zamawiają tylko z kilku najlepszych odblokowanych zamówień – im lepsze, tym częściej. */
const TAVERN_ORDER_POOL_SIZE = 6;
/* Za każdy poziom Karczmy ponad wymagany: +10% potraw w zamówieniu, najwyżej +50%. */
const TAVERN_ORDER_GROWTH_PER_LEVEL = 0.1;
const TAVERN_ORDER_GROWTH_MAX = 0.5;

function getTavernOrderTemplateValue(template) {
    return template.requirements.reduce((total, requirement) => {
        const itemValue = Math.max(1, Number(items[requirement.itemId]?.value) || 1);
        const average = (requirement.minQuantity + requirement.maxQuantity) / 2;
        return total + itemValue * average;
    }, 0) * template.goldMultiplier;
}

/* Od najtańszego do najlepszego; najstarsze wypadają z puli. */
function getTavernOrderPool() {
    return getAvailableTavernOrderTemplates()
        .sort((a, b) => getTavernOrderTemplateValue(a) - getTavernOrderTemplateValue(b))
        .slice(-TAVERN_ORDER_POOL_SIZE);
}

function pickTavernOrderTemplate(pool) {
    const totalWeight = pool.reduce((total, template, index) => total + index + 1, 0);
    let roll = Math.random() * totalWeight;

    for (let index = 0; index < pool.length; index++) {
        roll -= index + 1;
        if (roll < 0) return pool[index];
    }

    return pool[pool.length - 1];
}

function getTavernOrderQuantityMultiplier(template, tavernLevel) {
    const levelsAbove = Math.max(0, tavernLevel - template.requiredTavernLevel);
    return 1 + Math.min(TAVERN_ORDER_GROWTH_MAX, levelsAbove * TAVERN_ORDER_GROWTH_PER_LEVEL);
}

function generateTavernOrder(excludedTemplateIds = []) {
    const availableTemplates = getTavernOrderPool();

    if (availableTemplates.length === 0) {
        return null;
    }

    const preferredTemplates = availableTemplates.filter(template => {
        return !excludedTemplateIds.includes(template.id);
    });
    const templatePool = preferredTemplates.length > 0
        ? preferredTemplates
        : availableTemplates;
    const template = pickTavernOrderTemplate(templatePool);
    const quantityMultiplier = getTavernOrderQuantityMultiplier(
        template,
        getTavernKitchen().level
    );
    const requirements = template.requirements.map(requirement => {
        return {
            itemId: requirement.itemId,
            quantity: Math.round(getRandomInteger(
                requirement.minQuantity,
                requirement.maxQuantity
            ) * quantityMultiplier)
        };
    });
    const mealValue = requirements.reduce((total, requirement) => {
        const itemValue = Math.max(
            1,
            Number(items[requirement.itemId]?.value) || 1
        );
        return total + itemValue * requirement.quantity;
    }, 0);
    const tavern = getTavernKitchen();
    const goldReward = scaleGoldReward(Math.max(
        50,
        Math.round(
            (
                mealValue * template.goldMultiplier +
                tavern.level * 20
            ) /
            10
        ) * 10
    ));
    const order = {
        id: "tavern_order_" + tavern.nextOrderSequence,
        templateId: template.id,
        name: template.name,
        description: template.description,
        icon: template.icon,
        requirements,
        goldReward,
        reputationReward: template.reputationReward,
        createdAt: Date.now()
    };

    tavern.nextOrderSequence += 1;
    return order;
}

/* Dane zamówień gości i renomy żyją w player.tavern.kitchen (migracja ze starego getTavernKitchen() w ensureTavernState). */
function getTavernKitchen() {
    ensureTavernState();
    return player.tavern.kitchen;
}

function ensureCookingTavernState() {
    const tavern = getTavernKitchen();
    tavern.level = Math.max(1, Math.floor(Number(tavern.level) || 1));
    tavern.reputation = Math.max(0, Math.floor(Number(tavern.reputation) || 0));
    tavern.reputationToNextLevel = getTavernReputationToNextLevel(
        tavern.level
    );
    tavern.completedOrders = Math.max(
        0,
        Math.floor(Number(tavern.completedOrders) || 0)
    );
    tavern.totalGoldEarned = Math.max(
        0,
        Math.floor(Number(tavern.totalGoldEarned) || 0)
    );
    tavern.nextOrderSequence = Math.max(
        1,
        Math.floor(Number(tavern.nextOrderSequence) || 1)
    );

    if (!Array.isArray(tavern.activeOrders)) {
        tavern.activeOrders = [];
    }

    tavern.activeOrders = tavern.activeOrders
        .filter(order => {
            return (
                order &&
                order.id &&
                getTavernOrderTemplate(order.templateId) &&
                Array.isArray(order.requirements)
            );
        })
        .slice(0, 3);

    while (tavern.activeOrders.length < 3) {
        const order = generateTavernOrder(
            tavern.activeOrders.map(activeOrder => activeOrder.templateId)
        );

        if (!order) break;
        tavern.activeOrders.push(order);
    }
}

function getTavernOrderProgress(order) {
    if (!order || !Array.isArray(order.requirements)) {
        return [];
    }

    return order.requirements.map(requirement => {
        const owned = getCookingIngredientQuantity(requirement.itemId);
        const required = Math.max(1, Number(requirement.quantity) || 1);

        return {
            ...requirement,
            owned,
            required,
            hasEnough: owned >= required
        };
    });
}

function canCompleteTavernOrder(orderId) {
    ensureCookingState();

    const order = getTavernKitchen().activeOrders.find(activeOrder => {
        return activeOrder.id === orderId;
    });

    return Boolean(
        order &&
        getTavernOrderProgress(order).every(requirement => {
            return requirement.hasEnough;
        })
    );
}

function addTavernReputation(amount) {
    const tavern = getTavernKitchen();
    tavern.reputation += Math.max(0, Math.floor(Number(amount) || 0));
    let levelsGained = 0;

    while (tavern.reputation >= tavern.reputationToNextLevel) {
        tavern.reputation -= tavern.reputationToNextLevel;
        tavern.level += 1;
        tavern.reputationToNextLevel = getTavernReputationToNextLevel(
            tavern.level
        );
        levelsGained += 1;
    }

    return levelsGained;
}

function rollTavernTip() {
    const tavernLevel = getTavernKitchen().level;
    const tipChance = Math.min(0.3, 0.14 + tavernLevel * 0.02);

    if (Math.random() >= tipChance) {
        return null;
    }

    const availableTips = tavernTipRewards.filter(tip => {
        return tavernLevel >= tip.requiredTavernLevel;
    });
    const totalWeight = availableTips.reduce((total, tip) => {
        return total + Math.max(0, Number(tip.weight) || 0);
    }, 0);
    let roll = Math.random() * totalWeight;
    let selectedTip = availableTips[availableTips.length - 1];

    for (const tip of availableTips) {
        roll -= tip.weight;
        if (roll <= 0) {
            selectedTip = tip;
            break;
        }
    }

    return {
        itemId: selectedTip.itemId,
        quantity: getRandomInteger(
            selectedTip.minQuantity,
            selectedTip.maxQuantity
        )
    };
}

function completeTavernOrder(orderId) {
    ensureCookingState();

    const tavern = getTavernKitchen();
    const orderIndex = tavern.activeOrders.findIndex(order => {
        return order.id === orderId;
    });
    const order = tavern.activeOrders[orderIndex];

    if (!order || !canCompleteTavernOrder(orderId)) {
        if (typeof showNotification === "function") {
            showNotification("Brakuje gotowych potraw do realizacji zamówienia.", "error");
        }
        return false;
    }

    order.requirements.forEach(requirement => {
        removeItemFromInventory(requirement.itemId, requirement.quantity);
    });

    // cooking.js — zamówienie
    const goldResult =
        grantGoldReward(order.goldReward);

    tavern.totalGoldEarned +=
        goldResult.totalGold;
    tavern.completedOrders += 1;

    if (
        typeof updateQuestMenuHighlight ===
        "function"
    ) {
        updateQuestMenuHighlight();
    }

    const levelsGained = addTavernReputation(order.reputationReward);
    const tip = rollTavernTip();

    if (tip) {
        addItemToInventory(tip.itemId, tip.quantity);
    }

    const excludedTemplateIds = tavern.activeOrders
        .filter((activeOrder, index) => index !== orderIndex)
        .map(activeOrder => activeOrder.templateId);
    tavern.activeOrders[orderIndex] = generateTavernOrder(
        excludedTemplateIds
    );

    const tipItem = tip ? items[tip.itemId] : null;
    const tipText = tip
        ? " Napiwek: " + (tipItem?.name || tip.itemId) + " x" + tip.quantity + "."
        : "";

    if (typeof addSystemLog === "function") {
        addSystemLog(
            "🍻 Zrealizowano zamówienie: " + order.name +
            ". +" + order.goldReward + " złota." + tipText,
            "cooking"
        );
    }

    if (typeof showNotification === "function") {
        showNotification(
            levelsGained > 0
                ? "Wzrosła renoma Karczmy! Poziom " + tavern.level + "."
                : "Zamówienie zrealizowane! +" + order.goldReward + " złota.",
            "success"
        );
    }

    saveGame();

    if (typeof renderCooking === "function") {
        renderCooking();
    }
    if (typeof renderInventory === "function") {
        renderInventory();
    }

    return true;
}

function openCookingScreen() {
    ensureCookingState();
    showScreen("screen-cooking");

    if (typeof renderCooking === "function") {
        renderCooking();
    }
}

function isCookingRecipeUnlocked(recipe) {
    ensureCookingState();

    return Boolean(
        recipe &&
        player.cooking.level >=
        Math.max(1, Number(recipe.requiredCookingLevel) || 1)
    );
}

function getCookingIngredientQuantity(itemId) {
    if (typeof getInventoryItemQuantity === "function") {
        return getInventoryItemQuantity(itemId);
    }

    const entry = Array.isArray(player.inventory)
        ? player.inventory.find(item => item.itemId === itemId)
        : null;

    return entry ? Math.max(0, Number(entry.quantity) || 0) : 0;
}

function getMaxCookableQuantity(recipe) {
    if (!recipe || !Array.isArray(recipe.ingredients)) {
        return 0;
    }

    return recipe.ingredients.reduce((maximum, ingredient) => {
        const needed = Math.max(1, Number(ingredient.quantity) || 1);
        const available = getCookingIngredientQuantity(ingredient.itemId);
        return Math.min(maximum, Math.floor(available / needed));
    }, Number.MAX_SAFE_INTEGER);
}

function getCookingRequestedQuantity(recipeId) {
    const input = document.getElementById("cooking-quantity-" + recipeId);

    return Math.min(
        9999,
        Math.max(1, Math.floor(Number(input?.value) || 1))
    );
}

function addCookingExp(amount) {
    amount = scaleProfessionExpForProfession(amount, "cooking");

    const cookingExpPotionBonus =
        typeof getActivePotionEffectValue === "function"
            ? Math.max(
                0,
                Number(getActivePotionEffectValue("cooking_exp")) || 0
            )
            : 0;

    if (cookingExpPotionBonus > 0) {
        amount = Math.floor(
            (Number(amount) || 0) * (1 + cookingExpPotionBonus / 100)
        );
    }
    ensureCookingState();
    player.cooking.exp += Math.max(0, Number(amount) || 0);

    let levelsGained = 0;

    while (player.cooking.exp >= player.cooking.expToNextLevel) {
        player.cooking.exp -= player.cooking.expToNextLevel;
        player.cooking.level += 1;
        player.cooking.expToNextLevel = getCookingExpToNextLevel(
            player.cooking.level
        );
        levelsGained += 1;
    }

    if (levelsGained > 0 && typeof showNotification === "function") {
        showNotification(
            "Nowy poziom gotowania: " + player.cooking.level + "!",
            "success"
        );
    }

    // Zwracamy faktycznie przyznaną wartość po globalnym skalowaniu i premiach.
    // Dzięki temu raport offline nie pokazuje surowego EXP receptury.
    return Math.max(0, Number(amount) || 0);
}

/*
 * Kolejka gotowania (jak w alchemii): składniki znikają przy dodaniu do kolejki,
 * a porcje powstają po kolei w czasie. Jedna porcja trwa od 30 s (przepisy
 * poz. 1) do 5 min (poz. 85+). Stan jest liczony z zegara (Date.now), więc
 * kolejka dalej działa po zamknięciu gry, a offline nadrabia ją menedżer offline.
 */
const COOKING_QUEUE_MAX_JOBS = 20;
const COOKING_MIN_PORTION_SECONDS = 30;
const COOKING_MAX_PORTION_SECONDS = 300;
const COOKING_MAX_TIMED_LEVEL = 85;

function getCookingPortionSeconds(recipe) {
    const level = Math.min(
        COOKING_MAX_TIMED_LEVEL,
        Math.max(1, Number(recipe?.requiredCookingLevel) || 1)
    );
    const ratio = (level - 1) / (COOKING_MAX_TIMED_LEVEL - 1);
    const seconds = COOKING_MIN_PORTION_SECONDS +
        ratio * (COOKING_MAX_PORTION_SECONDS - COOKING_MIN_PORTION_SECONDS);

    return Math.round(seconds / 5) * 5;
}

function getCookingPortionDurationMs(recipe) {
    const speedBonus = (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("cooking", "speedPercent") : 0) +
        (typeof getSettlementBonus === "function" ? getSettlementBonus("productionSpeedPercent") : 0);

    return Math.max(
        1000,
        Math.round(getCookingPortionSeconds(recipe) * 1000 / (1 + speedBonus / 100))
    );
}

function getCookingQueue() {
    ensureCookingState();
    return player.cooking.queue;
}

function createCookingJobId() {
    return "cook_" + Date.now().toString(36) + "_" +
        Math.floor(Math.random() * 1e6).toString(36);
}

function getCookingJobRemainingPortions(job) {
    return Math.max(
        0,
        Math.floor(Number(job?.quantity) || 0) -
        Math.floor(Number(job?.completed) || 0)
    );
}

function getCookingQueueRemainingMs(now = Date.now()) {
    const queue = getCookingQueue();
    let total = 0;

    queue.forEach((job, index) => {
        const recipe = getCookingRecipe(job.recipeId);
        const duration = getCookingPortionDurationMs(recipe);
        let portions = getCookingJobRemainingPortions(job);

        if (index === 0 && portions > 0) {
            const elapsed = Math.max(
                0,
                Math.min(duration, now - (Number(player.cooking.activeStartedAt) || now))
            );
            total += duration - elapsed;
            portions -= 1;
        }

        total += portions * duration;
    });

    return total;
}

/* Czas do końca jednego zlecenia (aktywne liczy już rozpoczętą porcję). */
function getCookingJobRemainingMs(job, isActive, now = Date.now()) {
    const duration = getCookingPortionDurationMs(getCookingRecipe(job.recipeId));
    let portions = getCookingJobRemainingPortions(job);
    let total = 0;

    if (isActive && portions > 0) {
        const elapsed = Math.max(
            0,
            Math.min(duration, now - (Number(player.cooking.activeStartedAt) || now))
        );
        total += duration - elapsed;
        portions -= 1;
    }

    return total + portions * duration;
}

function getCookingActiveProgressPercent(now = Date.now()) {
    const job = getCookingQueue()[0];

    if (!job) {
        return 0;
    }

    const duration = getCookingPortionDurationMs(getCookingRecipe(job.recipeId));
    const elapsed = now - (Number(player.cooking.activeStartedAt) || now);

    return Math.max(0, Math.min(100, elapsed / duration * 100));
}

/* Wynik jednej porcji: bonus przyborów (dodatkowa potrawa) i EXP. */
function getCookingToolBonuses() {
    const read = (group, key) => {
        return typeof getProfessionToolBonus === "function"
            ? Math.max(0, Number(getProfessionToolBonus(group, key)) || 0)
            : 0;
    };

    return {
        expPercent: read("cookingTools", "cookingExpPercent") + (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("cooking", "expPercent") : 0),
        extraMealChance: Math.min(100, read("cookingTools", "extraMealChancePercent") + (typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("cooking", "extraPotionChancePercent") : 0)),
        ingredientSaveChance: Math.min(100, typeof getProfessionSkillBonus === "function" ? getProfessionSkillBonus("cooking", "ingredientSaveChancePercent") : 0)
    };
}

/*
 * Kończy wszystkie porcje, na które wystarczył czas do `targetTime`.
 * Nie zapisuje gry i nie rysuje ekranu. Zwraca podsumowanie
 * { portions, meals, extra, exp, items:[{itemId, quantity}], remainingPortions,
 *   levelBefore, levelAfter, lastRecipe }.
 */
function advanceCookingQueueTo(targetTime) {
    ensureCookingState();

    const cooking = player.cooking;
    const target = Number(targetTime) || Date.now();
    const result = {
        portions: 0,
        meals: 0,
        extra: 0,
        exp: 0,
        items: [],
        remainingPortions: 0,
        levelBefore: cooking.level,
        levelAfter: cooking.level,
        lastRecipe: null
    };
    const totals = new Map();
    const savedIngredients = new Map();
    const statistics = cooking.statistics;
    const bonuses = getCookingToolBonuses();
    let guard = 0;

    while (cooking.queue.length > 0 && guard < 200000) {
        const job = cooking.queue[0];
        const recipe = getCookingRecipe(job.recipeId);

        if (!recipe || getCookingJobRemainingPortions(job) <= 0) {
            cooking.queue.shift();
            cooking.activeStartedAt = cooking.queue.length > 0
                ? (Number(cooking.activeStartedAt) || target)
                : 0;
            continue;
        }

        if (!(Number(cooking.activeStartedAt) > 0)) {
            cooking.activeStartedAt = target;
        }

        const finishesAt = cooking.activeStartedAt + getCookingPortionDurationMs(recipe);

        if (finishesAt > target) {
            break;
        }

        guard++;
        cooking.activeStartedAt = finishesAt;
        job.completed = (Number(job.completed) || 0) + 1;

        const extra = Math.random() * 100 < bonuses.extraMealChance ? 1 : 0;
        const meals = 1 + extra;
        const baseExp = Math.max(0, Number(recipe.cookingExp) || 0);

        /* Drzewko gotowania: szansa na odzyskanie składników użytych do porcji. */
        if (Math.random() * 100 < bonuses.ingredientSaveChance && Array.isArray(recipe.ingredients)) {
            recipe.ingredients.forEach(ingredient => {
                savedIngredients.set(
                    ingredient.itemId,
                    (savedIngredients.get(ingredient.itemId) || 0) + Math.max(1, Number(ingredient.quantity) || 1)
                );
            });
        }

        // Rozliczaj każdą ukończoną porcję osobno: potrawa i EXP
        // są przyznawane w tym samym kroku, w którym porcja kończy pracę.
        addItemToInventory(recipe.resultItemId, meals);
        const portionExp = Math.floor(baseExp * (1 + bonuses.expPercent / 100));
        const awardedExp = portionExp > 0 ? addCookingExp(portionExp) : 0;

        totals.set(recipe.resultItemId, (totals.get(recipe.resultItemId) || 0) + meals);
        result.portions += 1;
        result.meals += meals;
        result.extra += extra;
        result.exp += Math.max(0, Number(awardedExp) || 0);
        result.lastRecipe = recipe;

        statistics.totalMealsCooked += meals;
        statistics.mealsByItem[recipe.resultItemId] =
            (statistics.mealsByItem[recipe.resultItemId] || 0) + meals;
        statistics.recipesById[recipe.id] =
            (statistics.recipesById[recipe.id] || 0) + 1;

        if (getCookingJobRemainingPortions(job) <= 0) {
            cooking.queue.shift();

            if (cooking.queue.length === 0) {
                cooking.activeStartedAt = 0;
            }
        }
    }

    totals.forEach((quantity, itemId) => {
        // Przedmioty dodano już pojedynczo przy ukończeniu każdej porcji.
        result.items.push({ itemId, quantity });
    });

    savedIngredients.forEach((quantity, itemId) => {
        addItemToInventory(itemId, quantity);
    });

    if (result.lastRecipe) {
        cooking.lastResult = {
            recipeId: result.lastRecipe.id,
            itemId: result.lastRecipe.resultItemId,
            quantity: result.meals,
            baseQuantity: result.portions,
            extraQuantity: result.extra,
            cookingExp: result.exp,
            isToolBonus: result.extra > 0,
            cookedAt: target
        };
    }

    cooking.queue.forEach(job => {
        result.remainingPortions += getCookingJobRemainingPortions(job);
    });
    result.levelAfter = cooking.level;

    return result;
}

function getCookingResultSummaryText(result) {
    return result.items
        .map(entry => (items[entry.itemId]?.name || entry.itemId) + " x" + entry.quantity)
        .join(", ");
}

/* Cotygodniowy „tik”: dokańcza porcje, pokazuje powiadomienie i odświeża ekran. */
function tickCookingQueue() {
    if (typeof player === "undefined" || !player.cooking) {
        return null;
    }

    const hadQueue = player.cooking.queue?.length > 0;

    if (!hadQueue) {
        return null;
    }

    const result = advanceCookingQueueTo(Date.now());

    if (result.portions > 0) {
        const summary = getCookingResultSummaryText(result);

        if (typeof addSystemLog === "function") {
            addSystemLog(
                (result.lastRecipe.icon || "🍳") + " Ugotowano: " + summary +
                ". +" + result.exp + " EXP gotowania." +
                (result.extra > 0 ? " 🍳 Przybory kuchenne dodały " + result.extra + " dodatkowych porcji!" : ""),
                "cooking"
            );
        }

        if (typeof showNotification === "function") {
            showNotification("Ugotowano: " + summary + ".", "success");
        }

        if (typeof updateQuestMenuHighlight === "function") {
            updateQuestMenuHighlight();
        }

        saveGame();

        if (typeof renderInventory === "function") {
            renderInventory();
        }
    }

    if (typeof renderCookingQueue === "function") {
        renderCookingQueue(result.portions > 0);
    }

    return result;
}

function enqueueCookingJob(recipeId, requestedQuantity) {
    ensureCookingState();

    const recipe = getCookingRecipe(recipeId);

    if (!recipe || !isCookingRecipeUnlocked(recipe)) {
        if (typeof showNotification === "function") {
            showNotification("Ten przepis nie jest jeszcze dostępny.", "error");
        }
        return false;
    }

    const quantity = Math.min(
        9999,
        Math.max(
            1,
            Math.floor(Number(requestedQuantity) || getCookingRequestedQuantity(recipeId))
        )
    );

    if (getMaxCookableQuantity(recipe) < quantity) {
        if (typeof showNotification === "function") {
            showNotification("Brakuje składników na tyle porcji.", "error");
        }
        return false;
    }

    if (player.cooking.queue.length >= COOKING_QUEUE_MAX_JOBS) {
        if (typeof showNotification === "function") {
            showNotification("Kolejka gotowania jest pełna (" + COOKING_QUEUE_MAX_JOBS + " zleceń).", "error");
        }
        return false;
    }

    recipe.ingredients.forEach(ingredient => {
        removeItemFromInventory(ingredient.itemId, ingredient.quantity * quantity);
    });

    /* Tylko poprzednie zlecenia nadrabiamy do teraz, żeby nowe zaczęło się od „teraz”. */
    advanceCookingQueueTo(Date.now());

    if (player.cooking.queue.length === 0) {
        player.cooking.activeStartedAt = Date.now();
    }

    player.cooking.queue.push({
        id: createCookingJobId(),
        recipeId: recipe.id,
        quantity: quantity,
        completed: 0,
        addedAt: Date.now()
    });

    if (typeof addSystemLog === "function") {
        addSystemLog(
            "🍳 Dodano do kolejki gotowania: " + recipe.name + " x" + quantity +
            " (" + formatCookingDurationShort(getCookingPortionSeconds(recipe)) + " na porcję).",
            "cooking"
        );
    }

    if (typeof showNotification === "function") {
        showNotification("Dodano do kolejki: " + recipe.name + " x" + quantity + ".", "success");
    }

    saveGame();

    if (typeof renderCooking === "function") {
        renderCooking();
    }
    if (typeof renderInventory === "function") {
        renderInventory();
    }

    return true;
}

/* Zachowana nazwa: przyciski i inne moduły wywołują cookRecipe. */
function cookRecipe(recipeId, requestedQuantity) {
    return enqueueCookingJob(recipeId, requestedQuantity);
}

function formatCookingDurationShort(seconds) {
    const safe = Math.max(0, Math.round(Number(seconds) || 0));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const rest = safe % 60;

    if (hours > 0) {
        return hours + " godz. " + minutes + " min";
    }

    if (minutes > 0) {
        return minutes + " min" + (rest > 0 ? " " + rest + " s" : "");
    }

    return rest + " s";
}

/* Anulowanie zlecenia: zwraca składniki za porcje, które nie zostały ugotowane. */
function cancelCookingJob(jobId) {
    ensureCookingState();
    advanceCookingQueueTo(Date.now());

    const index = player.cooking.queue.findIndex(job => job.id === jobId);

    if (index < 0) {
        return false;
    }

    const job = player.cooking.queue[index];
    const recipe = getCookingRecipe(job.recipeId);
    const remaining = getCookingJobRemainingPortions(job);

    if (recipe && remaining > 0) {
        recipe.ingredients.forEach(ingredient => {
            addItemToInventory(ingredient.itemId, ingredient.quantity * remaining);
        });
    }

    player.cooking.queue.splice(index, 1);

    if (index === 0) {
        player.cooking.activeStartedAt = player.cooking.queue.length > 0 ? Date.now() : 0;
    }

    if (typeof showNotification === "function") {
        showNotification("Anulowano gotowanie. Składniki wróciły do plecaka.", "success");
    }

    saveGame();

    if (typeof renderCooking === "function") {
        renderCooking();
    }
    if (typeof renderInventory === "function") {
        renderInventory();
    }

    return true;
}

/*
 * Zmiana kolejności oczekujących zleceń. Pierwsze zlecenie (aktualnie gotowane)
 * zostaje na miejscu; `orderedIds` to nowa kolejność reszty.
 */
function reorderCookingWaitingJobs(orderedIds) {
    ensureCookingState();

    const queue = player.cooking.queue;

    if (queue.length < 3 || !Array.isArray(orderedIds)) {
        return false;
    }

    const waiting = queue.slice(1);
    const byId = new Map(waiting.map(job => [job.id, job]));
    const reordered = orderedIds
        .filter((id, index) => byId.has(id) && orderedIds.indexOf(id) === index)
        .map(id => byId.get(id));

    waiting.forEach(job => {
        if (!reordered.includes(job)) {
            reordered.push(job);
        }
    });

    const changed = reordered.some((job, index) => job !== waiting[index]);

    if (!changed) {
        return false;
    }

    player.cooking.queue = [queue[0], ...reordered];
    saveGame();

    return true;
}

function cookMaxRecipe(recipeId) {
    const recipe = getCookingRecipe(recipeId);
    const maximum = getMaxCookableQuantity(recipe);

    if (maximum <= 0) {
        if (typeof showNotification === "function") {
            showNotification("Brakuje składników do ugotowania potrawy.", "error");
        }
        return false;
    }

    return cookRecipe(recipeId, maximum);
}

if (typeof setInterval === "function") {
    setInterval(tickCookingQueue, 1000);
}
