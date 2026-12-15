// Platformlaag: in de browser (preview) nepfilmpjes en testaankopen; in de Android-app (Capacitor)
// echte beloningsvideo's via AdMob en aankopen via Google Play (RevenueCat).
// De rest van het spel praat alleen met deze laag, zodat het wisselen later één plek is.

const cap = () => (typeof window !== 'undefined' ? window.Capacitor : null);
export const isNative = () => !!cap()?.isNativePlatform?.();

// Product-ID's zoals ze straks in Google Play Console / RevenueCat staan
export const SKU = {
  starter: 'zoet_starter_pack',
  noads: 'zoet_no_ads',
  pass: 'zoet_ijspas_monthly',
  builder: 'zoet_extra_builder',
  kluisplus: 'zoet_kluis_plus',
  set_strand: 'zoet_set_strand',
  set_pastel: 'zoet_set_pastel',
  sprinkles1: 'zoet_sprinkles_60',
  sprinkles2: 'zoet_sprinkles_350',
  sprinkles3: 'zoet_sprinkles_800',
};

// Native plugins (Capacitor). In de browser bestaan ze ook, maar we roepen ze alleen aan in de app.
import { AdMob, RewardAdPluginEvents } from '@capacitor-community/admob';
import { LocalNotifications } from '@capacitor/local-notifications';

// Google's officiële TEST-ID's (veilig om mee te testen). Echte ID's pas vlak voor de release invullen
// via de build-variabelen VITE_ADMOB_REWARDED_ID (zie docs/ANDROID.md).
const TEST_REWARDED = 'ca-app-pub-3940256099942544/5224354917';
const REWARDED_ID = import.meta.env?.VITE_ADMOB_REWARDED_ID || TEST_REWARDED;
export const adsAreTest = REWARDED_ID === TEST_REWARDED;

/* ---------------- beloningsvideo's ---------------- */
let admobReady = null;
function admob() {
  if (!isNative()) return null;
  admobReady ??= (async () => {
    await AdMob.initialize({ initializeForTesting: adsAreTest });
    // toestemming (AVG/GDPR) via Google's UMP-formulier
    try {
      const info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === 'REQUIRED') await AdMob.showConsentForm();
    } catch {
      /* geen formulier nodig */
    }
    return AdMob;
  })();
  return admobReady;
}

/**
 * Toont een vrijwillige beloningsvideo. Geeft true als de speler de beloning verdiend heeft.
 * `fallback` = de nepvideo in de browser.
 */
export async function showRewarded(fallback) {
  const ad = await admob();
  if (!ad) return fallback();
  try {
    let earned = false;
    const h = await ad.addListener(RewardAdPluginEvents.Rewarded, () => (earned = true));
    await ad.prepareRewardVideoAd({ adId: REWARDED_ID, isTesting: adsAreTest });
    const r = await ad.showRewardVideoAd();
    h?.remove?.();
    return earned || !!r;
  } catch {
    return false;
  }
}

/* ---------------- aankopen ---------------- */
// Google Play Billing staat nog in TESTMODUS: elke aankoop "lukt" direct, er wordt niets afgerekend.
// Voor de echte release: RevenueCat (of cordova-plugin-purchase) toevoegen en hier aansluiten (docs/ANDROID.md, stap 5).
export const billingIsTest = true;
/** Koopt een product. Nu: testaankoop (direct gelukt). */
export async function buy(id) {
  void SKU[id];
  return true;
}
/** Herstelt eerdere aankopen (verplicht knopje voor de stores). In testmodus: niets te herstellen. */
export async function restore() {
  return null;
}

/* ---------------- lokale meldingen ---------------- */
// Alleen in de app, en alleen na toestemming. In de browser doen we niets.
export async function askNotifications() {
  if (!isNative()) return false;
  try {
    const r = await LocalNotifications.requestPermissions();
    return r.display === 'granted';
  } catch {
    return false;
  }
}
const idOf = (key) => {
  let id = 0;
  for (const ch of key) id = (id * 31 + ch.charCodeAt(0)) % 2000000;
  return id;
};
export async function scheduleNotification(key, at, body) {
  if (!isNative() || at <= Date.now() + 5000) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: idOf(key) }] });
    await LocalNotifications.schedule({ notifications: [{ id: idOf(key), title: 'Scoop Empire', body, schedule: { at: new Date(at), allowWhileIdle: true } }] });
  } catch {
    /* geen meldingen */
  }
}
export async function cancelNotification(key) {
  if (!isNative()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: idOf(key) }] });
  } catch {
    /* negeren */
  }
}
