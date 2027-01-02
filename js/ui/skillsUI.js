let currentSkillTree = "magic";

let selectedCombatBranch =
    localStorage.getItem(
        "idler_combat_skill_branch"
    ) || null;

let selectedCombatSpecialization =
    localStorage.getItem(
        "idler_combat_skill_specialization"
    ) || null;

function selectCombatSkillBranch(branchId) {
    selectedCombatBranch = branchId;
    selectedCombatSpecialization = null;

    localStorage.setItem(
        "idler_combat_skill_branch",
        branchId
    );

    localStorage.removeItem(
        "idler_combat_skill_specialization"
    );

    renderSkills();
}

function selectCombatSkillSpecialization(
    specializationId
) {
    selectedCombatSpecialization =
        specializationId;

    localStorage.setItem(
        "idler_combat_skill_specialization",
        specializationId
    );

    renderSkills();
}

function clearCombatSkillSelection() {
    selectedCombatBranch = null;
    selectedCombatSpecialization = null;

    localStorage.removeItem(
        "idler_combat_skill_branch"
    );

    localStorage.removeItem(
        "idler_combat_skill_specialization"
    );

    renderSkills();
}

/*
 * Alias - player.js (resetPlayer), save.js
 * (loadGame) i skills.js (resetSkills)
 * wołają tę funkcję pod tą nazwą, ale
 * właściwa logika czyszcząca żyje w
 * clearCombatSkillSelection().
 */
function resetCombatSkillPathSelection() {
    clearCombatSkillSelection();
}

/*
 * Przywraca domyślny widok ekranu
 * umiejętności - wołane przy wczytaniu
 * zapisu (save.js), żeby nie zostać
 * na zakładce/kategorii z poprzedniej
 * sesji.
 */
function resetSkillsUiState() {
    currentSkillTree = "magic";
    currentMagicCategory =
        "offensive_spells";

    clearCombatSkillSelection();
}

const combatBranchDefinitions = {
    melee: {
        icon: "⚔️",
        name: "Walka wręcz",
        specializations: ["slashing", "blunt"],
    },
    ranged: {
        icon: "🏹",
        name: "Broń dystansowa",
        specializations: ["bow", "crossbow"],
    },
    magic_weapon: {
        icon: "🪄",
        name: "Broń magiczna",
        specializations: ["wand", "staff"],
    },
};

function hasPointsInSkillBranch(branchId) {
    return Object.values(skills).some(skill => {
        return (
            skill.tree === "combat" &&
            skill.branch === branchId &&
            getSkillLevel(skill.id) > 0
        );
    });
}

function getSelectedCombatBranch() {
    return (
        Object.keys(combatBranchDefinitions).find(
            branchId => {
                const definition =
                    combatBranchDefinitions[branchId];

                return (
                    hasPointsInSkillBranch(branchId) ||
                    definition.specializations.some(
                        hasPointsInSkillBranch,
                    )
                );
            },
        ) || null
    );
}

function getSelectedCombatSpecialization(
    combatBranchId,
) {
    const definition =
        combatBranchDefinitions[combatBranchId];

    if (!definition) {
        return null;
    }

    return (
        definition.specializations.find(
            hasPointsInSkillBranch,
        ) || null
    );
}

function isCombatSkillVisible(skill) {
    if (skill.tree !== "combat") {
        return true;
    }

    const selectedBranch =
        getSelectedCombatBranch();

    if (!selectedBranch) {
        return (
            skill.branch === "general" ||
            Object.keys(
                combatBranchDefinitions,
            ).includes(skill.branch)
        );
    }

    const definition =
        combatBranchDefinitions[selectedBranch];

    const selectedSpecialization =
        getSelectedCombatSpecialization(
            selectedBranch,
        );

    if (
        skill.branch === "general" ||
        skill.branch === selectedBranch
    ) {
        return true;
    }

    if (
        definition.specializations.includes(
            skill.branch,
        )
    ) {
        return (
            !selectedSpecialization ||
            skill.branch === selectedSpecialization
        );
    }

    return false;
}

let currentMagicCategory = "offensive_spells";

const magicCategoryDefinitions = [
];

function setCurrentMagicCategory(
    categoryId
) {
    const categoryExists =
        magicCategoryDefinitions
            .some(category => {
                return (
                    category.id ===
                    categoryId
                );
            });

    if (!categoryExists) {
        return;
    }

    currentMagicCategory =
        categoryId;

    renderSkills();
}



function renderMagicCategoryTabs(
    container
) {
    if (!container) {
        return;
    }

    container.innerHTML = "";

    const isMagicTree =
        currentSkillTree ===
        "magic";

    container.hidden =
        !isMagicTree;

    if (!isMagicTree) {
        return;
    }

    if (
        !magicCategoryDefinitions
            .some(category => {
                return (
                    category.id ===
                    currentMagicCategory
                );
            })
    ) {
        currentMagicCategory =
            "offensive_spells";
    }

    magicCategoryDefinitions
        .forEach(category => {
            const button =
                document.createElement(
                    "button"
                );

            const skillCount =
                Object.values(skills)
                    .filter(skill => {
                        return (
                            skill.tree ===
                            "magic" &&
                            skill.branch ===
                            category.id
                        );
                    })
                    .length;

            button.type = "button";

            button.textContent =
                category.icon +
                " " +
                category.name +
                " (" +
                skillCount +
                ")";

            button.title =
                category.description;

            button.dataset.category =
                category.id;

            if (
                category.id ===
                currentMagicCategory
            ) {
                button.classList.add(
                    "active"
                );
            }

            button.onclick = () => {
                setCurrentMagicCategory(
                    category.id
                );
            };

            container.appendChild(
                button
            );
        });
}

function getAvailableSkillTrees() {
    return skillTrees.filter(tree => {
        return (
            (
                !tree.requiredClass ||
                tree.requiredClass ===
                player.classId
            ) &&
            (
                !tree.requiredSubclass ||
                tree.requiredSubclass ===
                player.subclassId
            )
        );
    });
}

function refreshSkillsView() {
    const skillsPanel =
        document.querySelector(
            '[data-hero-panel="skills"]'
        );

    if (
        !skillsPanel ||
        !skillsPanel.classList.contains(
            "active"
        )
    ) {
        return;
    }

    renderSkills();
}

function setCurrentSkillTree(treeId) {
    const treeIsAvailable =
        getAvailableSkillTrees()
            .some(tree => {
                return tree.id === treeId;
            });

    if (!treeIsAvailable) {
        return;
    }

    currentSkillTree = treeId;
    renderSkills();
}

function getSkillTypeName(type) {
    const typeNames = {
        active: "Aktywna",
        passive: "Pasywna",
        reactive: "Reaktywna"
    };

    return typeNames[type] || type;
}

function getSkillBranchName(
    branch
) {
    const branchNames = {
        general: "Ogólne",
        offensive_arts: "Sztuki ofensywne",
        defensive_arts: "Sztuki ochronne",
        archer: "Łucznik",
        crossbowman: "Kusznik",
        warlock: "Czarnoksiężnik",
        druid: "Druid",
        bastion: "Bastion",
        light: "Obrońca światła",
        poisoner: "Truciciel",
        assassin: "Skrytobójca",
        berserker: "Berserker",
        slayer: "Pogromca",

        exploration_core:
            "Droga Odkrywcy",

        loot:
            "Łupy",

        gathering:
            "Zbieractwo",

        survival:
            "Przetrwanie",

        melee: "Walka wręcz",
        slashing: "Broń sieczna",
        blunt: "Broń obuchowa",

        ranged: "Broń dystansowa",
        bow: "Łuk",
        crossbow: "Kusza",

        magic_weapon: "Broń magiczna",
        wand: "Różdżka",
        staff: "Kostur",

        blacksmithing: "Kowalstwo",
        crafting_core:
            "Podstawy warsztatu",

        crafting_efficiency:
            "Wydajność",

        crafting_savings:
            "Oszczędność",

        crafting_quality:
            "Doskonalenie",
        selling: "Sprzedaż",
        trade_core:
            "Podstawy handlu",

        trade_buying:
            "Zakupy",

        trade_selling:
            "Sprzedaż",

        trade_orders:
            "Zlecenia",
        offensive_spells: "Ofensywa",
        defensive_spells: "Obrona",
        warrior_core: "Droga Żelaza",
        warrior_fury: "Furia",
        warrior_bleeding: "Krwawienie",
        warrior_defense: "Wytrzymałość",
        hunter_core: "Droga Łowów",
        hunter_precision: "Precyzja",
        hunter_volley: "Grad strzał",
        hunter_survival: "Przetrwanie",
        mage_core: "Droga Arkanów",
        mage_destruction: "Zniszczenie",
        mage_arcana: "Arkana",
        mage_protection: "Ochrona",
        guardian_core: "Droga Bastionu",
        guardian_bastion: "Bastion",
        guardian_retribution: "Odwet",
        guardian_resolve: "Niezłomność",
        rogue_core: "Droga Cienia",
        rogue_assassination: "Zabójstwo",
        rogue_agility: "Zwinność",
        rogue_poison: "Trucizny"
    };

    return (
        branchNames[branch] ||
        branch ||
        "Ogólne"
    );
}

function getSpellTypeName(spellType) {
    const spellTypeNames = {
        offensive: "Ofensywny",
        defensive: "Defensywny"
    };

    return spellTypeNames[spellType] || spellType;
}

function getSkillRequirementText(skill) {
    const requirements = [];

    if (skill.requiredClass) {
        const requiredClass =
            typeof characterClasses !==
                "undefined"
                ? characterClasses[
                skill.requiredClass
                ]
                : null;

        requirements.push(
            "Klasa: " +
            (
                requiredClass?.name ||
                skill.requiredClass
            )
        );
    }

    if (skill.requiredSubclass) {
        requirements.push(
            "Podklasa: " +
            (
                characterSubclasses?.[skill.requiredSubclass]?.name ||
                skill.requiredSubclass
            )
        );
    }

    const skillPrerequisites =
        typeof getSkillPrerequisites ===
            "function"
            ? getSkillPrerequisites(skill)
            : (
                skill.prerequisite
                    ? [skill.prerequisite]
                    : []
            );

    if (skillPrerequisites.length > 0) {
        const prerequisiteTexts =
            skillPrerequisites
                .map(prerequisite => {
                    const requiredSkill =
                        skills[
                        prerequisite.skillId
                        ];

                    if (!requiredSkill) {
                        return null;
                    }

                    return (
                        requiredSkill.name +
                        ": poziom " +
                        prerequisite
                            .requiredSkillLevel
                    );
                })
                .filter(Boolean);

        if (
            prerequisiteTexts.length > 0
        ) {
            requirements.push(
                "Wymaga: " +
                prerequisiteTexts.join(", ")
            );
        }
    }

    return requirements.join(" · ");
}

function updateSkillsResetButton() {
    const button =
        document.getElementById(
            "skills-reset-button"
        );

    if (!button) {
        return;
    }

    const spentPoints =
        typeof getSpentSkillPoints ===
            "function"
            ? getSpentSkillPoints()
            : 0;

    const resetCost =
        typeof getSkillResetCost ===
            "function"
            ? getSkillResetCost()
            : 0;

    const combatCapstoneId =
        typeof getLockedCombatCapstone ===
            "function"
            ? getLockedCombatCapstone()
            : null;

    const craftingCapstoneId =
        typeof getLockedCraftingCapstone ===
            "function"
            ? getLockedCraftingCapstone()
            : null;
    const tradeCapstoneId =
        typeof getLockedTradeCapstone ===
            "function"
            ? getLockedTradeCapstone()
            : null;

    button.textContent =
        spentPoints > 0
            ? (
                "Resetuj " +
                spentPoints +
                " pkt — " +
                (
                    resetCost > 0
                        ? resetCost.toLocaleString("pl-PL") + " złota"
                        : "za darmo"
                )
            )
            : "Brak punktów do resetu";

    const selectedCapstoneNames = [];

    if (combatCapstoneId) {
        selectedCapstoneNames.push(
            skills[
                combatCapstoneId
            ]?.name ||
            "specjalizacja Walki"
        );
    }

    if (craftingCapstoneId) {
        selectedCapstoneNames.push(
            skills[
                craftingCapstoneId
            ]?.name ||
            "specjalizacja Rzemiosła"
        );
    }
    if (
        tradeCapstoneId
    ) {
        selectedCapstoneNames.push(
            skills[
                tradeCapstoneId
            ]?.name ||
            "specjalizacja Handlu"
        );
    }

    const resetIsFree =
        spentPoints > 0 && resetCost <= 0;

    button.title =
        resetIsFree
            ? (
                "Do poziomu " + FREE_SKILL_RESET_MAX_LEVEL +
                " reset jest darmowy: możesz bez kary testować buildy. " +
                "Złoto wydane na umiejętności zostanie zwrócone."
            )
            :
        selectedCapstoneNames.length > 0
            ? (
                "Reset usunie specjalizacje: " +
                selectedCapstoneNames.join(
                    ", "
                ) +
                ". Złoto wydane na umiejętności nie zostanie zwrócone."
            )
            : (
                "Reset zwraca punkty, ale nie zwraca złota wydanego na umiejętności."
            );

    button.disabled =
        spentPoints <= 0;
}

/*
 * Przewidywane obrażenia czaru ofensywnego według AKTUALNYCH statystyk bohatera
 * (obrażenia magiczne, bonusy umiejętności, mikstury). Dla czaru bez poziomu
 * pokazuje poziom 1. Zwraca tekst albo "" dla czarów bez obrażeń.
 */
function getSpellDamagePreviewText(skill) {
    if (
        skill.spellType !== "offensive" ||
        typeof calculateMagicSpellDamage !== "function"
    ) {
        return "";
    }

    const level = Math.max(1, getSkillLevel(skill.id));
    const effect = skill.effect || {};
    const perLevel = Math.max(0, level - 1);
    const number = value => Number(value) || 0;
    const dmg = multiplier => calculateMagicSpellDamage(multiplier);

    if (skill.id === "fireball" || skill.id === "frost_bolt" || skill.id === "meteor") {
        const multiplier =
            number(effect.baseDamageMultiplier) +
            number(effect.damageMultiplierPerLevel) * perLevel;

        return "Obrażenia: ok. " + dmg(multiplier) + " za rzut";
    }

    if (skill.id === "arcane_missiles") {
        const count = Math.max(1, Math.floor(number(effect.projectileCount)));
        const multiplier =
            number(effect.baseDamageMultiplierPerProjectile) +
            number(effect.damageMultiplierPerProjectilePerLevel) * perLevel;
        const each = dmg(multiplier);

        return "Obrażenia: ok. " + each + " × " + count + " = " + (each * count) + " za rzut";
    }

    if (skill.id === "ignite") {
        const initial = dmg(
            number(effect.baseDamageMultiplier) +
            number(effect.damageMultiplierPerLevel) * perLevel
        );
        const tick = dmg(
            number(effect.baseTickDamageMultiplier) +
            number(effect.tickDamageMultiplierPerLevel) * perLevel
        );
        const seconds = Math.max(0, number(effect.durationSeconds));

        return "Obrażenia: ok. " + initial + " na start + " + tick + " co sekundę przez " +
            seconds + " s (razem ok. " + (initial + tick * seconds) + ")";
    }

    return "";
}

/*
 * Konkretne liczby czaru (od 0.2.12): przelicznik, wynik na AKTUALNYCH statystykach
 * i wartość na następnym poziomie. Zwraca listę linii tekstu (może być pusta).
 */
function getSpellNumbersLines(skill) {
    if (skill.type !== "active" || !skill.spellType) {
        return [];
    }

    const lines = [];
    const number = value => Number(value) || 0;
    const owned = getSkillLevel(skill.id);
    const level = Math.max(1, owned);
    const maxLevel = Number(skill.maxLevel) || level;
    const hasNext = owned > 0 && owned < maxLevel;
    const effect = skill.effect || {};
    const percent = value => Math.round(value * 100) + "%";
    const derived = typeof getDerivedStats === "function" ? getDerivedStats() : null;
    const maxHp = derived ? Math.max(0, Math.floor(number(derived.maxHp))) : 0;

    const offensiveAt = lvl => {
        const up = Math.max(0, lvl - 1);

        if (skill.id === "fireball" || skill.id === "frost_bolt" || skill.id === "meteor") {
            return { parts: [number(effect.baseDamageMultiplier) + number(effect.damageMultiplierPerLevel) * up], count: 1 };
        }

        if (skill.id === "arcane_missiles") {
            return {
                parts: [number(effect.baseDamageMultiplierPerProjectile) + number(effect.damageMultiplierPerProjectilePerLevel) * up],
                count: Math.max(1, Math.floor(number(effect.projectileCount)))
            };
        }

        if (skill.id === "ignite") {
            return {
                parts: [
                    number(effect.baseDamageMultiplier) + number(effect.damageMultiplierPerLevel) * up,
                    number(effect.baseTickDamageMultiplier) + number(effect.tickDamageMultiplierPerLevel) * up
                ],
                count: 1,
                seconds: Math.max(0, number(effect.durationSeconds))
            };
        }

        return null;
    };

    if (effect.abilityKind) {
        const at = (lvl, base, per) => number(effect[base]) + number(effect[per]) * Math.max(0, lvl - 1);
        const kind = effect.abilityKind;

        if (kind === "strike" && typeof getAttack === "function") {
            const attack = Math.floor(number(getAttack()));
            const hits = Math.max(1, number(effect.hits) || 1);
            const common =
                (typeof getClassAbilityOffensivePowerMultiplier === "function" ? getClassAbilityOffensivePowerMultiplier() : 1) *
                (typeof getWeaponClassAbilityMultiplier === "function" ? getWeaponClassAbilityMultiplier() : 1) *
                (typeof getClassAbilityDamageDealtMultiplier === "function" ? getClassAbilityDamageDealtMultiplier() : 1);
            const damageAt = (lvl, extra = 1) =>
                Math.max(1, Math.floor(number(getAttack()) * at(lvl, "baseDamageMultiplier", "damageMultiplierPerLevel") * extra * hits * common));
            const describe = lvl => {
                const hit = damageAt(lvl);
                let text = hit + " obrażeń" + (hits > 1 ? " (" + hits + " trafienia w jednym)" : "");

                if (effect.bleedTickMultiplier) {
                    const tick = Math.max(1, Math.floor(hit * number(effect.bleedTickMultiplier)));
                    const ticks = number(effect.bleedTicks) || 3;
                    text += " + krwawienie " + tick + " × " + ticks + " = " + (tick * ticks);
                }

                if (effect.baseLifestealPercent) {
                    const steal = at(lvl, "baseLifestealPercent", "lifestealPercentPerLevel");
                    text += ", leczy " + steal + "% zadanych (" + Math.floor(hit * steal / 100) + " HP)";
                }

                return text;
            };

            lines.push(
                "📐 Przelicznik: Twój atak " + attack + " × mnożnik " + percent(at(level, "baseDamageMultiplier", "damageMultiplierPerLevel")) +
                (hits > 1 ? " × " + hits + " trafienia" : "") + " (mnożnik rośnie z poziomem czaru)"
            );
            lines.push("🔢 Poz. " + level + ": " + describe(level));

            if (effect.executeThresholdPercent) {
                lines.push("🎯 Wróg poniżej " + effect.executeThresholdPercent + "% HP: ×" + number(effect.executeMultiplier) + " = " + damageAt(level, number(effect.executeMultiplier) || 1) + " obrażeń");
            }

            if (effect.baseBossDamagePercent) {
                const boss = at(level, "baseBossDamagePercent", "bossDamagePercentPerLevel");
                lines.push("👑 Na bossach: +" + boss + "% = " + damageAt(level, 1 + boss / 100) + " obrażeń");
            }

            if (hasNext) {
                lines.push("⬆️ Poz. " + (owned + 1) + ": " + describe(owned + 1));
            }

            return lines;
        }

        if (kind === "buff") {
            const parts = lvl => {
                const out = [];
                const dealt = at(lvl, "baseDamageDealtPercent", "damageDealtPercentPerLevel");
                const taken = at(lvl, "baseDamageTakenReductionPercent", "damageTakenReductionPercentPerLevel");
                const power = typeof getClassAbilityDefensivePowerMultiplier === "function" ? getClassAbilityDefensivePowerMultiplier() : 1;

                if (dealt > 0) out.push("+" + dealt + "% zadawanych obrażeń" + (effect.scalesWithMissingHp ? " (maks. przy niskim HP)" : ""));
                if (taken > 0) out.push("−" + Math.min(70, Math.round(taken * power * 10) / 10) + "% otrzymywanych obrażeń");
                if (number(effect.damageTakenPercent) > 0) out.push("+" + effect.damageTakenPercent + "% otrzymywanych obrażeń (cena za siłę)");

                return out.join(", ");
            };

            lines.push("🔢 Poz. " + level + ": " + parts(level) + " przez " + number(effect.durationSeconds) + " s");
            if (hasNext) lines.push("⬆️ Poz. " + (owned + 1) + ": " + parts(owned + 1));

            return lines;
        }

        if (kind === "heal") {
            const power = typeof getClassAbilityDefensivePowerMultiplier === "function" ? getClassAbilityDefensivePowerMultiplier() : 1;
            const weapon = typeof getWeaponClassAbilityMultiplier === "function" ? getWeaponClassAbilityMultiplier() : 1;
            const healAt = lvl => at(lvl, "baseHealPercent", "healPercentPerLevel");
            const hp = lvl => Math.max(1, Math.floor(maxHp * healAt(lvl) / 100 * power * weapon));

            lines.push("🔢 Poz. " + level + ": leczy " + healAt(level) + "% maks. HP = " + hp(level) + " HP");
            if (hasNext) lines.push("⬆️ Poz. " + (owned + 1) + ": " + healAt(owned + 1) + "% = " + hp(owned + 1) + " HP");

            return lines;
        }

        if (kind === "manaRestore") {
            const maxMana = derived ? Math.floor(number(derived.maxMana)) : 0;
            const restoreAt = lvl => at(lvl, "baseManaRestorePercent", "manaRestorePercentPerLevel");

            lines.push("🔢 Poz. " + level + ": przywraca " + restoreAt(level) + "% maks. many = " + Math.floor(maxMana * restoreAt(level) / 100) + " many");
            if (hasNext) lines.push("⬆️ Poz. " + (owned + 1) + ": " + restoreAt(owned + 1) + "% = " + Math.floor(maxMana * restoreAt(owned + 1) / 100) + " many");

            return lines;
        }

        return lines;
    }

    if (skill.spellType === "offensive" && typeof calculateMagicSpellDamage === "function" && derived) {
        const now = offensiveAt(level);

        if (now) {
            const magic = Math.floor(number(derived.magicDamage));
            const bonusFactor = magic > 0 ? calculateMagicSpellDamage(1) / number(derived.magicDamage) : 1;
            const bonusPercent = Math.round((bonusFactor - 1) * 100);
            const describe = data => {
                const hit = calculateMagicSpellDamage(data.parts[0]);

                if (data.parts.length === 2) {
                    const tick = calculateMagicSpellDamage(data.parts[1]);
                    return "start " + hit + ", potem " + tick + " co sek. przez " + data.seconds + " s (razem ok. " + (hit + tick * data.seconds) + ")";
                }

                return data.count > 1
                    ? hit + " × " + data.count + " pociski = " + (hit * data.count) + " za rzut"
                    : hit + " za rzut";
            };

            lines.push(
                "📐 Przelicznik: obrażenia magiczne " + magic + " (0,8 × Inteligencja)" +
                (bonusPercent !== 0 ? ", bonusy do czarów " + (bonusPercent > 0 ? "+" : "") + bonusPercent + "%" : "") +
                " × mnożnik " + now.parts.map(part => percent(part)).join(" / ") + " (mnożnik rośnie z poziomem czaru)"
            );
            lines.push("🔢 Poz. " + level + ": " + describe(now));

            if (hasNext) {
                lines.push("⬆️ Poz. " + (owned + 1) + ": " + describe(offensiveAt(owned + 1)));
            }
        }

        return lines;
    }

    const healAt = (lvl, base, perLevel) => number(base) + number(perLevel) * Math.max(0, lvl - 1);
    const hpText = value => maxHp > 0 ? " = " + Math.floor(maxHp * value / 100) + " HP" : "";

    if (skill.id === "healing") {
        lines.push("🔢 Poz. " + level + ": leczy " + healAt(level, effect.baseHealingPercent, effect.healingPercentPerLevel) + "% maks. HP" + hpText(healAt(level, effect.baseHealingPercent, effect.healingPercentPerLevel)));
        if (hasNext) lines.push("⬆️ Poz. " + (owned + 1) + ": " + healAt(owned + 1, effect.baseHealingPercent, effect.healingPercentPerLevel) + "% maks. HP" + hpText(healAt(owned + 1, effect.baseHealingPercent, effect.healingPercentPerLevel)));
    } else if (skill.id === "regeneration") {
        const at = lvl => healAt(lvl, effect.baseTotalHealingPercent, effect.totalHealingPercentPerLevel);
        lines.push("🔢 Poz. " + level + ": łącznie " + at(level) + "% maks. HP" + hpText(at(level)) + " w " + number(effect.durationSeconds) + " s");
        if (hasNext) lines.push("⬆️ Poz. " + (owned + 1) + ": " + at(owned + 1) + "% maks. HP" + hpText(at(owned + 1)));
    } else if (skill.id === "arcane_barrier") {
        const at = lvl => healAt(lvl, effect.baseDamageReductionPercent, effect.damageReductionPercentPerLevel);
        lines.push("🔢 Poz. " + level + ": −" + at(level) + "% otrzymywanych obrażeń przez " + number(effect.durationSeconds) + " s");
        if (hasNext) lines.push("⬆️ Poz. " + (owned + 1) + ": −" + at(owned + 1) + "%");
    } else if (skill.id === "mana_shield") {
        const at = lvl => healAt(lvl, effect.baseRedirectDamagePercent, effect.redirectDamagePercentPerLevel);
        lines.push("🔢 Poz. " + level + ": " + at(level) + "% obrażeń trafia w manę przez " + number(effect.durationSeconds) + " s");
        if (hasNext) lines.push("⬆️ Poz. " + (owned + 1) + ": " + at(owned + 1) + "%");
    } else if (skill.id === "mirror_image") {
        const chargesAt = lvl => (number(effect.baseDodgeCharges) || 1) + (lvl >= number(effect.additionalDodgeChargeAtLevel) ? 1 : 0);
        lines.push("🔢 Poz. " + level + ": " + chargesAt(level) + " gwarantowane uniki przez " + number(effect.durationSeconds) + " s");
        if (hasNext) lines.push("⬆️ Poz. " + (owned + 1) + ": " + chargesAt(owned + 1) + " uniki");
    }

    return lines;
}

function getSpellDetailsHtml(skill) {
    if (
        skill.type !== "active" ||
        !skill.spellType
    ) {
        return "";
    }

    const skillLevel =
        getSkillLevel(skill.id);

    const manaCost =
        skillLevel > 0
            ? getSpellManaCost(skill)
            : skill.effect.baseManaCost;

    const cooldownMilliseconds =
        skillLevel > 0
            ? getSpellCooldownMilliseconds(
                skill
            )
            : skill.effect
                .baseCooldownSeconds * 1000;

    const cooldownSeconds =
        cooldownMilliseconds / 1000;

    let effectText = "";

    if (skill.id === "fireball") {
        const levelForPreview =
            Math.max(1, skillLevel);

        const multiplier =
            skill.effect
                .baseDamageMultiplier +
            skill.effect
                .damageMultiplierPerLevel *
            (levelForPreview - 1);

        effectText =
            `Mnożnik obrażeń: ${multiplier.toFixed(2)}×`;
    }

    if (skill.id === "arcane_barrier") {
        const levelForPreview =
            Math.max(1, skillLevel);

        const reduction =
            skill.effect
                .baseDamageReductionPercent +
            skill.effect
                .damageReductionPercentPerLevel *
            (levelForPreview - 1);

        effectText =
            `Redukcja obrażeń: ${reduction}% przez ` +
            `${skill.effect.durationSeconds} s`;
    }

    if (skill.id === "frost_bolt") {
        const levelForPreview =
            Math.max(1, skillLevel);

        const multiplier =
            skill.effect.baseDamageMultiplier +
            skill.effect.damageMultiplierPerLevel *
            (levelForPreview - 1);

        const slowDuration =
            skill.effect.baseSlowDurationSeconds +
            skill.effect.slowDurationSecondsPerLevel *
            (levelForPreview - 1);

        effectText =
            `Mnożnik obrażeń: ${multiplier.toFixed(2)}×, ` +
            `spowolnienie: ${slowDuration.toFixed(1)} s`;
    }

    if (skill.id === "healing") {
        const levelForPreview =
            Math.max(1, skillLevel);

        const healingPercent =
            skill.effect.baseHealingPercent +
            skill.effect.healingPercentPerLevel *
            (levelForPreview - 1);

        effectText =
            `Leczy ${healingPercent}% maksymalnego HP ` +
            `poniżej ${skill.effect.triggerHpPercent}% HP`;
    }

    if (
        skill.id ===
        "arcane_missiles"
    ) {
        const levelForPreview =
            Math.max(
                1,
                skillLevel
            );

        const projectileMultiplier =
            skill.effect
                .baseDamageMultiplierPerProjectile +
            skill.effect
                .damageMultiplierPerProjectilePerLevel *
            (
                levelForPreview -
                1
            );

        effectText =
            `${skill.effect.projectileCount} pociski po ` +
            `${projectileMultiplier.toFixed(2)}× magii`;
    }

    if (skill.id === "ignite") {
        const levelForPreview =
            Math.max(
                1,
                skillLevel
            );

        const initialMultiplier =
            skill.effect
                .baseDamageMultiplier +
            skill.effect
                .damageMultiplierPerLevel *
            (
                levelForPreview -
                1
            );

        const tickMultiplier =
            skill.effect
                .baseTickDamageMultiplier +
            skill.effect
                .tickDamageMultiplierPerLevel *
            (
                levelForPreview -
                1
            );

        effectText =
            `Początkowo ${initialMultiplier.toFixed(2)}× magii, ` +
            `potem ${tickMultiplier.toFixed(2)}× co sekundę ` +
            `przez ${skill.effect.durationSeconds} s`;
    }

    if (skill.id === "meteor") {
        const levelForPreview =
            Math.max(
                1,
                skillLevel
            );

        const multiplier =
            skill.effect
                .baseDamageMultiplier +
            skill.effect
                .damageMultiplierPerLevel *
            (
                levelForPreview -
                1
            );

        effectText =
            `Mnożnik obrażeń: ${multiplier.toFixed(2)}×`;
    }

    if (skill.id === "mana_shield") {
        const levelForPreview =
            Math.max(
                1,
                skillLevel
            );

        const redirectPercent =
            skill.effect
                .baseRedirectDamagePercent +
            skill.effect
                .redirectDamagePercentPerLevel *
            (
                levelForPreview -
                1
            );

        effectText =
            `Przekierowuje ${redirectPercent}% obrażeń na manę ` +
            `przez ${skill.effect.durationSeconds} s poniżej ` +
            `${skill.effect.triggerHpPercent}% HP`;
    }

    if (skill.id === "regeneration") {
        const levelForPreview =
            Math.max(
                1,
                skillLevel
            );

        const healingPercent =
            skill.effect
                .baseTotalHealingPercent +
            skill.effect
                .totalHealingPercentPerLevel *
            (
                levelForPreview -
                1
            );

        effectText =
            `Leczy łącznie ${healingPercent}% maksymalnego HP ` +
            `przez ${skill.effect.durationSeconds} s poniżej ` +
            `${skill.effect.triggerHpPercent}% HP`;
    }

    if (skill.id === "mirror_image") {
        const levelForPreview =
            Math.max(
                1,
                skillLevel
            );

        const charges =
            (
                skill.effect
                    .baseDodgeCharges ||
                1
            ) +
            (
                levelForPreview >=
                    skill.effect
                        .additionalDodgeChargeAtLevel
                    ? 1
                    : 0
            );

        effectText =
            `${charges} gwarantowane uniki przez ` +
            `${skill.effect.durationSeconds} s poniżej ` +
            `${skill.effect.triggerHpPercent}% HP`;
    }

    return `
        <div class="spell-details">
            <span>
                Typ czaru:
                ${getSpellTypeName(skill.spellType)}
            </span>

            <span>
                Mana: ${manaCost}
            </span>

            <span>
                Cooldown:
                ${cooldownSeconds.toFixed(1)} s
            </span>

            ${effectText
            ? `<span>${effectText}</span>`
            : ""
        }

            ${getSpellDamagePreviewText(skill)
            ? `<span class="spell-damage-preview">${getSpellDamagePreviewText(skill)}</span>`
            : ""
        }
            ${getSpellNumbersLines(skill).map(line => `<span class="spell-numbers">${line}</span>`).join("")}
        </div>
    `;
}

function createWarriorSkillTreeLayout(
    container,
    treeId = "warrior"
) {
    const isHunterTree =
        treeId === "hunter";

    const isMageTree =
        treeId === "mage";

    const isGuardianTree =
        treeId === "guardian";

    const isRogueTree =
        treeId === "rogue";

    let branchDefinitions;

    if (isHunterTree) {
        branchDefinitions = [
            {
                id: "hunter_precision",
                icon: "🎯",
                name: "Precyzja",
                description:
                    "Krytyczne trafienia i regularne strzały snajperskie."
            },
            {
                id: "hunter_volley",
                icon: "🏹",
                name: "Grad strzał",
                description:
                    "Szybsze ataki i dodatkowe pociski."
            },
            {
                id: "hunter_survival",
                icon: "🐾",
                name: "Przetrwanie",
                description:
                    "Uniki zamieniane w silne strzały odwetowe."
            }
        ];
    } else if (isMageTree) {
        branchDefinitions = [
            {
                id: "mage_destruction",
                icon: "💥",
                name: "Zniszczenie",
                description:
                    "Siła czarów i powtarzające się echa żywiołów."
            },
            {
                id: "mage_arcana",
                icon: "🔮",
                name: "Arkana",
                description:
                    "Więcej many, tańsze czary i premie przy pełnym zasobie."
            },
            {
                id: "mage_protection",
                icon: "🛡️",
                name: "Ochrona",
                description:
                    "Zdrowie, silniejsze zaklęcia obronne i odrodzenie."
            }
        ];
    } else if (isGuardianTree) {
        branchDefinitions = [
            {
                id: "guardian_bastion",
                icon: "🧱",
                name: "Bastion",
                description:
                    "Pancerz i redukcja obrażeń rosnąca w krytycznym momencie."
            },
            {
                id: "guardian_retribution",
                icon: "⚔️",
                name: "Odwet",
                description:
                    "Kontrataki wyprowadzane po ciosach przeciwnika."
            },
            {
                id: "guardian_resolve",
                icon: "💚",
                name: "Niezłomność",
                description:
                    "Ogromna żywotność, regeneracja i ratunek przed śmiercią."
            }
        ];
    } else if (isRogueTree) {
        branchDefinitions = [
            {
                id: "rogue_assassination",
                icon: "🎯",
                name: "Zabójstwo",
                description:
                    "Krytyczne ciosy i dobijanie osłabionych przeciwników."
            },
            {
                id: "rogue_agility",
                icon: "💨",
                name: "Zwinność",
                description:
                    "Szybkie ataki, uniki i serie dodatkowych cięć."
            },
            {
                id: "rogue_poison",
                icon: "☠️",
                name: "Trucizny",
                description:
                    "Toksyczne obrażenia w czasie i kumulowanie jadu."
            }
        ];
    } else {
        branchDefinitions = [
            {
                id: "warrior_fury",
                icon: "🔥",
                name: "Furia",
                description:
                    "Potężne ciosy, krytyki i walka na niskim HP."
            },
            {
                id: "warrior_bleeding",
                icon: "🩸",
                name: "Krwawienie",
                description:
                    "Rany zadające obrażenia w czasie i kumulacja efektów."
            },
            {
                id: "warrior_defense",
                icon: "🛡️",
                name: "Wytrzymałość",
                description:
                    "Więcej zdrowia, redukcja obrażeń i automatyczne leczenie."
            }
        ];
    }

    const targets = {};

    const layout =
        document.createElement("div");

    layout.className =
        "warrior-tree-layout";

    layout.dataset.tree =
        treeId;

    const rootSection =
        document.createElement("section");

    rootSection.className =
        "warrior-tree-root";

    const rootHeading =
        document.createElement("div");

    rootHeading.className =
        "warrior-tree-root-heading";

    const rootIcon =
        isHunterTree
            ? "🏹"
            : isMageTree
                ? "🧙"
                : isGuardianTree
                    ? "🛡️"
                    : isRogueTree
                        ? "🗡️"
                        : "⚔️";

    const rootName =
        isHunterTree
            ? "Droga Łowów"
            : isMageTree
                ? "Droga Arkanów"
                : isGuardianTree
                    ? "Droga Bastionu"
                    : isRogueTree
                        ? "Droga Cienia"
                        : "Droga Żelaza";

    rootHeading.innerHTML = `
        <span>${rootIcon}</span>
        <div>
            <small>PUNKT WYJŚCIA</small>
            <strong>${rootName}</strong>
        </div>
    `;




    const specializationStatus =
        document.createElement("div");

    const selectedCapstoneId =
        isHunterTree
            ? (
                typeof getSelectedHunterCapstone ===
                    "function"
                    ? getSelectedHunterCapstone()
                    : null
            )
            : isMageTree
                ? (
                    typeof getSelectedMageCapstone ===
                        "function"
                        ? getSelectedMageCapstone()
                        : null
                )
                : isGuardianTree
                    ? (
                        typeof getSelectedGuardianCapstone ===
                            "function"
                            ? getSelectedGuardianCapstone()
                            : null
                    )
                    : isRogueTree
                        ? (
                            typeof getSelectedRogueCapstone ===
                                "function"
                                ? getSelectedRogueCapstone()
                                : null
                        )
                        : (
                            typeof getSelectedWarriorCapstone ===
                                "function"
                                ? getSelectedWarriorCapstone()
                                : null
                        );

    const selectedCapstone =
        selectedCapstoneId
            ? skills[
            selectedCapstoneId
            ]
            : null;

    specializationStatus.className =
        "warrior-specialization-status";

    if (selectedCapstone) {
        specializationStatus
            .classList.add(
                "has-specialization"
            );
    }

    specializationStatus.innerHTML = `
        <span>Aktywna specjalizacja</span>
        <strong>
            ${selectedCapstone
            ? selectedCapstone.name
            : "Nie wybrano"}
        </strong>
        <small>
            Działa tylko jedna umiejętność końcowa.
        </small>
    `;

    const rootCards =
        document.createElement("div");

    rootCards.className =
        "warrior-tree-root-cards";

    targets[
        isHunterTree
            ? "hunter_core"
            : isMageTree
                ? "mage_core"
                : isGuardianTree
                    ? "guardian_core"
                    : isRogueTree
                        ? "rogue_core"
                        : "warrior_core"
    ] =
        rootCards;

    rootSection.appendChild(
        rootHeading
    );

    rootSection.appendChild(
        specializationStatus
    );

    rootSection.appendChild(
        rootCards
    );

    const branches =
        document.createElement("div");

    branches.className =
        "warrior-tree-branches";

    branchDefinitions.forEach(
        branch => {
            const section =
                document.createElement(
                    "section"
                );

            section.className =
                "warrior-tree-branch";

            section.dataset.branch =
                branch.id;

            const heading =
                document.createElement(
                    "div"
                );

            heading.className =
                "warrior-tree-branch-heading";

            heading.innerHTML = `
                <span class="warrior-tree-branch-icon">
                    ${branch.icon}
                </span>

                <div>
                    <strong>${branch.name}</strong>
                    <small>${branch.description}</small>
                </div>
            `;


            const chain =
                document.createElement(
                    "div"
                );

            chain.className =
                "warrior-tree-chain";

            targets[branch.id] =
                chain;

            section.appendChild(
                heading
            );

            section.appendChild(
                chain
            );

            /*
             * Walka wręcz dzieli się dodatkowo
             * na broń sieczną i obuchową.
             */
            if (
                branch.id ===
                "melee"
            ) {
                const specializations =
                    document.createElement(
                        "div"
                    );

                specializations.className =
                    "combat-melee-specializations";

                const meleeSpecializations = [
                    {
                        id: "slashing",
                        icon: "🗡️",
                        name: "Broń sieczna",
                        description:
                            "Cięcia, krwawienie i dobijanie osłabionych przeciwników."
                    },
                    {
                        id: "blunt",
                        icon: "🔨",
                        name: "Broń obuchowa",
                        description:
                            "Ciężkie uderzenia, ogłuszenia i przełamywanie obrony."
                    }
                ];

                meleeSpecializations.forEach(
                    specialization => {
                        const specializationSection =
                            document.createElement(
                                "section"
                            );

                        specializationSection
                            .className =
                            "combat-melee-specialization";

                        specializationSection
                            .dataset.branch =
                            specialization.id;

                        const specializationHeading =
                            document.createElement(
                                "div"
                            );

                        specializationHeading
                            .className =
                            "warrior-tree-branch-heading " +
                            "combat-melee-specialization-heading";

                        specializationHeading.innerHTML = `
                <span class="warrior-tree-branch-icon">
                    ${specialization.icon}
                </span>

                <div>
                    <strong>
                        ${specialization.name}
                    </strong>

                    <small>
                        ${specialization.description}
                    </small>
                </div>
            `;
                        const specializationButton =
                            document.createElement("button");

                        specializationButton.type = "button";
                        specializationButton.className =
                            "combat-path-select-button";

                        specializationButton.textContent =
                            selectedCombatSpecialization ===
                                specialization.id
                                ? "Wybrana broń"
                                : "Wybierz broń";

                        specializationButton.onclick = () => {
                            selectCombatSkillSpecialization(
                                specialization.id
                            );
                        };

                        specializationHeading.appendChild(
                            specializationButton
                        );

                        if (
                            selectedCombatSpecialization &&
                            selectedCombatSpecialization !==
                            specialization.id
                        ) {
                            specializationSection.hidden = true;
                        }

                        /*
                         * Przyszłe umiejętności z:
                         *
                         * branch: "slashing"
                         * branch: "blunt"
                         *
                         * trafią do tych kontenerów.
                         */
                        const specializationChain =
                            document.createElement(
                                "div"
                            );

                        specializationChain
                            .className =
                            "warrior-tree-chain " +
                            "combat-melee-specialization-chain";

                        targets[
                            specialization.id
                        ] =
                            specializationChain;

                        specializationSection
                            .appendChild(
                                specializationHeading
                            );

                        specializationSection
                            .appendChild(
                                specializationChain
                            );

                        specializations.appendChild(
                            specializationSection
                        );
                    }
                );

                section.appendChild(
                    specializations
                );
            }

            branches.appendChild(
                section
            );
        }
    );

    layout.appendChild(rootSection);
    layout.appendChild(branches);
    layout.classList.toggle(
        "has-selected-combat-branch",
        Boolean(selectedCombatBranch)
    );

    layout.classList.toggle(
        "has-selected-combat-specialization",
        Boolean(selectedCombatSpecialization)
    );

    if (selectedCombatBranch) {
        const resetButton =
            document.createElement("button");

        resetButton.type = "button";
        resetButton.className =
            "combat-path-reset-button";

        resetButton.textContent =
            "Pokaż wszystkie ścieżki";

        resetButton.onclick =
            clearCombatSkillSelection;

        rootSection.appendChild(resetButton);
    }

    layout.classList.toggle(
        "combat-branch-selected",
        Boolean(selectedCombatBranch)
    );

    layout.classList.toggle(
        "combat-specialization-selected",
        Boolean(selectedCombatSpecialization)
    );
    container.appendChild(layout);

    return targets;
}

function createExplorationSkillTreeLayout(
    container
) {
    const branchDefinitions = [
        {
            id: "loot",
            icon: "🎁",
            name: "Łupy",
            description:
                "Więcej przedmiotów, skrzyń i rzadkich znalezisk."
        },
        {
            id: "survival",
            icon: "🥾",
            name: "Przetrwanie",
            description:
                "Większa wytrzymałość podczas wypraw."
        }
    ];

    const targets = {};

    const layout =
        document.createElement(
            "div"
        );

    layout.className =
        "warrior-tree-layout";

    layout.dataset.tree =
        "exploration";

    /*
     * Górna część drzewka.
     * Tutaj pojawi się Bystre oko.
     */
    const rootSection =
        document.createElement(
            "section"
        );

    rootSection.className =
        "warrior-tree-root";

    const rootHeading =
        document.createElement(
            "div"
        );

    rootHeading.className =
        "warrior-tree-root-heading";

    rootHeading.innerHTML = `
        <span>🧭</span>

        <div>
            <small>PUNKT WYJŚCIA</small>
            <strong>Droga Odkrywcy</strong>
        </div>
    `;

    const rootCards =
        document.createElement(
            "div"
        );

    rootCards.className =
        "warrior-tree-root-cards";

    /*
     * Wszystkie umiejętności z branch:
     * "exploration_core"
     * trafią właśnie tutaj.
     */
    targets.exploration_core =
        rootCards;

    rootSection.appendChild(
        rootHeading
    );

    rootSection.appendChild(
        rootCards
    );

    /*
     * Dolna część drzewka:
     * Łupy, Zbieractwo i Przetrwanie.
     */
    const branches =
        document.createElement(
            "div"
        );

    branches.className =
        "warrior-tree-branches";

    branchDefinitions.forEach(
        branch => {
            const section =
                document.createElement(
                    "section"
                );

            section.className =
                "warrior-tree-branch";

            section.dataset.branch =
                branch.id;

            const heading =
                document.createElement(
                    "div"
                );

            heading.className =
                "warrior-tree-branch-heading";

            heading.innerHTML = `
                <span
                    class="warrior-tree-branch-icon"
                >
                    ${branch.icon}
                </span>

                <div>
                    <strong>
                        ${branch.name}
                    </strong>

                    <small>
                        ${branch.description}
                    </small>
                </div>
            `;


            const chain =
                document.createElement(
                    "div"
                );

            chain.className =
                "warrior-tree-chain";

            /*
             * Zapamiętujemy miejsce,
             * do którego mają trafić
             * umiejętności danej gałęzi.
             */
            targets[branch.id] =
                chain;

            section.appendChild(
                heading
            );

            section.appendChild(
                chain
            );

            branches.appendChild(
                section
            );
        }
    );

    layout.appendChild(
        rootSection
    );

    layout.appendChild(
        branches
    );

    container.appendChild(
        layout
    );

    return targets;
}

function createCombatSkillTreeLayout(
    container
) {
    restoreCombatPathFromSkills();
    const branchDefinitions = [
        {
            id: "melee",
            icon: "⚔️",
            name: "Walka wręcz",

            description:
                "Rozwój podstawowych ataków bronią do walki wręcz.",

            specializations: [
                {
                    id: "slashing",
                    icon: "🗡️",
                    name: "Broń sieczna",

                    description:
                        "Szybkie cięcia, ostre klingi i regularne serie ataków."
                },
                {
                    id: "blunt",
                    icon: "🔨",
                    name: "Broń obuchowa",

                    description:
                        "Ciężkie uderzenia i przełamywanie obrony przeciwnika."
                }
            ]
        },
        {
            id: "ranged",
            icon: "🏹",
            name: "Broń dystansowa",

            description:
                "Rozwój podstawowych ataków bronią dystansową.",

            specializations: [
                {
                    id: "bow",
                    icon: "🏹",
                    name: "Łuk",

                    description:
                        "Szybkie ataki i częste wypuszczanie strzał."
                },
                {
                    id: "crossbow",
                    icon: "🎯",
                    name: "Kusza",

                    description:
                        "Wolniejsze, ale znacznie silniejsze trafienia."
                }
            ]
        },
        {
            id: "magic_weapon",
            icon: "🔮",
            name: "Broń magiczna",

            description:
                "Rozwój podstawowych ataków bronią magiczną.",

            specializations: [
                {
                    id: "wand",
                    icon: "🪄",
                    name: "Różdżka",

                    description:
                        "Szybkie ataki, odzyskiwanie many i wspieranie czarów."
                },
                {
                    id: "staff",
                    icon: "🔱",
                    name: "Kostur",

                    description:
                        "Wolne, potężne uderzenia energią magiczną."
                }
            ]
        }
    ];

    const targets = {};

    const layout =
        document.createElement(
            "div"
        );

    layout.className =
        "warrior-tree-layout";

    layout.dataset.tree =
        "combat";

    /*
     * Główny nagłówek.
     */
    const rootSection =
        document.createElement(
            "section"
        );

    rootSection.className =
        "warrior-tree-root";

    const rootHeading =
        document.createElement(
            "div"
        );

    rootHeading.className =
        "warrior-tree-root-heading";

    rootHeading.innerHTML = `
        <span>⚔️</span>

        <div>
            <small>PUNKT WYJŚCIA</small>
            <strong>Podstawy Walki</strong>
        </div>
    `;

    const specializationStatus =
        document.createElement(
            "div"
        );

    const lockedCapstoneId =
        typeof getLockedCombatCapstone ===
            "function"
            ? getLockedCombatCapstone()
            : null;

    const lockedCapstone =
        lockedCapstoneId
            ? skills[
            lockedCapstoneId
            ]
            : null;

    specializationStatus.className =
        "warrior-specialization-status";

    if (lockedCapstoneId) {
        specializationStatus
            .classList.add(
                "has-specialization"
            );
    }

    specializationStatus.innerHTML = `
    <span>Trwała specjalizacja broni</span>

    <strong>
        ${lockedCapstone
            ? lockedCapstone.name
            : "Nie wybrano"
        }
    </strong>

    <small>
        ${lockedCapstone
            ? "Zmiana wymaga pełnego resetu postaci."
            : "Możesz odblokować tylko jedną umiejętność końcową."
        }
    </small>
`;

    rootSection.appendChild(
        rootHeading
    );

    rootSection.appendChild(
        specializationStatus
    );

    /*
     * Trzy główne kolumny.
     */
    const branches =
        document.createElement(
            "div"
        );

    branches.className =
        "warrior-tree-branches combat-tree-branches";

    branchDefinitions.forEach(
        branch => {
            const section =
                document.createElement(
                    "section"
                );

            section.className =
                "warrior-tree-branch";

            section.dataset.branch =
                branch.id;

            const heading =
                document.createElement(
                    "div"
                );

            heading.className =
                "warrior-tree-branch-heading";

            heading.innerHTML = `
                <span class="warrior-tree-branch-icon">
                    ${branch.icon}
                </span>

                <div>
                    <strong>
                        ${branch.name}
                    </strong>

                    <small>
                        ${branch.description}
                    </small>
                </div>
            `;
            const branchButton =
                document.createElement("button");

            branchButton.type = "button";
            branchButton.className =
                "combat-path-select-button";

            branchButton.textContent =
                selectedCombatBranch === branch.id
                    ? "Wybrana ścieżka"
                    : "Wybierz ścieżkę";

            branchButton.onclick = () => {
                selectCombatSkillBranch(branch.id);
            };

            heading.appendChild(branchButton);

            if (
                selectedCombatBranch &&
                selectedCombatBranch !== branch.id
            ) {
                section.hidden = true;
            }
            /*
             * Tutaj trafi wspólna
             * umiejętność danej kategorii.
             *
             * melee
             * ranged
             * magic_weapon
             */
            const mainChain =
                document.createElement(
                    "div"
                );

            mainChain.className =
                "warrior-tree-chain combat-main-chain";

            targets[branch.id] =
                mainChain;

            section.appendChild(
                heading
            );

            section.appendChild(
                mainChain
            );

            /*
             * Podział każdej kategorii
             * na dwie klasy broni.
             */
            const specializations =
                document.createElement(
                    "div"
                );

            specializations.className =
                "combat-weapon-specializations";

            specializations.dataset.parentBranch =
                branch.id;

            branch.specializations.forEach(
                specialization => {
                    const specializationSection =
                        document.createElement(
                            "section"
                        );

                    specializationSection.className =
                        "combat-weapon-specialization";

                    specializationSection.dataset.branch =
                        specialization.id;

                    const specializationHeading =
                        document.createElement(
                            "div"
                        );

                    specializationHeading.className =
                        "warrior-tree-branch-heading " +
                        "combat-weapon-specialization-heading";

                    specializationHeading.innerHTML = `
                        <span class="warrior-tree-branch-icon">
                            ${specialization.icon}
                        </span>

                        <div>
                            <strong>
                                ${specialization.name}
                            </strong>

                            <small>
                                ${specialization.description}
                            </small>
                        </div>
                    `;

                    /*
                     * Tutaj będą trafiać
                     * umiejętności konkretnej
                     * klasy broni.
                     */
                    const specializationChain =
                        document.createElement(
                            "div"
                        );

                    specializationChain.className =
                        "warrior-tree-chain " +
                        "combat-weapon-specialization-chain";

                    targets[
                        specialization.id
                    ] =
                        specializationChain;

                    specializationSection.appendChild(
                        specializationHeading
                    );

                    specializationSection.appendChild(
                        specializationChain
                    );

                    specializations.appendChild(
                        specializationSection
                    );
                    if (
                        selectedCombatSpecialization &&
                        specialization.id !==
                        selectedCombatSpecialization
                    ) {
                        specializationSection.hidden = true;
                    }
                }

            );

            section.appendChild(
                specializations
            );

            branches.appendChild(
                section
            );
        }
    );

    layout.appendChild(
        rootSection
    );

    layout.appendChild(
        branches
    );

    container.appendChild(
        layout
    );

    return targets;
}

function restoreCombatPathFromSkills() {
    if (!selectedCombatBranch) {
        const branchIds = [
            "melee",
            "ranged",
            "magic_weapon"
        ];

        selectedCombatBranch =
            branchIds.find(branchId => {
                return Object.values(skills).some(skill => {
                    return (
                        skill.tree === "combat" &&
                        skill.branch === branchId &&
                        getSkillLevel(skill.id) > 0
                    );
                });
            }) || null;
    }

    if (!selectedCombatSpecialization) {
        const specializationIds = [
            "slashing",
            "blunt",
            "bow",
            "crossbow",
            "wand",
            "staff"
        ];

        selectedCombatSpecialization =
            specializationIds.find(branchId => {
                return Object.values(skills).some(skill => {
                    return (
                        skill.tree === "combat" &&
                        skill.branch === branchId &&
                        getSkillLevel(skill.id) > 0
                    );
                });
            }) || null;
    }
}

function createMagicSkillTreeLayout(
    container
) {
    const branchDefinitions = [
        {
            id: "offensive_spells",
            icon: "🔥",
            name: "Czary ofensywne",
            description:
                "Czary zadające obrażenia i osłabiające przeciwnika."
        },
        {
            id: "defensive_spells",
            icon: "🛡️",
            name: "Czary ochronne",
            description:
                "Leczenie, bariery i unikanie obrażeń."
        }
    ];

    const targets = {};

    const layout =
        document.createElement(
            "div"
        );

    layout.className =
        "warrior-tree-layout";

    layout.dataset.tree =
        "magic";

    const rootSection =
        document.createElement(
            "section"
        );

    rootSection.className =
        "warrior-tree-root magic-tree-root";

    const rootHeading =
        document.createElement(
            "div"
        );

    rootHeading.className =
        "warrior-tree-root-heading";

    rootHeading.innerHTML = `
        <span>✨</span>

        <div>
            <small>PUNKT WYJŚCIA</small>
            <strong>Podstawy magii</strong>
        </div>
    `;

    /*
     * Pierwsze rozgałęzienie:
     *
     * Podstawy magii
     *       ↓
     * dwóch Adeptów
     */
    const upperConnector =
        document.createElement(
            "div"
        );

    upperConnector.className =
        "magic-tree-connector magic-tree-upper-connector";

    upperConnector.innerHTML = `
        <span class="magic-tree-connector-leg magic-tree-connector-left"></span>
        <span class="magic-tree-connector-leg magic-tree-connector-right"></span>
    `;

    /*
     * Wspólny kontener Adeptów.
     *
     * Obaj nadal mają:
     * branch: "general"
     */
    const rootCards =
        document.createElement(
            "div"
        );

    rootCards.className =
        "warrior-tree-root-cards magic-tree-root-cards";

    targets.general =
        rootCards;

    /*
     * Drugie połączenie:
     *
     * dwóch Adeptów
     *       ↓
     * wspólny środek
     */
    const lowerConnector =
        document.createElement(
            "div"
        );

    lowerConnector.className =
        "magic-tree-connector magic-tree-lower-connector";

    lowerConnector.innerHTML = `
        <span class="magic-tree-connector-leg magic-tree-connector-left"></span>
        <span class="magic-tree-connector-leg magic-tree-connector-right"></span>
        <span class="magic-tree-connector-center"></span>
    `;

    rootSection.appendChild(
        rootHeading
    );

    rootSection.appendChild(
        upperConnector
    );

    rootSection.appendChild(
        rootCards
    );

    rootSection.appendChild(
        lowerConnector
    );

    /*
     * Ponowne rozgałęzienie na:
     *
     * Czary ofensywne
     * Czary ochronne
     */
    const branches =
        document.createElement(
            "div"
        );

    branches.className =
        "warrior-tree-branches magic-tree-branches";

    branchDefinitions.forEach(
        branch => {
            const section =
                document.createElement(
                    "section"
                );

            section.className =
                "warrior-tree-branch";

            section.dataset.branch =
                branch.id;

            const heading =
                document.createElement(
                    "div"
                );

            heading.className =
                "warrior-tree-branch-heading";

            heading.innerHTML = `
                <span class="warrior-tree-branch-icon">
                    ${branch.icon}
                </span>

                <div>
                    <strong>
                        ${branch.name}
                    </strong>

                    <small>
                        ${branch.description}
                    </small>
                </div>
            `;

            const chain =
                document.createElement(
                    "div"
                );

            chain.className =
                "warrior-tree-chain";

            targets[branch.id] =
                chain;

            section.appendChild(
                heading
            );

            section.appendChild(
                chain
            );

            branches.appendChild(
                section
            );
        }
    );

    layout.appendChild(
        rootSection
    );

    layout.appendChild(
        branches
    );

    container.appendChild(
        layout
    );

    return targets;
}

function createClassAbilityTreeLayout(container, treeId) {
    const tree = skillTrees.find(entry => entry.id === treeId) || {};
    const isArtsTree = /_arts$/.test(treeId);
    const classId = tree.requiredClass || treeId.split("_")[0];
    const treeSkillList = Object.values(skills).filter(skill => skill.tree === treeId);
    const hasGeneral = treeSkillList.some(skill => skill.branch === "general");
    const rootNames = {
        warrior: "Podstawy walki",
        hunter: "Podstawy łowiectwa",
        mage: "Sztuki arkanów",
        guardian: "Podstawy ochrony",
        rogue: "Podstawy skrytości"
    };
    const targets = {};
    const layout = document.createElement("div");

    layout.className = "warrior-tree-layout";
    // Styl układu Magii (linie, kolumny) jest przypięty do data-tree="magic".
    layout.dataset.tree = "magic";
    layout.dataset.classTree = treeId;
    layout.dataset.noRootCards = hasGeneral ? "0" : "1";

    const rootSection = document.createElement("section");

    rootSection.className = "warrior-tree-root magic-tree-root";

    const rootHeading = document.createElement("div");

    rootHeading.className = "warrior-tree-root-heading";
    rootHeading.innerHTML = `
        <span>${isArtsTree ? "✨" : "🏅"}</span>

        <div>
            <small>${isArtsTree ? "PUNKT WYJŚCIA" : "ŚCIEŻKA PODKLASY"}</small>
            <strong>${isArtsTree ? (rootNames[classId] || "Sztuki klasy") : (tree.name || "Podklasa")}</strong>
        </div>
    `;
    rootSection.appendChild(rootHeading);

    if (hasGeneral) {
        const upperConnector = document.createElement("div");

        upperConnector.className = "magic-tree-connector magic-tree-upper-connector";
        upperConnector.innerHTML = `
            <span class="magic-tree-connector-leg magic-tree-connector-left"></span>
            <span class="magic-tree-connector-leg magic-tree-connector-right"></span>
        `;

        const rootCards = document.createElement("div");

        rootCards.className = "warrior-tree-root-cards magic-tree-root-cards";
        targets.general = rootCards;

        const lowerConnector = document.createElement("div");

        lowerConnector.className = "magic-tree-connector magic-tree-lower-connector";
        lowerConnector.innerHTML = `
            <span class="magic-tree-connector-leg magic-tree-connector-left"></span>
            <span class="magic-tree-connector-leg magic-tree-connector-right"></span>
            <span class="magic-tree-connector-center"></span>
        `;

        rootSection.appendChild(upperConnector);
        rootSection.appendChild(rootCards);
        rootSection.appendChild(lowerConnector);
    } else {
        const lowerConnector = document.createElement("div");

        lowerConnector.className = "magic-tree-connector magic-tree-lower-connector";
        lowerConnector.innerHTML = `
            <span class="magic-tree-connector-leg magic-tree-connector-left"></span>
            <span class="magic-tree-connector-leg magic-tree-connector-right"></span>
            <span class="magic-tree-connector-center"></span>
        `;
        rootSection.appendChild(lowerConnector);
    }

    const branchDefinitions = isArtsTree
        ? [
            {
                id: "offensive_arts",
                icon: "💥",
                name: "Sztuki ofensywne",
                description: "Ciosy zadające obrażenia oraz mistrzostwo ofensywne."
            },
            {
                id: "defensive_arts",
                icon: "🛡️",
                name: "Sztuki ochronne",
                description: "Wzmocnienia, osłony, leczenie oraz mistrzostwo ochronne."
            }
        ]
        : [
            {
                id: "__offense",
                icon: "💥",
                name: "Techniki ofensywne",
                description: "Ciosy podklasy zadające obrażenia."
            },
            {
                id: "__support",
                icon: "🛡️",
                name: "Wsparcie i pasywy",
                description: "Wzmocnienia, leczenie i stałe premie podklasy."
            }
        ];

    const branches = document.createElement("div");

    branches.className = "warrior-tree-branches magic-tree-branches";

    branchDefinitions.forEach(branch => {
        const section = document.createElement("section");

        section.className = "warrior-tree-branch";
        section.dataset.branch = branch.id;

        const heading = document.createElement("div");

        heading.className = "warrior-tree-branch-heading";
        heading.innerHTML = `
            <span class="warrior-tree-branch-icon">${branch.icon}</span>

            <div>
                <strong>${branch.name}</strong>
                <small>${branch.description}</small>
            </div>
        `;

        const chain = document.createElement("div");

        chain.className = "warrior-tree-chain";
        targets[branch.id] = chain;

        section.appendChild(heading);
        section.appendChild(chain);
        branches.appendChild(section);
    });

    if (!isArtsTree) {
        treeSkillList.forEach(skill => {
            // Rozdzielamy po umiejętności, a nie po gałęzi (jedna gałąź na podklasę).
            skill.__layoutColumn =
                skill.layoutColumn === "offense"
                    ? "__offense"
                    : skill.layoutColumn === "support"
                        ? "__support"
                        : skill.type === "active" && skill.spellType === "offensive"
                            ? "__offense"
                            : "__support";
        });
    }

    layout.appendChild(rootSection);
    layout.appendChild(branches);
    container.appendChild(layout);

    return targets;
}

function createHunterSkillTreeLayout(
    container
) {
    return createWarriorSkillTreeLayout(
        container,
        "hunter"
    );
}

function createMageSkillTreeLayout(
    container
) {
    return createWarriorSkillTreeLayout(
        container,
        "mage"
    );
}

function createGuardianSkillTreeLayout(
    container
) {
    return createWarriorSkillTreeLayout(
        container,
        "guardian"
    );
}

function createRogueSkillTreeLayout(
    container
) {
    return createWarriorSkillTreeLayout(
        container,
        "rogue"
    );
}

function createCraftingSkillTreeLayout(
    container
) {
    const branchDefinitions = [
        {
            id: "crafting_efficiency",
            icon: "⚙️",
            name: "Wydajność",

            description:
                "Krótszy czas pracy i sprawniejsza organizacja warsztatu."
        },
        {
            id: "crafting_savings",
            icon: "📦",
            name: "Oszczędność",

            description:
                "Mniejsze koszty złota i materiałów potrzebnych do pracy."
        },
        {
            id: "crafting_quality",
            icon: "✨",
            name: "Doskonalenie",

            description:
                "Więcej doświadczenia oraz przyszłe premie do jakości rezultatów."
        }
    ];

    const targets = {};

    const layout =
        document.createElement(
            "div"
        );

    layout.className =
        "warrior-tree-layout";

    layout.dataset.tree =
        "crafting";

    /*
     * Górna część drzewka.
     */
    const rootSection =
        document.createElement(
            "section"
        );

    rootSection.className =
        "warrior-tree-root";

    const rootHeading =
        document.createElement(
            "div"
        );

    rootHeading.className =
        "warrior-tree-root-heading";

    rootHeading.innerHTML = `
        <span>⚒️</span>
        

        <div>
            <small>PUNKT WYJŚCIA</small>
            <strong>Podstawy warsztatu</strong>
        </div>
    `;
    const specializationStatus =
        document.createElement(
            "div"
        );

    const lockedCapstoneId =
        typeof getLockedCraftingCapstone ===
            "function"
            ? getLockedCraftingCapstone()
            : null;

    const lockedCapstone =
        lockedCapstoneId
            ? skills[
            lockedCapstoneId
            ]
            : null;

    specializationStatus.className =
        "warrior-specialization-status";

    if (lockedCapstoneId) {
        specializationStatus
            .classList.add(
                "has-specialization"
            );
    }

    specializationStatus.innerHTML = `
    <span>
        Trwała specjalizacja Rzemiosła
    </span>

    <strong>
        ${lockedCapstone
            ? lockedCapstone.name
            : "Nie wybrano"
        }
    </strong>

    <small>
        ${lockedCapstone
            ? "Zmiana wymaga pełnego resetu postaci."
            : "Możesz odblokować tylko jedną umiejętność końcową."
        }
    </small>
`;

    const rootCards =
        document.createElement(
            "div"
        );

    rootCards.className =
        "warrior-tree-root-cards";

    /*
     * Tutaj trafi umiejętność:
     * branch: "crafting_core"
     */
    targets.crafting_core =
        rootCards;
    rootSection.appendChild(
        rootHeading
    );

    rootSection.appendChild(
        specializationStatus
    );

    rootSection.appendChild(
        rootCards
    );

    /*
     * Trzy główne gałęzie.
     */
    const branches =
        document.createElement(
            "div"
        );

    branches.className =
        "warrior-tree-branches crafting-tree-branches";

    branchDefinitions.forEach(
        branch => {
            const section =
                document.createElement(
                    "section"
                );

            section.className =
                "warrior-tree-branch";

            section.dataset.branch =
                branch.id;

            const heading =
                document.createElement(
                    "div"
                );

            heading.className =
                "warrior-tree-branch-heading";

            heading.innerHTML = `
                <span class="warrior-tree-branch-icon">
                    ${branch.icon}
                </span>

                <div>
                    <strong>
                        ${branch.name}
                    </strong>

                    <small>
                        ${branch.description}
                    </small>
                </div>
            `;

            const chain =
                document.createElement(
                    "div"
                );

            chain.className =
                "warrior-tree-chain";

            /*
             * Karty będą trafiały do
             * odpowiedniej kolumny
             * na podstawie skill.branch.
             */
            targets[branch.id] =
                chain;

            section.appendChild(
                heading
            );

            section.appendChild(
                chain
            );

            branches.appendChild(
                section
            );
        }
    );

    layout.appendChild(
        rootSection
    );

    layout.appendChild(
        branches
    );

    container.appendChild(
        layout
    );

    return targets;
}

function createTradeSkillTreeLayout(
    container
) {
    const branchDefinitions = [
        {
            id: "trade_buying",
            icon: "🛒",
            name: "Zakupy",

            description:
                "Niższe ceny, lepsze okazje i korzystniejsze oferty sklepów."
        },
        {
            id: "trade_selling",
            icon: "💰",
            name: "Sprzedaż",

            description:
                "Wyższe ceny sprzedaży i większy zysk z posiadanych przedmiotów."
        },
        {
            id: "trade_orders",
            icon: "📜",
            name: "Zlecenia",

            description:
                "Większe nagrody oraz lepsze warunki realizowania zamówień."
        }
    ];

    const targets = {};

    const layout =
        document.createElement(
            "div"
        );

    layout.className =
        "warrior-tree-layout";

    layout.dataset.tree =
        "trade";

    /*
     * Górna część drzewka.
     */
    const rootSection =
        document.createElement(
            "section"
        );

    rootSection.className =
        "warrior-tree-root";

    const rootHeading =
        document.createElement(
            "div"
        );

    rootHeading.className =
        "warrior-tree-root-heading";

    rootHeading.innerHTML = `
        <span>💰</span>

        <div>
            <small>PUNKT WYJŚCIA</small>
            <strong>Podstawy handlu</strong>
        </div>
    `;
    const specializationStatus =
        document.createElement(
            "div"
        );

    const lockedCapstoneId =
        typeof getLockedTradeCapstone ===
            "function"
            ? getLockedTradeCapstone()
            : null;

    const lockedCapstone =
        lockedCapstoneId
            ? skills[
            lockedCapstoneId
            ]
            : null;

    specializationStatus.className =
        "warrior-specialization-status";

    if (lockedCapstoneId) {
        specializationStatus
            .classList.add(
                "has-specialization"
            );
    }

    specializationStatus.innerHTML = `
    <span>
        Specjalizacja Handlu
    </span>

    <strong>
        ${lockedCapstone
            ? lockedCapstone.name
            : "Nie wybrano"
        }
    </strong>

    <small>
        ${lockedCapstone
            ? "Zmiana wymaga resetu umiejętności."
            : "Możesz odblokować tylko jeden finał Handlu."
        }
    </small>
`;

    const rootCards =
        document.createElement(
            "div"
        );

    rootCards.className =
        "warrior-tree-root-cards";

    targets.trade_core =
        rootCards;

    rootSection.appendChild(
        rootHeading
    );

    rootSection.appendChild(
        specializationStatus
    );

    rootSection.appendChild(
        rootCards
    );

    /*
     * Trzy główne gałęzie.
     */
    const branches =
        document.createElement(
            "div"
        );

    branches.className =
        "warrior-tree-branches trade-tree-branches";

    branchDefinitions.forEach(
        branch => {
            const section =
                document.createElement(
                    "section"
                );

            section.className =
                "warrior-tree-branch";

            section.dataset.branch =
                branch.id;

            const heading =
                document.createElement(
                    "div"
                );

            heading.className =
                "warrior-tree-branch-heading";

            heading.innerHTML = `
                <span class="warrior-tree-branch-icon">
                    ${branch.icon}
                </span>

                <div>
                    <strong>
                        ${branch.name}
                    </strong>

                    <small>
                        ${branch.description}
                    </small>
                </div>
            `;

            const chain =
                document.createElement(
                    "div"
                );

            chain.className =
                "warrior-tree-chain";

            targets[branch.id] =
                chain;

            section.appendChild(
                heading
            );

            section.appendChild(
                chain
            );

            branches.appendChild(
                section
            );
        }
    );

    layout.appendChild(
        rootSection
    );

    layout.appendChild(
        branches
    );

    container.appendChild(
        layout
    );

    return targets;
}

/* ---------- Podpowiedzi buildów (tylko do wglądu, nic się nie kupuje samo) ---------- */

let skillBuildPanelOpen = false;
let activeSkillBuildId = null;
let activeBuildSkillOrder = [];

function toggleSkillBuildPanel() {
    skillBuildPanelOpen = !skillBuildPanelOpen;
    renderSkills();
}

function selectSkillBuild(buildId) {
    activeSkillBuildId = activeSkillBuildId === buildId ? null : buildId;
    renderSkills();
}

function getSkillLevelsMap() {
    const levels = {};
    Object.keys(skills).forEach(skillId => {
        levels[skillId] = getSkillLevel(skillId);
    });
    return levels;
}

function getTreeNameById(treeId) {
    const tree = skillTrees.find(entry => entry.id === treeId);
    return tree ? tree.name : treeId;
}

function renderSkillBuildHints(anchor) {
    let container = document.getElementById("skill-build-hints");

    if (!container) {
        container = document.createElement("div");
        container.id = "skill-build-hints";
        container.className = "skill-build-hints";
        anchor.insertAdjacentElement("afterend", container);
    }

    container.replaceChildren();

    const builds = getSkillBuildsForClass(player.classId || null);
    const rawActiveBuild = builds.find(build => build.id === activeSkillBuildId) || null;
    const activeBuild = rawActiveBuild
        ? {
            ...rawActiveBuild,
            steps: expandSkillBuildSteps(
                rawActiveBuild.steps,
                id => (typeof getSkillPrerequisites === "function" && skills[id] ? getSkillPrerequisites(skills[id]) : [])
            )
        }
        : null;

    if (!activeBuild) {
        activeSkillBuildId = null;
    }

    activeBuildSkillOrder = activeBuild ? activeBuild.steps.map(item => item.skill) : [];

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "skill-build-toggle";
    toggle.textContent = (skillBuildPanelOpen ? "▾ " : "▸ ") + "💡 Podpowiedzi buildów" + (activeBuild ? " · " + activeBuild.name : "");
    toggle.onclick = toggleSkillBuildPanel;

    const toolsRow = document.createElement("div");
    toolsRow.className = "skill-build-tools-row";
    toolsRow.appendChild(toggle);

    const roleSelect = document.createElement("select");
    roleSelect.id = "skill-role-select";
    roleSelect.className = "skill-role-select";
    roleSelect.setAttribute("aria-label", "Filtr umiejętności");
    [{ id: "all", icon: "", label: "Wszystkie" }, ...Object.values(SKILL_ROLES)].forEach(role => {
        const option = document.createElement("option");
        option.value = role.id;
        option.textContent = "Filtr: " + (role.icon ? role.icon + " " : "") + role.label;
        roleSelect.appendChild(option);
    });
    roleSelect.value = skillRoleFilter;
    roleSelect.onchange = () => {
        skillRoleFilter = roleSelect.value;
        const list = document.getElementById("skills-list");

        if (list) {
            list.dataset.roleFilter = skillRoleFilter;
        }
    };
    toolsRow.appendChild(roleSelect);
    container.appendChild(toolsRow);

    if (!skillBuildPanelOpen) {
        return;
    }

    const intro = document.createElement("p");
    intro.className = "skill-build-intro";
    intro.textContent = "Gotowe pomysły na rozwój postaci. Nic nie kupuje się automatycznie: wybrany build tylko podświetla umiejętności w drzewkach i pokazuje kolejność.";
    container.appendChild(intro);

    const list = document.createElement("div");
    list.className = "skill-build-list";
    builds.forEach(build => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "skill-build-chip" + (build.id === activeSkillBuildId ? " is-active" : "");
        chip.textContent = build.icon + " " + build.name;
        chip.title = build.summary;
        chip.onclick = () => selectSkillBuild(build.id);
        list.appendChild(chip);
    });
    container.appendChild(list);

    if (!activeBuild) {
        return;
    }

    const detail = document.createElement("div");
    detail.className = "skill-build-detail";

    const summary = document.createElement("p");
    summary.className = "skill-build-summary";
    summary.textContent = activeBuild.summary;
    detail.appendChild(summary);

    const roles = document.createElement("p");
    roles.className = "skill-build-roles";
    roles.textContent = activeBuild.roles
        .map(id => SKILL_ROLES[id].icon + " " + SKILL_ROLES[id].label)
        .join(" · ");
    detail.appendChild(roles);

    const progress = getSkillBuildProgress(activeBuild, getSkillLevelsMap());
    const steps = document.createElement("ol");
    steps.className = "skill-build-steps";
    progress.steps.forEach(row => {
        const skill = skills[row.skill];
        if (!skill) {
            return;
        }
        const item = document.createElement("li");
        item.className = row.done ? "is-done" : (progress.nextStep === row ? "is-next" : "");
        const layer = getSkillLayer(skill);
        item.textContent =
            (row.done ? "✓ " : "") + skill.name + " " + Math.min(row.current, row.level) + "/" + row.level +
            " · " + layer.label + " · " + getTreeNameById(skill.tree) + (row.auto ? " · wymagane" : "");
        const available = getAvailableSkillTrees().some(tree => tree.id === skill.tree);
        if (available) {
            item.classList.add("is-link");
            item.onclick = () => setCurrentSkillTree(skill.tree);
        }
        steps.appendChild(item);
    });
    detail.appendChild(steps);

    const next = document.createElement("p");
    next.className = "skill-build-next";
    next.textContent = progress.nextStep
        ? "Następny krok: " + skills[progress.nextStep.skill].name + " do poziomu " + progress.nextStep.level + "."
        : "Build ukończony. Możesz dobrać kolejny.";
    detail.appendChild(next);

    container.appendChild(detail);
}

/* Panel planu jest widoczny tylko, gdy otwarta jest zakładka umiejętności bohatera. */
function syncSkillPlanPanelVisibility() {
    const panel = document.getElementById("skill-plan-panel");

    if (!panel) {
        return;
    }

    if (typeof isSkillPlanActive === "function" && !isSkillPlanActive()) {
        panel.remove();
        return;
    }

    const skillsPanel = document.querySelector('[data-hero-panel="skills"]');
    panel.hidden = !(skillsPanel && skillsPanel.offsetParent !== null);
}

setInterval(syncSkillPlanPanelVisibility, 400);

function renderSkillPlanPanel(skillsContainer) {
    let panel = document.getElementById("skill-plan-panel");

    if (typeof isSkillPlanActive !== "function" || !isSkillPlanActive()) {
        if (panel) {
            panel.remove();
        }
        return;
    }

    if (!panel) {
        panel = document.createElement("div");
        panel.id = "skill-plan-panel";
        panel.className = "skill-plan-panel";
    }

    /* Panel stoi na stałe nad dolnym paskiem gry (Czat/Log), więc nic go nie zasłania. */
    document.body.appendChild(panel);
    panel.replaceChildren();
    syncSkillPlanPanelVisibility();

    const summary = getSkillPlanSummary();

    const title = document.createElement("strong");
    title.className = "skill-plan-title";
    title.textContent = "Do zatwierdzenia: " + summary.points + " pkt" +
        (summary.gold > 0 ? " · " + summary.gold.toLocaleString("pl-PL") + " złota" : "");
    panel.appendChild(title);

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "skill-plan-toggle";
    toggle.textContent = panel.classList.contains("is-collapsed") ? "▲ Pokaż szczegóły" : "▼ Zwiń szczegóły";
    toggle.onclick = () => {
        panel.classList.toggle("is-collapsed");
        toggle.textContent = panel.classList.contains("is-collapsed") ? "▲ Pokaż szczegóły" : "▼ Zwiń szczegóły";
    };
    panel.appendChild(toggle);

    const actions = document.createElement("div");
    actions.className = "skill-plan-actions";
    [
        ["skill-plan-confirm", "✔ Zatwierdź", confirmSkillPlan],
        ["skill-plan-undo", "↶ Cofnij ostatni", undoLastSkillPlanStep],
        ["skill-plan-cancel", "✖ Wyczyść plan", () => cancelSkillPlan()]
    ].forEach(([cls, text, handler]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = cls;
        button.textContent = text;
        button.onclick = handler;
        actions.appendChild(button);
    });
    panel.appendChild(actions);

    const list = document.createElement("div");
    list.className = "skill-plan-items";
    summary.items.forEach(item => {
        const chip = document.createElement("span");
        chip.className = "skill-plan-item";
        chip.textContent = item.name + " " + item.from + " → " + item.to;
        list.appendChild(chip);
    });
    panel.appendChild(list);

    if (summary.changes.length > 0 || summary.spells.length > 0) {
        const changes = document.createElement("ul");
        changes.className = "skill-plan-changes";
        summary.changes.forEach(change => {
            const li = document.createElement("li");
            li.className = change.better ? "is-better" : "is-worse";
            li.textContent = change.label + ": " + change.before + " → " + change.after;
            changes.appendChild(li);
        });
        summary.spells.forEach(spell => {
            const li = document.createElement("li");
            li.className = "is-better is-spell";
            li.textContent = spell.name + " (poz. " + spell.from + " → " + spell.to + "): " +
                spell.before + " → " + spell.after;
            changes.appendChild(li);
        });
        panel.appendChild(changes);
    } else {
        const note = document.createElement("p");
        note.className = "skill-plan-note";
        note.textContent = "Te umiejętności nie zmieniają statystyk postaci bezpośrednio (np. czary i umiejętności aktywne).";
        panel.appendChild(note);
    }

}

let skillRoleFilter = "all";

function renderSkillRoleFilter(skillsContainer) {
    // Filtr ról jest teraz listą obok przycisku podpowiedzi buildów.
    const oldBar = document.getElementById("skill-role-filter");

    if (oldBar) {
        oldBar.remove();
    }

    const select = document.getElementById("skill-role-select");

    if (select) {
        select.value = skillRoleFilter;
    }

    skillsContainer.dataset.roleFilter = skillRoleFilter;
}

function renderSkills() {
    const tabsContainer =
        document.getElementById(
            "skill-tree-tabs"
        );

    const descriptionContainer =
        document.getElementById(
            "skill-tree-description"
        );

    const skillsContainer =
        document.getElementById(
            "skills-list"
        );

    const magicCategoryContainer =
        document.getElementById(
            "magic-category-tabs"
        );

    const pointsElement =
        document.getElementById(
            "skills-points-value"
        );

    if (
        !tabsContainer ||
        !descriptionContainer ||
        !skillsContainer
    ) {
        return;
    }

    if (pointsElement) {
        pointsElement.textContent =
            player.skillPoints || 0;
    }

    updateSkillsResetButton();
    updateSkillsCostInflationInfo();

    tabsContainer.innerHTML = "";
    skillsContainer.innerHTML = "";
    renderSkillRoleFilter(skillsContainer);
    skillsContainer.classList.remove(
        "warrior-tree-mode"
    );

    const availableSkillTrees =
        getAvailableSkillTrees();

    if (
        !availableSkillTrees.some(
            tree => {
                return (
                    tree.id ===
                    currentSkillTree
                );
            }
        )
    ) {
        currentSkillTree =
            availableSkillTrees[0]?.id ||
            "magic";
    }

    availableSkillTrees.forEach(tree => {
        const button =
            document.createElement("button");

        button.textContent = tree.name;

        if (tree.id === currentSkillTree) {
            button.classList.add("active");
        }

        button.onclick = () => {
            setCurrentSkillTree(tree.id);
        };

        tabsContainer.appendChild(button);
    });

    const selectedTree =
        availableSkillTrees.find(tree => {
            return (
                tree.id === currentSkillTree
            );
        });

    if (selectedTree) {
        descriptionContainer.innerHTML = `
            <strong>${selectedTree.name}</strong>
            <span>${selectedTree.description}</span>
        `;
    }

    const skillPlannedLevels =
        typeof getSkillPlannedLevels === "function"
            ? getSkillPlannedLevels()
            : {};

    renderSkillBuildHints(tabsContainer);

    renderSkillPlanPanel(skillsContainer);

    renderMagicCategoryTabs(
        magicCategoryContainer
    );

    const treeSkills =
        Object.values(skills).filter(skill => {
            if (skill.tree !== currentSkillTree) {
                return false;
            }


            if (
                currentSkillTree === "combat" &&
                !isCombatSkillVisible(skill)
            ) {
                return false;
            }

            return true;
        });

    if (treeSkills.length === 0) {
        skillsContainer.innerHTML = `
            <p class="skills-empty">
                Brak umiejętności w tym drzewku.
            </p>
        `;

        return;
    }
    let skillTargets = null;

    if (
        currentSkillTree ===
        "magic"
    ) {
        skillsContainer.classList.add(
            "warrior-tree-mode"
        );

        skillTargets =
            createMagicSkillTreeLayout(
                skillsContainer
            );
    } else if (
        currentSkillTree ===
        "exploration"
    ) {

        skillsContainer.classList.add(
            "warrior-tree-mode"
        );

        skillTargets =
            createExplorationSkillTreeLayout(
                skillsContainer
            );
    } else if (
        currentSkillTree ===
        "combat"
    ) {
        skillsContainer.classList.add(
            "warrior-tree-mode"
        );

        skillTargets =
            createCombatSkillTreeLayout(
                skillsContainer
            );

    } else if (
        currentSkillTree ===
        "crafting"
    ) {
        skillsContainer.classList.add(
            "warrior-tree-mode"
        );

        skillTargets =
            createCraftingSkillTreeLayout(
                skillsContainer
            );

    } else if (
        currentSkillTree ===
        "trade"
    ) {
        skillsContainer.classList.add(
            "warrior-tree-mode"
        );

        skillTargets =
            createTradeSkillTreeLayout(
                skillsContainer
            );

    } else if (
        currentSkillTree ===
        "warrior" ||
        currentSkillTree ===
        "hunter" ||
        currentSkillTree ===
        "mage" ||
        currentSkillTree ===
        "guardian" ||
        currentSkillTree ===
        "rogue"
    ) {
        skillsContainer.classList.add(
            "warrior-tree-mode"
        );

        skillTargets =
            currentSkillTree ===
                "hunter"
                ? createHunterSkillTreeLayout(
                    skillsContainer
                )
                : (
                    currentSkillTree ===
                        "mage"
                        ? createMageSkillTreeLayout(
                            skillsContainer
                        )
                        : (
                            currentSkillTree ===
                                "guardian"
                                ? createGuardianSkillTreeLayout(
                                    skillsContainer
                                )
                                : (
                                    currentSkillTree ===
                                        "rogue"
                                        ? createRogueSkillTreeLayout(
                                            skillsContainer
                                        )
                                        : createWarriorSkillTreeLayout(
                                            skillsContainer
                                        )
                                )
                        )
                );
    } else if (
        typeof currentSkillTree === "string" &&
        skillTrees.find(entry => entry.id === currentSkillTree)?.requiredClass &&
        /^(warrior|hunter|mage|guardian|rogue)_/.test(currentSkillTree)
    ) {
        skillsContainer.classList.add(
            "warrior-tree-mode"
        );

        skillTargets =
            createClassAbilityTreeLayout(
                skillsContainer,
                currentSkillTree
            );

        treeSkills.sort((first, second) => {
            return (
                (Number(first.requiredLevel) || 0) -
                (Number(second.requiredLevel) || 0)
            );
        });
    } else {
        skillsContainer.classList.remove(
            "warrior-tree-mode"
        );
    }

    treeSkills.forEach(skill => {
        const currentLevel =
            getSkillLevel(skill.id);

        const maxLevelReached =
            currentLevel >= skill.maxLevel;

        const levelRequirementMet =
            player.level >=
            skill.requiredLevel;

        const prerequisiteMet =
            isSkillPrerequisiteMet(skill);

        const classRequirementMet =
            isSkillClassRequirementMet(
                skill
            );
        const goldCost =
            typeof getSkillGoldCost ===
                "function"
                ? getSkillGoldCost(
                    skill.id,
                    currentLevel
                )
                : 0;

        const hasEnoughGold =
            (Number(player.gold) || 0) >=
            goldCost;
        const upgradeAvailable =
            canUpgradeSkill(skill.id);

        const div =
            document.createElement("div");

        div.className = "skill-card";

        if (
            !levelRequirementMet ||
            !prerequisiteMet ||
            !classRequirementMet
        ) {
            div.classList.add(
                "skill-locked"
            );
        }

        if (maxLevelReached) {
            div.classList.add(
                "skill-max-level"
            );
        }

        if (
            skill.maxLevel === 1 &&
            skill.costPerLevel > 1
        ) {
            div.classList.add(
                "skill-capstone"
            );
        }

        const isWarriorCapstone =
            typeof isWarriorCapstoneSkill ===
            "function" &&
            isWarriorCapstoneSkill(
                skill.id
            );

        const warriorCapstoneSelected =
            isWarriorCapstone &&
            isWarriorCapstoneSelected(
                skill.id
            );

        const isHunterCapstone =
            typeof isHunterCapstoneSkill ===
            "function" &&
            isHunterCapstoneSkill(
                skill.id
            );

        const hunterCapstoneSelected =
            isHunterCapstone &&
            isHunterCapstoneSelected(
                skill.id
            );

        const isMageCapstone =
            typeof isMageCapstoneSkill ===
            "function" &&
            isMageCapstoneSkill(
                skill.id
            );

        const mageCapstoneSelected =
            isMageCapstone &&
            isMageCapstoneSelected(
                skill.id
            );

        const isGuardianCapstone =
            typeof isGuardianCapstoneSkill ===
            "function" &&
            isGuardianCapstoneSkill(
                skill.id
            );

        const guardianCapstoneSelected =
            isGuardianCapstone &&
            isGuardianCapstoneSelected(
                skill.id
            );

        const isRogueCapstone =
            typeof isRogueCapstoneSkill ===
            "function" &&
            isRogueCapstoneSkill(
                skill.id
            );

        const rogueCapstoneSelected =
            isRogueCapstone &&
            isRogueCapstoneSelected(
                skill.id
            );

        const classCapstoneSelected =
            warriorCapstoneSelected ||
            hunterCapstoneSelected ||
            mageCapstoneSelected ||
            guardianCapstoneSelected ||
            rogueCapstoneSelected;

        const isCombatCapstone =
            typeof isCombatCapstoneSkill ===
            "function" &&
            isCombatCapstoneSkill(
                skill.id
            );

        const lockedCombatCapstoneId =
            typeof getLockedCombatCapstone ===
                "function"
                ? getLockedCombatCapstone()
                : null;

        const combatCapstoneSelected =
            isCombatCapstone &&
            lockedCombatCapstoneId ===
            skill.id;

        const combatCapstoneLocked =
            isCombatCapstone &&
            lockedCombatCapstoneId !==
            null &&
            lockedCombatCapstoneId !==
            skill.id;

        const isCraftingCapstone =
            typeof isCraftingCapstoneSkill ===
            "function" &&
            isCraftingCapstoneSkill(
                skill.id
            );

        const lockedCraftingCapstoneId =
            typeof getLockedCraftingCapstone ===
                "function"
                ? getLockedCraftingCapstone()
                : null;

        const craftingCapstoneSelected =
            isCraftingCapstone &&
            lockedCraftingCapstoneId ===
            skill.id;

        const craftingCapstoneLocked =
            isCraftingCapstone &&
            lockedCraftingCapstoneId !==
            null &&
            lockedCraftingCapstoneId !==
            skill.id;
        const isTradeCapstone =
            typeof isTradeCapstoneSkill ===
            "function" &&
            isTradeCapstoneSkill(
                skill.id
            );

        const lockedTradeCapstoneId =
            typeof getLockedTradeCapstone ===
                "function"
                ? getLockedTradeCapstone()
                : null;

        const tradeCapstoneSelected =
            isTradeCapstone &&
            lockedTradeCapstoneId ===
            skill.id;

        const tradeCapstoneLocked =
            isTradeCapstone &&
            lockedTradeCapstoneId !==
            null &&
            lockedTradeCapstoneId !==
            skill.id;

        if (
            classCapstoneSelected ||
            combatCapstoneSelected ||
            craftingCapstoneSelected ||
            tradeCapstoneSelected
        ) {
            div.classList.add(
                "warrior-capstone-selected"
            );
        }

        if (combatCapstoneLocked) {
            div.classList.add(
                "skill-locked",
                "combat-capstone-locked"
            );
        }
        if (craftingCapstoneLocked) {
            div.classList.add(
                "skill-locked",
                "crafting-capstone-locked"
            );
        }
        if (
            tradeCapstoneLocked
        ) {
            div.classList.add(
                "skill-locked",
                "trade-capstone-locked"
            );
        }

        div.dataset.branch =
            skill.branch || "general";

        if (skillTargets) {
            div.classList.add(
                "warrior-tree-node"
            );
        }

        const requirementText =
            getSkillRequirementText(skill);

        let buttonText =
            "Rozwiń";

        if (
            maxLevelReached
        ) {
            buttonText =
                (
                    isCombatCapstone ||
                    isCraftingCapstone ||
                    isTradeCapstone
                )
                    ? "Specjalizacja wybrana"
                    : "Maksymalny poziom";


        } else if (
            combatCapstoneLocked ||
            craftingCapstoneLocked ||
            tradeCapstoneLocked
        ) {
            buttonText =
                "Wybrano inną specjalizację";

        } else if (!levelRequirementMet) {
            buttonText =
                "Wymaga poziomu " +
                skill.requiredLevel;
        } else if (
            !classRequirementMet
        ) {
            buttonText =
                "Niewłaściwa klasa";
        } else if (!prerequisiteMet) {
            buttonText = "Zablokowana";
        } else if (
            (player.skillPoints || 0) <
            skill.costPerLevel
        ) {
            buttonText = "Brak punktów";
        } else if (!hasEnoughGold) {
            buttonText = "Brak złota";
        }

        const isSpell =
            skill.type === "active" &&
            (
                skill.spellType ===
                "offensive" ||
                skill.spellType ===
                "defensive"
            );

        const selectedSpellId =
            isSpell &&
                player.selectedSpells
                ? player.selectedSpells[
                skill.spellType
                ]
                : null;

        const spellSelected =
            selectedSpellId === skill.id;

        let selectButtonHtml = "";

        if (isSpell) {
            if (currentLevel <= 0) {
                selectButtonHtml = `
                    <button
                        class="spell-select-button"
                        disabled
                    >
                        Najpierw odblokuj czar
                    </button>
                `;
            } else {
                selectButtonHtml = `
                    <button
                        class="spell-select-button ${spellSelected
                        ? "selected"
                        : ""
                    }"
                        onclick="selectSpell('${skill.id}')"
                    >
                        ${spellSelected
                        ? "Wybrany — kliknij, aby usunąć"
                        : "Wybierz czar"
                    }
                    </button>
                `;
            }
        }

        let capstoneButtonHtml = "";

        if (
            isWarriorCapstone ||
            isHunterCapstone ||
            isMageCapstone ||
            isGuardianCapstone ||
            isRogueCapstone
        ) {
            const combatIsActive =
                player.isFighting === true ||
                (
                    typeof isFighting !==
                    "undefined" &&
                    isFighting === true
                );

            let capstoneButtonText =
                "Ustaw jako aktywną specjalizację";

            if (currentLevel <= 0) {
                capstoneButtonText =
                    "Najpierw odblokuj umiejętność";
            } else if (
                classCapstoneSelected
            ) {
                capstoneButtonText =
                    combatIsActive
                        ? "Aktywna specjalizacja"
                        : "Aktywna — kliknij, aby wyłączyć";
            } else if (combatIsActive) {
                capstoneButtonText =
                    "Zmień poza walką";
            }

            capstoneButtonHtml = `
                <button
                    class="warrior-capstone-button ${classCapstoneSelected
                    ? "selected"
                    : ""
                }"
                    onclick="${isHunterCapstone
                    ? "selectHunterCapstone"
                    : (
                        isMageCapstone
                            ? "selectMageCapstone"
                            : (
                                isGuardianCapstone
                                    ? "selectGuardianCapstone"
                                    : (
                                        isRogueCapstone
                                            ? "selectRogueCapstone"
                                            : "selectWarriorCapstone"
                                    )
                            )
                    )
                }('${skill.id}')"
                    ${currentLevel <= 0 ||
                    combatIsActive
                    ? "disabled"
                    : ""
                }
                >
                    ${capstoneButtonText}
                </button>
            `;
        }

        const layer = getSkillLayer(skill);
        const layerNote =
            layer.id === "final"
                ? (
                    isCombatCapstone ||
                    isCraftingCapstone ||
                    isTradeCapstone
                        ? " · trwały wybór"
                        : (
                            isWarriorCapstone ||
                            isHunterCapstone ||
                            isMageCapstone ||
                            isGuardianCapstone ||
                            isRogueCapstone
                                ? " · zmiana poza walką"
                                : ""
                        )
                )
                : "";
        div.classList.add("skill-layer-" + layer.id);

        const buildStepIndex =
            activeBuildSkillOrder.indexOf(skill.id);

        if (buildStepIndex >= 0) {
            div.classList.add("skill-recommended");
        }

        const rolesHtml =
            getSkillRoles(skill)
                .map(role => {
                    return `<span class="skill-role skill-role-${role.id}" title="${role.label}: ${role.hint}">${role.icon}<span class="skill-role-label"> ${role.label}</span></span>`;
                })
                .join("");

        div.dataset.roles = getSkillRoles(skill).map(role => role.id).join(" ");
        div.innerHTML = `
            <div class="skill-card-header">
                <div>
                    <span class="skill-type">
                        ${getSkillTypeName(
            skill.type
        )} · ${getSkillBranchName(
            skill.branch
        )}
                    </span>

                    <h4>${skill.name}</h4>
                </div>

                <div class="skill-level">
                    ${currentLevel}/${skill.maxLevel}
                </div>
            </div>

            <div class="skill-meta-row">
                <span class="skill-layer-chip skill-layer-chip-${layer.id}" title="${layer.hint}">${layer.label}${layerNote}</span>
                ${rolesHtml}
                ${buildStepIndex >= 0
                ? `<span class="skill-build-badge">Build: krok ${buildStepIndex + 1}</span>`
                : ""
            }
                ${(skillPlannedLevels[skill.id] || 0) > 0
                ? `<span class="skill-planned-badge">+${skillPlannedLevels[skill.id]} do zatwierdzenia</span>`
                : ""
            }
            </div>

            <p class="skill-description">
                ${skill.description}
            </p>

            ${getSpellDetailsHtml(skill)}

            ${getSignatureDetailHtml(skill, currentLevel)}

            <div class="skill-requirements">
                <span>
                    Poziom bohatera:
                    ${skill.requiredLevel}
                </span>

<span>
    Koszt:
    ${skill.costPerLevel} pkt
    ${goldCost > 0
                ? ` · <strong class="${hasEnoughGold
                    ? "skill-gold-cost"
                    : "skill-gold-cost skill-gold-cost-missing"
                }">${goldCost} złota</strong>`
                : ""
            }
</span>

                ${requirementText
                ? `<span>${requirementText}</span>`
                : ""
            }
            </div>

            <button
                class="skill-upgrade-button"
                onclick="planSkillUpgrade('${skill.id}')"
                ${upgradeAvailable
                ? ""
                : "disabled"
            }
            >
                ${buttonText}
            </button>

            ${selectButtonHtml}

            ${capstoneButtonHtml}
        `;

        /*
         * Widok z ikonami: ikona węzła, znacznik możliwości ulepszenia
         * i dymek z opisem. Szczegóły otwiera okno po kliknięciu.
         */
        const iconElement = document.createElement("div");
        iconElement.className = "skill-node-icon";
        iconElement.textContent = getSkillNodeIcon(skill);
        div.insertBefore(iconElement, div.firstChild);

        if (upgradeAvailable) {
            div.classList.add("skill-can-upgrade");
        }

        if ((skillPlannedLevels[skill.id] || 0) > 0) {
            div.classList.add("skill-planned");
        }

        div.title =
            skill.name +
            " [" + layer.label + (formatSkillRoles(skill) ? " · " + formatSkillRoles(skill) : "") + "]" +
            " — " + (skill.description || "");

        const targetContainer =
            skillTargets?.[
            skill.__layoutColumn || skill.branch
            ] ||
            skillsContainer;

        targetContainer.appendChild(
            div
        );
    });
}

function getUnlockedSpellsByType(spellType) {
    if (typeof skills === "undefined") {
        return [];
    }

    return Object.values(skills).filter(skill => {
        return (
            skill.type === "active" &&
            skill.spellType === spellType &&
            getSkillLevel(skill.id) > 0
        );
    });
}

/*
 * Księga czarów (ekran polowania): wszystkie czary klasy z opisem, kosztem many,
 * odnowieniem i przewidywanymi obrażeniami oraz wyborem czaru do slotu.
 */
function closeSpellBook() {
    const overlay = document.getElementById("spellbook-overlay");

    if (overlay) {
        overlay.remove();
    }
}

function getSpellBookSpells() {
    if (typeof skills === "undefined") {
        return [];
    }

    return Object.values(skills).filter(skill => {
        return (
            skill.type === "active" &&
            (skill.spellType === "offensive" || skill.spellType === "defensive") &&
            (!skill.requiredClass || skill.requiredClass === player.classId)
        );
    });
}

function selectSpellFromBook(spellId) {
    if (typeof selectSpell === "function") {
        selectSpell(spellId);
    }

    openSpellBook();
}

function openSpellBook() {
    closeSpellBook();

    const spells = getSpellBookSpells();
    const inCombat =
        player.isFighting === true ||
        (typeof isFighting !== "undefined" && isFighting === true);
    const escape = text => String(text).replace(/[&<>"]/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
    }[ch]));

    const overlay = document.createElement("div");
    overlay.id = "spellbook-overlay";
    overlay.className = "spellbook-overlay";

    const sections = [
        { type: "offensive", title: "🔥 Czary ofensywne" },
        { type: "defensive", title: "🛡️ Czary ochronne" }
    ].map(group => {
        const list = spells
            .filter(spell => spell.spellType === group.type)
            .sort((a, b) => a.requiredLevel - b.requiredLevel);

        if (list.length === 0) {
            return "";
        }

        const selectedId =
            player.selectedSpells && player.selectedSpells[group.type];

        const cards = list.map(spell => {
            const level = getSkillLevel(spell.id);
            const unlocked = level > 0;
            const selected = selectedId === spell.id;
            const button = unlocked
                ? `<button type="button" class="spellbook-select"
                        onclick="selectSpellFromBook('${spell.id}')"
                        ${inCombat ? "disabled" : ""}>
                        ${selected ? "✔ Wybrany (kliknij, by zdjąć)" : "Wybierz"}
                   </button>`
                : `<span class="spellbook-locked">🔒 Nieodblokowany (poziom bohatera ${spell.requiredLevel})</span>`;

            return `
                <article class="spellbook-spell${selected ? " selected" : ""}${unlocked ? "" : " locked"}">
                    <header>
                        <strong>${escape(spell.name)}</strong>
                        <span>${unlocked ? "poz. " + level + "/" + spell.maxLevel : "poz. 0/" + spell.maxLevel}</span>
                    </header>
                    <p>${escape(spell.description || "")}</p>
                    ${getSpellDetailsHtml(spell)}
                    ${button}
                </article>
            `;
        }).join("");

        return `<section class="spellbook-group"><h3>${group.title}</h3>${cards}</section>`;
    }).join("");

    overlay.innerHTML = `
        <div class="spellbook" role="dialog" aria-modal="true" aria-label="Księga czarów">
            <div class="spellbook-head">
                <h2>📖 Księga czarów</h2>
                <button type="button" class="spellbook-close" onclick="closeSpellBook()">Zamknij</button>
            </div>
            ${inCombat ? '<p class="spellbook-note">Czary można zmieniać tylko poza walką.</p>' : ""}
            <p class="spellbook-note">Obrażenia są liczone z twoich obecnych statystyk (obrażenia magiczne, premie z umiejętności i mikstur) i mogą się różnić o premie jednorazowe, np. echo maga.</p>
            ${sections || "<p>Ta klasa nie ma jeszcze czarów.</p>"}
        </div>
    `;

    overlay.addEventListener("click", event => {
        if (event.target === overlay) {
            closeSpellBook();
        }
    });

    document.body.appendChild(overlay);
}

function changeCombatSpell(spellType, spellId) {
    if (
        spellType !== "offensive" &&
        spellType !== "defensive"
    ) {
        console.warn(
            "Nieznany typ czaru:",
            spellType
        );

        return;
    }

    const combatIsActive =
        player.isFighting === true ||
        (
            typeof isFighting !==
            "undefined" &&
            isFighting === true
        );

    if (combatIsActive) {
        if (
            typeof showNotification ===
            "function"
        ) {
            showNotification(
                "Czary można zmieniać tylko poza walką.",
                "error"
            );
        }

        renderCombatSpellSlots();
        return;
    }

    if (!player.selectedSpells) {
        player.selectedSpells = {
            offensive: null,
            defensive: null
        };
    }

    if (!spellId) {
        player.selectedSpells[spellType] = null;

        if (typeof showNotification === "function") {
            showNotification(
                spellType === "offensive"
                    ? "Usunięto czar ofensywny."
                    : "Usunięto czar defensywny.",
                "success"
            );
        }

        saveGame();
        render();

        return;
    }

    const spell = skills[spellId];

    if (!spell) {
        console.warn(
            "Nie znaleziono czaru:",
            spellId
        );

        return;
    }

    if (spell.type !== "active") {
        console.warn(
            "Wybrana umiejętność nie jest czarem:",
            spellId
        );

        return;
    }

    if (spell.spellType !== spellType) {
        console.warn(
            "Czar nie pasuje do wybranego slotu:",
            spellId
        );

        return;
    }

    if (getSkillLevel(spellId) <= 0) {
        if (typeof showNotification === "function") {
            showNotification(
                "Najpierw odblokuj ten czar.",
                "error"
            );
        }

        renderCombatSpellSlots();
        return;
    }

    player.selectedSpells[spellType] = spellId;

    if (typeof showNotification === "function") {
        showNotification(
            `Wybrano czar: ${spell.name}.`,
            "success"
        );
    }

    saveGame();
    render();
}

function getCombatSpellCooldownText(spell) {
    if (!spell) {
        return "Gotowy";
    }

    if (
        typeof getSpellCooldownRemaining !==
        "function"
    ) {
        return "Gotowy";
    }

    const remainingMilliseconds =
        getSpellCooldownRemaining(spell.id);

    if (remainingMilliseconds <= 0) {
        return "Gotowy";
    }

    const remainingSeconds =
        remainingMilliseconds / 1000;

    return (
        "CD: " +
        remainingSeconds.toFixed(1) +
        " s"
    );
}

function populateCombatSpellSelect(
    selectElement,
    spellType
) {
    if (!selectElement) {
        return;
    }

    const selectedSpellId =
        player.selectedSpells &&
            player.selectedSpells[spellType]
            ? player.selectedSpells[spellType]
            : "";

    const unlockedSpells =
        getUnlockedSpellsByType(spellType);

    selectElement.innerHTML = "";

    const emptyOption =
        document.createElement("option");

    emptyOption.value = "";
    emptyOption.textContent = "Brak czaru";

    selectElement.appendChild(emptyOption);

    unlockedSpells.forEach(spell => {
        const option =
            document.createElement("option");

        option.value = spell.id;

        option.textContent =
            spell.name +
            " — poziom " +
            getSkillLevel(spell.id);

        selectElement.appendChild(option);
    });

    const selectedSpellExists =
        unlockedSpells.some(spell => {
            return spell.id === selectedSpellId;
        });

    if (selectedSpellExists) {
        selectElement.value =
            selectedSpellId;
    } else {
        selectElement.value = "";

        if (
            player.selectedSpells &&
            selectedSpellId
        ) {
            player.selectedSpells[spellType] =
                null;
        }
    }
}

function renderCombatSpellSlot(spellType) {
    const selectElement =
        document.getElementById(
            spellType + "-spell-select"
        );

    const nameElement =
        document.getElementById(
            spellType + "-spell-name"
        );

    const manaElement =
        document.getElementById(
            spellType + "-spell-mana"
        );

    const cooldownElement =
        document.getElementById(
            spellType + "-spell-cooldown"
        );

    const slotElement =
        document.getElementById(
            spellType + "-spell-slot"
        );

    if (
        !selectElement ||
        !nameElement ||
        !manaElement ||
        !cooldownElement ||
        !slotElement
    ) {
        return;
    }

    populateCombatSpellSelect(
        selectElement,
        spellType
    );

    selectElement.disabled =
        player.isFighting === true ||
        (
            typeof isFighting !==
            "undefined" &&
            isFighting === true
        );

    const selectedSpell =
        typeof getSelectedSpell === "function"
            ? getSelectedSpell(spellType)
            : null;

    slotElement.classList.remove(
        "spell-ready",
        "spell-cooldown",
        "spell-no-mana",
        "spell-empty"
    );

    if (!selectedSpell) {
        nameElement.textContent =
            "Brak czaru";

        manaElement.textContent =
            "Mana: —";

        cooldownElement.textContent =
            "Nie wybrano";

        slotElement.classList.add(
            "spell-empty"
        );

        return;
    }

    const manaCost =
        typeof getSpellManaCost === "function"
            ? getSpellManaCost(selectedSpell)
            : 0;

    const cooldownRemaining =
        typeof getSpellCooldownRemaining ===
            "function"
            ? getSpellCooldownRemaining(
                selectedSpell.id
            )
            : 0;

    nameElement.textContent =
        selectedSpell.name;

    manaElement.textContent =
        "Mana: " + manaCost;

    cooldownElement.textContent =
        getCombatSpellCooldownText(
            selectedSpell
        );

    if (player.mana < manaCost) {
        slotElement.classList.add(
            "spell-no-mana"
        );

        cooldownElement.textContent =
            "Brak many";
    } else if (cooldownRemaining > 0) {
        slotElement.classList.add(
            "spell-cooldown"
        );
    } else {
        slotElement.classList.add(
            "spell-ready"
        );
    }
}

function renderCombatSpellSlots() {
    renderCombatSpellSlot("offensive");
    renderCombatSpellSlot("defensive");
}

/*
 * Telefon: węzły drzewka są zwarte (nazwa, poziom, wymagania),
 * a pełne szczegóły z przyciskiem ulepszenia pokazuje wysuwany panel
 * po dotknięciu węzła. Na szerokich ekranach nic się nie zmienia.
 */
(function () {
    const MOBILE_QUERY = "(max-width: 700px)";

    function closeSkillSheet() {
        const overlay = document.getElementById("skill-sheet-overlay");

        if (overlay) {
            overlay.remove();
        }
    }

    function openSkillSheet(node) {
        closeSkillSheet();

        const overlay = document.createElement("div");
        overlay.id = "skill-sheet-overlay";
        overlay.className = "skill-sheet-overlay";

        const sheet = document.createElement("div");
        sheet.className = "skill-sheet";
        sheet.setAttribute("role", "dialog");
        sheet.setAttribute("aria-modal", "true");

        const card = node.cloneNode(true);
        card.classList.remove("warrior-tree-node");
        card.classList.add("skill-sheet-card");

        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.className = "skill-sheet-close";
        closeButton.textContent = "Zamknij";

        sheet.appendChild(card);
        sheet.appendChild(closeButton);
        overlay.appendChild(sheet);
        document.body.appendChild(overlay);

        overlay.addEventListener("click", function (event) {
            if (
                event.target === overlay ||
                event.target.closest(".skill-sheet-close")
            ) {
                closeSkillSheet();
                return;
            }

            // Po ulepszeniu drzewko odrysowuje się samo,
            // więc kopia w panelu byłaby nieaktualna.
            if (event.target.closest("button")) {
                setTimeout(closeSkillSheet, 0);
            }
        });
    }

    document.addEventListener("click", function (event) {
        const node = event.target.closest(
            ".warrior-tree-layout .warrior-tree-node"
        );

        if (!node) {
            return;
        }

        const iconView = Boolean(
            node.closest(".skills-panel.skills-compact")
        );

        if (!window.matchMedia(MOBILE_QUERY).matches && !iconView) {
            return;
        }

        if (event.target.closest("button, a, select")) {
            return;
        }

        event.preventDefault();
        openSkillSheet(node);
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closeSkillSheet();
        }
    });
})();

/*
 * Przełącznik widoku drzewek: ikony (domyślny) / pełny.
 */
function isSkillsCompactView() {
    try {
        return localStorage.getItem("idler_skills_compact") !== "0";
    } catch (error) {
        return true;
    }
}

function applySkillsCompactView() {
    const compact = isSkillsCompactView();
    const panel = document.querySelector(".skills-panel");

    if (panel) {
        panel.classList.toggle("skills-compact", compact);
    }

    const button = document.getElementById("skills-compact-toggle");

    if (button) {
        button.textContent = compact
            ? "Widok: ikony"
            : "Widok: pełny";
    }
}

function toggleSkillsCompactView() {
    try {
        localStorage.setItem(
            "idler_skills_compact",
            isSkillsCompactView() ? "0" : "1"
        );
    } catch (error) {
        /* brak dostępu do localStorage - widok zostaje bez zmian */
    }

    applySkillsCompactView();
}

(function initSkillsCompactToggle() {
    function init() {
        const info = document.querySelector(".skills-points-info");

        if (info && !document.getElementById("skills-compact-toggle")) {
            const button = document.createElement("button");

            button.type = "button";
            button.id = "skills-compact-toggle";
            button.className = "skills-reset-button";
            button.addEventListener("click", toggleSkillsCompactView);
            info.appendChild(button);
        }

        applySkillsCompactView();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();

/* Własne ikony w głównych drzewkach, żeby sąsiednie węzły się nie powtarzały. */
const SKILL_NODE_ICONS = {
    war_momentum: "🌀",
    war_blade_drill: "🔪",
    war_brutal_force: "💪",
    war_blade_master: "🗡️",
    war_crushing_blows: "🔨",
    war_art_fury: "😤",
    war_war_chief: "👑",
    war_offense_mastery: "🏆",
    war_thick_hide: "🐂",
    war_unbroken_body: "🫀",
    war_guard_stance: "🚧",
    war_steel_resolve: "⚓",
    war_defense_mastery: "🏰",
    ber_war_call: "📣",
    ber_pain_tolerance: "🩹",
    ber_unstoppable: "🦏",
    ber_blood_rage: "🔥",
    sl_hardened: "⚒️",
    sl_veteran: "🎖️",
    sl_armor_mastery: "⚙️",
    sl_finisher: "☠️",
    sl_monster_hunter: "🐉",
    sl_heavy_blows: "💪",
    power_strike: "💥",
    battle_momentum: "🌀",
    deep_wounds: "🔪",
    hemorrhage: "💉",
    second_wind: "🌬️",
    hun_hunt_power: "💪",
    hun_offense_mastery: "🏆",
    hun_true_shot: "🌠",
    hun_arrow_master: "👑",
    hun_deadly_range: "🔭",
    hun_vigilance: "👁️",
    hun_survival_instinct: "🏕️",
    hun_tracker_stamina: "🐾",
    hun_forest_spirit: "🦌",
    hun_defense_mastery: "🌟",
    hunter_training: "🎓",
    sniper: "🔭",
    arrow_storm: "🌧️",
    tracker: "🐾",
    double_shot: "✌️",
    arc_keen_sight: "👁️",
    arc_wind_walker: "🌪️",
    cro_precision: "🎯",
    cro_steady_aim: "⚖️",
    xb_heavy_bolt: "🔨",
    elemental_echo: "🌊",
    overload: "💢",
    mana_overflow: "⛲",
    mage_training: "🎓",
    protective_magic: "🧿",
    mag_spell_power: "💪",
    mag_storm_mind: "⛈️",
    mag_arcane_resonance: "🔔",
    mag_offense_mastery: "🏆",
    mag_thrifty_flow: "🪙",
    mag_mana_reservoir: "🏺",
    mag_mana_depth: "🌊",
    mag_defense_mastery: "🌟",
    mag_protective_sigils: "🧿",
    mag_arcane_skin: "🐚",
    wlk_soul_drain: "💀",
    wlk_soul_flame: "🕯️",
    dru_thorn_mastery: "👑",
    dru_wild_power: "🐻",
    guardian_training: "🎓",
    reinforced_armor: "🦺",
    spiked_bulwark: "🌵",
    unyielding: "⚓",
    guardian_vitality: "❤️",
    battle_recovery: "🩹",
    vengeful_force: "💢",
    fortress: "🏰",
    grd_blow_weight: "⚖️",
    grd_heavy_hand: "✊",
    grd_law_executor: "📕",
    grd_offense_mastery: "🏆",
    grd_guard_wrath: "💢",
    grd_iron_fortress: "🏰",
    grd_unbroken_wall: "🧱",
    grd_unshaken: "⚓",
    grd_defense_mastery: "🌟",
    grd_reinforced_plating: "🦺",
    bas_steel_fist: "✊",
    bas_shield_force: "💪",
    bas_crushing_shield: "🔨",
    bas_resolute: "⚓",
    bas_last_stand: "🚩",
    bas_wall_plating: "🦺",
    lgt_mercy: "🕊️",
    rog_offense_mastery: "🏆",
    rog_shadow_arts: "🌘",
    rog_defense_mastery: "🌟",
    rog_surprise_strike: "❗",
    rog_skilled_blade: "🔪",
    rog_master_dodge: "🌀",
    rog_shadow_motion: "👤",
    rog_rogue_luck: "🍀",
    rogue_training: "🎓",
    executioner: "🪓",
    shadowstep: "👣",
    blade_dance: "💃",
    poisoned_blade: "🧪",
    fatal_precision: "💀",
    poi_sharp_venom: "🦂",
    ass_silent_blade: "🤫",
    keen_eye: "👁️",
    treasure_hunter: "🎁",
    rarity_expert: "💎",
    lucky_find: "🍀",
    enduring_traveler: "❤️",
    swift_return: "💨",
    unyielding_explorer: "🧭",
    sword_mastery: "⚔️",
    sharpened_edge: "🔪",
    blade_rhythm: "⚡",
    slashing_capstone: "🗡️",
    crushing_force: "💪",
    heavy_swing: "🔨",
    blunt_capstone: "💥",
    ranged_mastery: "🏹",
    magic_weapon_mastery: "🪄",
    arcane_conduit: "🔗",
    wand_capstone: "🎇",
    staff_capstone: "🔱",
    mana_resonance: "🔮",
    crafting_fundamentals: "⚒️",
    efficient_workshop: "⏱️",
    batch_production: "📦",
    automated_line: "⚙️",
    crafting_mass_production_capstone: "🏭",
    efficient_forging: "🪙",
    material_recovery: "♻️",
    complete_recovery: "🔄",
    crafting_lossless_workshop_capstone: "🧰",
    crafting_practice: "📘",
    quality_control: "🔍",
    perfect_batch: "⭐",
    crafting_masterpiece_capstone: "🏆",
    trade_fundamentals: "💰",
    discount_purchases: "🏷️",
    bulk_purchasing: "🛒",
    merchant_refund: "💸",
    bargaining: "🤝",
    expert_appraisal: "⚖️",
    hot_merchandise: "🔥",
    merchant_reputation: "🎖️",
    experienced_contractor: "📜",
    timely_completion_bonus: "⏳",
    trade_purchase_capstone: "🏦",
    trade_selling_capstone: "👑",
    trade_orders_capstone: "🖋️",
    mana_shield: "💠",
    protection_mastery: "🏵️",
    rapid_draw: "⏩",
    heavy_bolt: "🔩",
    bow_capstone: "🌪️",
    crossbow_capstone: "🏰",
    hun_clear_shot: "💫",
    hun_archer_drill: "🎓",
    hun_steady_hand: "✋",
    mag_barrier_runes: "🪬",
    dr_thorn_bark: "🪵",
    grd_bracing: "🦶",
    grd_stand_firm: "🗿",
    grd_justice_hammer: "🏛️",
    grd_faith_shield: "🙏",
    bas_final_bulwark: "🗼",
    rog_fatal_precision: "💀",
    rog_dark_veil: "🌑",
    rog_knife_master: "🥷",
    ass_vital_points: "🫀",
    ass_shadow_dodge: "🌘",
};

/*
 * Ikona węzła drzewka - dobierana po słowach w nazwie, a gdy nic nie pasuje,
 * po drzewku, do którego należy umiejętność.
 */
function getSkillNodeIcon(skill) {
    if (SKILL_NODE_ICONS[skill.id]) {
        return SKILL_NODE_ICONS[skill.id];
    }

    const dataIcon =
        typeof getSkillIconFromData === "function"
            ? getSkillIconFromData(skill)
            : skill.icon;

    if (dataIcon) {
        return dataIcon;
    }

    const name = String(skill.name || "").toLowerCase();

    const rules = [
        [/trucizn|jad/, "☠️"],
        [/krwaw|krwi|rzeź|szał/, "🩸"],
        [/hart|tarcz|pancerz|okrzyk|bastion|obron|ochron|osłon|niezłom/, "🛡️"],
        [/odwet|kontr|riposta/, "↩️"],
        [/łuk|strzał|grad|salw/, "🏹"],
        [/kusz|celn|precyz|krytycz/, "🎯"],
        [/ogni|płomie|żar|pożog/, "🔥"],
        [/lód|lodow|mróz|szron/, "❄️"],
        [/piorun|błysk|burz|elektr/, "⚡"],
        [/mana|arkan|magi|czar|zaklę|przepływ|sigil|rune|runy|żywioł|burz/, "🔮"],
        [/lecz|regener|życi|wytrzyma|witaln/, "❤️"],
        [/cień|zabój|skrytobój|sztylet|ostrze/, "🗡️"],
        [/szybk|zwinn|unik|sprint|powrót/, "💨"],
        [/łup|skarb|znalezis|rzadko/, "🎁"],
        [/zbier|zbior|zielar|ziół/, "🌿"],
        [/kopa|górn|rud|kamień/, "⛏️"],
        [/ryb|łow|wędk/, "🎣"],
        [/alchem|mikstur|eliksir/, "⚗️"],
        [/gotow|kuchn|jedzen/, "🍲"],
        [/handl|\bcen|sprzed|kupuj|kupn|targ|złot/, "💰"],
        [/kuźn|rzemi|wytwarz|kowal|ulepsz/, "⚒️"],
        [/podróż|odkryw|wędrow|zwiad/, "🧭"],
        [/wojn|walk|miecz|sieczn|obuch|bro[ńn]/, "⚔️"],
        [/oko |oko$|czujn|instynkt|zmysł/, "👁️"],
        [/szczęś|fortun/, "🍀"],
        [/moc |siła|siły|ciężk|młot|druzgoc|brutal|waga/, "💪"],
        [/skór|ciał|płyt|cytadel|mur|forteca|gruba/, "🧱"],
        [/mistrz|mistrzost|adept/, "👑"],
    ];

    for (const [pattern, icon] of rules) {
        if (pattern.test(name)) {
            return icon;
        }
    }

    const treeIcons = {
        magic: "🔮",
        exploration: "🧭",
        combat: "⚔️",
        warrior: "🩸",
        hunter: "🏹",
        mage: "🧙",
        guardian: "🛡️",
        rogue: "🗡️",
        crafting: "⚒️",
        trade: "💰",
    };

    return treeIcons[skill.tree] || "✨";
}

/*
 * Informacja o podwyżce kosztu złota za wydane punkty umiejętności.
 */
function updateSkillsCostInflationInfo() {
    const summary = document.querySelector(".skills-points-summary");

    if (!summary || typeof getSkillGoldCostIncreasePercent !== "function") {
        return;
    }

    let info = document.getElementById("skills-cost-inflation");

    if (!info) {
        info = document.createElement("div");
        info.id = "skills-cost-inflation";
        info.className = "skills-cost-inflation";
        summary.insertAdjacentElement("afterend", info);
    }

    const percent = getSkillGoldCostIncreasePercent();

    info.textContent =
        "Koszt złota: +" + percent + "% (każdy wydany punkt: +" +
        Math.round(SKILL_GOLD_COST_INCREASE_PER_SPENT_POINT * 100) + "%)";
    info.title =
        "Każdy wydany punkt umiejętności podnosi koszt złota kolejnych ulepszeń. Reset umiejętności zeruje podwyżkę.";
}


/*
 * Linia z policzoną wartością umiejętności sygnaturowej:
 * "Teraz: +3% ..." oraz "Następny poziom: +4,5% ...".
 */
function getSignatureDetailHtml(skill, currentLevel) {
    if (!skill.signatureKey || typeof formatSignatureDetail !== "function") {
        return "";
    }

    const perLevel = Object.values(skill.effect || {})[0] || 0;
    const now = currentLevel > 0
        ? formatSignatureDetail(skill.signatureKey, perLevel, currentLevel)
        : "";
    const next = currentLevel < skill.maxLevel
        ? formatSignatureDetail(skill.signatureKey, perLevel, currentLevel + 1)
        : "";

    return `
        <p class="skill-signature-detail">
            ${now ? `<span><strong>Teraz:</strong> ${now}</span>` : ""}
            ${next ? `<span><strong>${currentLevel > 0 ? "Następny poziom" : "Poziom 1"}:</strong> ${next}</span>` : ""}
        </p>
    `;
}

// Odświeżenie drzewka (np. po ulepszeniu) nie przewija strony na górę.
(function () {
    const originalRenderSkills = renderSkills;

    renderSkills = function () {
        const scrollY = window.scrollY;
        const result = originalRenderSkills.apply(this, arguments);

        if (window.scrollY !== scrollY) {
            window.scrollTo(0, scrollY);
        }

        return result;
    };
})();
