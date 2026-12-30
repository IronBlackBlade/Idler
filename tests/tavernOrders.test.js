const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("zamówienia gości: z postępem znikają tanie, a potraw jest więcej", async () => {
    const g = await openGame({ seed: 1 });
    try {
        const r = await g.evaluate(() => {
            const sample = (cooking, tavernLevel) => {
                player.cooking.level = cooking;
                getTavernKitchen().level = tavernLevel;
                const orders = Array.from({ length: 600 }, () => generateTavernOrder());
                return {
                    ids: [...new Set(orders.map(o => o.templateId))],
                    feast: Math.max(0, ...orders.filter(o => o.templateId === "aetheric_banquet")
                        .flatMap(o => o.requirements.map(x => x.quantity)))
                };
            };
            ensureCookingState();
            return { start: sample(1, 1), late: sample(90, 10), more: sample(90, 15) };
        });
        assert.equal(r.start.ids.length, 2);
        assert.equal(r.late.ids.length, 6);
        assert.ok(!r.late.ids.includes("woodcutter_supper") && !r.late.ids.includes("angler_table"), r.late.ids.join());
        assert.equal(r.late.feast, 2);
        assert.equal(r.more.feast, 3);
        assert.deepEqual(g.pageErrors, []);
    } finally {
        await g.close();
    }
});
