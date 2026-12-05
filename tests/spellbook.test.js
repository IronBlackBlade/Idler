const test = require("node:test");
const assert = require("node:assert/strict");
const { openGame, closeBrowser } = require("./helpers");

test.after(closeBrowser);

async function prepare(g) {
    return g.evaluate(() => {
        document.querySelectorAll(".game-dialog-overlay,.account-dialog").forEach(e => e.remove());
        player.level = 30;
        player.classId = "mage";
        player.characterClass = "mage";
        // poziomy umiejętności trzymamy tak, jak robi to gra
        const store = player.skills || player.skillLevels || (player.skills = {});
        ["fireball", "frost_bolt", "healing"].forEach(id => { store[id] = 2; });
        return getSkillLevel("fireball");
    });
}

test("opis czaru ofensywnego podaje liczbę obrażeń, nie tylko mnożnik", async () => {
    const g = await openGame();
    const level = await prepare(g);
    assert.equal(level, 2, "poziom czaru ustawiony");
    const r = await g.evaluate(() => {
        const html = getSpellDetailsHtml(skills.fireball);
        const expected = calculateMagicSpellDamage(
            skills.fireball.effect.baseDamageMultiplier + skills.fireball.effect.damageMultiplierPerLevel
        );
        const missiles = skills.arcane_missiles ? getSpellDamagePreviewText(skills.arcane_missiles) : "";
        const defensive = getSpellDamagePreviewText(skills.healing);
        return { html, expected, missiles, defensive };
    });
    assert.match(r.html, /spell-damage-preview/);
    assert.ok(r.html.includes("ok. " + r.expected + " za rzut"), r.html);
    assert.match(r.missiles, /×/);
    assert.equal(r.defensive, "", "czar ochronny nie ma obrażeń");
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("księga czarów: pokazuje opisy i obrażenia, pozwala wybrać czar poza walką, a w walce blokuje", async () => {
    const g = await openGame();
    await prepare(g);
    const r = await g.evaluate(() => {
        openSpellBook();
        const book = document.getElementById("spellbook-overlay");
        const text = book.textContent;
        const hasDamage = /Obrażenia: ok\. \d+/.test(text);
        const names = [...book.querySelectorAll(".spellbook-spell strong")].map(x => x.textContent);
        const buttons = [...book.querySelectorAll(".spellbook-select")];
        const fireballButton = buttons.find(b => /fireball/.test(b.getAttribute("onclick")));
        fireballButton.click();
        const selected = player.selectedSpells.offensive;
        const stillOpen = Boolean(document.getElementById("spellbook-overlay"));
        const markedSelected = Boolean(document.querySelector("#spellbook-overlay .spellbook-spell.selected"));
        closeSpellBook();
        player.isFighting = true;
        openSpellBook();
        const disabled = [...document.querySelectorAll("#spellbook-overlay .spellbook-select")].every(b => b.disabled);
        const combatNote = /tylko poza walką/.test(document.getElementById("spellbook-overlay").textContent);
        closeSpellBook();
        player.isFighting = false;
        return { hasDamage, names, selected, stillOpen, markedSelected, disabled, combatNote, closed: !document.getElementById("spellbook-overlay") };
    });
    assert.ok(r.names.includes("Kula ognia"), JSON.stringify(r.names));
    assert.equal(r.hasDamage, true, "księga pokazuje obrażenia");
    assert.equal(r.selected, "fireball", "wybór z księgi ustawia czar");
    assert.equal(r.stillOpen && r.markedSelected, true, "księga odświeża się z zaznaczeniem");
    assert.equal(r.disabled, true, "w walce przyciski są zablokowane");
    assert.equal(r.combatNote, true);
    assert.equal(r.closed, true);
    assert.deepEqual(g.pageErrors, []);
    await g.close();
});

test("przycisk księgi czarów jest na ekranie walki", async () => {
    const g = await openGame();
    const has = await g.evaluate(() => Boolean(document.getElementById("spellbook-open-button")));
    assert.equal(has, true);
    await g.close();
});

test("opis czaru pokazuje przelicznik, wynik i wartość następnego poziomu", async () => {
    const g = await openGame();
    await prepare(g);
    const r = await g.evaluate(() => {
        const fireballLines = getSpellNumbersLines(skills.fireball);
        const next = calculateMagicSpellDamage(
            skills.fireball.effect.baseDamageMultiplier + skills.fireball.effect.damageMultiplierPerLevel * 2
        );
        const healing = getSpellNumbersLines(skills.healing).join(" ");
        const html = getSpellDetailsHtml(skills.fireball);
        return { fireballLines, next, healing, html };
    });
    assert.match(r.fireballLines[0], /Przelicznik: obrażenia magiczne \d+ \(0,8 × Inteligencja\).*mnożnik \d+%/);
    assert.match(r.fireballLines[1], /^🔢 Poz\. 2: \d+ za rzut/);
    assert.ok(r.fireballLines[2].includes("Poz. 3: " + r.next + " za rzut"), r.fireballLines.join(" | "));
    assert.match(r.healing, /leczy \d+% maks\. HP = \d+ HP/);
    assert.match(r.html, /spell-numbers/);
    await g.close();
});

test("każdy czar aktywny (wszystkie klasy) ma opis z konkretnymi liczbami", async () => {
    const g = await openGame();
    await prepare(g);
    const r = await g.evaluate(() => {
        const missing = [];
        let count = 0;
        Object.values(skills)
            .filter(skill => skill.type === "active" && skill.spellType)
            .forEach(skill => {
                count++;
                const lines = getSpellNumbersLines(skill);
                const hasNumbers = lines.some(line => /\d/.test(line));
                const html = getSpellDetailsHtml(skill);
                if (!hasNumbers || !html.includes("spell-numbers") || /NaN|undefined|Infinity/.test(lines.join(" "))) {
                    missing.push(skill.id + ": " + lines.join(" | "));
                }
            });
        return { missing, count };
    });
    assert.ok(r.count > 40, "liczba czarów: " + r.count);
    assert.deepEqual(r.missing, []);
    await g.close();
});
