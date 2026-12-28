/* Bestiariusz: Las, Jaskinia, Zapomniane Ruiny, Lodowa Kraina, Wulkaniczne Pustkowie. */

/* ---------- LAS (forest) ---------- */
defineBestiaryCreature("beetle", "nature", ["forest"], "passive", {
    look: "Duży, agresywny chrząszcz o masywnym, naturalnym pancerzu i mocnych żuwaczkach.",
    trait: "Twardy i nieustępliwy owad, którego pancerz jest cenionym surowcem.",
    origin: "Naturalny gatunek starego lasu. Jego rozmiar i pancerz są wynikiem budowy ciała, a nie działania magii.",
    habitat: "Zbutwiałe pnie, stosy liści i wilgotna ściółka.",
    behavior: "Unika spotkań. Atakuje, dopiero gdy ktoś nadepnie mu na kryjówkę.",
    food: "Rozkładające się drewno i opadłe owoce.",
    trivia: "Leśnicy twierdzą, że ich pancerzyki dzwonią cicho przed deszczem."
});
defineBestiaryCreature("sheep", "nature", ["forest"], "passive", {
    look: "Niewielkie, płochliwe stworzenie o gęstym futrze i mocnych tylnych kończynach.",
    trait: "Niepozorny roślinożerca, który potrafi gwałtownie bronić się, gdy zostanie osaczony.",
    origin: "Gatunek spotykany na skrajach polan i w zaroślach. Nie wiadomo, czy wywodzi się od zwierząt hodowlanych z dawnych gospodarstw.",
    habitat: "Polany i skraje dawnych pól.",
    behavior: "Płochliwa. Bodzie tylko wtedy, gdy nie ma gdzie uciec.",
    food: "Trawa i młode pędy.",
    trivia: "Niektóre noszą jeszcze resztki dawnych kolczyków hodowlanych, wrośniętych w ucho."
});
defineBestiaryCreature("rat", "nature", ["forest"], "territorial", {
    look: "Niewielki, zwinny gryzoń o szorstkim futrze, długim ogonie i wyjątkowo czujnym węchu.",
    trait: "Padlinożerca przeszukujący okolice opuszczonych gospodarstw i starych traktów.",
    origin: "Naturalny mieszkaniec pogranicza. Żywi się resztkami i drobną zwierzyną, często kręci się w pobliżu dawnych osad.",
    habitat: "Nory pod korzeniami, ruiny stodół i stare piwnice.",
    behavior: "Broni nory i zapasów. W grupie bywa zuchwały.",
    food: "Wszystko, co jadalne, od ziaren po resztki z obozów.",
    trivia: "Znają stare ścieżki lepiej niż wielu przewodników."
});
defineBestiaryCreature("wolf", "nature", ["forest"], "aggressive", {
    look: "Silny, szybki wilk o szarym futrze, czujnych oczach i dobrze rozwiniętych mięśniach.",
    trait: "Leśny drapieżnik, który stanowi realne zagrożenie dla niedoświadczonych podróżników.",
    origin: "Naturalny drapieżnik starego lasu. Nie wykazuje oznak nadnaturalnych zmian; jego przewaga wynika z szybkości i instynktu łowieckiego.",
    habitat: "Skraje lasu i wąwozy.",
    behavior: "Ciekawski i zuchwały, atakuje wszystko, co wygląda na łatwy łup.",
    food: "Zające, owce i padlina.",
    trivia: "Myśliwi mówią, że wycie młodych wilków zawsze brzmi jak pytanie."
});
defineBestiaryCreature("goblin", "nature", ["forest"], "territorial", {
    look: "Niewielki, zielonoskóry humanoid w łatanym odzieniu, zwykle obwieszony znalezionymi drobiazgami.",
    trait: "Zbieracz z pogranicza, przedstawiciel niewielkiej społeczności goblinopodobnych istot.",
    origin: "Istoty te żyją w niewielkich obozach na obrzeżach cywilizacji. Ich pochodzenie i związki z innymi ludami nie są dobrze poznane.",
    habitat: "Zarośla, opuszczone gospodarstwa i prowizoryczne obozowiska przy starych traktach.",
    behavior: "Podejrzliwy wobec obcych, ale bardziej chciwy niż okrutny. Broni obozu i zdobyczy.",
    food: "Zbieractwo, drobna zwierzyna i to, co uda się zabrać podróżnym.",
    trivia: "Zbierają błyskotki, których wartości nie rozumieją, bo liczy się dla nich blask."
});
defineBestiaryBoss("goblin_chief", "nature", ["forest"], {
    story: "Potężna, terytorialna istota zamieszkująca okolice starego traktu. Jej sylwetka przypomina splątane konary, korzenie i pień porośnięty mchem.",
    place: "Legowisko znajduje się przy zarośniętym odcinku starego traktu, pośród przewróconych pni i gęstych korzeni.",
    meaning: "Bestia zaciekle broni swojego terytorium i atakuje każdego, kto zbliży się do legowiska.",
    origin: "Jej pochodzenie pozostaje nieznane. Możliwe, że jest rzadkim, naturalnym stworzeniem, które przez wiele lat przystosowało się do życia w pobliżu starego traktu.",
    role: "Nie przewodzi żadnej społeczności. Jej zachowanie wynika z instynktu i przywiązania do terytorium.",
    reason: "Zagradza niebezpieczny odcinek starego traktu. Każdy, kto zbliży się do legowiska, zostaje potraktowany jak intruz.",
    ancient: "W pobliżu lasu znajdują się niewielkie społeczności Tkaczy żywych konstrukcji. Nie ma jednak dowodów, by bestia była z nimi związana.",
    flowEcho: "Nie stwierdzono żadnego związku z Przepływem, Echem ani Wielkim Rozdarciem.",
    placeHistory: "Legowisko powstało wśród pozostałości dawnej infrastruktury przy trakcie. Nie wiadomo, czy bestia wybrała to miejsce ze względu na schronienie, czy przypadek.",
    trueNature: "Nie ma podstaw, by uznać ją za istotę magiczną. Wygląd przypominający splątane drzewo może wynikać z porośnięcia mchem, korzeniami i fragmentami roślinności.",
    secret: "Nie wiadomo, skąd przybyła ani jak długo zajmuje to terytorium. Ślady wokół legowiska wskazują, że przebywa tu od wielu lat.",
    outcome: "Po pokonaniu Strażnika Starego Traktu podróż przez ten odcinek staje się bezpieczniejsza, choć sama bestia pozostaje zagadką."
});

/* ---------- KAMIENNE POGRANICZE (cave) ---------- */
defineBestiaryCreature("bat", "nature", ["cave"], "territorial", {
    look: "Duży, naturalny nietoperz o ciemnym futrze, szerokich błoniastych skrzydłach, wyraźnych uszach i zakrzywionych pazurach.",
    trait: "Nocny lotnik, który orientuje się w ciemności dzięki echolokacji.",
    origin: "Zwyczajny gatunek jaskiniowy. Przystosował się do życia w rozległych komorach i wąskich szczelinach Kamiennego Pogranicza.",
    habitat: "Sklepienia wysokich komór, skalne półki i szczeliny przy dawnych wyrobiskach.",
    behavior: "Unika bezpośredniego kontaktu, lecz broni kolonii, gdy ktoś zakłóci jej spokój.",
    food: "Owady i drobne stworzenia zamieszkujące jaskinie.",
    trivia: "W całkowitej ciemności potrafi omijać przeszkody, korzystając z odbitego echa własnych odgłosów."
});
defineBestiaryCreature("cave_spider", "nature", ["cave"], "aggressive", {
    look: "Masywny pająk o długich odnóżach i szaro-brunatnym, twardym pancerzu przypominającym kamień.",
    trait: "Zasadzkujący drapieżnik, którego ubarwienie niemal zlewa się ze ścianami jaskini.",
    origin: "Naturalny gatunek jaskiniowy. Kamienny wygląd pancerza pomaga mu ukrywać się wśród skał.",
    habitat: "Skalne szczeliny, ciasne przejścia i zacienione komory dawnych wyrobisk.",
    behavior: "Pozostaje nieruchomy, dopóki ofiara nie znajdzie się blisko. Wtedy atakuje gwałtownie.",
    food: "Nietoperze, owady i inne niewielkie zwierzęta jaskiniowe.",
    trivia: "Na ścianach w pobliżu jego kryjówek często można dostrzec cienkie nici, niemal niewidoczne na tle skały."
});
defineBestiaryCreature("skeleton", "anomaly", ["cave"], "aggressive", {
    look: "Szkielet w podniszczonym ubraniu górniczym, z resztkami skórzanego fartucha i starym, zardzewiałym kilofem.",
    trait: "Nieumarłe szczątki dawnego pracownika kopalni, wciąż przemierzające opuszczone szyby.",
    origin: "Szczątki należą do jednego z górników, którzy nie opuścili wyrobisk. Przyczyna ich ponownego ruchu pozostaje nieznana.",
    habitat: "Opuszczone sztolnie, stare stanowiska wydobywcze i skrzyżowania podziemnych tuneli.",
    behavior: "Porusza się powoli, jakby kontynuował przerwaną pracę. Atakuje tych, którzy staną mu na drodze.",
    flow: "Nie potwierdzono, by szkielet był poruszany przez Przepływ.",
    echo: "Nie wiadomo, czy jego ruch jest związany z Echem, czy z innym, niepoznanym zjawiskiem.",
    trivia: "Kilof, który trzyma, jest mocno zużyty, ale nadal nosi ślady regularnego ostrzenia."
});
defineBestiaryCreature("kobold", "nature", ["cave"], "territorial", {
    look: "Niewielki, krępy humanoid o szaro-brunatnej skórze przypominającej kamień, długich palcach, ostrych pazurach i żółtawych oczach. Nosi prymitywne wyposażenie.",
    trait: "Zwinny mieszkaniec podziemi, który dobrze zna tunele i potrafi wykorzystywać ich ciasne przejścia.",
    origin: "Istota przystosowana do życia pod ziemią. Jej dokładne pochodzenie nie zostało ustalone.",
    habitat: "Naturalne tunele, skalne szczeliny i okolice dawnych obozów górniczych.",
    behavior: "Jest ostrożny i terytorialny. Zwykle obserwuje intruza z ukrycia, a następnie broni swojej kryjówki.",
    food: "Grzyby, korzenie i drobne stworzenia znajdowane w podziemiach.",
    trivia: "Jego szarawa skóra sprawia, że w półmroku trudno odróżnić go od nieruchomej skały."
});
defineBestiaryCreature("stone_golem", "construct", ["cave"], "territorial", {
    look: "Ciężki kamienny automat złożony z masywnych bloków skały i metalowych fragmentów pancerza. Na jego korpusie widnieją nieznane znaki.",
    trait: "Nieruchomy strażnik, który ożywa, gdy ktoś zbliży się do pilnowanego przejścia.",
    origin: "Konstrukcja nieznanego pochodzenia. Nie zachowały się wiarygodne informacje o jej twórcach ani pierwotnym przeznaczeniu.",
    habitat: "Głębsze komory i przejścia w pobliżu dawnych szybów.",
    behavior: "Pozostaje bez ruchu przez długi czas. Gdy wykryje intruza, rusza do ataku i nie odstępuje od obrony swojego stanowiska.",
    flow: "Nie ustalono, co wprawia automat w ruch. Nie ma podstaw, by przypisywać to działaniu Przepływu.",
    trivia: "Znaki na jego korpusie nie pasują do znanych oznaczeń górniczych ani cechowych."
});
defineBestiaryBoss("kobold_king", "nature", ["cave"], {
    story: "Strażnik Głębokiego Szybu pilnuje najgłębszego znanego przejścia Kamiennego Pogranicza.",
    place: "Jego stanowisko znajduje się w rozległej komorze przy końcu dawnych wyrobisk.",
    meaning: "Jest ostatnią przeszkodą dla tych, którzy chcą zapuścić się w najgłębsze partie podziemi.",
    origin: "Informacje o pochodzeniu Strażnika są niepełne. Dawne zapiski wspominają o obrońcy szybu, ale nie wskazują, kto powierzył mu tę funkcję.",
    role: "Strzeże dostępu do głębokiego szybu i nie dopuszcza do niego niepowołanych osób.",
    reason: "Atakuje każdego, kto próbuje przekroczyć pilnowane przejście.",
    ancient: "Komora i szyb są pozostałościami dawnych prac górniczych. Ich pełna historia nie jest znana.",
    flowEcho: "Nie potwierdzono związku Strażnika z Przepływem, Echem ani Wielkim Rozdarciem.",
    placeHistory: "Dawne wyrobisko zostało opuszczone, lecz przejście nadal pozostaje strzeżone.",
    trueNature: "Nie ma wystarczających dowodów, by określić naturę Strażnika lub sposób, w jaki utrzymuje się w ruchu.",
    secret: "Nie wiadomo, czy Strażnik nadal wykonuje pierwotny rozkaz, czy sam wyznaczył sobie rolę obrońcy szybu.",
    outcome: "Pokonanie Strażnika pozwala bezpieczniej badać najgłębsze partie Kamiennego Pogranicza."
});

/* ---------- ZAPOMNIANE RUINY (ruins) ---------- */
defineBestiaryCreature("ruins_scarab", "nature", ["ruins"], "territorial", {
    look: "Masywny skarabeusz o ciemnobrązowym, zwietrzałym pancerzu przypominającym kamień, z potężnymi żuwaczkami i kolczastymi odnóżami.",
    trait: "Duży, agresywny chrząszcz, który wtapia się w rumowiska i szczeliny murów.",
    origin: "Naturalny gatunek, który znalazł schronienie w ciepłych szczelinach i zawalonych częściach Cytadeli. Nie ma w nim nic magicznego.",
    habitat: "Szczeliny w kamieniach i podłoga dawnych sal.",
    behavior: "Broni swojej szczeliny, poza tym obojętny.",
    food: "Okruchy roślin i drobne owady.",
    trivia: "Zbieracze chętnie noszą jego pancerzyki jako amulety, mimo że nic nie robią."
});
defineBestiaryCreature("ruin_scavenger", "nature", ["ruins"], "territorial", {
    look: "Wychudzona, lecz silna postać w poszarpanych ubraniach, skórzanych pasach i fragmentach zbroi zabranych z ruin.",
    trait: "Przebiegły oportunista, który uczynił z ruin swoje terytorium łowieckie.",
    origin: "To wędrowiec, który przybył szukać kosztowności, lecz z czasem przystosował się do życia w ruinach i zaczął bronić swoich znalezisk.",
    habitat: "Wejścia do ruin i rozwalone piwnice.",
    behavior: "Broni swojego znaleziska. Rzadko atakuje pierwszy.",
    food: "Zapasy ze skrzynek i resztki z poprzednich wypraw.",
    trivia: "Zbieracze rysują na ścianach znaki, że miejsce zostało już przeszukane."
});
defineBestiaryCreature("animated_armor", "construct", ["ruins"], "territorial", {
    look: "Ciężka, pusta zbroja płytowa dawnego żołnierza, pokryta rdzą, mchem i śladami uderzeń; spod hełmu wyziera jedynie ciemna pustka.",
    trait: "Bezcielesny pancerz, który nadal patroluje wyznaczoną trasę dawnej twierdzy.",
    origin: "Wykuta przez dawnych rzemieślników jako stróż twierdzy. Nie wiadomo, kto ją ożywił.",
    habitat: "Korytarze i sale dawnej warowni.",
    behavior: "Patroluje wyznaczoną trasę i atakuje każdego, kogo nie rozpoznaje.",
    flow: "Ożywia ją resztka Przepływu zapisana w metalu.",
    trivia: "Pod napierśnikiem nie ma niczego, a mimo to czasem słychać w niej echo kroków."
});
defineBestiaryCreature("ruin_sentinel", "construct", ["ruins"], "territorial", {
    look: "Masywny, żywy obrońca w zachowanej, ciężkiej zbroi dawnej armii, z bordowym płaszczem i długą halabardą.",
    trait: "Taktyczny, nieustępliwy obrońca, który świadomie strzeże wejścia do najważniejszej części Cytadeli.",
    origin: "Dawny żołnierz lub dowódca, którego służba nie zakończyła się wraz z upadkiem Cytadeli. Przyczyna jego obecnego stanu pozostaje nieznana.",
    habitat: "Bramy i dziedzińce.",
    behavior: "Nie ściga uciekających. Pilnuje wyłącznie swojego miejsca.",
    flow: "Poruszany słabnącym Przepływem.",
    trivia: "Jego twarz jest wytarta, ale oczy wciąż mają wyraźny wyraz skupienia."
});
defineBestiaryCreature("spectral_knight", "anomaly", ["ruins"], "aggressive", {
    look: "Półprzezroczysta postać dawnego obrońcy w fragmentach zbroi i poszarpanym bordowym płaszczu; jego oblicze przesłania chłodna mgła.",
    trait: "Niematerialny obrońca, który wciąż traktuje każdego intruza jak zagrożenie dla dawnego przymierza.",
    origin: "Według opowieści to ślad załogi, która zginęła w noc upadku. Inni uważają, że to Echo odtwarza ich ostatnią walkę.",
    habitat: "Mury i dziedziniec twierdzy.",
    behavior: "Walczy tak, jakby nieustannie bronił bramy, i nie rozpoznaje żyjących.",
    echo: "Jedno z miejsc, gdzie ślady Wielkiego Rozdarcia są najwyraźniejsze. Przeszłość nie chce tu zniknąć.",
    trivia: "Jego miecz zawsze skierowany jest w stronę, z której kiedyś nadszedł wróg."
});
defineBestiaryBoss("ancient_guardian", "construct", ["ruins"], {
    aggression: "territorial",
    story: "Ostatni Dowódca trwa w głównej sali Cytadeli, jakby jego służba nigdy się nie skończyła.",
    place: "Jego sala leży za najstarszymi bramami twierdzy.",
    meaning: "Bez jego pokonania nie da się zajrzeć w głąb tajemnic ruin.",
    origin: "Jego postać łączy cechy dawnego dowódcy i widmowego obrońcy. Nie wiadomo, czy był prawdziwym dowódcą, czy czymś stworzonym na jego podobieństwo.",
    role: "Pilnuje głównej sali i przejścia do wewnętrznych komnat Cytadeli.",
    reason: "Nie przepuści nikogo, kto nie ma dawnego pozwolenia, a nikt takiego nie ma.",
    ancient: "Jego zbroja nosi znaki dawnego przymierza, lecz nie wiadomo, kto ją wykonał ani kim był dowódca za życia.",
    flowEcho: "Materialna zbroja łączy się z widmową energią. Nie wiadomo, czy to Przepływ, Echo, czy zjawisko, którego natury jeszcze nie rozumiemy.",
    placeHistory: "Cytadela była miejscem spotkań kilku państw i punktem obronnym. Jej upadek pozostaje jedną z nierozwiązanych tajemnic regionu.",
    trueNature: "Istota łącząca cechy dawnego dowódcy i widmowego obrońcy. Zachował świadomość, dumę i poczucie obowiązku.",
    secret: "Na jego plecach jest gniazdo na rozkaz, którego nikt nie włożył. Jaki to rozkaz, nie wiadomo.",
    outcome: "Pokonanie go otwiera drogę do głębszych sekretów twierdzy i pokazuje, że dawne dziedzictwo można w końcu odpuścić."
});

/* ---------- LODOWA KRAINA (ice) ---------- */
defineBestiaryCreature("frost_wisp", "flow", ["ice"], "passive", {
    look: "Mały, błękitny płomyk, który unosi się tuż nad śniegiem.",
    trait: "Zimne światło, które sprawia wrażenie ciekawskiego.",
    origin: "Skupisko Przepływu zakrzepłe w mroźnym powietrzu. Nie jest żywym zwierzęciem w zwykłym sensie.",
    habitat: "Zamarznięte jeziora i dolinki.",
    behavior: "Podąża za ruchem i ciepłem, rzadko atakuje.",
    flow: "To czysty Przepływ przyjmujący zimną postać.",
    trivia: "Podróżni mówią, że ognik zawsze wskazuje najkrótszą drogę, ale nie zawsze najbezpieczniejszą."
});
defineBestiaryCreature("ice_wolf", "nature", ["ice"], "aggressive", {
    look: "Biały wilk o gęstym, szronowym futrze.",
    trait: "Drapieżnik północnych równin.",
    origin: "Naturalny gatunek przystosowany do mrozu. Nie jest zmieniony magią.",
    habitat: "Zaśnieżone równiny i zbocza.",
    behavior: "Poluje w stadzie, cierpliwie okrążając ofiarę.",
    food: "Renifery i zające śnieżne.",
    trivia: "Ich wycie niesie się po lodzie na wiele mil."
});
defineBestiaryCreature("frozen_warrior", "anomaly", ["ice"], "aggressive", {
    look: "Wojownik wmarznięty w lód, który porusza się z trzaskiem.",
    trait: "Pozostałość dawnej załogi, którą mróz zatrzymał w czasie.",
    origin: "Legenda mówi, że to strażnicy lodowych świątyń. Inni twierdzą, że lód zatrzymał ich wspomnienia.",
    habitat: "Opuszczone lodowe świątynie i wieże.",
    behavior: "Reaguje na ruch, nie na głos.",
    echo: "Podania mówią, że lód zatrzymał część Echa, które teraz podtrzymuje ruch ciała.",
    trivia: "W jego oczach widać odbicie sceny, której tu nigdy nie było."
});
defineBestiaryCreature("frost_giant", "nature", ["ice"], "territorial", {
    look: "Wielki humanoid o skórze jak szron i szerokich barkach.",
    trait: "Samotny olbrzym mieszkający wśród lodowych wzgórz.",
    origin: "Olbrzymy żyły w górach, zanim ludzie przyszli na północ. Jest to prastary lud, a nie wytwór magii.",
    habitat: "Jaskinie w lodowych zboczach.",
    behavior: "Broni swojego terytorium, lecz rzadko szuka walki.",
    food: "Duże ryby z podlodowych jezior i upolowane renifery.",
    trivia: "Opowiada się, że olbrzymy pamiętają imiona gór, które dawno zapomniano."
});
defineBestiaryCreature("ice_elemental", "flow", ["ice"], "territorial", {
    look: "Skłębiona bryła lodu o krystalicznym, gładkim wnętrzu.",
    trait: "Bryła mroźnej energii w kształcie postaci.",
    origin: "Powstała tam, gdzie Przepływ długo gromadził się w lodzie. Nie jest zwierzęciem ani konstruktem.",
    habitat: "Zamarznięte kaniony.",
    behavior: "Chroni miejsca, gdzie Przepływ jest najsilniejszy.",
    flow: "Jej ciało to Przepływ w zimnej formie.",
    trivia: "Wewnątrz widać punkt światła, który wygląda jak zamrożona gwiazda."
});
defineBestiaryBoss("frost_queen", "flow", ["ice"], {
    story: "Pani lodowych krain, o której opowiadają plemiona północy.",
    place: "Jej pałac z lodu stoi na szczycie zamarzniętego jeziora.",
    meaning: "To ona określa, jak daleko mróz może sięgnąć.",
    origin: "Najstarsze podania nazywają ją pierwszą strażniczką lodowych świątyń, ale nie ma na to dowodów.",
    role: "Włada lodem i kontroluje zamrożone wspomnienia krainy.",
    reason: "Broni dostępu do głębi lodu, gdzie spoczywa przeszłość.",
    ancient: "Lodowe świątynie, które chroni, wybudowano w czasach Wysokich Królestw.",
    flowEcho: "Według legend lód zatrzymał część Echa i to ona nim zarządza.",
    placeHistory: "Pałac wyrósł na dawnym obserwatorium, które dawne ludy zbudowały dla gwiazd.",
    trueNature: "Nie ustalono, czy była kiedyś śmiertelniczką, czy zawsze była tym, czym jest.",
    secret: "W jej koronie tkwi odłamek lodu, w którym widać scenę z czasów przed Rozdarciem.",
    outcome: "Jej upadek osłabia mróz i otwiera dostęp do zamrożonych wspomnień."
});

/* ---------- WULKANICZNE PUSTKOWIE (volcano) ---------- */
defineBestiaryCreature("ash_scorpion", "flow", ["volcano"], "aggressive", {
    look: "Skorpion o szarym, popielatym pancerzu i rozżarzonym ogonie.",
    trait: "Mieszkaniec spalonych równin.",
    origin: "Naturalny gatunek zmieniony przez żar ziemi i Przepływ. Pancerz stał się odporny na ogień.",
    habitat: "Popielne pola i skalne szczeliny.",
    behavior: "Zakopuje się w popiele i atakuje z zasadzki.",
    food: "Owady i ogniotrwałe gady.",
    flow: "Żar ziemi wpłynął na jego organizm i jad.",
    trivia: "Zostawia ślady przypominające wyryte runy."
});
defineBestiaryCreature("lava_hound", "flow", ["volcano"], "aggressive", {
    look: "Czworonożny ogar o skórze jak zastygła lawa i żarzącym się pysku.",
    trait: "Drapieżnik, który poluje wzdłuż rzek lawy.",
    origin: "Wywodzi się od dzikich psów, które zamieszkały pustkowie. Żar ziemi przekształcił je w obecną formę.",
    habitat: "Brzegi lawy i gorące skały.",
    behavior: "Poluje w stadzie i goni ofiarę do wyczerpania.",
    food: "Stworzenia pustkowia i padlina.",
    flow: "Żar i Przepływ zmieniły jego skórę.",
    trivia: "Jego ślady zostają na skale jako wypalone odciski łap."
});
defineBestiaryCreature("charred_skeleton", "anomaly", ["volcano"], "aggressive", {
    look: "Zwęglony szkielet z osmalonymi kośćmi.",
    trait: "Ślad dawnych mieszkańców pustkowia.",
    origin: "Nikt nie wie, czyje to kości. Niektórzy łączą je z dawnymi kowalami z kuźni.",
    habitat: "Zgliszcza dawnych kuźni.",
    behavior: "Krąży po dawnych szlakach, jakby szedł do pracy.",
    echo: "Teorie mówią o Echu, które podtrzymuje pamięć ciężkiej pracy w żarze.",
    trivia: "Kości są gorące nawet po zimnej nocy."
});
defineBestiaryCreature("magma_golem", "flow", ["volcano"], "territorial", {
    look: "Bryła skały przetykana żyłami świecącej magmy.",
    trait: "Ogromny stwór ziemi i ognia.",
    origin: "Według teorii to forma, którą ziemia przyjęła tam, gdzie Przepływ zbiegł się z żarem. Nie jest konstruktem, nikt go nie stworzył.",
    habitat: "Wnętrza kraterów i pola lawy.",
    behavior: "Broni miejsc, gdzie ziemia jest najgorętsza.",
    flow: "Jest jego bezpośrednim skutkiem.",
    trivia: "Po upadku zostaje po nim ciepła kupka czarnych kamieni."
});
defineBestiaryCreature("fire_elemental", "flow", ["volcano"], "territorial", {
    look: "Wirujący płomień w kształcie humanoidalnej postaci.",
    trait: "Żywy ogień, który chroni gorące miejsca.",
    origin: "Powstaje tam, gdzie Przepływ i ogień łączą się na tyle długo, by zyskać kształt.",
    habitat: "Szyby wulkaniczne.",
    behavior: "Pilnuje źródeł ciepła i unika wody.",
    flow: "Jego ciało jest skupioną energią.",
    trivia: "W miejscach, gdzie się zatrzymuje, ziemia pozostaje ciepła przez wiele dni."
});
defineBestiaryBoss("volcanic_dragon", "flow", ["volcano"], {
    aggression: "territorial",
    story: "Olbrzymi smok, który mieszka w głębi wulkanu od tak dawna, że jego imię zniknęło z kronik.",
    place: "Jego legowisko leży w najgłębszej komorze, pełnej żaru i gruzu dawnych kuźni.",
    meaning: "Pustkowie należy do niego, a jego sen decyduje o spokoju ziemi.",
    origin: "Według legend narodził się z pierwszego żaru świata. Inni mówią, że to zwierzę zmienione Przepływem.",
    role: "Strażnik pustkowia i jego największy drapieżnik.",
    reason: "Bez jego pokonania nie dostaniesz się do głębi, gdzie dawni kowale zostawili swoje dzieła.",
    ancient: "Zamieszkał w ruinach kuźni po tym, jak kowale odeszli. Nie ustalono, czy ich widział.",
    flowEcho: "Według teorii Rozdarcie przerwało powłokę ziemi właśnie pod jego legowiskiem, ale to nie jest potwierdzone.",
    placeHistory: "Dawni kowale uważali to miejsce za najlepsze palenisko świata.",
    trueNature: "Być może ostatni z gatunku, który zniknął z Velmory. To tylko przypuszczenie.",
    secret: "W jego skarbcu są przedmioty, których nikt nie umie nazwać. Nie wiadomo, czy zebrał je sam.",
    outcome: "Po jego upadku wulkan słabnie, a pustkowie przestaje się trząść, choć żar wciąż pozostaje."
});
