# Raport balansu (symulator)

Wygenerowano: `node tools/balanceSim.js`. Model walki offline, godzina walki w docelowej lokacji, standardowy ekwipunek (krzywe z `equipmentBalance.js`), atrybuty 70% w główną statystykę i 30% w wytrzymałość, umiejętności kupowane zachłannie (z sygnaturami: sygnatury najpierw), bez mikstur i jedzenia.

Wskaźnik = exp/h budowy ÷ mediana exp/h wszystkich budów na tym poziomie (1,00 = średnio). Wartości służą do **porównań**, nie do przewidywania prawdziwego czasu gry. Model offline jest uśredniony, więc wnioski o balansie walki na żywo wymagają potwierdzenia grą.

## Średni wskaźnik klas

| Klasa | poz. 20 | poz. 35 | poz. 50 | poz. 65 | poz. 80 | poz. 100 |
|---|---:|---:|---:|---:|---:|---:|
| warrior | 1.61 | 1.81 | 1.63 | 1.86 | 1.97 | 1.54 |
| hunter | 1.90 | 1.95 | 1.89 | 1.90 | 2.11 | 1.64 |
| mage | 0.66 | 0.67 | 0.64 | 0.64 | 0.57 | 0.39 |
| guardian | 0.55 | 0.54 | 0.51 | 0.52 | 0.55 | 0.44 |
| rogue | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |

## Rozrzut podklas w tej samej klasie (najlepsza ÷ najgorsza, exp/h)

| Klasa | poz. 50 | poz. 65 | poz. 80 | poz. 100 |
|---|---:|---:|---:|---:|
| warrior | 1.08 | 1.10 | 1.16 | 1.15 |
| hunter | 1.03 | 1.05 | 1.06 | 1.06 |
| mage | 1.03 | 1.02 | 1.03 | 1.00 |
| guardian | 1.01 | 1.00 | 1.02 | 1.03 |
| rogue | 1.09 | 1.13 | 1.08 | 1.61 |

## Wpływ sygnatur (z sygnaturami ÷ bez nich)

| Poziom | Podklasa | exp/h | dps | zgony z / bez |
|---:|---|---:|---:|---:|
| 50 | guardian_bastion | 0.92 | 0.96 | 0 / 0 |
| 50 | guardian_light | 0.90 | 0.96 | 0 / 0 |
| 50 | hunter_archer | 1.02 | 1.02 | 2 / 2 |
| 50 | hunter_crossbowman | 1.04 | 1.01 | 2 / 2 |
| 50 | mage_druid | 1.03 | 1.00 | 3 / 2 |
| 50 | mage_warlock | 1.00 | 1.00 | 3 / 2 |
| 50 | rogue_assassin | 0.94 | 0.99 | 0 / 2 |
| 50 | rogue_poisoner | 1.00 | 0.97 | 0 / 2 |
| 50 | warrior_berserker | 1.14 | 1.09 | 2 / 2 |
| 50 | warrior_slayer | 1.11 | 1.12 | 2 / 2 |
| 65 | guardian_bastion | 0.96 | 0.96 | 0 / 0 |
| 65 | guardian_light | 0.96 | 0.97 | 0 / 0 |
| 65 | hunter_archer | 0.96 | 1.00 | 1 / 1 |
| 65 | hunter_crossbowman | 0.95 | 1.02 | 1 / 1 |
| 65 | mage_druid | 1.01 | 1.00 | 2 / 2 |
| 65 | mage_warlock | 1.04 | 1.00 | 2 / 2 |
| 65 | rogue_assassin | 0.97 | 0.97 | 0 / 1 |
| 65 | rogue_poisoner | 1.06 | 0.99 | 0 / 1 |
| 65 | warrior_berserker | 1.18 | 1.18 | 2 / 2 |
| 65 | warrior_slayer | 1.20 | 1.16 | 2 / 2 |
| 80 | guardian_bastion | 0.96 | 0.96 | 0 / 0 |
| 80 | guardian_light | 0.99 | 0.96 | 0 / 0 |
| 80 | hunter_archer | 1.06 | 1.02 | 1 / 1 |
| 80 | hunter_crossbowman | 1.03 | 1.03 | 1 / 1 |
| 80 | mage_druid | 0.67 | 1.00 | 16 / 16 |
| 80 | mage_warlock | 0.95 | 1.00 | 16 / 16 |
| 80 | rogue_assassin | 0.95 | 0.98 | 0 / 1 |
| 80 | rogue_poisoner | 0.97 | 0.97 | 0 / 1 |
| 80 | warrior_berserker | 1.19 | 1.21 | 1 / 1 |
| 80 | warrior_slayer | 1.11 | 1.16 | 1 / 1 |
| 100 | guardian_bastion | 0.93 | 0.99 | 0 / 0 |
| 100 | guardian_light | 1.05 | 1.05 | 0 / 0 |
| 100 | hunter_archer | 0.99 | 0.99 | 8 / 2 |
| 100 | hunter_crossbowman | 0.97 | 0.97 | 1 / 1 |
| 100 | mage_druid | 0.94 | 1.00 | 44 / 44 |
| 100 | mage_warlock | 0.97 | 1.00 | 45 / 45 |
| 100 | rogue_assassin | 0.95 | 0.98 | 0 / 2 |
| 100 | rogue_poisoner | 1.44 | 0.98 | 0 / 15 |
| 100 | warrior_berserker | 1.25 | 1.24 | 22 / 21 |
| 100 | warrior_slayer | 1.23 | 1.19 | 22 / 21 |

## Budowy odstające od mediany (wskaźnik > 1,50 lub < 0,60)

- poz. 20: **hunter** 1.90
- poz. 20: **warrior** 1.61
- poz. 20: **guardian** 0.55
- poz. 35: **hunter** 1.95
- poz. 35: **warrior** 1.81
- poz. 35: **guardian** 0.54
- poz. 50: **hunter_archer** 1.91
- poz. 50: **hunter_crossbowman** 1.86
- poz. 50: **warrior_berserker** 1.69
- poz. 50: **warrior_slayer** 1.56
- poz. 50: **guardian_bastion** 0.51
- poz. 50: **guardian_light** 0.50
- poz. 65: **warrior_berserker** 1.95
- poz. 65: **hunter_archer** 1.94
- poz. 65: **hunter_crossbowman** 1.85
- poz. 65: **warrior_slayer** 1.77
- poz. 65: **guardian_bastion** 0.52
- poz. 65: **guardian_light** 0.52
- poz. 80: **hunter_archer** 2.17
- poz. 80: **warrior_berserker** 2.12
- poz. 80: **hunter_crossbowman** 2.05
- poz. 80: **warrior_slayer** 1.82
- poz. 80: **mage_druid** 0.58
- poz. 80: **mage_warlock** 0.57
- poz. 80: **guardian_light** 0.55
- poz. 80: **guardian_bastion** 0.54
- poz. 100: **hunter_archer** 1.68
- poz. 100: **warrior_berserker** 1.65
- poz. 100: **hunter_crossbowman** 1.59
- poz. 100: **guardian_light** 0.44
- poz. 100: **guardian_bastion** 0.43
- poz. 100: **mage_warlock** 0.39
- poz. 100: **mage_druid** 0.39

## Poziom 20 (lokacja: ruins, mediana exp/h: 216394)

| Budowa | Sygn. | exp/h | wskaźnik | dps | złoto/h | zgony | skuteczność | HP | poz. sygn. |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hunter | tak | 412079 | 1.90 | 156.1 | 119249 | 6 | 0.983 | 474 | 1 |
| warrior | tak | 348775 | 1.61 | 130.7 | 85386 | 6 | 0.983 | 515 | 1 |
| rogue | tak | 216394 | 1.00 | 78.9 | 63067 | 1 | 0.997 | 474 | 1 |
| mage | tak | 142186 | 0.66 | 55.5 | 41858 | 7 | 0.981 | 488 | 1 |
| guardian | tak | 119410 | 0.55 | 43.6 | 31683 | 0 | 1 | 1002 | 1 |

## Poziom 35 (lokacja: ice, mediana exp/h: 698865)

| Budowa | Sygn. | exp/h | wskaźnik | dps | złoto/h | zgony | skuteczność | HP | poz. sygn. |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hunter | tak | 1362895 | 1.95 | 295.4 | 426956 | 3 | 0.992 | 786 | 2 |
| warrior | tak | 1265276 | 1.81 | 263.1 | 311422 | 4 | 0.989 | 869 | 2 |
| rogue | tak | 698865 | 1.00 | 151.6 | 215115 | 0 | 1 | 786 | 2 |
| mage | tak | 470083 | 0.67 | 102 | 139973 | 4 | 0.989 | 833 | 2 |
| guardian | tak | 377004 | 0.54 | 82.1 | 112191 | 0 | 1 | 1710 | 2 |

## Poziom 50 (lokacja: volcano, mediana exp/h: 2434460)

| Budowa | Sygn. | exp/h | wskaźnik | dps | złoto/h | zgony | skuteczność | HP | poz. sygn. |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hunter_archer | tak | 4638952 | 1.91 | 483 | 1343568 | 2 | 0.994 | 1098 | 2 |
| hunter_archer | nie | 4562283 | 1.87 | 474.2 | 1388913 | 2 | 0.994 | 1098 | 0 |
| hunter_crossbowman | tak | 4521342 | 1.86 | 458.2 | 1333249 | 2 | 0.994 | 1098 | 2 |
| hunter_crossbowman | nie | 4364048 | 1.79 | 453.5 | 1220352 | 2 | 0.994 | 1098 | 0 |
| warrior_berserker | tak | 4113833 | 1.69 | 409.6 | 944480 | 2 | 0.994 | 1209 | 2 |
| warrior_slayer | tak | 3804447 | 1.56 | 395.9 | 1131161 | 2 | 0.994 | 1245 | 2 |
| warrior_berserker | nie | 3611031 | 1.48 | 375.4 | 1106361 | 2 | 0.994 | 1209 | 0 |
| warrior_slayer | nie | 3412518 | 1.40 | 354.8 | 1021956 | 2 | 0.994 | 1245 | 0 |
| rogue_poisoner | nie | 2549838 | 1.05 | 265 | 770672 | 2 | 0.994 | 1098 | 0 |
| rogue_poisoner | tak | 2537312 | 1.04 | 257.6 | 745232 | 0 | 1 | 1098 | 2 |
| rogue_assassin | nie | 2490072 | 1.02 | 246.2 | 690943 | 2 | 0.994 | 1098 | 0 |
| rogue_assassin | tak | 2331607 | 0.96 | 242.6 | 686055 | 0 | 1 | 1098 | 2 |
| mage_druid | tak | 1580344 | 0.65 | 160 | 455194 | 3 | 0.992 | 1176 | 2 |
| mage_warlock | tak | 1538962 | 0.63 | 160.2 | 453666 | 3 | 0.992 | 1163 | 2 |
| mage_warlock | nie | 1540338 | 0.63 | 160.6 | 461054 | 2 | 0.994 | 1196 | 0 |
| mage_druid | nie | 1541253 | 0.63 | 160.4 | 425944 | 2 | 0.994 | 1209 | 0 |
| guardian_light | nie | 1359562 | 0.56 | 134.1 | 372500 | 0 | 1 | 2533 | 0 |
| guardian_bastion | nie | 1342272 | 0.55 | 135 | 389515 | 0 | 1 | 2612 | 0 |
| guardian_bastion | tak | 1239499 | 0.51 | 129.1 | 375275 | 0 | 1 | 2612 | 2 |
| guardian_light | tak | 1228398 | 0.50 | 128.3 | 359092 | 0 | 1 | 2533 | 2 |

## Poziom 65 (lokacja: abyss, mediana exp/h: 7802704)

| Budowa | Sygn. | exp/h | wskaźnik | dps | złoto/h | zgony | skuteczność | HP | poz. sygn. |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hunter_archer | nie | 15770768 | 2.02 | 638.1 | 4364570 | 1 | 0.997 | 1410 | 0 |
| warrior_berserker | tak | 15212422 | 1.95 | 615.5 | 3453109 | 2 | 0.994 | 1549 | 4 |
| hunter_archer | tak | 15173190 | 1.94 | 638.3 | 4681704 | 1 | 0.997 | 1410 | 3 |
| hunter_crossbowman | nie | 15147043 | 1.94 | 598.2 | 4003613 | 1 | 0.997 | 1410 | 0 |
| hunter_crossbowman | tak | 14448176 | 1.85 | 608.6 | 4196187 | 1 | 0.997 | 1410 | 4 |
| warrior_slayer | tak | 13802529 | 1.77 | 562.5 | 3916143 | 2 | 0.994 | 1591 | 3 |
| warrior_berserker | nie | 12853913 | 1.65 | 523.5 | 3625867 | 2 | 0.994 | 1549 | 0 |
| warrior_slayer | nie | 11518541 | 1.48 | 484 | 3532313 | 2 | 0.994 | 1591 | 0 |
| rogue_poisoner | tak | 8269285 | 1.06 | 326.8 | 2195446 | 0 | 1 | 1522 | 3 |
| rogue_poisoner | nie | 7832411 | 1.00 | 331.1 | 2320119 | 1 | 0.997 | 1522 | 0 |
| rogue_assassin | nie | 7594009 | 0.97 | 318.9 | 2311769 | 1 | 0.997 | 1410 | 0 |
| rogue_assassin | tak | 7336123 | 0.94 | 309.7 | 2249794 | 0 | 1 | 1410 | 3 |
| mage_druid | tak | 5015372 | 0.64 | 198.9 | 1290504 | 2 | 0.994 | 1549 | 2 |
| mage_druid | nie | 4973485 | 0.64 | 198.9 | 1335771 | 2 | 0.994 | 1549 | 0 |
| mage_warlock | tak | 4923786 | 0.63 | 199.1 | 1392254 | 2 | 0.994 | 1536 | 2 |
| mage_warlock | nie | 4718103 | 0.60 | 199.1 | 1420229 | 2 | 0.994 | 1536 | 0 |
| guardian_bastion | nie | 4217524 | 0.54 | 177.6 | 1215364 | 0 | 1 | 3591 | 0 |
| guardian_light | nie | 4178818 | 0.54 | 176.2 | 1280590 | 0 | 1 | 3395 | 0 |
| guardian_bastion | tak | 4043518 | 0.52 | 171.2 | 1169043 | 0 | 1 | 3370 | 3 |
| guardian_light | tak | 4024413 | 0.52 | 170.2 | 1257557 | 0 | 1 | 3269 | 3 |

## Poziom 80 (lokacja: sunkenKingdom, mediana exp/h: 13905634)

| Budowa | Sygn. | exp/h | wskaźnik | dps | złoto/h | zgony | skuteczność | HP | poz. sygn. |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hunter_archer | tak | 30122816 | 2.17 | 844 | 11645484 | 1 | 0.997 | 1722 | 3 |
| warrior_berserker | tak | 29482059 | 2.12 | 821.4 | 9084934 | 1 | 0.997 | 1890 | 4 |
| hunter_archer | nie | 28442883 | 2.05 | 825.8 | 11005136 | 1 | 0.997 | 1722 | 0 |
| hunter_crossbowman | tak | 28479430 | 2.05 | 802.5 | 11043903 | 1 | 0.997 | 1722 | 4 |
| hunter_crossbowman | nie | 27630718 | 1.99 | 778.4 | 10736400 | 1 | 0.997 | 1722 | 0 |
| warrior_slayer | tak | 25375621 | 1.82 | 735.4 | 9562400 | 1 | 0.997 | 1972 | 3 |
| warrior_berserker | nie | 24708524 | 1.78 | 680.5 | 9253947 | 1 | 0.997 | 1959 | 0 |
| warrior_slayer | nie | 22764349 | 1.64 | 632.4 | 8561911 | 1 | 0.997 | 1972 | 0 |
| rogue_poisoner | nie | 14913144 | 1.07 | 432.2 | 5717301 | 1 | 0.997 | 1928 | 0 |
| rogue_poisoner | tak | 14471816 | 1.04 | 419.7 | 5695821 | 0 | 1 | 1928 | 3 |
| rogue_assassin | nie | 14101672 | 1.01 | 396.7 | 5443220 | 1 | 0.997 | 1790 | 0 |
| rogue_assassin | tak | 13339451 | 0.96 | 387.4 | 5579186 | 0 | 1 | 1722 | 3 |
| mage_druid | nie | 12129456 | 0.87 | 229 | 3348870 | 16 | 0.956 | 1890 | 0 |
| mage_warlock | nie | 8296674 | 0.60 | 229.2 | 3082396 | 16 | 0.956 | 1876 | 0 |
| mage_druid | tak | 8102150 | 0.58 | 229 | 3107391 | 16 | 0.956 | 1890 | 3 |
| mage_warlock | tak | 7890121 | 0.57 | 229.2 | 3159155 | 16 | 0.956 | 1876 | 3 |
| guardian_bastion | nie | 7815917 | 0.56 | 226.7 | 3089668 | 0 | 1 | 4398 | 0 |
| guardian_light | nie | 7740964 | 0.56 | 224.5 | 3103977 | 0 | 1 | 4160 | 0 |
| guardian_light | tak | 7665047 | 0.55 | 216 | 3009059 | 0 | 1 | 4160 | 3 |
| guardian_bastion | tak | 7479002 | 0.54 | 217.5 | 2898367 | 0 | 1 | 4398 | 3 |

## Poziom 100 (lokacja: crystalPeaks, mediana exp/h: 37190354)

| Budowa | Sygn. | exp/h | wskaźnik | dps | złoto/h | zgony | skuteczność | HP | poz. sygn. |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hunter_archer | nie | 62907581 | 1.69 | 1126 | 56142581 | 2 | 0.994 | 2138 | 0 |
| hunter_archer | tak | 62573347 | 1.68 | 1120.2 | 55911233 | 8 | 0.978 | 2138 | 4 |
| warrior_berserker | tak | 61210587 | 1.65 | 1053.3 | 42711959 | 22 | 0.939 | 2429 | 5 |
| hunter_crossbowman | nie | 60574446 | 1.63 | 1086.2 | 55079293 | 1 | 0.997 | 2138 | 0 |
| hunter_crossbowman | tak | 59050433 | 1.59 | 1058.5 | 50872853 | 1 | 0.997 | 2138 | 5 |
| warrior_slayer | tak | 53335872 | 1.43 | 922 | 46788384 | 22 | 0.939 | 2443 | 4 |
| warrior_berserker | nie | 49070894 | 1.32 | 848 | 42857881 | 21 | 0.942 | 2515 | 0 |
| rogue_poisoner | tak | 45829382 | 1.23 | 537.4 | 27929933 | 0 | 1 | 2394 | 4 |
| warrior_slayer | nie | 43376954 | 1.17 | 777 | 41674552 | 21 | 0.942 | 2486 | 0 |
| rogue_poisoner | nie | 31716539 | 0.85 | 547.8 | 27935238 | 15 | 0.958 | 2394 | 0 |
| rogue_assassin | nie | 29947464 | 0.81 | 520.6 | 26379549 | 2 | 0.994 | 2223 | 0 |
| rogue_assassin | tak | 28551326 | 0.77 | 512.3 | 24624453 | 0 | 1 | 2223 | 4 |
| guardian_bastion | nie | 17334145 | 0.47 | 292.2 | 14149102 | 0 | 1 | 5810 | 0 |
| guardian_light | tak | 16502299 | 0.44 | 296.1 | 15850871 | 0 | 1 | 5371 | 4 |
| guardian_bastion | tak | 16087393 | 0.43 | 289.6 | 13863647 | 0 | 1 | 5666 | 3 |
| guardian_light | nie | 15649899 | 0.42 | 281 | 13498281 | 0 | 1 | 5371 | 0 |
| mage_druid | nie | 15227090 | 0.41 | 259.3 | 12531305 | 44 | 0.878 | 2386 | 0 |
| mage_warlock | nie | 14881170 | 0.40 | 258.8 | 13038019 | 45 | 0.875 | 2330 | 0 |
| mage_warlock | tak | 14413552 | 0.39 | 258.8 | 12355045 | 45 | 0.875 | 2330 | 3 |
| mage_druid | tak | 14368274 | 0.39 | 259.3 | 13465322 | 44 | 0.878 | 2386 | 3 |


# Walidacja: walka na żywo vs model offline (poz. 50, 90 s czasu gry)

| Podklasa | exp na żywo | zgony na żywo | exp/h model offline | ranga żywo | ranga model |
|---|---:|---:|---:|---:|---:|
| warrior_berserker | 35940 | 0 | 4113833 | 4 | 3 |
| warrior_slayer | 42930 | 0 | 3804447 | 2 | 4 |
| hunter_archer | 36465 | 0 | 4638952 | 3 | 1 |
| hunter_crossbowman | 43500 | 0 | 4521342 | 1 | 2 |
| mage_warlock | 29190 | 0 | 1538962 | 8 | 8 |
| mage_druid | 30429 | 0 | 1580344 | 6 | 7 |
| guardian_bastion | 23718 | 0 | 1239499 | 9 | 9 |
| guardian_light | 18535 | 0 | 1228398 | 10 | 10 |
| rogue_poisoner | 29445 | 0 | 2537312 | 7 | 5 |
| rogue_assassin | 31403 | 0 | 2331607 | 5 | 6 |

Korelacja rang (Spearman): **0.90** (1 = identyczny ranking, 0 = brak związku).
