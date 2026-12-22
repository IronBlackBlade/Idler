# Historia zmian Velmory

## 0.5.128 – Bezpieczeństwo ekwipunku i stosów przedmiotów

- Dodano normalizację ekwipunku: historyczne duplikaty stosów są scalane, a nieprawidłowe ilości odrzucane.
- Odczyt ilości przedmiotu uwzględnia wszystkie wpisy o tym samym `itemId`.
- Dodawanie przedmiotów odrzuca wartości niefinitywne, nieprawidłowe i przekraczające bezpieczny zakres liczb całkowitych.
- Usuwanie przedmiotów jest atomowe: niewystarczająca ilość nie powoduje skasowania całego stosu.
- Zużywanie mikstur korzysta ze wspólnej funkcji usuwania przedmiotów.
- Zakup nie pobiera złota, jeśli dodanie przedmiotu do ekwipunku się nie powiedzie.
- Dodano testy regresyjne ilości, duplikatów, dużych stosów i bezpiecznego usuwania.

## 0.5.129
- Skrócono podstawowy czas warzenia mikstur o 50%.
- Gotowanie przyznaje każdą ukończoną potrawę i EXP osobno.
- Poprawiono układ rozwijanych kafelków gotowania, aby każdy zachowywał własną wysokość.


## 0.5.130 – Poprawki rozliczania offline i testów regresyjnych

- Bonusowe surowce Niedźwiedzia nie przyznają dodatkowego EXP górnictwa.
- Bonusowe ryby i przedmioty Wydry nie przyznają dodatkowego EXP wędkarstwa.
- Poprawiono przygotowanie testu proporcjonalnego bonusu Dobrego nastroju Sowy, aby odtwarzał kolejność rozliczania offline.
- Poprawiono test wejścia do lochu bez klucza: usuwa teraz faktyczną liczbę posiadanych kluczy.
- Zwiększono tekst opanowania obszaru górnictwa, zielarstwa i wędkarstwa z 11 px do 12 px.


## 0.5.131 – Testy regresyjne gotowania

- Rozszerzono test gotowania, aby sprawdzał dokładną nagrodę EXP i potrawę po pierwszej ukończonej porcji.
- Dodano sprawdzenie, że anulowanie pozostałej części zlecenia nie odbiera już gotowej potrawy ani zdobytego EXP.
- Rozszerzono test gotowania offline o kontrolę sumy EXP za wszystkie ukończone porcje.


## 0.5.132 – Poprawka zwracania składników alchemii

- Anulowanie całej kolejki zwraca składniki za wszystkie nieukończone porcje aktywnej serii, a nie tylko za jedną miksturę.
- Dodano test regresyjny obejmujący aktywną serię, ukończoną miksturę i kolejne zlecenie oczekujące w kolejce.


## 0.5.133 – Rozliczanie priorytetowej kolejki craftingu offline

- Po zmianie kolejności na podstawie priorytetu rozliczanie offline kontynuuje pracę od nowego aktywnego zlecenia.
- Pozostały czas nieobecności nie przepada, jeśli priorytetowe zlecenie może wykonać kolejne cykle przed powrotem gracza.
- Dodano izolowany test regresyjny przełączenia aktywnego zadania podczas rozliczania offline.


## 0.5.134
- Rozdzielono automatyczną kopię cykliczną (`idler_save_auto_backup`) od kopii tworzonej przed importem i synchronizacją (`idler_save_backup`).
- Dodano możliwość przywrócenia automatycznej kopii z zachowaniem bieżącego zapisu w kopii cofania.
- Przywracanie automatycznej kopii sprawdza poprawność JSON i obecność danych postaci przed zmianą zapisu.
- Reset gry usuwa również automatyczną kopię zapasową.

## [0.5.135] - STORAGE
- Zabezpieczono wczytywanie zapisu przed wyjątkiem dostępu do localStorage; w takiej sytuacji autozapis pozostaje zablokowany.
- Import i przywracanie kopii obsługują błędy pamięci bez niekontrolowanego przeładowania gry.
- Odczyt przycisków kopii zapasowych nie zatrzymuje inicjalizacji interfejsu przy błędzie pamięci.
- Dodano testy odmowy dostępu, przekroczenia limitu pamięci i nieudanej kopii automatycznej.
