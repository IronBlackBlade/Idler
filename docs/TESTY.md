# Automatyczne testy

Testy uruchamiają **prawdziwą grę** (`index.html`) w Chromium przez Playwright,
bez internetu, ze stałym ziarnem losowania i sztucznym zegarem (czas w testach
płynie na zawołanie, więc nic nie trzeba czekać).

## Uruchomienie

```
npm install
npx playwright install chromium
npm test            # same testy
npm run test:all    # walidator danych + testy
```

## Co jest sprawdzane

| Plik | Zakres |
|------|--------|
| `tests/save.test.js` | zapis/odczyt, round-trip, uszkodzony JSON, brak pól, reset, aktywność w zapisie |
| `tests/migration.test.js` | migracja starych umiejętności klasowych (zwrot punktów, jednorazowość), zapis bez `saveVersion`, nieznana aktywność, brakujące pola |
| `tests/offline.test.js` | postęp offline (kopanie, polowanie, wszystkie aktywności), czas 0/ujemny, naliczanie przy starcie gry |
| `tests/combat.test.js` | start/stop walki, zabójstwa i nagrody w czasie, śmierć i odrodzenie, statystyki pochodne |
| `tests/data.test.js` | `tools/validateGameData.js`, spójność drzew umiejętności, zadania dzienne |

## CI

`.github/workflows/tests.yml` uruchamia walidator i testy przy każdym pushu
i pull requeście na GitHubie.

## Dodawanie testu

```js
const { openGame, closeBrowser } = require("./helpers");
test.after(closeBrowser);
test("przykład", async () => {
    const g = await openGame({ seed: 1, storage: { idler_save: "..." } });
    await g.evaluate(() => { player.level = 10; });
    await g.advance(5000); // 5 s czasu gry
    // ... assert ...
    await g.close();
});
```

Uwaga: przy walce nie przewijaj zegara o minuty naraz (setki tysięcy zdarzeń) —
używaj `advance` rzędu kilku–kilkudziesięciu sekund, a długie okresy
sprawdzaj przez `simulateOfflineProgress`.

## Ładowanie skryptów i cache (index.html)

Listy plików CSS/JS są w `build/assets.json` (kolejność = kolejność ładowania).
Bloki `<!-- ASSETS:...BEGIN/END -->` w `index.html` generuje `node tools/buildIndex.js`
(`npm run build`) i dopisuje do każdego pliku `?v=<skrót zawartości>` – cache
odświeża się dokładnie wtedy, gdy plik się zmienił, bez ręcznych sufiksów.

Nowy plik: dopisz go do `build/assets.json` i uruchom `npm run build`.
Test w `tests/data.test.js` oraz CI zgłoszą nieaktualny `index.html`
albo plik w `js/`, którego nie ma na liście.

## Moduły czystej logiki (`js/core/`)

Logika bez zależności od stanu gry (np. `js/core/saveCore.js`: wersja zapisu,
migracje, wybór aktywności) działa w przeglądarce jako zwykły skrypt i jednocześnie
da się ją `require` w Node – jej testy (`tests/saveCore.test.js`) nie potrzebują
przeglądarki i kończą się w ułamku sekundy. Kolejne kandydatki: obliczenia walki
i dane gry.
