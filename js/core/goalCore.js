/*
 * "Następny cel" gracza: z gotowego zrzutu stanu (snapshot) wybiera JEDEN
 * najbardziej sensowny cel. Czysta logika – bez dostępu do `player` i DOM,
 * testowana samym Node (tests/goalCore.test.js).
 *
 * Kolejność ważności:
 *  1. wybór klasy, 2. wybór podklasy, 3. wejście do lochu (mamy klucz),
 *  4. przejście do nowszej lokacji (stara jest już karana),
 *  5. nierozdane punkty, 6. zdobycie klucza do lochu, 7. kolejna lokacja,
 *  8. dokończenie zestawu ekwipunku.
 *
 * snapshot = {
 *   level, exp, expToNextLevel,
 *   classId, classUnlockLevel, subclassId, subclassUnlockLevel,
 *   attributePoints, skillPoints,
 *   currentLocationId, currentLocationPenaltyPercent,
 *   locations: [{ id, name, requiredLevel }],
 *   dungeons:  [{ id, name, icon, recommendedLevel, locationId, bossName, hasKey, completed }],
 *   sets:      [{ id, name, icon, owned, total, missingNames: [] }]
 * }
 *
 * cel = { id, type, icon, title, detail, progress (0..1 lub null), action }
 * action = { kind: "heroTab", tab } | { kind: "screen", screen }
 */
(function (root) {
    const POINTS_ATTRIBUTE_THRESHOLD = 5;
    const POINTS_SKILL_THRESHOLD = 2;

    const num = (value, fallback = 0) => (Number.isFinite(Number(value)) ? Number(value) : fallback);
    const clamp01 = (value) => Math.max(0, Math.min(1, value));

    function sortedLocations(snapshot) {
        return (snapshot.locations || [])
            .map((location) => ({ ...location, requiredLevel: Math.max(1, num(location.requiredLevel, 1)) }))
            .sort((a, b) => a.requiredLevel - b.requiredLevel);
    }

    function findLocation(snapshot, id) {
        return (snapshot.locations || []).find((location) => location.id === id) || null;
    }

    function classGoal(snapshot) {
        if (snapshot.classId || num(snapshot.level) < num(snapshot.classUnlockLevel, Infinity)) {
            return null;
        }

        return {
            id: "choose-class",
            type: "class",
            icon: "🎓",
            title: "Wybierz klasę postaci",
            detail: "Klasa daje premie i odblokowuje drzewko umiejętności.",
            progress: null,
            action: { kind: "heroTab", tab: "attributes" }
        };
    }

    function subclassGoal(snapshot) {
        if (
            !snapshot.classId ||
            snapshot.subclassId ||
            num(snapshot.level) < num(snapshot.subclassUnlockLevel, Infinity)
        ) {
            return null;
        }

        return {
            id: "choose-subclass",
            type: "subclass",
            icon: "🔱",
            title: "Wybierz podklasę (specjalizację)",
            detail: "Pierwszy wybór jest darmowy i daje 10 nowych umiejętności.",
            progress: null,
            action: { kind: "heroTab", tab: "attributes" }
        };
    }

    function availableDungeons(snapshot) {
        return (snapshot.dungeons || [])
            .filter((dungeon) => dungeon.completed !== true)
            .sort((a, b) => num(a.recommendedLevel) - num(b.recommendedLevel));
    }

    function dungeonEnterGoal(snapshot) {
        const dungeon = availableDungeons(snapshot).find(
            (d) => d.hasKey === true && num(snapshot.level) >= num(d.recommendedLevel)
        );

        if (!dungeon) {
            return null;
        }

        return {
            id: "enter-dungeon:" + dungeon.id,
            type: "dungeon",
            icon: dungeon.icon || "🗝️",
            title: "Wejdź do lochu: " + dungeon.name,
            detail: "Masz klucz. Zalecany poziom: " + num(dungeon.recommendedLevel) + ".",
            progress: null,
            action: { kind: "screen", screen: "screen-dungeons" }
        };
    }

    function moveLocationGoal(snapshot) {
        const level = num(snapshot.level);
        const unlocked = sortedLocations(snapshot).filter((location) => location.requiredLevel <= level);
        const newest = unlocked[unlocked.length - 1];

        if (!newest || newest.id === snapshot.currentLocationId) {
            return null;
        }

        const penalty = num(snapshot.currentLocationPenaltyPercent);

        if (penalty <= 0) {
            return null;
        }

        return {
            id: "move-location:" + newest.id,
            type: "location",
            icon: "🗺️",
            title: "Przejdź do: " + newest.name,
            detail: "Obecna lokacja daje już o " + Math.round(penalty) + "% mniej złota i EXP.",
            progress: null,
            action: { kind: "screen", screen: "screen-hunting" }
        };
    }

    function pointsGoal(snapshot) {
        const attributePoints = Math.max(0, num(snapshot.attributePoints));
        const skillPoints = Math.max(0, num(snapshot.skillPoints));
        const attributesWaiting = attributePoints >= POINTS_ATTRIBUTE_THRESHOLD;
        const skillsWaiting = skillPoints >= POINTS_SKILL_THRESHOLD;

        if (!attributesWaiting && !skillsWaiting) {
            return null;
        }

        const parts = [];

        if (attributesWaiting) parts.push(attributePoints + " pkt atrybutów");
        if (skillsWaiting) parts.push(skillPoints + " pkt umiejętności");

        return {
            id: "spend-points",
            type: "points",
            icon: "✨",
            title: "Wydaj punkty",
            detail: "Czeka: " + parts.join(" i ") + ".",
            progress: null,
            action: { kind: "heroTab", tab: attributesWaiting ? "attributes" : "skills" }
        };
    }

    function dungeonKeyGoal(snapshot) {
        const level = num(snapshot.level);
        const dungeon = availableDungeons(snapshot).find((d) => {
            const location = findLocation(snapshot, d.locationId);
            return d.hasKey !== true && location && level >= Math.max(1, num(location.requiredLevel, 1));
        });

        if (!dungeon) {
            return null;
        }

        const location = findLocation(snapshot, dungeon.locationId);

        return {
            id: "get-key:" + dungeon.id,
            type: "dungeonKey",
            icon: dungeon.icon || "🗝️",
            title: "Zdobądź klucz: " + dungeon.name,
            detail: "Pokonaj bossa „" + (dungeon.bossName || "lokacji") + "” w lokacji " + (location?.name || "") + ".",
            progress: null,
            action: { kind: "screen", screen: "screen-hunting" }
        };
    }

    function nextLocationGoal(snapshot) {
        const level = num(snapshot.level);
        const next = sortedLocations(snapshot).find((location) => location.requiredLevel > level);

        if (!next) {
            return null;
        }

        const levelsLeft = next.requiredLevel - level;
        const expProgress = num(snapshot.expToNextLevel) > 0 ? clamp01(num(snapshot.exp) / num(snapshot.expToNextLevel)) : 0;

        return {
            id: "reach-location:" + next.id,
            type: "nextLocation",
            icon: "🔓",
            title: "Odblokuj: " + next.name,
            detail: "Poziom " + level + " / " + next.requiredLevel + " (jeszcze " + levelsLeft + ").",
            progress: clamp01((level - 1 + expProgress) / Math.max(1, next.requiredLevel - 1)),
            action: { kind: "screen", screen: "screen-hunting" }
        };
    }

    function setGoal(snapshot) {
        const candidate = (snapshot.sets || [])
            .filter((set) => num(set.owned) > 0 && num(set.owned) < num(set.total))
            .sort((a, b) => num(b.owned) / num(b.total) - num(a.owned) / num(a.total))[0];

        if (!candidate) {
            return null;
        }

        const missing = (candidate.missingNames || []).slice(0, 2).join(", ");

        return {
            id: "finish-set:" + candidate.id,
            type: "set",
            icon: candidate.icon || "🛡️",
            title: "Skompletuj zestaw: " + candidate.name,
            detail: num(candidate.owned) + " / " + num(candidate.total) + " części" + (missing ? ". Brakuje: " + missing : "."),
            progress: clamp01(num(candidate.owned) / num(candidate.total)),
            action: { kind: "heroTab", tab: "equipment" }
        };
    }

    const GOAL_PICKERS = [
        classGoal,
        subclassGoal,
        dungeonEnterGoal,
        moveLocationGoal,
        pointsGoal,
        dungeonKeyGoal,
        nextLocationGoal,
        setGoal
    ];

    function chooseNextGoal(snapshot) {
        if (!snapshot || typeof snapshot !== "object") {
            return null;
        }

        for (const picker of GOAL_PICKERS) {
            const goal = picker(snapshot);

            if (goal) {
                return goal;
            }
        }

        return null;
    }

    const api = { chooseNextGoal, POINTS_ATTRIBUTE_THRESHOLD, POINTS_SKILL_THRESHOLD };

    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }

    Object.assign(root, api);
})(typeof globalThis !== "undefined" ? globalThis : this);
