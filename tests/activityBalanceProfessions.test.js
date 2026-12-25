const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

function loadProfessionCurves() {
    const context = {
        window: {},
        document: { visibilityState: "hidden", addEventListener() {} },
        setInterval() { return 1; },
        clearInterval() {},
        craftingBalance: {
            experience: {
                base: 300,
                linearPerLevel: 110,
                power: 1.65,
                powerMultiplier: 28,
                levelCurveMultiplier: 0.6,
                defaultRecipeExp: 10,
                gearMultiplier: 6,
                setGearMultiplier: 10
            }
        }
    };
    for (const file of ["rewardScale.js", "alchemy.js", "cooking.js", "crafting.js"]) {
        vm.runInNewContext(
            fs.readFileSync(path.join(__dirname, "../js", file), "utf8"),
            context,
            { filename: file }
        );
    }
    return context;
}

test("alchemia, gotowanie i crafting zachowują bazowy próg na poziomie 1", () => {
    const context = loadProfessionCurves();
    assert.equal(context.getAlchemyExpToNextLevel(1), 110);
    assert.equal(context.getCookingExpToNextLevel(1), 120);
    assert.equal(context.getCraftingExpToNextLevel(1), 180);
});

test("wymagania trzech profesji rosną monotonicznie i osiągają zatwierdzone mnożniki na poziomie 100", () => {
    const context = loadProfessionCurves();
    const checks = [
        [context.getAlchemyExpToNextLevel, level => Math.floor(110 + (level - 1) * 9 + Math.pow(level - 1, 1.7) * 5.3), 61.52],
        [context.getCookingExpToNextLevel, level => Math.floor(120 + (level - 1) * 70 + Math.pow(level - 1, 1.45) * 28), 10.72],
        [context.getCraftingExpToNextLevel, level => Math.floor((300 + (level - 1) * 110 + Math.pow(level - 1, 1.65) * 28) * 0.6), 65.79]
    ];
    for (const [getRequirement, getBaseRequirement, maxScale] of checks) {
        let previous = getRequirement(1);
        for (const level of [10, 25, 50, 75, 100]) {
            const current = getRequirement(level);
            assert.ok(current > previous, `wymaganie nie rośnie na poziomie ${level}`);
            previous = current;
        }
        const ratio = getRequirement(100) / getBaseRequirement(100);
        assert.ok(Math.abs(ratio - maxScale) < 0.08, `oczekiwano mnożnika ${maxScale}, otrzymano ${ratio}`);
    }
});
