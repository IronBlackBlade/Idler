/* Bestiariusz: Ziemie Pękniętej Rzeczywistości, Zatopione Królestwo, Kryształowe Szczyty,
   Zapomniane Głębie, Burzowe Niebiosa. */

/* ---------- RUBIEŻE OTCHŁANI (abyss) ---------- */
defineBestiaryCreature("memory_devourer", "anomaly", ["abyss"], "aggressive", {
    look: "Miękka, rozmyta sylwetka, której kontury zmieniają się, gdy na nią patrzysz.",
    trait: "Istota, po spotkaniu z którą trudno przypomnieć sobie, co się wydarzyło.",
    origin: "Pochodzenie nieznane. Niektórzy kronikarze uważają ją za skutek Wielkiego Rozdarcia, inni za dużo starszą.",
    habitat: "Obszary, gdzie rzeczywistość jest najbardziej niestabilna.",
    behavior: "Podąża za tymi, którzy mają wyraziste wspomnienia, i zbliża się powoli.",
    food: "Według podań żywi się wspomnieniami, ale nikt tego nie zbadał.",
    echo: "Jej natura wydaje się związana z Echem, ale nie ma na to pewności.",
    trivia: "Ci, którzy ją spotkali, często nie potrafią powiedzieć, co zgubili."
});
defineBestiaryCreature("dimension_weaver", "anomaly", ["abyss"], "territorial", {
    look: "Wielonożna postać, która zdaje się tkać powietrze długimi nićmi.",
    trait: "Istota splatająca przestrzeń w nietypowe wzory.",
    origin: "Nieznane. Zbieracze opowieści łączą ją z miejscami, w których przestrzeń pęka.",
    habitat: "Rozdarcia przestrzeni i pęknięcia w skale.",
    behavior: "Pracuje metodycznie i atakuje tylko tych, którzy przerwą jej tkanie.",
    flow: "Podobno posługuje się Przepływem jak nićmi.",
    echo: "Jej wzory pokazują czasem miejsca, które istniały dawniej.",
    trivia: "Droga za nią bywa dłuższa lub krótsza niż przed spotkaniem."
});
defineBestiaryCreature("nameless_observer", "anomaly", ["abyss"], "passive", {
    look: "Unosząca się, ciemna forma z jednym jasnym punktem wewnątrz.",
    trait: "Istota, która obserwuje i nie wydaje dźwięków.",
    origin: "Nikt go nie nazwał, stąd nazwa. Pochodzenie jest nieznane.",
    habitat: "Punkty widokowe na brzegach Rubieży.",
    behavior: "Obserwuje z dystansu. Atakuje dopiero wtedy, gdy się go zaczepi.",
    echo: "Przypuszczenia łączą go z Echem, ponieważ pojawia się w miejscach, gdzie coś kiedyś zostało zapomniane.",
    trivia: "Podobno patrzy zawsze w stronę, z której przyjdzie następny gość."
});
defineBestiaryCreature("void_herald", "anomaly", ["abyss"], "aggressive", {
    look: "Wysoka postać w poszarpanych szatach, z pustką zamiast twarzy.",
    trait: "Zwiastun czegoś, czego nie potrafi nazwać nikt z żywych.",
    origin: "Nieznane. Tytuł wskazuje, że komuś służy, ale nie wiadomo komu.",
    habitat: "Granice Rubieży i otwarte rozdarcia.",
    behavior: "Zjawia się, gdy rzeczywistość drży, i próbuje zagrodzić drogę w głąb.",
    echo: "Według legend jest echem czyjegoś rozkazu sprzed Rozdarcia.",
    trivia: "Jego szaty nie poruszają się na wietrze, który wieje wokół."
});
defineBestiaryCreature("rift_architect", "anomaly", ["abyss"], "territorial", {
    look: "Postać o nienaturalnie regularnych kształtach, otoczona unoszącymi się szkicami.",
    trait: "Istota nosząca imię z dawnych legend.",
    origin: "Nikt nie wie, czy to ta sama istota, o której mówią kroniki, czy ktoś, komu to imię nadano później. Wiele zagadek pozostaje bez odpowiedzi.",
    habitat: "Najgłębsze rozdarcia Rubieży.",
    behavior: "Zachowuje się tak, jakby coś mierzył lub poprawiał, i broni dostępu do swojego dzieła.",
    flow: "Otaczające go szkice zdają się przepływem w postaci rysunków.",
    echo: "Imię łączy go z Wielkim Rozdarciem, ale dowodów brak.",
    trivia: "Jego szkice nigdy nie powtarzają się dwa razy."
});
defineBestiaryBoss("abyss_lord", "anomaly", ["abyss"], {
    story: "Postać, którą wspominają szeptem ci, którzy wrócili z Rubieży.",
    place: "Jego siedziba to miejsce, w którym ziemia, niebo i odległość działają według własnych zasad.",
    meaning: "To on zdaje się decydować, dokąd prowadzą drogi w Rubieżach.",
    origin: "Nie wiadomo, czy był kiedyś śmiertelnikiem. Niektóre podania mówią o władcy dawnej doliny, która została wchłonięta przez Rozdarcie.",
    role: "Włada niespokojnym obszarem na skraju świata i trzyma go w ryzach.",
    reason: "Bez jego pokonania nie da się wejść w głąb Rubieży ani sprawdzić, co skrywa blizna po Rozdarciu.",
    ancient: "Jego imię pojawia się w nielicznych zapisach z czasów przed Rozdarciem, ale znaczenie jest niejasne.",
    flowEcho: "Jego moc jest związana z Echem i Przepływem, ale w jaki sposób, nie wiadomo.",
    placeHistory: "Kiedyś były tu zwykłe doliny i osady. Dziś nikt nie jest pewien, które istniały naprawdę.",
    trueNature: "Możliwe, że jest strażnikiem blizny, a nie jej sprawcą. To tylko teoria.",
    secret: "Gdy wypowiada twoje imię, brzmi ono tak, jak nazywałeś się w innej wersji wydarzeń.",
    outcome: "Jego pokonanie nie zamyka Rozdarcia, ale pokazuje, że da się je przekroczyć i wrócić."
});

/* ---------- ZATOPIONE KRÓLESTWO (sunkenKingdom) ---------- */
defineBestiaryCreature("drowned_royal_guard", "anomaly", ["sunkenKingdom"], "territorial", {
    look: "Zatopiony żołnierz w pokrytej koralem zbroi z herbem królestwa.",
    trait: "Stróż, który nadal pełni wartę pod wodą.",
    origin: "Według podań to gwardziści, którzy zginęli, gdy królestwo zatonęło. Nie ma pewności, czy to oni, czy ich odbicia.",
    habitat: "Korytarze i bramy zatopionego pałacu.",
    behavior: "Pilnuje wejść i wyprowadza intruzów z pałacu.",
    echo: "Prawdopodobnie utrzymuje go Echo ostatniej nocy królestwa.",
    trivia: "Jego pancerz co jakiś czas dzwoni jak okrętowy dzwon."
});
defineBestiaryCreature("deep_hunter", "nature", ["sunkenKingdom"], "aggressive", {
    look: "Smukła, srebrzysta ryba z rzędami długich zębów.",
    trait: "Szybki drapieżnik morskich głębin.",
    origin: "Naturalny gatunek głębinowy. Ruiny dały mu schronienie i obfitość zdobyczy.",
    habitat: "Rozpadliny i zatopione sale.",
    behavior: "Poluje samotnie, atakuje z zaskoczenia.",
    food: "Ryby i inne zwierzęta morskie.",
    trivia: "Rybacy twierdzą, że jego oczy odbijają światło, którego nie ma."
});
defineBestiaryCreature("abyss_siren", "flow", ["sunkenKingdom"], "aggressive", {
    look: "Morska istota o długich włosach i głosie dobiegającym z głębin.",
    trait: "Piękna i niebezpieczna śpiewaczka wód.",
    origin: "Potomek dawnych istot morskich, zmieniony przez Przepływ w głębi. Nie ustalono, czy była kiedyś człowiekiem.",
    habitat: "Zatopione ogrody i komnaty.",
    behavior: "Wabi śpiewem i osłabia czujność.",
    flow: "Jej głos jest wzmocniony Przepływem.",
    trivia: "Pieśń, którą śpiewa, ma słowa w języku, którego nikt już nie zna."
});
defineBestiaryCreature("coral_colossus", "flow", ["sunkenKingdom"], "territorial", {
    look: "Olbrzymia postać zbudowana z koralowców i muszli.",
    trait: "Żywa rafa, która chodzi.",
    origin: "Powstała, gdy rafa zarosła posąg, a Przepływ nadał jej ruch. Nikt jej nie zaprojektował.",
    habitat: "Rafy wokół ruin.",
    behavior: "Broni rafy i niszczy to, co ją uszkadza.",
    flow: "Jego ruch wynika z Przepływu w koralu.",
    trivia: "Na jego piersi rośnie koral w kształcie herbu królestwa."
});
defineBestiaryCreature("sunken_throne_priest", "anomaly", ["sunkenKingdom"], "territorial", {
    look: "Postać w mokrych szatach z koroną z morskich muszli.",
    trait: "Duchowny, który nadal służy opuszczonemu tronowi.",
    origin: "Według legend był kapłanem królewskiego dworu. Czy dalej żyje, czy jest Echem, nie wiadomo.",
    habitat: "Sala tronowa i zatopiona świątynia.",
    behavior: "Odprawia obrzęd, którego nikt już nie rozumie.",
    echo: "Jego modlitwa zdaje się być powtarzanym wspomnieniem.",
    trivia: "Nigdy nie wymawia imienia bóstwa. Kroniki nie potwierdzają, czy żadne istniało."
});
defineBestiaryBoss("crown_leviathan", "flow", ["sunkenKingdom"], {
    aggression: "territorial",
    story: "Ogromny morski potwór, o którym śpiewają rybacy z nadmorskich wiosek.",
    place: "Zatopiona stolica, której wieże sięgają dna morza, a światło ledwo tu dociera.",
    meaning: "Pilnuje wejścia do serca zatopionego królestwa.",
    origin: "Według legend wyłonił się z dna w chwili, gdy królestwo zatonęło. Inni twierdzą, że od zawsze żył pod stolicą.",
    role: "Strażnik zatopionej korony i ostatni władca głębin.",
    reason: "Nie pozwala nikomu zbliżyć się do tronu, więc trzeba go pokonać, by poznać los królestwa.",
    ancient: "Królestwo było słynne z żeglarzy i map gwiazd. Korona na jego grzbiecie to prawdopodobnie jej część.",
    flowEcho: "Kroniki mówią, że fala nadeszła w chwili Rozdarcia. Nie wiadomo, czy to jego dzieło.",
    placeHistory: "Królestwo zatonęło w jedną noc razem z flotą i archiwum.",
    trueNature: "Być może zwierzę, które zamieszkało w ruinach, a może ktoś związany z królestwem. Nikt tego nie rozstrzygnął.",
    secret: "Na jego koronie wyryto mapę gwiazd, która nie odpowiada niebu nad Velmorą.",
    outcome: "Po jego pokonaniu fale się uspokajają, a gracz dowiaduje się, że to nie morze zniszczyło królestwo."
});

/* ---------- KRYSZTAŁOWE SZCZYTY (crystalPeaks) ---------- */
defineBestiaryCreature("crystal_beetle", "flow", ["crystalPeaks"], "passive", {
    look: "Chrząszcz o pancerzu z drobnych, przejrzystych kryształów.",
    trait: "Owad, który zdaje się świecić od środka.",
    origin: "Zwyczajny chrząszcz, którego pancerz zaczął krystalizować pod wpływem Przepływu w skale.",
    habitat: "Stoki z żyłami kryształu.",
    behavior: "Unika ludzi i broni się, gdy ktoś uszkodzi jego kryształy.",
    food: "Mchy i minerały z kamienia.",
    flow: "Kryształowy pancerz to skutek Przepływu.",
    trivia: "Jego kroki wydają dźwięk podobny do drobnych dzwonków."
});
defineBestiaryCreature("shardling", "flow", ["crystalPeaks"], "territorial", {
    look: "Mała, kanciasta istota z odłamków kryształu.",
    trait: "Mały stwór, który powstał z pękniętego kryształu.",
    origin: "Według teorii powstaje z pękniętych kryształów, w których zapisano wspomnienia. Nie ma pewności.",
    habitat: "Kamieniołomy kryształu.",
    behavior: "Chroni swoje odłamki i atakuje, gdy ktoś ich dotknie.",
    flow: "Utrzymuje go Przepływ zgromadzony w krysztale.",
    echo: "Czasem powtarza urywki rozmów zapisanych w kryształach.",
    trivia: "Zbiera odłamki i układa je w symetryczne wzory."
});
defineBestiaryCreature("geode_breaker", "nature", ["crystalPeaks"], "territorial", {
    look: "Przysadzista, silna istota o wielkich łapach i skórze jak kamień.",
    trait: "Stworzenie rozbijające geody w poszukiwaniu pożywienia.",
    origin: "Naturalny gatunek wspinający się po stokach. Kryształy są dla niego pokarmem i schronieniem.",
    habitat: "Pola geod.",
    behavior: "Rozbija kryształowe skorupy i broni swoich żerowisk.",
    food: "Minerały i drobne organizmy wewnątrz geod.",
    trivia: "Jego łapy są pokryte drobnymi bliznami po tysiącach uderzeń."
});
defineBestiaryCreature("prismatic_manticore", "flow", ["crystalPeaks"], "aggressive", {
    look: "Wielki, lwi drapieżnik z kryształowym grzbietem, w którym załamuje się światło.",
    trait: "Strach okolicznych pasterzy.",
    origin: "Prawdopodobnie zwierzę górskie zmienione przez Przepływ w kryształach. Dokładne pochodzenie jest nieznane.",
    habitat: "Wysokie turnie.",
    behavior: "Poluje samotnie i broni terytorium.",
    food: "Górskie kozice i dzikie zwierzęta.",
    flow: "Kryształowy grzbiet powstał pod wpływem Przepływu.",
    trivia: "W słońcu jego cień jest tęczowy."
});
defineBestiaryCreature("crystal_spire_guardian", "construct", ["crystalPeaks"], "territorial", {
    look: "Wysoki konstrukt z kryształu i metalu, z jednym jasnym rdzeniem.",
    trait: "Stróż archiwum zbudowanego z kryształów.",
    origin: "Zbudowany przez uczonych Ery Wielkiej Pamięci, by chronić archiwa. Nie wiadomo, ilu uczonych za nim stało.",
    habitat: "Iglice i hale archiwów.",
    behavior: "Pilnuje wejść i nie rozpoznaje nowych gości.",
    flow: "Napędza go Przepływ zgromadzony w krysztale.",
    echo: "Czasem powtarza dawne polecenia, które odczytuje z zapisów.",
    trivia: "Jego rdzeń czasem wydaje dźwięk podobny do westchnienia."
});
defineBestiaryBoss("heart_of_the_mountain", "flow", ["crystalPeaks"], {
    aggression: "territorial",
    story: "Olbrzymi kryształ, który zdaje się pulsować jak serce.",
    place: "Jego komora leży głęboko w szczycie, gdzie kryształy śpiewają najgłośniej.",
    meaning: "To centrum, w którym zbiega się Przepływ okolicznych szczytów.",
    origin: "Nie wiadomo, czy był kiedyś zwykłym kryształem, czy zbudowano go celowo. Nie ma zapisu o jego narodzinach.",
    role: "Zasila konstrukty i kryształy wokół.",
    reason: "Bez jego uspokojenia kryształy nie przestaną odtwarzać zapisanych w nich wspomnień.",
    ancient: "Uczeni Ery Wielkiej Pamięci wznieśli wokół niego archiwa, uznając go za najlepszy nośnik wiedzy.",
    flowEcho: "To miejsce silnego Przepływu. Echo zapisane w nim bywa odtwarzane.",
    placeHistory: "Archiwa miały utrwalić wiedzę lepiej niż papier, a po Rozdarciu kryształy pękły.",
    trueNature: "Być może to ogromne archiwum, które samo próbuje się bronić. Nikt nie potwierdził tej teorii.",
    secret: "W jego wnętrzu widać rozmowę dwóch uczonych, która powtarza się w nieskończoność.",
    outcome: "Jego pokonanie wycisza śpiew kryształów i pozwala odczytać część zapisanej wiedzy."
});

/* ---------- ZAPOMNIANE GŁĘBIE (forgottenDepths) ---------- */
defineBestiaryCreature("cave_crawler", "nature", ["forgottenDepths"], "aggressive", {
    look: "Płaski, wielonożny pełzacz o bladej skórze i szerokich szczękach.",
    trait: "Drapieżnik, który porusza się po ścianach.",
    origin: "Naturalny mieszkaniec głębokich jaskiń, który rozmnożył się w opuszczonym mieście.",
    habitat: "Ściany i sufity głębokich korytarzy.",
    behavior: "Atakuje z góry, jeśli ktoś przejdzie pod nim.",
    food: "Małe stworzenia podziemi i padlina.",
    trivia: "Nie ma oczu, ale potrafi wyczuć światło latarni z wielkiej odległości."
});
defineBestiaryCreature("rust_golem", "construct", ["forgottenDepths"], "territorial", {
    look: "Rdzawy humanoid z metalu, skrzypiący przy każdym ruchu.",
    trait: "Pozostałość pracowników opuszczonych kuźni.",
    origin: "Powstał jako pomocnik w kuźniach dawnych mieszkańców Głębin. Czas i wilgoć go zniszczyły.",
    habitat: "Sale kuźni i magazyny.",
    behavior: "Powtarza ostatnie zadanie, mimo że nikt go nie nadzoruje.",
    flow: "Resztka Przepływu wciąż napędza jego stawy.",
    trivia: "Każdy krok zostawia na podłodze rdzawy odcisk."
});
defineBestiaryCreature("deep_wraith", "anomaly", ["forgottenDepths"], "aggressive", {
    look: "Półprzezroczysta sylwetka wyłaniająca się z ciemności.",
    trait: "Widmo, które krąży po opuszczonych ulicach.",
    origin: "Według podań to ślad dawnych mieszkańców miasta. Inni twierdzą, że to Echo kuźni.",
    habitat: "Opuszczone ulice i place.",
    behavior: "Krąży po tych samych trasach i atakuje przybyszów.",
    echo: "Może być związane z Echem, które zachowuje pamięć miasta.",
    trivia: "Zawsze porusza się w stronę kuźni."
});
defineBestiaryCreature("dwarven_automaton", "construct", ["forgottenDepths"], "territorial", {
    look: "Precyzyjny automat z mosiądzu, z kołami zębatymi widocznymi pod osłonami.",
    trait: "Mechanizm, który nadal wykonuje swoją pracę.",
    origin: "Nazwę nadali mu badacze, którzy odkryli go w głębinach. To, kto go zbudował, nie jest rozstrzygnięte.",
    habitat: "Warsztaty i hale kuźni.",
    behavior: "Pilnuje warsztatów i usuwa intruzów.",
    flow: "Napędza go przepływ energii przez dawne przewody.",
    trivia: "Mechanizmy ukryte w jego wnętrzu nie powtarzają się w żadnym innym automacie."
});
defineBestiaryCreature("magma_forgemaster", "flow", ["forgottenDepths"], "territorial", {
    look: "Wysoka postać z rozżarzonego metalu, z młotem w dłoni.",
    trait: "Duch kuźni, który wciąż pracuje przy kowadle.",
    origin: "Pochodzenie niejasne. Być może to ślad mistrza kuźni, a może twór Przepływu, który przyjął jego kształt.",
    habitat: "Największe paleniska miasta.",
    behavior: "Pilnuje kuźni i uderza w kowadło w stałym rytmie.",
    flow: "Jego ciało utrzymuje się dzięki Przepływowi.",
    echo: "Według teorii Echo kuźni odtwarza pracę dawnych kowali.",
    trivia: "Jego młot uderza dokładnie w tym samym tempie, co bicie serca."
});
defineBestiaryBoss("forge_titan", "construct", ["forgottenDepths"], {
    aggression: "territorial",
    story: "Olbrzymi stwór z metalu, który pilnuje największej kuźni miasta.",
    place: "Jego hala to centrum Głębi, z paleniskiem większym niż dom.",
    meaning: "Bez niego nie ruszy żadna z dawnych maszyn.",
    origin: "Dawni mieszkańcy Głębin zbudowali go jako ostatnie, największe dzieło. Nie wiadomo, czy jego twórcy planowali, że przetrwa tak długo.",
    role: "Główny strażnik kuźni i miasta.",
    reason: "Nie otworzy drogi dalej, bo wciąż wypełnia rozkaz chronienia dzieł mistrzów.",
    ancient: "Zbudowali go dawni mieszkańcy Głębin. Ich pochodzenia na razie nie rozstrzygamy.",
    flowEcho: "Przepływ zasila jego rdzeń. Echo powtarza rozkazy, które otrzymał.",
    placeHistory: "Mistrzowie ukryli tu swoje największe dzieła przed światem powyżej, a miasto zeszło tak głęboko, że zapomniano drogi powrotnej.",
    trueNature: "Konstrukt, który nie wie, że miasto jest puste. Nie ma w nim złej woli.",
    secret: "W jego wnętrzu tli się mały płomień, który nie gaśnie nawet po zniszczeniu. Nie wiadomo, co go podtrzymuje.",
    outcome: "Po jego upadku kuźnie milkną, a tajemnice miasta stają się dostępne."
});

/* ---------- BURZOWE NIEBIOSA (stormySkies) ---------- */
defineBestiaryCreature("wind_harpy", "nature", ["stormySkies"], "aggressive", {
    look: "Ptasia istota z ludzkim tułowiem i potężnymi skrzydłami.",
    trait: "Zwinny drapieżnik burzowych wysp.",
    origin: "Prastary gatunek niebiański, który od zawsze mieszkał wysoko. Nie powstał z magii.",
    habitat: "Krawędzie wysp i skały.",
    behavior: "Atakuje z góry i nie ściga ofiary po ziemi.",
    food: "Ptaki i małe zwierzęta wysp.",
    trivia: "Jej krzyk bywa mylony z odgłosem burzy."
});
defineBestiaryCreature("cloud_serpent", "flow", ["stormySkies"], "territorial", {
    look: "Długi wąż, który zdaje się płynąć przez chmury.",
    trait: "Stworzenie zamieszkujące burzowe warstwy.",
    origin: "Według teorii to wąż zmieniony przez Przepływ w burzy. Nikt nie złapał go na tyle długo, by to sprawdzić.",
    habitat: "Burzowe chmury wokół wysp.",
    behavior: "Broni swojej warstwy chmur i znika, gdy ją opuszczasz.",
    flow: "Jego ciało jest związane z energią burzy.",
    trivia: "Po jego przejściu pozostaje zapach deszczu."
});
defineBestiaryCreature("thunder_roc", "nature", ["stormySkies"], "territorial", {
    look: "Olbrzymi ptak o skrzydłach szerokich jak żagiel.",
    trait: "Strażnik nieba wysp.",
    origin: "Prastary ptak, który mieszkał na szczytach, zanim zbudowano mosty. Grzmot jego skrzydeł to po prostu siła wielkiego zwierzęcia.",
    habitat: "Najwyższe szczyty wysp.",
    behavior: "Broni gniazda i unika walki, jeśli nic mu nie grozi.",
    food: "Ryby z chmur i ptaki.",
    trivia: "Burza trwa tu tak długo, że jego pióra naładowały się elektrycznością."
});
defineBestiaryCreature("storm_elemental", "flow", ["stormySkies"], "aggressive", {
    look: "Wirujący kłąb chmur z wyładowaniami w środku.",
    trait: "Burza, która przybrała kształt.",
    origin: "Powstała w miejscu, gdzie burza trwa bez przerwy. To skutek Przepływu, nie stworzenie w zwykłym sensie.",
    habitat: "Środek burzowego frontu.",
    behavior: "Atakuje wszystko, co przerywa jej ruch.",
    flow: "Jest skoncentrowaną energią burzy.",
    echo: "Niektórzy twierdzą, że burza trwa od chwili Rozdarcia.",
    trivia: "Piorun w jej wnętrzu uderza zawsze w ten sam punkt."
});
defineBestiaryCreature("sky_templar", "construct", ["stormySkies"], "territorial", {
    look: "Wysoka postać w lśniącej zbroi ze skrzydłami z metalu.",
    trait: "Strażnik nieba, który nadal pilnuje wysp.",
    origin: "Strażnicy wysp strzegli nieba, zanim samo niebo stało się niespokojne. Czy to konstrukt, czy zbroja z dawnym duchem, nie ustalono.",
    habitat: "Mosty i platformy wysp.",
    behavior: "Patroluje trasy i atakuje przybyszów bez ostrzeżenia.",
    flow: "Poruszany Przepływem zgromadzonym w zbroi.",
    echo: "Prawdopodobnie powtarza rozkazy sprzed Rozdarcia.",
    trivia: "Skrzydła nigdy się nie otwierają, mimo że zbroja stoi na krawędzi."
});
defineBestiaryBoss("tempest_sovereign", "flow", ["stormySkies"], {
    aggression: "territorial",
    story: "Władca burzy, o którym opowiadają ci, którzy zbliżyli się do wysp.",
    place: "Jego siedziba to największa wyspa archipelagu, otoczona nieustającym wiatrem.",
    meaning: "Burza słucha jego ruchu, a jego pokonanie osłabia całe niebo.",
    origin: "Nie ma jednego podania. Jedni twierdzą, że to dawny strażnik, który zjednoczył się z burzą, inni, że burza go sobie stworzyła.",
    role: "Dowodzi stworzeniami i konstruktami niebiańskiego archipelagu.",
    reason: "Bez jego pokonania nie zbliżysz się do głównej wyspy, gdzie kończy się archipelag.",
    ancient: "Wyspy podniesiono w górę, gdy ludzie wierzyli, że wysokość oznacza bezpieczeństwo.",
    flowEcho: "Burza ma trwać od chwili Rozdarcia. To tylko przekaz, nie fakt.",
    placeHistory: "Strażnicy pilnowali nieba, aż samo niebo stało się niespokojne.",
    trueNature: "Być może to dawny strażnik, który zlał się z burzą. Być może coś zupełnie innego.",
    secret: "Gdy uderza piorun, w jego świetle na chwilę widać całe miasto, którego wcześniej tam nie było.",
    outcome: "Po jego upadku burza słabnie, choć nie znika, i widać więcej z dawnych wysp."
});
