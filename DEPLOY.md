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

> Deploy de game IJssalon Idle naar idlegame.blomsoftware.nl.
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

## Nieuwe build maken (alleen voor ontwikkelaars)

```
npm install
npm run build        # maakt dist/ opnieuw
```
