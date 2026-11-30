/*
 * Sygnaturowe mechaniki podklas: czysta matematyka bez dostępu do `player`,
 * `enemy` i DOM. Wartości (values) to sumy poziomów umiejętności sygnaturowych,
 * kontekst (ctx) opisuje sytuację w walce. Testowane samym Node
 * (tests/signatureCore.test.js); w przeglądarce zwykły skrypt globalny.
 *
 * values: lowHpDamage, killHeal, bossDamage, executeDamage, focusDamage,
 *   dodgeCounter, critLifesteal, openingStrike, fullHpCrit, killMomentum,
 *   fullManaDamage, killMana, combatRegen, thorns, blockChance, lowHpReduction,
 *   damageHeal, retribution, dotDamage, enemyWeaken
 *  (premie klasowe, bez podklasy:) streakDamage, healthyDamage, manaFlow,
 *   braceReduction, dodgeHeal
 */
(function (root) {
    const LIMITS = {
        FOCUS_MAX_STACKS: 5,
        EXECUTE_ENEMY_HP_FRACTION: 0.3,
        FULL_HP_ENEMY_FRACTION: 0.9,
        FULL_MANA_FRACTION: 0.7,
        LOW_HP_FRACTION: 0.4,
        BLOCK_DAMAGE_FRACTION: 0.5,
        MAX_MISSING_HP_FRACTION: 0.9,
        MAX_ENEMY_WEAKEN_PERCENT: 60,
        MAX_BLOCK_CHANCE_PERCENT: 60,
        STREAK_MAX_STACKS: 5,
        BRACE_MAX_STACKS: 5,
        MAX_BRACE_REDUCTION_PERCENT: 50,
        HEALTHY_HP_FRACTION: 0.9
    };

    const KEYS = [
        "lowHpDamage",
        "killHeal",
        "bossDamage",
        "executeDamage",
        "focusDamage",
        "dodgeCounter",
        "critLifesteal",
        "openingStrike",
        "fullHpCrit",
        "killMomentum",
        "fullManaDamage",
        "killMana",
        "combatRegen",
        "thorns",
        "blockChance",
        "lowHpReduction",
        "damageHeal",
        "retribution",
        "dotDamage",
        "enemyWeaken",
        "streakDamage",
        "healthyDamage",
        "manaFlow",
        "braceReduction",
        "dodgeHeal"
    ];

    const value = (values, key) => Math.max(0, Number(values && values[key]) || 0);
    const positive = (input) => Math.max(0, Number(input) || 0);
    const fraction = (current, max) => (Number(max) > 0 ? Math.max(0, Math.min(1, Number(current) / Number(max))) : 1);

    function emptySignatureValues() {
        return Object.fromEntries(KEYS.map((key) => [key, 0]));
    }

    /*
     * Mnożnik obrażeń zadawanych. Bonusy sumują się addytywnie.
     * ctx: hpFraction, manaFraction, enemyHpFraction, isBossOrElite, focusStacks,
     *      isFirstHit, dodgeReady, killReady, retributionReady
     */
    function calculateOutgoingMultiplier(values, ctx) {
        const parts = {};
        const missingHp = Math.min(LIMITS.MAX_MISSING_HP_FRACTION, 1 - fraction(ctx.hpFraction, 1));

        parts.lowHpDamage = value(values, "lowHpDamage") * missingHp * 10;
        parts.bossDamage = ctx.isBossOrElite ? value(values, "bossDamage") : 0;
        parts.executeDamage =
            fraction(ctx.enemyHpFraction, 1) <= LIMITS.EXECUTE_ENEMY_HP_FRACTION ? value(values, "executeDamage") : 0;
        parts.focusDamage =
            value(values, "focusDamage") * Math.min(LIMITS.FOCUS_MAX_STACKS, Math.max(0, Math.floor(ctx.focusStacks || 0)));
        parts.openingStrike = ctx.isFirstHit ? value(values, "openingStrike") : 0;
        parts.dodgeCounter = ctx.dodgeReady ? value(values, "dodgeCounter") : 0;
        parts.killMomentum = ctx.killReady ? value(values, "killMomentum") : 0;
        parts.fullManaDamage =
            fraction(ctx.manaFraction, 1) >= LIMITS.FULL_MANA_FRACTION ? value(values, "fullManaDamage") : 0;
        parts.retribution = ctx.retributionReady ? value(values, "retribution") : 0;
        parts.streakDamage =
            value(values, "streakDamage") * Math.min(LIMITS.STREAK_MAX_STACKS, Math.max(0, Math.floor(ctx.killStreak || 0)));
        parts.healthyDamage =
            fraction(ctx.hpFraction, 1) >= LIMITS.HEALTHY_HP_FRACTION ? value(values, "healthyDamage") : 0;

        const percent = Object.values(parts).reduce((sum, part) => sum + part, 0);

        return { multiplier: 1 + percent / 100, parts, percent };
    }

    function applyOutgoingMultiplier(damage, values, ctx) {
        const result = calculateOutgoingMultiplier(values, ctx);

        return { damage: Math.floor(positive(damage) * result.multiplier + 1e-9), percent: result.percent, parts: result.parts };
    }

    /*
     * Dodatkowy rzut na krytyk przeciwko przeciwnikom z pełnym HP (Skrytobójca).
     * Działa tylko, gdy zwykły rzut nie dał krytyka.
     */
    function rollSignatureCrit(values, ctx) {
        const bonus =
            fraction(ctx.enemyHpFraction, 1) >= LIMITS.FULL_HP_ENEMY_FRACTION ? value(values, "fullHpCrit") : 0;

        if (bonus <= 0 || ctx.alreadyCritical) {
            return { isCritical: false, damage: ctx.damage };
        }

        if (ctx.roll > bonus) {
            return { isCritical: false, damage: ctx.damage };
        }

        return { isCritical: true, damage: Math.floor(ctx.damage * (Math.max(100, ctx.critDamagePercent || 150) / 100)) };
    }

    /*
     * Obrażenia otrzymywane: osłabienie wroga, redukcja przy niskim HP, blok.
     * roll: 0–100 (szansa bloku). Zawsze co najmniej 1.
     */
    function calculateIncomingAdjustment(damage, values, ctx) {
        let result = Math.max(1, Math.floor(damage));
        const weaken = Math.min(LIMITS.MAX_ENEMY_WEAKEN_PERCENT, value(values, "enemyWeaken"));

        if (weaken > 0) {
            result = Math.max(1, Math.floor(result * (1 - weaken / 100)));
        }

        if (fraction(ctx.hpFraction, 1) < LIMITS.LOW_HP_FRACTION && value(values, "lowHpReduction") > 0) {
            result = Math.max(1, Math.floor(result * (1 - Math.min(75, value(values, "lowHpReduction")) / 100)));
        }

        const bracePercent = Math.min(
            LIMITS.MAX_BRACE_REDUCTION_PERCENT,
            value(values, "braceReduction") * Math.min(LIMITS.BRACE_MAX_STACKS, Math.max(0, Math.floor(ctx.braceStacks || 0)))
        );

        if (bracePercent > 0) {
            result = Math.max(1, Math.floor(result * (1 - bracePercent / 100)));
        }

        const blockChance = Math.min(LIMITS.MAX_BLOCK_CHANCE_PERCENT, value(values, "blockChance"));
        const blocked = blockChance > 0 && ctx.roll <= blockChance;

        if (blocked) {
            result = Math.max(1, Math.floor(result * (1 - LIMITS.BLOCK_DAMAGE_FRACTION)));
        }

        return { damage: result, blocked };
    }

    function calculateKillRecovery(values, maxHp, maxMana) {
        return {
            heal: Math.floor((positive(maxHp) * value(values, "killHeal")) / 100),
            mana: Math.floor((positive(maxMana) * value(values, "killMana")) / 100)
        };
    }

    function calculateCritLifesteal(values, damage) {
        return Math.floor((positive(damage) * value(values, "critLifesteal")) / 100);
    }

    function calculateHitRecovery(values, damageTaken) {
        return {
            heal: Math.floor((positive(damageTaken) * value(values, "damageHeal")) / 100),
            thorns: Math.floor((positive(damageTaken) * value(values, "thorns")) / 100)
        };
    }

    function calculateCombatRegen(values, maxHp) {
        return Math.floor((positive(maxHp) * value(values, "combatRegen")) / 100);
    }

    /* Przepływ many: odzyskiwanie many co turę przeciwnika. */
    function calculateManaFlow(values, maxMana) {
        return Math.floor((positive(maxMana) * value(values, "manaFlow")) / 100);
    }

    /* Śliskie palce: leczenie po uniku. */
    function calculateDodgeHeal(values, maxHp) {
        return Math.floor((positive(maxHp) * value(values, "dodgeHeal")) / 100);
    }

    /* Dodatkowe obrażenia z krwawienia, podpalenia i trucizny (Truciciel). */
    function calculateDotBonus(values, dotDamage) {
        return Math.floor((positive(dotDamage) * value(values, "dotDamage")) / 100);
    }

    /*
     * Założenia uśrednionego modelu offline (symulacja nieobecności nie ma
     * pojedynczych ciosów, więc warunkowe mechaniki liczymy jako średnie).
     * Celowo konserwatywne: offline nie ma być opłacalniejszy niż gra na żywo.
     */
    const OFFLINE_ASSUMPTIONS = {
        AVG_MISSING_HP_FRACTION: 0.3,
        ELITE_BOSS_SHARE: 0.1,
        EXECUTE_ATTACK_SHARE: 0.25,
        FOCUS_AVG_STACKS: 2.5,
        FIRST_HIT_SHARE: 0.25,
        FULL_MANA_SHARE: 0.5,
        HEALTHY_SHARE: 0.5,
        STREAK_AVG_STACKS: 3.5,
        BRACE_AVG_STACKS: 3,
        SECONDS_PER_KILL: 8,
        LOW_HP_TIME_SHARE: 0.1,
        FULL_HP_CRIT_SHARE: 0.25
    };

    /*
     * Uśredniony wpływ mechanik na symulację offline.
     * inputs: dodgeChancePercent, critMultiplier, maxHp, incomingPerSecond
     *  (obrażenia na sekundę przed mechanikami; wróg atakuje raz na sekundę).
     * Zwraca: outgoingMultiplier, incomingMultiplier, healingPerSecond, thornsPerSecond.
     * Nie obejmuje: Krwiopijcy, Wyssania duszy i Przepływu many (brak modelu zasobów offline).
     */
    function calculateOfflineSignatureModel(values, inputs) {
        const a = OFFLINE_ASSUMPTIONS;
        const dodgeProbability = Math.max(0, Math.min(0.95, positive(inputs && inputs.dodgeChancePercent) / 100));
        const hitProbability = 1 - dodgeProbability;
        const maxHp = positive(inputs && inputs.maxHp);

        const bonusPercent =
            value(values, "lowHpDamage") * a.AVG_MISSING_HP_FRACTION * 10 +
            value(values, "bossDamage") * a.ELITE_BOSS_SHARE +
            value(values, "executeDamage") * a.EXECUTE_ATTACK_SHARE +
            value(values, "focusDamage") * a.FOCUS_AVG_STACKS +
            value(values, "openingStrike") * a.FIRST_HIT_SHARE +
            value(values, "dodgeCounter") * dodgeProbability +
            value(values, "killMomentum") * a.FIRST_HIT_SHARE +
            value(values, "fullManaDamage") * a.FULL_MANA_SHARE +
            value(values, "retribution") * hitProbability +
            value(values, "streakDamage") * a.STREAK_AVG_STACKS +
            value(values, "healthyDamage") * a.HEALTHY_SHARE;

        const critMultiplier = Math.max(1, Number(inputs && inputs.critMultiplier) || 1.5);
        const extraCritChance = (value(values, "fullHpCrit") * a.FULL_HP_CRIT_SHARE) / 100;

        const outgoingMultiplier = (1 + bonusPercent / 100) * (1 + extraCritChance * (critMultiplier - 1));

        const bracePercent = Math.min(
            LIMITS.MAX_BRACE_REDUCTION_PERCENT,
            value(values, "braceReduction") * a.BRACE_AVG_STACKS
        );

        const incomingMultiplier =
            (1 - Math.min(LIMITS.MAX_ENEMY_WEAKEN_PERCENT, value(values, "enemyWeaken")) / 100) *
            (1 - bracePercent / 100) *
            (1 - (Math.min(75, value(values, "lowHpReduction")) / 100) * a.LOW_HP_TIME_SHARE) *
            (1 - (Math.min(LIMITS.MAX_BLOCK_CHANCE_PERCENT, value(values, "blockChance")) / 100) * LIMITS.BLOCK_DAMAGE_FRACTION);

        const incomingAfter = positive(inputs && inputs.incomingPerSecond) * incomingMultiplier;

        const healingPerSecond =
            (maxHp * value(values, "combatRegen")) / 100 +
            (maxHp * value(values, "dodgeHeal") * dodgeProbability) / 100 +
            (maxHp * value(values, "killHeal")) / 100 / a.SECONDS_PER_KILL +
            (incomingAfter * value(values, "damageHeal")) / 100;

        return {
            outgoingMultiplier,
            incomingMultiplier,
            healingPerSecond,
            thornsPerSecond: (incomingAfter * value(values, "thorns")) / 100
        };
    }

    const api = {
        SIGNATURE_LIMITS: LIMITS,
        SIGNATURE_KEYS: KEYS,
        emptySignatureValues,
        calculateOutgoingMultiplier,
        applyOutgoingMultiplier,
        rollSignatureCrit,
        calculateIncomingAdjustment,
        calculateKillRecovery,
        calculateCritLifesteal,
        calculateHitRecovery,
        calculateCombatRegen,
        calculateDotBonus,
        calculateManaFlow,
        calculateDodgeHeal,
        OFFLINE_ASSUMPTIONS,
        calculateOfflineSignatureModel
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }

    Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this);
