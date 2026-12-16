# Scoop Empire (IJssalon Zoet): game design-plan v1

Doel: een gezellige ijssalon-tycoon die mensen **wekenlang** speelt, in korte sessies (3–6× per dag, een paar minuten), met altijd een klein doel binnen één sessie én een groot doel voor de komende dagen. Dit plan bevat nog geen code. Na akkoord van Lucas bouwen we het in de volgorde onderaan.

---

## 1. Wat we nu hebben en wat er schuurt

| Onderwerp | Nu (v31) | Probleem |
|---|---|---|
| Tempo | Doel 22 rond minuut 12, ~€31k verdiend na 30 min | Veel te snel: na een uur is "alles" gezien |
| Bouwtijd | Een paar grote dingen hebben bouwtijd (zaak vergroten 1,5 min, binnenzaal 15 min) | De meeste upgrades zijn direct; er gaat geen tijd overheen |
| Bouwers | 1 bouwer voor "lange klussen" | Geen systeem dat bij het verhaal past |
| Begin | Tutorial ~3 min, daarna snel vrij spel | Voelt dun ("de opstart was 1 minuut") |
| Offline | 4 uur tegen 70%, met kantoor tot 12 uur | Keuze van Lucas |
| Content | 7 locaties, 45 doelen per locatie, decor, thema's, events | Komt te snel vrij; geen pijplijn per week |

---

## 2. Benchmark: genre-richtwaarden en waar wij op mikken

Richtwaarden voor mobiele idle/tycoon (zoals doorgegeven vanuit branchebronnen):

| Tijdsblok | Genre-patroon | Retentie-richtwaarde | Nu bij ons | Plan |
|---|---|---|---|---|
| Eerste sessie | Rijk, belonend, veel kleine "wins"; bouwtijden in seconden | D1 45–50% | 3 min tutorial, daarna te snel | 15–20 min geleide maar rijke opbouw (zie §6) met een verhaalmoment |
| Eerste uur | Bouwtijden in minuten; eerste manager/personeel | | Doel 22 in 12 min | Doel ~8–10; eerste personeel, eerste smaak in ontwikkeling |
| Dag 1–3 | Uren-bouwtijden beginnen; 2 bouwers | D3 ~35% | Na 30 min "uitgespeeld" | Zaak vergroten, terras, 2e smaak, eerste dagkistjes |
| Week 1–2 | Grote uitbreidingen van 1–2 dagen; managers als idle-motor | D7 ~20%, D14 ~15% | (n.v.t.) | Binnenzaal/Te huur-pand, thema's, team van 3–4 |
| Week 2–4 | Nieuwe locatie of grote mijlpaal per 1–2 weken | D30 5–10% | (n.v.t.) | Strand (2e zaak), zaak 1 blijft verdienen |
| Maand 1–3 | Doorlopende contentpijplijn | | (n.v.t.) | Stad; wekelijkse events; nieuwe smaken/apparaten |
| Maanden+ | Eindspel-doel | | (n.v.t.) | De Maan pas na meerdere maanden |

Les uit genre-analyses: veel spelers haken af tussen dag 7 en 30 door **content-tekort** en een **te vroege muur**. Daarom:
1. Vertraging komt **geleidelijk** (bouwtijden groeien per niveau), nooit als harde muur.
2. Er komt **elke week iets nieuws** vrij (§8).

---

## 3. Kernlussen per tijdschaal

| Schaal | Wat doe je | Wat krijg je |
|---|---|---|
| **Per minuut** | Klanten helpen (tikken = sneller + fooi), geld ophalen, combo opbouwen, tafels afruimen, de kat aaien | Geld, combo-bonus, Sfeer-reacties |
| **Per sessie** (3–6 min) | Doel ophalen, een klus starten (bouwers), recept starten, geld uitgeven aan upgrades/decor, inrichten | Zichtbare groei; iets staat te wachten voor de volgende keer |
| **Per dag** | Dagkistje (kalender), 3 dagopdrachten + dagkistje, De Grachtkrant (offline-rapport), familie-hulp (1× gratis versnellen) | Sprinkels, ingrediënten, decor; reden om morgen terug te komen |
| **Per week** | Weekevent (Koningsdag, regenweek, kermis, kerstmarkt…), grote uitbreiding (1–2 dagen bouwtijd), recensent-week | Event-decor/kleding, grote sprong in omzet |
| **Per maand** | Nieuwe locatie (strand → stad → … → maan), seizoenswissel (muziek, decor, menu) | Nieuwe zaak met eigen smaken en sfeer; oude zaken blijven verdienen |

---

## 4. Economie

### Valuta
- **Geld (€):** verdien je met verkopen. Je geeft het uit aan upgrades, bouwen, decor en personeel. Grote getallen worden later afgekort (1,2K / 3,4M).
- **Sprinkels (✦):** premium valuta. Te verdienen met doelen, het dagkistje, het verzamelboek, recensies, events en een filmpje (plaatshouder). Later ook te koop. Gebruik: versnellen, stijl/thema's, extra bouwer.
- **Ingrediënten:** voor smaakmeesters (recepten) en toppings. Komen uit dagtaken, kistjes en leveranciers (later).

### Curves (richtlijn, vrij te tunen)
- **Prijs per bolletje:** groeit ~+8% per vitrineniveau, met mijlpaal-multipliers (niv. 10/25/50/100 → ×2).
- **Upgradekosten:** stijgen ~+13% per niveau. Kosten groeien dus sneller dan de opbrengst, waardoor elke volgende stap iets langer duurt (geleidelijk, geen muur).
- **Bouwkosten per "tier"** (zaak vergroten, terras, binnenzaal, Te huur-pand…): ×2,5 per tier. Bouwtijd ×2–3 per tier.
- **Offline:** start 4 uur, met kantoor + kluis tot 8–12 uur. Opbrengst 60–80% van actief.
- **Mijlpaal-multipliers** (bijvoorbeeld 100 klanten, 1.000 klanten) geven een blijvende bonus: het "idle-gevoel".

### Geld-sinks
Upgrades per vitrine en kassa; terras (4 onderdelen, meerdere niveaus); decorthema's; wanddecor; stijl; personeel en training; ambachtslui inhuren; recepten; leveranciers (later); nieuwe locaties. Na het grand café: de koffiehoek (+15% op alles) en de luxe kade in vijf stappen (bloembakken, lantaarns, loungebank, fontein, gouden ijsbeeld; elk +8%). Later: chocolaterie, tweede verdieping en een tweede zaak.

### Inkomen-doelcurve (gemiddelde speler, actief + offline)
| Moment | Inkomen | Grootste aankoop op dat moment |
|---|---|---|
| 10 min | €10–20 / min | Stoepbord, 1e upgrade |
| Einde dag 1 | €100–150 / min | Zaak vergroten (bouwtijd 1 uur) |
| Dag 3 | ~€400 / min | Terras + 3e vitrine |
| Dag 7 | ~€1,5K / min | Binnenzaal (1 dag bouwen) |
| Dag 14 | ~€6K / min | Te huur-pand / grand café-route |
| Dag 30 | ~€30K / min (zaak 1) + strand | Stad-vergunning |

---

## 5. De "bouwers": vier groepen met elk een eigen rol (keuze Lucas: alle vier)

**1. Ambachtslui uit de buurt = de bouw- en upgradeklussen**
- Timmerman **Joop** (meubels, toonbank, terras), schilder **Fatima** (gevel, thema's, muren), elektricien **Kees** (licht, neon, apparaten).
- Je start met 2 (Joop en Fatima). Kees komt erbij na het eerste hoofdstuk. Een 4e en 5e ambachtsman huur je voor geld of Sprinkels.
- Elke klus heeft een bouwtijd en neemt één ambachtsman in beslag. Je ziet ze echt aan het werk in je zaak (zagen, verven, ladder).
- Tijden: eerste klussen 10–30 seconden → eerste uur 1–5 minuten → dag 1–7 15 min tot 4 uur → grote uitbreidingen 8 uur tot 2 dagen.

**2. Smaakmeesters in de keuken = nieuwe smaken, coupes en recepten**
- Eigen wachtrij, los van de ambachtslui.
- Een recept ontwikkelen kost tijd: 5 min → 1 uur → 8 uur.
- Als het klaar is volgt een **onthul-moment**: proeverij, sterren en een naam. Het recept komt dan op de kaart en in het verzamelboek.
- Start met 1 smaakmeester (Fien zelf helpt de eerste keer). Een 2e huur je later in.

**3. Bakfiets-koeriers = aanvoer van materialen en apparaten**
- Grote klussen hebben eerst **levering** nodig. De koerier fietst zichtbaar over de gracht en straat en laadt uit bij de deur. Daarna begint de bouwtijd.
- Meer of snellere bakfietsen geven een kortere aanlevertijd.
- Later komen de **fietsorders** erbij: bezorgen bij klanten in de buurt.

**4. Familie & vrienden = af en toe gratis hulp**
- Bijvoorbeeld oma Riet, neef Daan en buurvrouw Ans: elk een eigen grapje of verhaaltje.
- 1× per dag gratis een klus versnellen (–1 uur of –50%).
- Op drukke momenten (events, recensent) helpen ze gratis een uurtje mee achter de toonbank.

**Versnellen (alle wachttijden)**
- **Sprinkels:** 1 ✦ per begonnen 10 minuten restant (minimaal 1). Klussen korter dan 1 minuut zijn gratis af te maken.
- **Filmpje (plaatshouder, later AdMob):** –30 minuten, maximaal 6× per dag.
- **Familie:** 1× per dag gratis.
- Nooit verplicht: alles is ook gewoon af te wachten. Wachten = "kom straks terug".

---

## 6. De eerste 30–60 minuten (rijk maar geleid)

| Min | Wat gebeurt er | Nieuw gevoel |
|---|---|---|
| 0–1 | Intro: Fien geeft je de sleutel van een **leeg, stoffig pand** (kale vloer, "Te huur"-bord). Startscherm: naam, kleuren, poppetje | Eigenaarschap |
| 1–2 | **Zelf inrichten (verplichte tikken):** hamer → vitrine (cadeau van Fien) → neerzetten op de toonbanklijn → hamer → kassa naast de vitrine → neerzetten → op de deur tikken: zaak open, het bord gaat eraf | Dit is mijn zaak |
| 2–3 | Eerste klant komt binnen, zelf scheppen en afrekenen (eerste verkoop binnen ± 2 min) | Het werkt! |
| 3–5 | **Eerste klus met Joop:** stoepbord maken (20 sec), dan zelf buiten neerzetten | Bouwers bestaan |
| 5–8 | Vitrine verbeteren, plantje kopen en neerzetten. Daarna is de intro klaar (beloning) | Vrijheid |
| 8–15 | Eigen smaak maken in het atelier, eerste personeelslid kiezen | Ontdekken, team |
| 15–30 | Tweede vitrine (koerier + Joop), dagopdrachten verschijnen, eerste tafel kopen | Wachten met iets te doen |
| 30–60 | "Zaak vergroten" komt in zicht (± 25 min spelen + 30 min bouwen), feest met voorpagina | Groot doel |

Regels voor de intro: alleen het doel is aan te tikken (de rest gedimd, spotlight), geen Volgende-knop, de camera ligt vast, ernaast tikken laat het doel oplichten, en na herladen ga je verder bij dezelfde stap. Overslaan kan alleen via Instellingen.

**Winkelkat:** niet bij de start. Vanaf dag 2 (na Zaak vergroten of 100 klanten) zit er een paar keer een zwerfkatje bij de deur; de derde keer tik je erop: "Mag hij blijven?", met een naam en een mandje. Kleding voor de kat komt daarna vrij bij Stijl. Later mogelijk andere huisdieren (hond, papegaai).

**Pop-ups:** grote pop-ups alleen bij echte mijlpalen (zaak vergroten, binnenzaal, grand café), de kat, en het offline-rapport. Nooit twee tegelijk. Recensies (hooguit 1× per week) komen als bericht met een badge op het boek; je leest ze door zelf te tikken.

Na het eerste uur: doel ~10 van 45, 2 vitrines, 1 personeelslid, 1 recept, zaak vergroten in aanbouw.

---

## 7. Progressietabel (gemiddelde speler: 3–5 sessies van 3–6 min per dag)

| Moment | Ontgrendeld | Volgend klein doel (deze sessie) | Groot doel (komende dagen) |
|---|---|---|---|
| **Dag 1** | Hoofdstuk 1: kraam → 2 vitrines, stoepbord, 1 personeelslid, 1 recept, zaak vergroten (in bouw) | Terrastafel, wandklok, dagkistje | Grote zaak + 3e vitrine |
| **Dag 3** | Grote zaak, 3 vitrines, 2e kassa, terras-overkapping, Kees (elektricien), 2 personeelsleden | Lichtslingers, recept 2, thema "Gelateria" | Binnenzaal (te huur-pand naast je) |
| **Dag 7** | Binnenzaal (1 dag bouwen), menukaart met coupes, 3–4 personeelsleden, 1e weekevent gespeeld | Binnentafels, kantoor (offline 8 uur) | Grand café (2 dagen) en vergunning strand |
| **Dag 14** | Grand café, 4 ambachtslui, alle thema's van locatie 1 deels, 2e weekevent | Smaakmeester 2, terras niv. 2 | **Strand** (2e zaak) |
| **Dag 30** | Strand loopt (eigen smaken: mango, kokos, citroen), zaak 1 verdient door, 4 events gespeeld, verzamelboek ~50% | Strandtent inrichten, koerier-upgrade | **Stad** (maand 1–3) |
| Maand 2–3 | Stad (drukker, hogere prijzen), fietsorders | Stadsthema's | Volgende locaties → **Maan** na meerdere maanden |

---

## 8. Contentpijplijn (tegen het "dag 7–30 gat")

| Week | Nieuw |
|---|---|
| 1 | Hoofdstuk 1–2, terras, wanddecor, eerste event |
| 2 | Binnenzaal + menukaart (coupes), thema Pastel, smaakmeester 2 |
| 3 | Grand café, apparaten (milkshakemachine, wafelijzer-upgrade) |
| 4 | Strand: nieuwe smaken, strandthema, zeemeeuw-event |
| 5–6 | Fietsorders (koeriers bezorgen in de buurt), leveranciers (boer, markt) |
| 7–8 | Stad: grotere zaak, stadsthema, catering-opdrachten (verjaardag, schoolfeest) |
| daarna | Elke week een event, elke maand een seizoen met eigen decor, muziek en smaken; elke 3–6 weken een nieuwe locatie |

---

## 9. Retentie-haakjes

- **Altijd iets klaar om op te halen:** klus af, recept klaar, kistje, Grachtkrant.
- **Dagritme:** dagkistje-kalender (7 dagen), 3 dagopdrachten + kistje, familie-hulp.
- **Weekritme:** weekevent met eigen decor en kleding; de recensent komt elke week langs.
- **Seizoenen:** muziek, gevels (sneeuw, bloemen), smaken en limited decor.
- **Melding (later, met toestemming):** "Joop is klaar met je terras".

---

## 10. Wat er in de code verandert (na akkoord)

1. **Klus-systeem:** wachtrij per groep (ambachtslui, smaakmeesters, koeriers), bouwers als poppetjes in de wereld, versnellen met Sprinkels, filmpje of familie.
2. **Balans:** nieuwe kosten- en inkomenscurves, bouwtijden per tier, doelen herverdeeld over hoofdstukken (dag 1 / 3 / 7 / 14), offline-cap 4 → 12 uur.
3. **Rijkere eerste sessie:** tutorial uitbreiden met eerste klus, eerste recept en eerste personeel (§6).
4. **Familie & vrienden:** dagelijkse hulp met eigen teksten.
5. **Langetermijn-simulatie:** dag 1/3/7/14/30 met 3–5 sessies per dag, vergeleken met §7. Daarna bijstellen.
6. Daarna fase 2: strand, fietsorders, events, ranglijst, leveranciers.

**Keuzes van Lucas (vastgelegd)**
- **(a) Versnelprijs:** 1 ✦ per begonnen 10 minuten. Filmpje −30 min (max 6× per dag) en familie 1× per dag gratis.
- **(b) Ambachtslui:** maximaal 5. Er zijn er 2 bij de start (Joop, Fatima); de 3e komt via een doel (Kees, na Zaak vergroten), de 4e is voor geld (Mo) en de 5e voor Sprinkels (Lotte).
- **(c) Offline-opbrengst:** 70% van de gemeten verkoop, maximaal 4 uur bij de start. Met kantoor, manager en lange klussen loopt dat op tot 12 uur en 95%. De gemeten verkoop telt alleen echte verkopen (geen offline-geld, doelen of cadeaus).
- **(d) Savegames:** iedereen begint opnieuw (save-versie 7), met de melding "Nieuwe versie: je begint opnieuw".

## 11. Ontwerpprincipes (toets voor elke nieuwe functie)

1. **Eenvoud eerst.** Een nieuwe speler moet in 5 seconden snappen wat hij op een scherm kan doen. Lukt dat niet, dan is het scherm te druk.
2. **Maximaal ±5 hoofdknoppen** in beeld (nu: Bouwen, Boek, Personeel/klussen, Winkel, Instellingen). Nieuwe functies komen onder een bestaande knop, niet ernaast.
3. **Eén hoofdactie per scherm.** Elk paneel heeft één grote knop (kopen, plaatsen, innen); de rest is uitleg of klein.
4. **Pop-ups blokkeren niet.** Hooguit één venster tegelijk; meldingen zijn toasts of een badge.
5. **Elke aankoop zegt wat hij doet** (een effect-chip: "+1 klant per minuut", "alles +8% waard").
6. **Altijd een volgend doel in beeld**, met hoeveel je nog moet sparen.
7. **Rustig en gezellig.** Zachte kleuren en geluiden, geen knipperende verkoopschermen, geen tijdsdruk die geld kost.
8. **Eerlijke monetisatie.** Geen betaalde loot boxes; filmpjes zijn altijd vrijwillig en geven een duidelijke beloning.

**Genre, wat we overnemen:** groeien dat je ziet (het pand wordt echt groter), offline doorverdienen, korte sessies met een duidelijk doel, zelf inrichten.
**Genre, wat we bewust laten liggen:** energie-meters, wachtrijen die je met geld moet overslaan, tientallen valuta, een vol scherm met knoppen, harde prestige-resets (wij reizen verder in plaats van opnieuw beginnen).

Elk verslag noemt wat er bewust **niet** is toegevoegd of juist is versimpeld.

## 12. De wereldreis (volgorde van locaties)

| # | Locatie | Eigen gebouwen | Smaken | Muziekaccent |
|---|---------|----------------|--------|--------------|
| 1 | Hollandse gracht | grachtenpanden, bruggen, woonboten | stroopwafel, vanille, aardbei | lofi met accordeon |
| 2 | Hollandse kust | strandtenten, duinen, vuurtoren | zeezout-karamel, citroen | lofi met golven en meeuwen |
| 3 | Italiaans plein | fontein, terracotta gevels, Vespa's | pistache, stracciatella | mandoline |
| 4 | Parijs | zinken daken, boulevards, bistrostoeltjes | macaron, crème brûlée | musette-accordeon |
| 5 | Tokio | lampionnen, kersenbloesem, smalle steegjes | matcha, sesam, yuzu | koto en zachte synth |
| 6 | New York | brownstones, brandtrappen, gele taxi's | cheesecake, pecan | jazzpiano |
| 7 | De maan | koepels, kraters, raketten | sterrenstof, kosmisch blauw | ruimtelijke pads |

Elke locatie brengt een eigen mechaniek (zie `MECHANIC_GOAL` in `goals.js`) en een eigen ijscokar-variant.

## 13. Talen

Alle tekst staat in `src/locales/*.js` en gaat via `t()`. Nu: Nederlands en Engels (volledig), automatisch op de taal van het toestel, te wisselen in Instellingen. Meervoud via `{ one, other }`. Spelgeld heeft een munticoon in plaats van €. Testtaal `?lang=pseudo` maakt alles ±35% langer met ş/ğ/ı/ã/ç (Duits is ±30% langer dan Engels).
Volgende talen: DE, FR, ES, PT-BR, ID, TR; daarna JA/KO/ZH (die vragen een ander lettertype).
Mag Nederlands blijven: namen van personages, Nederlandse smaaknamen, en winkelborden op de gevels (met een icoon erbij) — die horen bij de gracht.

## 14. Grappig & over-de-top (maar gezellig)

Keuze van Lucas: humor die wholesome blijft, nooit gemeen of flauw.
- **Rare gasten** (heel zeldzaam, eigen melding, eigen zinnetje boven hun hoofd, en een plek in het verzamelboek): de duiker in vol ornaat (zwemvliezen en snorkel), de ridder in harnas ("Mijn rijk voor een hoorntje!"), de steltloper, iemand in een koeienpak, en het wandelende reuzenhoorntje dat… een hoorntje bestelt. Ze betalen extra.
- **De zeemeeuw** die een ijsje steelt (tik hem weg), plus de bestaande rare momentjes (duiven, muzikant, jongleur, klusser met plank).
- **Absurde smaken** in het smakenatelier (vrij na 5 eigen creaties): zuurkool, drop, kaas, pindakaas en oliebol. Meestal vreemd ("klanten kijken je vreemd aan"), maar elk heeft één **geheime topping** die er een geniaal recept van maakt met een eigen naam: *Zuurkool-sorbet Hagelslagstorm*, *Drop-explosie*, *Kaasje met een Kroontje*, *Pindakaas-plons de Luxe*, *Oliebol op Oudejaarsavond*.
- **De Grachtkrant** heeft een rubriek "Ook in het nieuws" met wisselende koppen ("Duif eist zitplaats op terras", "Peiling: 9 op de 10 grachtbewoners vinden hagelslag een groente").
- **Mijlpalen** worden uitbundig gevierd: vuurwerk boven de zaak, iedereen springt mee, een fanfare van muzieknootjes, een groot "FEEEEEST!"-bord en een klein schokje van het beeld. In de rustige modus is het allemaal ingetogener.
