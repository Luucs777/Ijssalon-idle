# Deploy: idlegame.blomsoftware.nl

De map `dist/` in deze repo is een kant-en-klare statische build (index.html + assets + service worker).
Er is geen build-stap nodig op de server: kopiëren en serveren is genoeg.

## 1. DNS (eenmalig)

Maak bij je domeinbeheer een A-record aan:

| Type | Naam       | Waarde              |
|------|------------|---------------------|
| A    | `idlegame` | `<IP van je VPS>`   |

Even wachten tot het record actief is (`ping idlegame.blomsoftware.nl` geeft dan het IP van de VPS).

## 2. Caddy (eenmalig)

Voeg dit blok toe aan je Caddyfile (bijv. `/etc/caddy/Caddyfile`), naast het blok van luux.blomsoftware.nl:

```
idlegame.blomsoftware.nl {
	root * /var/www/idlegame
	encode gzip zstd
	# service worker en index altijd vers ophalen (anders zien spelers updates te laat)
	@fresh path /sw.js /index.html /manifest.webmanifest
	header @fresh Cache-Control "no-cache"
	# gehashte bestanden mogen lang in de cache
	@assets path /assets/*
	header @assets Cache-Control "public, max-age=31536000, immutable"
	# lofi-muziek (wordt pas na de eerste tik geladen)
	@music path /music/*
	header @music Cache-Control "public, max-age=604800"
	file_server
}
```

Caddy regelt het HTTPS-certificaat zelf (nodig voor "Toevoegen aan beginscherm" en offline spelen).

Map aanmaken op de VPS (eenmalig):

```
sudo mkdir -p /var/www/idlegame
sudo chown $USER /var/www/idlegame
```

## 3. Uploaden (elke update)

Vanaf je pc, in de map van deze repo (na `git pull`):

```
rsync -avz --delete dist/ <gebruiker>@<IP-of-host>:/var/www/idlegame/
ssh <gebruiker>@<IP-of-host> "sudo systemctl reload caddy"
```

Zonder rsync kan het ook met scp:

```
scp -r dist/* <gebruiker>@<IP-of-host>:/var/www/idlegame/
```

`caddy reload` is alleen nodig na een wijziging in de Caddyfile; voor nieuwe spelbestanden niet.

## 4. Opdracht voor je Blom Software-chat

Plak dit in je chat op je pc (die al SSH-toegang en een deploy-script heeft):

> Deploy de game Scoop Empire naar idlegame.blomsoftware.nl.
> 1. Haal de laatste versie op: `git pull` in de repo Luucs777/Ijssalon-idle (branch main).
> 2. Zorg dat er op de VPS een map `/var/www/idlegame` is.
> 3. Kopieer de inhoud van de map `dist/` naar `/var/www/idlegame/` met `rsync -avz --delete dist/ <server>:/var/www/idlegame/`.
> 4. Voeg het Caddy-blok uit DEPLOY.md (sectie 2) toe aan de Caddyfile als het er nog niet staat, en doe `sudo systemctl reload caddy`.
> 5. Controleer dat https://idlegame.blomsoftware.nl laadt en dat `https://idlegame.blomsoftware.nl/sw.js` bestaat.

Er staan geen wachtwoorden of sleutels in deze repo; die blijven op je pc.

## 5. Testen op je telefoon

1. Open https://idlegame.blomsoftware.nl in Chrome (Android) of Safari (iPhone).
2. Android: menu ⋮ → "Toevoegen aan startscherm". iPhone: deelknop → "Zet op beginscherm".
3. Open het icoon: het spel start schermvullend in portret, en werkt daarna ook offline.

Je voortgang staat in de browser van je telefoon (localStorage) en blijft bewaard bij updates.

## 6. GitHub Pages (tweede adres, automatisch)

Bij elke push naar `main` bouwt GitHub Actions (`.github/workflows/deploy.yml`) de game en zet hem op GitHub Pages:
https://luucs777.github.io/Ijssalon-idle/

Eenmalig aanzetten (alleen de eigenaar van de repo kan dit): op GitHub, Settings → Pages → bij "Source" kies **GitHub Actions**. Daarna gaat het vanzelf; de voortgang zie je onder het tabblad Actions.

Let op: de voortgang wordt per adres bewaard. Wie wil overstappen (ander adres, andere telefoon, de Android-app):
Instellingen → **Voortgang bewaren of overzetten** → code kopiëren, en op het nieuwe adres dezelfde knop → **Terugzetten**.

## 7. Android-app (test-APK)

Bij elke push bouwt GitHub Actions ook een installeerbare test-APK (workflow **Android debug-APK**).
Downloaden: Actions → Android debug-APK → laatste groene run → onderaan **scoop-empire-debug-apk**.
Alles over de Play Store-release staat in `docs/ANDROID.md`.

## Wat zit er in dist/

- `index.html`, `assets/` (code en stijl, met hash in de naam), `sw.js` en `manifest.webmanifest` (offline spelen)
- `models/` (3D-modellen), `music/` (drie lofi-loops van ± 430 KB, zelf opgewekt met `scripts/make_lofi.py`)
- iconen voor het beginscherm

`dist/` wordt bij elke oplevering opnieuw gebouwd en mee gecommit, zodat de VPS hem zonder build-stap kan serveren.

## Nieuwe build maken (alleen voor ontwikkelaars)

```
npm install          # Node 24 of nieuwer
npm run build        # maakt dist/ opnieuw
npx cap sync android # web naar het Android-project kopiëren (alleen voor de app)
python3 scripts/make_lofi.py   # alleen als je de muziek opnieuw wilt opwekken (ffmpeg + numpy nodig)
```
