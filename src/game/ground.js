// Grond leggen (gras, tegels, hout, grind) per vak van 1 m, en obstakels (bomen, struiken, kratten) weghalen.
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';

export const GROUNDS = [
  { id: 'klinker', cost: 0, sfeer: 0, color: null }, // standaard: weghalen = terug naar klinkers
  { id: 'gras', cost: 0.6, sfeer: 0.3, color: 0x8fc27a },
  { id: 'tegels', cost: 0.8, sfeer: 0.15, color: 0xd9d4cc },
  { id: 'hout', cost: 1.2, sfeer: 0.3, color: 0xb08a5c },
  { id: 'grind', cost: 0.4, sfeer: 0.1, color: 0xcfc3ad },
];
export const groundDef = (id) => GROUNDS.find((g) => g.id === id);
export const groundCost = (id) => Math.round((groundDef(id)?.cost || 0) * CONFIG.mult * 100) / 100;
export const cellKey = (x, z) => `${Math.floor(x)},${Math.floor(z)}`;

/** Een vak verven. allowed(x, z) bepaalt of het hier mag (zone). Geeft true als er iets veranderde. */
export function paintCell(s, x, z, id, spend) {
  const k = cellKey(x, z);
  s.ground = s.ground || {};
  const cur = s.ground[k] || 'klinker';
  if (cur === id) return false;
  const c = groundCost(id);
  if (c > 0 && !spend(s, c)) return null;
  if (id === 'klinker') delete s.ground[k];
  else s.ground[k] = id;
  s.layoutRev = (s.layoutRev || 0) + 1;
  bus.emit('ground', k, id);
  return true;
}
export function groundSfeer(s) {
  let n = 0;
  for (const id of Object.values(s.ground || {})) n += groundDef(id)?.sfeer || 0;
  return Math.round(n);
}

/* ---------------- obstakels ---------------- */
export const OBSTACLES = [
  { id: 'boom1', kind: 'tree', x: -4.6, z: 9.4, r: 0.7, cost: 20 },
  { id: 'struik1', kind: 'bush', x: 4.6, z: 9.2, r: 0.55, cost: 6 },
  { id: 'kratten', kind: 'crates', x: 0.9, z: 8.6, r: 0.6, cost: 8 },
  { id: 'boom2', kind: 'tree', x: 9.4, z: 5.4, r: 0.7, cost: 30 },
  { id: 'steen', kind: 'rock', x: 15.2, z: 8.8, r: 0.6, cost: 12 },
  { id: 'boom3', kind: 'tree', x: 15.6, z: 4.4, r: 0.7, cost: 30 },
];
export const obstacleCost = (o) => Math.round(o.cost * CONFIG.mult * 100) / 100;
export const activeObstacles = (s) => OBSTACLES.filter((o) => !s.removed?.[o.id]);
export function removeObstacle(s, id, spend) {
  const o = OBSTACLES.find((q) => q.id === id);
  if (!o || s.removed?.[id]) return false;
  if (!spend(s, obstacleCost(o))) return false;
  s.removed = s.removed || {};
  s.removed[id] = true;
  s.layoutRev = (s.layoutRev || 0) + 1;
  bus.emit('obstacleRemoved', id);
  bus.emit('layout');
  return true;
}
