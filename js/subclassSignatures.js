/*
 * Sygnaturowe mechaniki podklas w walce. Matematyka jest w
 * js/core/signatureCore.js; tutaj tylko odczyt umiejętności gracza,
 * stan walki (ładunki, jednorazowe premie) i podpięcie pod hooki w battle.js.
 *
 * Uwaga: mechaniki działają w walce na żywo. Symulacja offline liczy tylko
 * zwykłe pasywne bonusy procentowe, więc sygnaturowych efektów nie uwzględnia.
 */
const signatureState = {
    focusStacks: 0,
    hitsOnEnemy: 0,
    dodgeReady: false,
    killReady: false,
    retributionReady: false,
    killStreak: 0,
    braceStacks: 0
};

let signatureValuesCache = { key: null, values: null };

function getSignatureValues() {
    const key =
        (player.classId || "") +
        "|" +
        (player.subclassId || "") +
        "|" +
        JSON.stringify(player.skills || {});

    if (signatureValuesCache.key === key) {
        return signatureValuesCache.values;
    }

    const values = emptySignatureValues();

    if (player.classId && typeof getSkillEffectValue === "function") {
        SIGNATURE_KEYS.forEach((name) => {
            values[name] = getSkillEffectValue("sig" + name.charAt(0).toUpperCase() + name.slice(1) + "PerLevel");
        });
    }

    signatureValuesCache = { key, values };
    return values;
}

function hasSignatureEffects() {
    return Object.values(getSignatureValues()).some((value) => value > 0);
}

function resetSignatureEnemyState() {
    signatureState.focusStacks = 0;
    signatureState.hitsOnEnemy = 0;
    signatureState.braceStacks = 0;
}

function resetSignatureCombatState() {
    resetSignatureEnemyState();
    signatureState.dodgeReady = false;
    signatureState.killReady = false;
    signatureState.retributionReady = false;
    signatureState.killStreak = 0;
}

function getSignatureHpFraction() {
    const maxHp = getDerivedStats().maxHp;
    return maxHp > 0 ? Math.max(0, Math.min(1, player.hp / maxHp)) : 1;
}

function getSignatureManaFraction() {
    const maxMana = getDerivedStats().maxMana;
    return maxMana > 0 ? Math.max(0, Math.min(1, (Number(player.mana) || 0) / maxMana)) : 0;
}

function getSignatureEnemyHpFraction() {
    return enemy && enemy.maxHp > 0 ? Math.max(0, Math.min(1, enemy.hp / enemy.maxHp)) : 1;
}

/*
 * Modyfikuje wynik zwykłego ataku gracza (wywoływane z autoAttack).
 * Zwraca ten sam obiekt z poprawionym damage i ewentualnym krytykiem.
 */
function applySignatureAttackModifiers(attackResult) {
    const values = getSignatureValues();

    if (!attackResult || !hasSignatureEffects()) {
        return attackResult;
    }

    const enemyHpFraction = getSignatureEnemyHpFraction();
    const derived = getDerivedStats();

    const ctx = {
        hpFraction: getSignatureHpFraction(),
        manaFraction: getSignatureManaFraction(),
        enemyHpFraction,
        isBossOrElite:
            player.isBossFight === true || (enemy && (enemy.encounterType === "elite" || enemy.encounterType === "boss")),
        focusStacks: signatureState.focusStacks,
        isFirstHit: signatureState.hitsOnEnemy === 0,
        dodgeReady: signatureState.dodgeReady,
        killReady: signatureState.killReady,
        retributionReady: signatureState.retributionReady,
        killStreak: signatureState.killStreak
    };

    const crit = rollSignatureCrit(values, {
        damage: attackResult.damage,
        critDamagePercent: derived.critDamage,
        roll: Math.random() * 100,
        enemyHpFraction,
        alreadyCritical: attackResult.isCritical === true
    });

    if (crit.isCritical) {
        attackResult.damage = crit.damage;
        attackResult.isCritical = true;
    }

    const outgoing = applyOutgoingMultiplier(attackResult.damage, values, ctx);
    attackResult.damage = outgoing.damage;
    attackResult.signatureBonusPercent = Math.round(outgoing.percent * 10) / 10;

    signatureState.focusStacks = Math.min(SIGNATURE_LIMITS.FOCUS_MAX_STACKS, signatureState.focusStacks + 1);
    signatureState.hitsOnEnemy++;
    signatureState.dodgeReady = false;
    signatureState.killReady = false;
    signatureState.retributionReady = false;

    return attackResult;
}

/* Dodatkowe obrażenia z krwawienia, podpalenia i trucizny (Jad potęgi). */
function getSignatureDotBonus(dotDamage) {
    return calculateDotBonus(getSignatureValues(), dotDamage);
}

/* Krwiopijca: leczenie z trafień krytycznych. Zwraca wyleczone HP. */
function applySignatureCritLifesteal(damage) {
    const heal = calculateCritLifesteal(getSignatureValues(), damage);

    if (heal <= 0) {
        return 0;
    }

    const maxHp = getDerivedStats().maxHp;
    const before = player.hp;
    player.hp = Math.min(maxHp, player.hp + heal);
    return player.hp - before;
}

/* Osłabienie wroga, redukcja przy niskim HP i blok. Zwraca {damage, blocked}. */
function applySignatureIncomingDamage(damage) {
    return calculateIncomingAdjustment(damage, getSignatureValues(), {
        hpFraction: getSignatureHpFraction(),
        braceStacks: signatureState.braceStacks,
        roll: Math.random() * 100
    });
}

/*
 * Po otrzymanym ciosie: uzdrowienie, kolce i premia odwetu.
 * Zwraca {heal, thorns} (kolce zadają obrażenia aktualnemu wrogowi).
 */
function onSignaturePlayerHit(damageTaken) {
    const values = getSignatureValues();
    const result = { heal: 0, thorns: 0 };

    if (!hasSignatureEffects()) {
        return result;
    }

    signatureState.retributionReady = true;
    signatureState.braceStacks = Math.min(SIGNATURE_LIMITS.BRACE_MAX_STACKS, signatureState.braceStacks + 1);

    const recovery = calculateHitRecovery(values, damageTaken);

    if (recovery.heal > 0 && player.hp > 0) {
        const maxHp = getDerivedStats().maxHp;
        const before = player.hp;
        player.hp = Math.min(maxHp, player.hp + recovery.heal);
        result.heal = player.hp - before;
    }

    if (recovery.thorns > 0 && enemy) {
        enemy.hp -= recovery.thorns;
        result.thorns = recovery.thorns;
    }

    return result;
}

/* Po uniku: premia następnego ataku (Strzał z uniku) i leczenie (Śliskie palce). Zwraca wyleczone HP. */
function onSignatureDodge() {
    signatureState.dodgeReady = true;

    const maxHp = getDerivedStats().maxHp;
    const heal = calculateDodgeHeal(getSignatureValues(), maxHp);

    if (heal <= 0 || player.hp <= 0) {
        return 0;
    }

    const before = player.hp;
    player.hp = Math.min(maxHp, player.hp + heal);
    return player.hp - before;
}

/* Po pokonaniu przeciwnika: leczenie, mana i premia następnego ataku. */
function onSignatureEnemyDefeated() {
    const values = getSignatureValues();
    const derived = getDerivedStats();
    const recovery = calculateKillRecovery(values, derived.maxHp, derived.maxMana);
    const result = { heal: 0, mana: 0 };

    if (recovery.heal > 0 && player.hp > 0) {
        const before = player.hp;
        player.hp = Math.min(derived.maxHp, player.hp + recovery.heal);
        result.heal = player.hp - before;
    }

    if (recovery.mana > 0) {
        const before = Number(player.mana) || 0;
        player.mana = Math.min(derived.maxMana, before + recovery.mana);
        result.mana = player.mana - before;
    }

    if (values.killMomentum > 0) {
        signatureState.killReady = true;
    }

    signatureState.killStreak = Math.min(SIGNATURE_LIMITS.STREAK_MAX_STACKS, signatureState.killStreak + 1);

    resetSignatureEnemyState();
    return result;
}

/*
 * Dzika regeneracja (HP) i Przepływ many (mana) co turę przeciwnika.
 * Zwraca {heal, mana}.
 */
function applySignatureCombatRegen() {
    const values = getSignatureValues();
    const derived = getDerivedStats();
    const result = { heal: 0, mana: 0 };

    if (player.hp <= 0) {
        return result;
    }

    const regen = calculateCombatRegen(values, derived.maxHp);

    if (regen > 0) {
        const before = player.hp;
        player.hp = Math.min(derived.maxHp, player.hp + regen);
        result.heal = player.hp - before;
    }

    const manaFlow = calculateManaFlow(values, derived.maxMana);

    if (manaFlow > 0) {
        const before = Number(player.mana) || 0;
        player.mana = Math.min(derived.maxMana, before + manaFlow);
        result.mana = player.mana - before;
    }

    return result;
}

/*
 * Uśredniony wpływ sygnatur na symulację offline (js/offline/offlineCombat.js).
 * Bez umiejętności sygnaturowych zwraca model neutralny (mnożniki 1, zero leczenia).
 */
function getOfflineSignatureModel(incomingPerSecond = 0) {
    const derived = getDerivedStats();

    return calculateOfflineSignatureModel(getSignatureValues(), {
        dodgeChancePercent: derived.dodgeChance,
        critMultiplier: Math.max(1, (Number(derived.critDamage) || 150) / 100),
        maxHp: derived.maxHp,
        incomingPerSecond
    });
}
