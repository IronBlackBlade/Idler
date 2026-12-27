function getTotalStats() {
    const stats = {
        strength: player.stats.strength,
        dexterity: player.stats.dexterity,
        intelligence: player.stats.intelligence,
        endurance: player.stats.endurance,
        luck: player.stats.luck
    };

    const classBonuses =
        getPlayerClassBonuses();

    stats.strength +=
        classBonuses.strength;

    stats.dexterity +=
        classBonuses.dexterity;

    stats.intelligence +=
        classBonuses.intelligence;

    stats.endurance +=
        classBonuses.endurance;

    stats.luck +=
        classBonuses.luck;

    if (!player.equipment) return stats;

    Object.keys(player.equipment).forEach(slot => {
        const itemId = player.equipment[slot];

        if (!itemId) return;

        const item = items[itemId];

        if (!item) return;

        if (item.strength) stats.strength += getUpgradedItemStat(item, item.strength);
        if (item.dexterity) stats.dexterity += getUpgradedItemStat(item, item.dexterity);
        if (item.intelligence) stats.intelligence += getUpgradedItemStat(item, item.intelligence);
        if (item.endurance) stats.endurance += getUpgradedItemStat(item, item.endurance);
        if (item.luck) stats.luck += getUpgradedItemStat(item, item.luck);
    });

    return stats;
}

function getEquipmentFlatBonuses() {
    const bonuses = {
        armor: 0,
        critChance: 0,
        critDamage: 0,
        dodgeChance: 0,
        lootBonus: 0
    };

    if (!player.equipment) {
        return bonuses;
    }

    Object.values(
        player.equipment
    ).forEach(itemId => {
        if (!itemId) return;

        const item = items[itemId];

        if (!item) return;

        Object.keys(bonuses)
            .forEach(statKey => {
                bonuses[statKey] +=
                    getUpgradedItemStat(
                        item,
                        item[statKey],
                        statKey
                    );
            });
    });

    return bonuses;
}


/*
 * Wzory atrybutów (miękkie limity, HP z wytrzymałości, obrona, szansa na
 * krytyka itd.) są w js/core/combatCore.js – czysta matematyka testowana w Node.
 * Tu zostaje tylko wersja domyślnie biorąca poziom z aktualnego gracza.
 */
function getMaximumHpFromEndurance(
    endurance,
    level = player.level
) {
    return calculateMaximumHp(
        endurance,
        level
    );
}

function getDerivedStats() {
    const stats = getTotalStats();

    const foodMaxHpBonus =
        typeof getActiveFoodBonus === "function"
            ? getActiveFoodBonus("maxHpPercent")
            : 0;
    const foodArmorBonus =
        typeof getActiveFoodBonus === "function"
            ? getActiveFoodBonus("armorPercent")
            : 0;
    const foodDodgeBonus =
        typeof getActiveFoodBonus === "function"
            ? getActiveFoodBonus("dodgeChance")
            : 0;
    const foodCritBonus =
        typeof getActiveFoodBonus === "function"
            ? getActiveFoodBonus("critChance")
            : 0;

    const equipmentSetBonuses =
        typeof getActiveEquipmentSetBonuses ===
            "function"
            ? getActiveEquipmentSetBonuses()
            : {
                maxHpPercent: 0,
                armorPercent: 0,
                dodgeChance: 0,
                critChance: 0,
                huntingLootBonusPercent: 0
            };

    const equipmentFlatBonuses =
        getEquipmentFlatBonuses();

    const baseMaximumHp =
        getMaximumHpFromEndurance(
            stats.endurance
        );

    const maximumHpSkillBonus =
        typeof getSkillEffectValue ===
            "function"
            ? getSkillEffectValue(
                "maxHpPercentPerLevel"
            )
            : 0;
    const bowDodgeChanceBonus =
        typeof getBowDodgeChanceSkillBonus ===
            "function"
            ? getBowDodgeChanceSkillBonus()
            : 0;

    const crossbowCritChanceBonus =
        typeof getCrossbowCritChanceSkillBonus ===
            "function"
            ? getCrossbowCritChanceSkillBonus()
            : 0;

    const staffMaxManaBonus =
        typeof getStaffMaxManaSkillBonus ===
            "function"
            ? getStaffMaxManaSkillBonus()
            : 0;
    const bowCapstoneDodgeBonus =
        typeof getBowCapstoneDodgeBonus ===
            "function"
            ? getBowCapstoneDodgeBonus()
            : 0;
    const skill = (effectKey) =>
        typeof getSkillEffectValue === "function"
            ? getSkillEffectValue(effectKey)
            : 0;

    /*
     * Zbieramy składniki ze stanu gry; samo składanie wzorów jest w
     * composeDerivedStats() (js/core/combatCore.js). Kolejność składników
     * odpowiada dawnym łańcuchom dodawania.
     */
    return composeDerivedStats({
        stats,
        level: player.level,
        hpPercentParts: [
            maximumHpSkillBonus,
            foodMaxHpBonus,
            equipmentSetBonuses.maxHpPercent,
            typeof getSettlementBonus === "function"
                ? getSettlementBonus("combatMaxHpPercent")
                : 0
        ],
        manaPercentParts: [
            skill("maxManaPercentPerLevel"),
            staffMaxManaBonus
        ],
        armorFlat:
            equipmentFlatBonuses.armor +
            getWeaponClassStatBonus("armor"),
        armorPercentParts: [
            skill("armorPercentPerLevel"),
            foodArmorBonus,
            equipmentSetBonuses.armorPercent
        ],
        dodgeParts: [
            equipmentFlatBonuses.dodgeChance,
            skill("dodgeChancePercentPerLevel"),
            foodDodgeBonus,
            equipmentSetBonuses.dodgeChance,
            bowDodgeChanceBonus,
            bowCapstoneDodgeBonus,
            getWeaponClassStatBonus("dodgeChance")
        ],
        critChanceParts: [
            equipmentFlatBonuses.critChance,
            skill("critChancePercentPerLevel"),
            foodCritBonus,
            equipmentSetBonuses.critChance,
            typeof isHunterRangedAttack === "function" &&
                isHunterRangedAttack()
                ? getSkillEffectValue("rangedCritChancePercentPerLevel")
                : 0,
            crossbowCritChanceBonus,
            getWeaponClassStatBonus("critChance"),
            typeof getActivePotionEffectValue === "function"
                ? getActivePotionEffectValue("crit_chance")
                : 0
        ],
        critDamageParts: [
            equipmentFlatBonuses.critDamage,
            getWeaponClassStatBonus("critDamage"),
            skill("critDamagePercentPerLevel")
        ],
        lootParts: [
            equipmentFlatBonuses.lootBonus,
            equipmentSetBonuses.huntingLootBonusPercent
        ]
    });
}

const weaponCombatSettings = {
    default: {
        attackIntervalMs: 1000,
        damageMultiplier: 1,
        label: "Standardowa"
    },

    slashing: {
        attackIntervalMs: 1000,
        damageMultiplier: 1,
        label: "Broń sieczna"
    },

    dagger: {
        attackIntervalMs: 650,
        damageMultiplier: 0.75,
        label: "Sztylet"
    },

    blunt: {
        attackIntervalMs: 1200,
        damageMultiplier: 1.2,
        label: "Broń obuchowa"
    },

    bow: {
        attackIntervalMs: 800,
        damageMultiplier: 1,
        label: "Łuk"
    },

    crossbow: {
        attackIntervalMs: 1400,
        damageMultiplier: 1.75,
        label: "Kusza"
    },

    wand: {
        attackIntervalMs: 850,
        damageMultiplier: 1,
        label: "Różdżka"
    },

    staff: {
        attackIntervalMs: 1300,
        damageMultiplier: 1.5,
        label: "Kostur"
    }
};

/*
 * Premie rodzajów broni. Każda broń ma jeden stały bonus rosnący z jej
 * poziomem: wartość = podstawa + zakres * (poziom / 100), maks. na poz. 100.
 * Dodatkowo broń "naturalna" dla klasy wzmacnia jej umiejętności aktywne.
 */
const weaponClassBonuses = {
    dagger: { stat: "critChance", base: 3, range: 12, label: "Szansa na krytyk", unit: "%" },
    slashing: { stat: "critDamage", base: 5, range: 20, label: "Obrażenia krytyczne", unit: "%" },
    blunt: { stat: "armor", base: 1, range: 9, label: "Pancerz", unit: "" },
    bow: { stat: "dodgeChance", base: 1, range: 4, label: "Szansa na unik", unit: "%" },
    crossbow: { stat: "critChance", base: 2, range: 8, label: "Szansa na krytyk", unit: "%" },
    wand: { stat: "manaCostReduction", base: 3, range: 12, label: "Tańsze czary i umiejętności", unit: "%" },
    staff: { stat: "manaRegenPercent", base: 10, range: 30, label: "Regeneracja many", unit: "%" }
};

const weaponClassAbilityClasses = {
    dagger: { classId: "rogue", label: "Łotrzyk" },
    slashing: { classId: "warrior", label: "Wojownik" },
    blunt: { classId: "guardian", label: "Strażnik" },
    bow: { classId: "hunter", label: "Łowca" },
    crossbow: { classId: "hunter", label: "Łowca" },
    wand: { classId: "mage", label: "Mag" },
    staff: { classId: "mage", label: "Mag" }
};

function getWeaponClassBonusValue(weapon) {
    const definition = weaponClassBonuses[weapon?.weaponClass];

    if (!definition) {
        return 0;
    }

    const level = Math.max(1, Number(weapon.requiredLevel) || 1);

    return Math.round(
        (definition.base + definition.range * Math.min(1, level / 100)) * 10
    ) / 10;
}

function getWeaponClassStatBonus(stat, weaponOverride) {
    const weaponId = player?.equipment?.weapon;
    const weapon = weaponOverride || (weaponId ? items[weaponId] : null);
    const definition = weaponClassBonuses[weapon?.weaponClass];

    if (!definition || definition.stat !== stat) {
        return 0;
    }

    return getWeaponClassBonusValue(weapon);
}

/*
 * Broń "naturalna" dla klasy: +10% do jej umiejętności aktywnych.
 */
function getWeaponClassAbilityMultiplier() {
    const weaponId = player?.equipment?.weapon;
    const weapon = weaponId ? items[weaponId] : null;

    return (
        weapon &&
        weaponClassAbilityClasses[weapon.weaponClass]?.classId === player?.classId
    )
        ? 1.1
        : 1;
}

function getWeaponCombatSettings(
    weapon
) {
    const weaponClass =
        weapon?.weaponClass ||
        "default";

    const baseSettings =
        weaponCombatSettings[
        weaponClass
        ] ||
        weaponCombatSettings.default;

    /*
     * Premie przyspieszające.
     */
    const bowAttackSpeedBonus =
        typeof getBowAttackSpeedSkillBonus ===
            "function"
            ? getBowAttackSpeedSkillBonus(
                weapon
            )
            : 0;
    const bowCapstoneAttackSpeedBonus =
        typeof getBowCapstoneAttackSpeedBonus ===
            "function"
            ? getBowCapstoneAttackSpeedBonus(
                weapon
            )
            : 0;

    const slashingAttackSpeedBonus =
        typeof getSlashingAttackSpeedSkillBonus ===
            "function"
            ? getSlashingAttackSpeedSkillBonus(
                weapon
            )
            : 0;

    /*
     * Kara do szybkości broni obuchowej.
     */
    const bluntAttackSpeedPenalty =
        typeof getBluntAttackSpeedPenaltySkillBonus ===
            "function"
            ? getBluntAttackSpeedPenaltySkillBonus(
                weapon
            )
            : 0;

    const crossbowCapstoneAttackPenalty =
        typeof getCrossbowCapstoneAttackIntervalPenalty ===
            "function"
            ? getCrossbowCapstoneAttackIntervalPenalty(
                weapon
            )
            : 0;

    const totalAttackSpeedBonus =
        Math.max(
            0,
            bowAttackSpeedBonus +
            bowCapstoneAttackSpeedBonus +
            slashingAttackSpeedBonus +
            (
                typeof getActivePotionEffectValue ===
                    "function"
                    ? getActivePotionEffectValue("attack_speed")
                    : 0
            )
        );

    let attackIntervalMs =
        Math.max(
            100,
            Number(
                baseSettings.attackIntervalMs
            ) || 1000
        );

    /*
     * Większa szybkość oznacza
     * krótszy odstęp między atakami.
     */
    if (
        totalAttackSpeedBonus > 0
    ) {
        attackIntervalMs /=
            1 +
            totalAttackSpeedBonus /
            100;
    }

    const totalAttackIntervalPenalty =
        Math.max(
            0,
            bluntAttackSpeedPenalty +
            crossbowCapstoneAttackPenalty
        );

    if (
        totalAttackIntervalPenalty > 0
    ) {
        attackIntervalMs *=
            1 +
            totalAttackIntervalPenalty /
            100;
    }

    return {
        ...baseSettings,

        attackIntervalMs:
            Math.max(
                100,
                Math.floor(
                    attackIntervalMs
                )
            )
    };
}

function getWeaponCombatLabels(
    weapon
) {
    if (!weapon?.weaponClass) {
        return [];
    }

    const settings =
        getWeaponCombatSettings(
            weapon
        );

    const attackTime =
        (
            settings.attackIntervalMs /
            1000
        )
            .toFixed(1)
            .replace(".", ",");

    const labels = [
        "Rodzaj: " + settings.label,
        "Atak co: " + attackTime + " s"
    ];

    const damageBonus =
        Math.round(
            (
                settings.damageMultiplier -
                1
            ) *
            100
        );

    if (damageBonus > 0) {
        labels.push(
            "Siła trafienia: +" +
            damageBonus +
            "%"
        );
    }

    if (weapon.weaponClass === "dagger") {
        labels.push(
            "Siła trafienia: " +
            Math.round((settings.damageMultiplier - 1) * 100) + "%"
        );
    }

    const meleeScaling = MELEE_STAT_SCALING[weapon.weaponClass];

    if (meleeScaling) {
        labels.push(
            "Obrażenia rosną też ze: " +
            (meleeScaling.stat === "dexterity" ? "zręczności" : "wytrzymałości") +
            (meleeScaling.factor < 1 ? " (" + Math.round(meleeScaling.factor * 100) + "%)" : "")
        );
    }

    const bonusDefinition = weaponClassBonuses[weapon.weaponClass];

    if (bonusDefinition) {
        labels.push(
            bonusDefinition.label + ": +" +
            String(getWeaponClassBonusValue(weapon)).replace(".", ",") +
            bonusDefinition.unit
        );
    }

    const abilityClass = weaponClassAbilityClasses[weapon.weaponClass];

    if (abilityClass) {
        labels.push(abilityClass.label + ": umiejętności +10% obrażeń");
    }

    return labels;
}

function getAttack() {
    const derived =
        getDerivedStats();

    const weaponId =
        player.equipment.weapon;

    const weapon =
        weaponId
            ? items[weaponId]
            : null;

    let damage = 0;

    if (!weapon) {
        const meleeBonus =
            typeof getMeleeDamageSkillBonus ===
                "function"
                ? getMeleeDamageSkillBonus()
                : 0;

        const baseDamage =
            derived.meleeDamage;

        damage = Math.floor(
            baseDamage *
            (
                1 +
                meleeBonus / 100
            )
        );
    } else if (
        weapon.weaponType === "melee"
    ) {
        const meleeBonus =
            typeof getMeleeDamageSkillBonus ===
                "function"
                ? getMeleeDamageSkillBonus()
                : 0;

        const slashingFlatDamageBonus =
            typeof getSlashingFlatDamageSkillBonus ===
                "function"
                ? getSlashingFlatDamageSkillBonus(
                    weapon
                )
                : 0;
        const bluntDamageBonus =
            typeof getBluntDamageSkillBonus ===
                "function"
                ? getBluntDamageSkillBonus(
                    weapon
                )
                : 0;

        const baseDamage =
            getUpgradedItemStat(weapon, weapon.damage) +
            calculateMeleeStatDamage(
                weapon.weaponClass,
                getTotalStats()
            ) +
            slashingFlatDamageBonus;

        const combatSettings =
            getWeaponCombatSettings(
                weapon
            );

        damage = Math.floor(
            baseDamage *
            (
                1 +
                meleeBonus / 100
            ) *
            (
                1 +
                bluntDamageBonus / 100
            ) *
            combatSettings.damageMultiplier
        );

    } else if (
        weapon.weaponType === "ranged"
    ) {
        const rangedBonus =
            typeof getRangedDamageSkillBonus ===
                "function"
                ? getRangedDamageSkillBonus()
                : 0;
        const crossbowCapstoneDamageBonus =
            typeof getCrossbowCapstoneDamageBonus ===
                "function"
                ? getCrossbowCapstoneDamageBonus(
                    weapon
                )
                : 0;

        const baseDamage =
            getUpgradedItemStat(weapon, weapon.damage) +
            derived.rangedDamage;

        const combatSettings =
            getWeaponCombatSettings(
                weapon
            );

        damage = Math.floor(
            baseDamage *
            (
                1 +
                rangedBonus / 100
            ) *
            combatSettings.damageMultiplier *
            (
                1 +
                crossbowCapstoneDamageBonus /
                100
            )
        );

    } else if (
        weapon.weaponType === "magic"
    ) {
        const magicBonus =
            typeof getMagicDamageSkillBonus ===
                "function"
                ? getMagicDamageSkillBonus()
                : 0;

        const staffManaDamageBonus =
            typeof getStaffManaDamageSkillBonus ===
                "function"
                ? getStaffManaDamageSkillBonus(
                    weapon,
                    derived.maxMana
                )
                : 0;

        const staffCapstoneManaDamageBonus =
            typeof getStaffCapstoneManaDamageBonus ===
                "function"
                ? getStaffCapstoneManaDamageBonus(
                    weapon,
                    derived.maxMana
                )
                : 0;

        const baseDamage =
            getUpgradedItemStat(weapon, weapon.damage) +
            derived.magicDamage +
            staffManaDamageBonus +
            staffCapstoneManaDamageBonus;
        const combatSettings =
            getWeaponCombatSettings(
                weapon
            );
        damage = Math.floor(
            baseDamage *
            (
                1 +
                magicBonus / 100
            ) *
            combatSettings.damageMultiplier
        );
    } else {
        damage = Math.floor(
            getUpgradedItemStat(weapon, weapon.damage) +
            derived.meleeDamage
        );
    }

    const damageAfterPotion =
        applyWeaponDamagePotionBonus(
            damage,
            weapon
        );

    const settlementAttackBonus =
        typeof getSettlementBonus === "function"
            ? Math.max(0, Number(getSettlementBonus("attackPercent")) || 0)
            : 0;
    const damageAfterSettlement = Math.floor(
        damageAfterPotion * (1 + settlementAttackBonus / 100)
    );

    return applyClassProgressionDamageBonus(
        damageAfterSettlement,
        weapon
    );
}

function applySpellDamagePotionBonus(
    damage
) {
    const safeDamage =
        Math.max(
            0,
            Number(damage) || 0
        );

    const potionBonus =
        getActivePotionEffectValue(
            "spell_damage"
        );

    const damageMultiplier =
        1 + potionBonus / 100;

    return Math.floor(
        safeDamage *
        damageMultiplier
    );
}

function getActivePotionEffectValue(
    effectId
) {
    const potionEffects =
        player.activeEffects
            ?.potionEffects;

    if (
        !potionEffects ||
        typeof potionEffects !== "object"
    ) {
        return 0;
    }

    const effect =
        potionEffects[effectId];

    if (!effect) {
        return 0;
    }

    const expiresAt =
        Number(effect.expiresAt) || 0;

    if (expiresAt <= Date.now()) {
        return 0;
    }

    return Math.max(
        0,
        Number(effect.value) || 0
    );
}

function applyCombatDefensePotionReduction(
    damage
) {
    const safeDamage =
        Math.max(
            0,
            Number(damage) || 0
        );

    const potionReduction =
        getActivePotionEffectValue(
            "combat_defense"
        );

    const damageMultiplier =
        1 - potionReduction / 100;

    return Math.max(
        1,
        Math.floor(
            safeDamage *
            damageMultiplier
        )
    );
}

function getWeaponPotionEffectId(
    weapon
) {
    if (
        !weapon ||
        weapon.weaponType === "melee"
    ) {
        return "melee_weapon_damage";
    }

    if (
        weapon.weaponType === "ranged"
    ) {
        return "ranged_weapon_damage";
    }

    if (
        weapon.weaponType === "magic"
    ) {
        return "magic_weapon_damage";
    }

    return null;
}

function applyWeaponDamagePotionBonus(
    damage,
    weapon
) {
    const safeDamage =
        Math.max(
            0,
            Number(damage) || 0
        );

    const effectId =
        getWeaponPotionEffectId(
            weapon
        );

    if (!effectId) {
        return Math.floor(
            safeDamage
        );
    }

    const potionBonus =
        getActivePotionEffectValue(
            effectId
        );

    const damageMultiplier =
        1 + potionBonus / 100;

    return Math.floor(
        safeDamage *
        damageMultiplier
    );
}

function applyClassProgressionDamageBonus(
    damage,
    weapon
) {
    const safeDamage = Math.max(
        0,
        Number(damage) || 0
    );

    if (
        typeof getClassProgressionBonuses !==
        "function"
    ) {
        return Math.floor(safeDamage);
    }

    const progression =
        getClassProgressionBonuses();

    let bonusPercent = 0;

    const isMeleeWeapon =
        !weapon ||
        weapon.weaponType === "melee";

    const isRangedWeapon =
        weapon?.weaponType === "ranged";

    if (
        player.classId === "warrior" &&
        isMeleeWeapon
    ) {
        bonusPercent = Math.max(
            0,
            Number(
                progression.meleeDamagePercent
            ) || 0
        );
    }

    if (
        player.classId === "hunter" &&
        isRangedWeapon
    ) {
        bonusPercent = Math.max(
            0,
            Number(
                progression.rangedDamagePercent
            ) || 0
        );
    }

    return Math.floor(
        safeDamage *
        (1 + bonusPercent / 100)
    );
}

function calculatePlayerDamage() {
    const derived =
        getDerivedStats();

    let damage =
        getAttack();

    const weaponId =
        player.equipment
            ?.weapon;

    const weapon =
        weaponId
            ? items[weaponId]
            : null;
    const isMeleeAttack =
        !weapon ||
        weapon.weaponType ===
        "melee";


    const weaponCritChanceBonus =
        typeof getCombatWeaponCritChanceBonus ===
            "function"
            ? getCombatWeaponCritChanceBonus(
                weapon
            )
            : 0;

    const critRoll =
        Math.random() * 100;

    const criticalHitsDisabled =
        typeof shouldDisableCombatCapstoneCriticalHits ===
            "function"
            ? shouldDisableCombatCapstoneCriticalHits(
                weapon
            )
            : false;

    const crossbowCritDamageBonus =
        typeof getCrossbowCritDamageSkillBonus ===
            "function"
            ? getCrossbowCritDamageSkillBonus(
                weapon
            )
            : 0;

    const bluntDamageBonus =
        typeof getBluntNonCriticalDamageSkillBonus ===
            "function"
            ? getBluntNonCriticalDamageSkillBonus(
                weapon
            )
            : 0;

    /*
     * Sam wynik trafienia (krytyk, mnożniki) liczy czysta funkcja
     * resolvePlayerHit() z js/core/combatCore.js.
     */
    let attackResult = resolvePlayerHit({
        baseDamage: damage,
        critChance: derived.critChance,
        weaponCritChanceBonus,
        critRoll,
        criticalHitsDisabled,
        isMeleeAttack,
        meleeCritDamageBonus: derived.meleeCritDamageBonus,
        critDamage: derived.critDamage,
        crossbowCritDamageBonus,
        bluntDamageBonus
    });

    if (
        typeof applyCombatWeaponCapstoneAttackModifiers ===
        "function"
    ) {
        attackResult =
            applyCombatWeaponCapstoneAttackModifiers(
                attackResult,
                weapon
            );
    }
    if (
        typeof applyWarriorAttackModifiers ===
        "function"
    ) {
        attackResult =
            applyWarriorAttackModifiers(
                attackResult
            );
    }

    if (
        typeof applyHunterAttackModifiers ===
        "function"
    ) {
        attackResult =
            applyHunterAttackModifiers(
                attackResult
            );
    }

    if (
        typeof applyRogueAttackModifiers ===
        "function"
    ) {
        attackResult =
            applyRogueAttackModifiers(
                attackResult
            );
    }

    return attackResult;
}
