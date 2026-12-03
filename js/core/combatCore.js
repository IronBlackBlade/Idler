/*
 * Czysta matematyka statystyk walki: nie dotyka `player`, `items` ani DOM.
 * Testowana samym Node (tests/combatCore.test.js); w przeglądarce działa
 * jako zwykły skrypt globalny, ładowany przed js/combatStats.js.
 */
(function (root) {
    function getSafeAttributeValue(value) {
        return Math.max(0, Number(value) || 0);
    }

    /*
     * Miękki limit: rośnie z wartością, ale nigdy nie przekracza maximumValue;
     * przy value == halfwayPoint daje dokładnie połowę maksimum.
     */
    function getSoftCappedAttributeBonus(value, maximumValue, halfwayPoint) {
        const safeValue = getSafeAttributeValue(value);

        if (safeValue <= 0) {
            return 0;
        }

        return (maximumValue * safeValue) / (safeValue + halfwayPoint);
    }

    function calculateMaximumHp(endurance, level) {
        const safeEndurance = getSafeAttributeValue(endurance);
        const safeLevel = Math.max(1, Math.floor(Number(level) || 1));

        return Math.floor(50 + safeEndurance * 6 + (safeLevel - 1) * 10);
    }

    function getMaximumManaFromIntelligence(intelligence) {
        return Math.floor(50 + getSoftCappedAttributeBonus(intelligence, 600, 150));
    }

    function getMeleeCritDamageBonusFromStrength(strength) {
        return getSoftCappedAttributeBonus(strength, 25, 200);
    }

    function getDodgeChanceFromDexterity(dexterity) {
        return getSoftCappedAttributeBonus(dexterity, 35, 250);
    }

    function getDamageReductionFromEndurance(endurance) {
        return getSoftCappedAttributeBonus(endurance, 45, 300);
    }

    function getCritChanceFromLuck(luck) {
        return getSoftCappedAttributeBonus(luck, 35, 150);
    }

    function getCritDamageFromLuck(luck) {
        return 150 + getSoftCappedAttributeBonus(luck, 75, 200);
    }

    function getLootBonusFromLuck(luck) {
        return getSoftCappedAttributeBonus(luck, 75, 250);
    }

    /*
     * Dodaje składniki po kolei (od lewej) – dokładnie tak jak łańcuch "a + b + c",
     * żeby wynik zmiennoprzecinkowy był identyczny jak w oryginalnym wzorze.
     */
    function sumInOrder(base, additions) {
        return additions.reduce((total, value) => total + value, base);
    }

    /*
     * Składa końcowe statystyki pochodne z gotowych liczb. Wszystko, co zależy od
     * stanu gry (ekwipunek, umiejętności, jedzenie, zestawy), jest zebrane w
     * getDerivedStats() i podane tutaj jako wejście:
     *  - stats: strength/dexterity/intelligence/endurance/luck (po bonusach),
     *  - level: poziom postaci,
     *  - hpPercentParts / manaPercentParts: składniki procentowe maks. HP / many,
     *  - armorFlat, armorPercentParts: pancerz bazowy i składniki procentowe,
     *  - dodgeParts / critChanceParts / critDamageParts: dodatki do bazy z atrybutów,
     *  - lootParts: dodatki do bonusu łupów.
     */
    function composeDerivedStats(input) {
        const stats = input.stats;
        const baseMaximumHp = calculateMaximumHp(stats.endurance, input.level);

        return {
            maxHp: Math.max(
                1,
                Math.floor(baseMaximumHp * (1 + sumInOrder(input.hpPercentParts[0], input.hpPercentParts.slice(1)) / 100))
            ),
            maxMana: Math.max(
                0,
                Math.floor(
                    getMaximumManaFromIntelligence(stats.intelligence) *
                        (1 + sumInOrder(input.manaPercentParts[0], input.manaPercentParts.slice(1)) / 100)
                )
            ),
            generalDamage: 0,
            meleeDamage: stats.strength * 0.8,
            meleeCritDamageBonus: getMeleeCritDamageBonusFromStrength(stats.strength),
            rangedDamage: stats.dexterity * 0.8,
            magicDamage: stats.intelligence * 0.8,
            armor: Math.max(
                0,
                Math.floor(
                    (input.armorFlat * (sumInOrder(100, input.armorPercentParts))) / 100
                )
            ),
            defense: getDamageReductionFromEndurance(stats.endurance),
            dodgeChance: Math.max(
                0,
                Math.min(75, sumInOrder(getDodgeChanceFromDexterity(stats.dexterity), input.dodgeParts))
            ),
            critChance: Math.max(
                0,
                Math.min(75, sumInOrder(getCritChanceFromLuck(stats.luck), input.critChanceParts))
            ),
            critDamage: Math.max(100, sumInOrder(getCritDamageFromLuck(stats.luck), input.critDamageParts)),
            lootBonus: Math.max(0, sumInOrder(getLootBonusFromLuck(stats.luck), input.lootParts))
        };
    }

    /*
     * Odstęp między atakami gracza: bazowy odstęp broni skrócony o sumę
     * procentowych bonusów szybkości, nie krótszy niż 100 ms.
     */
    function calculateAttackIntervalMs(baseIntervalMs, speedPercentParts) {
        const speedPercent = sumInOrder(0, speedPercentParts || []);
        return Math.max(100, Math.floor(baseIntervalMs / (1 + speedPercent / 100)));
    }

    /*
     * Obrażenia otrzymane od potwora: najpierw pancerz (płaski), potem redukcja
     * procentowa z wytrzymałości (maks. 95%). Zawsze co najmniej 1.
     */
    function calculateIncomingDamage(rawDamage, armor, defensePercent) {
        const damageAfterArmor = Math.max(1, rawDamage - Math.max(0, Number(armor) || 0));
        const reduction = Math.max(0, Math.min(95, Number(defensePercent) || 0));
        return Math.max(1, Math.floor(damageAfterArmor * (1 - reduction / 100)));
    }

    /* Dodatkowa redukcja procentowa (np. bariera), nadal co najmniej 1. */
    function applyPercentDamageReduction(damage, reductionPercent) {
        return Math.max(1, Math.floor(damage * (1 - reductionPercent / 100)));
    }

    /*
     * Wynik jednego uderzenia gracza. Los (critRoll, 0–100) jest podawany z
     * zewnątrz, więc funkcja jest deterministyczna i łatwa do przetestowania.
     */
    function resolvePlayerHit(input) {
        const totalCritChance = Math.max(0, Math.min(75, input.critChance + input.weaponCritChanceBonus));
        const isCritical = !input.criticalHitsDisabled && input.critRoll <= totalCritChance;

        if (isCritical) {
            const totalCritDamage =
                input.critDamage + (input.isMeleeAttack ? input.meleeCritDamageBonus : 0) + input.crossbowCritDamageBonus;

            return { damage: Math.floor(input.baseDamage * (totalCritDamage / 100)), isCritical: true };
        }

        return { damage: Math.floor(input.baseDamage * (1 + input.bluntDamageBonus / 100)), isCritical: false };
    }

    /*
     * Atrybut zwiększający obrażenia broni w zwarciu danego rodzaju. Domyślnie to siła
     * (0,8 obrażeń za punkt). Sztylet skaluje się też ze zręczności (tożsamość Łotrzyka),
     * a broń obuchowa z wytrzymałości (tożsamość Strażnika, 80% siły skalowania).
     * Liczy się wyższa z wartości, więc dotychczasowe buildy z siłą niczego nie tracą.
     */
    const MELEE_STAT_SCALING = {
        dagger: { stat: "dexterity", factor: 1 },
        blunt: { stat: "endurance", factor: 0.8 }
    };

    function calculateMeleeStatDamage(weaponClass, stats) {
        const safeStats = stats || {};
        const strengthDamage = getSafeAttributeValue(safeStats.strength) * 0.8;
        const scaling = MELEE_STAT_SCALING[weaponClass];

        if (!scaling) {
            return strengthDamage;
        }

        const alternativeDamage =
            getSafeAttributeValue(safeStats[scaling.stat]) * 0.8 * scaling.factor;

        return Math.max(strengthDamage, alternativeDamage);
    }

    const api = {
        getSafeAttributeValue,
        getSoftCappedAttributeBonus,
        calculateMaximumHp,
        getMaximumManaFromIntelligence,
        getMeleeCritDamageBonusFromStrength,
        getDodgeChanceFromDexterity,
        getDamageReductionFromEndurance,
        getCritChanceFromLuck,
        getCritDamageFromLuck,
        getLootBonusFromLuck,
        sumInOrder,
        composeDerivedStats,
        calculateAttackIntervalMs,
        calculateIncomingDamage,
        applyPercentDamageReduction,
        resolvePlayerHit,
        MELEE_STAT_SCALING,
        calculateMeleeStatDamage
    };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }

    Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this);
