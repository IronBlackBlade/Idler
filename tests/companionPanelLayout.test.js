const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class MiniElement {
    constructor(tagName) {
        this.tagName = tagName;
        this.className = '';
        this.textContent = '';
        this.children = [];
        this.dataset = {};
        this.attributes = {};
        this.style = {};
    }
    appendChild(child) { this.children.push(child); return child; }
    setAttribute(name, value) { this.attributes[name] = String(value); }
}

function allText(element) {
    return [element.textContent || '', ...(element.children || []).map(allText)].join(' ');
}

function findByClass(element, className) {
    if ((element.className || '').split(/\s+/).includes(className)) return element;
    for (const child of element.children || []) {
        const found = findByClass(child, className);
        if (found) return found;
    }
    return null;
}

function createUiContext() {
    const context = vm.createContext({
        document: { createElement: tagName => new MiniElement(tagName) },
        console,
        Set
    });
    const uiPath = path.join(__dirname, '..', 'js', 'ui', 'companionsUI.js');
    vm.runInContext(fs.readFileSync(uiPath, 'utf8'), context, { filename: uiPath });

    context.COMPANION_MAX_LEVEL = 10;
    context.getCompanionProgress = () => ({ level: 4, exp: 12, expToNext: 100, isMax: false, moodMs: 0 });
    context.getPendingTalentLevel = () => 0;
    context.getNextTalentLevel = () => 6;
    context.describeCompanionFavorite = () => 'Ulubiona: karma mineralna';
    context.buildCompanionBar = (label, value, max) => {
        const bar = new MiniElement('div');
        bar.className = 'companion-exp';
        bar.appendChild(new MiniElement('span'));
        bar.children[0].textContent = `${label}: ${value} / ${max}`;
        return bar;
    };
    context.buildCompanionBonusLines = () => ['+12% testowego bonusu pasywnego'];
    context.buildCompanionTalentChips = () => {
        const chips = new MiniElement('div');
        chips.className = 'companion-talents';
        chips.textContent = 'Poziom 3: wybrany talent';
        return chips;
    };
    context.getCompanionAbility = () => ({
        icon: '🐻',
        name: 'Potężne uderzenie',
        description: 'Dodatkowe surowce podczas górnictwa.',
        condition: 'Po zakończeniu cyklu wydobywania.',
        tiers: [
            { level: 1, extraChance: 5, rareChance: 0 },
            { level: 5, extraChance: 10, rareChance: 0 },
            { level: 10, extraChance: 15, rareChance: 5 }
        ],
        describeTier: tier => `${tier.extraChance}% dodatkowego surowca`
    });
    context.getCompanionAbilityTier = () => ({ level: 1, extraChance: 5, rareChance: 0 });
    return context;
}

function createBearCard(context) {
    return context.buildCompanionCard({
        id: 'bear', icon: '🐻', name: 'Niedźwiedź', tier: 'common',
        description: 'Pomaga w wydobywaniu.', bonuses: {}, favorite: 'processed_material'
    }, {
        activeId: 'fox',
        owned: { bear: { level: 4, talents: {} } }
    });
}

test('zwinięta karta zachowuje tylko kompaktowe podsumowanie', () => {
    const context = createUiContext();
    const card = createBearCard(context);
    const text = allText(card);

    assert.match(text, /Niedźwiedź/);
    assert.match(text, /Więź \(EXP\)/);
    assert.match(text, /Pomaga w wydobywaniu/);
    assert.match(text, /Bonus pasywny/);
    assert.match(text, /testowego bonusu pasywnego/);
    assert.ok(findByClass(card, 'companion-actions'));

    assert.equal(findByClass(card, 'companion-ability'), null);
    assert.equal(findByClass(card, 'companion-talents'), null);
    assert.equal(findByClass(card, 'companion-expanded-details'), null);
});

test('rozwinięta karta pokazuje zdolność, wszystkie progi, talenty i dodatkowe informacje', () => {
    const context = createUiContext();
    vm.runInContext('companionDetailOpenIds.add("bear")', context);

    const card = createBearCard(context);
    const text = allText(card);

    assert.ok(findByClass(card, 'companion-ability'));
    assert.ok(findByClass(card, 'companion-talents'));
    assert.ok(findByClass(card, 'companion-expanded-details'));
    assert.match(text, /Potężne uderzenie/);
    assert.match(text, /5% dodatkowego surowca/);
    assert.match(text, /Warunek: Po zakończeniu cyklu wydobywania/);
    assert.match(text, /Następny talent: poziom 6/);
});

test('każda karta ma osobny przełącznik rozwijania szczegółów', () => {
    const context = createUiContext();
    const card = createBearCard(context);
    const actions = findByClass(card, 'companion-actions');
    const toggle = actions.children.find(child => child.className === 'companion-details-toggle');

    assert.ok(toggle);
    assert.equal(toggle.textContent, 'Szczegóły');
    assert.equal(toggle.attributes['aria-expanded'], 'false');
});
