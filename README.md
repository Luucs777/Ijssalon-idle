# IJssalon Idle 🍦

Een origineel tycoon-idle spel van ijssalon **Zoet!**. Je ziet je zaak op het Dorpsplein leven:
klanten komen het plein op, staan in de rij en bestellen; jij (tik!) of je medewerkers scheppen
het ijs en geven het af; het geld verschijnt op de toonbank en jij tikt het op.

**Spelen:** de nieuwste versie staat altijd op GitHub Pages (link in de repo-instellingen → Pages).

## Ontwikkelen
```bash
npm install
npm run dev        # lokaal spelen op http://localhost:5173 (ook via je telefoon op hetzelfde wifi)
npm run build      # productie-build in dist/
npm run preview    # build bekijken
npm run shots      # screenshots telefoon + desktop (Playwright), na `npm run build && npm run preview`
```
Handige URL-opties: `?reset` (begin opnieuw), `?debug` (zet `window.__game` aan voor tests).

## Structuur
```
src/
  config.js          alle balansgetallen (prijzen, kosten, snelheden)
  i18n.js, locales/  alle teksten via t('key') — nu NL, later EN
  game/economy.js    spellogica (geld, upgrades, personeel) — los van de 3D-weergave
  game/save.js       opslaan met versienummer + migratie
  world/             three.js: scène, modellen (in code), poppetjes, simulatie, effecten, camera
  ui/hud.js          HUD (geld, knoppen, vitrine-paneel, uitleg) met GSAP
  audio.js           geluid en muziek, in code gemaakt, via Howler
```

## Stijl
Low-poly diorama, toon-shading met chocoladebruine contouren, pastelpalet:
aardbei `#FF8FB1`, pistache `#A8D5A2`, vanille `#FFF4DC`, mint `#8EE3D0`, mango `#FFC857`, chocolade `#5B3A29`.
Mascotte: **Bolle**, een levend bolletje aardbeienijs met een wafelpetje.

## Roadmap
1. ✅ Fase 1 — speelbare zaak op het Dorpsplein
2. Fase 2 — volledige eerste locatie (alle upgrades, manager voor offline-inkomen, doelen, uitleg)
3. Fase 3 — Strand en Stad + prestige (sterren, imperiumkaart)
4. Fase 4 — polish + PWA soft launch
5. Fase 5 — Capacitor + in-app aankopen + stores (Android eerst)

Zie [CREDITS.md](CREDITS.md) voor licenties.
