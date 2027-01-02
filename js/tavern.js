function getDefaultTavernState() {
    return {
        kitchen:
            typeof getDefaultCookingTavernState === "function"
                ? getDefaultCookingTavernState()
                : null,
        activeJob: null,
        lastCompletedJob: null,
        completedJobs: 0,
        statistics: {
            totalGoldSpent: 0,
            totalJobsCompleted: 0
        }
    };
}

function ensureTavernState() {
    if (
        !player.tavern ||
        typeof player.tavern !== "object"
    ) {
        player.tavern = getDefaultTavernState();
    }

    /* Migracja: zamówienia i renoma przeniesione z player.cooking.tavern. */
    if (
        !player.tavern.kitchen ||
        typeof player.tavern.kitchen !== "object"
    ) {
        const legacyKitchen = player.cooking?.tavern;

        player.tavern.kitchen =
            legacyKitchen && typeof legacyKitchen === "object"
                ? legacyKitchen
                : getDefaultCookingTavernState();
    }

    if (
        player.cooking &&
        typeof player.cooking === "object" &&
        "tavern" in player.cooking
    ) {
        delete player.cooking.tavern;
    }

    if (
        !player.tavern.statistics ||
        typeof player.tavern.statistics !== "object"
    ) {
        player.tavern.statistics = {
            totalGoldSpent: 0,
            totalJobsCompleted: 0
        };
    }

    if (
        typeof player.tavern.lastCompletedJob !== "object"
    ) {
        player.tavern.lastCompletedJob = null;
    }

    if (
        typeof player.tavern.lastResult !== "object"
    ) {
        player.tavern.lastResult = null;
    }

    player.tavern.completedJobs =
        Math.max(
            0,
            Math.floor(
                Number(player.tavern.completedJobs) || 0
            )
        );

    player.tavern.statistics.totalGoldSpent =
        Math.max(
            0,
            Math.floor(
                Number(player.tavern.statistics.totalGoldSpent) || 0
            )
        );

    player.tavern.statistics.totalJobsCompleted =
        Math.max(
            0,
            Math.floor(
                Number(player.tavern.statistics.totalJobsCompleted) || 0
            )
        );
}

function getTavernAdventurer(adventurerId) {
    if (
        typeof tavernAdventurers === "undefined" ||
        !Array.isArray(tavernAdventurers)
    ) {
        return null;
    }

    return (
        tavernAdventurers.find(adventurer => {
            return adventurer.id === adventurerId;
        }) || null
    );
}

function getTavernActivityLabel(activityType) {
    if (activityType === "mining") {
        return "Kopalnia";
    }

    if (activityType === "herbalism") {
        return "Zielarstwo";
    }

    if (activityType === "fishing") {
        return "Łowienie";
    }
    if (activityType === "hunting") {
        return "Polowanie";
    }

    return "Aktywność";
}

function getUnlockedTavernAreas(activityType) {
    if (activityType === "mining") {
        if (typeof ensureMiningState === "function") {
            ensureMiningState();
        }

        return miningAreas.filter(area => {
            const requiredLevel =
                Math.max(
                    1,
                    Math.floor(
                        Number(area.requiredMiningLevel) || 1
                    )
                );

            return player.mining.level >= requiredLevel;
        });
    }

    if (activityType === "herbalism") {
        if (typeof ensureHerbalismState === "function") {
            ensureHerbalismState();
        }

        return herbalismAreas.filter(area => {
            const requiredLevel =
                Math.max(
                    1,
                    Math.floor(
                        Number(area.requiredHerbalismLevel) || 1
                    )
                );

            return player.herbalism.level >= requiredLevel;
        });
    }

    if (activityType === "fishing") {
        if (typeof ensureFishingState === "function") {
            ensureFishingState();
        }

        return fishingAreas.filter(area => {
            const requiredLevel =
                Math.max(
                    1,
                    Math.floor(
                        Number(area.requiredFishingLevel) || 1
                    )
                );

            return player.fishing.level >= requiredLevel;
        });
    }
    if (activityType === "hunting") {
        if (
            typeof locations === "undefined" ||
            !locations
        ) {
            return [];
        }

        const locationList =
            Array.isArray(locations)
                ? locations
                : Object.keys(locations).map(locationId => {
                    return {
                        ...locations[locationId],
                        id: locations[locationId].id || locationId
                    };
                });

        return locationList.filter(location => {
            const requiredLevel =
                Math.max(
                    1,
                    Math.floor(
                        Number(location.requiredLevel) || 1
                    )
                );

            return player.level >= requiredLevel;
        });
    }

    return [];
}

function getTavernArea(activityType, areaId) {
    const areas =
        getUnlockedTavernAreas(activityType);

    return (
        areas.find(area => {
            return area.id === areaId;
        }) || null
    );
}



function getTavernTimeRemainingSeconds() {
    ensureTavernState();

    if (!player.tavern.activeJob) {
        return 0;
    }

    return Math.max(
        0,
        Math.ceil(
            (
                player.tavern.activeJob.finishesAt -
                Date.now()
            ) / 1000
        )
    );
}

function getTavernRenownLevel() {
    ensureTavernState();

    return Math.max(
        1,
        Math.floor(
            Number(player.tavern.kitchen?.level) || 1
        )
    );
}

function getTavernContractTier(tierId) {
    return (
        tavernContractTiers.find(tier => tier.id === tierId) ||
        null
    );
}

function isTavernContractTierUnlocked(tier) {
    return (
        !!tier &&
        getTavernRenownLevel() >= tier.requiredRenown
    );
}

/* Potrawy w ekwipunku, od najtańszych (te idą na prowiant). */
function getTavernProvisionEntries() {
    return (player.inventory || [])
        .filter(entry => {
            return (
                entry &&
                entry.quantity > 0 &&
                items[entry.itemId]?.type === "food"
            );
        })
        .sort((first, second) => {
            return (
                (Number(items[first.itemId].value) || 0) -
                (Number(items[second.itemId].value) || 0)
            );
        });
}

function getTavernProvisionCount() {
    return getTavernProvisionEntries().reduce(
        (total, entry) => total + entry.quantity,
        0
    );
}

/*
 * Zużywa prowiant na kontrakt. Wybrane danie (preferredItemId) idzie w pierwszej
 * kolejności, resztę uzupełniają najtańsze potrawy. Zwraca listę zużytych dań.
 */
function consumeTavernProvisions(count, preferredItemId = null) {
    let left = count;
    const used = [];

    const entries = getTavernProvisionEntries();

    if (preferredItemId) {
        entries.sort((first, second) => {
            return (
                (second.itemId === preferredItemId ? 1 : 0) -
                (first.itemId === preferredItemId ? 1 : 0)
            );
        });
    }

    entries.forEach(entry => {
        if (left <= 0) {
            return;
        }

        const take = Math.min(left, entry.quantity);

        removeItemFromInventory(entry.itemId, take);
        used.push({ itemId: entry.itemId, quantity: take });
        left -= take;
    });

    return left <= 0 ? used : null;
}

function getTavernSpecialChance(tier) {
    return Math.min(
        90,
        tier.specialChancePercent +
        (
            getTavernRenownLevel() >= TAVERN_RARE_REWARD_RENOWN
                ? TAVERN_RARE_REWARD_BONUS_PERCENT
                : 0
        )
    );
}

function rollTavernSpecialReward(activityType) {
    if (activityType === "mining") {
        return "tavern_geode";
    }

    if (activityType === "herbalism") {
        const plants =
            typeof gardenPlantDefinitions !== "undefined"
                ? gardenPlantDefinitions
                : [];

        if (plants.length === 0) {
            return null;
        }

        return (
            plants[
                Math.floor(Math.random() * plants.length)
            ].id + "_seed"
        );
    }

    if (activityType === "fishing") {
        const treasures =
            Object.values(items).filter(item => {
                return item.type === "fishing_treasure";
            });

        if (treasures.length === 0) {
            return null;
        }

        return treasures[
            Math.floor(Math.random() * treasures.length)
        ].id;
    }

    if (activityType === "hunting") {
        return "hunter_trophy";
    }

    return null;
}

function hireTavernAdventurer(
    adventurerId,
    areaId,
    tierId = "short",
    preferredProvisionId = null
) {
    ensureTavernState();

    if (player.tavern.activeJob) {
        if (typeof showNotification === "function") {
            showNotification(
                "Masz już aktywny kontrakt z karczmy.",
                "error"
            );
        }

        return false;
    }

    if (
        player.tavern.lastCompletedJob &&
        player.tavern.lastCompletedJob.claimed !== true
    ) {
        if (typeof showNotification === "function") {
            showNotification(
                "Najpierw odbierz łupy z poprzedniego kontraktu.",
                "error"
            );
        }

        return false;
    }

    const adventurer =
        getTavernAdventurer(adventurerId);

    if (!adventurer) {
        console.warn(
            "Nie znaleziono specjalisty:",
            adventurerId
        );

        return false;
    }

    const tier = getTavernContractTier(tierId);

    if (!tier) {
        return false;
    }

    if (!isTavernContractTierUnlocked(tier)) {
        if (typeof showNotification === "function") {
            showNotification(
                "Ten kontrakt wymaga renomy karczmy " +
                tier.requiredRenown + ".",
                "error"
            );
        }

        return false;
    }

    const area =
        getTavernArea(
            adventurer.activityType,
            areaId
        );

    if (!area) {
        if (typeof showNotification === "function") {
            showNotification(
                "Ten obszar nie jest jeszcze odblokowany.",
                "error"
            );
        }

        return false;
    }

    if (player.gold < tier.goldCost) {
        if (typeof showNotification === "function") {
            showNotification(
                "Brakuje złota na kontrakt.",
                "error"
            );
        }

        return false;
    }

    if (getTavernProvisionCount() < tier.dishes) {
        if (typeof showNotification === "function") {
            showNotification(
                "Brakuje prowiantu: potrzeba ugotowanych potraw x" +
                tier.dishes + ".",
                "error"
            );
        }

        return false;
    }

    const now = Date.now();

    player.gold -= tier.goldCost;
    const usedProvisions =
        consumeTavernProvisions(tier.dishes, preferredProvisionId) || [];

    player.tavern.activeJob = {
        adventurerId: adventurer.id,
        activityType: adventurer.activityType,
        areaId: area.id,
        startedAt: now,
        finishesAt: now + tier.hours * 60 * 60 * 1000,
        hireCost: tier.goldCost,
        tierId: tier.id,
        specialChancePercent: getTavernSpecialChance(tier),
        specialQuantity: tier.specialQuantity || 1,
        efficiencyPercent: tier.efficiencyPercent
    };

    player.tavern.statistics.totalGoldSpent +=
        tier.goldCost;

    if (typeof addSystemLog === "function") {
        addSystemLog(
            adventurer.icon +
            " Kontrakt (" + tier.hours + " h): " +
            adventurer.name +
            " – " +
            area.name +
            ".",
            "tavern"
        );
    }

    if (typeof showNotification === "function") {
        showNotification(
            "Podpisano kontrakt: " + adventurer.name +
            (
                usedProvisions.length > 0
                    ? " (prowiant: " + usedProvisions.map(entry => {
                        return (items[entry.itemId]?.name || entry.itemId) + " ×" + entry.quantity;
                    }).join(", ") + ")"
                    : ""
            ) + ".",
            "success"
        );
    }

    saveGame();

    if (typeof renderAdventurersTavern === "function") {
        renderAdventurersTavern();
    }

    if (typeof updateAdventurersTavernTimer === "function") {
        updateAdventurersTavernTimer();
    }

    if (typeof render === "function") {
        render();
    }

    return true;
}

function cancelTavernJob() {
    ensureTavernState();

    if (!player.tavern.activeJob) {
        return false;
    }

    const job =
        player.tavern.activeJob;

    const adventurer =
        getTavernAdventurer(
            job.adventurerId
        );

    player.tavern.activeJob = null;

    if (typeof addSystemLog === "function") {
        addSystemLog(
            "↩️ Anulowano zlecenie śmiałka: " +
            (
                adventurer?.name ||
                "nieznany śmiałek"
            ) +
            ".",
            "tavern"
        );
    }

    if (typeof showNotification === "function") {
        showNotification(
            "Anulowano zlecenie śmiałka.",
            "success"
        );
    }

    saveGame();

    if (typeof renderAdventurersTavern === "function") {
        renderAdventurersTavern();
    }

    return true;
}











function openTavernScreen() {
    ensureTavernState();

    if (
        typeof checkTavernJobCompletion === "function"
    ) {
        checkTavernJobCompletion({
            render: false
        });
    }

    if (typeof showScreen === "function") {
        showScreen("screen-tavern");
    }

    if (typeof renderTavern === "function") {
        renderTavern();
    }

    if (
        typeof renderAdventurersTavern === "function"
    ) {
        renderAdventurersTavern();
    }
}



function getTavernJobAreaDefinition(job) {
    if (!job) {
        return null;
    }

    if (job.activityType === "mining") {
        return typeof getMiningArea === "function"
            ? getMiningArea(job.areaId)
            : null;
    }

    if (job.activityType === "herbalism") {
        return typeof getHerbalismArea === "function"
            ? getHerbalismArea(job.areaId)
            : null;
    }

    if (job.activityType === "fishing") {
        return typeof getFishingArea === "function"
            ? getFishingArea(job.areaId)
            : null;
    }
    if (job.activityType === "hunting") {
        if (
            typeof locations === "undefined" ||
            !locations
        ) {
            return null;
        }

        if (Array.isArray(locations)) {
            return (
                locations.find(location => {
                    return location.id === job.areaId;
                }) || null
            );
        }

        return locations[job.areaId] || null;
    }
    return null;
}

function rollWeightedTavernDrop(drops) {
    if (
        !Array.isArray(drops) ||
        drops.length === 0
    ) {
        return null;
    }

    const totalWeight =
        drops.reduce((total, drop) => {
            return total + Math.max(
                0,
                Number(drop.weight) || 0
            );
        }, 0);

    if (totalWeight <= 0) {
        return null;
    }

    let roll =
        Math.random() * totalWeight;

    for (const drop of drops) {
        roll -= Math.max(
            0,
            Number(drop.weight) || 0
        );

        if (roll <= 0) {
            return drop;
        }
    }

    return drops[drops.length - 1];
}

function rollTavernRewardDrop(job, area) {
    if (!job || !area) {
        return null;
    }

    const rareChance =
        Math.max(
            0,
            Number(area.rareChance) || 0
        );

    const exceptionalChance =
        Math.max(
            0,
            Number(area.exceptionalChance) || 0
        );

    const treasureChance =
        Math.max(
            0,
            Number(area.treasureChance) || 0
        );

    if (
        job.activityType === "fishing" &&
        Array.isArray(area.treasureDrops) &&
        Math.random() * 100 < treasureChance
    ) {
        return rollWeightedTavernDrop(
            area.treasureDrops
        );
    }

    if (
        Array.isArray(area.exceptionalDrops) &&
        Math.random() * 100 < exceptionalChance
    ) {
        return rollWeightedTavernDrop(
            area.exceptionalDrops
        );
    }

    if (
        Array.isArray(area.rareDrops) &&
        Math.random() * 100 < rareChance
    ) {
        return rollWeightedTavernDrop(
            area.rareDrops
        );
    }

    return rollWeightedTavernDrop(
        area.basicDrops || []
    );
}

function getTavernJobCycleCount(job, area) {
    if (!job || !area) {
        return 0;
    }

    const startedAt =
        Math.max(
            0,
            Number(job.startedAt) || 0
        );

    const finishesAt =
        Math.max(
            startedAt,
            Number(job.finishesAt) || startedAt
        );

    const durationSeconds =
        Math.max(
            1,
            Math.floor(
                (finishesAt - startedAt) / 1000
            )
        );

    const areaCycleSeconds =
        Math.max(
            1,
            Math.floor(
                Number(area.durationSeconds) || 10
            )
        );

    const fullPlayerCycles =
        Math.floor(
            durationSeconds / areaCycleSeconds
        );

    const efficiencyPercent =
        Math.max(
            1,
            Number(job.efficiencyPercent) || 10
        );

    return Math.max(
        1,
        Math.floor(
            fullPlayerCycles *
            efficiencyPercent /
            100
        )
    );
}

function addTavernRewardToList(rewards, itemId, quantity) {
    if (!itemId || quantity <= 0) {
        return;
    }

    const existingReward =
        rewards.find(reward => {
            return reward.itemId === itemId;
        });

    if (existingReward) {
        existingReward.quantity += quantity;
        return;
    }

    rewards.push({
        itemId,
        quantity
    });
}

function getTavernHuntingEnemies(location) {
    if (!location) {
        return [];
    }

    if (Array.isArray(location.enemies)) {
        return location.enemies;
    }

    if (Array.isArray(location.monsters)) {
        return location.monsters;
    }

    if (Array.isArray(location.enemyIds)) {
        return location.enemyIds
            .map(enemyId => {
                if (
                    typeof enemies !== "undefined" &&
                    enemies &&
                    enemies[enemyId]
                ) {
                    return enemies[enemyId];
                }

                return null;
            })
            .filter(Boolean);
    }

    return [];
}

function rollTavernHuntingEnemy(location) {
    const enemiesList =
        getTavernHuntingEnemies(location);

    if (enemiesList.length === 0) {
        return null;
    }

    const randomIndex =
        Math.floor(
            Math.random() * enemiesList.length
        );

    return enemiesList[randomIndex];
}

function addTavernGoldRewardToList(rewards, quantity) {
    const safeQuantity =
        Math.max(
            0,
            Math.floor(
                Number(quantity) || 0
            )
        );

    if (safeQuantity <= 0) {
        return;
    }

    const existingReward =
        rewards.find(reward => {
            return reward.type === "gold";
        });

    if (existingReward) {
        existingReward.quantity += safeQuantity;
        return;
    }

    rewards.push({
        type: "gold",
        quantity: safeQuantity
    });
}

function rollTavernEnemyLoot(enemyData, rewards) {
    if (
        !enemyData ||
        !Array.isArray(enemyData.loot)
    ) {
        return;
    }

    enemyData.loot.forEach(lootEntry => {
        const chance =
            Math.max(
                0,
                Number(
                    lootEntry.chance ||
                    lootEntry.dropChance ||
                    0
                ) || 0
            );

        if (
            chance > 0 &&
            Math.random() * 100 > chance
        ) {
            return;
        }

        const itemId =
            lootEntry.itemId ||
            lootEntry.item ||
            lootEntry.id;

        if (!itemId) {
            return;
        }

        const minQuantity =
            Math.max(
                1,
                Math.floor(
                    Number(
                        lootEntry.minQuantity ||
                        lootEntry.quantity ||
                        1
                    ) || 1
                )
            );

        const maxQuantity =
            Math.max(
                minQuantity,
                Math.floor(
                    Number(
                        lootEntry.maxQuantity ||
                        lootEntry.quantity ||
                        minQuantity
                    ) || minQuantity
                )
            );

        const quantity =
            minQuantity +
            Math.floor(
                Math.random() *
                (
                    maxQuantity -
                    minQuantity +
                    1
                )
            );

        addTavernRewardToList(
            rewards,
            itemId,
            quantity
        );
    });
}

function generateTavernHuntingRewards(job, location) {
    const rewards = [];

    const cycleCount =
        getTavernJobCycleCount(
            job,
            {
                ...location,
                durationSeconds:
                    location.durationSeconds || 60
            }
        );

    for (
        let index = 0;
        index < cycleCount;
        index++
    ) {
        const enemyData =
            rollTavernHuntingEnemy(location);

        if (!enemyData) {
            continue;
        }

        const enemyGold =
            Math.max(
                0,
                Math.floor(
                    (Number(enemyData.gold) || 0) *
                    (
                        typeof getLocationRewardMultiplier === "function"
                            ? getLocationRewardMultiplier(location.id)
                            : 1
                    )
                )
            );

        addTavernGoldRewardToList(
            rewards,
            enemyGold
        );

        rollTavernEnemyLoot(
            enemyData,
            rewards
        );
    }

    return rewards;
}

function rollTavernSpecialRewardInto(rewards, job) {
    const chance =
        Math.max(
            0,
            Number(job.specialChancePercent) || 0
        );

    if (chance <= 0 || Math.random() * 100 >= chance) {
        return;
    }

    const itemId =
        rollTavernSpecialReward(job.activityType);

    if (itemId && items[itemId]) {
        addTavernRewardToList(
            rewards,
            itemId,
            Math.max(1, Math.floor(Number(job.specialQuantity) || 1))
        );
    }
}

function generateTavernJobRewards(job) {
    const area =
        getTavernJobAreaDefinition(job);

    if (!job || !area) {
        return [];
    }

    if (job.activityType === "hunting") {
        const huntingRewards =
            generateTavernHuntingRewards(
                job,
                area
            );

        rollTavernSpecialRewardInto(huntingRewards, job);

        return huntingRewards;
    }

    const cycleCount =
        getTavernJobCycleCount(
            job,
            area
        );

    const rewards = [];

    rollTavernSpecialRewardInto(rewards, job);

    for (
        let index = 0;
        index < cycleCount;
        index++
    ) {
        const drop =
            rollTavernRewardDrop(
                job,
                area
            );

        if (!drop || !drop.itemId) {
            continue;
        }

        addTavernRewardToList(
            rewards,
            drop.itemId,
            1
        );
    }

    return rewards;
}

function getTavernRewardsText(rewards) {
    if (
        !Array.isArray(rewards) ||
        rewards.length === 0
    ) {
        return "brak łupów";
    }

    return rewards
        .map(reward => {
            if (reward.type === "gold") {
                return (
                    "Złoto x" +
                    reward.quantity
                );
            }

            const item =
                typeof items !== "undefined"
                    ? items[reward.itemId]
                    : null;

            return (
                (item?.name || reward.itemId) +
                " x" +
                reward.quantity
            );
        })
        .join(", ");
}

function completeTavernJob(options = {}) {
    ensureTavernState();

    const job =
        player.tavern.activeJob;

    if (!job) {
        return false;
    }

    if (Date.now() < job.finishesAt) {
        return false;
    }

    const adventurer =
        getTavernAdventurer(
            job.adventurerId
        );

    const area =
        getTavernJobAreaDefinition(job);

    const rewards =
        generateTavernJobRewards(job);

    if (
        player.tavern.lastCompletedJob &&
        player.tavern.lastCompletedJob.claimed !== true
    ) {
        claimTavernLastReturn();
    }

    player.tavern.lastCompletedJob = {
        adventurerId: job.adventurerId,
        activityType: job.activityType,
        areaId: job.areaId,
        tierId: job.tierId,
        completedAt: Date.now(),
        rewards: rewards,
        claimed: false
    };

    player.tavern.activeJob = null;
    player.tavern.completedJobs++;

    player.tavern.statistics.totalJobsCompleted =
        Math.max(
            0,
            Math.floor(
                Number(
                    player.tavern.statistics.totalJobsCompleted
                ) || 0
            )
        ) + 1;

    const rewardsText =
        getTavernRewardsText(rewards);

    if (typeof addSystemLog === "function") {
        addSystemLog(
            "🍺 Śmiałek wrócił z pracy: " +
            (
                adventurer?.name ||
                "nieznany śmiałek"
            ) +
            " z obszaru " +
            (
                area?.name ||
                job.areaId
            ) +
            ". Zdobyto: " +
            rewardsText +
            ".",
            "tavern"
        );
    }

    if (
        options.silent !== true &&
        typeof showNotification === "function"
    ) {
        showNotification(
            "Śmiałek wrócił z łupami!",
            "success"
        );
    }

    saveGame();

    if (
        options.render !== false &&
        typeof renderAdventurersTavern === "function"
    ) {
        renderAdventurersTavern();
    }

    if (
        options.render !== false &&
        typeof renderInventory === "function"
    ) {
        renderInventory();
    }

    return true;
}

function checkTavernJobCompletion(options = {}) {
    return completeTavernJob(options);
}

function processOfflineTavernProgress(
    savedAt,
    currentTime = Date.now()
) {
    if (
        typeof ensureTavernState !== "function" ||
        typeof completeTavernJob !== "function"
    ) {
        return null;
    }

    ensureTavernState();

    const job =
        player.tavern.activeJob;

    if (!job) {
        return null;
    }

    const jobFinishedAt =
        Math.max(
            0,
            Number(job.finishesAt) || 0
        );

    if (
        jobFinishedAt <= 0 ||
        jobFinishedAt > currentTime
    ) {
        return null;
    }

    const adventurer =
        typeof getTavernAdventurer === "function"
            ? getTavernAdventurer(job.adventurerId)
            : null;

    const area =
        typeof getTavernJobAreaDefinition === "function"
            ? getTavernJobAreaDefinition(job)
            : null;

    const completed =
        completeTavernJob({
            render: false
        });

    if (!completed) {
        return null;
    }

    const lastJob =
        player.tavern.lastCompletedJob;

    if (!lastJob) {
        return null;
    }

    const rewards =
        Array.isArray(lastJob.rewards)
            ? lastJob.rewards
            : [];

    let totalItems = 0;
    let goldReward = 0;

    const summaryItems = [];

    rewards.forEach(reward => {
        const quantity =
            Math.max(
                0,
                Math.floor(
                    Number(reward.quantity) || 0
                )
            );

        if (quantity <= 0) {
            return;
        }

        if (reward.type === "gold") {
            goldReward += quantity;
            return;
        }

        if (reward.itemId) {
            totalItems += quantity;

            summaryItems.push({
                itemId: reward.itemId,
                quantity: quantity
            });
        }
    });

    const stats = [
        {
            label: "Śmiałek",
            value: adventurer?.name || "Śmiałek"
        },
        {
            label: "Obszar",
            value: area?.name || lastJob.areaId
        },
        {
            label: "Łupy do odebrania",
            value: totalItems,
            prefix: "+"
        }
    ];

    if (goldReward > 0) {
        stats.push({
            label: "Złoto do odebrania",
            value: goldReward,
            prefix: "+"
        });
    }

    return {
        durationMilliseconds:
            Math.max(
                0,
                Math.min(
                    currentTime,
                    jobFinishedAt
                ) -
                Math.max(
                    Number(savedAt) || 0,
                    Number(job.startedAt) || 0
                )
            ),
        sections: [
            {
                icon: "🍺",
                title: "Karczma",
                stats: stats,
                items: summaryItems
            }
        ]
    };
}

setInterval(() => {
    if (
        typeof player === "undefined" ||
        !player.tavern ||
        !player.tavern.activeJob
    ) {
        return;
    }

    const completed =
        checkTavernJobCompletion();

    if (
        !completed &&
        typeof renderAdventurersTavern === "function"
    ) {
        const tavernScreen =
            document.getElementById("screen-tavern");

        const isTavernVisible =
            tavernScreen &&
            window.getComputedStyle(
                tavernScreen
            ).display !== "none";

        if (isTavernVisible) {
            renderAdventurersTavern();
        }
    }
}, 1000);


function claimTavernLastReturn() {
    ensureTavernState();

    const lastJob =
        player.tavern.lastCompletedJob;

    if (
        !lastJob ||
        lastJob.claimed === true
    ) {
        if (typeof showNotification === "function") {
            showNotification(
                "Nie ma łupów do odebrania.",
                "error"
            );
        }

        return false;
    }

    const rewards =
        Array.isArray(lastJob.rewards)
            ? lastJob.rewards
            : [];

    rewards.forEach(reward => {
        if (reward.type === "gold") {
            grantGoldReward(reward.quantity);
            Math.max(
                0,
                Math.floor(
                    Number(reward.quantity) || 0
                )
            );

            return;
        }

        if (
            reward.itemId &&
            typeof addItemToInventory === "function"
        ) {
            addItemToInventory(
                reward.itemId,
                reward.quantity
            );
        }
    });

    lastJob.claimed = true;

    /* Renoma za kontrakt - przy odbiorze, więc tylko raz. */
    const renownReward =
        getTavernContractTier(lastJob.tierId)?.renownReward || 0;
    const renownLevels =
        renownReward > 0 ? addTavernReputation(renownReward) : 0;
    const renownText =
        renownReward > 0 ? " +" + renownReward + " renomy." : "";

    if (typeof addSystemLog === "function") {
        addSystemLog(
            "🎒 Odebrano łupy ze zlecenia śmiałka." + renownText,
            "tavern"
        );
    }

    if (typeof showNotification === "function") {
        showNotification(
            renownLevels > 0
                ? "Wzrosła renoma Karczmy! Poziom " + getTavernRenownLevel() + "."
                : "Odebrano łupy z karczmy." + renownText,
            "success"
        );
    }

    saveGame();

    if (
        typeof renderAdventurersTavern ===
        "function"
    ) {
        renderAdventurersTavern();
    }

    if (typeof renderInventory === "function") {
        renderInventory();
    }

    if (typeof render === "function") {
        render();
    }

    return true;
}