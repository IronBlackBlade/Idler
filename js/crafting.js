var craftingIntervalId = null;

function getRecipeRequiredCraftingLevel(recipe) {
  return Math.max(1, Math.floor(Number(recipe?.requiredCraftingLevel) || 1));
}

function getRecipeProfessionRequirement(recipe) {
  const resultItem =
    typeof items !== "undefined" ? items[recipe?.resultItemId] : null;

  if (resultItem?.type !== "profession_tool" || !resultItem.toolType) {
    return null;
  }

  const requiredLevel = Math.max(
    1,
    Math.floor(Number(resultItem.requiredProfessionLevel) || 1),
  );
  const currentLevel =
    typeof getProfessionLevelForTool === "function"
      ? getProfessionLevelForTool(resultItem.toolType)
      : 1;
  const professionDefinition =
    typeof professionToolTypeConfig !== "undefined"
      ? professionToolTypeConfig.find((definition) => {
          return definition.toolType === resultItem.toolType;
        })
      : null;

  return {
    toolType: resultItem.toolType,
    professionName: professionDefinition?.professionName || "Profesja",
    requiredLevel,
    currentLevel,
    met: currentLevel >= requiredLevel,
  };
}

function hasRequiredProfessionLevelForRecipe(recipe) {
  const requirement = getRecipeProfessionRequirement(recipe);

  return !requirement || requirement.met;
}

const CRAFTED_GEAR_TYPES = [
  "weapon",
  "armor",
  "helmet",
  "pants",
  "boots",
  "gloves",
  "shield",
  "ring",
  "amulet",
  "talisman",
];

/* Wartość z tabeli dla najbliższego progu nie wyższego niż wymagany poziom. */
function getCraftingExpFromTable(table, requiredLevel) {
  const level = Object.keys(table)
    .map(Number)
    .filter((entry) => entry <= Math.max(1, Number(requiredLevel) || 1))
    .pop();

  return table[level];
}

/* EXP ekwipunku i półproduktów pochodzi z tabel w craftingBalance, reszta z receptury. */
function getRecipeCraftingExp(recipe) {
  const resultItem =
    typeof items !== "undefined" ? items[recipe?.resultItemId] : null;
  const balance = craftingBalance.experience;

  if (resultItem && CRAFTED_GEAR_TYPES.includes(resultItem.type)) {
    return getCraftingExpFromTable(balance.gearExpByLevel, recipe.requiredCraftingLevel);
  }

  if (resultItem && isInstantCraftingRecipe(recipe)) {
    return getCraftingExpFromTable(balance.halfProductExpByLevel, recipe.requiredCraftingLevel);
  }

  return Math.max(
    1,
    Math.floor(Number(recipe?.craftingExp) || balance.defaultRecipeExp),
  );
}

function hasRequiredCraftingLevel(recipe) {
  ensureCraftingState();

  return player.crafting.level >= getRecipeRequiredCraftingLevel(recipe);
}

function getCraftingExpToNextLevel(level) {
  const normalizedLevel = Math.max(1, Math.floor(Number(level) || 1));

  const levelIndex = normalizedLevel - 1;

  /*
   * Krzywa jest dostrojona do pełnych
   * nagród EXP zapisanych w recepturach.
   *
   * Cel symulacji:
   * - szybki start bez masowej produkcji,
   * - około 15 godzin ciągłego wytwarzania
   *   najlepszych receptur do poziomu 50,
   * - materiały pozostają głównym
   *   ograniczeniem późnej gry.
   */
  const curveMultiplier =
    Number(craftingBalance.experience.levelCurveMultiplier) || 1;

  return Math.max(
    1,
    Math.floor(
      (craftingBalance.experience.base +
        levelIndex * craftingBalance.experience.linearPerLevel +
        Math.pow(levelIndex, craftingBalance.experience.power) *
          craftingBalance.experience.powerMultiplier) *
        curveMultiplier *
        getProfessionRequirementScale(normalizedLevel, 20),
    ),
  );
}

function getDefaultCraftingStatistics() {
  return {
    totalCrafted: 0,
    totalCycles: 0,
  };
}

function ensureCraftingState() {
  if (!player.crafting || typeof player.crafting !== "object") {
    player.crafting = {
      level: 1,
      exp: 0,
      expToNextLevel: getCraftingExpToNextLevel(1),
      statistics: getDefaultCraftingStatistics(),
      queue: [],
    };
  }

  player.crafting.level = Math.max(
    1,
    Math.floor(Number(player.crafting.level) || 1),
  );

  player.crafting.exp = Math.max(
    0,
    Math.floor(Number(player.crafting.exp) || 0),
  );

  player.crafting.expToNextLevel = getCraftingExpToNextLevel(
    player.crafting.level,
  );

  /*
   * Zachowujemy całe EXP zdobyte przed
   * zmianą progów. Jeżeli zapis zawiera
   * więcej doświadczenia niż wymaga nowa
   * krzywa, należne poziomy są przyznawane
   * automatycznie przy wczytaniu gry.
   */
  while (player.crafting.exp >= player.crafting.expToNextLevel) {
    player.crafting.exp -= player.crafting.expToNextLevel;
    player.crafting.level++;
    player.crafting.expToNextLevel = getCraftingExpToNextLevel(
      player.crafting.level,
    );
  }

  if (
    !player.crafting.statistics ||
    typeof player.crafting.statistics !== "object"
  ) {
    player.crafting.statistics = getDefaultCraftingStatistics();
  }

  /* Arcydzieła w dopracowaniu (dostarczane po 1–3 h, także gdy gra jest wyłączona). */
  if (!Array.isArray(player.crafting.finishing)) {
    player.crafting.finishing = [];
  }

  player.crafting.finishing = player.crafting.finishing.filter((entry) => {
    return (
      entry &&
      typeof entry.itemId === "string" &&
      Number.isFinite(Number(entry.readyAt))
    );
  });

  player.crafting.statistics.totalCrafted = Math.max(
    0,
    Math.floor(Number(player.crafting.statistics.totalCrafted) || 0),
  );

  player.crafting.statistics.totalCycles = Math.max(
    0,
    Math.floor(Number(player.crafting.statistics.totalCycles) || 0),
  );

  if (!Array.isArray(player.crafting.queue)) {
    player.crafting.queue = [];
  }

  if (player.outfitJob && typeof migrateLegacyOutfitJob === "function") {
    migrateLegacyOutfitJob();
  }
}

/* Receptura zadania z kolejki: zwykła albo strój/biżuteria. */
function getCraftingJobRecipe(job) {
  if (!job) {
    return null;
  }

  if (job.outfit) {
    return typeof getOutfitQueueRecipe === "function" ? getOutfitQueueRecipe(job) : null;
  }

  return recipes.find((recipeEntry) => recipeEntry.id === job.recipeId) || null;
}

function recordCraftingProgress(amount = 1) {
  ensureCraftingState();

  const craftedAmount = Math.max(0, Math.floor(Number(amount) || 0));

  if (craftedAmount <= 0) {
    return;
  }

  player.crafting.statistics.totalCrafted += craftedAmount;

  if (typeof updateQuestMenuHighlight === "function") {
    updateQuestMenuHighlight();
  }
}

/*
 * Półprodukty (sztabki, osełki, skóry, płyty...) powstają natychmiast (od 0.2.15):
 * receptury z zawodu "materials", których wynik jest materiałem przetworzonym.
 */
function isInstantCraftingRecipe(recipe) {
  if (!recipe || typeof items === "undefined") {
    return false;
  }

  const resultItem = items[recipe.resultItemId];

  return recipe.category === "materials" && resultItem?.type === "processed_material";
}

/* Łączne skrócenie czasu wytwarzania w procentach (maks. 75). */
function getTotalCraftingSpeedReduction() {
  const potionSpeedReduction =
    typeof getActivePotionEffectValue === "function"
      ? Math.max(0, Number(getActivePotionEffectValue("crafting_speed")) || 0)
      : 0;

  return Math.min(
    75,
    (typeof getCraftingSpeedReduction === "function"
      ? getCraftingSpeedReduction()
      : 0) + potionSpeedReduction +
      (typeof getSettlementBonus === "function"
        ? Math.max(0, Number(getSettlementBonus("productionSpeedPercent")) || 0)
        : 0) +
      (typeof getOutfitBonus === "function" ? getOutfitBonus("crafting", "speedPercent") : 0),
  );
}

function getRecipeCraftingDurationMs(recipe) {
  if (isInstantCraftingRecipe(recipe)) {
    return 0;
  }

  const durationSeconds = Math.max(
    1,
    Number(recipe?.craftingTimeSeconds) ||
      craftingBalance.timing.defaultDurationSeconds,
  );

  const baseDurationMs = Math.round(durationSeconds * 1000);

  const speedReduction = getTotalCraftingSpeedReduction();

  /*
   * Przykład:
   *
   * 10 sekund i 15% premii:
   * 10000 × 0,85 = 8500 ms
   */
  const finalDurationMs = baseDurationMs * (1 - speedReduction / 100);

  /*
   * Jedno wykonanie nie może
   * trwać krócej niż sekundę.
   */
  return Math.max(
    craftingBalance.timing.minimumDurationMilliseconds,
    Math.round(finalDurationMs),
  );
}

function createCraftingQueueJob(recipe, craftCount) {
  const isToolUpgrade =
    typeof isProfessionToolUpgradeRecipe === "function" &&
    isProfessionToolUpgradeRecipe(recipe);

  const safeCraftCount = isToolUpgrade ? 1 : normalizeCraftCount(craftCount);

  const resultItem = items[recipe.resultItemId];
  const sourceItemId = isToolUpgrade ? recipe.upgradeFromItemId : null;
  const sourceMaterial = isToolUpgrade
    ? recipe.materials.find((material) => {
        return material.itemId === sourceItemId;
      })
    : null;
  const sourceQuantityBeforeReservation = sourceItemId
    ? getInventoryItemQuantity(sourceItemId)
    : 0;
  const sourceQuantityToReserve = sourceMaterial
    ? sourceMaterial.quantity * safeCraftCount
    : 0;
  const activeProfessionToolId = resultItem?.toolType
    ? player.professionTools?.[resultItem.toolType]
    : null;
  // Nowe narzędzie (bez poprzednika) zakłada się samo, gdy slot jest pusty.
  const shouldReplaceActiveTool = sourceItemId
    ? activeProfessionToolId === sourceItemId &&
      sourceQuantityBeforeReservation <= sourceQuantityToReserve
    : Boolean(isToolUpgrade && !activeProfessionToolId);

  return {
    id:
      "crafting_job_" +
      Date.now() +
      "_" +
      Math.random().toString(36).slice(2, 8),

    recipeId: recipe.id,
    totalCraftCount: safeCraftCount,
    completedCraftCount: 0,

    reservedGoldCost: getRecipeTotalGoldCost(recipe, safeCraftCount),

    reservedMaterials: recipe.materials.map((material) => {
      return {
        itemId: material.itemId,
        quantity: material.quantity * safeCraftCount,
      };
    }),

    professionToolUpgrade: isToolUpgrade
      ? {
          toolType: resultItem?.toolType || null,
          sourceItemId,
          resultItemId: recipe.resultItemId,
          shouldReplaceActiveTool,
        }
      : null,

    craftingDurationMs: getRecipeCraftingDurationMs(recipe),
    cycleStartedAt: 0,
    cycleFinishesAt: 0,
  };
}

function getCraftingJobRefund(job) {
  const totalCount = Math.max(1, Number(job.totalCraftCount) || 1);

  const completedCount = Math.max(
    0,
    Math.min(totalCount, Number(job.completedCraftCount) || 0),
  );

  const remainingCount = totalCount - completedCount;

  const goldPerCraft = job.reservedGoldCost / totalCount;

  const materials = job.reservedMaterials.map((material) => {
    const quantityPerCraft = material.quantity / totalCount;

    return {
      itemId: material.itemId,
      quantity: Math.round(quantityPerCraft * remainingCount),
    };
  });

  return {
    remainingCount,
    gold: Math.round(goldPerCraft * remainingCount),
    materials,
  };
}

function reserveCraftingJobResources(job) {
  const hasEnoughGold = player.gold >= job.reservedGoldCost;

  const hasEnoughMaterials = job.reservedMaterials.every((material) => {
    return getCraftingItemQuantity(material.itemId) >= material.quantity;
  });

  if (!hasEnoughGold || !hasEnoughMaterials) {
    return false;
  }

  player.gold -= job.reservedGoldCost;

  job.reservedMaterials.forEach((material) => {
    removeCraftingItem(material.itemId, material.quantity);
  });

  const professionToolUpgrade = job.professionToolUpgrade;

  if (
    professionToolUpgrade?.shouldReplaceActiveTool &&
    professionToolUpgrade.toolType &&
    player.professionTools?.[professionToolUpgrade.toolType] ===
      professionToolUpgrade.sourceItemId &&
    getInventoryItemQuantity(professionToolUpgrade.sourceItemId) <= 0
  ) {
    player.professionTools[professionToolUpgrade.toolType] = null;
  }

  normalizePlayerResourcesAfterCrafting();

  return true;
}

function refundCraftingJobResources(job) {
  const refund = getCraftingJobRefund(job);

  player.gold += refund.gold;

  refund.materials.forEach((material) => {
    if (material.quantity <= 0) {
      return;
    }

    addItemToInventory(material.itemId, material.quantity);
  });

  const professionToolUpgrade = job.professionToolUpgrade;

  if (
    professionToolUpgrade?.shouldReplaceActiveTool &&
    professionToolUpgrade.toolType &&
    !player.professionTools?.[professionToolUpgrade.toolType] &&
    getInventoryItemQuantity(professionToolUpgrade.sourceItemId) > 0
  ) {
    player.professionTools[professionToolUpgrade.toolType] =
      professionToolUpgrade.sourceItemId;
  }

  return refund;
}

function cancelCraftingQueueJob(jobId) {
  const queue = getCraftingQueue();

  const jobIndex = queue.findIndex((job) => {
    return job.id === jobId;
  });

  if (jobIndex === -1) {
    return false;
  }

  const job = queue[jobIndex];

  const refund = refundCraftingJobResources(job);

  queue.splice(jobIndex, 1);

  if (typeof saveGame === "function") {
    saveGame();
  }

  if (typeof render === "function") {
    render();
  }

  if (typeof showNotification === "function") {
    showNotification(
      "Anulowano zadanie. Zwrócono " + refund.gold + " złota.",
      "success",
    );
  }

  return true;
}

function getCraftingQueue() {
  ensureCraftingState();

  return player.crafting.queue;
}

function getActiveCraftingQueueJob() {
  const queue = getCraftingQueue();

  return queue[0] || null;
}

function moveCraftingQueueJob(jobId, targetIndex) {
  const queue = getCraftingQueue();

  const sourceIndex = queue.findIndex((job) => job.id === jobId);

  // Aktywnego zadania nie przeciągamy.
  if (sourceIndex <= 0) {
    return false;
  }

  const normalizedTargetIndex = Math.floor(Number(targetIndex));

  if (!Number.isFinite(normalizedTargetIndex)) {
    return false;
  }

  const safeTargetIndex = Math.max(
    0,
    Math.min(queue.length - 1, normalizedTargetIndex),
  );

  if (sourceIndex === safeTargetIndex) {
    return false;
  }

  const previousActiveJob = queue[0];

  const [movedJob] = queue.splice(sourceIndex, 1);

  queue.splice(safeTargetIndex, 0, movedJob);

  if (safeTargetIndex === 0) {
    if (previousActiveJob && previousActiveJob !== movedJob) {
      previousActiveJob.cycleStartedAt = 0;
      previousActiveJob.cycleFinishesAt = 0;
    }

    movedJob.cycleStartedAt = 0;
    movedJob.cycleFinishesAt = 0;

    startNextCraftingQueueJob(Date.now(), {
      persist: false,
    });
  }

  if (typeof saveGame === "function") {
    saveGame();
  }

  return true;
}
function prioritizeCraftingQueueJob(jobId) {
  const queue = getCraftingQueue();

  const jobIndex = queue.findIndex((job) => job.id === jobId);

  if (jobIndex <= 0) {
    return false;
  }

  player.crafting.priorityJobId = jobId;

  saveGame?.();

  return true;
}

function getCraftingQueueProgressPercent() {
  const job = getActiveCraftingQueueJob();

  if (!job || job.cycleStartedAt <= 0 || job.craftingDurationMs <= 0) {
    return 0;
  }

  const elapsed = Date.now() - job.cycleStartedAt;

  return Math.max(0, Math.min(100, (elapsed / job.craftingDurationMs) * 100));
}

function getCraftingQueueRemainingSeconds() {
  const job = getActiveCraftingQueueJob();

  if (!job) {
    return 0;
  }

  const currentCycleRemaining = Math.max(0, job.cycleFinishesAt - Date.now());

  const laterCycles = Math.max(
    0,
    job.totalCraftCount - job.completedCraftCount - 1,
  );

  const totalRemainingMilliseconds =
    currentCycleRemaining + laterCycles * job.craftingDurationMs;

  return Math.ceil(totalRemainingMilliseconds / 1000);
}

function getCraftingTotalQueueRemainingSeconds() {
  const queue = getCraftingQueue();

  if (!Array.isArray(queue) || queue.length === 0) {
    return 0;
  }

  let totalRemainingMilliseconds = 0;

  queue.forEach((job, index) => {
    if (!job) {
      return;
    }

    const craftingDurationMs = Math.max(
      1000,
      Number(job.craftingDurationMs) || 1000,
    );

    const totalCraftCount = Math.max(
      1,
      Math.floor(Number(job.totalCraftCount) || 1),
    );

    const completedCraftCount = Math.max(
      0,
      Math.min(
        totalCraftCount,
        Math.floor(Number(job.completedCraftCount) || 0),
      ),
    );

    const remainingCraftCount = Math.max(
      0,
      totalCraftCount - completedCraftCount,
    );

    if (remainingCraftCount <= 0) {
      return;
    }

    /*
     * Pierwsze zadanie jest aktywne.
     * Liczymy dokładny czas bieżącego cyklu,
     * a potem pełne pozostałe cykle.
     */
    if (index === 0) {
      const currentCycleRemaining =
        job.cycleFinishesAt > 0
          ? Math.max(0, job.cycleFinishesAt - Date.now())
          : craftingDurationMs;

      const laterCycleCount = Math.max(0, remainingCraftCount - 1);

      totalRemainingMilliseconds +=
        currentCycleRemaining + laterCycleCount * craftingDurationMs;

      return;
    }

    /*
     * Zadania oczekujące jeszcze się
     * nie rozpoczęły, więc liczymy
     * wszystkie ich cykle.
     */
    totalRemainingMilliseconds += remainingCraftCount * craftingDurationMs;
  });

  return Math.max(0, Math.ceil(totalRemainingMilliseconds / 1000));
}

function getDueCraftingCycleCount(job, currentTime = Date.now()) {
  if (!job || job.craftingDurationMs <= 0 || job.cycleFinishesAt <= 0) {
    return 0;
  }

  if (currentTime < job.cycleFinishesAt) {
    return 0;
  }

  const remainingCraftCount = job.totalCraftCount - job.completedCraftCount;

  const overdueTime = currentTime - job.cycleFinishesAt;

  const finishedCycles = Math.floor(overdueTime / job.craftingDurationMs) + 1;

  return Math.min(remainingCraftCount, finishedCycles);
}

function startNextCraftingQueueJob(startTime = Date.now(), options = {}) {
  const job = getActiveCraftingQueueJob();

  if (!job) {
    return null;
  }

  const cycleAlreadyStarted = job.cycleStartedAt > 0 && job.cycleFinishesAt > 0;

  if (cycleAlreadyStarted) {
    return job;
  }

  const now = Math.max(0, Number(startTime) || Date.now());

  job.cycleStartedAt = now;
  job.cycleFinishesAt = now + job.craftingDurationMs;

  if (options.persist !== false && typeof saveGame === "function") {
    saveGame();
  }

  return job;
}

function addCraftingQueueJob(recipe, craftCount) {
  const safeCraftCount =
    typeof isProfessionToolUpgradeRecipe === "function" &&
    isProfessionToolUpgradeRecipe(recipe)
      ? 1
      : normalizeCraftCount(craftCount);

  const queue = getCraftingQueue();

  const toolType = items[recipe.resultItemId]?.toolType;

  if (
    typeof isProfessionToolUpgradeRecipe === "function" &&
    isProfessionToolUpgradeRecipe(recipe) &&
    queue.some((job) => job.professionToolUpgrade?.toolType === toolType)
  ) {
    if (typeof showNotification === "function") {
      showNotification("To narzędzie jest już w kolejce wytwarzania.", "error");
    }

    return null;
  }

  if (queue.length >= craftingBalance.queue.maxSize) {
    if (typeof showNotification === "function") {
      showNotification(
        `Kolejka jest pełna. Maksymalnie ${craftingBalance.queue.maxSize} zadań.`,
        "error",
      );
    }

    return null;
  }

  const professionRequirement = getRecipeProfessionRequirement(recipe);

  if (professionRequirement && !professionRequirement.met) {
    if (typeof showNotification === "function") {
      showNotification(
        "Wymaga: " +
          professionRequirement.professionName +
          " Lv. " +
          professionRequirement.requiredLevel +
          ". Obecny poziom: " +
          professionRequirement.currentLevel +
          ".",
        "error",
      );
    }

    return null;
  }

  if (!canCraftRecipe(recipe, safeCraftCount)) {
    if (typeof showNotification === "function") {
      showNotification(
        "Brakuje materiałów, złota albo wymaganego poziomu.",
        "error",
      );
    }

    return null;
  }

  const equippedMaterials = getRecipeEquippedMaterials(recipe, safeCraftCount);

  if (equippedMaterials.length > 0) {
    confirmCraftingQueueEquipmentUsage(equippedMaterials).then((confirmed) => {
      if (!confirmed) {
        return;
      }

      if (
        !enqueueCraftingJob(recipe, safeCraftCount) ||
        typeof renderCrafting !== "function"
      ) {
        return;
      }

      if (typeof setCraftingBatchCount === "function") {
        setCraftingBatchCount(recipe.id, 1);
      }

      renderCrafting();
    });

    return null;
  }

  return enqueueCraftingJob(recipe, safeCraftCount);
}

function craftRecipeImmediately(recipe, craftCount) {
  if (!canCraftRecipe(recipe, craftCount)) {
    return null;
  }

  const job = createCraftingQueueJob(recipe, craftCount);

  if (!reserveCraftingJobResources(job)) {
    return null;
  }

  const completionResult = addCompletedCraftingResults(recipe, craftCount);

  recordCraftingProgress(craftCount);

  job.completedCraftCount = craftCount;

  if (
    completionResult &&
    Array.isArray(completionResult.refundedMaterials) &&
    completionResult.refundedMaterials.length > 0 &&
    typeof addSystemLog === "function"
  ) {
    const refundedText = completionResult.refundedMaterials
      .map((material) => (items[material.itemId]?.name || material.itemId) + " x" + material.quantity)
      .join(", ");

    addSystemLog("🔨 Młot rzemieślniczy zwrócił materiały: " + refundedText + ".", "crafting");
  }

  notifyCraftingQueueJobCompleted(recipe, job);

  if (typeof saveGame === "function") {
    saveGame();
  }

  if (typeof render === "function") {
    render();
  }

  if (typeof refreshCraftingView === "function") {
    refreshCraftingView();
  }

  return job;
}

function enqueueCraftingJob(recipe, safeCraftCount) {
  if (isInstantCraftingRecipe(recipe)) {
    return craftRecipeImmediately(recipe, safeCraftCount);
  }

  const queue = getCraftingQueue();

  if (
    queue.length >= craftingBalance.queue.maxSize ||
    !canCraftRecipe(recipe, safeCraftCount)
  ) {
    return null;
  }

  const job = createCraftingQueueJob(recipe, safeCraftCount);

  const resourcesReserved = reserveCraftingJobResources(job);

  if (!resourcesReserved) {
    return null;
  }

  queue.push(job);

  if (queue.length === 1) {
    startNextCraftingQueueJob();
  }

  if (typeof saveGame === "function") {
    saveGame();
  }

  return job;
}

function getBaseCraftingGoldCost(recipe) {
  if (!recipe) {
    return 0;
  }

  const tier = Number(recipe.tier);
  const tierCost = window.economyBalance?.craftingGoldCost?.[tier];

  // Receptury z tierem zawsze korzystają z centralnej tabeli balansu.
  // goldCost zostaje wyłącznie fallbackiem dla receptur bez tieru,
  // takich jak ulepszenia narzędzi profesji.
  if (Number.isFinite(tier) && Number.isFinite(Number(tierCost))) {
    return Math.max(0, Number(tierCost));
  }

  return Math.max(0, Number(recipe.goldCost) || 0);
}

function getFinalCraftingGoldCost(recipe) {
  const baseCost = getBaseCraftingGoldCost(recipe);

  const reduction =
    typeof getCraftingGoldReduction === "function"
      ? getCraftingGoldReduction()
      : 0;

  return Math.max(0, Math.ceil(baseCost * (1 - reduction / 100)));
}

function addCraftingExp(amount) {
  amount = scaleProfessionExpForProfession(amount, "crafting");
  /* Fartuch rzemieślnika: premia do EXP. */
  amount *= 1 + (typeof getOutfitBonus === "function" ? getOutfitBonus("crafting", "expPercent") : 0) / 100;
  ensureCraftingState();

  const expGain =
    typeof getFinalCraftingExperience === "function"
      ? getFinalCraftingExperience(amount)
      : Math.max(0, Math.floor(Number(amount) || 0));

  if (expGain <= 0) {
    return;
  }

  player.crafting.exp += expGain;

  let gainedLevels = 0;

  while (player.crafting.exp >= player.crafting.expToNextLevel) {
    player.crafting.exp -= player.crafting.expToNextLevel;

    player.crafting.level++;

    player.crafting.expToNextLevel = getCraftingExpToNextLevel(
      player.crafting.level,
    );

    gainedLevels++;
  }

  if (gainedLevels > 0 && typeof showNotification === "function") {
    showNotification(
      "Poziom rzemiosła wzrósł do " + player.crafting.level + "!",
      "success",
    );
  }
}

function normalizeCraftCount(craftCount) {
  return Math.max(1, Math.floor(Number(craftCount) || 1));
}

function getRecipeResultQuantity(recipe) {
  if (!recipe) {
    return 1;
  }

  return Math.max(1, Math.floor(Number(recipe.resultQuantity) || 1));
}

function getRecipeTotalGoldCost(recipe, craftCount = 1) {
  const safeCraftCount = normalizeCraftCount(craftCount);

  /*
   * Koszt jednego wykonania,
   * już po uwzględnieniu zniżki.
   */
  const singleCraftGoldCost = getFinalCraftingGoldCost(recipe);

  /*
   * Koszt jednego wykonania
   * mnożymy przez liczbę wykonań.
   */
  return singleCraftGoldCost * safeCraftCount;
}

function getRecipeMaxCraftCountByMaterials(recipe) {
  if (
    !recipe ||
    !Array.isArray(recipe.materials) ||
    recipe.materials.length === 0
  ) {
    return Number.MAX_SAFE_INTEGER;
  }

  const materialLimits = recipe.materials.map((material) => {
    const ownedQuantity = getCraftingItemQuantity(material.itemId);

    const requiredQuantity = Math.max(
      1,
      Math.floor(Number(material.quantity) || 1),
    );

    return Math.floor(ownedQuantity / requiredQuantity);
  });

  return Math.min(...materialLimits);
}

function getRecipeMaxCraftCountByGold(recipe) {
  const singleCraftGoldCost = getFinalCraftingGoldCost(recipe);

  /*
   * Darmowa receptura nie jest
   * ograniczona przez złoto.
   */
  if (singleCraftGoldCost <= 0) {
    return Number.MAX_SAFE_INTEGER;
  }

  const playerGold = Math.max(0, Number(player.gold) || 0);

  return Math.floor(playerGold / singleCraftGoldCost);
}

function getMaxRecipeCraftCount(recipe) {
  if (!recipe) {
    return 0;
  }

  if (!hasRequiredCraftingLevel(recipe)) {
    return 0;
  }

  if (!hasRequiredProfessionLevelForRecipe(recipe)) {
    return 0;
  }

  if (!isRecipeUnlocked(recipe.id)) {
    return 0;
  }

  const materialLimit = getRecipeMaxCraftCountByMaterials(recipe);

  const goldLimit = getRecipeMaxCraftCountByGold(recipe);

  const maximumCraftCount = Math.min(materialLimit, goldLimit);

  /*
   * Limit bezpieczeństwa.
   * Nie pozwalamy wykonać więcej niż
   * 9999 operacji jednym kliknięciem.
   */
  const maximumAllowedCount =
    typeof isProfessionToolUpgradeRecipe === "function" &&
    isProfessionToolUpgradeRecipe(recipe)
      ? 1
      : 9999;

  return Math.max(
    0,
    Math.min(maximumAllowedCount, Math.floor(maximumCraftCount)),
  );
}

function getEquippedCraftingItemSlots(itemId) {
  if (!player.equipment || typeof player.equipment !== "object") {
    return [];
  }

  return Object.entries(player.equipment)
    .filter(([slot, equippedItemId]) => {
      if (!equippedItemId) {
        return false;
      }

      if (equippedItemId === itemId) {
        return true;
      }

      const equippedItem = items[equippedItemId];

      return (
        equippedItem?.customEquipment === true &&
        equippedItem?.baseItemId === itemId
      );
    })
    .map(([slot]) => slot);
}

function getEquippedCraftingItemQuantity(itemId) {
  return getEquippedCraftingItemSlots(itemId).length;
}

function getCraftingItemQuantity(itemId) {
  const inventoryQuantity = getInventoryItemQuantity(itemId);

  const customInventoryQuantity = player.inventory.reduce((total, entry) => {
    const inventoryItem = items[entry.itemId];

    if (
      inventoryItem?.customEquipment === true &&
      inventoryItem?.baseItemId === itemId
    ) {
      return total + (Number(entry.quantity) || 0);
    }

    return total;
  }, 0);

  const equippedQuantity = getEquippedCraftingItemQuantity(itemId);

  return inventoryQuantity + customInventoryQuantity + equippedQuantity;
}

function getRecipeEquippedMaterials(recipe, craftCount = 1) {
  if (!recipe || !Array.isArray(recipe.materials)) {
    return [];
  }

  const safeCraftCount = normalizeCraftCount(craftCount);

  return recipe.materials
    .map((material) => {
      const inventoryQuantity = getInventoryItemQuantity(material.itemId);

      const equippedQuantity = getEquippedCraftingItemQuantity(material.itemId);

      const totalRequiredQuantity = material.quantity * safeCraftCount;

      /*
       * Najpierw korzystamy
       * z egzemplarzy w plecaku.
       */
      const missingFromInventory = Math.max(
        0,
        totalRequiredQuantity - inventoryQuantity,
      );

      /*
       * Tylko brakującą część
       * bierzemy z wyposażenia.
       */
      const quantityFromEquipment = Math.min(
        equippedQuantity,
        missingFromInventory,
      );

      if (quantityFromEquipment <= 0) {
        return null;
      }

      return {
        itemId: material.itemId,

        quantity: quantityFromEquipment,
      };
    })
    .filter(Boolean);
}

function confirmCraftingQueueEquipmentUsage(equippedMaterials) {
  const materialsText = equippedMaterials
    .map((material) => {
      const item = items[material.itemId];

      return "• " + (item?.name || material.itemId) + " x" + material.quantity;
    })
    .join("\n");

  return showGameConfirm(
    "To zadanie zużyje założone wyposażenie:\n\n" +
      materialsText +
      "\n\nKontynuować?",
    { title: "Zużycie wyposażenia", confirmText: "Kontynuuję" },
  );
}

function removeCraftingItem(itemId, requestedAmount) {
  let remainingAmount = Math.max(0, Math.floor(Number(requestedAmount) || 0));

  if (remainingAmount <= 0) {
    return true;
  }

  const inventoryQuantity = getInventoryItemQuantity(itemId);

  const inventoryAmount = Math.min(inventoryQuantity, remainingAmount);

  if (inventoryAmount > 0) {
    removeItemFromInventory(itemId, inventoryAmount);

    remainingAmount -= inventoryAmount;
  }

  if (remainingAmount > 0) {
    const customEntries = player.inventory.filter((entry) => {
      const inventoryItem = items[entry.itemId];

      return (
        inventoryItem?.customEquipment === true &&
        inventoryItem?.baseItemId === itemId &&
        Number(entry.quantity) > 0
      );
    });

    for (const entry of customEntries) {
      if (remainingAmount <= 0) {
        break;
      }

      const amountToRemove = Math.min(
        Number(entry.quantity) || 0,
        remainingAmount,
      );

      removeItemFromInventory(entry.itemId, amountToRemove);

      remainingAmount -= amountToRemove;
    }
  }

  if (remainingAmount > 0) {
    const equippedSlots = getEquippedCraftingItemSlots(itemId);

    for (const slot of equippedSlots) {
      if (remainingAmount <= 0) {
        break;
      }

      player.equipment[slot] = null;

      remainingAmount--;
    }
  }

  if (remainingAmount > 0) {
    console.warn(
      "Nie udało się usunąć wszystkich składników:",
      itemId,
      remainingAmount,
    );

    return false;
  }

  return true;
}

function normalizePlayerResourcesAfterCrafting() {
  if (typeof getDerivedStats !== "function") {
    return;
  }

  const derived = getDerivedStats();

  player.hp = Math.min(Number(player.hp) || 0, derived.maxHp);

  player.mana = Math.min(Number(player.mana) || 0, derived.maxMana);
}

function isRecipeUnlocked(recipeId) {
  const recipe = recipes.find((recipe) => {
    return recipe.id === recipeId;
  });

  if (!recipe) {
    return false;
  }

  if (recipe.requiresScroll === false) {
    return true;
  }

  if (!Array.isArray(player.unlockedRecipes)) {
    player.unlockedRecipes = [];
  }

  return player.unlockedRecipes.includes(recipeId);
}

function getRecipeScrollItem(recipeId) {
  return Object.values(items).find((item) => {
    return item.type === "recipe" && item.recipeId === recipeId;
  });
}

function canCraftRecipe(recipe, craftCount = 1) {
  if (!recipe) {
    return false;
  }

  if (!hasRequiredCraftingLevel(recipe)) {
    return false;
  }

  if (!hasRequiredProfessionLevelForRecipe(recipe)) {
    return false;
  }

  if (!isRecipeUnlocked(recipe.id)) {
    return false;
  }

  const safeCraftCount = normalizeCraftCount(craftCount);

  const totalGoldCost = getRecipeTotalGoldCost(recipe, safeCraftCount);

  if (player.gold < totalGoldCost) {
    return false;
  }

  return (recipe.materials || []).every((material) => {
    const totalRequiredQuantity = material.quantity * safeCraftCount;

    return getCraftingItemQuantity(material.itemId) >= totalRequiredQuantity;
  });
}

function refundCraftingMaterialsFromTool(recipe, completedCraftCount) {
  if (
    !recipe ||
    !Array.isArray(recipe.materials) ||
    recipe.materials.length === 0
  ) {
    return [];
  }

  /*
   * Szansa pochodząca z aktywnego
   * młota rzemieślniczego.
   */
  const refundChance =
    (typeof getProfessionToolBonus === "function"
      ? getProfessionToolBonus("craftingHammer", "materialRefundChancePercent")
      : 0) +
    (typeof getOutfitBonus === "function" ? getOutfitBonus("crafting", "materialRefundChancePercent") : 0);

  const safeRefundChance = Math.min(
    100,
    Math.max(0, Number(refundChance) || 0),
  );

  if (safeRefundChance <= 0) {
    return [];
  }

  const safeCompletedCraftCount = Math.max(
    0,
    Math.floor(Number(completedCraftCount) || 0),
  );

  const validMaterials = recipe.materials.filter((material) => {
    return (
      material &&
      material.itemId &&
      Number(material.quantity) > 0 &&
      material.itemId !== recipe.upgradeFromItemId
    );
  });

  if (validMaterials.length === 0) {
    return [];
  }

  const refundedByItem = {};

  /*
   * Każdy wykonany przedmiot ma
   * osobne losowanie.
   *
   * Udane losowanie zwraca jedną
   * sztukę losowego materiału
   * wykorzystanego w recepturze.
   */
  for (let craftIndex = 0; craftIndex < safeCompletedCraftCount; craftIndex++) {
    const didRefundMaterial = Math.random() * 100 < safeRefundChance;

    if (!didRefundMaterial) {
      continue;
    }

    const randomMaterialIndex = Math.floor(
      Math.random() * validMaterials.length,
    );

    const selectedMaterial = validMaterials[randomMaterialIndex];

    refundedByItem[selectedMaterial.itemId] =
      (refundedByItem[selectedMaterial.itemId] || 0) + 1;
  }

  const refundedMaterials = Object.entries(refundedByItem).map(
    ([itemId, quantity]) => {
      return {
        itemId,
        quantity,
      };
    },
  );

  refundedMaterials.forEach((material) => {
    addItemToInventory(material.itemId, material.quantity);
  });

  return refundedMaterials;
}

function getCraftingOccurrenceCount(attemptCount, chancePercent) {
  const safeAttemptCount = Math.max(0, Math.floor(Number(attemptCount) || 0));

  const safeChance = Math.max(0, Math.min(100, Number(chancePercent) || 0));

  if (safeAttemptCount <= 0 || safeChance <= 0) {
    return 0;
  }

  if (safeChance >= 100) {
    return safeAttemptCount;
  }

  let occurrenceCount = 0;

  for (let attemptIndex = 0; attemptIndex < safeAttemptCount; attemptIndex++) {
    if (Math.random() * 100 < safeChance) {
      occurrenceCount++;
    }
  }

  return occurrenceCount;
}

function recoverLosslessWorkshopMaterials(recipe, completedCraftCount) {
  if (!recipe || !Array.isArray(recipe.materials)) {
    return {
      recoveryCount: 0,
      returnedMaterials: [],
    };
  }

  const recoveryChance =
    typeof getCraftingLosslessWorkshopChance === "function"
      ? getCraftingLosslessWorkshopChance()
      : 0;

  if (recoveryChance <= 0) {
    return {
      recoveryCount: 0,
      returnedMaterials: [],
    };
  }

  /*
   * Każde ukończone wykonanie
   * otrzymuje osobne losowanie.
   */
  const recoveryCount = getCraftingOccurrenceCount(
    completedCraftCount,
    recoveryChance,
  );

  if (recoveryCount <= 0) {
    return {
      recoveryCount: 0,
      returnedMaterials: [],
    };
  }

  const returnedMaterials = [];

  recipe.materials.forEach((material) => {
    const materialId = material.itemId;

    const quantityPerCraft = Math.max(
      1,
      Math.floor(Number(material.quantity ?? material.amount ?? 1) || 1),
    );

    const returnedQuantity = quantityPerCraft * recoveryCount;

    if (!materialId || returnedQuantity <= 0) {
      return;
    }

    addItemToInventory(materialId, returnedQuantity);

    returnedMaterials.push({
      itemId: materialId,
      quantity: returnedQuantity,
    });
  });

  return {
    recoveryCount: recoveryCount,

    returnedMaterials: returnedMaterials,
  };
}

function initializeCraftingLocationMaterials() {
  if (typeof recipes === "undefined" || typeof items === "undefined") {
    return;
  }

  const locationMaterials = craftingBalance.locationMaterials;

  if (!locationMaterials || typeof locationMaterials !== "object") {
    return;
  }

  recipes.forEach((recipe) => {
    if (!recipe || !recipe.resultItemId) {
      return;
    }

    const resultItem = items[recipe.resultItemId];

    if (!resultItem) {
      return;
    }

    const tier = Number(recipe.tier);

    if (!tier) {
      return;
    }

    const profession = recipe.category;

    const requirements = craftingBalance.locationMaterialRequirements?.[tier];

    if (!Array.isArray(requirements) || requirements.length !== 2) {
      return;
    }

    const firstLocation = requirements[0].location;
    const secondLocation = requirements[1].location;

    const firstLocationMaterials =
      locationMaterials[firstLocation]?.[profession];

    const secondLocationMaterials =
      locationMaterials[secondLocation]?.[profession];

    if (
      !Array.isArray(firstLocationMaterials) ||
      !Array.isArray(secondLocationMaterials) ||
      firstLocationMaterials.length < 1 ||
      secondLocationMaterials.length < 2
    ) {
      return;
    }

    if (!Array.isArray(recipe.materials)) {
      return;
    }

    if (recipe.materials.length < 3) {
      return;
    }

    recipe.materials[1].itemId = firstLocationMaterials[0];
    recipe.materials[2].itemId = secondLocationMaterials[1];

    recipe.materials[1].quantity = requirements[0].quantity;
    recipe.materials[2].quantity = requirements[1].quantity;
  });
}

/*
 * Materiał z lokacji bywa jednocześnie rdzeniem bossa (np. godło strażnika),
 * przez co receptura miała tę samą pozycję dwa razy – licznik pokazywał
 * "15/15" i "15/1", a faktycznie potrzeba było 16 sztuk. Łączymy takie wiersze
 * w jeden (suma ilości), więc koszt się nie zmienia, a lista jest czytelna.
 */
function mergeDuplicateRecipeMaterials() {
  if (typeof recipes === "undefined") {
    return;
  }

  recipes.forEach((recipe) => {
    if (!recipe || !Array.isArray(recipe.materials)) {
      return;
    }

    const merged = [];

    recipe.materials.forEach((material) => {
      const existing = merged.find((entry) => entry.itemId === material.itemId);

      if (existing) {
        existing.quantity =
          (Number(existing.quantity) || 0) + (Number(material.quantity) || 0);
      } else {
        merged.push(material);
      }
    });

    if (merged.length !== recipe.materials.length) {
      recipe.materials = merged;
    }
  });
}

function applyRecipeMaterialQuantityOverrides() {
  const overrides = craftingBalance.materialQuantityOverrides;

  if (typeof recipes === "undefined" || !overrides) {
    return;
  }

  recipes.forEach((recipe) => {
    const recipeOverrides = overrides[recipe?.id];

    if (!recipeOverrides || !Array.isArray(recipe.materials)) {
      return;
    }

    recipe.materials.forEach((material) => {
      const quantity = recipeOverrides[material.itemId];

      if (Number.isFinite(quantity) && quantity > 0) {
        material.quantity = quantity;
      }
    });
  });
}

/*
 * Własny zestaw składników dla każdej części zbroi, biżuterii i broni - patrz craftingBalance.slotRecipes.
 * Receptura bazowa ma układ: poprzedni przedmiot, drop A, drop B, półprodukt lub klejnot,
 * (część bossa), sztabka.
 * Gdy drop B to rzadka część bossa (1-4 szt.), zostaje bez zmian, a drop A dostają wszystkie części.
 */
function applySlotRecipeVariety() {
  const config = craftingBalance.slotRecipes;

  if (typeof recipes === "undefined" || !config) {
    return;
  }

  const byTier = (table, tier) => {
    const key = Object.keys(table).map(Number).filter((from) => from <= tier).sort((a, b) => b - a)[0];
    return key === undefined ? null : table[key];
  };

  recipes.forEach((recipe) => {
    const parts = config.parts[recipe?.subcategory];
    const materials = recipe?.materials;

    if (!parts || !recipe.tier || recipe.tier > config.maxTier || !materials || materials.length < 5) {
      return;
    }

    const [previous, monsterA, monsterB, middle] = materials;
    const ingot = materials[materials.length - 1];
    const boss = materials.slice(4, -1);
    const scaled = (quantity, factor) => Math.max(1, Math.round(quantity * factor));
    const result = [previous];

    const rareB = monsterB.quantity < craftingBalance.slotQuantityMinimum;
    const factorA = parts.monsterA || (rareB ? parts.monsterB : 0);

    if (factorA) {
      result.push({ itemId: monsterA.itemId, quantity: scaled(monsterA.quantity, factorA) });
    }
    if (rareB) {
      result.push({ ...monsterB });
    } else if (parts.monsterB) {
      result.push({ itemId: monsterB.itemId, quantity: scaled(monsterB.quantity, parts.monsterB) });
    }
    ["plate", "leather", "cloth"].forEach((kind) => {
      const itemId = parts[kind] && byTier(config[kind], recipe.tier);
      if (itemId) {
        /* Bez tkaniny (tier 1) trochę więcej skóry. */
        const extra = kind === "leather" && !byTier(config.cloth, recipe.tier) ? parts.cloth || 0 : 0;
        result.push({ itemId, quantity: scaled(config.halfUnit, parts[kind] + extra) });
      }
    });
    if (parts.whetstone) {
      result.push({ itemId: "whetstone", quantity: parts.whetstone });
    }
    if (parts.own) {
      result.push({ itemId: middle.itemId, quantity: scaled(middle.quantity, parts.own) });
    }
    result.push(...boss);
    if (parts.ingot) {
      const factor = recipe.tier >= config.ingotCapFromTier ? Math.min(1, parts.ingot) : parts.ingot;
      result.push({ itemId: ingot.itemId, quantity: scaled(ingot.quantity, factor) });
    }

    recipe.materials = result;
    recipe.hasSlotRecipe = true;
  });
}

/*
 * Różne ilości materiałów dla poszczególnych elementów pancerza (zbroja, spodnie,
 * tarcza, hełm, buty, rękawice) - patrz craftingBalance.slotQuantityMultipliers.
 */
function applyRecipeSlotQuantityMultipliers() {
  const multipliers = craftingBalance.slotQuantityMultipliers;
  const minimum = craftingBalance.slotQuantityMinimum || 5;

  if (typeof recipes === "undefined" || !multipliers) {
    return;
  }

  const resultIds = new Set(recipes.map((recipe) => recipe?.resultItemId));

  recipes.forEach((recipe) => {
    const multiplier = multipliers[recipe?.subcategory];

    if (
      recipe?.hasSlotRecipe ||
      !multiplier ||
      multiplier === 1 ||
      !Array.isArray(recipe.materials)
    ) {
      return;
    }

    recipe.materials.forEach((material) => {
      if (
        material.itemId === recipe.upgradeFromItemId ||
        resultIds.has(material.itemId) ||
        !(Number(material.quantity) >= minimum)
      ) {
        return;
      }

      material.quantity = Math.max(1, Math.round(material.quantity * multiplier));
    });
  });
}

function initializeEquipmentUpgradeData() {
  if (typeof recipes === "undefined" || typeof items === "undefined") {
    return;
  }

  recipes.forEach((recipe) => {
    const resultItem = items[recipe.resultItemId];

    if (!resultItem) {
      return;
    }

    const equipmentTypes = [
      "weapon",
      "shield",
      "helmet",
      "armor",
      "pants",
      "boots",
      "gloves",
      "ring",
      "amulet",
      "talisman",
    ];

    if (!equipmentTypes.includes(resultItem.type)) {
      return;
    }

    const sourceMaterial = (recipe.materials || []).find((material) => {
      const materialItem = items[material.itemId];

      if (!materialItem) {
        return false;
      }

      if (resultItem.type === "weapon") {
        return materialItem.type === "weapon";
      }

      return materialItem.type === resultItem.type;
    });

    if (!sourceMaterial) {
      return;
    }

    const presentation = craftingBalance.upgradePresentation[
      resultItem.requiredLevel
    ] || {
      rank: "special",
      rankLabel: "Specjalne ulepszenie",
    };

    recipe.upgradeFromItemId =
      recipe.upgradeFromItemId || sourceMaterial.itemId;

    recipe.equipmentUpgradeRank =
      recipe.equipmentUpgradeRank || presentation.rank;

    recipe.equipmentUpgradeRankLabel =
      recipe.equipmentUpgradeRankLabel || presentation.rankLabel;
  });
}

/*
 * Czasy ulepszeń sprzętu (od 0.2.5), liczone na jedną sztukę:
 *  - broń i elementy pancerza: ranga 1 = 30 s, ranga 2 = 2 min,
 *    rangi 3–12: 5 min → 20 min (rośnie z rangą),
 *  - biżuteria (pierścień, amulet, talizman), rangi 1–12: 5 s → 30 s,
 *  - elementy setów (Wzmocnienie, Burzowe hartowanie): 30 min / 60 min.
 * Materiały i narzędzia zawodowe zachowują swoje czasy. Czas skracają
 * bonusy szybkości wytwarzania (getRecipeCraftingDurationMs).
 */
const CRAFTING_TIME_RULES = {
  armsAndArmorSeconds: { first: 300, last: 1200 },
  // Start nowego gracza: rangi 1–2 są krótkie, pełna skala od rangi 3.
  armsAndArmorEarlySeconds: { 1: 30, 2: 120 },
  armsAndArmorFirstFullTier: 3,
  setSecondsByTier: { 13: 1800, 14: 3600 },
  lastOrdinaryTier: 12,
};

function getEquipmentUpgradeCraftingSeconds(recipe, resultItem) {
  const tier = Number(recipe?.tier) || 0;

  if (!resultItem || tier <= 0 || resultItem.toolType) {
    return null;
  }

  const setSeconds = CRAFTING_TIME_RULES.setSecondsByTier[tier];

  if (setSeconds) {
    return setSeconds;
  }

  /*
   * Biżuteria (pierścienie, amulety, talizmany) ma te same czasy co broń i pancerz
   * tej samej rangi - wcześniej miała osobną, bardzo krótką skalę 5-30 s.
   */
  const lastTier = CRAFTING_TIME_RULES.lastOrdinaryTier;
  const earlySeconds = CRAFTING_TIME_RULES.armsAndArmorEarlySeconds[tier];

  if (earlySeconds) {
    return earlySeconds;
  }

  const firstTier = CRAFTING_TIME_RULES.armsAndArmorFirstFullTier;
  const progress = Math.min(
    1,
    Math.max(0, (tier - firstTier) / (lastTier - firstTier)),
  );
  const range = CRAFTING_TIME_RULES.armsAndArmorSeconds;

  return Math.round(range.first + (range.last - range.first) * progress);
}

/* Jednorazowo po wczytaniu receptur: ilości półproduktów w sprzęcie i ich koszt złota. */
function applyHalfProductScaling() {
  if (typeof recipes === "undefined" || typeof items === "undefined") {
    return;
  }

  const scaleFor = (level) =>
    craftingBalance.halfProductScaling.find((entry) => (level || 1) >= entry.minLevel);
  const halfProducts = recipes.filter((recipe) => recipe.category === "materials");
  const halfIds = new Set(halfProducts.map((recipe) => recipe.resultItemId));

  recipes.forEach((recipe) => {
    const scale = scaleFor(recipe.requiredCraftingLevel);

    if (!scale || !CRAFTED_GEAR_TYPES.includes(items[recipe.resultItemId]?.type)) {
      return;
    }

    recipe.materials = recipe.materials.map((material) =>
      halfIds.has(material.itemId)
        ? { ...material, quantity: Math.ceil(material.quantity * scale.quantity) }
        : material,
    );
  });

  halfProducts.forEach((recipe) => {
    const scale = scaleFor(recipe.requiredCraftingLevel);

    if (scale && recipe.goldCost) {
      recipe.goldCost = Math.max(1, Math.round(recipe.goldCost * scale.gold));
    }
  });
}

function initializeEquipmentCraftingTimes() {
  if (typeof recipes === "undefined" || typeof items === "undefined") {
    return;
  }

  recipes.forEach((recipe) => {
    if (!recipe || !recipe.equipmentUpgradeRank) {
      return;
    }

    const seconds = getEquipmentUpgradeCraftingSeconds(
      recipe,
      items[recipe.resultItemId],
    );

    if (seconds) {
      recipe.craftingTimeSeconds = seconds;
    }
  });
}

/*
 * Wybór głównej statystyki broni (od 0.2.0): gracz wybiera ją osobno dla
 * każdego rodzaju broni (miecz, łuk, kostur...) przy pierwszym ulepszeniu.
 * Po pierwszym wytworzeniu wybór jest zablokowany i dziedziczą go wszystkie
 * kolejne rangi tego rodzaju.
 */
const WEAPON_MAIN_STAT_OPTIONS = [
  "strength",
  "dexterity",
  "intelligence",
  "endurance",
  "luck",
];

function getWeaponLineKey(item) {
  if (!item || item.type !== "weapon") {
    return null;
  }

  const itemId = item.baseItemId || item.id;
  const recipeList = Array.isArray(window.craftingWeaponRecipes)
    ? window.craftingWeaponRecipes
    : [];
  const recipe = recipeList.find((entry) => entry.resultItemId === itemId);

  return recipe ? recipe.subcategory || null : null;
}

function getDefaultWeaponMainStat(resultItem) {
  const config = craftingBalance.upgradeStats.mainStatByType.weapon;

  return config[resultItem.weaponType] || null;
}

function isWeaponMainStatLocked(lineKey) {
  return Boolean(lineKey && player.weaponMainStatLocked?.[lineKey]);
}

function setWeaponMainStatChoice(lineKey, stat) {
  if (
    !lineKey ||
    !WEAPON_MAIN_STAT_OPTIONS.includes(stat) ||
    isWeaponMainStatLocked(lineKey)
  ) {
    return false;
  }

  if (!player.weaponMainStats) {
    player.weaponMainStats = {};
  }

  player.weaponMainStats[lineKey] = stat;

  return true;
}

function lockWeaponMainStat(resultItem) {
  const lineKey = getWeaponLineKey(resultItem);

  if (!lineKey || isWeaponMainStatLocked(lineKey)) {
    return;
  }

  if (!player.weaponMainStats) {
    player.weaponMainStats = {};
  }

  if (!player.weaponMainStats[lineKey]) {
    player.weaponMainStats[lineKey] = getDefaultWeaponMainStat(resultItem);
  }

  if (!player.weaponMainStatLocked) {
    player.weaponMainStatLocked = {};
  }

  player.weaponMainStatLocked[lineKey] = true;
}

function getEquipmentUpgradeMainStat(resultItem) {
  if (!resultItem) {
    return null;
  }

  if (resultItem.type === "weapon") {
    const lineKey = getWeaponLineKey(resultItem);
    const chosen = lineKey ? player.weaponMainStats?.[lineKey] : null;

    if (WEAPON_MAIN_STAT_OPTIONS.includes(chosen)) {
      return chosen;
    }
  }

  const mainStatConfig =
    craftingBalance.upgradeStats.mainStatByType[resultItem.type];

  if (!mainStatConfig) {
    return null;
  }

  if (typeof mainStatConfig === "string") {
    return mainStatConfig;
  }

  return mainStatConfig[resultItem.weaponType] || null;
}

function getRandomEquipmentUpgradeStats(mainStat, itemType) {
  const allStats = craftingBalance.upgradeStats.all;

  if (itemType === "ring") {
    const firstStats = craftingBalance.upgradeStats.ring;

    const firstStat = firstStats[Math.floor(Math.random() * firstStats.length)];

    const availableStats = allStats.filter((stat) => stat !== firstStat);

    const shuffledStats = [...availableStats];

    for (let index = shuffledStats.length - 1; index > 0; index--) {
      const randomIndex = Math.floor(Math.random() * (index + 1));

      [shuffledStats[index], shuffledStats[randomIndex]] = [
        shuffledStats[randomIndex],
        shuffledStats[index],
      ];
    }

    const randomStatCount =
      craftingBalance.upgradeStats.randomStatCount.jewelry;

    return [firstStat, ...shuffledStats.slice(0, randomStatCount - 1)];
  }

  if (itemType === "amulet") {
    const firstStats = craftingBalance.upgradeStats.amulet;

    const firstStat = firstStats[Math.floor(Math.random() * firstStats.length)];

    const availableStats = allStats.filter((stat) => stat !== firstStat);

    const shuffledStats = [...availableStats];

    for (let index = shuffledStats.length - 1; index > 0; index--) {
      const randomIndex = Math.floor(Math.random() * (index + 1));

      [shuffledStats[index], shuffledStats[randomIndex]] = [
        shuffledStats[randomIndex],
        shuffledStats[index],
      ];
    }

    const randomStatCount =
      craftingBalance.upgradeStats.randomStatCount.jewelry;

    return [firstStat, ...shuffledStats.slice(0, randomStatCount - 1)];
  }

  const availableStats = allStats.filter((stat) => stat !== mainStat);

  const shuffledStats = [...availableStats];

  for (let index = shuffledStats.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(Math.random() * (index + 1));

    [shuffledStats[index], shuffledStats[randomIndex]] = [
      shuffledStats[randomIndex],
      shuffledStats[index],
    ];
  }

  return shuffledStats.slice(
    0,
    craftingBalance.upgradeStats.randomStatCount.equipment,
  );
}

function getEquipmentUpgradeStatRange(
  requiredLevel,
  isMainStat,
  itemType = null,
) {
  const levelSettings =
    craftingBalance.equipmentUpgrade.statRanges[requiredLevel];

  if (!levelSettings) {
    console.warn("Brak zakresu statystyk dla ulepszenia:", {
      requiredLevel,
      isMainStat,
      itemType,
    });

    return null;
  }

  const isJewelry = itemType === "ring" || itemType === "amulet";

  if (isJewelry) {
    return levelSettings.jewelryRandom;
  }

  return isMainStat ? levelSettings.main : levelSettings.random;
}

function getEquipmentUpgradeStatValue(
  requiredLevel,
  isMainStat,
  itemType = null,
) {
  const range = getEquipmentUpgradeStatRange(
    requiredLevel,
    isMainStat,
    itemType,
  );

  if (!range) {
    return 0;
  }

  return Math.floor(Math.random() * (range[1] - range[0] + 1)) + range[0];
}

function isStackableCraftingResult(recipe) {
  const resultItem =
    typeof items !== "undefined" ? items[recipe?.resultItemId] : null;

  if (!resultItem) {
    return false;
  }

  /*
   * Wyposażenie będzie obsługiwane
   * oddzielnie jako konkretny egzemplarz.
   */
  const equipmentTypes = [
    "weapon",
    "armor",
    "helmet",
    "chest",
    "legs",
    "pants",
    "boots",
    "gloves",
    "ring",
    "amulet",
    "talisman",
    "shield",
  ];

  return !equipmentTypes.includes(resultItem.type);
}

function getCraftingMasterpieceSuccessCount(completedCraftCount) {
  const masterpieceChance =
    typeof getCraftingMasterpieceChance === "function"
      ? getCraftingMasterpieceChance()
      : 0;

  return getCraftingOccurrenceCount(completedCraftCount, masterpieceChance);
}

function recoverCraftingMaterials(recipe, completedCraftCount) {
  if (!recipe || !Array.isArray(recipe.materials)) {
    return {
      recoveryCount: 0,
      fullRecoveryCount: 0,
    };
  }

  const recoveryChance =
    typeof getCraftingMaterialRecoveryChance === "function"
      ? getCraftingMaterialRecoveryChance()
      : 0;

  if (recoveryChance <= 0) {
    return {
      recoveryCount: 0,
      fullRecoveryCount: 0,
    };
  }

  /*
   * Liczba wykonań, w których
   * zadziałał zwykły odzysk.
   */
  const recoveryCount = getCraftingOccurrenceCount(
    completedCraftCount,
    recoveryChance,
  );

  if (recoveryCount <= 0) {
    return {
      recoveryCount: 0,
      fullRecoveryCount: 0,
    };
  }

  const fullRecoveryChance =
    typeof getCraftingFullRecoveryChance === "function"
      ? getCraftingFullRecoveryChance()
      : 0;

  /*
   * Spośród udanych odzysków losujemy,
   * które staną się pełnym odzyskiem.
   */
  const fullRecoveryCount = getCraftingOccurrenceCount(
    recoveryCount,
    fullRecoveryChance,
  );

  const normalRecoveryCount = recoveryCount - fullRecoveryCount;

  recipe.materials.forEach((material) => {
    const materialId = material.itemId;

    /*
     * Obsługujemy obie możliwe nazwy:
     *
     * quantity
     * amount
     */
    const recipeMaterialQuantity = Math.max(
      1,
      Math.floor(Number(material.quantity ?? material.amount ?? 1) || 1),
    );

    /*
     * Zwykły odzysk:
     * jedna sztuka materiału.
     *
     * Pełny odzysk:
     * pełny koszt tego materiału.
     */
    const returnedQuantity =
      normalRecoveryCount + fullRecoveryCount * recipeMaterialQuantity;

    if (materialId && returnedQuantity > 0) {
      addItemToInventory(materialId, returnedQuantity);
    }
  });

  return {
    recoveryCount: recoveryCount,

    fullRecoveryCount: fullRecoveryCount,
  };
}

function getAdditionalCraftingResultCount(completedCraftCount) {
  const extraResultChance =
    typeof getCraftingExtraResultChance === "function"
      ? getCraftingExtraResultChance()
      : 0;

  const successfulQualityChecks = getCraftingOccurrenceCount(
    completedCraftCount,
    extraResultChance,
  );

  if (successfulQualityChecks <= 0) {
    return 0;
  }

  const resultQuantityPerSuccess =
    typeof getCraftingExtraResultQuantity === "function"
      ? getCraftingExtraResultQuantity()
      : 1;

  return successfulQualityChecks * resultQuantityPerSuccess;
}

/*
 * Podstawowe statystyki wyposażenia, które zwiększa Arcydzieło.
 * Nie obejmuje ceny ani wymaganego poziomu.
 */
const MASTERPIECE_BASE_STAT_KEYS = [
  "damage",
  "armor",
  "strength",
  "dexterity",
  "intelligence",
  "endurance",
  "luck",
];

function applyMasterpieceBonusToItem(customItem, statPercent) {
  const safePercent = Math.max(0, Number(statPercent) || 0);

  customItem.masterpiece = true;
  customItem.masterpieceStatPercent = safePercent;
  customItem.name = "✨ Arcydzieło: " + customItem.name;

  MASTERPIECE_BASE_STAT_KEYS.forEach((stat) => {
    const baseValue = Number(customItem[stat]) || 0;

    if (baseValue <= 0) {
      return;
    }

    customItem[stat] = Math.ceil(baseValue * (1 + safePercent / 100));
  });
}

function createCustomEquipmentItem(resultItemId, options = {}) {
  const resultItem = items[resultItemId];

  if (!resultItem) {
    console.warn("Nie można utworzyć ulepszonego przedmiotu:", resultItemId);

    return null;
  }

  if (!player.customEquipment) {
    player.customEquipment = {};
  }

  const mainStat = getEquipmentUpgradeMainStat(resultItem);

  const randomStats = getRandomEquipmentUpgradeStats(mainStat, resultItem.type);

  const upgradedStats = {};

  if (mainStat) {
    upgradedStats[mainStat] = getEquipmentUpgradeStatValue(
      resultItem.requiredLevel,
      true,
      resultItem.type,
    );
  }

  randomStats.forEach((stat) => {
    upgradedStats[stat] = getEquipmentUpgradeStatValue(
      resultItem.requiredLevel,
      false,
      resultItem.type,
    );
  });

  const customItemId =
    "custom_equipment_" +
    Date.now() +
    "_" +
    Math.floor(Math.random() * 1000000);

  const customItem = {
    ...resultItem,

    id: customItemId,

    customEquipment: true,

    baseItemId: resultItemId,

    upgradeStats: upgradedStats,
  };

  /*
   * Arcydzieło zwiększa tylko podstawowe statystyki przedmiotu,
   * przed dodaniem losowych statystyk z ulepszenia.
   */
  if (options.masterpiece) {
    applyMasterpieceBonusToItem(customItem, options.masterpieceStatPercent);
  }

  Object.entries(upgradedStats).forEach(([stat, value]) => {
    customItem[stat] = (Number(customItem[stat]) || 0) + value;
  });

  player.customEquipment[customItemId] = customItem;

  items[customItemId] = customItem;

  return customItemId;
}

function createMasterpieceEquipmentItem(resultItemId, statPercent) {
  const resultItem = items[resultItemId];

  if (!resultItem) {
    return null;
  }

  if (!player.customEquipment) {
    player.customEquipment = {};
  }

  const customItemId =
    "custom_equipment_" +
    Date.now() +
    "_" +
    Math.floor(Math.random() * 1000000);

  const customItem = {
    ...resultItem,

    id: customItemId,

    customEquipment: true,

    baseItemId: resultItemId,
  };

  applyMasterpieceBonusToItem(customItem, statPercent);

  player.customEquipment[customItemId] = customItem;

  items[customItemId] = customItem;

  return customItemId;
}

/*
 * Arcydzieło (losowane po zakończeniu wytwarzania, więc nie da się go
 * „przelosować” anulowaniem) nie trafia od razu do plecaka: jest dopracowywane
 * 1–3 h (dłużej dla wyższych tierów). Nie blokuje kolejki i liczy się
 * także, gdy gra jest wyłączona.
 */
function getMasterpieceFinishingSeconds(recipe) {
  const range = craftingBalance.timing.masterpieceFinishingHours || {
    min: 1,
    max: 3,
  };

  const tier = Math.min(14, Math.max(1, Number(recipe?.tier) || 1));

  const hours = range.min + ((range.max - range.min) * (tier - 1)) / 13;

  return Math.round(hours * 3600);
}

function startMasterpieceFinishing(itemId, recipe) {
  ensureCraftingState();

  player.crafting.finishing.push({
    itemId: itemId,
    recipeId: recipe.id,
    readyAt: Date.now() + getMasterpieceFinishingSeconds(recipe) * 1000,
  });
}

function deliverFinishedMasterpieces(now = Date.now()) {
  if (
    !player.crafting ||
    !Array.isArray(player.crafting.finishing) ||
    player.crafting.finishing.length === 0
  ) {
    return 0;
  }

  const ready = player.crafting.finishing.filter(
    (entry) => Number(entry.readyAt) <= now,
  );

  if (ready.length === 0) {
    return 0;
  }

  player.crafting.finishing = player.crafting.finishing.filter(
    (entry) => Number(entry.readyAt) > now,
  );

  ready.forEach((entry) => {
    if (items[entry.itemId]) {
      addItemToInventory(entry.itemId, 1);

      if (typeof addSystemLog === "function") {
        addSystemLog(
          "✨ Arcydzieło gotowe: " + items[entry.itemId].name + ".",
          "crafting",
        );
      }

      if (typeof showNotification === "function") {
        showNotification(
          "✨ Arcydzieło gotowe: " + items[entry.itemId].name + ".",
          "success",
        );
      }
    }
  });

  if (typeof saveGame === "function") {
    saveGame();
  }

  if (typeof renderInventory === "function") {
    renderInventory();
  }

  if (typeof refreshCraftingView === "function") {
    refreshCraftingView();
  }

  return ready.length;
}

function addCompletedCraftingResults(recipe, completedCraftCount) {
  const safeCompletedCraftCount = Math.max(
    0,
    Math.floor(Number(completedCraftCount) || 0),
  );

  if (!recipe || safeCompletedCraftCount <= 0) {
    return {
      baseResultQuantity: 0,
      extraResultQuantity: 0,
      recoveredCraftCount: 0,
    };
  }

  const baseResultQuantity =
    getRecipeResultQuantity(recipe) * safeCompletedCraftCount;

  const extraResultQuantity = getAdditionalCraftingResultCount(
    safeCompletedCraftCount,
  );
  /* Arcydzieło dotyczy wyłącznie ekwipunku – materiały i półprodukty go nie dostają. */
  const masterpieceSuccessCount =
    !isStackableCraftingResult(recipe) &&
    typeof getCraftingMasterpieceSuccessCount === "function"
      ? getCraftingMasterpieceSuccessCount(safeCompletedCraftCount)
      : 0;

  const totalResultQuantity = baseResultQuantity + extraResultQuantity;

  const isEquipmentUpgrade = Boolean(
    recipe.upgradeFromItemId && recipe.equipmentUpgradeRank,
  );

  const resultIsEquipment = !isStackableCraftingResult(recipe);

  const masterpieceStatPercent =
    typeof getCraftingMasterpieceEquipmentStatPercent === "function"
      ? getCraftingMasterpieceEquipmentStatPercent()
      : 0;

  /*
   * Szczęśliwe wykonania zamieniają kolejne sztuki wyposażenia
   * w wersje Arcydzieło.
   */
  const masterpieceEquipmentCount =
    resultIsEquipment && masterpieceStatPercent > 0
      ? Math.min(masterpieceSuccessCount, totalResultQuantity)
      : 0;

  if (isEquipmentUpgrade) {
    lockWeaponMainStat(items[recipe.resultItemId]);

    for (let craftIndex = 0; craftIndex < totalResultQuantity; craftIndex++) {
      const customItemId = createCustomEquipmentItem(recipe.resultItemId, {
        masterpiece: craftIndex < masterpieceEquipmentCount,
        masterpieceStatPercent: masterpieceStatPercent,
      });

      if (customItemId) {
        if (craftIndex < masterpieceEquipmentCount) {
          startMasterpieceFinishing(customItemId, recipe);
        } else {
          addItemToInventory(customItemId, 1);
        }
      }
    }
  } else if (masterpieceEquipmentCount > 0) {
    for (let craftIndex = 0; craftIndex < totalResultQuantity; craftIndex++) {
      const itemId =
        craftIndex < masterpieceEquipmentCount
          ? createMasterpieceEquipmentItem(
              recipe.resultItemId,
              masterpieceStatPercent,
            )
          : recipe.resultItemId;

      if (itemId) {
        if (craftIndex < masterpieceEquipmentCount) {
          startMasterpieceFinishing(itemId, recipe);
        } else {
          addItemToInventory(itemId, 1);
        }
      }
    }
  } else {
    addItemToInventory(recipe.resultItemId, totalResultQuantity);
  }

  if (masterpieceEquipmentCount > 0 && typeof addSystemLog === "function") {
    addSystemLog(
      "✨ Arcydzieło! " +
        masterpieceEquipmentCount +
        (masterpieceEquipmentCount === 1 ? " sztuka" : " szt.") +
        " (statystyki +" +
        masterpieceStatPercent +
        "%) trafia do dopracowania – gotowe za " +
        formatCraftingTime(getMasterpieceFinishingSeconds(recipe)) +
        ".",
      "crafting",
    );
  }

  const recoveryResult = recoverCraftingMaterials(
    recipe,
    safeCompletedCraftCount,
  );
  const losslessWorkshopResult = recoverLosslessWorkshopMaterials(
    recipe,
    safeCompletedCraftCount,
  );

  const recoveredCraftCount = recoveryResult.recoveryCount;

  const fullRecoveryCount = recoveryResult.fullRecoveryCount;

  const craftingExp = getRecipeCraftingExp(recipe) * safeCompletedCraftCount;

  addCraftingExp(craftingExp);

  const refundedMaterials =
    typeof refundCraftingMaterialsFromTool === "function"
      ? refundCraftingMaterialsFromTool(recipe, safeCompletedCraftCount)
      : [];

  if (extraResultQuantity > 0 && typeof addSystemLog === "function") {
    addSystemLog(
      "✨ Kontrola jakości: dodatkowy rezultat x" + extraResultQuantity + ".",
      "crafting",
    );
  }

  if (recoveredCraftCount > 0 && typeof addSystemLog === "function") {
    addSystemLog(
      "📦 Odzyskano materiały z " +
        recoveredCraftCount +
        (recoveredCraftCount === 1 ? " wykonania." : " wykonań."),
      "crafting",
    );
  }

  if (fullRecoveryCount > 0 && typeof addSystemLog === "function") {
    addSystemLog(
      "♻️ Pełny odzysk materiałów z " +
        fullRecoveryCount +
        (fullRecoveryCount === 1 ? " wykonania." : " wykonań."),
      "crafting",
    );
  }
  if (
    losslessWorkshopResult.recoveryCount > 0 &&
    typeof addSystemLog === "function"
  ) {
    addSystemLog(
      "📦 Warsztat bez strat: pełny zwrot materiałów z " +
        losslessWorkshopResult.recoveryCount +
        (losslessWorkshopResult.recoveryCount === 1
          ? " wykonania."
          : " wykonań."),
      "crafting",
    );
  }

  return {
    baseResultQuantity: baseResultQuantity,

    extraResultQuantity: extraResultQuantity,

    recoveredCraftCount: recoveredCraftCount,

    fullRecoveryCount: fullRecoveryCount,

    masterpieceSuccessCount: masterpieceSuccessCount,

    masterpieceEquipmentCount: masterpieceEquipmentCount,

    losslessWorkshopRecoveryCount: losslessWorkshopResult.recoveryCount,

    refundedMaterials: refundedMaterials,
  };
}

function notifyCraftingQueueJobCompleted(recipe, job) {
  const resultItem = items[recipe.resultItemId];

  const resultName = resultItem?.name || recipe.name;

  const totalResultQuantity =
    getRecipeResultQuantity(recipe) * job.totalCraftCount;

  const isToolUpgrade =
    typeof isProfessionToolUpgradeRecipe === "function" &&
    isProfessionToolUpgradeRecipe(recipe) &&
    Boolean(recipe.upgradeFromItemId);

  const message = isToolUpgrade
    ? "Ulepszono narzędzie: " + resultName
    : "Wytworzono: " + resultName + " x" + totalResultQuantity;

  const logIcon = isToolUpgrade ? "🧰 " : "⚒️ ";

  if (typeof showNotification === "function") {
    showNotification(message, "success");
  }

  if (typeof addSystemLog === "function") {
    addSystemLog(logIcon + message + ".", "crafting");
  }

  if (typeof addCombatLog === "function") {
    addCombatLog(logIcon + message + ".");
  }
}

function activateCompletedProfessionToolUpgrade(recipe, job) {
  const upgrade = job?.professionToolUpgrade;

  if (
    !upgrade?.shouldReplaceActiveTool ||
    !upgrade.toolType ||
    player.professionTools?.[upgrade.toolType]
  ) {
    return false;
  }

  const resultItem = items[recipe.resultItemId];

  if (!resultItem || getInventoryItemQuantity(recipe.resultItemId) <= 0) {
    return false;
  }

  const professionLevel =
    typeof getProfessionLevelForTool === "function"
      ? getProfessionLevelForTool(upgrade.toolType)
      : 1;
  const requiredProfessionLevel = Math.max(
    1,
    Number(resultItem.requiredProfessionLevel) || 1,
  );

  if (professionLevel < requiredProfessionLevel) {
    return false;
  }

  player.professionTools[upgrade.toolType] = recipe.resultItemId;

  return true;
}

function getInstantCraftingCycleCount(completedCraftCount) {
  const instantCycleChance =
    typeof getCraftingInstantCycleChance === "function"
      ? getCraftingInstantCycleChance()
      : 0;

  /*
   * Pierwsze darmowe cykle pochodzą
   * z Produkcji seryjnej.
   */
  const baseInstantCycleCount = getCraftingOccurrenceCount(
    completedCraftCount,
    instantCycleChance,
  );

  if (baseInstantCycleCount <= 0) {
    return 0;
  }

  const secondCycleChance =
    typeof getCraftingSecondInstantCycleChance === "function"
      ? getCraftingSecondInstantCycleChance()
      : 0;

  /*
   * Bez finału zachowujemy dotychczasowe
   * działanie: pierwszy i ewentualnie
   * drugi darmowy cykl.
   */
  if (
    typeof isCraftingMassProductionActive !== "function" ||
    !isCraftingMassProductionActive()
  ) {
    const secondInstantCycleCount = getCraftingOccurrenceCount(
      baseInstantCycleCount,
      secondCycleChance,
    );

    return baseInstantCycleCount + secondInstantCycleCount;
  }

  /*
   * Z finałem każdy darmowy cykl może
   * uruchomić następny darmowy cykl.
   *
   * Łańcuch ma jednak twardy limit,
   * aby nie powstała nieskończona pętla.
   */
  const maximumBonusCyclesPerBaseCycle = Math.max(
    1,
    getCraftingMassProductionMaximumBonusCycles(),
  );

  let totalInstantCycleCount = 0;

  for (
    let baseCycleIndex = 0;
    baseCycleIndex < baseInstantCycleCount;
    baseCycleIndex++
  ) {
    /*
     * Pierwszy darmowy cykl już
     * został przyznany.
     */
    let chainCycleCount = 1;

    while (chainCycleCount < maximumBonusCyclesPerBaseCycle) {
      const chainContinues = Math.random() * 100 < secondCycleChance;

      if (!chainContinues) {
        break;
      }

      chainCycleCount++;
    }

    totalInstantCycleCount += chainCycleCount;
  }

  return totalInstantCycleCount;
}

function completeCraftingQueueCycle(
  job,
  completedCycleCount = 1,
  options = {},
) {
  if (!job) {
    return false;
  }

  const remainingCraftCount = job.totalCraftCount - job.completedCraftCount;

  if (remainingCraftCount <= 0) {
    return false;
  }

  const safeCompletedCycleCount = Math.min(
    remainingCraftCount,
    Math.max(1, Math.floor(Number(completedCycleCount) || 1)),
  );

  const firstCycleFinishesAt = job.cycleFinishesAt;

  const lastCompletedCycleFinishesAt =
    firstCycleFinishesAt +
    (safeCompletedCycleCount - 1) * job.craftingDurationMs;

  const recipe = getCraftingJobRecipe(job);

  if (!recipe) {
    cancelCraftingQueueJob(job.id);
    return false;
  }
  /*
   * Losujemy darmowe cykle na podstawie
   * liczby normalnie ukończonych cykli.
   */
  const instantCycleCount =
    typeof getInstantCraftingCycleCount === "function"
      ? getInstantCraftingCycleCount(safeCompletedCycleCount)
      : 0;

  /*
   * Sprawdzamy, ile sztuk pozostanie
   * po zaliczeniu normalnych cykli.
   */
  const remainingAfterNormalCycles = Math.max(
    0,
    job.totalCraftCount - job.completedCraftCount - safeCompletedCycleCount,
  );

  /*
   * Nie możemy zastosować większej liczby
   * darmowych cykli, niż pozostało sztuk.
   */
  const appliedInstantCycleCount = Math.min(
    instantCycleCount,
    remainingAfterNormalCycles,
  );

  /*
   * Łączna liczba rezultatów przyznawanych
   * w tym wywołaniu funkcji.
   */
  const totalCompletedCycleCount =
    safeCompletedCycleCount + appliedInstantCycleCount;

  const completionResult = job.outfit
    ? { resultQuantity: 1, finalCraftingExp: completeOutfitQueueJob(job), refundedMaterials: [] }
    : addCompletedCraftingResults(recipe, totalCompletedCycleCount);

  recordCraftingProgress(totalCompletedCycleCount);

  if (
    options.notify !== false &&
    completionResult &&
    Array.isArray(completionResult.refundedMaterials) &&
    completionResult.refundedMaterials.length > 0 &&
    typeof addSystemLog === "function"
  ) {
    const refundedMaterialsText = completionResult.refundedMaterials
      .map((material) => {
        const item = items[material.itemId];

        return (item?.name || material.itemId) + " x" + material.quantity;
      })
      .join(", ");

    addSystemLog(
      "🔨 Młot rzemieślniczy zwrócił materiały: " + refundedMaterialsText + ".",
      "crafting",
    );
  }

  job.completedCraftCount += totalCompletedCycleCount;

  const priorityJobId = player.crafting.priorityJobId;

  const priorityJobIndex = priorityJobId
    ? player.crafting.queue.findIndex((queueJob) => {
        return queueJob.id === priorityJobId;
      })
    : -1;

  const jobFinished = job.completedCraftCount >= job.totalCraftCount;

  if (!jobFinished && priorityJobIndex > 0) {
    const [priorityJob] = player.crafting.queue.splice(priorityJobIndex, 1);

    const currentJob = player.crafting.queue.shift();

    currentJob.cycleStartedAt = 0;
    currentJob.cycleFinishesAt = 0;

    priorityJob.cycleStartedAt = 0;
    priorityJob.cycleFinishesAt = 0;

    player.crafting.queue.unshift(priorityJob);

    player.crafting.queue.splice(1, 0, currentJob);

    player.crafting.priorityJobId = null;

    startNextCraftingQueueJob(lastCompletedCycleFinishesAt, { persist: false });

    if (options.persist !== false && typeof saveGame === "function") {
      saveGame();
    }

    if (options.render !== false && typeof render === "function") {
      render();
    }

    /*
     * Po przestawieniu kolejki trzeba odświeżyć widok craftingu,
     * inaczej nazwa aktywnej pracy i lista kolejki pokazują
     * poprzednie zadanie przez cały następny cykl.
     */
    if (options.render !== false && typeof refreshCraftingView === "function") {
      refreshCraftingView();
    }

    return {
      completedCycleCount: safeCompletedCycleCount,
      jobFinished: false,
      recipeId: recipe.id,
      resultItemId: recipe.resultItemId,
      completionResult,
    };
  }

  if (jobFinished) {
    activateCompletedProfessionToolUpgrade(recipe, job);

    /* Strój sam ogłasza ukończenie. */
    if (options.notify !== false && !job.outfit) {
      notifyCraftingQueueJobCompleted(recipe, job);
    }

    const queue = getCraftingQueue();

    const jobIndex = queue.findIndex((queueJob) => {
      return queueJob.id === job.id;
    });

    if (jobIndex !== -1) {
      queue.splice(jobIndex, 1);
    }

    /*
     * Zakończone zadanie nie zostawia już cyklu do przestawienia,
     * więc zadanie z priorytetem przenosimy na początek kolejki,
     * zanim wystartuje następne.
     */
    const finishedPriorityJobId = player.crafting.priorityJobId;

    if (finishedPriorityJobId) {
      const finishedPriorityIndex = queue.findIndex((queueJob) => {
        return queueJob.id === finishedPriorityJobId;
      });

      if (finishedPriorityIndex > 0) {
        const [priorityJob] = queue.splice(finishedPriorityIndex, 1);

        queue.unshift(priorityJob);
      }

      player.crafting.priorityJobId = null;
    }
  }

  if (jobFinished) {
    startNextCraftingQueueJob(lastCompletedCycleFinishesAt, {
      persist: options.persist !== false,
    });
  } else {
    job.cycleStartedAt = lastCompletedCycleFinishesAt;

    job.cycleFinishesAt = lastCompletedCycleFinishesAt + job.craftingDurationMs;
  }

  if (options.persist !== false && typeof saveGame === "function") {
    saveGame();
  }

  if (options.render !== false && typeof render === "function") {
    render();
  }

  /* Po ukończeniu stroju karta zmienia stopień, więc przerysowujemy ją od razu (także pod kursorem). */
  if (options.render !== false && job.outfit && typeof renderCrafting === "function") {
    renderCrafting();
  } else if (options.render !== false && typeof refreshCraftingView === "function") {
    refreshCraftingView();
  }

  return {
    completedCycleCount: safeCompletedCycleCount,
    jobFinished,
    recipeId: recipe.id,
    resultItemId: recipe.resultItemId,
    completionResult,
  };
}

function updateCraftingJob() {
  deliverFinishedMasterpieces();

  if (typeof updateMasterpieceFinishingUI === "function") {
    updateMasterpieceFinishingUI();
  }

  const queueJob = getActiveCraftingQueueJob();

  if (queueJob) {
    const cycleNotStarted =
      queueJob.cycleStartedAt <= 0 || queueJob.cycleFinishesAt <= 0;

    if (cycleNotStarted) {
      startNextCraftingQueueJob();
      return;
    }

    const dueCycleCount = getDueCraftingCycleCount(queueJob);

    if (dueCycleCount > 0) {
      completeCraftingQueueCycle(queueJob, dueCycleCount);

      return;
    }

    if (typeof updateCraftingProgressUI === "function") {
      updateCraftingProgressUI();
    }

    return;
  }
}

function startCraftingTimer() {
  if (craftingIntervalId !== null || typeof setInterval !== "function") {
    return;
  }

  craftingIntervalId = setInterval(updateCraftingJob, 100);
}

function unlockRecipe(recipeId) {
  const recipe = recipes.find((recipe) => {
    return recipe.id === recipeId;
  });

  if (!recipe) {
    console.warn("Nie znaleziono receptury:", recipeId);

    return;
  }

  if (recipe.requiresScroll === false) {
    console.warn("Ta receptura jest dostępna od razu:", recipe.name);

    return;
  }

  if (isRecipeUnlocked(recipeId)) {
    if (typeof showNotification === "function") {
      showNotification("Ta receptura jest już odblokowana.", "error");
    }

    return;
  }

  const recipeScroll = getRecipeScrollItem(recipeId);

  if (!recipeScroll) {
    console.warn("Nie znaleziono zwoju receptury:", recipeId);

    return;
  }

  const ownedScrolls = getInventoryItemQuantity(recipeScroll.id);

  if (ownedScrolls <= 0) {
    if (typeof showNotification === "function") {
      showNotification("Nie posiadasz tej receptury.", "error");
    }

    return;
  }

  const unlockCost = recipe.unlockCost || 0;

  if (player.gold < unlockCost) {
    if (typeof showNotification === "function") {
      showNotification(
        `Nie masz wystarczająco złota. Potrzebujesz ${unlockCost} 💰.`,
        "error",
      );
    }

    return;
  }

  if (!Array.isArray(player.unlockedRecipes)) {
    player.unlockedRecipes = [];
  }

  player.gold -= unlockCost;

  removeItemFromInventory(recipeScroll.id, 1);

  player.unlockedRecipes.push(recipeId);

  if (typeof showNotification === "function") {
    showNotification(`Odblokowano recepturę: ${recipe.name}`, "success");
  }

  if (typeof addCombatLog === "function") {
    addCombatLog("📜 Odblokowano recepturę: " + recipe.name + ".");
  }

  if (typeof addSystemLog === "function") {
    addSystemLog(
      "📜 Odblokowano recepturę: " +
        recipe.name +
        " za " +
        unlockCost +
        " złota.",
      "recipe",
    );
  }

  saveGame();
  render();

  if (typeof refreshCraftingView === "function") {
    refreshCraftingView();
  }
}

startCraftingTimer();

initializeCraftingLocationMaterials();
mergeDuplicateRecipeMaterials();
applyRecipeMaterialQuantityOverrides();
applySlotRecipeVariety();
applyRecipeSlotQuantityMultipliers();
initializeEquipmentUpgradeData();
applyHalfProductScaling();
initializeEquipmentCraftingTimes();
