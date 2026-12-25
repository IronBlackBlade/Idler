VELMORA 0.5.145 – PLIKI DO PODMIANY

Instalacja:
1. Rozpakuj ZIP w głównym katalogu projektu Idler.
2. Zastąp pliki, zachowując strukturę katalogów.
3. W katalogu projektu uruchom: npm run validate
4. Uruchom testy symulatora: node --test --test-concurrency=1 tests/craftingBalanceSimulation.test.js

Symulator craftingu:
- npm run balance:crafting
- npm run balance:crafting -- --dps=1000
- npm run balance:crafting -- --dps=1000 --attack-interval-ms=650
- npm run balance:crafting -- --dps=1000 --loot-bonus=20
- npm run balance:crafting -- --json

Parametry:
--dps=LICZBA                  Średnie obrażenia na sekundę postaci.
--attack-interval-ms=LICZBA   Odstęp między atakami w milisekundach (domyślnie 1000).
--loot-bonus=LICZBA            Dodatkowy bonus do szansy na łup w procentach.
--gathering-speed=LICZBA       Bonus szybkości zbierania w procentach.
--json                        Zwraca pełny raport w formacie JSON.

Warianty progresji w raporcie:
- Bazowy: bez bonusów EXP i bez odzysku materiałów.
- Bonusy EXP: maksymalne umiejętności doświadczenia, młot i mastery profesji.
- Odzysk: dodatkowo maksymalny Odzysk materiałów, Pełny odzysk, zwrot z młota i Kontrola jakości.
- Warsztat bez strat: jak wariant Odzysk, dodatkowo finał z 20% szansą na zwrot pełnego kosztu materiałów.

Mechaniki odwzorowane według kodu gry:
- Odzysk materiałów: 10% szansy; przy maksymalnym Pełnym odzysku każdy udany odzysk zwraca pełną ilość materiału zamiast jednej sztuki.
- Młot: 1/2/3/5/7% szansy zależnie od tieru na zwrot jednej losowej sztuki materiału; uwzględniono też mastery +0,25% co 25 poziomów.
- Warsztat bez strat: niezależna szansa 20% na zwrot wszystkich materiałów z danego wykonania.
- Kontrola jakości: 10% szansy na dodatkowy rezultat; przy maksymalnej Doskonałej partii są to 3 sztuki. Dodatkowe rezultaty nie przyznają EXP.
- Bonus mastery do EXP: +0,5% co 25 poziomów profesji.

WAŻNE – ograniczenia modelu:
- Wszystkie wartości szans są liczone jako wartości oczekiwane, nie losowane przebiegi. Rzeczywisty zapis gry może mieć odchylenia.
- Warianty optymistyczne zakładają maksymalne umiejętności i odpowiedni młot od poziomu wymaganego przez grę, ale nie doliczają punktów umiejętności, złota, czasu zdobycia ani kosztu ulepszania młota.
- Finał Warsztat bez strat jest alternatywą dla innych finałów rzemiosła.
- Model nadal nie uwzględnia czasu zdobywania złota, podróży, ograniczeń ekwipunku, przerw, mikstur, mistrzostwa lokacji, towarzyszy, losowych premii do łupu ani odblokowywania lokacji/poziomu postaci. Zakłada dostęp do wszystkich obszarów i lokacji.
- Wolniejsza ścieżka craftingu nie jest wybierana wyłącznie po to, by zdobyć dodatkowy EXP.
- DPS i interwał ataku mocno wpływają na wynik. Domyślne 100 DPS / 1000 ms jest wyłącznie wartością techniczną, nie założeniem o Twojej postaci.

W tej wersji nie zmieniono EXP, receptur, kosztów ani dropów. Zmieniono wyłącznie narzędzie audytowe, testy, numer wersji i changelog.
