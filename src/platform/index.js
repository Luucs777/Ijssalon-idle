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

// Laadt een native plugin alleen in de app (in de browser bestaat hij niet).
async function plugin(name) {
  if (!isNative()) return null;
  try {
    return await import(/* @vite-ignore */ name);
  } catch {
    return null;
  }
}

/* ---------------- beloningsvideo's ---------------- */
let admobReady = null;
async function admob() {
  const mod = await plugin('@capacitor-community/admob');
  if (!mod) return null;
  admobReady ??= (async () => {
    await mod.AdMob.initialize({});
    // toestemming (AVG/GDPR) via Google's UMP-formulier
    try {
      const info = await mod.AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === 'REQUIRED') await mod.AdMob.showConsentForm();
    } catch {
      /* geen formulier nodig */
    }
    return mod.AdMob;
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
    const adId = window.__ADMOB_REWARDED_ID__; // wordt in de app-build ingevuld
    await ad.prepareRewardVideoAd({ adId });
    const r = await ad.showRewardVideoAd();
    return !!r;
  } catch {
    return false;
  }
}

/* ---------------- aankopen ---------------- */
async function purchases() {
  const mod = await plugin('@revenuecat/purchases-capacitor');
  if (!mod) return null;
  if (!purchases.ok) {
    await mod.Purchases.configure({ apiKey: window.__REVENUECAT_KEY__ });
    purchases.ok = true;
  }
  return mod.Purchases;
}

/** Koopt een product. In de browser: testaankoop (direct gelukt). */
export async function buy(id) {
  const p = await purchases();
  if (!p) return true; // preview: testmodus
  try {
    const { products } = await p.getProducts({ productIdentifiers: [SKU[id]] });
    if (!products?.length) return false;
    const res = await p.purchaseStoreProduct({ product: products[0] });
    return !!res?.customerInfo;
  } catch {
    return false; // geannuleerd of mislukt
  }
}

/** Herstelt eerdere aankopen (verplicht knopje voor de stores). */
export async function restore() {
  const p = await purchases();
  if (!p) return null;
  try {
    return (await p.restorePurchases())?.customerInfo ?? null;
  } catch {
    return null;
  }
}

/* ---------------- meldingen (plaatshouder) ---------------- */
// In de app: @capacitor/local-notifications. In de browser doen we niets (alleen de instelling bewaren).
export async function askNotifications() {
  const mod = await plugin('@capacitor/local-notifications');
  try {
    await mod?.LocalNotifications?.requestPermissions();
  } catch {
    /* geen meldingen */
  }
}
export async function scheduleNotification(key, at, body) {
  const mod = await plugin('@capacitor/local-notifications');
  if (!mod) return;
  let id = 0;
  for (const ch of key) id = (id * 31 + ch.charCodeAt(0)) % 2000000;
  try {
    await mod.LocalNotifications.schedule({ notifications: [{ id, title: 'Zoet', body, schedule: { at: new Date(at) } }] });
  } catch {
    /* geen meldingen */
  }
}
