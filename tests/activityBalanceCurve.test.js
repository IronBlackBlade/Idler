const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const context = { window: {} };
vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../js/rewardScale.js"), "utf8"),
    context,
    { filename: "js/rewardScale.js" }
);
const getScale = context.window.getProfessionRequirementScale;

test("krzywa wymagań profesji zbierackich zachowuje szybki start i stopniowo spowalnia późne poziomy", () => {
    assert.equal(getScale(1, 5.65), 1);
    assert.equal(getScale(1, 5.63), 1);
    assert.equal(getScale(1, 7.18), 1);

    const levels = [1, 10, 25, 50, 75, 100];
    for (const maxScale of [5.65, 5.63, 7.18]) {
        const values = levels.map(level => getScale(level, maxScale));
        for (let i = 1; i < values.length; i++) {
            assert.ok(values[i] > values[i - 1], `mnożnik nie rośnie dla ${maxScale}: ${values}`);
        }
        assert.ok(Math.abs(values.at(-1) - maxScale) < 1e-10);
    }
});

test("nieprawidłowy mnożnik nie zmienia wymagań EXP", () => {
    assert.equal(getScale(50, 0), 1);
    assert.equal(getScale(50, -2), 1);
    assert.equal(getScale(50, Number.NaN), 1);
});
