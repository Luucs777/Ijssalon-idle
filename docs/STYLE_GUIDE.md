# Stijlgids: Scoop Empire, ijssalon aan de gracht

Eén zin: **een warm Nederlands miniatuur-diorama**. Alsof je van bovenaf naar een handgemaakt maquettestraatje kijkt, op een zonnige middag, met een ijssalon die van jou is.

Gezellig en rustig, niet kinderachtig. Denk aan een prentenboek voor volwassenen, niet aan een speelgoedreclame.

## 1. Vormtaal
- **Stevig en afgerond.** Dikke vormen met afgeschuinde randen, geen dunne lijnen of scherpe punten. Alles moet "vastpakbaar" voelen, zoals speelgoed van hout of klei.
- **Licht overdreven verhoudingen.** Deuren, luifels en vitrines iets groter dan echt, zodat ze op een telefoon leesbaar zijn.
- **Geen zwarte omlijning.** Contouren komen uit licht en kleurverschil (toon-shading in 3 tot 6 stappen), niet uit lijnen.
- **Personages:** compact (ongeveer 3 koppen hoog), rustige gezichten (stipogen, kleine mond), echte kleding in plaats van kostuums. Één op de vijf gasten draagt iets geks; heel soms is er een geheime gast.

## 2. Kleur
Pastel-ijskleuren op een warme, aardse basis. Verzadiging laag tot midden. Nooit neon, behalve in een neonbord.

| Rol | Naam | Kleur |
|---|---|---|
| Accent / knoppen | Aardbei | `#CF7A62` (donker `#A95A45`) |
| Fris accent | Munt | `#8FB5A6` |
| Zacht groen | Pistache | `#A7BF9C` |
| Achtergrond kaarten | Vanille | `#F5EEE3` |
| Goud / beloning | Mango | `#D6A548` |
| Hout / hoorntje | Wafel | `#E9A955` (donker `#C98535`) |
| Tekst / donker | Chocola | `#2F2A26` |
| Lucht | Hemel | `#CDEEE9` |
| Bijzonder | Lila | `#B3A7C6` |

Regels:
- Per scherm **één accentkleur** (meestal Aardbei). Goud alleen voor geld en beloningen.
- Gebouwen in baksteen en pleisterwerk, gedempte tinten. De ijssalon mag de meest kleurrijke gevel van de straat zijn.
- Events krijgen hun eigen 2 kleuren (zie `src/game/weekly.js`), alleen in de versiering.

## 3. Licht
- **Eén zon**: warm wit (`#FFE6C2`), van linksboven, met zachte schaduwen.
- **Hemelslicht**: koel boven, warm van de grond (`#EAF3FF` / `#F6D2A8`).
- **Avond**: langzaam (dag = 1 uur), warm oranje lampjes binnen, zacht bloeiende lichtslingers. Nooit knipperen of pulseren.
- **Diorama-diepte**: lichte tilt-shift-vervaging boven en onder, een warme gloed en een zachte vignet. Altijd subtiel.
- **Spaarstand**: minder schaduw-updates, dan geen schaduwen. Het beeld moet ook zónder schaduwen kloppen.

## 4. Materialen
- Hout, baksteen, tegels en stucwerk met **handgetekende texturen** (zie `sprites.js`), op schaal (texturen in meters, niet uitgerekt).
- IJs is glanzend en romig: lichte glimlijn, geen spiegeling.
- Glas: licht doorschijnend, met één witte glimstreep.

## 5. Beweging
- Rustig en verend: `back.out` voor dingen die verschijnen, `power2` voor bewegen. Duur 0,2 tot 0,6 s.
- Kleine leven-details: luifels die wiegen, een kat die slaapt, vlaggetjes in de wind, stoom van koffie.
- Feestmomenten (mijlpaal, beloning) mogen groot: confetti, applaus, de krant die in beeld draait. Alleen bij écht grote momenten.

## 6. Interface
- Kaarten in Vanille met afgeronde hoeken (14 tot 22 px), zachte schaduw eronder (3 px, Chocola, licht).
- Knoppen als **snoepjes**: licht verloop, glimrandje boven, 3 px "dikte" eronder, inveren bij tikken.
- Iconen: eigen lijn-iconen met 2,6 px Chocola-lijn en vlakke pastelvulling (zie `NAV_ICON`). Emoji alleen in events en meldingen.
- **De Grachtkrant** (serif) voor verhaal: welkom terug, recensies, mijlpalen.
- Op 360 px breed moet alles passen; op liggende schermen gaan de knoppen in een raster.

## 7. Letters
- **Tekst en knoppen:** Outfit (400–700). Duidelijk, modern, vriendelijk.
- **Krant en titels:** DM Serif Display. Alleen voor koppen en de krant.
- Niet meer dan twee lettertypes. Getallen altijd in Outfit, vet.

## 8. Geluid
Akoestisch en zacht: gitaar, ukelele, vibrafoon. Gracht-ambiance (water, meeuwen, fietsbel) onder alles. Muziek per seizoen.

## 9. Toets voor nieuw werk
1. Past het in de diorama-straat zonder op te vallen als vreemd element?
2. Zijn de kleuren uit de tabel (of hun lichtere/donkere tint)?
3. Werkt het op 360 px en in de spaarstand?
4. Voelt het rustig? Niets knippert, schreeuwt of pulseert onnodig.
5. Is het origineel (eigen model of CC0, geen nagemaakte bestaande game)?
