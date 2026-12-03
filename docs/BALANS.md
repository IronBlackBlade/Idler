# Raport balansu (symulator)

Wygenerowano: `node tools/balanceSim.js`. Model walki offline, godzina walki w docelowej lokacji, standardowy ekwipunek (krzywe z `equipmentBalance.js`), atrybuty 70% w główną statystykę i 30% w wytrzymałość (Strażnik w całości w wytrzymałość), umiejętności kupowane zachłannie (z sygnaturami: sygnatury najpierw), bez mikstur i jedzenia.

Wskaźnik = exp/h budowy ÷ mediana exp/h wszystkich budów na tym poziomie (1,00 = średnio). Wartości służą do **porównań**, nie do przewidywania prawdziwego czasu gry. Model offline jest uśredniony, więc wnioski o balansie walki na żywo wymagają potwierdzenia grą.

## Średni wskaźnik klas

| Klasa | poz. 20 | poz. 35 | poz. 50 | poz. 65 | poz. 80 | poz. 100 |
|---|---:|---:|---:|---:|---:|---:|
| warrior | 0.94 | 1.00 | 0.98 | 1.05 | 1.06 | 1.05 |
| hunter | 1.13 | 1.12 | 1.14 | 1.11 | 1.12 | 1.16 |
| mage | 1.00 | 0.96 | 1.02 | 1.01 | 0.99 | 1.02 |
| guardian | 0.95 | 0.94 | 0.89 | 0.90 | 0.90 | 0.95 |
| rogue | 1.04 | 1.01 | 1.01 | 0.98 | 0.96 | 0.98 |

## Rozrzut podklas w tej samej klasie (najlepsza ÷ najgorsza, exp/h)

| Klasa | poz. 50 | poz. 65 | poz. 80 | poz. 100 |
|---|---:|---:|---:|---:|
| warrior | 1.03 | 1.10 | 1.12 | 1.14 |
| hunter | 1.05 | 1.05 | 1.05 | 1.06 |
| mage | 1.01 | 1.02 | 1.02 | 1.04 |
| guardian | 1.00 | 1.00 | 1.00 | 1.02 |
| rogue | 1.07 | 1.05 | 1.08 | 1.05 |

## Wpływ sygnatur (z sygnaturami ÷ bez nich)

| Poziom | Podklasa | exp/h | dps | zgony z / bez |
|---:|---|---:|---:|---:|
| 50 | guardian_bastion | 0.95 | 0.95 | 0 / 0 |
| 50 | guardian_light | 0.96 | 0.96 | 0 / 0 |
| 50 | hunter_archer | 1.02 | 1.02 | 2 / 2 |
| 50 | hunter_crossbowman | 1.01 | 1.01 | 2 / 2 |
| 50 | mage_druid | 0.97 | 0.97 | 0 / 0 |
| 50 | mage_warlock | 0.97 | 0.97 | 0 / 0 |
| 50 | rogue_assassin | 0.99 | 0.99 | 0 / 2 |
| 50 | rogue_poisoner | 0.97 | 0.97 | 0 / 2 |
| 50 | warrior_berserker | 1.09 | 1.09 | 2 / 2 |
| 50 | warrior_slayer | 1.12 | 1.12 | 2 / 2 |
| 65 | guardian_bastion | 0.96 | 0.96 | 0 / 0 |
| 65 | guardian_light | 0.97 | 0.97 | 0 / 0 |
| 65 | hunter_archer | 1.00 | 1.00 | 1 / 1 |
| 65 | hunter_crossbowman | 1.02 | 1.02 | 1 / 1 |
| 65 | mage_druid | 0.97 | 0.97 | 0 / 0 |
| 65 | mage_warlock | 0.97 | 0.97 | 0 / 0 |
| 65 | rogue_assassin | 0.97 | 0.97 | 0 / 1 |
| 65 | rogue_poisoner | 0.99 | 0.99 | 0 / 1 |
| 65 | warrior_berserker | 1.18 | 1.18 | 2 / 2 |
| 65 | warrior_slayer | 1.16 | 1.16 | 2 / 2 |
| 80 | guardian_bastion | 0.96 | 0.96 | 0 / 0 |
| 80 | guardian_light | 0.96 | 0.96 | 0 / 0 |
| 80 | hunter_archer | 1.02 | 1.02 | 1 / 1 |
| 80 | hunter_crossbowman | 1.03 | 1.03 | 1 / 1 |
| 80 | mage_druid | 0.96 | 0.96 | 0 / 0 |
| 80 | mage_warlock | 0.96 | 0.96 | 0 / 0 |
| 80 | rogue_assassin | 0.98 | 0.98 | 0 / 1 |
| 80 | rogue_poisoner | 0.97 | 0.97 | 0 / 1 |
| 80 | warrior_berserker | 1.21 | 1.21 | 1 / 1 |
| 80 | warrior_slayer | 1.16 | 1.16 | 1 / 1 |
| 100 | guardian_bastion | 0.99 | 0.99 | 0 / 0 |
| 100 | guardian_light | 1.06 | 1.05 | 0 / 0 |
| 100 | hunter_archer | 0.99 | 0.99 | 8 / 2 |
| 100 | hunter_crossbowman | 0.97 | 0.97 | 1 / 1 |
| 100 | mage_druid | 1.03 | 1.03 | 0 / 0 |
| 100 | mage_warlock | 0.94 | 0.94 | 0 / 0 |
| 100 | rogue_assassin | 0.99 | 0.99 | 0 / 2 |
| 100 | rogue_poisoner | 0.98 | 0.98 | 0 / 15 |
| 100 | warrior_berserker | 1.24 | 1.24 | 22 / 21 |
| 100 | warrior_slayer | 1.19 | 1.19 | 22 / 21 |

## Budowy odstające od mediany (wskaźnik > 1,50 lub < 0,60)

Brak.

## Poziom 20 (lokacja: ruins, mediana exp/h: 369329)

| Budowa | Sygn. | exp/h | wskaźnik | dps | złoto/h | zgony | skuteczność | HP | poz. sygn. |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hunter | tak | 416795 | 1.13 | 156.1 | 102420 | 6 | 0.983 | 474 | 1 |
| rogue | tak | 383104 | 1.04 | 143.6 | 94317 | 1 | 0.997 | 474 | 1 |
| mage | tak | 369329 | 1.00 | 138.4 | 90383 | 7 | 0.981 | 488 | 1 |
| guardian | tak | 351204 | 0.95 | 131.6 | 86733 | 0 | 1 | 1002 | 1 |
| warrior | tak | 348775 | 0.94 | 130.7 | 85386 | 6 | 0.983 | 515 | 1 |

## Poziom 35 (lokacja: ice, mediana exp/h: 1265276)

| Budowa | Sygn. | exp/h | wskaźnik | dps | złoto/h | zgony | skuteczność | HP | poz. sygn. |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hunter | tak | 1420929 | 1.12 | 295.4 | 352325 | 3 | 0.992 | 786 | 2 |
| rogue | tak | 1271977 | 1.01 | 264.6 | 312663 | 0 | 1 | 786 | 2 |
| warrior | tak | 1265276 | 1.00 | 263.1 | 311422 | 4 | 0.989 | 869 | 2 |
| mage | tak | 1220474 | 0.96 | 253.8 | 299710 | 4 | 0.989 | 833 | 2 |
| guardian | tak | 1189180 | 0.94 | 247.3 | 292230 | 0 | 1 | 1710 | 2 |

## Poziom 50 (lokacja: volcano, mediana exp/h: 4160781)

| Budowa | Sygn. | exp/h | wskaźnik | dps | złoto/h | zgony | skuteczność | HP | poz. sygn. |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hunter_archer | tak | 4849151 | 1.17 | 483 | 1113626 | 2 | 0.994 | 1098 | 2 |
| hunter_archer | nie | 4759524 | 1.14 | 474.1 | 1096155 | 2 | 0.994 | 1098 | 0 |
| hunter_crossbowman | tak | 4598690 | 1.11 | 458.1 | 1056330 | 2 | 0.994 | 1098 | 2 |
| hunter_crossbowman | nie | 4552254 | 1.09 | 453.5 | 1046795 | 2 | 0.994 | 1098 | 0 |
| rogue_poisoner | nie | 4469466 | 1.07 | 445 | 1024760 | 2 | 0.994 | 1098 | 0 |
| mage_warlock | nie | 4357899 | 1.05 | 434.2 | 1002004 | 0 | 1 | 1196 | 0 |
| mage_druid | nie | 4323290 | 1.04 | 430.6 | 994387 | 0 | 1 | 1209 | 0 |
| rogue_poisoner | tak | 4341818 | 1.04 | 432.4 | 997068 | 0 | 1 | 1098 | 2 |
| mage_warlock | tak | 4235529 | 1.02 | 421.8 | 972775 | 0 | 1 | 1163 | 2 |
| mage_druid | tak | 4207729 | 1.01 | 419 | 968232 | 0 | 1 | 1176 | 2 |
| warrior_berserker | tak | 4113833 | 0.99 | 409.6 | 944480 | 2 | 0.994 | 1209 | 2 |
| rogue_assassin | nie | 4134350 | 0.99 | 411.8 | 949998 | 2 | 0.994 | 1098 | 0 |
| rogue_assassin | tak | 4074129 | 0.98 | 405.9 | 935845 | 0 | 1 | 1098 | 2 |
| warrior_slayer | tak | 3976776 | 0.96 | 395.9 | 913689 | 2 | 0.994 | 1245 | 2 |
| guardian_bastion | nie | 3886704 | 0.93 | 387.2 | 895359 | 0 | 1 | 2612 | 0 |
| guardian_light | nie | 3879896 | 0.93 | 386.4 | 889687 | 0 | 1 | 2533 | 0 |
| warrior_berserker | nie | 3769308 | 0.91 | 375.4 | 866619 | 2 | 0.994 | 1209 | 0 |
| guardian_bastion | tak | 3710724 | 0.89 | 369.6 | 852961 | 0 | 1 | 2612 | 2 |
| guardian_light | tak | 3710724 | 0.89 | 369.6 | 852961 | 0 | 1 | 2533 | 2 |
| warrior_slayer | nie | 3561840 | 0.86 | 354.8 | 818145 | 2 | 0.994 | 1245 | 0 |

## Poziom 65 (lokacja: abyss, mediana exp/h: 13884933)

| Budowa | Sygn. | exp/h | wskaźnik | dps | złoto/h | zgony | skuteczność | HP | poz. sygn. |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hunter_archer | tak | 15773320 | 1.14 | 638.3 | 3577638 | 1 | 0.997 | 1410 | 3 |
| hunter_archer | nie | 15765364 | 1.14 | 638.1 | 3579970 | 1 | 0.997 | 1410 | 0 |
| warrior_berserker | tak | 15212422 | 1.10 | 615.5 | 3453109 | 2 | 0.994 | 1549 | 4 |
| hunter_crossbowman | tak | 15034636 | 1.08 | 608.6 | 3415122 | 1 | 0.997 | 1410 | 4 |
| hunter_crossbowman | nie | 14779983 | 1.06 | 598.2 | 3357133 | 1 | 0.997 | 1410 | 0 |
| mage_druid | nie | 14551952 | 1.05 | 588.9 | 3305736 | 0 | 1 | 1549 | 0 |
| mage_warlock | nie | 14246992 | 1.03 | 576.9 | 3237818 | 0 | 1 | 1536 | 0 |
| mage_druid | tak | 14129672 | 1.02 | 572 | 3209764 | 0 | 1 | 1549 | 2 |
| rogue_poisoner | nie | 14051458 | 1.01 | 568.6 | 3192921 | 1 | 0.997 | 1522 | 0 |
| warrior_slayer | tak | 13892216 | 1.00 | 562.4 | 3155554 | 2 | 0.994 | 1591 | 3 |
| mage_warlock | tak | 13877650 | 1.00 | 561.8 | 3164454 | 0 | 1 | 1536 | 2 |
| rogue_poisoner | tak | 13863697 | 1.00 | 561.1 | 3153067 | 0 | 1 | 1522 | 3 |
| rogue_assassin | nie | 13566571 | 0.98 | 548.9 | 3082899 | 1 | 0.997 | 1410 | 0 |
| rogue_assassin | tak | 13147596 | 0.95 | 531.9 | 2987796 | 0 | 1 | 1410 | 3 |
| guardian_bastion | nie | 12987741 | 0.94 | 525.9 | 2965126 | 0 | 1 | 3591 | 0 |
| warrior_berserker | nie | 12934069 | 0.93 | 523.4 | 2942355 | 2 | 0.994 | 1549 | 0 |
| guardian_light | nie | 12934069 | 0.93 | 523.4 | 2942355 | 0 | 1 | 3395 | 0 |
| guardian_bastion | tak | 12517297 | 0.90 | 506.8 | 2843390 | 0 | 1 | 3370 | 3 |
| guardian_light | tak | 12490491 | 0.90 | 505.4 | 2843089 | 0 | 1 | 3269 | 3 |
| warrior_slayer | nie | 11951442 | 0.86 | 484 | 2717428 | 2 | 0.994 | 1591 | 0 |

## Poziom 80 (lokacja: sunkenKingdom, mediana exp/h: 26312848)

| Budowa | Sygn. | exp/h | wskaźnik | dps | złoto/h | zgony | skuteczność | HP | poz. sygn. |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hunter_archer | tak | 30286594 | 1.15 | 844 | 9330040 | 1 | 0.997 | 1722 | 3 |
| hunter_archer | nie | 29636650 | 1.13 | 825.7 | 9130248 | 1 | 0.997 | 1722 | 0 |
| warrior_berserker | tak | 29482059 | 1.12 | 821.4 | 9084934 | 1 | 0.997 | 1890 | 4 |
| hunter_crossbowman | tak | 28804973 | 1.09 | 802.5 | 8869671 | 1 | 0.997 | 1722 | 4 |
| hunter_crossbowman | nie | 27936331 | 1.06 | 778.3 | 8648032 | 1 | 0.997 | 1722 | 0 |
| mage_druid | nie | 27534186 | 1.05 | 767.3 | 8488605 | 0 | 1 | 1890 | 0 |
| mage_warlock | nie | 27062915 | 1.03 | 753.8 | 8342998 | 0 | 1 | 1876 | 0 |
| rogue_poisoner | nie | 27054010 | 1.03 | 753.4 | 8380196 | 1 | 0.997 | 1928 | 0 |
| warrior_slayer | tak | 26405046 | 1.00 | 735.4 | 8180550 | 1 | 0.997 | 1972 | 3 |
| mage_druid | tak | 26405046 | 1.00 | 735.5 | 8180550 | 0 | 1 | 1890 | 3 |
| rogue_poisoner | tak | 26220650 | 1.00 | 730.1 | 8095715 | 0 | 1 | 1928 | 3 |
| mage_warlock | tak | 25858407 | 0.98 | 720.7 | 7964531 | 0 | 1 | 1876 | 3 |
| rogue_assassin | nie | 24814978 | 0.94 | 691.7 | 7649082 | 1 | 0.997 | 1790 | 0 |
| warrior_berserker | nie | 24414760 | 0.93 | 680.5 | 7523598 | 1 | 0.997 | 1959 | 0 |
| guardian_bastion | nie | 24577063 | 0.93 | 685.1 | 7579118 | 0 | 1 | 4398 | 0 |
| guardian_light | nie | 24403683 | 0.93 | 680.1 | 7512883 | 0 | 1 | 4160 | 0 |
| rogue_assassin | tak | 24225530 | 0.92 | 674.6 | 7472818 | 0 | 1 | 1722 | 3 |
| guardian_bastion | tak | 23576565 | 0.90 | 656.7 | 7280625 | 0 | 1 | 4398 | 3 |
| guardian_light | tak | 23469220 | 0.89 | 653.8 | 7246971 | 0 | 1 | 4160 | 3 |
| warrior_slayer | nie | 22699049 | 0.86 | 632.4 | 6998058 | 1 | 0.997 | 1972 | 0 |

## Poziom 100 (lokacja: crystalPeaks, mediana exp/h: 54653635)

| Budowa | Sygn. | exp/h | wskaźnik | dps | złoto/h | zgony | skuteczność | HP | poz. sygn. |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hunter_archer | nie | 65406490 | 1.20 | 1125.9 | 45667636 | 2 | 0.994 | 2138 | 0 |
| hunter_archer | tak | 65065177 | 1.19 | 1120.2 | 45436912 | 8 | 0.978 | 2138 | 4 |
| hunter_crossbowman | nie | 63108185 | 1.15 | 1086 | 44053753 | 1 | 0.997 | 2138 | 0 |
| hunter_crossbowman | tak | 61499574 | 1.13 | 1058.4 | 42943611 | 1 | 0.997 | 2138 | 5 |
| warrior_berserker | tak | 61210587 | 1.12 | 1053.3 | 42711959 | 22 | 0.939 | 2429 | 5 |
| mage_warlock | nie | 57732561 | 1.06 | 993.5 | 40303923 | 0 | 1 | 2330 | 0 |
| mage_druid | tak | 56745160 | 1.04 | 976 | 39644554 | 0 | 1 | 2386 | 3 |
| rogue_poisoner | nie | 55799436 | 1.02 | 960.3 | 38983816 | 15 | 0.958 | 2394 | 0 |
| mage_druid | nie | 55293159 | 1.01 | 951.4 | 38642626 | 0 | 1 | 2386 | 0 |
| mage_warlock | tak | 54543520 | 1.00 | 938.3 | 38114518 | 0 | 1 | 2330 | 3 |
| rogue_poisoner | tak | 54763749 | 1.00 | 942.7 | 38353043 | 0 | 1 | 2394 | 4 |
| warrior_slayer | tak | 53587882 | 0.98 | 922 | 37448637 | 22 | 0.939 | 2443 | 4 |
| rogue_assassin | nie | 53104923 | 0.97 | 913.7 | 37202055 | 2 | 0.994 | 2223 | 0 |
| guardian_light | tak | 52623799 | 0.96 | 905.3 | 36883876 | 0 | 1 | 5371 | 4 |
| rogue_assassin | tak | 52403571 | 0.96 | 901.4 | 36645351 | 0 | 1 | 2223 | 4 |
| guardian_bastion | nie | 51794569 | 0.95 | 891.9 | 36215985 | 0 | 1 | 5810 | 0 |
| guardian_bastion | tak | 51386243 | 0.94 | 884.1 | 35918601 | 0 | 1 | 5666 | 3 |
| guardian_light | nie | 49837577 | 0.91 | 858.3 | 34811343 | 0 | 1 | 5371 | 0 |
| warrior_berserker | nie | 49278056 | 0.90 | 848 | 34442921 | 21 | 0.942 | 2515 | 0 |
| warrior_slayer | nie | 45142833 | 0.83 | 776.9 | 31552456 | 21 | 0.942 | 2486 | 0 |


# Walidacja: walka na żywo vs model offline (poz. 50, 90 s czasu gry)

| Podklasa | exp na żywo | zgony na żywo | exp/h model offline | ranga żywo | ranga model |
|---|---:|---:|---:|---:|---:|
| warrior_berserker | 25725 | 0 | 4113833 | 9 | 6 |
| warrior_slayer | 25695 | 0 | 3976776 | 10 | 8 |
| hunter_archer | 30000 | 0 | 4849151 | 6 | 1 |
| hunter_crossbowman | 31560 | 0 | 4598690 | 3 | 2 |
| mage_warlock | 30885 | 0 | 4235529 | 4 | 4 |
| mage_druid | 30885 | 0 | 4207729 | 4 | 5 |
| guardian_bastion | 27810 | 0 | 3710724 | 7 | 9 |
| guardian_light | 27810 | 0 | 3710724 | 7 | 9 |
| rogue_poisoner | 31995 | 0 | 4341818 | 2 | 3 |
| rogue_assassin | 34665 | 0 | 4074129 | 1 | 7 |

Rozrzut najlepsza ÷ najgorsza podklasa: na żywo **1.35**, model offline **1.31**.

Korelacja rang (Spearman): **0.48** (1 = identyczny ranking, 0 = brak związku). Gdy klasy są wyrównane, wartości leżą blisko siebie i ranga zależy głównie od szumu krótkiej próby, więc porównuj przede wszystkim rozrzut.
