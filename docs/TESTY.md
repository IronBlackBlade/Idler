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

## Nowa wersja zapisu (migracje)

1. Zwiększ `SAVE_VERSION` w `js/core/saveCore.js`.
2. Dopisz wpis `{ from: stara, to: nowa, migrate(save) {...} }` do `SAVE_MIGRATIONS` (jedna wersja na krok, migracja ma być idempotentna).
3. Dopisz test w `tests/saveCore.test.js` (stary zapis → oczekiwany stan). Test łańcucha wersji i idempotencji sprawdzą resztę.

Zapis z nowszej wersji gry (np. z innego środowiska) nie jest migrowany ani cofany.

## Audyt kodu

`node tools/auditCode.js` (uruchamiany też w testach) wykrywa wywołania niezdefiniowanych funkcji, zduplikowane funkcje globalne i nieładowane pliki. Lista „martwych funkcji” na końcu jest tylko informacją, nie błędem.

## Usuwanie plików

Paczki ze zmianami nie usuwają plików. Gdy plik znika z projektu, w paczce jest `USUN.txt` z listą do skasowania ręcznie; test „każdy plik js/ jest w build/assets.json” przypomni o pozostawionym starym pliku.

## Następny cel (HUD)

Panel „🎯 Następny cel” w HUD-zie (`js/ui/nextGoalUI.js`) pokazuje jeden cel wybrany przez
`js/core/goalCore.js` (testy: `tests/goalCore.test.js`, `tests/goal.test.js`).
Kolejność ważności: klasa → podklasa → wejście do lochu (jest klucz) → przejście do nowszej
lokacji (stara jest karana) → nierozdane punkty → klucz do lochu → kolejna lokacja → zestaw.
Nowy typ celu: dopisz funkcję w `goalCore.js` i dodaj ją do `GOAL_PICKERS` we właściwym miejscu.

## Sygnaturowe mechaniki podklas

Każda z 10 podklas ma 2 pasywki z unikalną mechaniką (`js/data/subclassSignatureData.js`,
koszt 2 pkt/poziom, 3 poziomy): np. Berserker – więcej obrażeń przy niskim HP, Pogromca – bonus
na bossów i dobijanie, Łucznik – ładunki skupienia, Bastion – blok, Druid – regeneracja i kolce.
Matematyka: `js/core/signatureCore.js` (testy w Node), podpięcie w walce: `js/subclassSignatures.js`
i hooki w `js/battle.js`. Nowa mechanika = nowy klucz w `signatureCore.js` + wiersz w danych + hook.
Dodatkowo każda KLASA (bez podklasy) ma jedną wyróżniającą pasywkę od poz. 16 (`CLASS_SIGNATURE_ROWS`): Rozpęd (Wojownik), Czysty strzał (Łowca), Przepływ many (Mag), Zaparcie (Strażnik), Śliskie palce (Łotrzyk) – poza łańcuchem odblokowań, wymaga tylko adepta gałęzi.
Mechaniki działają w walce na żywo. Symulacja offline uwzględnia je w uśrednionej postaci (`calculateOfflineSignatureModel` w `signatureCore.js`, stałe w `OFFLINE_ASSUMPTIONS`): mnożnik zadawanych obrażeń, mnożnik obrażeń otrzymywanych, leczenie na sekundę i kolce. Pomija Krwiopijcę, Wyssanie duszy i Przepływ many (offline nie modeluje zasobów). Założenia są celowo ostrożne.

## Symulator balansu

`node tools/balanceSim.js` buduje tę samą „standardową” postać dla każdej klasy i podklasy (ekwipunek z krzywych `js/data/equipmentBalance.js`, atrybuty 70% w główną statystykę i 30% w wytrzymałość, umiejętności kupowane zachłannie, bez mikstur) i mierzy godzinę walki modelem offline w docelowej lokacji poziomu.

| Polecenie | Efekt |
|---|---|
| `node tools/balanceSim.js` | raport w konsoli dla poziomów 20, 35, 50, 65, 80, 100 (ok. 13 s) |
| `node tools/balanceSim.js --levels 50,80 --md docs/BALANS.md` | wybrane poziomy, zapis do pliku |
| `node tools/balanceSim.js --levels 50 --live 90` | dodatkowo walidacja: prawdziwa walka na zegarze testowym przez 90 s gry i korelacja rang z modelem (wolne, kilka minut) |
| `--json` | surowe dane |

Wskaźnik w raporcie to exp/h budowy ÷ mediana wszystkich budów na tym poziomie. Raport służy do **porównań** (która budowa odstaje), nie do przewidywania prawdziwego czasu gry. Wynik jest deterministyczny. Aktualny raport: `docs/BALANS.md` (odśwież po zmianie liczb balansu).

Test `tests/balance.test.js` pilnuje: rozrzut podklas w jednej klasie ≤ 1,35×, wpływ sygnatur na dps w przedziale 0,9–1,3 oraz determinizmu. Różnic **między klasami** test nie wymusza (to decyzja projektowa, opisana w raporcie).
