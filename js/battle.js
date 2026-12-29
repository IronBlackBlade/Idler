var isFighting = false;
var intervalId = null;
var enemyIntervalId = null;
var enemySlowUntil = 0;
var enemyAttackSkipChance = 0;
var isRespawning = false;
var respawnTimeLeft = 0;

// Minimalna przerwa między jedną walką a drugą (po pokonaniu przeciwnika).
var NEXT_FIGHT_DELAY_MS = 2000;
var nextFightAllowedAt = 0;

// Wpis o nowym przeciwniku pojawia się dopiero po przerwie ("szukanie").
function announceNextEnemyAfterPause() {
  const enemyName = enemy && enemy.name;

  setTimeout(() => {
    if (isFighting && enemy && enemy.name === enemyName) {
      addCombatLog("👹 Pojawił się nowy przeciwnik: " + enemyName + ".");
    }
  }, NEXT_FIGHT_DELAY_MS);
}
var explorationRespawnShieldHp = 0;

const COMBAT_REENTRY_COOLDOWN_MS = 15 * 1000;

function applyCombatMonsterBalance() {
  if (typeof enemy === "undefined" || !enemy) {
    return;
  }

  if (typeof window === "undefined" || !window.idlerMonsterBalance) {
    return;
  }

  const balance = window.idlerMonsterBalance[enemy.id];

  if (!balance) {
    return;
  }

  if (Number.isFinite(Number(balance.hp))) {
    enemy.hp = Number(balance.hp);
    enemy.maxHp = Number(balance.hp);
  }

  if (Number.isFinite(Number(balance.attack))) {
    enemy.attack = Number(balance.attack);
  }

  if (balance.encounterType) {
    enemy.encounterType = balance.encounterType;
  }
}

function resetExplorationRespawnShield() {
  explorationRespawnShieldHp = 0;
}

function grantExplorationRespawnShield(maximumHp) {
  const safeMaximumHp = Math.max(0, Number(maximumHp) || 0);

  const shieldPercent =
    typeof getExplorationRespawnShieldPercent === "function"
      ? getExplorationRespawnShieldPercent()
      : 0;

  const shieldHp = Math.max(
    0,
    Math.floor((safeMaximumHp * shieldPercent) / 100),
  );

  explorationRespawnShieldHp = shieldHp;

  return shieldHp;
}

function absorbExplorationRespawnShieldDamage(damage) {
  const safeDamage = Math.max(0, Math.floor(Number(damage) || 0));

  const safeShield = Math.max(
    0,
    Math.floor(Number(explorationRespawnShieldHp) || 0),
  );

  const absorbedDamage = Math.min(safeDamage, safeShield);

  explorationRespawnShieldHp = safeShield - absorbedDamage;

  return {
    damage: safeDamage - absorbedDamage,

    absorbedDamage,

    remainingShield: explorationRespawnShieldHp,
  };
}

function getCombatCooldownMillisecondsLeft() {
  const cooldownUntil = Number(player.combatCooldownUntil) || 0;

  return Math.max(0, cooldownUntil - Date.now());
}

function getCombatCooldownSecondsLeft() {
  return Math.ceil(getCombatCooldownMillisecondsLeft() / 1000);
}

function startCombatReentryCooldown() {
  player.combatCooldownUntil = Date.now() + COMBAT_REENTRY_COOLDOWN_MS;
}

var combatLogMessages = window.combatLogMessages || [];
window.combatLogMessages = combatLogMessages;

const COMBAT_LOG_MAX_ENTRIES = 50;

function addCombatLog(message) {
  combatLogMessages.push(message);

  if (combatLogMessages.length > COMBAT_LOG_MAX_ENTRIES) {
    combatLogMessages.shift();
  }

  renderCombatLog();
}

function renderCombatLog() {
  const logContainer = document.getElementById("combat-log");
  if (!logContainer) return;

  logContainer.innerHTML = "";

  combatLogMessages.forEach((message) => {
    const div = document.createElement("div");
    div.className = "combat-log-entry";

    if (
      message.includes("Niezłomna obrona") ||
      message.includes("Smoczy gniew")
    ) {
      div.classList.add("set-effect");
    } else if (message.includes("Krytyczne")) {
      div.classList.add("crit");
    } else if (
      message.includes("Zadałeś") ||
      message.includes("zadaje") ||
      message.includes("zadają") ||
      message.includes("uderza za")
    ) {
      div.classList.add("damage");
    } else if (
      message.includes("EXP") ||
      message.includes("złota") ||
      message.includes("Awans")
    ) {
      div.classList.add("reward");
    } else if (message.includes("Zdobyto przedmiot")) {
      div.classList.add("loot");
    } else if (message.includes("pokonany") || message.includes("Odrodzenie")) {
      div.classList.add("death");
    } else if (
      message.includes("Boss") ||
      message.includes("boss") ||
      message.includes("👑")
    ) {
      div.classList.add("boss");
    } else {
      div.classList.add("system");
    }

    div.textContent = message;

    logContainer.appendChild(div);
  });

  logContainer.scrollTop = logContainer.scrollHeight;
}

function clearCombatLog() {
  combatLogMessages = [];
  window.combatLogMessages = combatLogMessages;

  renderCombatLog();

  if (typeof saveGame === "function") {
    saveGame();
  }
}

function getGoblinHideoutKeyDropChance(bossKillsSinceKey) {
  const safeBossKills = Math.max(1, Math.floor(Number(bossKillsSinceKey) || 1));

  if (safeBossKills <= 5) {
    return 5;
  }

  if (safeBossKills <= 10) {
    return 10;
  }

  if (safeBossKills <= 15) {
    return 25;
  }

  return 50;
}

const dungeonKeyDropConfigs = {
  goblinHideout: {
    locationId: "forest",
    bossId: "goblin_chief",
    keyItemId: "goblin_hideout_key",
    bossName: "Goblini Herszt",
    keyName: "Klucz do Kryjówki Goblinów",
    icon: "🗝️",
  },

  koboldTunnels: {
    locationId: "cave",
    bossId: "kobold_king",
    keyItemId: "kobold_tunnels_key",
    bossName: "Strażnik Głębokiego Szybu",
    keyName: "Klucz do Gniazda Głębinowych Pełzaczy",
    icon: "⛏️",
  },

  guardianSanctum: {
    locationId: "ruins",
    bossId: "ancient_guardian",
    keyItemId: "guardian_sanctum_key",
    bossName: "Ostatni Strażnik",
    keyName: "Klucz do Krypty Ostatniego Przymierza",
    icon: "⚔️",
  },

  frostCitadel: {
    locationId: "ice",
    bossId: "frost_queen",
    keyItemId: "frost_citadel_key",
    bossName: "Królowa Mrozu",
    keyName: "Klucz do Twierdzy Szronu",
    icon: "❄️",
  },

  volcanoHeart: {
    locationId: "volcano",
    bossId: "volcanic_dragon",
    keyItemId: "volcano_heart_key",
    bossName: "Pradawny Smok Wulkanu",
    keyName: "Klucz do Serca Wulkanu",
    icon: "🌋",
  },

  abyssCitadel: {
    locationId: "abyss",
    bossId: "abyss_lord",
    keyItemId: "abyss_citadel_key",
    bossName: "Władca Otchłani",
    keyName: "Klucz do Cytadeli Otchłani",
    icon: "🌌",
  },

  prismaticSpire: {
    locationId: "crystalPeaks",
    bossId: "heart_of_the_mountain",
    keyItemId: "crystal_spire_key",
    bossName: "Serce Góry",
    keyName: "Klucz do Pryzmatycznej Iglicy",
    icon: "💎",
  },

  deepPalace: {
    locationId: "sunkenKingdom",
    bossId: "crown_leviathan",
    keyItemId: "deep_palace_key",
    bossName: "Lewiatan Korony",
    keyName: "Klucz do Pałacu Głębin",
    icon: "🏛️",
  },

  titanForge: {
    locationId: "forgottenDepths",
    bossId: "forge_titan",
    keyItemId: "titan_forge_key",
    bossName: "Tytan Kuźni",
    keyName: "Klucz do Kuźni Tytana",
    icon: "⚒️",
  },

  lightningCitadel: {
    locationId: "stormySkies",
    bossId: "tempest_sovereign",
    keyItemId: "lightning_citadel_key",
    bossName: "Władca Burzy",
    keyName: "Klucz do Błyskawicznej Cytadeli",
    icon: "⚡",
  },
};

function ensureDungeonKeyProgress(dungeonId) {
  if (
    !player.dungeonKeyProgress ||
    typeof player.dungeonKeyProgress !== "object" ||
    Array.isArray(player.dungeonKeyProgress)
  ) {
    player.dungeonKeyProgress = {};
  }

  if (
    !player.dungeonKeyProgress[dungeonId] ||
    typeof player.dungeonKeyProgress[dungeonId] !== "object"
  ) {
    player.dungeonKeyProgress[dungeonId] = {
      firstKeyGranted: false,
      bossKillsSinceKey: 0,
    };
  }

  const progress = player.dungeonKeyProgress[dungeonId];

  progress.firstKeyGranted = progress.firstKeyGranted === true;

  progress.bossKillsSinceKey = Math.max(
    0,
    Math.floor(Number(progress.bossKillsSinceKey) || 0),
  );

  return progress;
}

/* Maksymalna liczba kluczy do jednego lochu w plecaku (0.2.69). */
const DUNGEON_KEY_INVENTORY_LIMIT = 5;

/*
 * Gdy plecak ma już komplet kluczy, zamiast klucza dajemy losowy łup z tej lokacji
 * (losowanie ważone szansami z tabel łupów zwykłych wrogów i bossa).
 */
function grantDungeonKeyCapReplacementLoot(locationId) {
  const location =
    typeof locations !== "undefined" ? locations[locationId] : null;

  if (!location) {
    return null;
  }

  const entries = [];

  [...(location.enemies || []), location.boss].forEach((enemy) => {
    (enemy?.loot || []).forEach((drop) => {
      if (drop?.item && items[drop.item] && Number(drop.chance) > 0) {
        entries.push({ itemId: drop.item, weight: Number(drop.chance) });
      }
    });
  });

  if (entries.length === 0) {
    return null;
  }

  let roll = Math.random() * entries.reduce((sum, entry) => sum + entry.weight, 0);
  let chosen = entries[entries.length - 1];

  for (const entry of entries) {
    roll -= entry.weight;

    if (roll <= 0) {
      chosen = entry;
      break;
    }
  }

  return addItemToInventory(chosen.itemId, 1) ? chosen.itemId : null;
}

function tryGrantDungeonKey(defeatedEnemy, locationId = player.location) {
  const matchedEntry = Object.entries(dungeonKeyDropConfigs).find(
    ([dungeonId, config]) => {
      return (
        config.locationId === locationId && config.bossId === defeatedEnemy?.id
      );
    },
  );
  if (!matchedEntry) {
    return null;
  }

  const [dungeonId, config] = matchedEntry;
  const progress = ensureDungeonKeyProgress(dungeonId);

  let chance = 100;
  let guaranteed = false;

  if (progress.firstKeyGranted !== true) {
    guaranteed = true;
  } else {
    progress.bossKillsSinceKey++;

    // Władczyni Lodowego Szczytu: stała szansa 25% na klucz po pierwszym gwarantowanym dropie.
    // Pozostali bossowie zachowują dotychczasowy system rosnącej szansy.
    chance =
      dungeonId === "frostCitadel"
        ? 25
        : getGoblinHideoutKeyDropChance(progress.bossKillsSinceKey);

    if (Math.random() * 100 > chance) {
      const nextChance = getGoblinHideoutKeyDropChance(
        progress.bossKillsSinceKey + 1,
      );

      addCombatLog(
        config.icon +
          " " +
          config.bossName +
          " nie pozostawił klucza. Szansa wynosiła " +
          chance +
          "%. Szansa przy następnym bossie: " +
          nextChance +
          "%.",
      );

      return {
        granted: false,
        guaranteed: false,
        chance,
        dungeonId,
      };
    }
  }

  if (
    typeof getInventoryItemQuantity === "function" &&
    getInventoryItemQuantity(config.keyItemId) >= DUNGEON_KEY_INVENTORY_LIMIT
  ) {
    const lootItemId = grantDungeonKeyCapReplacementLoot(locationId);

    progress.firstKeyGranted = true;
    progress.bossKillsSinceKey = 0;

    const lootName = lootItemId ? items[lootItemId].name : null;
    const capMessage =
      config.icon +
      " Masz już " +
      DUNGEON_KEY_INVENTORY_LIMIT +
      " klucze (max) – zamiast klucza: " +
      (lootName ? lootName : "brak łupu") +
      ".";

    addCombatLog(capMessage);

    if (typeof addSystemLog === "function") {
      addSystemLog(capMessage, "dungeon");
    }

    if (lootName && typeof showNotification === "function") {
      showNotification("Limit kluczy: zamiast klucza zdobyto " + lootName + ".", "success");
    }

    return {
      granted: false,
      capped: true,
      replacementItemId: lootItemId,
      guaranteed,
      chance,
      dungeonId,
    };
  }

  if (!addItemToInventory(config.keyItemId, 1)) {
    return null;
  }

  progress.firstKeyGranted = true;
  progress.bossKillsSinceKey = 0;

  const message = guaranteed
    ? config.icon +
      " Pierwsze zwycięstwo nad " +
      config.bossName +
      " zapewniło " +
      config.keyName +
      "!"
    : config.icon +
      " " +
      config.bossName +
      " pozostawił " +
      config.keyName +
      "! Szansa wynosiła " +
      chance +
      "%.";

  addCombatLog(message);

  if (typeof addSystemLog === "function") {
    addSystemLog(message, "dungeon");
  }

  if (typeof showNotification === "function") {
    showNotification("Zdobyto " + config.keyName + "!", "success");
  }

  return {
    granted: true,
    guaranteed,
    chance,
    dungeonId,
  };
}

function applyEnemySlow(durationSeconds, skipChance) {
  enemySlowUntil = Date.now() + durationSeconds * 1000;

  enemyAttackSkipChance = Math.max(0, Math.min(90, skipChance || 0));
}

function isEnemySlowed() {
  return enemySlowUntil > Date.now();
}

function shouldSlowedEnemySkipAttack() {
  if (!isEnemySlowed()) {
    return false;
  }

  const roll = Math.random() * 100;

  return roll <= enemyAttackSkipChance;
}

function clearEnemyCombatEffects() {
  enemySlowUntil = 0;
  enemyAttackSkipChance = 0;

  if (typeof clearEquipmentSetEnemyEffects === "function") {
    clearEquipmentSetEnemyEffects();
  }

  if (typeof clearWarriorBleeds === "function") {
    clearWarriorBleeds();
  }

  if (typeof clearIgnite === "function") {
    clearIgnite();
  }

  if (typeof clearRoguePoisons === "function") {
    clearRoguePoisons();
  }
}

function getPlayerAttackIntervalMs(includeWarriorBonuses = true) {
  const weaponId = player.equipment.weapon;

  const weapon = weaponId ? items[weaponId] : null;

  const combatSettings = getWeaponCombatSettings(weapon);

  const warriorAttackSpeed =
    includeWarriorBonuses &&
    typeof getWarriorBerserkerAttackSpeedPercent === "function"
      ? getWarriorBerserkerAttackSpeedPercent()
      : 0;

  const hunterAttackSpeed =
    includeWarriorBonuses && typeof getHunterAttackSpeedPercent === "function"
      ? getHunterAttackSpeedPercent()
      : 0;

  const rogueAttackSpeed =
    includeWarriorBonuses && typeof getRogueAttackSpeedPercent === "function"
      ? getRogueAttackSpeedPercent()
      : 0;

  return calculateAttackIntervalMs(combatSettings.attackIntervalMs, [
    warriorAttackSpeed,
    hunterAttackSpeed,
    rogueAttackSpeed,
  ]);
}

function schedulePlayerAttack() {
  if (!isFighting) {
    return;
  }

  // Po przerwie na "szukanie" nowy przeciwnik jest widoczny co najmniej
  // przez jeden normalny odstęp ataku, zanim padnie pierwszy cios.
  const attackInterval =
    getPlayerAttackIntervalMs() + Math.max(0, nextFightAllowedAt - Date.now());

  intervalId = setTimeout(() => {
    if (!isFighting) {
      return;
    }

    autoAttack();
    schedulePlayerAttack();
  }, attackInterval);
}

function autoAttack() {
  if (isRespawning || Date.now() < nextFightAllowedAt) {
    return;
  }

  let attackResult = calculatePlayerDamage();

  if (typeof applySignatureAttackModifiers === "function") {
    attackResult = applySignatureAttackModifiers(attackResult);
  }

  const bleedDamage =
    typeof collectWarriorBleedDamage === "function"
      ? collectWarriorBleedDamage()
      : 0;

  const igniteDamage =
    typeof collectIgniteDamage === "function" ? collectIgniteDamage() : 0;

  const poisonDamage =
    typeof collectRoguePoisonDamage === "function"
      ? collectRoguePoisonDamage()
      : 0;

  const dragonBurnDamage =
    typeof collectDragonWrathBurnDamage === "function"
      ? collectDragonWrathBurnDamage()
      : 0;

  const riftEchoDamage =
    typeof rollRiftEchoDamage === "function"
      ? rollRiftEchoDamage(attackResult.damage)
      : 0;

  const prismRefraction =
    attackResult.isCritical && typeof getPrismRefractionEffect === "function"
      ? getPrismRefractionEffect(
          attackResult.damage,
          getDerivedStats().maxHp,
        )
      : { damage: 0, healing: 0 };

  const signatureDotBonus =
    typeof getSignatureDotBonus === "function"
      ? getSignatureDotBonus(bleedDamage + igniteDamage + poisonDamage)
      : 0;

  const eagleDamageBonusPercent =
    typeof getEagleScoutDamageBonusPercent === "function"
      ? getEagleScoutDamageBonusPercent(enemy)
      : 0;

  // Atak podstawowy zawiera już premię Orła w addytywnej puli obrażeń (razem z Wilkiem).
  // Efekty okresowe dostają tę samą premię osobno; Echo i Rozszczepienie bazują już na
  // wzmocnionym ataku podstawowym, więc nie doliczamy im jej drugi raz.
  const periodicDamage =
    bleedDamage + igniteDamage + poisonDamage + signatureDotBonus + dragonBurnDamage;
  const boostedPeriodicDamage = Math.floor(
    periodicDamage * (1 + eagleDamageBonusPercent / 100),
  );
  const totalAttackDamage =
    attackResult.damage +
    boostedPeriodicDamage +
    riftEchoDamage +
    prismRefraction.damage;

  if (typeof applyEagleScoutCalculatedDamage === "function") {
    applyEagleScoutCalculatedDamage(enemy, totalAttackDamage);
  } else {
    enemy.hp -= totalAttackDamage;
  }

  if (riftEchoDamage > 0) {
    addCombatLog("🌀 Echo rozdarcia powtarza atak: " + riftEchoDamage + " obrażeń.");
  }

  if (prismRefraction.damage > 0) {
    const refractionMaxHp = getDerivedStats().maxHp;

    player.hp = Math.min(refractionMaxHp, player.hp + prismRefraction.healing);

    addCombatLog(
      "💎 Rozszczepienie zadaje " +
        prismRefraction.damage +
        " obrażeń" +
        (prismRefraction.healing > 0
          ? " i leczy " + prismRefraction.healing + " HP"
          : "") +
        ".",
    );
  }

  if (attackResult.isCritical) {
    addCombatLog(
      "💥 Krytyczne trafienie! Zadałeś " + attackResult.damage + " obrażeń.",
    );
  } else {
    addCombatLog("⚔️ Zadałeś " + attackResult.damage + " obrażeń.");
  }

  if (attackResult.signatureBonusPercent >= 1) {
    addCombatLog(
      "✨ Sygnatura podklasy zwiększyła obrażenia o " +
        attackResult.signatureBonusPercent +
        "%.",
    );
  }

  if (signatureDotBonus > 0) {
    addCombatLog("☠️ Jad potęgi dodał " + signatureDotBonus + " obrażeń z efektów.");
  }

  if (attackResult.isCritical && typeof applySignatureCritLifesteal === "function") {
    const lifesteal = applySignatureCritLifesteal(attackResult.damage);

    if (lifesteal > 0) {
      addCombatLog("🩸 Krwiopijca leczy " + lifesteal + " HP.");
    }
  }

  if (attackResult.warriorPowerStrike) {
    addCombatLog("💪 Potężne uderzenie zwiększyło obrażenia!");
  }

  if (attackResult.hunterSniperShot) {
    addCombatLog("🎯 Snajper: precyzyjny strzał trafił w słaby punkt!");
  }

  if (attackResult.hunterDoubleShot) {
    addCombatLog(
      "🏹 " +
        (attackResult.hunterAdditionalArrowCount > 1
          ? "Grad strzał"
          : "Podwójny strzał") +
        " zadał dodatkowo " +
        attackResult.hunterAdditionalArrowDamage +
        " obrażeń.",
    );
  }

  if (attackResult.hunterCounterShot) {
    addCombatLog("💨 Strzał odwetowy zwiększył obrażenia.");
  }

  if (attackResult.rogueShadowstep) {
    addCombatLog("💨 Krok cienia wzmocnił atak.");
  }

  if (attackResult.rogueExecutioner) {
    addCombatLog(
      "🗡️ Egzekutor zwiększył obrażenia przeciwko osłabionemu przeciwnikowi.",
    );
  }

  if (attackResult.rogueBladeDance) {
    addCombatLog(
      "⚔️ Taniec ostrzy zadał dodatkowo " +
        attackResult.rogueBladeDanceDamage +
        " obrażeń.",
    );
  }

  if (bleedDamage > 0) {
    addCombatLog("🩸 Krwawienie zadało " + bleedDamage + " obrażeń.");
  }

  if (igniteDamage > 0) {
    addCombatLog("🔥 Podpalenie zadało " + igniteDamage + " obrażeń.");
  }

  if (poisonDamage > 0) {
    addCombatLog("☠️ Trucizna zadała " + poisonDamage + " obrażeń.");
  }

  if (dragonBurnDamage > 0) {
    addCombatLog(
      "🔥 Smoczy gniew zadaje " + dragonBurnDamage + " obrażeń od podpalenia.",
    );
  }

  if (
    enemy.hp > 0 &&
    typeof tryApplyWarriorBleed === "function" &&
    tryApplyWarriorBleed(attackResult.damage)
  ) {
    addCombatLog("🩸 Przeciwnik zaczyna krwawić.");
  }

  if (
    enemy.hp > 0 &&
    typeof tryApplyRoguePoison === "function" &&
    tryApplyRoguePoison(attackResult.damage)
  ) {
    addCombatLog("☠️ Ostrze zatruło przeciwnika.");
  }

  if (
    enemy.hp > 0 &&
    attackResult.isCritical &&
    typeof applyDragonWrathBurn === "function"
  ) {
    const dragonBurnResult = applyDragonWrathBurn(attackResult.damage);

    if (dragonBurnResult.applied) {
      addCombatLog(
        "🔥 Smoczy gniew " +
          (dragonBurnResult.refreshed
            ? "odnawia podpalenie"
            : "podpala przeciwnika") +
          " na " +
          dragonBurnResult.ticksRemaining +
          " tury (" +
          dragonBurnResult.damagePerTick +
          " obrażeń na turę).",
      );
    }
  }

  if (enemy.hp > 0 && typeof castSelectedOffensiveSpell === "function") {
    castSelectedOffensiveSpell();
  }

  if (enemy.hp > 0 && typeof tickClassAbilityBleed === "function") {
    tickClassAbilityBleed();
  }

  if (enemy.hp <= 0) {
    clearEnemyCombatEffects();

    addCombatLog("☠️ Pokonałeś: " + enemy.name + ".");

    if (typeof onSignatureEnemyDefeated === "function") {
      const signatureKill = onSignatureEnemyDefeated();

      if (signatureKill.heal > 0) {
        addCombatLog("🩸 Krwiożerczość leczy " + signatureKill.heal + " HP.");
      }

      if (signatureKill.mana > 0) {
        addCombatLog("🔮 Wyssanie duszy przywraca " + signatureKill.mana + " many.");
      }
    }

    const setRewardBonuses =
      typeof getSetKillRewardBonuses === "function"
        ? getSetKillRewardBonuses()
        : { goldPercent: 0, expPercent: 0 };

    const locationRewardMultiplier =
      enemy.isDungeonEncounter !== true &&
      player.isBossFight !== true &&
      typeof getLocationRewardMultiplier === "function"
        ? getLocationRewardMultiplier(player.location)
        : 1;

    const bestiaryMultipliers =
      enemy.isDungeonEncounter !== true &&
      typeof getBestiaryRewardMultipliers === "function"
        ? getBestiaryRewardMultipliers(player.location)
        : { gold: 1, exp: 1 };

    const goldGain = calculateKillReward(
      enemy.gold,
      setRewardBonuses.goldPercent +
        (typeof getSettlementBonus === "function" ? getSettlementBonus("goldRewardPercent") : 0),
      locationRewardMultiplier,
      bestiaryMultipliers.gold,
    );

    const expGain = calculateKillReward(
      enemy.exp,
      setRewardBonuses.expPercent,
      locationRewardMultiplier,
      bestiaryMultipliers.exp,
    );

    player.gold += goldGain;

    player.exp += expGain;

    addCombatLog("⭐ Zdobyto " + expGain + " EXP i " + goldGain + " złota.");

    const devourHealing =
      typeof getVoidDevourHealing === "function"
        ? getVoidDevourHealing(getDerivedStats().maxHp)
        : 0;

    if (devourHealing > 0) {
      player.hp = Math.min(
        getDerivedStats().maxHp,
        player.hp + devourHealing,
      );

      addCombatLog("🌑 Żer Otchłani przywraca " + devourHealing + " HP.");
    }

    const defeatedEnemyWasBoss = player.isBossFight === true;

    const defeatedDungeonEnemy =
      enemy.isDungeonEncounter === true &&
      typeof isDungeonRunActive === "function" &&
      isDungeonRunActive();

    const defeatedEnemyType = defeatedEnemyWasBoss
      ? "boss"
      : enemy.encounterType || "normal";

    if (typeof recordBestiaryKill === "function") {
      recordBestiaryKill(enemy, defeatedEnemyType, player.location);
    }

    rollLoot(enemy);

    if (defeatedDungeonEnemy) {
      updateQuests(enemy.name);

      if (typeof handleDungeonEnemyDefeat === "function") {
        handleDungeonEnemyDefeat(enemy);
      }

      nextFightAllowedAt = Date.now() + NEXT_FIGHT_DELAY_MS;

      checkLevelUp();
      saveGame();
      refreshCombatInterface();

      return;
    }

    if (typeof tryOpenAutomaticHuntingChest === "function") {
      tryOpenAutomaticHuntingChest(enemy, defeatedEnemyType);
    }

    if (defeatedEnemyWasBoss && typeof tryGrantDungeonKey === "function") {
      tryGrantDungeonKey(enemy, player.location);
    }

    if (defeatedEnemyWasBoss && typeof grantFirstBossKillReward === "function") {
      grantFirstBossKillReward(player.location);
    }

    updateQuests(enemy.name);

    if (typeof updateLocationMasteryAfterKill === "function") {
      updateLocationMasteryAfterKill(defeatedEnemyWasBoss, defeatedEnemyType);
    }

    if (player.isBossFight) {
      const defeatedBossName = enemy.name;
      const progress = getCurrentLocationProgress();

      progress.bossKillsCounter = 0;
      progress.bossChance = 0;

      player.isBossFight = false;
      player.bossKillsCounter = 0;
      player.bossChance = 0;

      addCombatLog("👑 Boss został pokonany!");
      spawnEnemy();
      applyCombatMonsterBalance();
      announceNextEnemyAfterPause();
    } else {
      updateBossChanceAfterKill();

      const bossSpawned = trySpawnBoss();

      if (!bossSpawned) {
        spawnEnemy();
        applyCombatMonsterBalance();
        announceNextEnemyAfterPause();
      }
    }
    if (typeof refreshLocationProgressInterface === "function") {
      refreshLocationProgressInterface(player.location);
    }

    if (typeof refreshJournalLocationInterface === "function") {
      refreshJournalLocationInterface();
    }

    nextFightAllowedAt = Date.now() + NEXT_FIGHT_DELAY_MS;

    checkLevelUp();
    saveGame();
    refreshCombatInterface();

    return;
  }

  saveGame();
  refreshCombatInterface();
}

function autoEnemyAttack() {
  if (!isFighting || isRespawning || Date.now() < nextFightAllowedAt) {
    return;
  }

  if (!enemy || enemy.hp <= 0) {
    return;
  }

  enemyAttackPlayer();

  saveGame();
  refreshCombatInterface();
}

const BOSS_MINIMUM_DAMAGE = 10;

function isCurrentEnemyBoss() {
  return (
    player.isBossFight === true ||
    enemy?.encounterType === "boss" ||
    enemy?.encounterType === "dungeon_boss"
  );
}

function enemyAttackPlayer() {
  const derived = getDerivedStats();

  if (typeof castSelectedDefensiveSpell === "function") {
    castSelectedDefensiveSpell();
  }

  const regenerationHealing =
    typeof collectRegenerationHealing === "function"
      ? collectRegenerationHealing()
      : 0;

  if (regenerationHealing > 0) {
    addCombatLog("🌿 Regeneracja przywraca " + regenerationHealing + " HP.");
  }

  const foodRegenerationHealing =
    typeof collectFoodRegenerationHealing === "function"
      ? collectFoodRegenerationHealing()
      : 0;

  if (foodRegenerationHealing > 0) {
    addCombatLog(
      "🍲 Aktywny posiłek przywraca " + foodRegenerationHealing + " HP.",
    );
  }

  if (typeof applyGuardianCombatRegeneration === "function") {
    applyGuardianCombatRegeneration();
  }

  if (typeof applySignatureCombatRegen === "function") {
    const signatureRegen = applySignatureCombatRegen();

    if (signatureRegen.heal > 0) {
      addCombatLog("🌿 Dzika regeneracja leczy " + signatureRegen.heal + " HP.");
    }

    if (signatureRegen.mana > 0) {
      addCombatLog("🔷 Przepływ many przywraca " + signatureRegen.mana + " many.");
    }
  }

  if (
    typeof shouldSlowedEnemySkipAttack === "function" &&
    shouldSlowedEnemySkipAttack()
  ) {
    addCombatLog("❄️ Spowolniony przeciwnik nie zdążył zaatakować.");

    return;
  }

  if (
    typeof consumeMirrorImageCharge === "function" &&
    consumeMirrorImageCharge()
  ) {
    addCombatLog("🪞 Lustrzane odbicie przyjęło atak przeciwnika.");

    return;
  }

  const dodgeRoll = Math.random() * 100;
  const didDodge = dodgeRoll < derived.dodgeChance;

  if (didDodge) {
    addCombatLog("💨 Uniknąłeś ataku potwora.");

    if (typeof onSignatureDodge === "function") {
      const dodgeHeal = onSignatureDodge();

      if (dodgeHeal > 0) {
        addCombatLog("🤸 Śliskie palce leczą " + dodgeHeal + " HP.");
      }
    }

    const counterCharges =
      typeof registerHunterDodge === "function" ? registerHunterDodge() : 0;

    if (counterCharges > 0) {
      addCombatLog(
        "🏹 Unik przygotował " +
          (counterCharges === 1
            ? "strzał odwetowy."
            : counterCharges + " strzały odwetowe."),
      );
    }

    const shadowstepCharges =
      typeof registerRogueDodge === "function" ? registerRogueDodge() : 0;

    if (shadowstepCharges > 0) {
      addCombatLog("💨 Unik przygotował Krok cienia.");
    }

    return;
  }

  const rawDamage = enemy.attack || 1;

  const flatArmor = Math.max(0, Number(derived.armor) || 0);

  let reducedDamage = calculateIncomingDamage(
    rawDamage,
    flatArmor,
    derived.defense,
  );

  const barrierReduction =
    typeof getArcaneBarrierDamageReduction === "function"
      ? getArcaneBarrierDamageReduction()
      : 0;

  if (barrierReduction > 0) {
    reducedDamage = applyPercentDamageReduction(reducedDamage, barrierReduction);
  }

  const potionDefenseReduction =
    typeof getActivePotionEffectValue === "function"
      ? getActivePotionEffectValue("combat_defense")
      : 0;

  if (
    potionDefenseReduction > 0 &&
    typeof applyCombatDefensePotionReduction === "function"
  ) {
    reducedDamage = applyCombatDefensePotionReduction(reducedDamage);
  }

  const warriorDamageReduction =
    typeof getWarriorReceivedDamageReduction === "function"
      ? getWarriorReceivedDamageReduction()
      : 0;

  if (warriorDamageReduction > 0) {
    reducedDamage = Math.max(
      1,
      Math.floor(reducedDamage * (1 - warriorDamageReduction / 100)),
    );
  }

  const guardianDamageReduction =
    typeof getGuardianReceivedDamageReduction === "function"
      ? getGuardianReceivedDamageReduction()
      : 0;

  if (guardianDamageReduction > 0) {
    reducedDamage = Math.max(
      1,
      Math.floor(reducedDamage * (1 - guardianDamageReduction / 100)),
    );
  }

  const commanderDefenseResult =
    typeof applyCommanderDefenseToDamage === "function"
      ? applyCommanderDefenseToDamage(reducedDamage, derived.maxHp)
      : {
          damage: reducedDamage,
          triggered: false,
          active: false,
          reducedBy: 0,
          chargesRemaining: 0,
        };

  reducedDamage = commanderDefenseResult.damage;

  if (commanderDefenseResult.triggered) {
    addCombatLog(
      "🛡️ Niezłomna obrona aktywowała się: obrażenia -20% przez 3 ataki przeciwnika.",
    );
  }

  const tideWardResult =
    typeof applyTideWardToDamage === "function"
      ? applyTideWardToDamage(reducedDamage)
      : { damage: reducedDamage, triggered: false, reducedBy: 0 };

  reducedDamage = tideWardResult.damage;

  if (tideWardResult.triggered) {
    addCombatLog(
      "🌊 Bariera przypływu osłabiła uderzenie o " +
        tideWardResult.reducedBy +
        " obrażeń.",
    );
  }

  const manaShieldResult =
    typeof applyManaShieldToDamage === "function"
      ? applyManaShieldToDamage(reducedDamage)
      : {
          damage: reducedDamage,
          absorbed: 0,
          manaSpent: 0,
        };

  reducedDamage = manaShieldResult.damage;

  const explorationShieldResult =
    typeof absorbExplorationRespawnShieldDamage === "function"
      ? absorbExplorationRespawnShieldDamage(reducedDamage)
      : {
          damage: reducedDamage,

          absorbedDamage: 0,

          remainingShield: 0,
        };

  reducedDamage = explorationShieldResult.damage;

  if (explorationShieldResult.absorbedDamage > 0) {
    addCombatLog(
      "🧭 Tarcza odkrywcy pochłonęła " +
        explorationShieldResult.absorbedDamage +
        " obrażeń." +
        (explorationShieldResult.remainingShield > 0
          ? " Pozostało " +
            explorationShieldResult.remainingShield +
            " punktów tarczy."
          : " Tarcza została zniszczona."),
    );
  }
  
  if (typeof applySignatureIncomingDamage === "function") {
    const signatureIncoming = applySignatureIncomingDamage(reducedDamage);

    reducedDamage = signatureIncoming.damage;

    if (signatureIncoming.blocked) {
      addCombatLog("🛡️ Zasłona tarczą zablokowała połowę obrażeń.");
    }
  }

  // Minimalne obrażenia bossów stosujemy na końcu wszystkich redukcji.
  // Zwykłe trafienie nadal zadaje co najmniej 1 punkt obrażeń.
  reducedDamage = Math.max(
    isCurrentEnemyBoss() ? BOSS_MINIMUM_DAMAGE : 1,
    reducedDamage,
  );

  player.hp -= reducedDamage;

  if (typeof onSignaturePlayerHit === "function") {
    const signatureHit = onSignaturePlayerHit(reducedDamage);

    if (signatureHit.heal > 0) {
      addCombatLog("✨ Święte uzdrowienie leczy " + signatureHit.heal + " HP.");
    }

    if (signatureHit.thorns > 0) {
      addCombatLog("🌵 Kolczasta kora odbija " + signatureHit.thorns + " obrażeń.");
    }
  }

  const royalRetributionDamage =
    typeof getRoyalRetributionDamage === "function"
      ? getRoyalRetributionDamage(reducedDamage)
      : 0;

  if (royalRetributionDamage > 0 && enemy) {
    enemy.hp -= royalRetributionDamage;

    addCombatLog(
      "👑 Odpłata króla odbija " + royalRetributionDamage + " obrażeń.",
    );
  }

  if (typeof consumeGuardianGuardCharge === "function") {
    consumeGuardianGuardCharge();
  }

  const guardianHitResult =
    typeof resolveGuardianReceivedHit === "function"
      ? resolveGuardianReceivedHit()
      : {
          retaliationTriggered: false,
          retaliationDamage: 0,
          healing: 0,
        };

  if (guardianHitResult.healing > 0) {
    addCombatLog(
      "💚 Bojowa regeneracja przywraca " + guardianHitResult.healing + " HP.",
    );
  }

  if (guardianHitResult.retaliationTriggered && enemy) {
    enemy.hp -= guardianHitResult.retaliationDamage;

    addCombatLog(
      (guardianHitResult.forcedRetaliation
        ? "🛡️ Kolczasty bastion"
        : "⚔️ Cios odwetowy") +
        " zadaje " +
        guardianHitResult.retaliationDamage +
        " obrażeń.",
    );
  }

  const activeProtections = [];

  if (barrierReduction > 0) {
    activeProtections.push("Magiczna bariera");
  }

  if (potionDefenseReduction > 0) {
    activeProtections.push("Mikstura ochrony");
  }

  if (warriorDamageReduction > 0) {
    activeProtections.push("Żelazna skóra");
  }

  if (guardianDamageReduction > 0) {
    activeProtections.push("Obrona Strażnika");
  }

  if (commanderDefenseResult.active) {
    activeProtections.push(
      "Niezłomna obrona (" +
        commanderDefenseResult.chargesRemaining +
        " pozostałe)",
    );
  }

  if (manaShieldResult.absorbed > 0) {
    activeProtections.push("Tarcza many");

    addCombatLog(
      "🔷 Tarcza many pochłonęła " +
        manaShieldResult.absorbed +
        " obrażeń. Mana: -" +
        manaShieldResult.manaSpent +
        ".",
    );
  }

  if (activeProtections.length > 0) {
    addCombatLog(
      "🛡️ " +
        activeProtections.join(" + ") +
        ": " +
        enemy.name +
        " zadaje " +
        reducedDamage +
        " obrażeń.",
    );
  } else {
    addCombatLog("👹 " + enemy.name + " zadaje " + reducedDamage + " obrażeń.");
  }

  const secondWindHealing =
    typeof tryTriggerWarriorSecondWind === "function"
      ? tryTriggerWarriorSecondWind()
      : 0;

  if (secondWindHealing > 0) {
    addCombatLog("❤️ Drugi oddech przywrócił " + secondWindHealing + " HP.");
  }

  const arcaneRebirth =
    typeof tryTriggerMageArcaneRebirth === "function"
      ? tryTriggerMageArcaneRebirth()
      : {
          triggered: false,
        };

  if (arcaneRebirth.triggered) {
    addCombatLog(
      "💠 Arkaniczne odrodzenie przywróciło " +
        arcaneRebirth.healing +
        " HP kosztem " +
        arcaneRebirth.manaSpent +
        " many.",
    );
  }

  const guardianUnyielding =
    typeof tryTriggerGuardianUnyielding === "function"
      ? tryTriggerGuardianUnyielding()
      : {
          triggered: false,
        };

  if (guardianUnyielding.triggered) {
    addCombatLog(
      "🛡️ Niezłomność przywróciła " +
        guardianUnyielding.healing +
        " HP i wzmocniła obronę na " +
        guardianUnyielding.guardCharges +
        " kolejne ciosy.",
    );
  }

  if (player.hp > 0 && typeof tryUseAutoHealingPotion === "function") {
    tryUseAutoHealingPotion();
  }

  // Wilk (Instynkt przetrwania): dopiero po zdolnościach ratunkowych klas.
  let wolfRescuedThisHit = false;

  if (player.hp <= 0 && typeof tryTriggerWolfSurvival === "function") {
    const wolfSurvival = tryTriggerWolfSurvival();

    if (wolfSurvival.triggered) {
      wolfRescuedThisHit = true;
      addCombatLog(
        "🐺 Wilk uratował Cię przed śmiertelnym ciosem! HP: " +
          wolfSurvival.hp +
          ".",
      );
    }
  }

  // Feniks (Ostatni płomień): leczy tylko żyjącego gracza i nie w tym samym zdarzeniu co Wilk.
  if (
    player.hp > 0 &&
    !wolfRescuedThisHit &&
    typeof tryTriggerPhoenixHeal === "function"
  ) {
    const phoenixHeal = tryTriggerPhoenixHeal();

    if (phoenixHeal.triggered) {
      addCombatLog(
        "🔥 Feniks przywrócił Ci zdrowie dzięki Ostatniemu płomieniowi! +" +
          phoenixHeal.healed +
          " HP.",
      );
    }
  }

  if (player.hp <= 0) {
    startRespawnCooldown();
  }
}

function handleBossEscapeAfterPlayerDefeat() {
  if (player.isBossFight !== true) {
    return;
  }

  const escapedBossName = enemy.name;

  const progress = getCurrentLocationProgress();

  /*
   * Zerujemy wyłącznie postęp
   * prowadzący do kolejnego bossa.
   */
  progress.bossKillsCounter = 0;
  progress.bossChance = 0;

  player.bossKillsCounter = 0;
  player.bossChance = 0;
  player.isBossFight = false;

  if (typeof clearEnemyCombatEffects === "function") {
    clearEnemyCombatEffects();
  }

  addCombatLog("💨 " + escapedBossName + " uciekł po pokonaniu bohatera!");

  if (typeof addSystemLog === "function") {
    addSystemLog(
      "💨 Boss " +
        escapedBossName +
        " uciekł. Licznik i szansa bossa zostały wyzerowane.",
      "boss",
    );
  }

  spawnEnemy();
  applyCombatMonsterBalance();

  addCombatLog("👹 Pojawił się nowy przeciwnik: " + enemy.name + ".");

  if (typeof refreshLocationProgressInterface === "function") {
    refreshLocationProgressInterface(player.location);
  }

  if (typeof refreshJournalLocationInterface === "function") {
    refreshJournalLocationInterface();
  }
}

function startRespawnCooldown() {
  if (isRespawning) return;

  if (typeof resetSignatureCombatState === "function") {
    resetSignatureCombatState();
  }

  isRespawning = true;

  const respawnDurationSeconds =
    typeof getPlayerRespawnDurationSeconds === "function"
      ? getPlayerRespawnDurationSeconds()
      : 15;

  const respawnDurationMs = respawnDurationSeconds * 1000;

  const respawnEndsAt = Date.now() + respawnDurationMs;

  const respawnDurationText = String(respawnDurationSeconds).replace(".", ",");

  respawnTimeLeft = respawnDurationSeconds;

  player.hp = 0;

  addCombatLog("☠️ Bohater został pokonany.");

  let diedInDungeon = false;

  if (
    typeof isDungeonRunActive === "function" &&
    isDungeonRunActive() &&
    typeof abandonDungeonRun === "function"
  ) {
    diedInDungeon = true;
    abandonDungeonRun("Bohater poległ. Wyprawa do lochu dobiegła końca.");
  } else {
    handleBossEscapeAfterPlayerDefeat();
  }
  addCombatLog("⏳ Odrodzenie za " + respawnDurationText + " s...");

  if (typeof addSystemLog === "function") {
    addSystemLog(
      "☠️ Bohater został pokonany. Odrodzenie za " +
        respawnDurationText +
        " s.",
      "death",
    );
  }

  // Zapisujemy godzinę wstania, żeby odświeżenie strony nie pomijało czekania.
  player.respawnEndsAt = respawnEndsAt;
  player.respawnFromDungeon = diedInDungeon;

  refreshCombatInterface();
  saveGame();
  runRespawnCountdown(respawnEndsAt, diedInDungeon);
}

/* Wznawia czekanie na odrodzenie po wczytaniu gry. */
function resumeRespawnCooldown(respawnEndsAt, diedInDungeon) {
  if (isRespawning) return;

  isRespawning = true;
  respawnTimeLeft = Math.ceil(Math.max(0, respawnEndsAt - Date.now()) / 100) / 10;
  player.hp = 0;
  refreshCombatInterface();
  runRespawnCountdown(respawnEndsAt, diedInDungeon);
}

function runRespawnCountdown(respawnEndsAt, diedInDungeon) {
  const respawnInterval = setInterval(() => {
    const millisecondsLeft = Math.max(0, respawnEndsAt - Date.now());

    respawnTimeLeft = Math.ceil(millisecondsLeft / 100) / 10;

    refreshCombatInterface();

    if (millisecondsLeft <= 0) {
      clearInterval(respawnInterval);

      const derived = getDerivedStats();

      player.hp = derived.maxHp;
      player.mana = derived.maxMana;
      const respawnShieldHp =
        typeof grantExplorationRespawnShield === "function"
          ? grantExplorationRespawnShield(derived.maxHp)
          : 0;

      if (typeof resetWarriorAfterRespawn === "function") {
        resetWarriorAfterRespawn();
      }

      if (typeof resetHunterAfterRespawn === "function") {
        resetHunterAfterRespawn();
      }

      if (typeof resetMageAfterRespawn === "function") {
        resetMageAfterRespawn();
      }

      if (typeof resetGuardianAfterRespawn === "function") {
        resetGuardianAfterRespawn();
      }

      if (typeof resetRogueAfterRespawn === "function") {
        resetRogueAfterRespawn();
      }

      if (typeof resetSpellCombatState === "function") {
        resetSpellCombatState();
      }

      if (typeof resetEquipmentSetCombatState === "function") {
        resetEquipmentSetCombatState();
      }

      isRespawning = false;
      respawnTimeLeft = 0;
      delete player.respawnEndsAt;
      delete player.respawnFromDungeon;

      addCombatLog("✨ Bohater odrodził się i wraca do walki.");
      if (respawnShieldHp > 0) {
        addCombatLog(
          "🧭 Nieugięty odkrywca zapewnia tarczę o wartości " +
            respawnShieldHp +
            " HP.",
        );
      }

      if (typeof addSystemLog === "function") {
        addSystemLog("✨ Bohater odrodził się z pełnym HP i maną.", "revive");
      }

      /*
       * Śmierć w lochu: po odrodzeniu wracamy do aktywności sprzed wyprawy
       * (walka, kopanie, zielarstwo, łowienie) – o ile gracz sam nie włączył
       * w międzyczasie innej.
       */
      if (
        diedInDungeon &&
        typeof resumeActivityAfterDungeon === "function" &&
        typeof getCurrentActivityTypeForSave === "function" &&
        !getCurrentActivityTypeForSave()
      ) {
        if (resumeActivityAfterDungeon()) {
          addCombatLog("↩️ Wracasz do poprzedniej aktywności.");
        }
      } else if (diedInDungeon) {
        player.dungeonReturnActivity = null;
      }

      saveGame();
      refreshCombatInterface();
    }
  }, 100);
}

function updateBossChanceAfterKill() {
  if (player.isBossFight) return;

  const progress = getCurrentLocationProgress();

  progress.bossKillsCounter++;

  const startAfterKills = 26;
  const chancePerKill = 0.25;
  const maxBossChance = 20;

  if (progress.bossKillsCounter < startAfterKills) {
    progress.bossChance = 0;
  } else {
    progress.bossChance = Math.min(
      maxBossChance,
      (progress.bossKillsCounter - startAfterKills + 1) * chancePerKill,
    );
  }

  player.bossKillsCounter = progress.bossKillsCounter;
  player.bossChance = progress.bossChance;
}

function trySpawnBoss() {
  if (player.isBossFight) return false;

  const progress = getCurrentLocationProgress();

  if (progress.bossChance <= 0) return false;

  const roll = Math.random() * 100;

  if (roll <= progress.bossChance) {
    spawnBoss();
    return true;
  }

  return false;
}

function startFight() {
  console.log("START");

  // Zwykłe polowanie anuluje przygotowanie do lochu (wyprawa ma już aktywny stan przy starcie).
  if (
    typeof clearDungeonPreparation === "function" &&
    typeof isDungeonRunActive === "function" &&
    !isDungeonRunActive()
  ) {
    clearDungeonPreparation();
  }

  if (typeof resetSignatureCombatState === "function") {
    resetSignatureCombatState();
  }

  const cooldownSeconds = getCombatCooldownSecondsLeft();

  if (cooldownSeconds > 0) {
    if (typeof showNotification === "function") {
      showNotification(
        "Możesz rozpocząć walkę za " + cooldownSeconds + " s.",
        "error",
      );
    }

    refreshCombatInterface();

    return;
  }

  if (intervalId || enemyIntervalId) {
    return;
  }

  const activityCanStart = prepareActivityStart(ACTIVITY_TYPES.COMBAT);

  if (!activityCanStart) {
    return;
  }

  applyActivityLoadout(
    typeof isDungeonRunActive === "function" && isDungeonRunActive() ? "combat" : "hunting",
  );

  if (typeof resetWarriorCombatState === "function") {
    resetWarriorCombatState();
  }

  if (typeof resetHunterCombatState === "function") {
    resetHunterCombatState();
  }

  if (typeof resetMageCombatState === "function") {
    resetMageCombatState();
  }

  if (typeof resetGuardianCombatState === "function") {
    resetGuardianCombatState();
  }

  if (typeof resetRogueCombatState === "function") {
    resetRogueCombatState();
  }

  if (typeof resetSpellCombatState === "function") {
    resetSpellCombatState();
  }

  if (typeof resetEquipmentSetCombatState === "function") {
    resetEquipmentSetCombatState();
  }
  if (typeof resetExplorationRespawnShield === "function") {
    resetExplorationRespawnShield();
  }

  isFighting = true;
  player.isFighting = true;
  nextFightAllowedAt = 0;

  schedulePlayerAttack();

  enemyIntervalId = setInterval(() => {
    autoEnemyAttack();
  }, 1000);

  saveGame();
  refreshCombatInterface();
}

function stopFight(resetCurrentEnemy = true) {
  console.log("STOP");

  if (
    resetCurrentEnemy &&
    typeof isDungeonRunActive === "function" &&
    isDungeonRunActive() &&
    typeof abandonDungeonRun === "function"
  ) {
    abandonDungeonRun("Opuściłeś loch przed jego ukończeniem.");
    return;
  }

  const stoppedEnemyName = enemy?.name || "przeciwnik";

  const stoppedEnemyWasBoss = player.isBossFight === true;

  isFighting = false;
  player.isFighting = false;

  clearTimeout(intervalId);

  clearInterval(enemyIntervalId);

  intervalId = null;
  enemyIntervalId = null;

  if (typeof resetWarriorCombatState === "function") {
    resetWarriorCombatState();
  }

  if (typeof resetHunterCombatState === "function") {
    resetHunterCombatState();
  }

  if (typeof resetMageCombatState === "function") {
    resetMageCombatState();
  }

  if (typeof resetGuardianCombatState === "function") {
    resetGuardianCombatState();
  }

  if (typeof resetRogueCombatState === "function") {
    resetRogueCombatState();
  }

  if (typeof resetSpellCombatState === "function") {
    resetSpellCombatState();
  }

  if (typeof resetEquipmentSetCombatState === "function") {
    resetEquipmentSetCombatState();
  }
  if (typeof resetExplorationRespawnShield === "function") {
    resetExplorationRespawnShield();
  }

  if (resetCurrentEnemy) {
    if (stoppedEnemyWasBoss) {
      const progress = getCurrentLocationProgress();

      progress.bossKillsCounter = 0;

      progress.bossChance = 0;

      player.bossKillsCounter = 0;

      player.bossChance = 0;

      player.isBossFight = false;

      addCombatLog("💨 " + stoppedEnemyName + " uciekł po przerwaniu walki!");

      if (typeof addSystemLog === "function") {
        addSystemLog(
          "💨 Przerwano walkę z bossem " +
            stoppedEnemyName +
            ". Licznik i szansa bossa zostały wyzerowane.",
          "boss",
        );
      }

      if (typeof refreshLocationProgressInterface === "function") {
        refreshLocationProgressInterface(player.location);
      }
    } else {
      addCombatLog(
        "⏹️ Przerwano walkę z przeciwnikiem: " + stoppedEnemyName + ".",
      );
    }

    if (typeof clearEnemyCombatEffects === "function") {
      clearEnemyCombatEffects();
    }

    /*
     * Tworzymy świeżego przeciwnika
     * z pełnym HP.
     */
    spawnEnemy();
    applyCombatMonsterBalance();

    addCombatLog("👹 Przygotowano nowego przeciwnika: " + enemy.name + ".");
    startCombatReentryCooldown();
  }

  saveGame();
  refreshCombatInterface();
}

function toggleFight() {
  const preparedDungeonId =
    typeof getDungeonPreparationId === "function"
      ? getDungeonPreparationId()
      : null;

  if (preparedDungeonId) {
    // Przygotowanie do lochu (także przy trwającym polowaniu): dopiero teraz
    // pobieramy klucz i opłatę i zaczynamy wyprawę.
    startDungeonRun(preparedDungeonId);
  } else if (isFighting) {
    stopFight();
  } else {
    startFight();
  }

  refreshCombatInterface();
}
