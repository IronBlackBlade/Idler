const test = require("node:test");
const assert = require("node:assert/strict");
const { simulateGatheringHours } = require("../tools/activityBalanceSim.js");

test("profesje zbierackie z nowymi krzywymi zbliżają się do celu 500 godzin", () => {
    for (const profession of ["mining", "herbalism", "fishing"]) {
        const hours = simulateGatheringHours(profession);
        assert.ok(hours >= 498 && hours <= 502, `${profession}: ${hours.toFixed(2)} h`);
    }
});
