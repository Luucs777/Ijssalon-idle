// Winkel: vrijwillige reclamefilmpjes (plaatshouder), kleine aankopen (testmodus) en de IJspas.
// In deze preview zijn aankopen gratis en filmpjes nep; in de Android-app gaat dit via Google Play en AdMob.
import { bus } from '../bus.js';
import { CONFIG } from '../config.js';

export const BOOST_STEP = 30 * 60 * 1000; // +30 min dubbele inkomsten per filmpje
export const BOOST_MAX = 4 * 60 * 60 * 1000; // maximaal 4 uur opsparen
export const CHEST_EVERY = 4 * 60 * 60 * 1000; // gratis kist elke 4 uur
export const AD_DAILY = { boost: 8, chest: 3, upgrade: 6, offline: 4, speed: 8, job: 6 };

export const PRODUCTS = [
  { id: 'starter', price: '€ 0,99', once: true, sprinkles: 50, perk: 'starter', cosmetic: 'awning.nacht' },
  { id: 'noads', price: '€ 2,99', once: true, sprinkles: 10, perk: 'noads' },
  { id: 'pass', price: '€ 4,99', pass: true },
  { id: 'sprinkles1', price: '€ 0,99', sprinkles: 60 },
  { id: 'sprinkles2', price: '€ 4,99', sprinkles: 350 },
  { id: 'sprinkles3', price: '€ 9,99', sprinkles: 800 },
];

/* ---------------- IJspas: 25 treden, gratis + premium ---------------- */
export const PASS_TIERS = 25;
export const PASS_XP = 100;
const FREE = (i) => (i % 5 === 4 ? { chest: 1 } : i % 2 ? { boost: 1 } : { sprinkles: 3 + Math.floor(i / 5) });
const PREMIUM = (i) =>
  ({ 2: { cosmetic: 'hat.beret' }, 9: { cosmetic: 'staff.nacht' }, 16: { cosmetic: 'awning.salie' }, 24: { cosmetic: 'hat.tophat' } })[i] ??
  (i % 3 === 0 ? { sprinkles: 10 + i } : i % 3 === 1 ? { money: 20 } : { chest: 1 });
export const passReward = (i, premium) => (premium ? PREMIUM(i) : FREE(i));

const today = () => new Date().toISOString().slice(0, 10);

export function ensureStore(G) {
  G.perks = G.perks || {};
  G.bought = G.bought || {};
  if (!G.ads || G.ads.day !== today()) G.ads = { day: today(), n: {} };
  if (!G.pass || Date.now() > G.pass.ends) G.pass = { ends: Date.now() + 30 * 86400000, xp: 0, claimed: {}, premium: false };
  if (G.chestAt == null) G.chestAt = Date.now(); // eerste kist meteen klaar
  return G;
}

export const noAds = (G) => !!G.perks?.noads;
export const adsLeft = (G, kind) => AD_DAILY[kind] - (ensureStore(G).ads.n[kind] || 0);
export function countAd(G, kind) {
  ensureStore(G).ads.n[kind] = (G.ads.n[kind] || 0) + 1;
}

/** Dubbele inkomsten: +30 min, op te sparen tot 4 uur (gebruikt het bestaande turbo-veld). */
export function addBoost(G) {
  const now = Date.now();
  G.turboUntil = Math.min(now + BOOST_MAX, Math.max(now, G.turboUntil || 0) + BOOST_STEP);
  bus.emit('turbo');
}
export const boostLeft = (G) => Math.max(0, (G.turboUntil || 0) - Date.now());

export const chestReady = (G) => Date.now() >= (ensureStore(G).chestAt || 0);
/** Kist openen: sprinkels + ±10 minuten inkomen. */
export function openChest(G, state, { free = true } = {}) {
  if (free) G.chestAt = Date.now() + CHEST_EVERY;
  const sprinkles = 3 + Math.floor(Math.random() * 6);
  const money = Math.round(Math.max(20 * CONFIG.mult * CONFIG.moneyScale, (state.incomeRate || 0) * 600));
  G.sprinkles = (G.sprinkles || 0) + sprinkles;
  state.money += money;
  state.earned += money;
  state.earnedTotal = (state.earnedTotal || 0) + money;
  bus.emit('money', state.money, money, 'chest');
  addPassXp(G, 15);
  return { sprinkles, money };
}

/** Testaankoop (preview): geeft direct wat het product belooft. */
export function testPurchase(G, state, id) {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p || (p.once && G.bought[id])) return false;
  G.bought[id] = (G.bought[id] || 0) + 1;
  if (p.sprinkles) G.sprinkles = (G.sprinkles || 0) + p.sprinkles;
  if (p.perk) G.perks[p.perk] = true;
  if (p.cosmetic) {
    G.cosmetics.owned[p.cosmetic] = true;
    G.cosmetics.equipped.awning = p.cosmetic;
    bus.emit('cosmetic');
  }
  if (p.pass) G.pass.premium = true;
  bus.emit('purchase', id);
  void state;
  return true;
}

/* ---- pas-XP ---- */
export function addPassXp(G, n) {
  ensureStore(G);
  G.pass.xp = Math.min(PASS_TIERS * PASS_XP, G.pass.xp + n);
  bus.emit('passXp', G.pass.xp);
}
export const passTier = (G) => Math.floor(ensureStore(G).pass.xp / PASS_XP);
export const passClaimable = (G, i, premium) => i < passTier(G) && !G.pass.claimed[(premium ? 'p' : 'f') + i] && (!premium || G.pass.premium);
export function claimPass(G, state, i, premium) {
  if (!passClaimable(G, i, premium)) return null;
  G.pass.claimed[(premium ? 'p' : 'f') + i] = true;
  const r = passReward(i, premium);
  if (r.sprinkles) G.sprinkles = (G.sprinkles || 0) + r.sprinkles;
  if (r.boost) addBoost(G);
  if (r.chest) openChest(G, state, { free: false });
  if (r.money) {
    const m = Math.round(Math.max(r.money * CONFIG.mult * CONFIG.moneyScale, (state.incomeRate || 0) * 300));
    state.money += m;
    state.earned += m;
    bus.emit('money', state.money, m, 'pass');
  }
  if (r.cosmetic) {
    G.cosmetics.owned[r.cosmetic] = true;
    bus.emit('cosmetic');
  }
  return r;
}
export const passHasSomething = (G) => Array.from({ length: passTier(G) }, (_, i) => passClaimable(G, i, false) || passClaimable(G, i, true)).some(Boolean);

/** XP-bronnen koppelen (eenmalig per sessie). */
export function hookPassXp(G) {
  ensureStore(G);
  let sold = 0;
  bus.on('sold', () => {
    sold++;
    if (sold % 5 === 0) addPassXp(G, 1);
  });
  bus.on('goal', () => addPassXp(G, 20));
  bus.on('chapter', () => addPassXp(G, 50));
  bus.on('purchase', () => addPassXp(G, 0));
}
