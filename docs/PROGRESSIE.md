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
- Na het grand café (dag 13–14 voor de snelste spelers) is vitrine 100 het laatste doel van deze zaak. Daarna is de volgende stap een **nieuwe zaak** ("Mijn zaken"). Om de periode van dag 14 tot 30 voor actieve spelers voller te maken, kunnen er extra mijlpalen komen (koffiehoek, chocolaterie, een tweede verdieping).
- De bot koopt geen decor; echte spelers geven daar geld aan uit, en dat vertraagt de grote aankopen een beetje (bedoeld).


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
