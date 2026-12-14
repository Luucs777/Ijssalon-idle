// Lange klussen (4 tot 12 uur): start ze 's avonds, morgen staan ze klaar.
// Pure logica; tijd is echte klok (Date.now), dus ze lopen ook door als je weg bent.
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import { hired } from './crew.js';

const H = 3600;
export const LONG = [
  { id: 'vriezer', icon: '❄', kind: 'price', per: 0.1, hours: [4, 8, 12], cost: [300, 25000, 400000] },
  { id: 'koffie', icon: '☕', kind: 'tip', per: 0.15, hours: [4, 8, 12], cost: [500, 35000, 600000] },
  { id: 'lijn', icon: '⚙', kind: 'scoop', per: 0.12, hours: [8, 12, 12], cost: [2500, 120000, 1600000] },
  { id: 'kluis', icon: '🔒', kind: 'offlineCap', per: 2, hours: [4, 8, 12], cost: [400, 30000, 500000] },
  { id: 'nacht', icon: '☾', kind: 'offlineEff', per: 0.05, hours: [6, 8, 12], cost: [1500, 75000, 1000000] },
];
export const longDef = (id) => LONG.find((l) => l.id === id);
export const longLevel = (s, id) => s.long?.[id]?.lvl || 0;
export const longMax = (id) => longDef(id).cost.length;
export const longRunning = (s, id) => (s.long?.[id]?.until || 0) > 0;
// lange klussen worden ook door je ambachtslui gedaan (zie crew.js)
export const builders = (G, s) => (s ? hired(s).length : 2) + (G?.perks?.builder ? 1 : 0);
export const longBusy = (s) => LONG.filter((l) => longRunning(s, l.id)).length;
export const busyBuilders = (s) => longBusy(s) + Object.keys(s.construction || {}).length;
export const longCost = (s, id) => {
  const l = longLevel(s, id);
  return l < longMax(id) ? longDef(id).cost[l] * CONFIG.mult : null;
};
export const longHours = (s, id) => longDef(id).hours[Math.min(longLevel(s, id), longMax(id) - 1)];
export const longLeft = (s, id, now = Date.now()) => Math.max(0, ((s.long?.[id]?.until || 0) - now) / 1000);

/** Bonus van afgeronde klussen, per soort. */
export function longBonus(s, kind) {
  let b = 0;
  for (const l of LONG) if (l.kind === kind) b += longLevel(s, l.id) * l.per;
  return b;
}

export function canStart(s, id) {
  const c = longCost(s, id);
  return c != null && !longRunning(s, id) && busyBuilders(s) < builders(s.G, s) && s.money >= c;
}

/** Start een klus; geld wordt via spend() van de economie afgeschreven. */
export function startLong(s, id, spend, now = Date.now()) {
  if (!canStart(s, id)) return false;
  if (!spend(s, longCost(s, id))) return false;
  s.long = s.long || {};
  s.long[id] = { lvl: longLevel(s, id), until: now + longHours(s, id) * H * 1000, started: now };
  bus.emit('longStart', id);
  return true;
}

/** Klaar zijn? Rond af en geef de lijst terug. */
export function tickLong(s, now = Date.now()) {
  const done = [];
  for (const l of LONG) {
    const j = s.long?.[l.id];
    if (j?.until && now >= j.until) {
      j.lvl = (j.lvl || 0) + 1;
      j.until = 0;
      done.push(l.id);
      bus.emit('longDone', l.id, j.lvl);
    }
  }
  return done;
}

/** Tijd korter maken (beloningsvideo of hagelslag). */
export function speedLong(s, id, seconds) {
  const j = s.long?.[id];
  if (!j?.until) return false;
  j.until -= seconds * 1000;
  return true;
}
export const skipLongCost = (s, id) => Math.max(1, Math.ceil(longLeft(s, id) / 1800)); // 1 ✦ per half uur
export function skipLong(s, id) {
  const c = skipLongCost(s, id);
  if (!longRunning(s, id) || (s.G.sprinkles || 0) < c) return false;
  s.G.sprinkles -= c;
  s.long[id].until = Date.now();
  tickLong(s);
  return true;
}
