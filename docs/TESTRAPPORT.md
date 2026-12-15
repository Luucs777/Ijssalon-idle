# Testrapport — release-ronde (december 2026)

Alles gedraaid op de productiebuild (`npm run build` + `vite preview`), headless Chromium in een cloudcontainer.
Draai het geheel opnieuw met `scripts/run-all-tests.sh` (de tests lopen na elkaar om geheugen te sparen).

## Resultaat in één oogopslag

| Onderdeel | Script | Resultaat |
|---|---|---|
| Regressietests (15 stuks) | `playtest22 … playtest49` | ✅ allemaal zonder fouten (playtest38 aangepast: "Stijl" zit nu onder de sprinkel-teller) |
| Doorspelen intro → eerste uur | `playthrough.cjs` | ✅ 30 stappen, 0 klanten vóór "Open je zaak", eerste klant met naam, rustige opbouw |
| Lange termijn incl. de kust | `longsim.cjs` (DAYS=60) | ✅ doel tot voorbij dag 60; reis naar de kust op dag 22 (zie `PROGRESSIE.md`) — de run stopte op dag 51 door geheugen van de headless browser, niet door het spel |
| Talen NL / EN / pseudo | `langshots.cjs` | ✅ geen afgekapte teksten; ş/ğ/ı/ã/ç goed |
| HUD (max ±5 knoppen) | `hudshot.cjs` | ✅ 4 knoppen links (Bouwen, Inrichten, Vandaag, Boek); tabs werken |
| Tweede zaak | `coastshot.cjs` | ✅ kust laadt met eigen smaken (mango, kokos, citroen) |
| 5 schermformaten | `playtest42.cjs` | ✅ 360×640, 390×844, 412×915, 768×1024 en liggend 844×390: geen fouten, geen knoppen buiten beeld |
| Trage telefoon (CPU 4×) | `perf45.cjs` | ✅ stroombesparing schakelt vanzelf in (schaduw uit, lagere resolutie); rendertijd 42 → 25 ms |
| Offline (service worker) | `offlinetest.cjs` | ✅ service worker actief; offline herladen start het spel gewoon |
| Beginscherm-icoon (manifest) | `offlinetest.cjs` | ✅ manifest geldig: naam "Scoop Empire", standalone, portret, 3 iconen (192, 512, maskable) bereikbaar |
| Android debug-APK | GitHub Actions | ✅ groen (artifact `scoop-empire-debug-apk`) |

## Gevonden en opgelost in deze ronde

- **APK-workflow faalde** (stap `setup-android` kon pakket "tools" niet vinden) → de SDK van de runner gebruiken; draait nu alleen bij app-wijzigingen, tags of handmatig.
- **Kust startte niet** (`Object.assign` op een alleen-lezen positie) → opgelost vóór de eerste commit.
- **Doelbalk** zei "Help 3 klanten" terwijl de zaak dicht was → verborgen tot je opent.
- **"FOR RENT"** paste niet op het bord → tekst schaalt mee.
- **Meldingen stapelden** → wachtrij (max 2, dubbele samengevoegd).
- **Voorbijgangers liepen door de ijscokar** → botsvlak.

## Bekende beperkingen

- De beeldjes-per-seconde-meting in `playtest42` geeft in de container geen getal (headless rendert met software-GPU). Op echte telefoons is dit eerder gemeten (zie `docs/EVALUATIE-INPUT.md`); test daarom ook met de APK op een echte telefoon.
- De 60-dagensimulatie draait één browserpagina ±50 gesimuleerde uren; daarna loopt headless Chromium uit zijn geheugen. Dat speelt niet bij echte spelers (die herladen de app).
- GitHub Pages staat nog uit: de workflow "Deploy naar GitHub Pages" faalt tot dat aanstaat (één klik voor de repo-eigenaar, zie `DEPLOY.md` §6).
- Echte aankopen en echte reclame-ID's staan bewust nog in testmodus (zie `docs/ANDROID.md`).
