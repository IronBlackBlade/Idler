function getOfflineAlchemyCraftingDuration(
    recipe
) {
    return Math.max(
        1000,
        (
            Number(
                recipe
                    ?.craftingDurationSeconds
            ) || 60
        ) * 1000
    );
}

function processOfflineAlchemyProgress(
    savedAt,
    currentTime = Date.now()
) {
    ensureAlchemyState();

    if (
        !player.alchemy.isCrafting ||
        !player.alchemy.activeRecipeId ||
        !getAlchemyRecipe(player.alchemy.activeRecipeId)
    ) {
        return null;
    }

    const safeCurrentTime =
        Number(currentTime) ||
        Date.now();

    const safeSavedAt = Math.min(
        safeCurrentTime,
        Number(savedAt) ||
        safeCurrentTime
    );

    /* Cała logika (serie, kolejka, częściowe ukończenie) jest we wspólnej funkcji. */
    const result = advanceAlchemyQueueTo(
        safeCurrentTime,
        { fallbackStartedAt: safeSavedAt }
    );

    if (result.brews <= 0) {
        return null;
    }

    const totalResultItems = result.items.reduce(
        (total, entry) => total + entry.quantity,
        0
    );

    const lastRecipe = result.lastRecipe;

    player.alchemy.lastResult = {
        time: result.lastCompletedAt,
        recipeId: lastRecipe.id,
        resultItemId: lastRecipe.resultItemId,
        resultQuantity: Math.max(
            1,
            Math.floor(Number(lastRecipe.resultQuantity) || 1)
        ),
        alchemyExp: getAlchemyRecipeExp(lastRecipe)
    };

    const summaryStats = [
        {
            label: "Ukończone warzenia",
            value: result.brews
        },
        {
            label: "EXP alchemii",
            value: result.exp,
            prefix: "+"
        },
        {
            label: "Uwarzone mikstury",
            value: totalResultItems,
            prefix: "+"
        }
    ];

    if (result.remainingPotions > 0) {
        summaryStats.push({
            label: "Pozostało do uwarzenia",
            value: result.remainingPotions
        });
    }

    if (result.levelAfter > result.levelBefore) {
        summaryStats.push({
            label: "Nowy poziom alchemii",
            value: result.levelAfter
        });
    }

    if (typeof addSystemLog === "function") {
        addSystemLog(
            "🌙 Alchemia offline: ukończono " +
            result.brews +
            " warzeń, uwarzono " +
            totalResultItems +
            " mikstur i zdobyto " +
            result.exp +
            " EXP alchemii.",
            "offline"
        );
    }

    return {
        durationMilliseconds:
            Math.max(
                0,
                safeCurrentTime -
                safeSavedAt
            ),

        sections: [
            {
                icon: "🧪",
                title: "Alchemia",
                stats: summaryStats,
                items: result.items
            }
        ]
    };
}
