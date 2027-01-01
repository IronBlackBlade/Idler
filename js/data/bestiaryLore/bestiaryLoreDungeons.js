/* Bestiariusz: przeciwnicy i bossowie lochów.
   Ostatni argument to ID lochu (np. "goblinHideout"), region bierzemy z BESTIARY_DUNGEON_REGIONS. */

/* ---------- Kryjówka Rabusiów z Arven (goblinHideout) ----------
   Zachowujemy techniczne ID goblińskiego lochu dla zgodności z zapisami gry. */
defineBestiaryCreature("goblin_watcher", "nature", ["forest"], "territorial", {
    look: "Człowiek w skórzanym kaftanie, z kuszą i znakiem rabusiów na ramieniu.",
    trait: "Wartownik obserwujący trakty prowadzące do kryjówki.",
    origin: "Zwerbowany przez herszta do pilnowania wejścia i ostrzegania reszty bandy.",
    habitat: "Zewnętrzna strażnica nad leśnym traktem.",
    behavior: "Najpierw obserwuje podróżnych, a potem podnosi alarm.",
    food: "Zrabowane zapasy i prowiant przynoszony z Arven.",
    trivia: "Zna pory, w których kupcy najczęściej wracają traktem."
}, "goblinHideout");
defineBestiaryCreature("goblin_guard", "nature", ["forest"], "territorial", {
    look: "Rabuś w skórzanym pancerzu, z workiem na łupy i krótką bronią.",
    trait: "Pilnuje składu zrabowanych kosztowności.",
    origin: "Dawniej kieszonkowiec, który awansował dzięki skutecznym napadom.",
    habitat: "Magazyn łupów w głębi kryjówki.",
    behavior: "Walczy zawzięcie, by nie stracić zgromadzonych zdobyczy.",
    food: "Wspólne zapasy bandy.",
    trivia: "Każdy worek oznacza nazwą szlaku, z którego pochodzi łup."
}, "goblinHideout");
defineBestiaryCreature("goblin_shaman", "nature", ["forest"], "territorial", {
    look: "Doświadczony najemnik w kolczudze, z mieczem i okutą tarczą.",
    trait: "Szkoleniowiec i zawodowy wojownik wynajęty przez herszta.",
    origin: "Przybył do bandy po tym, jak stracił żołd w służbie lokalnego możnowładcy.",
    habitat: "Koszary i sala ćwiczeń kryjówki.",
    behavior: "Wykorzystuje wojskowe doświadczenie i walczy metodycznie.",
    food: "Najlepsze racje w całej kryjówce.",
    trivia: "Wciąż wydaje rozkazy, jakby dowodził regularnym oddziałem."
}, "goblinHideout");
defineBestiaryCreature("goblin_brute", "nature", ["forest"], "aggressive", {
    look: "Ciężko uzbrojony egzekutor z toporem i bliznami na twarzy.",
    trait: "Prawa ręka herszta, odpowiedzialna za wymuszanie posłuszeństwa.",
    origin: "Zyskał pozycję dzięki sile i bezwzględności.",
    habitat: "Wewnętrzne przejście prowadzące do komnaty herszta.",
    behavior: "Nie ostrzega i nie negocjuje — usuwa każdego intruza.",
    food: "Podwójne racje i najlepsze zdobycze.",
    trivia: "Banda milknie, gdy słyszy jego kroki."
}, "goblinHideout");
defineBestiaryBoss("goblin_king", "nature", ["forest"], {
    story: "Herszt Rabusiów z Arven, który zbudował swoją pozycję na napadach na trakty.",
    place: "Ufortyfikowana kryjówka ukryta wśród leśnych ostępów Zielonego Pogranicza.",
    meaning: "Kontroluje bandę i rozdziela łupy zdobywane na podróżnych.",
    origin: "Były żołnierz, który zebrał wokół siebie dezerterów, najemników i rzezimieszków.",
    role: "Przywódca bandy i właściciel skarbca.",
    reason: "Nie zamierza oddać kryjówki ani zgromadzonego majątku.",
    ancient: "Kryjówkę urządzono w dawnym posterunku przy starym trakcie.",
    flowEcho: "Nie wykazano związku herszta z Przepływem ani Echem.",
    placeHistory: "Dawny posterunek przebudowano na magazyn, koszary i salę dowodzenia.",
    trueNature: "Człowiek, który zorganizował zwykłą bandę rabusiów w sprawną grupę napadową.",
    secret: "Wśród łupów przechowuje dokumenty mogące ujawnić jego dawnych wspólników.",
    outcome: "Po jego upadku banda traci przywódcę, a szlaki wokół Arven stają się bezpieczniejsze."
}, "goblinHideout");

/* ---------- Gniazdo Głębinowych Pełzaczy (koboldTunnels) ---------- */
defineBestiaryCreature("kobold_scout", "nature", ["cave"], "territorial", {
    look: "Niewielki stawonóg o wydłużonym, segmentowanym ciele, licznych odnóżach i twardym, ciemnym pancerzu.",
    trait: "Szybki zwiadowca, który wyczuwa drgania skał i reaguje na najmniejszy ruch w tunelach.",
    origin: "Naturalny mieszkaniec starszych partii podziemi. Jego budowa pozwala mu przeciskać się przez wąskie szczeliny.",
    habitat: "Wąskie rozpadliny i boczne szczeliny skalne na obrzeżach gniazda.",
    behavior: "Unika otwartej walki, dopóki nie wykryje intruza. Wtedy błyskawicznie atakuje i wycofuje się w szczeliny.",
    food: "Drobne jaskiniowe stworzenia i organiczne szczątki.",
    trivia: "Potrafi wyczuć kroki przez grubą warstwę skały."
}, "koboldTunnels");
defineBestiaryCreature("kobold_sapper", "nature", ["cave"], "territorial", {
    look: "Większe, nisko osadzone stworzenie o grubym mineralnym pancerzu, szerokim tułowiu i mocnych odnóżach.",
    trait: "Powolny, wyjątkowo odporny pełzacz, którego pancerz przypomina warstwy miejscowej skały.",
    origin: "Dojrzały osobnik głębinowej populacji. Z czasem na jego pancerzu osadzają się minerały z podłoża.",
    habitat: "Rozległe skalne komory i naturalne półki, na których może odpoczywać i zagrzebywać się w rumowisku.",
    behavior: "Nie ściga długo uciekających ofiar. Broni swojego terytorium, wykorzystując ciężar ciała i wytrzymały pancerz.",
    food: "Twarde jaskiniowe organizmy oraz resztki większych zdobyczy.",
    trivia: "Zrzucenie fragmentu pancerza nie osłabia go na długo — uszkodzone miejsce stopniowo zarasta nową warstwą."
}, "koboldTunnels");
defineBestiaryCreature("kobold_shaman", "nature", ["cave"], "aggressive", {
    look: "Jaskiniowy drapieżnik o ciemnym ciele, ostrych kończynach i nieregularnych, fioletowych kryształach wyrastających z pancerza.",
    trait: "Szybki łowca wykorzystujący ostre odnóża i kryształowe narośla do rozrywania zdobyczy.",
    origin: "Naturalny drapieżnik, którego pancerz obrasta kryształami występującymi w głębszych partiach gniazda.",
    habitat: "Kryształowe żerowiska, gdzie minerały tworzą liczne kryjówki i ostre skalne występy.",
    behavior: "Zasadzka jest jego główną metodą polowania. Atakuje gwałtownie, a następnie odciąga zdobycz w głąb komory.",
    food: "Średnie i małe stworzenia zamieszkujące podziemne tunele.",
    trivia: "Kryształowe narośla są częścią jego pancerza, a nie osobną ozdobą."
}, "koboldTunnels");
defineBestiaryCreature("kobold_champion", "nature", ["cave"], "aggressive", {
    look: "Masywne, nisko zawieszone stworzenie o potężnych szczękach, szerokim przodzie ciała i grubych, łopatowatych kończynach.",
    trait: "Ciężki drapieżnik zdolny rozbijać przeszkody i miażdżyć zdobycz siłą przednich kończyn.",
    origin: "Jeden z największych osobników spotykanych poza centralną komorą gniazda.",
    habitat: "Głębokie legowiska w pobliżu głównych komór gniazda.",
    behavior: "Nie poluje skrycie. Rusza na intruza frontalnie, wykorzystując masę, szczęki i siłę kończyn.",
    food: "Duże stworzenia jaskiniowe oraz pozostałości po polowaniach innych pełzaczy.",
    trivia: "Jego uderzenia potrafią naruszyć nawet mocno spękaną skałę."
}, "koboldTunnels");
defineBestiaryBoss("kobold_tunnel_king", "nature", ["cave"], {
    story: "Matriarcha Głębin jest największym znanym osobnikiem głębinowych pełzaczy i centrum ich gniazda.",
    place: "Jej komnata znajduje się w najgłębszej części sieci tuneli, pośród skupisk jaj, kryształów i naturalnych skalnych tarasów.",
    meaning: "Jej obecność skupia życie całego gniazda. Pozostałe pełzacze utrzymują się w pobliżu jej legowiska i bronią prowadzących do niego przejść.",
    origin: "Największa samica wśród głębinowych pełzaczy. Nie ma dowodów, by jej rozmiar lub zachowanie wynikały z działania magii.",
    role: "Centralna samica rozrodcza i dominujący osobnik gniazda.",
    reason: "Atakuje każdego, kto dociera do komory i zagraża jej jajom.",
    ancient: "Brak dowodów na związek gniazda z dawną cywilizacją.",
    flowEcho: "Nie stwierdzono potwierdzonego związku Matriarchy z Przepływem, Echem ani Wielkim Rozdarciem.",
    placeHistory: "Gniazdo powstało w starszej sieci naturalnych tuneli, którą górnicy odkryli podczas ekspedycji. Po zaginięciach wypraw przejścia zamknięto.",
    trueNature: "Naturalne stworzenie jaskiniowe — ogromna samica głębinowego gatunku.",
    secret: "W centralnej komorze znajdują się skupiska jaj, których pilnuje Matriarcha.",
    outcome: "Pokonanie Matriarchy rozbija obronę gniazda i pozwala bezpieczniej zbadać jego najgłębsze partie."
}, "koboldTunnels");

/* ---------- Krypta Ostatniego Przymierza (guardianSanctum) ---------- */
defineBestiaryCreature("runic_sentinel", "undead", ["ruins"], "territorial", {
    look: "Pusta, ożywiona zbroja dawnego obrońcy, uzbrojona w miecz i tarczę.",
    trait: "Strażnik grobowca, który nadal pilnuje wejścia do kompleksu pochówków.",
    origin: "Zbroja należała do jednego z obrońców Cytadeli Ostatniego Przymierza.",
    habitat: "Przedsionek Poległych, przy wejściu do krypty.",
    behavior: "Atakuje intruzów, nie wydając żadnego głosu.",
    trivia: "W środku zbroi nie ma ciała."
}, "guardianSanctum");
defineBestiaryCreature("guardian_phantom", "undead", ["ruins"], "aggressive", {
    look: "Rozkładające się ciało dawnego żołnierza, wciąż odziane we fragmenty starego wyposażenia.",
    trait: "Nieumarły wojownik, który nadal posługuje się bronią z czasów Przymierza.",
    origin: "Jeden z dawnych obrońców pochowanych w krypcie.",
    habitat: "Sala Grobowców, pomiędzy kamiennymi sarkofagami.",
    behavior: "Powolny, lecz nieustępliwy. Atakuje każdego, kto narusza spokój nekropolii.",
    trivia: "Na fragmentach jego wyposażenia wciąż można rozpoznać znak Przymierza."
}, "guardianSanctum");
defineBestiaryCreature("ancient_arbiter", "undead", ["ruins"], "aggressive", {
    look: "Półprzezroczysty duch dawnego oficera w zniszczonej zbroi i bordowym płaszczu.",
    trait: "Widmowy dowódca, który nadal wydaje rozkazy nieistniejącemu oddziałowi.",
    origin: "Duch jednego z oficerów dawnego Przymierza.",
    habitat: "Galeria Dowódców, pośród posągów i płaskorzeźb upamiętniających dawnych oficerów.",
    behavior: "Atakuje z dystansu i zakłóca ruchy przeciwników.",
    trivia: "Jego gesty przypominają komendy wydawane żołnierzom."
}, "guardianSanctum");
defineBestiaryCreature("sanctum_colossus", "undead", ["ruins"], "aggressive", {
    look: "Potężny nieumarły wojownik w ciężkiej, ozdobionej symbolami Przymierza zbroi.",
    trait: "Rycerz Przymierza, który nawet po śmierci strzeże zapieczętowanej części krypty.",
    origin: "Dawny rycerz i obrońca pochowany za wewnętrznymi wrotami.",
    habitat: "Zapieczętowana Krypta.",
    behavior: "Nieustępliwie odpiera każdego, kto próbuje przejść dalej.",
    trivia: "Jego zbroja jest znacznie lepiej zachowana niż wyposażenie pozostałych nieumarłych."
}, "guardianSanctum");
defineBestiaryBoss("eternal_guardian", "undead", ["ruins"], {
    story: "Ostatni Strażnik jest dawnym dowódcą, który nadal strzeże krypty.",
    place: "Spoczywa w Komnacie Ostatniego Obrońcy, w najgłębszej części kompleksu pochówków.",
    meaning: "Jest ostatnią przeszkodą oddzielającą intruzów od serca krypty.",
    origin: "Dawny dowódca i obrońca Cytadeli Ostatniego Przymierza.",
    role: "Ostatni obrońca krypty.",
    reason: "Nadal strzeże powierzonego mu miejsca, choć nie wiadomo, dlaczego jego istnienie trwa.",
    ancient: "Był jednym z dowódców Przymierza.",
    flowEcho: "Nie ustalono, co podtrzymuje jego istnienie. Nie należy przypisywać tego automatycznie Przepływowi, Echu ani Wielkiemu Rozdarciu.",
    placeHistory: "Krypta była zamkniętym kompleksem pochówków dawnych dowódców i obrońców.",
    trueNature: "Nieumarły dawny dowódca.",
    secret: "Przyczyna jego trwania pozostaje nieznana.",
    outcome: "Pokonanie Ostatniego Strażnika kończy wyprawę do Krypty Ostatniego Przymierza."
}, "guardianSanctum");

/* ---------- Opuszczona Strażnica Białych Rubieży (frostCitadel) ---------- */
defineBestiaryCreature("ice_warg", "nature", ["ice"], "aggressive", {
    look: "Duży, jasny wilkor o gęstym futrze, z lodem osiadłym na pysku i łapach.",
    trait: "Drapieżnik, który urządził legowisko przy zamarzniętej bramie strażnicy.",
    origin: "Naturalny mieszkaniec północnych rubieży, który nauczył się polować wśród ruin.",
    habitat: "Zamarznięta brama i zasypane śniegiem podejścia do strażnicy.",
    behavior: "Atakuje intruzów, broniąc swojego legowiska.",
    food: "Górskie zwierzęta i drobne stworzenia żyjące pod śniegiem."
}, "frostCitadel");
defineBestiaryCreature("wild_frost_guardian", "anomaly", ["ice"], "aggressive", {
    look: "Zdziczała, wychudzona postać dawnego strażnika w zniszczonym, oblodzonym wyposażeniu.",
    trait: "Pozostałość po załodze, która nie opuściła koszar.",
    origin: "Nie wiadomo, co doprowadziło dawnych mieszkańców do obecnego stanu.",
    habitat: "Opuszczone koszary strażnicy.",
    behavior: "Porusza się chaotycznie i gwałtownie reaguje na obcych.",
    echo: "W ruinach mogą nadal rozbrzmiewać ślady dawnych rozkazów."
}, "frostCitadel");
defineBestiaryCreature("frost_crawler", "nature", ["ice"], "aggressive", {
    look: "Niskie, wydłużone stworzenie o segmentowanym ciele i pancerzu pokrytym grubym szronem.",
    trait: "Pełzacz przystosowany do ciasnych, lodowych przejść.",
    origin: "Gatunek, który zadomowił się w szczelinach i podziemnych korytarzach północy.",
    habitat: "Lodowe korytarze i szczeliny pod strażnicą.",
    behavior: "Wykorzystuje niską sylwetkę, by zbliżyć się do ofiary niezauważenie.",
    food: "Drobne zwierzęta i resztki organiczne."
}, "frostCitadel");
defineBestiaryCreature("frost_knight", "anomaly", ["ice"], "aggressive", {
    look: "Wysoki rycerz w ciężkiej, skutej lodem zbroi, z długim ostrzem.",
    trait: "Ostatni obrońca sali dowodzenia.",
    origin: "Pochodzenie istoty pozostaje niejasne; zbroja może skrywać dawną osobę albo coś, co ją zastąpiło.",
    habitat: "Sala dowodzenia Opuszczonej Strażnicy.",
    behavior: "Atakuje każdego, kto przekroczy próg sali.",
    echo: "W jego ruchach można dostrzec pozostałości dawnego wojskowego treningu."
}, "frostCitadel");
defineBestiaryBoss("ice_regent", "anomaly", ["ice"], {
    story: "Lodowy Namiestnik czeka na dziedzińcu, jakby strażnica wciąż pozostawała pod jego władzą.",
    place: "Dziedziniec Lodowego Władcy jest otwartą, skutą lodem przestrzenią otoczoną murami opuszczonej strażnicy.",
    meaning: "Jego obecność sprawia, że opuszczona strażnica nadal wydaje się broniona.",
    origin: "Nie wiadomo, czy był dawnym dowódcą, istotą z lodu, czy czymś, co przybrało postać strażnika.",
    role: "Namiestnik pilnujący ostatniego dziedzińca.",
    reason: "Nie pozwala nikomu wejść głębiej w obręb strażnicy.",
    ancient: "Strażnica była niegdyś wysuniętym punktem obronnym na północnych rubieżach.",
    flowEcho: "Nie ma pewności, czy jego trwanie wiąże się z Przepływem, Echem czy zjawiskiem naturalnym.",
    placeHistory: "Po opuszczeniu strażnicy śnieg i lód stopniowo przejęły dziedziniec, koszary i sale dowodzenia.",
    trueNature: "Pozostaje nieustalona.",
    secret: "Nie wiadomo, dlaczego Namiestnik nie opuścił strażnicy razem z jej dawną załogą.",
    outcome: "Pokonanie Lodowego Namiestnika kończy wyprawę do Opuszczonej Strażnicy Białych Rubieży."
}, "frostCitadel");

/* ---------- Serce Wulkanu (volcanoHeart) ---------- */
defineBestiaryCreature("magma_warrior", "flow", ["volcano"], "aggressive", {
    look: "Wojownik z czarnych skał, z żyłami magmy.",
    trait: "Wojownik ognia, który służy wulkanowi.",
    origin: "Prawdopodobnie ukształtowany przez Przepływ w żarze. Nie wiadomo, czy był kiedyś żywy.",
    habitat: "Komory magmy.",
    behavior: "Walczy bez wytchnienia.",
    flow: "Jego ciało zawdzięcza kształt Przepływowi.",
    trivia: "Jego kroki zostawiają wypalone odciski."
}, "volcanoHeart");
defineBestiaryCreature("ember_stalker", "nature", ["volcano"], "aggressive", {
    look: "Smukły drapieżnik z żarzącymi się oczami.",
    trait: "Łowca, który skrada się wśród iskier.",
    origin: "Dzikie zwierzę przystosowane do życia przy lawie.",
    habitat: "Wąskie półki skalne.",
    behavior: "Podkrada się i atakuje z zaskoczenia.",
    food: "Zwierzęta, które odważą się zbliżyć do wulkanu.",
    trivia: "Jego futro dymi, kiedy biegnie."
}, "volcanoHeart");
defineBestiaryCreature("obsidian_sage", "flow", ["volcano"], "territorial", {
    look: "Postać z czarnego szkła, która mówi cichym głosem.",
    trait: "Mędrzec, który nasłuchuje wulkanu.",
    origin: "Prawdopodobnie ukształtowany przez Przepływ wewnątrz wulkanu.",
    habitat: "Obsydianowe komnaty.",
    behavior: "Medytuje i odpiera intruzów.",
    flow: "Jego ciało wibruje w rytmie wulkanu.",
    trivia: "Jeśli przyłożyć do niego ucho, słychać odległe uderzenia młota."
}, "volcanoHeart");
defineBestiaryCreature("inferno_colossus", "flow", ["volcano"], "territorial", {
    look: "Gigantyczny, płonący kolos.",
    trait: "Wielki strażnik serca wulkanu.",
    origin: "Powstał z lawy i żaru. Czy ktoś go ukształtował, nie wiadomo.",
    habitat: "Centralna komora.",
    behavior: "Chroni serce wulkanu.",
    flow: "Utrzymywany przez Przepływ i żar.",
    trivia: "Jego kroki wywołują wstrząsy."
}, "volcanoHeart");
defineBestiaryBoss("flame_tyrant", "flow", ["volcano"], {
    story: "Tyran ognia, który rządzi sercem wulkanu.",
    place: "Serce wulkanu to ogromna komora wypełniona magmą.",
    meaning: "To źródło żaru pustkowia.",
    origin: "Prawdopodobnie ukształtował się z żaru i Przepływu. Niektórzy łączą go ze smokiem.",
    role: "Utrzymuje żar wulkanu.",
    reason: "Trzyma dostęp do najgłębszej komory.",
    ancient: "Komora była kiedyś paleniskiem dawnych kowali.",
    flowEcho: "Przepływ zasila jego ciało. Echo powtarza dawny rytm kuźni.",
    placeHistory: "Kowale uważali to miejsce za najlepsze palenisko świata.",
    trueNature: "Być może wytwór Przepływu, a może coś starszego. Pozostaje nierozstrzygnięte.",
    secret: "W jego ciele tli się mały kawałek metalu z kuźni.",
    outcome: "Po jego upadku żar słabnie i komora milknie."
}, "volcanoHeart");

/* ---------- Forteca Pękniętej Rzeczywistości (abyssCitadel) ---------- */
defineBestiaryCreature("memory_keeper", "anomaly", ["abyss"], "aggressive", {
    look: "Humanoidalna istota o nieregularnej sylwetce; fragmenty jej ciała są przesunięte względem siebie.",
    trait: "Rozdarci Wędrowcy pojawiają się w pobliżu Pękniętej Bramy.",
    origin: "Nieznane. Nie wiadomo, czy byli kiedyś ludźmi, czy od początku należeli do innej formy życia.",
    habitat: "Pęknięta Brama Fortecy.",
    behavior: "Poruszają się chwiejnie, jakby ich części nie zajmowały tego samego miejsca.",
    trivia: "Ich sylwetki czasem na ułamek chwili układają się w kilka niezgodnych pozycji."
}, "abyssCitadel");
defineBestiaryCreature("rift_stalker", "anomaly", ["abyss"], "aggressive", {
    look: "Smukły, czworonożny drapieżnik o ciemnej skórze i ostrych kończynach.",
    trait: "Potrafi na krótko zniknąć i pojawić się w innym miejscu.",
    origin: "Nieznane. Jego zdolności są związane z zaburzeniami przestrzeni wewnątrz fortecy.",
    habitat: "Sala Zniekształceń.",
    behavior: "Obserwuje ofiarę, po czym błyskawicznie zmienia pozycję i atakuje.",
    trivia: "Ślady jego łap nie zawsze pojawiają się w miejscu, w którym dotknął podłoża."
}, "abyssCitadel");
defineBestiaryCreature("void_seer", "construct", ["abyss"], "territorial", {
    look: "Walcząca konstrukcja złożona z oderwanych fragmentów pancerza i surowych kryształów.",
    trait: "Fragmenty pancerza utrzymują się wokół niej mimo braku widocznych połączeń.",
    origin: "Nieznane. Nie wiadomo, czy była częścią dawnego wyposażenia fortecy.",
    habitat: "Rozdarty Dziedziniec.",
    behavior: "Atakuje intruzów, wykorzystując ciężkie odłamki pancerza.",
    trivia: "Po jej zatrzymaniu fragmenty przez pewien czas nadal unoszą się nad ziemią."
}, "abyssCitadel");
defineBestiaryCreature("chaos_colossus", "undead", ["abyss"], "aggressive", {
    look: "Dawny wojownik, którego ciało i zbroja zostały połączone w jedną niestabilną formę.",
    trait: "Zbroja wrasta w ciało, a dawna sylwetka obrońcy jest wciąż rozpoznawalna.",
    origin: "Nieznane. Nie wiadomo, kim był przed przemianą ani co ją spowodowało.",
    habitat: "Komnata Echa.",
    behavior: "Walczy pozostałościami dawnej broni i ciężarem zrośniętej z ciałem zbroi.",
    trivia: "W jego ruchach czasem można dostrzec ślady dawnego wyszkolenia."
}, "abyssCitadel");
defineBestiaryBoss("abyss_citadel_sovereign", "anomaly", ["abyss"], {
    story: "Strażnik Rozdarcia zamyka drogę do najgłębszej części fortecy.",
    place: "Serce Fortecy, którego architektura nie odpowiada zewnętrznemu kształtowi budowli.",
    meaning: "Potężna istota o nieznanym pochodzeniu.",
    origin: "Nieznane. Nie ma pewności, czy została stworzona, czy pojawiła się w wyniku zdarzeń w tym miejscu.",
    role: "Strzeże Serca Fortecy.",
    reason: "Atakuje każdego, kto dociera do finałowej komnaty.",
    ancient: "Nie wiadomo, czy istniał przed Wielkim Rozdarciem.",
    flowEcho: "Nie przesądzamy, czy jego natura ma związek z Echem, Przepływem czy innym zjawiskiem.",
    placeHistory: "Wnętrze fortecy nie zgadza się z jej zewnętrzną architekturą.",
    trueNature: "Pochodzenie i natura Strażnika pozostają nieznane.",
    secret: "Fragmenty jego ciała nie zawsze pozostają w tej samej pozycji.",
    outcome: "Po jego pokonaniu forteca pozostaje tajemnicza, a anomalie nie znikają."
}, "abyssCitadel");

/* ---------- Pałac Głębin (deepPalace) ---------- */
defineBestiaryCreature("sunken_gate_guardian", "anomaly", ["sunkenKingdom"], "territorial", {
    look: "Zbrojna postać w koralowej zbroi, stojąca przy bramie.",
    trait: "Wartownik zatopionej bramy.",
    origin: "Według legend to jeden z gwardzistów, którzy zginęli przy bramie.",
    habitat: "Brama pałacu.",
    behavior: "Pilnuje wejścia.",
    echo: "Prawdopodobnie utrzymuje go Echo ostatniej warty.",
    trivia: "Ma tarczę z herbem, którego nikt nie rozpoznaje."
}, "deepPalace");
defineBestiaryCreature("court_hydromancer", "flow", ["sunkenKingdom"], "territorial", {
    look: "Postać w niebieskich szatach, z wodnymi kulami wokół dłoni.",
    trait: "Nadworny mag wody.",
    origin: "Według podań służył królewskiemu dworowi. Dzisiaj nie wiadomo, kim naprawdę jest.",
    habitat: "Sala audiencyjna.",
    behavior: "Kontroluje wodę i broni pałacu.",
    flow: "Posługuje się Przepływem związanym z wodą.",
    trivia: "Krople wody wokół niego nigdy nie spadają."
}, "deepPalace");
defineBestiaryCreature("royal_siren", "flow", ["sunkenKingdom"], "aggressive", {
    look: "Syrena w koronie z pereł, z głosem jak dzwon.",
    trait: "Śpiewaczka dworska.",
    origin: "Prawdopodobnie istota morska związana z królestwem. Jej pochodzenie jest niepewne.",
    habitat: "Komnaty muzyczne.",
    behavior: "Śpiewa i wabi intruzów.",
    flow: "Jej śpiew jest wzmocniony Przepływem.",
    trivia: "Melodia jest zawsze taka sama, ale zdaje się brzmieć inaczej."
}, "deepPalace");
defineBestiaryCreature("palace_reef_colossus", "flow", ["sunkenKingdom"], "territorial", {
    look: "Olbrzymia rafa o kształcie człowieka.",
    trait: "Rafa, która pilnuje pałacu.",
    origin: "Podobna do Koralowego Kolosa, lecz większa i starsza.",
    habitat: "Wnętrza pałacu.",
    behavior: "Broni pałacu i niszczy intruzów.",
    flow: "Jego ruch wynika z Przepływu w koralu.",
    trivia: "Rośnie dalej, nawet gdy stoi bez ruchu."
}, "deepPalace");
defineBestiaryBoss("spectral_deep_king", "anomaly", ["sunkenKingdom"], {
    story: "Widmowy władca pałacu, który zasiada na tronie od dnia zatonięcia.",
    place: "Pałac Głębin to zatopione serce królestwa, pełne sal i korytarzy.",
    meaning: "Panuje nad strażnikami pałacu.",
    origin: "Według podań to król, który zatonął wraz z królestwem. Nie ma na to dowodu.",
    role: "Władca pałacu.",
    reason: "Zagradza drogę do sali tronowej.",
    ancient: "Pałac zbudowano w czasach, gdy królestwo słynęło z żeglarzy.",
    flowEcho: "Prawdopodobnie jest Echem króla, które nie zgasło.",
    placeHistory: "Królestwo zatonęło w jedną noc, a pałac zachował wszystko oprócz życia.",
    trueNature: "Być może Echo, być może coś więcej. Kroniki nie rozstrzygają.",
    secret: "Na jego tronie leży korona, którą nosi też Lewiatan Korony.",
    outcome: "Po jego upadku pałac milknie, a zatopione dzwony cichną."
}, "deepPalace");

/* ---------- Pryzmatyczna Iglica (prismaticSpire) ---------- */
defineBestiaryCreature("spire_crystal_sentinel", "construct", ["crystalPeaks"], "territorial", {
    look: "Smukły konstrukt z kryształu, ze światłem w rdzeniu.",
    trait: "Wartownik iglicy.",
    origin: "Zbudowany przez uczonych Ery Wielkiej Pamięci.",
    habitat: "Schody iglicy.",
    behavior: "Pilnuje wejść i reaguje na ruch.",
    flow: "Zasilany Przepływem w kryształach.",
    trivia: "Jego rdzeń zmienia kolor w zależności od nastroju iglicy."
}, "prismaticSpire");
defineBestiaryCreature("prismatic_channeler", "flow", ["crystalPeaks"], "territorial", {
    look: "Postać w szatach z kryształowych płatków.",
    trait: "Kanalizator światła i energii.",
    origin: "Prawdopodobnie dawny uczony związany z kryształami, który zmienił się pod wpływem Przepływu.",
    habitat: "Sale rezonansu.",
    behavior: "Kieruje światło i broni iglicy.",
    flow: "Kieruje Przepływem, który zgromadził się w kryształach.",
    echo: "Czasem w jego świetle pojawiają się zapisane rozmowy.",
    trivia: "Nuci cicho, co wzmacnia kryształy wokół."
}, "prismaticSpire");
defineBestiaryCreature("geode_titan", "flow", ["crystalPeaks"], "territorial", {
    look: "Wielki stwór z kryształowymi geodami zamiast mięśni.",
    trait: "Ciężka, wolna istota.",
    origin: "Według teorii powstał z geod, w których Przepływ zgromadził się wyjątkowo mocno.",
    habitat: "Hale iglicy.",
    behavior: "Broni swojego terytorium.",
    flow: "Jego ciało jest ukształtowane Przepływem.",
    trivia: "Gdy się porusza, geody wewnątrz brzęczą."
}, "prismaticSpire");
defineBestiaryCreature("spire_prismatic_guardian", "construct", ["crystalPeaks"], "territorial", {
    look: "Wysoki strażnik z pryzmatycznymi skrzydłami z kryształu.",
    trait: "Strażnik tronu iglicy.",
    origin: "Zbudowany jako ostatnia zapora przed władcą iglicy.",
    habitat: "Sala tronowa.",
    behavior: "Pilnuje wejścia do tronu.",
    flow: "Zasilany Przepływem iglicy.",
    echo: "Powtarza polecenia zapisane w krysztale.",
    trivia: "Jego skrzydła rozszczepiają światło na barwy, których nie ma w tęczy."
}, "prismaticSpire");
defineBestiaryBoss("prismatic_spire_sovereign", "flow", ["crystalPeaks"], {
    story: "Władca iglicy, który rządzi światłem i kryształami.",
    place: "Iglica to wysoka wieża z kryształu, której szczyt ginie w chmurach.",
    meaning: "Kontroluje kryształy wokół i ich zapisy.",
    origin: "Prawdopodobnie jest dziełem uczonych, którzy chcieli stworzyć strażnika wiedzy. Nie ma na to potwierdzenia.",
    role: "Władca iglicy i strażnik archiwum.",
    reason: "Blokuje dostęp do najwyższych zapisów.",
    ancient: "Iglicę zbudowano w Erze Wielkiej Pamięci.",
    flowEcho: "Ma związek z Przepływem w krysztale i Echem zapisanym w nim.",
    placeHistory: "Iglica miała utrwalać wiedzę. Po Rozdarciu kryształy zaczęły ją odtwarzać chaotycznie.",
    trueNature: "Być może konstrukt, który uzyskał własną wolę. Nie wiadomo.",
    secret: "Jego tron odbija obrazy ludzi, których nigdy tu nie było.",
    outcome: "Po jego upadku iglica milknie, a zapisy kryształów stają się spokojniejsze."
}, "prismaticSpire");

/* ---------- Kuźnia Tytana (titanForge) ---------- */
defineBestiaryCreature("forge_sentry", "construct", ["forgottenDepths"], "territorial", {
    look: "Smukły automat z mosiądzu, z młotem w ręku.",
    trait: "Wartownik kuźni.",
    origin: "Zbudowany przez dawnych mieszkańców Głębin do pilnowania warsztatów.",
    habitat: "Wejścia do kuźni.",
    behavior: "Pilnuje bram i atakuje intruzów.",
    flow: "Napędza go Przepływ.",
    trivia: "Jego młot zawsze bije w jednym rytmie."
}, "titanForge");
defineBestiaryCreature("clockwork_overseer", "construct", ["forgottenDepths"], "territorial", {
    look: "Wysoki mechanizm z wieloma ramionami i wskazówkami.",
    trait: "Nadzorca, który kontroluje pracę innych automatów.",
    origin: "Zbudowany, by koordynować kuźnię. Jego programem są wzory zębatek.",
    habitat: "Hala sterowania.",
    behavior: "Nadzoruje i karze zakłócenia.",
    flow: "Poruszany przepływem energii.",
    trivia: "Jego zegary pokazują godzinę, której nikt nie zna."
}, "titanForge");
defineBestiaryCreature("slag_behemoth", "flow", ["forgottenDepths"], "aggressive", {
    look: "Olbrzymia bryła z żużla, z żarem w szczelinach.",
    trait: "Stwór, który powstał z odpadów kuźni.",
    origin: "Według teorii żużel kuźni ożył pod wpływem Przepływu i żaru.",
    habitat: "Zbiorniki żużla.",
    behavior: "Przesuwa się powoli i niszczy wszystko.",
    flow: "Ożywiony Przepływem.",
    trivia: "Pozostawia za sobą smugi gorącego żużla."
}, "titanForge");
defineBestiaryCreature("anvil_warden", "construct", ["forgottenDepths"], "territorial", {
    look: "Ciężki strażnik z kowadłem zamiast tarczy.",
    trait: "Opiekun Wielkiego Kowadła.",
    origin: "Zbudowany, by chronić najważniejsze kowadło kuźni.",
    habitat: "Sala Wielkiego Kowadła.",
    behavior: "Broni kowadła i uderza z całej siły.",
    flow: "Zasilany Przepływem.",
    trivia: "Każde uderzenie wydaje ten sam ton."
}, "titanForge");
defineBestiaryBoss("ancient_forge_titan", "construct", ["forgottenDepths"], {
    story: "Pradawny tytan, najstarszy strażnik kuźni.",
    place: "Kuźnia Tytana to najgłębsza część miasta, pełna rozżarzonych palenisk.",
    meaning: "Chroni największe dzieło kuźni.",
    origin: "Według legend poprzedza Tytana Kuźni z głównej hali. Niektórzy uważają, że to ten sam byt w innej epoce.",
    role: "Pierwszy strażnik kuźni.",
    reason: "Blokuje dostęp do najgłębszych palenisk.",
    ancient: "Zbudowany przez dawnych mieszkańców Głębin.",
    flowEcho: "Zasilany Przepływem, a jego rozkazy pochodzą z Echa dawnych mistrzów.",
    placeHistory: "Mistrzowie ukryli tu swoje największe dzieła.",
    trueNature: "Konstrukt, który nie wie, że kuźnia jest pusta.",
    secret: "W jego piersi tli się płomień z pierwszego paleniska miasta.",
    outcome: "Po jego upadku kuźnia milknie, a najgłębsze paleniska gasną."
}, "titanForge");

/* ---------- Błyskawiczna Cytadela (lightningCitadel) ---------- */
defineBestiaryCreature("storm_sentinel", "construct", ["stormySkies"], "territorial", {
    look: "Metalowy strażnik z antenami przyciągającymi pioruny.",
    trait: "Wartownik cytadeli.",
    origin: "Zbudowany, by chronić cytadelę przed burzą.",
    habitat: "Mury cytadeli.",
    behavior: "Pilnuje murów i atakuje intruzów.",
    flow: "Zasilany energią burzy.",
    trivia: "Przyciąga pioruny, ale nigdy się nie uszkadza."
}, "lightningCitadel");
defineBestiaryCreature("cloud_oracle", "flow", ["stormySkies"], "territorial", {
    look: "Postać w szatach z chmur, z oczami jak błyskawice.",
    trait: "Wyrocznia burzy.",
    origin: "Według podań przepowiada pogodę. Pochodzenie jest nieznane.",
    habitat: "Wieże cytadeli.",
    behavior: "Przepowiada i broni wież.",
    flow: "Jest związana z energią burzy.",
    echo: "Jej przepowiednie mogą być echem dawnych burz.",
    trivia: "Jej przepowiednie spełniają się z opóźnieniem."
}, "lightningCitadel");
defineBestiaryCreature("thunder_colossus", "flow", ["stormySkies"], "territorial", {
    look: "Olbrzymia postać z chmur i metalu.",
    trait: "Kolos, który grzmi przy każdym kroku.",
    origin: "Powstał z burzy i metalowych konstrukcji cytadeli.",
    habitat: "Hale cytadeli.",
    behavior: "Broni głównej hali.",
    flow: "Napędzany burzą.",
    trivia: "Jego kroki słychać na całych wyspach."
}, "lightningCitadel");
defineBestiaryCreature("gale_templar_captain", "construct", ["stormySkies"], "territorial", {
    look: "Wysoka zbroja ze skrzydłami z metalu i hełmem w kształcie głowy ptaka.",
    trait: "Dowódca templariuszy burzy.",
    origin: "Strażnik wysp. Czy to konstrukt, czy zbroja z dawnym duchem, nie ustalono.",
    habitat: "Sala dowodzenia.",
    behavior: "Dowodzi strażnikami i atakuje intruzów.",
    flow: "Poruszany Przepływem zgromadzonym w zbroi.",
    echo: "Prawdopodobnie powtarza rozkazy sprzed Rozdarcia.",
    trivia: "Jego skrzydła zawsze skierowane są w stronę burzy."
}, "lightningCitadel");
defineBestiaryBoss("citadel_stormlord", "flow", ["stormySkies"], {
    story: "Pan cytadeli, który zarządza burzą nad wyspami.",
    place: "Błyskawiczna Cytadela to wieża pełna wyładowań, wzniesiona na szczycie największej wyspy.",
    meaning: "Kontroluje przepływ energii burzy.",
    origin: "Prawdopodobnie był dowódcą strażników, który zlał się z burzą. To tylko teoria.",
    role: "Pan cytadeli.",
    reason: "Blokuje dostęp do głównej komory cytadeli.",
    ancient: "Cytadela powstała w czasach, gdy wyspy wzniesiono w górę.",
    flowEcho: "Burza trwa od Rozdarcia. Jego związek z nią jest niepotwierdzony.",
    placeHistory: "Cytadela miała chronić wyspy przed burzą, ale burza ją przejęła.",
    trueNature: "Być może strażnik, który zjednoczył się z burzą.",
    secret: "Każdy piorun w cytadeli uderza w ten sam punkt, w którym stoi jego tron.",
    outcome: "Po jego upadku wyładowania w cytadeli słabną, a mosty między wyspami się uspokajają."
}, "lightningCitadel");
