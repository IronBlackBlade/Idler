const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
test('manifest zasobów jest kompletny, bez duplikatów i wskazuje istniejące pliki', () => {
    const assets = JSON.parse(read('build/assets.json'));

    for (const kind of ['css', 'js']) {
        assert.equal(new Set(assets[kind]).size, assets[kind].length, `Duplikaty w ${kind}`);
        for (const file of assets[kind]) {
            assert.ok(fs.existsSync(path.join(ROOT, file)), `Brak pliku ${file}`);
        }
    }
});

test('index.html jest generowany z manifestu i ma aktualne hashe cache', () => {
    const result = spawnSync(process.execPath, ['tools/buildIndex.js', '--check'], {
        cwd: ROOT,
        encoding: 'utf8'
    });
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

test('wspólne arkusze aktywności, palety i komponentów są podłączone', () => {
    const assets = JSON.parse(read('build/assets.json'));
    const css = assets.css;

    assert.ok(css.includes('css/velmoraActivities.css'), 'Brak wspólnych styli aktywności');
    assert.ok(css.includes('css/velmoraPalette.css'), 'Brak palety Velmory');
    assert.ok(css.includes('css/velmoraComponents.css'), 'Brak wspólnych komponentów');
});

test('Księga czarów ma dwie kolumny na desktopie i układ mobilny', () => {
    const assets = JSON.parse(read('build/assets.json'));
    const file = 'css/velmoraHuntingSpellbookRedesign.css';
    assert.ok(assets.css.includes(file), 'Arkusz Księgi czarów nie jest podłączony do manifestu');

    const css = read(file);
    assert.match(css, /@media\s*\(min-width:\s*760px\)/);
    assert.match(css, /grid-template-columns:\s*minmax\(0,\s*1fr\)\s+minmax\(0,\s*1fr\)/);
    assert.match(css, /@media\s*\(max-width:\s*759px\)/);
    assert.match(read('js/ui/skillsUI.js'), /spellbook-group/);
});

test('index.html nie ma arkuszy CSS ani skryptów JS poza blokami ASSETS', () => {
    const html = read('index.html');
    const withoutManagedCss = html.replace(/<!-- ASSETS:CSS:BEGIN -->[\s\S]*?<!-- ASSETS:CSS:END -->/, '');
    const withoutManagedJs = withoutManagedCss.replace(/<!-- ASSETS:JS:BEGIN -->[\s\S]*?<!-- ASSETS:JS:END -->/, '');

    const strayCss = withoutManagedJs.match(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi) || [];
    const strayJs = withoutManagedJs.match(/<script\b[^>]*\bsrc=[^>]*>/gi) || [];

    assert.deepEqual(strayCss, [], `Arkusze CSS poza blokiem ASSETS:CSS: ${strayCss.join(', ')}`);
    assert.deepEqual(strayJs, [], `Skrypty JS poza blokiem ASSETS:JS: ${strayJs.join(', ')}`);
});
