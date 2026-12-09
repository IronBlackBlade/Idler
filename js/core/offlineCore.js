/*
 * Czysta matematyka postępu offline: ile cykli zaliczono podczas nieobecności,
 * ile razy zdarzyło się coś z daną szansą, jak rozdzielić drop na przedmioty,
 * oraz przeliczenia łącznego EXP. Nie dotyka `player` ani DOM; losowość
 * można podać z zewnątrz (domyślnie Math.random). Testowana samym Node
 * (tests/offlineCore.test.js); w przeglądarce zwykły skrypt globalny.
 */
(function (root) {
    const MINIMUM_OFFLINE_SUMMARY_DURATION_MS = 60 * 1000;

    /*
     * Ile pełnych cykli pracy mieści się w czasie nieobecności, z uwzględnieniem
     * stałych bonusów szybkości i czasowego efektu (mikstury). Zwraca też stan
     * rozpoczętego następnego cyklu.
     */
    function calculateOfflineCycleProgress({
        savedAt,
        currentTime,
        cycleStartedAt,
        cycleDurationMs,
        baseCycleDurationMs,
        speedEffect,
        persistentSpeedBonus = 0
    }) {
        const now = Number(currentTime) || Date.now();
        const savedTime = Math.min(now, Number(savedAt) || now);
        const baseDuration = Math.max(1000, Number(baseCycleDurationMs) || 1000);
        const savedCycleDuration = Math.max(1000, Number(cycleDurationMs) || baseDuration);
        const savedCycleStartedAt = Math.min(savedTime, Number(cycleStartedAt) || savedTime);

        const workBeforeSave = (Math.max(0, savedTime - savedCycleStartedAt) / savedCycleDuration) * baseDuration;
        const offlineDuration = Math.max(0, now - savedTime);

        const effectBonus = Math.max(0, Number(speedEffect?.value) || 0);
        const safePersistentSpeedBonus = Math.max(0, Number(persistentSpeedBonus) || 0);
        const effectStartedAt = Math.max(savedTime, Number(speedEffect?.startedAt) || savedTime);
        const effectExpiresAt = Number(speedEffect?.expiresAt) || 0;

        const boostedDuration =
            effectBonus > 0 ? Math.max(0, Math.min(now, effectExpiresAt) - effectStartedAt) : 0;

        const totalWork =
            workBeforeSave +
            offlineDuration * (1 + safePersistentSpeedBonus / 100) +
            (boostedDuration * effectBonus) / 100;

        const completedCycles = Math.max(0, Math.floor(totalWork / baseDuration));
        const remainingWork = totalWork - completedCycles * baseDuration;

        const currentEffectBonus = safePersistentSpeedBonus + (effectExpiresAt > now ? effectBonus : 0);
        const currentCycleDuration = Math.max(1000, Math.round(baseDuration / (1 + currentEffectBonus / 100)));
        const remainingProgress = Math.max(0, Math.min(1, remainingWork / baseDuration));

        return {
            completedCycles,
            cycleDurationMs: currentCycleDuration,
            cycleStartedAt: now - remainingProgress * currentCycleDuration
        };
    }

    /*
     * Ile razy wystąpiło zdarzenie o danej szansie (%) w danej liczbie cykli:
     * część całkowita oczekiwanej liczby jest pewna, ułamek jest losowany.
     */
    function getOfflineOccurrenceCount(cycleCount, chancePercent = 100, random = Math.random) {
        const safeCycleCount = Math.max(0, Math.floor(Number(cycleCount) || 0));
        const safeChance = Math.max(0, Math.min(100, Number(chancePercent) || 0));
        const expectedCount = (safeCycleCount * safeChance) / 100;
        const guaranteedCount = Math.floor(expectedCount);
        const fractionalChance = expectedCount - guaranteedCount;

        return guaranteedCount + (random() < fractionalChance ? 1 : 0);
    }

    /*
     * Rozdziela `dropCount` dropów na przedmioty proporcjonalnie do wag; resztę
     * z zaokrągleń przydziela losowo, ważoną wielkością reszty.
     */
    function distributeOfflineDrops(dropList, dropCount, rarityGroup, experienceProperty, random = Math.random) {
        const safeDropCount = Math.max(0, Math.floor(Number(dropCount) || 0));

        if (!Array.isArray(dropList) || dropList.length === 0 || safeDropCount <= 0) {
            return [];
        }

        const totalWeight = dropList.reduce((sum, drop) => sum + Math.max(0, Number(drop.weight) || 0), 0);

        if (totalWeight <= 0) {
            const firstDrop = dropList[0];

            return [
                {
                    itemId: firstDrop.itemId,
                    rarityGroup,
                    experience: Number(firstDrop[experienceProperty]) || 0,
                    quantity: safeDropCount
                }
            ];
        }

        const distributedDrops = dropList.map((drop) => {
            const weight = Math.max(0, Number(drop.weight) || 0);
            const exactQuantity = (safeDropCount * weight) / totalWeight;
            const quantity = Math.floor(exactQuantity);

            return {
                itemId: drop.itemId,
                rarityGroup,
                experience: Number(drop[experienceProperty]) || 0,
                quantity,
                remainder: exactQuantity - quantity
            };
        });

        let remainingDrops = safeDropCount - distributedDrops.reduce((sum, drop) => sum + drop.quantity, 0);

        while (remainingDrops > 0) {
            const totalRemainder = distributedDrops.reduce((sum, drop) => sum + drop.remainder, 0);
            let selectedDrop = distributedDrops[0];

            if (totalRemainder > 0) {
                let roll = random() * totalRemainder;

                for (const drop of distributedDrops) {
                    roll -= drop.remainder;

                    if (roll <= 0) {
                        selectedDrop = drop;
                        break;
                    }
                }
            }

            selectedDrop.quantity++;
            selectedDrop.remainder = 0;
            remainingDrops--;
        }

        return distributedDrops
            .filter((drop) => drop.quantity > 0)
            .map((drop) => ({
                itemId: drop.itemId,
                rarityGroup: drop.rarityGroup,
                experience: drop.experience,
                quantity: drop.quantity
            }));
    }

    /* Czy pokazać okno podsumowania offline (co najmniej minuta nieobecności). */
    function shouldDisplayOfflineSummary(summary, offlineSeconds = 0) {
        if (!summary || !Array.isArray(summary.sections) || summary.sections.length === 0) {
            return false;
        }

        const summaryDuration = Math.max(0, Number(summary.durationMilliseconds) || 0);
        const fallbackDuration = Math.max(0, Number(offlineSeconds) || 0) * 1000;

        return Math.max(summaryDuration, fallbackDuration) >= MINIMUM_OFFLINE_SUMMARY_DURATION_MS;
    }

    /* Łączny EXP od poziomu 1: progi poziomów poniżej bieżącego + bieżący EXP. */
    function calculateTotalExperience(level, exp, expToNextLevel) {
        const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
        let total = Math.max(0, Number(exp) || 0);

        if (typeof expToNextLevel === "function") {
            for (let current = 1; current < safeLevel; current++) {
                total += Number(expToNextLevel(current)) || 0;
            }
        }

        return total;
    }

    /* Poziom odpowiadający łącznemu EXP. */
    function calculateLevelFromTotalExperience(totalExperience, expToNextLevel, fallbackLevel = 1) {
        if (typeof expToNextLevel !== "function") {
            return Math.max(1, Math.floor(Number(fallbackLevel) || 1));
        }

        let level = 1;
        let remaining = Math.max(0, totalExperience);

        while (level < 5000) {
            const needed = Number(expToNextLevel(level)) || 0;

            if (needed <= 0 || remaining < needed) {
                break;
            }

            remaining -= needed;
            level++;
        }

        return level;
    }

    /* Szansa na bossa po `counter` zabójstwach z rzędu (te same progi co w walce na żywo). */
    const BOSS_START_AFTER_KILLS = 26;
    const BOSS_CHANCE_PER_KILL = 0.25;
    const BOSS_MAX_CHANCE = 20;

    function getOfflineBossChance(counter) {
        const kills = Math.max(0, Math.floor(Number(counter) || 0));
        return kills < BOSS_START_AFTER_KILLS
            ? 0
            : Math.min(BOSS_MAX_CHANCE, (kills - BOSS_START_AFTER_KILLS + 1) * BOSS_CHANCE_PER_KILL);
    }

    /*
     * Symulacja pojawiania się bossów offline tak jak online: po każdym zabójstwie rośnie licznik,
     * a po progu przed kolejnym przeciwnikiem losuje się boss. Boss kosztuje `bossCost` „zabójstw”
     * z budżetu (HP bossa / średnie HP potwora). Boss, na którego nie starcza budżetu, zostaje
     * przeciwnikiem po powrocie (pendingBoss). Zwraca liczby zabójstw i końcowy licznik.
     */
    function simulateOfflineBossEncounters({ startCounter = 0, killBudget = 0, bossCost = 1, hasBoss = true, random = Math.random } = {}) {
        let counter = Math.max(0, Math.floor(Number(startCounter) || 0));
        let budget = Math.max(0, Math.floor(Number(killBudget) || 0));
        const cost = Math.max(1, Number(bossCost) || 1);
        let normalKills = 0;
        let bossKills = 0;
        let pendingBoss = false;
        let guard = 0;

        const rollsBoss = () => {
            const chance = getOfflineBossChance(counter);
            return hasBoss && chance > 0 && random() * 100 <= chance;
        };

        while (budget > 0 && guard++ < 500000) {
            if (rollsBoss()) {
                if (budget < cost) {
                    pendingBoss = true;
                    break;
                }
                budget -= cost;
                bossKills++;
                counter = 0;
                continue;
            }
            budget -= 1;
            normalKills++;
            counter++;
        }

        if (!pendingBoss && budget <= 0 && rollsBoss()) {
            pendingBoss = true;
        }

        return {
            normalKills,
            bossKills,
            pendingBoss,
            finalCounter: counter,
            unitsUsed: normalKills + bossKills * cost
        };
    }

    const api = {
        getOfflineBossChance,
        simulateOfflineBossEncounters,
        MINIMUM_OFFLINE_SUMMARY_DURATION_MS,
        calculateOfflineCycleProgress,
        getOfflineOccurrenceCount,
        distributeOfflineDrops,
        shouldDisplayOfflineSummary,
        calculateTotalExperience,
        calculateLevelFromTotalExperience
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }

    Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this);
