// Opslaan in localStorage, met versienummer en migratie.
import { CONFIG } from '../config.js';
import { createState } from './economy.js';

const num = (x) => (Number.isFinite(+x) ? +x : 0);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function loadSave() {
  try {
    const raw = localStorage.getItem(CONFIG.save.key);
    if (!raw) return null;
    return migrate(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeSave(s) {
  try {
    s.savedAt = Date.now();
    localStorage.setItem(CONFIG.save.key, JSON.stringify(s));
  } catch {
    /* opslag niet beschikbaar (privévenster) — spel werkt gewoon door */
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(CONFIG.save.key);
  } catch {
    /* negeren */
  }
}

// Zet een oude save om naar het huidige formaat. Nieuwe versies: voeg hier een stap toe.
function migrate(d) {
  if (!d || typeof d.v !== 'number' || d.v > CONFIG.saveVersion) return null;
  if (d.v === 1) {
    // v2: bouwplekken. Al gekochte smaken tellen als gebouwd.
    d.buildPaid = {};
    for (const b of CONFIG.builds) if (b.kind === 'flavor' && d.flavors?.[b.flavor]?.unlocked) d.buildPaid[b.id] = b.cost;
    d.v = 2;
  }

  const s = createState();
  s.money = num(d.money);
  s.earned = num(d.earned);
  s.served = num(d.served);
  for (const id of Object.keys(s.flavors)) {
    const f = d.flavors?.[id];
    if (!f) continue;
    s.flavors[id].unlocked = s.flavors[id].unlocked || !!f.unlocked;
    s.flavors[id].level = clamp(Math.floor(num(f.level)) || 1, 1, CONFIG.vitrine.maxLevel);
  }
  s.workers = clamp(Math.floor(num(d.workers)), 0, CONFIG.staff.hireCosts.length);
  if (Array.isArray(d.counterCash)) s.counterCash = s.counterCash.map((_, i) => num(d.counterCash[i]));
  for (const b of CONFIG.builds) {
    const paid = num(d.buildPaid?.[b.id]);
    if (paid > 0) s.buildPaid[b.id] = Math.min(paid, b.cost);
  }
  s.muted = !!d.muted;
  s.tutorial = Math.floor(num(d.tutorial));
  s.createdAt = num(d.createdAt) || Date.now();
  s.savedAt = num(d.savedAt) || Date.now();
  return s;
}
