// Meta-laag: locaties reizen, prestige (Gouden Sterren) en de sterrenwinkel (B1 + B2).
import { bus } from '../bus.js';
import { CONFIG } from '../config.js';
import { LOCATIONS, locationById, locationIndex } from './locations.js';
import { STAR_SHOP } from './metadata.js';

/** Gouden Sterren die een locatie in totaal waard is (groeit met de wortel van wat je er verdiende). */
export function starsDeserved(locId, s) {
  const loc = locationById(locId);
  if (!loc || !s) return 0;
  return Math.floor(4 * Math.sqrt((s.earnedTotal || 0) / (1000 * CONFIG.moneyScale * loc.mult)));
}

export function starsAvailable(root, locId) {
  return Math.max(0, starsDeserved(locId, root.locs[locId]) - (root.G.starsFrom[locId] || 0));
}

export function claimStars(root, locId) {
  const n = starsAvailable(root, locId);
  if (n > 0) {
    root.G.stars += n;
    root.G.starsFrom[locId] = (root.G.starsFrom[locId] || 0) + n;
  }
  return n;
}

export const isUnlocked = (root, id) => root.G.unlocked.includes(id);

/** Reizen: sterren van de huidige zaak innen en naar de andere locatie gaan (pagina laadt opnieuw). */
export function travel(root, id) {
  if (!canVisit(root, id) || id === root.current) return 0;
  // geen sterren meer bij reizen: je zaken blijven gewoon van jou en blijven verdienen
  if (root.locs[root.current]) root.locs[root.current].leftAt = Date.now();
  root.current = id;
  return 0;
}

/** Wat een zaak verdiend heeft terwijl je ergens anders was (alleen met manager). */
export function idleEarnings(root, id, now = Date.now()) {
  const s = root.locs[id];
  if (!s || !s.managerLvl || !s.leftAt || id === root.current) return 0;
  const lvl = Math.min(s.managerLvl, CONFIG.manager.capHours.length) - 1;
  const offlineStar = root.G.starShop?.offline || 0;
  const cap = (CONFIG.manager.capHours[lvl] + offlineStar) * 3600;
  const eff = CONFIG.manager.efficiency[lvl];
  const sec = Math.min(cap, Math.max(0, (now - s.leftAt) / 1000));
  return Math.round((s.incomeRate || 0) * sec * eff);
}

/** Een locatie opnieuw beginnen (voor meer sterren). earnedTotal blijft bewaard. */
export function replay(root, id) {
  const n = claimStars(root, id);
  const keep = root.locs[id];
  root.locs[id] = { replayOf: keep?.earnedTotal || 0 };
  root.current = id;
  return n;
}

/** Volgende locatie vrijspelen als alle doelen gehaald zijn. */
export function onLocationComplete(root, id) {
  root.G.completed[id] = true;
  const next = LOCATIONS[locationIndex(id) + 1];
  if (next && !isUnlocked(root, next.id)) {
    root.G.unlocked.push(next.id);
    bus.emit('locationUnlocked', next.id);
  }
}

/* ---- sterrenwinkel ---- */
/* ---- rangen: hoe meer sterren je ooit verdiende, hoe hoger je titel (+5% winst per rang) ---- */
export const RANKS = [
  { key: 'verkoper', need: 0 },
  { key: 'schepper', need: 4 },
  { key: 'ijsmaker', need: 12 },
  { key: 'gelatiere', need: 28 },
  { key: 'ijsbaron', need: 55 },
  { key: 'magnaat', need: 100 },
  { key: 'keizer', need: 170 },
];
export const lifetimeStars = (G) => Object.values(G.starsFrom || {}).reduce((a, b) => a + (+b || 0), 0);
export function rankOf(G) {
  const n = lifetimeStars(G);
  let i = 0;
  RANKS.forEach((r, k) => n >= r.need && (i = k));
  const next = RANKS[i + 1];
  return { index: i, key: RANKS[i].key, stars: n, next: next ?? null, toNext: next ? next.need - n : 0 };
}

export const starItem = (id) => STAR_SHOP.find((x) => x.id === id);
export const starLvl = (G, id) => G.starShop[id] || 0;
export const starCost = (G, id) => {
  const it = starItem(id);
  const l = starLvl(G, id);
  return l >= it.max ? null : it.cost(l);
};
export function buyStar(G, id) {
  const c = starCost(G, id);
  if (c == null || G.stars < c) return false;
  G.stars -= c;
  G.starShop[id] = starLvl(G, id) + 1;
  bus.emit('starShop', id);
  return true;
}

/* ---- smakenlab (B3) ---- */
import { RECIPES } from './metadata.js';
export const recipe = (id) => RECIPES.find((r) => r.id === id);
export function canMake(G, id) {
  const r = recipe(id);
  if (!r || G.recipes[id]) return false;
  return Object.entries(r.needs).every(([k, n]) => (G.ingredients[k] || 0) >= n);
}
export function makeRecipe(G, id) {
  if (!canMake(G, id)) return false;
  for (const [k, n] of Object.entries(recipe(id).needs)) G.ingredients[k] -= n;
  G.recipes[id] = true;
  bus.emit('recipe', id);
  return true;
}
export const toppings = (G) => [...new Set(RECIPES.filter((r) => G.recipes[r.id]).map((r) => r.topping))];

/* ---- events (C1) ---- */
import { EVENTS, isActive } from './events.js';
export const eventFor = (locId) => EVENTS.find((e) => 'event:' + e.id === locId);
export function canVisit(root, id) {
  if (id.startsWith('event:')) {
    const ev = eventFor(id);
    return !!ev && isActive(ev);
  }
  return isUnlocked(root, id);
}
export function eventComplete(root, id) {
  const ev = eventFor(id);
  if (!ev || root.G.events[ev.id]) return null;
  root.G.events[ev.id] = true;
  if (ev.reward?.cosmetic) root.G.cosmetics.owned[ev.reward.cosmetic] = true;
  root.G.sprinkles += ev.reward?.sprinkles || 0;
  return ev.reward;
}

/* ---- gratis bonussen (C3 plaatshouders voor vrijwillige beloningsvideo's) ---- */
export const TURBO_SECONDS = 180,
  TURBO_COOLDOWN = 600,
  FREE_UPGRADE_COOLDOWN = 600;
export const turboReady = (G) => Date.now() >= (G.turboReadyAt || 0);
export function startTurbo(G) {
  if (!turboReady(G)) return false;
  G.turboUntil = Date.now() + TURBO_SECONDS * 1000;
  G.turboReadyAt = Date.now() + TURBO_COOLDOWN * 1000;
  bus.emit('turbo');
  return true;
}
export const freeUpgradeReady = (G) => Date.now() >= (G.freeUpgradeAt || 0);
