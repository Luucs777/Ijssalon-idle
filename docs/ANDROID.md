# Scoop Empire als Android-app

De game is een webapp (PWA) die met **Capacitor 9** een echte Android-app wordt. Het Android-project staat in `android/`.
Alles wat met reclame, aankopen en meldingen te maken heeft, zit op één plek: `src/platform/index.js`.

## Nu al klaar (testversie)

| Onderdeel | Stand |
|---|---|
| Android-project | `android/` (pakketnaam `nl.blomsoftware.scoopempire`, staand scherm, eigen iconen) |
| Debug-APK | Wordt bij elke push automatisch gebouwd door GitHub Actions (workflow **Android debug-APK**) |
| Reclame | AdMob **beloningsvideo's met Google's officiële TEST-ID's** (versnellen, dubbele offline-opbrengst, opdracht vervangen) |
| Aankopen | **Testmodus**: elke aankoop "lukt" direct, er wordt niets afgerekend |
| Meldingen | Lokaal, alleen na toestemming: "Joop is klaar met …", "Je kassa zit vol" |
| Cloud-save | Voorbereid, staat uit (zie `docs/CLOUDSAVE.md`) |

### De test-APK op je telefoon zetten
1. Ga op GitHub naar **Actions → Android debug-APK**, open de laatste groene run.
2. Download onderaan **scoop-empire-debug-apk** (een zip met `app-debug.apk`).
3. Zet die op je telefoon (bijv. via Google Drive) en open hem. Sta "installeren uit onbekende bron" toe voor die ene app.
4. Je ziet testreclame (met het label "Test Ad"); aankopen zijn gratis testaankopen.

## Lokaal bouwen (optioneel)
Nodig: Node 24+, Android Studio (met JDK 21 en Android SDK).
```bash
npm ci
npm run build
npx cap sync android
npx cap open android        # Android Studio: Run ▶ op je telefoon, of Build → Build Bundle(s)/APK(s)
```

## Naar de Play Store (de echte release)

### 1. Accounts (eenmalig)
- **Google Play Console**: eenmalig $25. App aanmaken, doelgroep kiezen, het formulier *Data safety* invullen
  (geen persoonsgegevens; advertentie-ID via AdMob; zie `store/privacy.md`).
- **AdMob**: app aanmaken en één *rewarded* advertentie-eenheid. Noteer de **app-ID** (`ca-app-pub-…~…`) en de **eenheid-ID** (`ca-app-pub-…/…`).
- **Privacyverklaring** online zetten (bijv. als pagina op idlegame.blomsoftware.nl): de tekst staat in `store/privacy.md`.

### 2. Echte reclame-ID's invullen
- In `android/app/src/main/AndroidManifest.xml`: vervang de test-app-ID bij `com.google.android.gms.ads.APPLICATION_ID`.
- Bouw met de omgevingsvariabele `VITE_ADMOB_REWARDED_ID=ca-app-pub-…/…` (lokaal in `.env.local`, of als GitHub-secret).
- Laat tot de release de test-ID's staan. **Nooit** op je eigen echte advertenties tikken (risico op blokkade).

### 3. Ondertekenen (signing)
```bash
keytool -genkey -v -keystore scoop-release.keystore -alias scoop -keyalg RSA -keysize 2048 -validity 10000
```
Bewaar de keystore en wachtwoorden veilig en **buiten de repo** (`*.keystore` staat in `.gitignore`).
Gebruik in Play Console **Play App Signing** (aanbevolen): je uploadt met deze sleutel, Google ondertekent de echte app.

### 4. Release-bundle bouwen
In Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle**, of:
```bash
cd android && ./gradlew bundleRelease
```
Upload `android/app/build/outputs/bundle/release/app-release.aab` eerst naar **Interne test** in Play Console.

### 5. Echte aankopen (Google Play Billing)
Nu staat billing in testmodus (`billingIsTest = true` in `src/platform/index.js`). Voor echte aankopen:
1. Maak in Play Console de producten aan:

| In de game | Product-ID | Soort | Prijs |
|---|---|---|---|
| Startpakket | `zoet_starter_pack` | eenmalig | € 0,99 |
| Geen reclame | `zoet_no_ads` | eenmalig | € 2,99 |
| Extra bouwer | `zoet_extra_builder` | eenmalig | € 2,99 |
| Grotere kluis | `zoet_kluis_plus` | eenmalig | € 1,99 |
| Thema strand / pastel | `zoet_set_strand`, `zoet_set_pastel` | eenmalig | € 1,99 |
| IJspas | `zoet_ijspas_monthly` | abonnement | € 4,99 |
| Sprinkels 60 / 350 / 800 | `zoet_sprinkles_60` / `_350` / `_800` | verbruikbaar | € 0,99 / 4,99 / 9,99 |

2. Voeg een billing-plugin toe (aanbevolen: **RevenueCat** `@revenuecat/purchases-capacitor`, gratis tot een flinke omzet)
   en sluit `buy()` en `restore()` in `src/platform/index.js` daarop aan. Zet `billingIsTest` op `false`.
3. Test met een **licentietester**-account (Play Console → Instellingen → Licentietests).

### 6. Store-pagina
Alles staat in `store/`: icoon 512 px, feature graphic 1024×500, telefoon-screenshots (NL en EN), een kort filmpje,
de teksten (`listing-nl.md`, `listing-en.md`) en de privacyverklaring.

## Spelregels die we aanhouden
- Filmpjes zijn **altijd vrijwillig**, met een daglimiet. Geen gedwongen reclame.
- Geen loot boxes, geen afteltimers met druk.
- Toestemming voor gepersonaliseerde reclame via Google's **UMP**-formulier (zit al in de platformlaag).
- Een knop **Aankopen herstellen** hoort in de winkel zodra echte aankopen aanstaan.
