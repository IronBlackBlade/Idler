const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

test("komplety: są nowe komplety aktywności, a zapis zawiera narzędzia i ustawienia", async () => {
    const g = await openGame({ seed: 11 });
    const r = await g.evaluate(() => {
        const toolId = Object.keys(items).find(id => items[id].type === "profession_tool" && items[id].toolType === "pickaxe" && (Number(items[id].requiredProfessionLevel) || 1) <= 1);
        addItemToInventory(toolId, 1);
        player.professionTools.pickaxe = toolId;
        const out = { ids: equipmentLoadoutDefinitions.map(d => d.id) };
        saveEquipmentLoadout("mining"); // brak przedmiotów, ale jest narzędzie -> zapis działa
        const saved = getEquipmentLoadoutSettings("mining");
        out.savedTool = saved.tools.pickaxe === toolId;
        out.kept = !!player.equipmentLoadouts.mining;

        // zmieniamy narzędzie i zakładamy komplet z powrotem
        player.professionTools.pickaxe = null;
        out.activeBefore = isEquipmentLoadoutFullyActive(player.equipmentLoadouts.mining, saved);
        const result = equipEquipmentLoadout("mining");
        out.restored = player.professionTools.pickaxe === toolId;
        out.resultOk = !!result && result.settingsApplied.length === 1;
        out.activeAfter = isEquipmentLoadoutFullyActive(player.equipmentLoadouts.mining, getEquipmentLoadoutSettings("mining"));
        out.again = equipEquipmentLoadout("mining");
        out.cardText = document.getElementById("equipment-loadout-list")?.textContent || "";
        return out;
    });
    assert.deepEqual(r.ids, ["combat", "mining", "herbalism", "hunting", "fishing", "alchemy", "cooking", "crafting"]);
    assert.equal(r.savedTool, true);
    assert.equal(r.kept, true);
    assert.equal(r.activeBefore, false);
    assert.equal(r.restored, true);
    assert.equal(r.resultOk, true);
    assert.equal(r.activeAfter, true);
    assert.equal(r.again, false);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("komplety: pomija to, czego gracz już nie ma (czar, narzędzie), i mówi o tym", async () => {
    const g = await openGame({ seed: 12 });
    const r = await g.evaluate(() => {
        player.equipmentLoadouts.combat = Object.fromEntries(equipmentLoadoutSlots.map(s => [s, null]));
        player.equipmentLoadoutSettings = {
            combat: {
                tools: { pickaxe: "nie_ma_takiego_narzedzia" },
                spells: { offensive: "nieznany_czar" },
                autoHealing: { selectedPotionId: null, thresholdPercent: 55 },
                evil: "x"
            }
        };
        const settings = getEquipmentLoadoutSettings("combat");
        const result = applyEquipmentLoadoutSettings(settings);
        return { result, extraKey: Object.keys(settings).includes("evil"), pickaxe: player.professionTools.pickaxe };
    });
    assert.equal(r.result.applied.length, 0);
    assert.equal(r.result.skipped.length, 2);
    assert.equal(r.extraKey, false);
    assert.equal(r.pickaxe, null);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});
