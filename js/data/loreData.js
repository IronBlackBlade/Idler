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
        loreName: "Szmaragdowy Las",
        worldText:
            "Rozległy las o miękkim świetle i wąskich ścieżkach, na które chętnie wychodzą " +
            "początkujący wędrowcy. Pachnie żywicą, mchem i dymem z odległych obozów.",
        history:
            "Dawniej ciągnęły się tu pola uprawne i gościńce, którymi wędrowali kupcy. Gdy ludzie " +
            "odeszli, las przejął drogi i zatarł granice, ale pozostawił ślady kamiennych mostków.",
        riftConnection: null,
        atmosphere:
            "Liście szumią tak, jakby coś szeptały. Gdy zatrzymasz się na chwilę, szept cichnie, " +
            "jakby las czekał, aż pójdziesz dalej."
    },
    cave: {
        loreName: "Jaskinie Cichego Kamienia",
        worldText:
            "Sieć chłodnych jaskiń pod pagórkami, pełna wilgotnych korytarzy i krętych sal. " +
            "Dźwięk w nich niesie się dziwnie daleko.",
        history:
            "Górnicy dawnych królestw wydrążyli tu pierwsze sztolnie. Kiedy żyły się wyczerpały, " +
            "opuszczone korytarze zajęły stworzenia, które lubią ciemność.",
        riftConnection:
            "Mówi się, że po Rozdarciu niektóre korytarze zmieniły długość: tej samej drogi " +
            "nie da się przejść dwa razy tak samo.",
        atmosphere:
            "Kropla spada na kamień, a potem jeszcze raz, chociaż nad Tobą nie ma niczego, co " +
            "mogłoby kapać."
    },
    ruins: {
        loreName: "Twierdza Wygasłych Wart",
        worldText:
            "Zniszczona warownia otoczona pękniętymi murami. Ocalałe bramy nadal stoją, " +
            "jakby czekały na kogoś, kto wróci.",
        history:
            "Twierdza strzegła kiedyś przełęczy i pamiętała więcej oblężeń, niż zapisano w kronikach. " +
            "Upadła w ciągu jednej nocy, a jej załoga nie zostawiła żadnej wiadomości.",
        riftConnection:
            "To jedno z miejsc, gdzie ślady Wielkiego Rozdarcia są najwyraźniejsze: " +
            "zbroje wciąż chodzą swoimi trasami, jakby noc upadku się nie skończyła.",
        atmosphere:
            "W oddali rozlega się dźwięk rogu. Zanim zdążysz się odwrócić, cichnie, a w murze " +
            "nie ma nikogo, kto mógłby w niego zadąć."
    },
    ice: {
        loreName: "Kraina Szronu Pamięci",
        worldText:
            "Błyszcząca, zimna kraina śniegów i lodowych jezior. Powietrze jest tu tak czyste, " +
            "że każdy krok słychać z daleka.",
        history:
            "Dawne ludy budowały na lodzie świątynie i obserwatoria, wierząc, że mróz najlepiej " +
            "przechowuje wspomnienia. Przetrwały po nich wieże, w które wmarzły całe okresy.",
        riftConnection:
            "Podania mówią, że lód zatrzymał część Echa z chwili Rozdarcia. Jeśli wpatrywać się " +
            "w niego wystarczająco długo, zdaje się odbijać sceny, których nie było.",
        atmosphere:
            "Pod lodem majaczy kształt, który jest za duży na rybę i za regularny na skałę. " +
            "Gdy podejdziesz bliżej, śnieg zasypuje ślad."
    },
    volcano: {
        loreName: "Pustkowie Wiecznego Żaru",
        worldText:
            "Spalona kraina czarnych skał i rzek lawy, nad którą unosi się gorące powietrze. " +
            "Nocą żar rozświetla niebo na czerwono.",
        history:
            "Dawni kowale uważali to miejsce za najlepsze palenisko świata i wznosili tu wielkie " +
            "kuźnie, zasilane z gorących źródeł ziemi. Z ich dzieł zostały tylko osmalone fundamenty.",
        riftConnection:
            "Według legend Rozdarcie przerwało powłokę ziemi właśnie tu i od tego czasu " +
            "ziemia nie przestała płonąć.",
        atmosphere:
            "Ziemia pod stopami drży rytmicznie, jakby po drugiej stronie ktoś uderzał młotem " +
            "w kowadło."
    },
    abyss: {
        loreName: "Rubieże Otchłani",
        worldText:
            "Niespokojna kraina na skraju znanego świata, gdzie niebo, ziemia i odległość " +
            "zachowują się wedle własnych zasad. Podróżnicy wracają stąd z opowieściami, " +
            "których nie potrafią powtórzyć dwa razy tak samo.",
        history:
            "Kiedyś leżały tu zwykłe doliny i osady. Dziś nikt nie jest pewien, które z nich " +
            "istniały naprawdę, a które są tylko wspomnieniem miejsca.",
        riftConnection:
            "Rubieże uważa się za najgłębszą bliznę po Wielkim Rozdarciu: miejsce, w którym " +
            "rzeczywistość nie zdążyła się zagoić.",
        atmosphere:
            "Słyszysz własne imię wypowiedziane cudzym głosem. Gdy się odwracasz, droga za Tobą " +
            "prowadzi w inne miejsce niż wcześniej."
    },
    sunkenKingdom: {
        loreName: "Królestwo pod Falami",
        worldText:
            "Pałace, mosty i wieże spoczywające pod wzburzonym morzem. Zielonkawe światło " +
            "przebija się przez wodę i rzuca drżące cienie na kamienne posągi.",
        history:
            "Było to jedno z największych królestw nadmorskich, słynne z żeglarzy i map gwiazd. " +
            "Zatonęło w ciągu jednej nocy, razem z flotą, archiwum i całą stolicą.",
        riftConnection:
            "Kroniki zgodnie podają, że morze pochłonęło królestwo w chwili Rozdarcia. Nie " +
            "wiadomo jednak, czy fala nadeszła z zewnątrz, czy podniosła się z samego dna.",
        atmosphere:
            "Z głębi dobiega dzwon. Wyraźny, spokojny i bardzo stary. Dzwoni godzinę, której " +
            "już nikt nie liczy."
    },
    crystalPeaks: {
        loreName: "Szczyty Śpiewających Kryształów",
        worldText:
            "Wysokogórska kraina, w której kryształy unoszą się nad skałami i rozświetlają " +
            "stoki. Wiatr wydobywa z nich dźwięki przypominające chór.",
        history:
            "Uczeni z Ery Wielkiej Pamięci przeniesli tu swoje archiwa, wierząc, że kryształy " +
            "utrwalą wiedzę lepiej niż papier. Konstrukty, które je strzegły, działają do dziś.",
        riftConnection:
            "Część kryształów pękła w czasie Rozdarcia i zaczęła odtwarzać fragmenty zapisanych w " +
            "nich rozmów. Podróżnicy twierdzą, że to najpiękniejszy i najbardziej niepokojący śpiew.",
        atmosphere:
            "Kryształ obok Ciebie drży i mówi cudzymi słowami. Rozmowa, której nie powinieneś " +
            "słyszeć, urywa się w pół zdania."
    },
    forgottenDepths: {
        loreName: "Głębie Zapomnianych Kuźni",
        worldText:
            "Podziemne miasto dawnych mieszkańców Głębin, rozświetlone łuną dawno zapomnianych " +
            "palenisk. Ulice wciąż prowadzą do warsztatów, które pracują bez rzemieślników.",
        history:
            "Dawni mieszkańcy Głębin ukryli tu swoje największe dzieła, chroniąc je przed światem " +
            "powyżej. Z czasem miasto zeszło tak głęboko, że zapomniano o drodze powrotnej.",
        riftConnection:
            "Nikt nie wie, czy dawni mieszkańcy Głębin ukryli się przed Rozdarciem, czy może coś, co " +
            "się wydarzyło, zaczęło się właśnie w ich kuźniach.",
        atmosphere:
            "Młot uderza w kowadło, równo i cierpliwie, choć nigdzie nie widać ani rąk, ani " +
            "kowala."
    },
    stormySkies: {
        loreName: "Niebiosa Nieustającej Burzy",
        worldText:
            "Archipelag latających wysp ponad nawałnicznym frontem. Stare mosty łączą wyspy, " +
            "a między nimi przetaczają się grzmoty, które słychać nawet na ziemi.",
        history:
            "Wyspy podniesiono w górę w czasach, gdy ludzie wierzyli, że wysokość oznacza " +
            "bezpieczeństwo. Ich strażnicy pilnowali nieba, aż samo niebo stało się niespokojne.",
        riftConnection:
            "Burza ma trwać od chwili Rozdarcia i nigdy nie zmienia kierunku. Niektórzy " +
            "twierdzą, że to nie burza, tylko ślad czegoś, co przeszło tędy zbyt szybko.",
        atmosphere:
            "Piorun uderza w odległą wieżę i na ułamek sekundy w jej świetle widać całe " +
            "miasto, którego wcześniej tam nie było."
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
    { id: "bestiary", icon: "🐾", name: "Bestiariusz", ready: false },
    { id: "artifacts", icon: "🔮", name: "Artefakty i magia", ready: false },
    { id: "factions", icon: "⚜️", name: "Religie i organizacje", ready: false },
    { id: "secrets", icon: "🗝️", name: "Tajemnice", ready: false }
];
