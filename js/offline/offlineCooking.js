function processOfflineCookingProgress(
    savedAt,
    currentTime = Date.now()
) {
    if (
        typeof ensureCookingState !== "function" ||
        typeof advanceCookingQueueTo !== "function"
    ) {
        return null;
    }

    ensureCookingState();

    if (player.cooking.queue.length === 0) {
        return null;
    }

    const safeCurrentTime = Number(currentTime) || Date.now();
    const safeSavedAt = Math.min(
        safeCurrentTime,
        Number(savedAt) || safeCurrentTime
    );
    const result = advanceCookingQueueTo(safeCurrentTime);

    if (result.portions <= 0) {
        return null;
    }

    const stats = [
        { label: "Ugotowane porcje", value: result.portions },
        { label: "Potrawy w plecaku", value: result.meals, prefix: "+" },
        { label: "EXP gotowania", value: result.exp, prefix: "+" }
    ];

    if (result.extra > 0) {
        stats.push({ label: "Dodatkowe potrawy z przyborów", value: result.extra, prefix: "+" });
    }

    if (result.remainingPortions > 0) {
        stats.push({ label: "Pozostało do ugotowania", value: result.remainingPortions });
    }

    if (result.levelAfter > result.levelBefore) {
        stats.push({ label: "Nowy poziom gotowania", value: result.levelAfter });
    }

    if (typeof addSystemLog === "function") {
        addSystemLog(
            "🌙 Gotowanie offline: ugotowano " + result.portions + " porcji (" +
            getCookingResultSummaryText(result) + ") i zdobyto " + result.exp + " EXP gotowania.",
            "offline"
        );
    }

    return {
        durationMilliseconds: Math.max(0, safeCurrentTime - safeSavedAt),
        sections: [
            {
                icon: "🍳",
                title: "Gotowanie",
                stats: stats,
                items: result.items
            }
        ]
    };
}
