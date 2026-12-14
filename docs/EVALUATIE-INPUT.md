# Scoop Empire — evaluatiepakket

Stand: eindronde december 2026. Alles hieronder is gemeten in de echte build (390 px breed, telefoonformaat).
Screenshots staan in `shots/eval/`, de ruwe meetgegevens van het doorspelen in `docs/playthrough.json`.

## 1. Het eerste uur in beeld

Gemaakt met `scripts/playthrough.cjs` (nieuw spel, verplichte tutorial, alles via echte tikken):

| # | Moment | Klanten | Zaak open | Geld |
|---|--------|---------|-----------|------|
| 01–02 | Intro: Fien geeft je de sleutel | – | – | – |
| 03–04 | Startscherm: naam, kleuren, eigen poppetje | – | – | – |
| 05–06 | Leeg pand, "Te huur"-bord op de gevel | 0 | nee | 0 |
| 07–08 | Eerste vitrine (gratis) kopen en neerzetten | 0 | nee | 0 |
| 09–11 | Toonbank (gratis) kopen en naast de vitrine zetten | 0 | nee | 0 |
| 12 | "Open je zaak!" — knop bij de deur | **0** | nee | 0 |
| 13–14 | Eerste klant met naam en ballon "Mijn eerste ijsje!" | 1 | ja | 0 |
| 15–18 | Stoepbord kopen, bouwen (20 s), neerzetten | 0–1 | ja | 8 → 2 |
| 19–20 | Vitrine verbeteren | 0 | ja | 8 → 6 |
| 21–23 | Eerste decor kopen en plaatsen | 0 | ja | 6 |
| 24 | Tutorial klaar: beloning en "Vrij spelen" | 0 | ja | 14 |
| 25 | 3 minuten later | 5 | ja | 26 |
| 26–30 | De hoofdmenu's: Bouwen, Inrichten, Sterrenwinkel, Smakenatelier, Dagelijks | 3–4 | ja | 28–30 |

Controles:
- **0 klanten vóór "Open je zaak"**: ja (gemeten: 0).
- **Eerste klant**: komt alleen, krijgt een naam (bv. "Bram"), een ballon, en na het helpen confetti en applaus.
- **Rustige opbouw**: na het openen 1–5 klanten tegelijk in de eerste 3 minuten (zie `opbouw` in `docs/playthrough.json`), nooit een blok.
- **Doelbalk** is verborgen tot de zaak open is, zodat de speler maar één ding tegelijk ziet (eerder stond er "Help 3 klanten" bij een dichte zaak; opgelost).
- **Drukte**: `shots/drukte-8plus.png` laat 8+ klanten zien, netjes achter elkaar in de rij (kleinste afstand 0,68 m, niemand in een muur).

## 2. Later in het spel (uit de simulatie)

`sim-dag3.png`, `sim-dag7.png`, `sim-dag14.png`, `sim-dag30.png`: de zaak zoals de simulatiebot hem op die dag heeft opgebouwd (`SHOTS=1 node scripts/longsim.cjs`).

Simulatie (`scripts/longsim.cjs`, 30 dagen, 4 sessies van 6 min per dag, offline 70% / 4 uur bij de start, alle soorten aankopen). Bedragen in spelmunten zoals de speler ze ziet:

| Dag | Saldo bij start (gem.) | Inkomen/min (actief) | Te koop bij start | Volgend bouwdoel |
|---|---|---|---|---|
| 1 | 20K | 249 | 18,3 | kantoor (24K) |
| 2 | 164K | 863 | 22,8 | – |
| 3 | 316K | 1,2K | 19,3 | binnenzaal (1,2M) |
| 5 | 603K | 1,4K | 18,5 | binnenzaal |
| 7 | 770K | 1,7K | 17,0 | binnentafel 2 (1M) |
| 10 | 1,9M | 3,5K | 12,3 | binnentafel 4 (2,6M) |
| 14 | 4,6M | 13,9K | 8,8 | grand café (36M) |
| 21 | 11,4M | 17,0K | 8,3 | koffiehoek (48M) |
| 30 | 11,9M | 26,4K | 3,5 | luxe kade 1 (80M) |

Vóór deze ronde stond er op dag 30 41M op de bank met maar 2 dingen om te kopen. Nu is de koffiehoek rond dag 22–29 gekocht, staat er 12M en spaart de speler voor de luxe kade (5 stappen tot 720M). Mijlpalen: binnenzaal ±dag 6–7, grand café ±dag 17–19, koffiehoek ±dag 22–29.

## 3. Wat werkt (alles in deze build)

**Kern**
- Vrije plattegrond: vitrines, toonbanken, tafels en decor zelf kopen en neerzetten (raster, botsingen, A*-looproutes, deur verplaatsen).
- Klanten met eigen tempo, afstand en een nette rij; tikken om zelf te helpen (combo-muntjes), personeel neemt het over.
- Groei van het pand: kraampje → zaak vergroten → terras → binnenzaal → grand café → **koffiehoek → luxe kade (5 stappen)**.
- Offline doorverdienen (70%, 4 uur bij de start; kantoor en manager verlengen dat) met een krant als rapport.
- Bouwtijden met versnellen (familie 1×/dag, sprinkels, vrijwillig filmpje).

**Diepte**
- Personeel met talenten en training; ambachtslui (max 5) voor klussen; lange klussen.
- Menukaart (coupe, shake, wafel, bolbom), smakenatelier (eigen creaties met sterren), terras-uitbreidingen.
- Beoordeling (snelheid, schoon, keuze, comfort), recensent 1× per week, weer (hitte, regen) en seizoenen.

**Terugkomen**
- Hoofdstukken met doelen, dagcadeau-kalender, 3 dagopdrachten (makkelijk/middel/moeilijk), weekevents en feestdagen, "Jouw eerste maand"-vooruitblik.
- Verzamelboek, krant-archief, zwerfkat die je kunt adopteren, rare momentjes (oddities) en gekke outfits.
- Nieuwe ijscokar die meegroeit: duwkar → bakfiets → deluxe → ijsbootje op de gracht (`shots/art/kar-voor-0.png` vs `kar-na-0..3.png`).

**Sfeer en techniek**
- Grachtenpanden (elk uniek), dag/nacht, lofi-muziek per stemming, zachte geluiden, rustige modus, stroombesparing.
- Talen: Nederlands en Engels volledig, automatisch op de taal van het toestel, keuze in Instellingen, meervoud, munticoon, testtaal `?lang=pseudo`.
- PWA (installeerbaar, offline), 390 px getest, automatische kwaliteitsverlaging op trage telefoons.

## 4. Bewust níet toegevoegd of versimpeld

- **Geen energie-meters of verplichte wachttijden die je met geld moet overslaan.** Versnellen is altijd optioneel.
- **Geen betaalde loot boxes.** Winkelprijzen zijn placeholders; er wordt niets echt afgerekend en er zijn geen echte advertenties.
- **Geen harde prestige-reset**; in plaats daarvan later een tweede zaak / wereldreis.
- **Maximaal ±5 hoofdknoppen**; nieuwe functies kwamen onder bestaande knoppen.
- **Bouwplekken op het plein** (gestippelde vakken) zijn uitgezet: alles gaat via de Bouwen-knop.
- **Ijscokar**: geen eigen verkooplogica of route; hij komt langs, geeft een cadeau en gaat weer.
- **Luxe kade**: vaste plekken op het plein (niet vrij te plaatsen), om het simpel te houden.
- **Talen**: alleen NL en EN nu; winkelborden op de gevels, personagenamen en Nederlandse smaaknamen blijven Nederlands.

## 5. Bekende beperkingen en bugs

- De simulatiebot koopt geen decor en speelt veel actiever dan een gewone speler (±1,5–2× sneller).
- Na de luxe kade (rond dag 40+ voor actieve spelers) is er in deze zaak geen nieuw groot doel meer; de chocolaterie, tweede verdieping en tweede zaak staan in het plan maar zijn niet gebouwd.
- De wereldreis (kust, Italië, Parijs, Tokio, New York, maan) is uitgewerkt in `GAME_DESIGN.md`, maar alleen de gracht is speelbaar.
- Het munticoon in tekst is het emoji 🪙; dat ziet er per toestel iets anders uit dan het getekende muntje in de geldbalk.
- Voorbijgangers op het plein lopen soms door de ijscokar heen (die heeft geen botsvlak voor voetgangers).
- Muziek (lofi) is zelf gegenereerd en kort (±72 s per stemming, in een lus).
- Lettertypen komen van Google Fonts; zonder internet bij de allereerste start valt het terug op het systeemlettertype.
- Echte winkel/advertenties, cloud-save en meldingen ontbreken nog (alleen placeholders).
- **Te veel knoppen later in het spel**: rond dag 7 staan er links 8 ronde knoppen (bouwen, inrichten, lab, dagelijks, personeel, winkel, klussen, boek) plus 3 tabs onderin. Dat gaat tegen ons eigen principe van ±5 hoofdknoppen in. Voorstel: lab, dagelijks en klussen samenvoegen onder één knop "Vandaag"; winkel naar de sprinkel-teller bovenin.
- Meldingen (toasts) kunnen zich opstapelen als er veel tegelijk gebeurt (bus toeristen + muzikant + weer), zie `sim-dag30` uit de eerste run.
- Een tweede simulatierun gaf vrijwel dezelfde tabel (dag 30: 11,6M saldo, volgend doel luxe kade 1), dus de cijfers zijn stabiel.
