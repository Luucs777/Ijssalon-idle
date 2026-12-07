// Pure spellogica: geld, prijzen, upgrades, personeel. Geen 3D, geen DOM.
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';

export function createState() {
  const flavors = {};
  for (const f of CONFIG.flavors) flavors[f.id] = { unlocked: f.unlockCost === 0, level: 1 };
  return {
    v: CONFIG.saveVersion,
    money: CONFIG.startMoney,
    earned: 0,
    served: 0,
    flavors,
    workers: 0,
    counterCash: Array.from({ length: CONFIG.counterSpots }, () => 0),
    buildPaid: {},
    muted: false,
    tutorial: 0,
    createdAt: Date.now(),
    savedAt: Date.now(),
  };
}

export const flavorDef = (id) => CONFIG.flavors.find((f) => f.id === id);
export const flavorIndex = (id) => CONFIG.flavors.findIndex((f) => f.id === id);
export const unlockedFlavors = (s) => CONFIG.flavors.filter((f) => s.flavors[f.id].unlocked).map((f) => f.id);

export function priceOf(s, id) {
  const f = flavorDef(id);
  const lvl = s.flavors[id].level;
  return Math.round(f.basePrice * (1 + CONFIG.vitrine.pricePerLevel * (lvl - 1)));
}

export function priceAtLevel(id, lvl) {
  const f = flavorDef(id);
  return Math.round(f.basePrice * (1 + CONFIG.vitrine.pricePerLevel * (lvl - 1)));
}

export function scoopTime(s, id) {
  return scoopTimeAtLevel(s.flavors[id].level);
}
export function scoopTimeAtLevel(lvl) {
  return CONFIG.vitrine.scoopTime * Math.pow(CONFIG.vitrine.scoopTimeFactor, lvl - 1);
}

export function upgradeCost(s, id) {
  const f = flavorDef(id);
  return Math.round(f.upgradeBase * Math.pow(CONFIG.vitrine.upgradeGrowth, s.flavors[id].level - 1));
}

export const isMaxLevel = (s, id) => s.flavors[id].level >= CONFIG.vitrine.maxLevel;

export function spend(s, amount) {
  if (s.money < amount) return false;
  s.money -= amount;
  bus.emit('money', s.money, -amount);
  return true;
}

/* ---- bouwplekken (geld storten tot het object klaar is) ---- */
export const buildDef = (id) => CONFIG.builds.find((b) => b.id === id);
export const buildForFlavor = (fid) => CONFIG.builds.find((b) => b.kind === 'flavor' && b.flavor === fid);
export const buildPaid = (s, id) => s.buildPaid[id] || 0;
export const isBuilt = (s, id) => buildPaid(s, id) >= buildDef(id).cost;
export const buildAvailable = (s, b) => !isBuilt(s, b.id) && (!b.after || isBuilt(s, b.after));
export function tableBuilt(s, i) {
  const b = CONFIG.builds.find((x) => x.kind === 'table' && x.table === i);
  return !b || isBuilt(s, b.id);
}

/** Stort maximaal `amount` op een bouwplek. Geeft terug hoeveel er echt gestort is. */
export function payBuild(s, id, amount) {
  const b = buildDef(id);
  const left = b.cost - buildPaid(s, id);
  const a = Math.min(amount, left, s.money);
  if (a <= 0) return 0;
  s.money -= a;
  s.buildPaid[id] = buildPaid(s, id) + a;
  bus.emit('money', s.money, -a, 'build');
  if (s.buildPaid[id] >= b.cost - 1e-6) {
    s.buildPaid[id] = b.cost;
    if (b.kind === 'flavor') {
      s.flavors[b.flavor].unlocked = true;
      bus.emit('unlock', b.flavor);
    }
    bus.emit('built', b.id);
  }
  return a;
}

export function earn(s, amount) {
  s.money += amount;
  s.earned += amount;
  bus.emit('money', s.money, amount);
}

export function upgradeFlavor(s, id) {
  if (!s.flavors[id].unlocked || isMaxLevel(s, id)) return false;
  if (!spend(s, upgradeCost(s, id))) return false;
  s.flavors[id].level++;
  bus.emit('upgrade', id, s.flavors[id].level);
  return true;
}

export function unlockFlavor(s, id) {
  if (s.flavors[id].unlocked) return false;
  if (!spend(s, flavorDef(id).unlockCost)) return false;
  s.flavors[id].unlocked = true;
  bus.emit('unlock', id);
  return true;
}

export const maxWorkers = () => CONFIG.staff.hireCosts.length;
export const hireCost = (s) => CONFIG.staff.hireCosts[s.workers] ?? null;

export function hireWorker(s) {
  const cost = hireCost(s);
  if (cost == null || !spend(s, cost)) return false;
  s.workers++;
  bus.emit('hire', s.workers);
  return true;
}

export function addCounterCash(s, spot, amount) {
  s.counterCash[spot] += amount;
  s.served++;
  bus.emit('counterCash', spot, s.counterCash[spot], amount);
}

export function collectCounterCash(s, spot) {
  const amount = s.counterCash[spot];
  if (amount <= 0) return 0;
  s.counterCash[spot] = 0;
  bus.emit('counterCash', spot, 0, -amount);
  earn(s, amount);
  return amount;
}

export function setTutorial(s, step) {
  if (step <= s.tutorial) return;
  s.tutorial = step;
  bus.emit('tutorial', step);
}
