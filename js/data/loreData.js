/* ======================================================
   VELMORA - DANE LORE (wersja 0.3.0)
   ------------------------------------------------------
   Ten plik zawiera tylko TEKSTY świata (bez mechaniki gry):
   - WORLD_LORE: motto, trzy siły, Wielkie Rozdarcie, Architekt, epoki,
     wpisy Kronik;
   - REGION_LORE: opisy istniejących lokacji (klucz = ID lokacji z
     js/data/locations/, ID lokacji NIE są zmieniane);
   - CODEX_SECTIONS: lista działów Kodeksu (gotowe i planowane).

   Jak dodać nowy wpis do Kronik: dopisz obiekt do WORLD_LORE.chronicles.
   Jak dodać opis nowej lokacji: dodaj klucz do REGION_LORE.
   Warunki odkrycia opisuje pole "unlock" (patrz js/codex.js):
     { type: "codex" }             - od odblokowania Kodeksu,
     { type: "level", level: N }   - od poziomu postaci N.
   ====================================================== */

const WORLD_LORE = {
    name: "Velmora",
    motto: "Świat, który pamięta więcej, niż zdradza.",
    currentEra: "Era Odbudowy",

    /* Trzy pierwotne siły - pokazywane w jednym wpisie Kronik. */
    forces: [
        {
            id: "matter",
            icon: "⛰️",
            name: "Materia",
            text:
                "Podstawa fizycznego istnienia. Z niej powstały góry, oceany, rośliny, zwierzęta " +
                "i ciała wszystkich żywych istot."
        },
        {
            id: "flow",
            icon: "🌊",
            name: "Przepływ",
            text:
                "Energia przenikająca świat. Jest źródłem magii, wpływa na życie i potrafi " +
                "zmieniać otoczenie, które dotknie."
        },
        {
            id: "echo",
            icon: "🔔",
            name: "Echo",
            text:
                "Pamięć świata. Przechowuje ślady wydarzeń, wspomnień i dawnych cywilizacji. " +
                "Potrafi oddziaływać na teraźniejszość, a czasem ujawnia alternatywne wersje " +
                "tego, co się wydarzyło."
        }
    ],

    /* Pięć epok historii. Ostatnia jest erą, w której żyje bohater. */
    eras: [
        {
            id: "era_dawn",
            number: 1,
            name: "Era Zarania",
            text:
                "Czasy, o których nie przetrwały żadne pewne zapisy. Opowieści mówią, że Materia, " +
                "Przepływ i Echo splatały się wtedy swobodnie, a świat dopiero uczył się własnego kształtu."
        },
        {
            id: "era_kingdoms",
            number: 2,
            name: "Era Wysokich Królestw",
            text:
                "Pierwsze wielkie cywilizacje wznosiły miasta w górach, pod ziemią i nad morzem. " +
                "Uczyły się czerpać z Przepływu, zapisywać Echo w kamieniu i metalu, a swoją potęgę " +
                "uważały za trwałą."
        },
        {
            id: "era_memory",
            number: 3,
            name: "Era Wielkiej Pamięci",
            text:
                "Złoty wiek uczonych i budowniczych. Powstały archiwa, kryształowe biblioteki i " +
                "maszyny, które pamiętały więcej niż ich twórcy. Wtedy też po raz pierwszy ostrzegano, " +
                "że świat zapamiętuje także to, o czym ludzie wolą zapomnieć."
        },
        {
            id: "era_fall",
            number: 4,
            name: "Era Upadku",
            text:
                "Czas Wielkiego Rozdarcia i lat po nim. Cywilizacje rozsypały się w ciągu jednego " +
                "pokolenia, a z ich ruin zaczęły wyrastać anomalie i niestabilne obszary rzeczywistości. " +
                "Wiele ksiąg spłonęło, jeszcze więcej ucichło."
        },
        {
            id: "era_rebuilding",
            number: 5,
            name: "Era Odbudowy",
            text:
                "Obecna epoka. Kilkaset lat po Rozdarciu ludzie wracają na ziemie, które uznawano za " +
                "stracone: odbudowują osady, otwierają szlaki i wyprawiają się po ocalałe tajemnice. " +
                "To czas odwagi, handlu i ostrożnej nadziei."
        }
    ],

    /*
     * Wpisy Kronik. Pola:
     *   id, icon, title, paragraphs (lista akapitów), unlock, hint (podpowiedź, gdy zablokowany)
     *   kind: "forces" -> wpis pokazuje listę trzech sił, "eras" -> listę pięciu epok
     */
    chronicles: [
        {
            id: "chronicle_world",
            icon: "🌍",
            title: "O świecie Velmory",
            unlock: { type: "codex" },
            paragraphs: [
                "Velmora to rozległy świat lasów, gór, mórz i miast, w którym każda droga prowadzi " +
                "gdzieś, gdzie ktoś już kiedyś był. Pod barwnymi krajobrazami kryją się ślady dawnych " +
                "cywilizacji, a w ruinach nadal słychać echa ich codzienności.",
                "Mieszkańcy żyją w Erze Odbudowy: budują, handlują i wyruszają na wyprawy. O przeszłości " +
                "mówią niechętnie. Nie dlatego, że jej nie pamiętają, ale dlatego, że pamiętają ją zbyt " +
                "różnie."
            ]
        },
        {
            id: "chronicle_forces",
            icon: "🔱",
            title: "Trzy pierwotne siły",
            kind: "forces",
            unlock: { type: "codex" },
            paragraphs: [
                "Uczeni Velmory zgadzają się co do jednego: wszystko, co istnieje, wyrasta z trzech sił. " +
                "Spierają się o to, która z nich była pierwsza i czy jest ich naprawdę tylko trzy."
            ]
        },
        {
            id: "chronicle_eras",
            icon: "⏳",
            title: "Pięć epok",
            kind: "eras",
            unlock: { type: "codex" },
            paragraphs: [
                "Kronikarze dzielą dzieje świata na pięć epok. Granice między nimi są umowne, " +
                "a najstarsze z nich opisano na podstawie legend, nie dokumentów."
            ]
        },
        {
            id: "chronicle_beliefs",
            icon: "🕯️",
            title: "Bogowie i wierzenia",
            unlock: { type: "level", level: 15 },
            hint: "Poznasz, gdy zdobędziesz doświadczenie w podróży (poziom 15).",
            paragraphs: [
                "W Velmorze modli się wielu do wielu. Jedni czczą siły natury, inni opiekunów " +
                "dawnych królestw, jeszcze inni nikogo, ale składają ofiary na wszelki wypadek.",
                "Nikt nie przedstawił dotąd niepodważalnego dowodu na istnienie bogów. Nie ma też " +
                "dowodu, że ich nie ma. Niektóre wierzenia mogą być prawdą, inne pomyłką, a część " +
                "to zapewne źle zrozumiane zjawiska Przepływu i Echa."
            ]
        },
        {
            id: "chronicle_rift",
            icon: "⚡",
            title: "Wielkie Rozdarcie",
            unlock: { type: "level", level: 20 },
            hint: "Ślady tego wydarzenia znajdziesz dopiero w starych ruinach (poziom 20).",
            paragraphs: [
                "Kilkaset lat temu świat doznał czegoś, co kroniki nazywają Wielkim Rozdarciem. " +
                "Upadły wtedy dawne cywilizacje, a w wielu miejscach rzeczywistość przestała zachowywać " +
                "się zgodnie z własnymi prawami: powstały anomalie i niestabilne obszary, w których " +
                "ziemia, czas i pamięć mieszają się ze sobą.",
                "Przyczyna Rozdarcia jest nieznana. Każda księga podaje inną wersję, a wszystkie " +
                "urywają się w tym samym miejscu."
            ]
        },
        {
            id: "chronicle_architect",
            icon: "🗝️",
            title: "Architekt Rozdarcia",
            unlock: { type: "level", level: 65 },
            hint: "Imię to pojawia się dopiero na krańcach znanego świata (poziom 65).",
            paragraphs: [
                "W najstarszych przekazach powraca postać nazywana Architektem Rozdarcia: istota " +
                "starsza niż jakakolwiek znana cywilizacja. Nie wiadomo, czy to on wywołał Rozdarcie, " +
                "czy próbował mu zapobiec, ani czy miał z nim cokolwiek wspólnego.",
                "Jego prawdziwa natura pozostaje tajemnicą. Zdarza się, że to samo imię w dwóch " +
                "opowieściach oznacza dwie różne istoty."
            ]
        }
    ]
};

/*
 * Opisy istniejących lokacji. Klucz to ID lokacji (np. "forest").
 *   loreName       - nazwa fabularna (nazwa techniczna w grze się nie zmienia),
 *   worldText      - krótki opis regionu,
 *   history        - historia regionu,
 *   riftConnection - związek z Wielkim Rozdarciem (null, jeśli brak; pokazywany po
 *                    odkryciu wpisu o Rozdarciu),
 *   atmosphere     - atmosferyczny tekst dla gracza.
 */
const REGION_LORE = {
    forest: {
        loreName: "Zielone Pogranicze",
        worldText: "Rozległy, naturalny obszar leśny na obrzeżach cywilizacji, niedaleko Arven. Obejmuje zwykłe lasy i polany, niewielkie osady, opuszczone gospodarstwa, stare trakty handlowe oraz pozostałości dawnych budowli. Dalej od uczęszczanych dróg rozciągają się głębsze partie lasu, do których rzadko zapuszczają się mieszkańcy.",
        history: "Przez pogranicze od pokoleń prowadziły trakty łączące Arven z mniejszymi osadami. Część gospodarstw i budowli została opuszczona, a ich pozostałości stopniowo zarastają. W pobliżu lasu żyją także niewielkie społeczności Tkaczy żywych konstrukcji, znanych z umiejętności splatania żywych materiałów w użyteczne formy.",
        riftConnection: null,
        atmosphere: "To stary, lecz zwyczajny ekosystem. Słychać tu ptaki, szelest liści i odgłosy zwierząt; im dalej od traktu i osad, tym rzadziej dociera gwar cywilizacji."
    },
    cave: {
        loreName: "Kamienne Pogranicze",
        worldText: "System naturalnych komór i tuneli połączonych z dawnymi wyrobiskami. Pod ziemią znajdują się opuszczone szyby, obozy górnicze, podziemne jeziora i przejścia zamknięte przez osuwiska.",
        history: "Wyrobiska powstawały przez wiele pokoleń na obrzeżach terytoriów podziemnej cywilizacji. Niewielkie placówki Kordunów nadal utrzymują się w pobliżu części dawnych szybów.",
        riftConnection: null,
        atmosphere: "Woda kapie ze sklepienia, a echo niesie odgłosy z komór, których nie widać z głównego szlaku."
    },
    ruins: {
        loreName: "Cytadela Ostatniego Przymierza",
        worldText: "Pozostałości rozległej twierdzy: mury obronne, koszary, sale dowodzenia i zapieczętowane pomieszczenia. W jej podziemiach zachowały się magazyny i komnaty, do których nie prowadzą już znane wejścia.",
        history: "Cytadela była punktem obronnym i miejscem spotkań przedstawicieli kilku państw. Upadła przed Wielkim Rozdarciem lub w jego trakcie; zachowane symbole nie pozwalają odtworzyć pełnej historii przymierza.",
        riftConnection: "Niektóre ślady w ruinach mogą mieć związek z Wielkim Rozdarciem, ale nie wszystkie anomalie dają się z nim powiązać.",
        atmosphere: "Na murach wciąż widać ślady dawnych wart, a w pustych salach zalega cisza przerwana czasem metalicznym odgłosem."
    },
    ice: {
        loreName: "Białe Rubieże",
        worldText: "Rozległa północna kraina skutej lodem dolin, zamarzniętych jezior i skalistych przełęczy. Między opuszczonymi osadami biegną dawne szlaki handlowe.",
        history: "Surowy klimat stopniowo wyludnił część osad. Niewielkie społeczności Narevów wciąż żyją w tej krainie, dostosowując się do długich zim i trudnych warunków.",
        riftConnection: null,
        atmosphere: "Wiatr przesuwa śnieg przez zamarznięte doliny. Na horyzoncie widać przełęcze, których przejście wymaga przygotowania."
    },
    volcano: {
        loreName: "Pogranicze Popiołów",
        worldText: "Rozległy obszar wulkaniczny z polami zastygłej lawy, jeziorami magmy i pustkowiami pokrytymi popiołem. Pod warstwami żużlu kryją się dawne osady, kopalnie i warsztaty.",
        history: "Zniszczone osady i opuszczone wyrobiska przypominają o tych, którzy próbowali wykorzystać bogactwa regionu. Kordunowie utrzymują tu niewielkie placówki, poszukując rzadkich minerałów.",
        riftConnection: null,
        atmosphere: "Ciepło bije od czarnych skał, a pył wulkaniczny osiada na każdym wystawionym na wiatr przedmiocie."
    },
    abyss: {
        loreName: "Ziemie Pękniętej Rzeczywistości",
        worldText: "Fragment prawdziwego świata szczególnie mocno dotknięty Wielkim Rozdarciem. Unoszące się fragmenty terenu, ruiny o niezgodnych układach i miejsca, gdzie przeszłość nakłada się na teraźniejszość, tworzą nieprzewidywalny krajobraz.",
        history: "Przed Rozdarciem znajdowały się tu doliny i osady. Ich pozostałości nadal są widoczne, choć część obszaru uległa deformacjom, których przyczyny pozostają nieznane.",
        riftConnection: "To jeden z obszarów najbardziej bezpośrednio związanych z Wielkim Rozdarciem. Nie każda anomalia jest jednak Echem ani nie każda ma to samo źródło.",
        atmosphere: "Znane punkty orientacyjne potrafią znaleźć się w innym miejscu, a ruiny czasem ukazują układ, którego przed chwilą nie było."
    },
    sunkenKingdom: {
        loreName: "Zatopione Dziedzictwo",
        worldText: "Pozostałości dawnego podwodnego królestwa: zatopione miasta, pałace, świątynie i dzielnice pokryte koralowcami. Podwodne tunele i jaskinie łączą dawne części dworu królewskiego.",
        history: "Nie wiadomo, kim byli twórcy królestwa ani co doprowadziło do jego upadku. Część budowli jest nadal wykorzystywana przez mieszkańców głębin, wśród których są także Morvani.",
        riftConnection: null,
        atmosphere: "Wśród kolumn i koralowców poruszają się stworzenia głębin. Niektóre dawne przejścia wciąż prowadzą do zamieszkanych części zatopionych ruin."
    },
    crystalPeaks: {
        loreName: "Korona Kryształowych Gór",
        worldText: "Masyw górski bogaty w rzadkie minerały i kryształy. Niektóre kryształowe formacje lewitują lub wydają dźwięki na wietrze; w górach znajdują się też ukryte komory i konstrukcje wykute w skale.",
        history: "Pochodzenie części konstrukcji pozostaje nieznane. Niewielkie społeczności Urdanów osiedlają się w pobliżu gór i potrafią wyczuwać drgania skał.",
        riftConnection: null,
        atmosphere: "Podmuchy wiatru wprawiają kryształowe formacje w drgania. Ich dźwięk zmienia się wraz z pogodą i położeniem obserwatora."
    },
    forgottenDepths: {
        loreName: "Imperium Pod Kamieniem",
        worldText: "Rozległy podziemny kompleks obejmujący dzielnice wydobywcze, kuźnie, warsztaty, magazyny i miasto wykute w skale. Piece hutnicze, szyby transportowe i koleje łączą starsze oraz nowsze sektory.",
        history: "Część kompleksu należy do Kordunów, którzy rozbudowując kopalnie, natrafili na starsze, opuszczone poziomy. Nieznane pozostaje pierwotne przeznaczenie wielu urządzeń i konstrukcji.",
        riftConnection: null,
        atmosphere: "W głębi kompleksu słychać pracę mechanizmów i odległe uderzenia młotów. Nie wszystkie urządzenia mają widocznych operatorów."
    },
    stormySkies: {
        loreName: "Archipelag Rozszalałych Niebios",
        worldText: "Archipelag latających wysp nad rozległym frontem burzowym. Skaliste półki, mosty i naturalne przejścia łączą wyspy, na których zachowały się ruiny wież obserwacyjnych i Cytadela Burz.",
        history: "Terynowie zamieszkują niższe wyspy, półki skalne i szczyty, tworząc rozproszone społeczności bez jednej wspólnej władzy. Nie wiadomo, czy Cytadela Burz rzeczywiście odpowiada za utrzymywanie wysp w powietrzu.",
        riftConnection: null,
        atmosphere: "Burze przesuwają się nad archipelagiem, a grzmoty odbijają się od skalnych ścian i ruin dawnych wież."
    }
};

/*
 * Działy Kodeksu. ready: true -> działa i jest widoczny w grze.
 * Pozostałe są przygotowane na kolejne etapy i nie mają jeszcze interfejsu.
 */
const CODEX_SECTIONS = [
    { id: "chronicles", icon: "📜", name: "Kroniki", ready: true },
    { id: "atlas", icon: "🗺️", name: "Atlas", ready: true },
    { id: "races", icon: "🧝", name: "Rasy i ludy", ready: false },
    { id: "bestiary", icon: "🐾", name: "Bestiariusz", ready: true },
    { id: "artifacts", icon: "🔮", name: "Artefakty i magia", ready: false },
    { id: "factions", icon: "⚜️", name: "Religie i organizacje", ready: false },
    { id: "secrets", icon: "🗝️", name: "Tajemnice", ready: false }
];
