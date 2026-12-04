# Towarzysze (zwierzaki)

Ekran: menu **Postać → 🐾 Towarzysze**. Jeden aktywny towarzysz naraz, zmiana tylko poza walką.

## Pliki

- `js/core/companionCore.js` – czysta logika i dane (8 towarzyszy, poziomy, bonusy, karmienie, jaja). Testy: `tests/companionCore.test.js`.
- `js/companions.js` – część zależna od gry: stan w `player.companions`, EXP, jaja, karmienie, regeneracja, premia offline, podpięcie pod zdarzenia (nakładki na `rollLoot`, `tryGrantDungeonKey`, `tryOpenAutomaticHuntingChest`, `complete…Cycle`, `getGoblinHideoutKeyDropChance`).
- `js/ui/companionsUI.js` + styl „Towarzysze” w `css/theme.css` – ekran.
- Testy w grze: `tests/companions.test.js`.

## Stan w zapisie

`player.companions = { owned: { id: { level, exp, fed, growthEndsAt } }, activeId, eggs: [{ tier, kills }] }`. Zapis nie wymaga migracji SQL: brak pola albo zepsute dane naprawia `normalizeCompanionState`. Stary format `{ exp }` (łączny EXP) jest zamieniany na poziom i resztę EXP-a.

## Bonusy (wartość = max × poziom / 10)

| Bonus | Gdzie działa |
|---|---|
| `encounterLuck` (Lis, Orzeł) | mnożnik szans: złoty potwór, skarb, szczęśliwe znalezisko (`randomEncounters.js`) |
| `hpRegen` (Wilk, Feniks) | % maks. HP na sekundę, tylko gdy nie walczysz i nie umarłeś; offline w zawodach leczy za cały czas nieobecności |
| `offlineReward` (Sowa, Feniks) | % dodatkowego złota i EXP-a zdobytych offline (sekcja „Towarzysz” w raporcie) |
| `dungeonKey` (Smoczek, Orzeł) | mnożnik szansy na klucz lochu (nakładka na `getGoblinHideoutKeyDropChance`, widoczna też w dzienniku bossów; limit 100%) |
| `baitSave` (Wydra) | szansa, że przynęta nie zostanie zużyta (online i offline) |
| `rareLoot` (Niedźwiedź) | zwiększa mnożnik łupu ze złotych potworów (×2 → do ×3) |

Bonusy celowo nie powtarzają umiejętności ani przedmiotów (sprawdzone grepem w `skillsData.js` i `professionTools.js`).

## Zdobywanie i rozwój

- Jajo: 1% po bossie (także po bossie lochu, online i offline), 0,1% ze skrzyni łowieckiej, 15% jaj jest rzadkich (Orzeł, Feniks). Kolejka do 5 jaj. Offline walka nie losuje bossów, więc co 50 offline-owych zabójstw liczy się jako jeden wirtualny rzut jak po bossie (`offlineKillsPerBoss`).
- Wykluwanie: pierwsze jajo w kolejce wykluwa się po 1500 zabójstwach (także offline). Duplikat daje 1000 EXP posiadanemu towarzyszowi.
- Awans wymaga **jednocześnie** dwóch pełnych pasków: EXP z aktywności (250 × poziom²) i nakarmienia (60 × poziom). Gdy oba są pełne, zaczyna się **wzrost** (licznik czasu; liczy się też za czas nieobecności, a towarzysz nie musi być aktywny): poziom 2 po 1 godz., 3 po 3 godz., 4 po 6 godz., 5 po 12 godz., 6 po 1 dniu, 7 po 2 dniach, 8 po 3 dniach, 9 po 5 dniach, 10 po 7 dniach (`GROWTH_DURATIONS_MS`). W trakcie wzrostu paski są pełne i nic się nie dokłada, a bonusy działają jak na bieżącym poziomie. Po wzroście poziom rośnie, a oba paski zerują się. Nadmiar ponad pełny pasek nie jest przechowywany, a karmienie zabiera tylko tyle sztuk, ile mieści się w pasku. Do poziomu 10 łącznie 71 250 EXP i 2700 pokarmu.
- EXP z aktywności dostaje tylko aktywny: 1 za zabicie, 10 za bossa (także boss lochu; zabójstwa w lochach, również offline, liczą się też do wykluwania jaj), 2 za cykl górnictwa/zielarstwa/łowienia, 1000 za duplikat jaja (w granicach paska).
- Karmienie nie daje EXP-a, tylko pokarm: ulubiona kategoria (zioła, potrawy, ryby, wytopione lub rzemieślnicze materiały) = ⌊√wartość × 2⌋, pozostałe jadalne = ⌊√wartość × 0,5⌋ (ulubione daje więc 4× więcej). Pierwiastek sprawia, że drogi przedmiot nie zapełnia paska jedną sztuką. Karmić można każdego posiadanego towarzysza, także nieaktywnego.
- Wszystkie stałe w `COMPANION_RULES`.

### Czas wzrostu a zegar systemowy

Wzrost to **licznik pozostałego czasu** (`growthRemainingMs`), nie data końca. Zmniejszają go dwie rzeczy: tiki gry co sekundę (zegar monotoniczny `performance.now()`, nie `Date.now()`; jeden tik liczy najwyżej 60 s) oraz czas nieobecności zaliczony przez moduł offline (`applyCompanionOfflineProgress` w `simulateOfflineProgress`). Zmiana zegara systemowego podczas gry niczego nie skraca ani nie wydłuża. Czas nieobecności gra jednak zawsze wylicza z różnicy zegara między zapisem a powrotem (tak samo jak wszystkie nagrody offline), więc przestawienie zegara w przód przy zamkniętej grze zaliczy ten czas także towarzyszom. Bez serwera czasu nie da się tego uniknąć. Stary zapis z datą końca wzrostu (wersja 0.1.52) jest jednorazowo zamieniany na pozostały czas.

## Offline

Za czas nieobecności towarzysze dostają: wzrost o całą nieobecność (też gdy nie było innych nagród), EXP aktywnego (zabicia, bossy i cykle zawodów zgłoszone przez moduły offline przez `recordOfflineCompanionStats`), jaja z bossów i skrzyń oraz postęp wykluwania od zabójstw. Wydra oszczędza przynęty także offline, a Sowa, Feniks i Wilk działają jak opisano wyżej. Wszystko pojawia się w sekcji „Towarzysz” raportu offline.

## Czego nie ma (świadomie)

Offline w lochach nie liczy zabójstw ani EXP-a towarzysza (moduł `offlineDungeons.js` nie zgłasza statystyk).



#
#
 
B
a
l
a
n
s
 
(
s
z
a
c
u
n
e
k
)




Z
a
ł
o
ż
e
n
i
a
 
z
 
p
o
m
i
a
r
ó
w
 
o
f
f
l
i
n
e
-
o
w
e
g
o
 
m
o
d
e
l
u
 
w
a
l
k
i
:
 
o
k
.
 
1
3
0
0
 
z
a
b
ó
j
s
t
w
/
h
,
 
o
k
.
 
4
5
 
s
k
r
z
y
ń
/
h
,
 
o
k
.
 
5
0
 
z
a
b
ó
j
s
t
w
 
n
a
 
b
o
s
s
a
 
o
n
l
i
n
e
.
 
W
a
r
t
o
ś
c
i
 
t
o
 
*
*
s
z
a
c
u
n
k
i
 
z
 
m
o
d
e
l
u
*
*
,
 
n
i
e
 
z
 
d
ł
u
g
i
e
j
 
g
r
y
 
n
a
 
ż
y
w
o
.




|
 
C
o
 
|
 
W
y
n
i
k
 
|


|
-
-
-
|
-
-
-
|


|
 
E
X
P
 
d
o
 
p
o
z
i
o
m
u
 
1
0
 
(
ł
ą
c
z
n
i
e
)
 
|
 
o
k
.
 
5
5
 
h
 
w
a
l
k
i
 
|


|
 
P
o
k
a
r
m
 
d
o
 
p
o
z
i
o
m
u
 
1
0
 
|
 
o
k
.
 
2
2
5
 
u
l
u
b
i
o
n
y
c
h
 
z
i
ó
ł
 
w
 
s
u
m
i
e
 
(
5
–
4
5
 
n
a
 
p
o
z
i
o
m
)
 
|


|
 
W
z
r
o
s
t
 
d
o
 
p
o
z
i
o
m
u
 
1
0
 
|
 
o
k
.
 
1
9
 
d
n
i
 
(
4
5
4
 
h
)
 
|


|
 
W
y
k
l
u
w
a
n
i
e
 
j
e
d
n
e
g
o
 
j
a
j
a
 
|
 
o
k
.
 
7
0
 
m
i
n
 
w
a
l
k
i
 
|


|
 
N
o
w
e
 
j
a
j
o
 
o
n
l
i
n
e
 
|
 
o
k
.
 
1
 
n
a
 
3
,
3
 
h
 
|


|
 
W
s
z
y
s
c
y
 
z
w
y
k
l
i
 
t
o
w
a
r
z
y
s
z
e
 
|
 
o
k
.
 
1
7
 
j
a
j
,
 
o
k
.
 
5
6
 
h
 
|


|
 
O
b
a
 
r
z
a
d
k
i
e
 
|
 
o
k
.
 
2
0
 
j
a
j
,
 
o
k
.
 
6
5
 
h
 
|




S
t
a
ł
e
 
s
t
r
o
i
 
s
i
ę
 
w
 
`
C
O
M
P
A
N
I
O
N
_
R
U
L
E
S
`
 
(
`
j
s
/
c
o
r
e
/
c
o
m
p
a
n
i
o
n
C
o
r
e
.
j
s
`
)
;
 
t
e
s
t
y
 
b
i
o
r
ą
 
p
r
o
g
i
 
z
 
r
e
g
u
ł
,
 
w
i
ę
c
 
z
m
i
a
n
a
 
l
i
c
z
b
 
i
c
h
 
n
i
e
 
p
s
u
j
e
.

