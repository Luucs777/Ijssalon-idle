# Progressie en tempo

Gemeten met `scripts/longsim.cjs`: een bot speelt 30 dagen lang 4 korte sessies per dag (6 minuten om 8:00, 12:30, 18:00 en 21:30). Tussendoor loopt de klok echt door: offline-opbrengst, bouwklussen en lange klussen lopen door.

De bot is een **zeer actieve speler**: hij helpt elke klant meteen, haalt alle doelen op en spaart voor het bouwdoel bovenaan. Een gewone speler zit grofweg 1,5 tot 2 keer langzamer.

| Dag | Doel (van 52) | Waar je bent | Vitrines (niveau) | Gebouwd | Klanten |
|---|---|---|---|---|---|
| 1 | 14 | Zaak vergroot (feest + krant), terras uitbouwen begint | 32 / 24 / 9 | 8 | 213 |
| 3 | 29 | Sparen voor de binnenzaal (klus van 12 uur) | 38 / 26 / 19 | 10 | 845 |
| 7 | 46 | Binnenzaal vult zich (tafel 5 en 6) | 61 / 49 / 43 | 15 | 2.524 |
| 14 | 51 | Grand café open (dag 13–14), laatste doel: vitrine 100 | 86 / 75 / 72 | 18 | 5.985 |
| 30 | 51 | Vitrine 99: het eind van deze zaak is in zicht | 99 / 88 / 74 | 18 | 13.902 |

Naast de doelen is er elke dag iets anders:
- **Dagcadeau** (7-dagenkalender) en 3 dagopdrachten.
- **Weekevent** (vanaf Zaak vergroten): elke week een ander thema aan de gracht, op feestdagen een speciaal event. Drie beloningstreden: sprinkels, een exclusief decorstuk en nog meer sprinkels.
- **Jouw eerste maand**: nieuwe dingen op dag 2, 3, 4, 5, 7, 10, 14, 21 en 30, met een vooruitblik ("morgen", "over 3 dagen").
- **Bouwtijden** groeien van seconden (stoepbord 20 s) via minuten (verbouwing 30 min) en uren (binnenzaal 12 uur) naar maximaal 2 dagen (grand café). Er is altijd iets anders te doen, en versnellen kan met familiehulp (1× per dag gratis), sprinkels (1 per begonnen 10 min) of een vrijwillig filmpje (−30 min, max 6× per dag).
- **Offline-opbrengst** (keuze van Lucas): 4 uur tegen 70% bij de start; met kantoor, manager en lange klussen tot 12+ uur en 95%.

## Aandachtspunten
- Na het grand café komen nu de **koffiehoek** (+15%, ±dag 22–29) en de **luxe kade** in 5 stappen (+8% elk, 80M tot 720M in beeld). Op dag 30 staat er ±12M op de bank in plaats van 41M, met een duidelijk spaardoel. Chocolaterie, tweede verdieping en een tweede zaak volgen later.
- De bot koopt geen decor; echte spelers geven daar geld aan uit, en dat vertraagt de grote aankopen een beetje (bedoeld).


## Nieuwe vitrine-upgrades (december 2026)

Elke vitrine heeft nu drie losse upgrades in plaats van één niveau dat alles deed:

| Upgrade | Wat het doet | Stappen | Kosten |
|---|---|---|---|
| **Recept** (prijs) | prijs per bolletje ×1,4 per stap | 13 stappen; stap r+1 vraagt schepsnelheid ≥ 5·r | 8× basiskosten, ×2,2 per stap |
| **Smaken in de vitrine** | +5% klanten (alle vitrines samen) en +5% kans op een dubbele bol, per extra smaak | 1 → 6 | 6× basiskosten, ×3,2 per stap |
| **Schepsnelheid** (niveau) | scheptijd ×0,99 per niveau, ×0,92 extra per mijlpaal (met verbouwing) | 1 → 100 | zoals vroeger (×1,16 per niveau) |

De prijs stijgt dus niet meer bij elk niveau, maar in duidelijke, gekochte stappen. Op het eind (recept 13 ≈ ×57) is hij
ongeveer gelijk aan het oude maximum (niveau 100 ≈ ×60). Oude saves krijgen het recept met dezelfde prijs als hun oude niveau.

Meting (`DAYS=7`, de bot koopt nu ook kleine upgrades terwijl hij spaart, zoals een echte speler):

| Dag | Doel | Vitrines (schepniveau) | Gebouwd | Inkomen/min (actief) |
|---|---|---|---|---|
| 1 | 16 | 24 / 9 | 7 | € 173 |
| 3 | 29 | 45 / 39 / 32 | 10 | € 1.743 |
| 5 | 42 | 57 / 49 / 44 | binnenzaal + tafels | € 4.891 |
| 7 | 46 | 68 / 62 / 49 | binnentafel 6 | € 12.697 |

Het tempo van de doelen is gelijk aan vroeger (dag 7: doel 46).

## Per tijdsblok (met Lucas' keuzes: offline 70%, 4 uur bij de start)

Gemeten aan het begin van elke sessie (na de offline-opbrengst). "Te koop" telt alle soorten aankopen: vitrines, bouwen,
terras, lange klussen, toonbankniveaus, menukaart, personeel, eigen vaardigheden, reclame en manager.

| Dag | Saldo bij start (gem.) | Inkomen/min (actief) | Wachten tot volgende aankoop | Te koop bij start | Volgend groot doel |
|---|---|---|---|---|---|
| 1 | € 27.690 | € 300 | 0 min | 18,5 | kantoor |
| 2 | € 160.651 | € 854 | 0 min | 22,8 | – |
| 3 | € 304.584 | € 1.207 | 0 min | 19,8 | binnenzaal (dag 6) |
| 5 | € 610.943 | € 1.583 | 0 min | 17,5 | – |
| 7 | € 733.369 | € 1.813 | 0 min | 17,3 | binnentafels |
| 10 | € 1,9 mln | € 6.576 | 0 min | 11,3 | binnentafels 5–6 |
| 14 | € 11,2 mln | € 16.535 | 0 min | 7,5 | grand café (± dag 17) |
| 21 | € 12,7 mln | € 26.574 | 0 min | 4,0 | vitrine 100 |
| 30 | € 41 mln | € 36.609 | 0 min | 2,0 | – (tijd voor een tweede zaak) |

Grote doelen (zeer actieve bot): zaak vergroten dag 1, kantoor dag 2, binnenzaal dag 6, binnentafels dag 7–11, grand café ± dag 17.
Een gewone speler zit 1,5–2× langzamer, dus het grand café rond dag 25–30.

Conclusie: tot het grand café is er bij elke sessie iets te kopen of te starten en komt er elke 1–2 dagen een groot doel.
Na het grand café blijven vooral vitrines over en loopt het geld op; daar hoort de stap naar een tweede zaak.


## 60 dagen met de tweede zaak (december 2026)

`BASE=… DAYS=60 node scripts/longsim.cjs`: na het grand café reist de bot naar **Aan de kust** (zaak 1 verdient door met de manager).
De run stopte op dag 51 doordat de headless browser uit zijn geheugen liep (na ±50 uur gesimuleerde speeltijd in één pagina); de cijfers tot dan:

| Dag | Zaak | Doel | Volgende stap | Saldo | Verdiend totaal | Geholpen |
|---|---|---|---|---|---|---|
| 1 | gracht | 20 | terrace: 3 | 9,1K | 86,2K | 254 |
| 3 | gracht | 29 | build:hall | 44,1K | 1,6M | 959 |
| 7 | gracht | 29 | build:hall | 579,1K | 7,7M | 2355 |
| 10 | gracht | 42 | build:binnen4 | 28,5K | 15,8M | 3713 |
| 14 | gracht | 46 | build:binnen6 | 2,0M | 46,7M | 5742 |
| 18 | gracht | 50 | build:grandcafe | 1,5M | 117,9M | 7887 |
| 21 | gracht | 50 | build:grandcafe | 6,4M | 186,8M | 9490 |
| 22 | kust | 17 | build:flavor3 | 27,7K | 409,0K | 272 |
| 23 | kust | 30 | build:hall | 198,5K | 3,3M | 627 |
| 25 | kust | 30 | build:hall | 1,1M | 14,8M | 1290 |
| 30 | kust | 43 | build:binnen4 | 4,6M | 64,7M | 3420 |
| 35 | kust | 47 | build:binnen6 | 9,9M | 209,8M | 6053 |
| 40 | kust | 51 | build:grandcafe | 14,1M | 539,3M | 8697 |
| 44 | kust | 51 | build:grandcafe | 51,6M | 896,5M | 10857 |
| 45 | kust | 52 | build:koffiehoek | 2,6M | 991,8M | 11393 |
| 50 | kust | 52 | build:koffiehoek | 140,8M | 1,5B | 14026 |
| 51 | kust | 52 | build:koffiehoek | 40,2M | 1,6B | 14573 |

- Reis naar de kust: **dag 22**. De kust begint klein (eigen doelen, prijzen ×5) en groeit sneller dan de gracht dankzij de ervaring en het hogere prijsniveau.
- Grand café aan de kust: **dag 44**; daarna koffiehoek (240M) en de luxe kade (tot ±3,6B) als doelen tot ver na dag 60.
- Er is dus de hele eerste twee maanden een duidelijk volgend doel.
