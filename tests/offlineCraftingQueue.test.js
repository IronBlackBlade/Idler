const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("crafting offline: po zmianie aktywnego zadania rozlicza priorytetowe cykle w pozostałym czasie", () => {
    const source = fs.readFileSync(
        path.join(__dirname, "../js/offline/offlineCrafting.js"),
        "utf8"
    );

    const firstJob = {
        id: "first",
        totalCraftCount: 5,
        completedCraftCount: 0,
        craftingDurationMs: 1000,
        cycleStartedAt: 0,
        cycleFinishesAt: 1000
    };
    const priorityJob = {
        id: "priority",
        totalCraftCount: 2,
        completedCraftCount: 0,
        craftingDurationMs: 500,
        cycleStartedAt: 0,
        cycleFinishesAt: 0
    };

    let context;
    context = {
        player: {
            crafting: {
                level: 1,
                queue: [firstJob, priorityJob]
            }
        },
        ensureCraftingState() {},
        getActiveCraftingQueueJob() {
            return context.player.crafting.queue[0] || null;
        },
        startNextCraftingQueueJob(startTime) {
            const job = context.player.crafting.queue[0];
            if (job && job.cycleFinishesAt <= 0) {
                job.cycleStartedAt = startTime;
                job.cycleFinishesAt = startTime + job.craftingDurationMs;
            }
        },
        getDueCraftingCycleCount(job, currentTime) {
            if (!job || job.cycleFinishesAt <= 0 || currentTime < job.cycleFinishesAt) {
                return 0;
            }
            return Math.min(
                job.totalCraftCount - job.completedCraftCount,
                Math.floor((currentTime - job.cycleFinishesAt) / job.craftingDurationMs) + 1
            );
        },
        completeCraftingQueueCycle(job, count) {
            if (job.id === "first") {
                job.completedCraftCount += count;
                // Priorytet przenosi inne zadanie na początek po bieżących cyklach.
                context.player.crafting.queue = [priorityJob, firstJob];
                firstJob.cycleStartedAt = 0;
                firstJob.cycleFinishesAt = 0;
                priorityJob.cycleStartedAt = 1500;
                priorityJob.cycleFinishesAt = 2000;
                return {
                    completedCycleCount: count,
                    jobFinished: false,
                    resultItemId: "first-result",
                    completionResult: { resultQuantity: count, finalCraftingExp: count * 2 }
                };
            }

            job.completedCraftCount += count;
            context.player.crafting.queue.shift();
            firstJob.cycleStartedAt = 2000;
            firstJob.cycleFinishesAt = 3000;
            return {
                completedCycleCount: count,
                jobFinished: job.completedCraftCount >= job.totalCraftCount,
                resultItemId: "priority-result",
                completionResult: { resultQuantity: count, finalCraftingExp: count * 3 }
            };
        },
        addSystemLog() {}
    };
    vm.createContext(context);
    vm.runInContext(source, context);

    const result = context.processOfflineCraftingProgress(0, 2250);
    const section = result.sections[0];
    const rewardMap = Object.fromEntries(section.items.map(item => [item.itemId, item.quantity]));

    assert.equal(rewardMap["first-result"], 2);
    assert.equal(rewardMap["priority-result"], 1);
    assert.equal(section.stats.find(stat => stat.label === "Wytworzone sztuki").value, 3);
    assert.equal(section.stats.find(stat => stat.label === "EXP wytwarzania").value, 7);
    assert.equal(context.player.crafting.queue[0].id, "first");
});
