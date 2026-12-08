# Van webgame naar Play Store (Android)

De game draait nu als webapp (PWA). Met **Capacitor** wordt dezelfde code een echte Android-app.
Reclame en betalen lopen via één plek in de code: `src/platform/index.js`.
In de browser zijn het plaatshouders (nepfilmpje, testaankoop); in de app de echte diensten.

## 1. Accounts (eenmalig)
- **Google Play Console** (eenmalig $25): app aanmaken, doelgroep **13+ of 18+** kiezen, Data safety-formulier invullen.
- **AdMob**: app aanmaken, één *rewarded* advertentie-eenheid maken. Noteer de app-ID en de eenheid-ID.
- **RevenueCat** (gratis tot een flinke omzet): project koppelen aan Play Console, de producten hieronder toevoegen. Noteer de Android API-sleutel.
- **Privacyverklaring** online zetten (verplicht voor reclame en aankopen).

## 2. Producten in Play Console + RevenueCat
| In de game | Product-ID | Soort | Prijs |
|---|---|---|---|
| Startpakket | `zoet_starter_pack` | eenmalig (niet-verbruikbaar) | € 0,99 |
| Geen reclame | `zoet_no_ads` | eenmalig (niet-verbruikbaar) | € 2,99 |
| IJspas | `zoet_ijspas_monthly` | abonnement 1 maand | € 4,99 |
| Handje sprinkels | `zoet_sprinkles_60` | verbruikbaar | € 0,99 |
| Zak sprinkels | `zoet_sprinkles_350` | verbruikbaar | € 4,99 |
| Emmer sprinkels | `zoet_sprinkles_800` | verbruikbaar | € 9,99 |

## 3. App bouwen
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npm install @capacitor-community/admob @revenuecat/purchases-capacitor
npm run build
npx cap add android
npx cap sync android
npx cap open android   # opent Android Studio: daar bouw je de .aab voor de Play Store
```
- Zet de AdMob **app-ID** in `android/app/src/main/AndroidManifest.xml` (meta-data `com.google.android.gms.ads.APPLICATION_ID`).
- Vul in `index.html` (alleen in de app-build) `window.__ADMOB_REWARDED_ID__` en `window.__REVENUECAT_KEY__` in.
- Test eerst met de **test-advertentie-ID's** van Google en een **testaccount** in Play Console.

## 4. Spelregels die we aanhouden
- Filmpjes zijn **altijd vrijwillig** (beloningsvideo's), met een daglimiet. Geen gedwongen reclame in de eerste minuten.
- Geen loot boxes, geen afteltimers met druk, prijzen in euro.
- Toestemming voor gepersonaliseerde reclame via Google's **UMP**-formulier (zit al in de platformlaag).
- Een knop **Aankopen herstellen** is aanwezig in de platformlaag (`restore()`); zet hem in de winkel vóór de release.

## 5. Nog te doen vóór de release
- Echte kopen-flow koppelen aan RevenueCat "entitlements" (nu: product gekocht → beloning direct gegeven).
- Opslag in de cloud (optioneel) zodat spelers hun voortgang niet kwijtraken bij een nieuwe telefoon.
- Store-teksten en screenshots (volwassen toon), app-icoon 512×512, feature graphic 1024×500.
