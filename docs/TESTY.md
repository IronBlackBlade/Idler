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

`node tools/balanceSim.js` buduje tę samą „standardową” postać dla każdej klasy i podklasy (ekwipunek z krzywych `js/data/equipmentBalance.js`, atrybuty 70% w główną statystykę i 30% w wytrzymałość (Strażnik w całości w wytrzymałość), umiejętności kupowane zachłannie, czary Maga z drzewka Magii, bez mikstur) i mierzy godzinę walki modelem offline w docelowej lokacji poziomu.

| Polecenie | Efekt |
|---|---|
| `node tools/balanceSim.js` | raport w konsoli dla poziomów 20, 35, 50, 65, 80, 100 (ok. 13 s) |
| `node tools/balanceSim.js --levels 50,80 --md docs/BALANS.md` | wybrane poziomy, zapis do pliku |
| `node tools/balanceSim.js --levels 50 --live 90` | dodatkowo walidacja: prawdziwa walka na zegarze testowym przez 90 s gry i korelacja rang z modelem (wolne, kilka minut) |
| `--json` | surowe dane |

Wskaźnik w raporcie to exp/h budowy ÷ mediana wszystkich budów na tym poziomie. Raport służy do **porównań** (która budowa odstaje), nie do przewidywania prawdziwego czasu gry. Wynik jest deterministyczny. Aktualny raport: `docs/BALANS.md` (odśwież po zmianie liczb balansu).

Test `tests/balance.test.js` pilnuje: wskaźnik każdej klasy w przedziale 0,75–1,35 mediany (obecnie 0,89–1,16), rozrzut podklas w jednej klasie ≤ 1,35×, wpływ sygnatur na dps w przedziale 0,9–1,3 oraz determinizmu. Każda budowa jest mierzona od czystego stanu gracza i z tym samym ziarnem losowości, więc wynik nie zależy od kolejności.

### Skalowanie broni w zwarciu

Obrażenia broni w zwarciu rosną z siły (0,8 za punkt). Sztylet dodatkowo ze zręczności (Łotrzyk), a broń obuchowa z wytrzymałości (80% siły skalowania, Strażnik); liczy się wyższa wartość (`calculateMeleeStatDamage` w `js/core/combatCore.js`). Mnożniki rodzaju broni (sztylet 0,75, obuchowa 1,2) działają zgodnie z opisem przedmiotu.

## Czytelność kafelków

Style ekranów gry mają osobne pliki nadpisujące drobne czcionki: `css/dungeons.css` (lochy) i `css/readableTiles.css` (polowanie, zielarstwo, górnictwo, tworzenie, zadania, walka, bohater, karczma, dziennik, alchemia, wędkarstwo, sklep, ogród). Selektory są zawężone do ekranu (`#screen-...`), więc nie potrzeba `!important`. Test w `tests/data.test.js` otwiera każdy ekran i sprawdza, że żaden widoczny tekst nie jest mniejszy niż 12 px. Nowy drobny tekst dopisujesz do odpowiedniej sekcji `readableTiles.css` (lista klas pojawi się w komunikacie testu).

## Eksport i import zapisu

`tests/saveTransfer.test.js` (11 testów) sprawdza `js/saveTransfer.js` na prawdziwej grze: parser (format Idlera i surowy zapis przyjęte; zły JSON, obcy plik, uszkodzony zapis i brak postaci odrzucone z właściwym komunikatem), tekst eksportu (format, data, zgodność z `idler_save`, `null` bez zapisu), prawdziwe pobranie pliku `idler-zapis-RRRR-MM-DD-GGMM.json`, import przez pole pliku, import surowego zapisu, odmowę w oknie potwierdzenia, uszkodzony plik (błąd w statusie, zapis nietknięty), przywracanie kopii (także gdy jej nie ma) i przejście postaci z jednej gry do drugiej.

Import i przywracanie kończą się `window.location.reload()`. Po prawdziwym przeładowaniu headless Chromium w ok. 5% przebiegów nie pokazuje nowej stronie zapisów starej (stwierdzone: stara strona zapisała poprawnie, nowa widziała pusty localStorage), więc testy nie czytają stanu po reload(). Kontrakt sprawdzają na zapisach zarejestrowanych tuż przed przeładowaniem (`recordSaveWrites` zapisuje je w `window.name`, które przeżywa reload), a wczytanie zapisu przez grę osobno, przez `openGame({ storage })`. Nie dodawaj testów, które po reload() polegają na localStorage.

## Raport po powrocie offline

Okno „Nieobecność: …” (`js/ui/offlineSummaryUI.js`) pokazuje się po powrocie po co najmniej minucie i ląduje w historii (20 ostatnich, Bohater → Podsumowanie). Sekcja „Polowanie” pokazuje też efekty sygnatur podklas, gdy zadziałały: „Sygnatury: zadawane obrażenia” (+%), „Sygnatury: otrzymywane obrażenia” (−%), „Leczenie z sygnatur” i „Obrażenia z kolców”. Wartości to uśredniony model offline (patrz „Sygnatury offline” wyżej), nie zliczenie trafień.

`tests/offlineReport.test.js` (11 testów): wiersze sygnatur dla Wojownika, Strażnika i Łotrzyka (i ich brak bez sygnatur), treść i zamykanie okna (przycisk, Escape), puste sekcje, format czasu, limit 20 wpisów historii oraz otwarcie okna przy starcie gry po godzinie nieobecności. Układ jest kompaktowy (3 kolumny statystyk, na telefonie 2; style w `css/theme.css`, blok „Kompaktowy układ raportu”). Raport nie pokazuje wierszy z zerem (`isOfflineSummaryStatEmpty` w `offlineSummaryUI.js`; historia trzyma pełne dane), nie powtarza czasu (jest w nagłówku) ani EXP i poziomu w sekcji polowania, a „na godzinę” pokazuje tylko, gdy nieobecność różni się od godziny. Opcja `openGame({ keepOverlays: true })` nie usuwa okien z `overlay` w id (domyślnie helper je usuwa).

## PWA i praca bez sieci

`tests/pwa.test.js` (6 testów) uruchamia grę przez lokalny serwer http (service worker nie działa na `file://`) i sprawdza: manifest oraz rozmiary ikon PNG, rejestrację i zawartość cache (pliki z `index.html`, arkusze z `@import` i czcionki z `url(...)`), start po `context.setOffline(true)` od razu po instalacji, bez drugiego wejścia (wszystkie arkusze z `@import` załadowane, brak nieudanych żądań), wymianę pliku po zmianie skrótu (stary adres znika, nowy się pojawia, reszta zostaje), wyłącznik `?nosw=1` oraz brak rejestracji i błędów na `file://`. Opis działania: `docs/PWA.md`.

## Przypomnienie o kopii zapisu

Gra przypomina o eksporcie, gdy od 7 dni nie było kopii, postać ma co najmniej 5. poziom, a zapis nie jest aktualny w chmurze. Za kopię liczy się eksport do pliku lub schowka oraz zsynchronizowany zapis w chmurze. Baner jest nieblokujący (prawy dolny róg): „Eksportuj teraz”, „Później” (3 dni spokoju) i „Nie przypominaj” (wyłącza funkcję; przełącznik wraca w Ustawieniach → Zarządzanie zapisem, gdzie jest też status ostatniej kopii). Nie pokazuje się przy otwartym oknie dialogowym ani raporcie offline, a nie częściej niż raz na 20 godzin. Odliczanie 7 dni startuje przy pierwszym uruchomieniu funkcji, więc po aktualizacji nikt nie dostaje baneru od razu.

Klucze w `localStorage` (poza `idler_save`, więc nie przenoszą się eksportem): `idler_backup_last_export`, `idler_backup_tracking_since`, `idler_backup_snooze_until`, `idler_backup_last_shown`, `idler_backup_reminder_off`. Reguły (progi, odstępy) są w `BACKUP_REMINDER_RULES` w `js/core/backupReminderCore.js`.

Testy: `tests/backupReminderCore.test.js` (10, czysta logika: progi, chmura, odroczenie, cofnięty zegar, śmieciowe dane, teksty) i `tests/backupReminder.test.js` (10, w grze: pierwsze uruchomienie, baner i przyciski, eksport pobiera plik i zapisuje datę, schowek, „Później”, „Nie przypominaj” i przełącznik, chmura, okna dialogowe, status w Ustawieniach).

## Pomiar czasu startu

`npm run perf` (`tools/measureLoad.js`) mierzy start gry przy ograniczonej sieci i procesorze; wyniki i wnioski w `docs/WYDAJNOSC.md`.

## Towarzysze

`tests/companionCore.test.js` (20, czysta logika: lista, awans wymagający EXP-a i karmienia naraz oraz czas wzrostu, bonusy, jaja, wykluwanie, duplikaty, naprawa i migracja stanu) i `tests/companions.test.js` (24, w grze: ekran, EXP za zabicia, prawdziwy `rollLoot`, jaja z bossów i skrzyń, karmienie i odmowy, blokada zmiany w walce, bonusy Lisa/Smoczka/Niedźwiedzia/Wydry/Wilka/Sowy, zapis i stary zapis). Opis mechaniki: `docs/TOWARZYSZE.md`.

## Wspólny czas gry

`tests/gameTimeCore.test.js` (14, czysta logika: zegar z synchronizacją, brak wpływu zegara systemowego, opóźnienie sieci, dwóch graczy, dzień i tydzień w strefie Europe/Warsaw z czasem letnim, nieobecność jako mniejsza wartość) i `tests/gameTime.test.js` (8, w grze: synchronizacja z atrapą serwera, brak serwera, `serverTime` w zapisie, dzień zadań i kupca, start po długiej nieobecności z serwerem, bez serwera i po krótkiej). Atrapa serwera: opcja `serverTime` w `openGame`. Opis: `docs/CZAS.md`.
