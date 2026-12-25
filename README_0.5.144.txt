VELMORA 0.5.144 – PLIKI DO PODMIANY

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

WAŻNE – zakres symulacji:
- Symulator ładuje aktualne dane gry, a receptury dynamiczne modyfikuje w tej samej kolejności co gra.
- Uwzględnia źródła surowców z przeciwników, bossów, górnictwa, zielarstwa, łowienia i kupca.
- Przetworzone półprodukty pozostają natychmiastowe, ale czas zdobycia ich składników jest liczony.
- Raport pokazuje wariant bazowy oraz optymistyczny wariant bonusów EXP z młota i drzewka rzemiosła.
- Wariant bonusowy zakłada dostępność maksymalnych bonusów i nie dolicza czasu ani kosztów zdobycia narzędzi/umiejętności.
- Model nie uwzględnia jeszcze odzyskiwania materiałów, dodatkowych rezultatów, czasu zdobywania złota, podróży, mistrzostwa lokacji, towarzyszy, przerw ani pełnego rozwoju postaci. Zakłada dostęp do wszystkich obszarów i lokacji.
- DPS i interwał ataku mocno wpływają na wynik. Domyślne 100 DPS / 1000 ms jest wyłącznie wartością techniczną do uruchomienia symulacji, nie założeniem o Twojej postaci.

W tej wersji nie zmieniono EXP, receptur, kosztów ani dropów. Dodano wyłącznie narzędzie audytowe i testy.
