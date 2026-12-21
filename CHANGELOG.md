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
