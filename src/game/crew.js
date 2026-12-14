// De mensen achter de klussen (design-plan §5):
//  • Ambachtslui uit de buurt (Joop, Fatima, Kees, …) doen bouw- en upgradeklussen: één klus per persoon tegelijk.
//  • Bakfiets-koeriers brengen eerst de spullen voor grote klussen (levering vóór de bouwtijd).
//  • Familie & vrienden helpen één keer per dag gratis (de helft van de resterende tijd eraf).
//  • Versnellen: 1 Sprinkel per begonnen 5 minuten, of een filmpje (−30 min, opt-in).
// Een klus staat in state.construction[key] = eindtijd; details in state.crewJob[key].
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';

export const CRAFTS = [
  { id: 'joop', trade: 'timmerman', color: 0x8a6448, hat: 'cap' },
  { id: 'fatima', trade: 'schilder', color: 0xe9a6a0, hat: 'bandana' },
  { id: 'kees', trade: 'elektricien', color: 0xf2c14e, hat: 'beanie', unlock: 'verbouw' },
  { id: 'mo', trade: 'tegelzetter', color: 0x7f9f8c, hat: 'bucket', cost: 600 },
  { id: 'lotte', trade: 'stukadoor', color: 0x9b8aa8, hat: 'beret', sprinkles: 60 },
];
export const FAMILY = [
  { id: 'riet', rel: 'oma' },
  { id: 'daan', rel: 'neef' },
  { id: 'ans', rel: 'buurvrouw' },
];

/** Welke ambachtslui werken voor je. */
export function hired(s) {
  const out = [];
  for (const c of CRAFTS) {
    if (!c.unlock && !c.cost && !c.sprinkles) out.push(c.id);
    else if (c.unlock && (s.buildPaid?.[c.unlock] || 0) > 0 && !s.construction?.[c.unlock]) out.push(c.id);
    else if (s.crew?.hired?.[c.id]) out.push(c.id);
  }
  return out;
}
export const craft = (id) => CRAFTS.find((c) => c.id === id);
/** Klussen die nu lopen (met wie ze doet). */
export function runningJobs(s) {
  return Object.keys(s.construction || {}).map((key) => ({ key, ...(s.crewJob?.[key] || {}), until: s.construction[key] }));
}
/** Wie is er vrij? Lange klussen tellen ook als werk. */
export function busyCount(s, longBusy = 0) {
  return Object.keys(s.construction || {}).length + longBusy;
}
export function freeCraft(s, longBusy = 0) {
  const busy = new Set(runningJobs(s).map((j) => j.who));
  const list = hired(s).filter((id) => !busy.has(id));
  if (busyCount(s, longBusy) >= hired(s).length) return null;
  return list[0] ?? null;
}
export function hireCost(c) {
  return c.cost ? { c: Math.round(c.cost * CONFIG.mult * 100) / 100 } : c.sprinkles ? { s: c.sprinkles } : null;
}
export function hireCraft(s, id, spendMoney) {
  const c = craft(id);
  const p = hireCost(c);
  if (!p || hired(s).includes(id)) return false;
  if (p.s) {
    if ((s.G.sprinkles || 0) < p.s) return false;
    s.G.sprinkles -= p.s;
    bus.emit('sprinkles', s.G.sprinkles);
  } else if (!spendMoney(s, p.c)) return false;
  s.crew = s.crew || {};
  s.crew.hired = { ...(s.crew.hired || {}), [id]: 1 };
  bus.emit('crewHired', id);
  return true;
}

/* ---------------- levering door de bakfiets ---------------- */
// grote klussen (≥ 10 minuten) hebben eerst een levering nodig: 15% van de bouwtijd, 30 s tot 45 min
export const deliveryMs = (s, buildMs) => (buildMs < 10 * 60e3 ? 0 : Math.min(45 * 60e3, Math.max(30e3, buildMs * 0.15)) / (1 + 0.25 * (s.crew?.bikes || 0)));

/** Start een klus: geeft false als er niemand vrij is. */
export function startJob(s, key, buildMs, { longBusy = 0, label = key } = {}) {
  const who = freeCraft(s, longBusy);
  if (!who) return false;
  const del = deliveryMs(s, buildMs);
  const now = Date.now();
  s.construction = s.construction || {};
  s.crewJob = s.crewJob || {};
  s.construction[key] = now + del + buildMs;
  s.crewJob[key] = { who, start: now, delivery: del, build: buildMs, label };
  if (s.stats) s.stats.jobs = (s.stats.jobs || 0) + 1;
  bus.emit('construction', key);
  return true;
}
export const jobLeft = (s, key) => Math.max(0, (s.construction?.[key] || 0) - Date.now());
export const jobPhase = (s, key) => {
  const j = s.crewJob?.[key];
  if (!j) return 'build';
  return Date.now() < j.start + j.delivery ? 'delivery' : 'build';
};
export const jobTotal = (s, key) => {
  const j = s.crewJob?.[key];
  return j ? j.delivery + j.build : jobLeft(s, key);
};

/* ---------------- versnellen ---------------- */
// versnellen: 1 sprinkel per begonnen 10 minuten (laatste minuut gratis)
export const skipPrice = (ms) => (ms <= 60e3 ? 0 : Math.ceil(ms / (10 * 60e3)));
export function familyReady(G) {
  const today = new Date().toISOString().slice(0, 10);
  return (G.family?.day || '') !== today;
}
/** Vandaag helpt iemand uit de familie: wie? */
export function familyOfDay() {
  const d = Math.floor(Date.now() / 864e5);
  return FAMILY[d % FAMILY.length];
}
export function useFamily(s, key) {
  if (!familyReady(s.G) || !s.construction?.[key]) return false;
  const left = jobLeft(s, key);
  s.G.family = { day: new Date().toISOString().slice(0, 10) };
  s.construction[key] -= Math.max(left / 2, Math.min(left, 60 * 60e3));
  bus.emit('construction', key);
  return true;
}
export function cutJob(s, key, ms) {
  if (!s.construction?.[key]) return false;
  s.construction[key] -= ms;
  bus.emit('construction', key);
  return true;
}
