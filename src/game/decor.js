// Inrichting: decor-catalogus, Sfeer, sets en plaatsingsbonussen (puur rekenwerk, geen 3D).
// Decor staat per zaak in state.layout; gekochte stukken die niet geplaatst zijn liggen in G.inventory.
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import { LAYOUT, SHOP } from '../world/layout.js';
import { groundSfeer } from './ground.js';
import { terraceEffects } from './terrace.js';

// r = straal van het vloeroppervlak (m), sfeer = Sfeer-punten, c = prijs in munten (× locatie), s = prijs in sprinkels
// zone: 'out' = alleen terras, 'both' = terras en binnenzaal. aura: plant (ingang), shade (parasol), music
export const DECOR = [
  { id: 'pot', cat: 'plant', r: 0.32, sfeer: 2, c: 15, aura: 'plant', zone: 'both' },
  { id: 'bloembak', cat: 'plant', r: 0.5, sfeer: 3, c: 40, aura: 'plant', zone: 'both' },
  { id: 'olijfboom', cat: 'plant', r: 0.5, sfeer: 5, c: 120, aura: 'plant', zone: 'both', set: 'gelateria' },
  { id: 'palm', cat: 'plant', r: 0.5, sfeer: 5, s: 15, aura: 'plant', zone: 'out', set: 'strand' },
  { id: 'bloemenkar', cat: 'plant', r: 0.6, sfeer: 6, s: 25, aura: 'plant', zone: 'both', set: 'pastel' },
  { id: 'parasol', cat: 'parasol', r: 0.35, sfeer: 3, c: 60, aura: 'shade', zone: 'out', set: 'gelateria' },
  { id: 'strandparasol', cat: 'parasol', r: 0.35, sfeer: 3, s: 12, aura: 'shade', zone: 'out', set: 'strand' },
  { id: 'pastelparasol', cat: 'parasol', r: 0.35, sfeer: 4, s: 18, aura: 'shade', zone: 'out', set: 'pastel' },
  { id: 'lantaarn', cat: 'licht', r: 0.25, sfeer: 3, c: 50, zone: 'both', set: 'gelateria' },
  { id: 'lichtslinger', cat: 'licht', r: 0.3, sfeer: 4, c: 90, zone: 'both' },
  { id: 'fakkel', cat: 'licht', r: 0.2, sfeer: 3, s: 10, zone: 'out', set: 'strand' },
  { id: 'bistrolamp', cat: 'licht', r: 0.25, sfeer: 4, s: 15, zone: 'both', set: 'pastel' },
  { id: 'bankje', cat: 'zit', r: 0.6, sfeer: 2, c: 45, zone: 'both' },
  { id: 'ligstoel', cat: 'zit', r: 0.6, sfeer: 3, s: 10, zone: 'out', set: 'strand' },
  { id: 'rozebank', cat: 'zit', r: 0.6, sfeer: 4, s: 14, zone: 'both', set: 'pastel' },
  { id: 'stoepbord', cat: 'deco', r: 0.45, sfeer: 1, c: 15, zone: 'out', hidden: true },
  { id: 'krijtbord', cat: 'deco', r: 0.3, sfeer: 2, c: 20, zone: 'both' },
  { id: 'fontein', cat: 'deco', r: 0.8, sfeer: 8, c: 400, zone: 'out' },
  { id: 'vespa', cat: 'deco', r: 0.6, sfeer: 5, s: 20, zone: 'out', set: 'gelateria' },
  { id: 'surfplank', cat: 'deco', r: 0.3, sfeer: 3, s: 8, zone: 'out', set: 'strand' },
  { id: 'macarons', cat: 'deco', r: 0.3, sfeer: 4, s: 12, zone: 'both', set: 'pastel' },
  { id: 'speaker', cat: 'muziek', r: 0.25, sfeer: 2, c: 60, aura: 'music', zone: 'both' },
  { id: 'jukebox', cat: 'muziek', r: 0.4, sfeer: 5, c: 250, aura: 'music', zone: 'both' },
  // wanddecoratie (hangt aan de binnenmuren, zie wall.js)
  { id: 'lijst', cat: 'wand', wall: true, r: 0.3, sfeer: 2, c: 30, zone: 'wall' },
  { id: 'poster', cat: 'wand', wall: true, r: 0.3, sfeer: 2, c: 25, zone: 'wall' },
  { id: 'klok', cat: 'wand', wall: true, r: 0.3, sfeer: 3, c: 60, zone: 'wall' },
  { id: 'wandlamp', cat: 'wand', wall: true, r: 0.3, sfeer: 3, c: 45, zone: 'wall' },
  { id: 'hangplant', cat: 'wand', wall: true, r: 0.3, sfeer: 3, c: 50, zone: 'wall' },
  { id: 'wandplank', cat: 'wand', wall: true, r: 0.3, sfeer: 3, c: 70, zone: 'wall' },
  { id: 'vlaggetjes', cat: 'wand', wall: true, r: 0.3, sfeer: 2, c: 35, zone: 'wall' },
  { id: 'spiegel', cat: 'wand', wall: true, r: 0.3, sfeer: 4, s: 10, zone: 'wall', set: 'gelateria' },
  { id: 'neon', cat: 'wand', wall: true, r: 0.3, sfeer: 6, s: 20, zone: 'wall', set: 'pastel' },
  { id: 'tulpenbak', cat: 'plant', r: 0.5, sfeer: 6, s: 15, aura: 'plant', zone: 'both', season: 'lente', limited: true },
  { id: 'pompoenen', cat: 'deco', r: 0.45, sfeer: 5, s: 15, zone: 'both', season: 'herfst', limited: true },
  { id: 'kerstboom', cat: 'deco', r: 0.5, sfeer: 7, s: 30, zone: 'both', set: 'winter', season: 'winter', limited: true },
  { id: 'sneeuwpop', cat: 'deco', r: 0.4, sfeer: 4, s: 15, zone: 'out', set: 'winter', season: 'winter', limited: true },
];
export const CATS = ['plant', 'parasol', 'licht', 'zit', 'deco', 'muziek', 'wand', 'tafel'];
export const SETS = {
  gelateria: ['olijfboom', 'parasol', 'lantaarn', 'vespa', 'spiegel'],
  strand: ['palm', 'strandparasol', 'fakkel', 'ligstoel', 'surfplank'],
  pastel: ['bloemenkar', 'pastelparasol', 'bistrolamp', 'rozebank', 'macarons', 'neon'],
  winter: ['kerstboom', 'sneeuwpop'],
};
export const decor = (id) => DECOR.find((d) => d.id === id);
export const decorPrice = (d) => (d.s ? { s: d.s } : { c: Math.round(d.c * CONFIG.mult) });

/* ---------------- zones: waar mag je iets neerzetten ---------------- */
const rect = (x1, x2, z1, z2) => ({ x1, x2, z1, z2 });
export const ZONES = {
  out: [rect(-6.4, 6.4, 2.4, 7.4)], // terras voor de zaak (start)
  in: [rect(6.9, 17.5, -5.3, 1.75)], // binnenzaal (buurpand)
  // terras vergroten (te koop): verder naar voren, en voor het buurpand (na de binnenzaal)
  tuin: [rect(-6.4, 6.4, 7.4, 11.1), rect(6.8, 17.4, 2.4, 7.4), rect(6.8, 17.4, 7.4, 11.1)],
};
// plekken waar niets mag staan (looproutes, gebouwtjes, bouwplekken)
const BLOCKED = [
  rect(0.8, 6.4, 0.5, 1.8), // de rij binnen, voor de vitrines
  rect(1.2, 3.2, 10.2, 11.8), // stoepbord
  rect(-3.8, -2.6, 9.3, 11.3), // ballonnenboog
  rect(-9.4, -6.6, 2.6, 10.6), // personeelsruimte en kantoor (aanbouwtjes links)
  rect(6.6, 8.4, 0.2, 1.7), // doorgang naar de binnenzaal
  rect(10.6, 13.8, 2.3, 4.5), // bouwplek binnenzaal
];
export function zoneAt(state, x, z) {
  const inR = (r) => x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2;
  if (BLOCKED.some(inR)) return null;
  // looppad naar de deur (en de rij naar buiten): schuift mee met de ingang
  if (Math.abs(x - SHOP.door) < 0.8 && z >= 1.8 && z <= 4.9) return null;
  if (ZONES.out.some(inR)) return 'out';
  if (ZONES.in.some(inR)) return state.buildPaid && isHall(state) ? 'in' : null;
  // binnen in je eigen zaak (achter de toonbankzone) mag decor en een tafeltje
  if (x > -6.35 && x < 6.35 && z > -3.5 && z < 1.75) return 'shop';
  const ti = ZONES.tuin.findIndex(inR);
  if (ti >= 0 && state.expansion?.[ti]) return 'out';
  return null;
}
const isHall = (s) => (s.buildPaid?.hall || 0) > 0 && !s.construction?.hall;

/* ---------------- Sfeer ---------------- */
let cache = { rev: -1 };
export function decorEffects(state) {
  const rev = state.layoutRev || 0;
  if (cache.rev === rev && cache.state === state) return cache.v;
  const items = (state.layout || []).map((p) => ({ ...p, d: decor(p.item) })).filter((p) => p.d);
  // wandstukken tellen mee voor Sfeer en sets (geen aura's)
  for (const w of state.wallItems || []) {
    const d = decor(w.item);
    if (d) items.push({ item: w.item, x: 99, z: 99, d });
  }
  const te = terraceEffects(state);
  let sfeer = items.reduce((a, p) => a + p.d.sfeer, 0) + groundSfeer(state) + te.sfeer;
  // sets: 3 stuks +10, alle stuks +25
  const sets = {};
  for (const [k, list] of Object.entries(SETS)) {
    const have = new Set(items.filter((p) => p.d.set === k).map((p) => p.item)).size;
    sets[k] = have;
    if (have >= list.length) sfeer += 25;
    else if (have >= 3) sfeer += 10;
  }
  // parasol boven/naast een tafel = schaduw voor die tafel
  const shaded = new Set();
  for (const p of items.filter((q) => q.d.aura === 'shade'))
    LAYOUT.tables.forEach((t, i) => {
      if (!t.inside && Math.hypot(t.pos.x - p.x, t.pos.z - p.z) < 1.5) shaded.add(i);
    });
  // groen bij de ingang trekt voorbijgangers
  const green = items.filter((p) => p.d.aura === 'plant' && LAYOUT.entry.some((e) => Math.hypot(e.x - p.x, e.z - p.z) < 2.8)).length;
  const music = items.filter((p) => p.d.aura === 'music').length;
  const v = {
    sfeer,
    sets,
    shaded,
    green,
    music,
    customers: 1 + Math.min(0.6, sfeer * 0.006),
    tips: 1 + Math.min(0.5, sfeer * 0.004),
    patience: Math.min(12, sfeer * 0.1) + Math.min(2, music) * 3 + te.patience,
    attract: Math.min(0.15, green * 0.03) + te.attract,
    covered: te.covered,
  };
  cache = { rev, state, v };
  return v;
}
/* ---------------- tuinterras: extra ruimte kopen ---------------- */
export const EXPANSION_COST = [600, 4000, 12000];
export const expansionCount = (state) => (state.expansion || []).filter(Boolean).length;
export const expansionCost = (state) => {
  const i = expansionCount(state);
  return i < EXPANSION_COST.length ? Math.round(EXPANSION_COST[i] * CONFIG.mult) : null;
};
// het eerste vak (terras naar voren) kan altijd; de vakken voor het buurpand pas na de binnenzaal
export const canExpand = (state) => expansionCount(state) === 0 || isHall(state);
export function buyExpansion(state) {
  const c = expansionCost(state);
  if (c == null || !canExpand(state) || state.money < c) return false;
  state.money -= c;
  bus.emit('money', state.money, -c, 'expansion');
  state.expansion = state.expansion || [];
  state.expansion[expansionCount(state)] = true;
  bus.emit('expansion', expansionCount(state));
  touch(state);
  return true;
}
export const SFEER_LEVELS = [0, 10, 30, 60, 100, 160];
export const sfeerLevel = (n) => SFEER_LEVELS.filter((x) => n >= x).length - 1;

/* ---------------- kopen, plaatsen, opbergen ---------------- */
let uid = Date.now() % 100000;
export function buyDecor(state, id) {
  const d = decor(id);
  if (!d) return false;
  const p = decorPrice(d);
  if (p.s) {
    if ((state.G.sprinkles || 0) < p.s) return false;
    state.G.sprinkles -= p.s;
  } else {
    if (state.money < p.c) return false;
    state.money -= p.c;
    bus.emit('money', state.money, -p.c, 'decor');
  }
  addToInventory(state.G, id);
  return true;
}
export function addToInventory(G, id, n = 1) {
  G.inventory = G.inventory || {};
  G.inventory[id] = (G.inventory[id] || 0) + n;
}
export function placeDecor(state, id, x, z, rot = 0) {
  const G = state.G;
  if (!(G.inventory?.[id] > 0)) return null;
  G.inventory[id]--;
  const p = { uid: ++uid, item: id, x, z, rot };
  state.layout = state.layout || [];
  state.layout.push(p);
  touch(state);
  return p;
}
export function storeDecor(state, p) {
  const i = state.layout.indexOf(p);
  if (i < 0) return;
  state.layout.splice(i, 1);
  addToInventory(state.G, p.item);
  touch(state);
}
export function touch(state) {
  state.layoutRev = (state.layoutRev || 0) + 1;
  bus.emit('layout');
}
/** Vrije plek? (zone + niet overlappen met ander decor of tafels) */
export function canPlace(state, item, x, z, ignore = null) {
  const d = item === 'table' ? { r: 1.0, zone: 'both' } : decor(item);
  const zone = zoneAt(state, x, z);
  if (!zone || (d.zone === 'out' && zone !== 'out')) return false;
  for (const p of state.layout || []) {
    if (p === ignore) continue;
    const pd = decor(p.item);
    if (pd && Math.hypot(p.x - x, p.z - z) < (pd.r + d.r) * 0.85) return false;
  }
  for (let i = 0; i < LAYOUT.tables.length; i++) {
    if (ignore === 'table' + i) continue;
    const b = CONFIG.builds.find((q) => q.kind === 'table' && q.table === i);
    if (!b || !((state.buildPaid?.[b.id] || 0) >= b.cost)) continue;
    const t = LAYOUT.tables[i].pos;
    if (Math.hypot(t.x - x, t.z - z) < 1.0 + d.r * 0.8) return false;
  }
  return true;
}

/* ---------------- tafels verplaatsen ---------------- */
export const DEFAULT_TABLE_POS = LAYOUT.tables.map((t) => [t.pos.x, t.pos.z]);
// Tafelposities staan in state.tablePos; we passen LAYOUT ter plekke aan (de simulatie leest dezelfde vectoren).
export function applyTablePositions(state) {
  for (const [i, xz] of Object.entries(state.tablePos || {})) moveTable(+i, xz[0], xz[1]);
}
export function moveTable(i, x, z) {
  const t = LAYOUT.tables[i];
  if (!t) return;
  const dx = x - t.pos.x,
    dz = z - t.pos.z;
  t.pos.x = x;
  t.pos.z = z;
  for (const s of t.seats) (s.x += dx), (s.z += dz);
  const b = CONFIG.builds.find((q) => q.kind === 'table' && q.table === i);
  if (b) b.pos = [x, z];
}

/* ---------------- layouts opslaan (slots) ---------------- */
export function saveSlot(state, n) {
  state.slots = state.slots || [];
  state.slots[n] = { layout: (state.layout || []).map((p) => ({ ...p })), tablePos: { ...(state.tablePos || {}) } };
}
export function loadSlot(state, n) {
  const sl = state.slots?.[n];
  if (!sl) return false;
  for (const p of state.layout || []) addToInventory(state.G, p.item);
  state.layout = [];
  for (const q of sl.layout) if (state.G.inventory?.[q.item] > 0) placeDecor(state, q.item, q.x, q.z, q.rot);
  state.tablePos = { ...sl.tablePos };
  applyTablePositions(state);
  touch(state);
  return true;
}
