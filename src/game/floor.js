// Vrije plattegrond: waar vitrines, toonbanken en tafels staan, het looprooster en de looproutes (A*).
// De simulatie leest dezelfde LAYOUT-vectoren; verplaatsen past die vectoren ter plekke aan.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import { LAYOUT, VITRINE_X, VITRINE_Z, COUNTER_Z, CNT_X, SHOP as SHOPDEF, LINE_Z, HATCH } from '../world/layout.js';
import { DECOR, decor, zoneAt } from './decor.js';
import { activeObstacles } from './ground.js';

/* ---------------- maten van de objecten ---------------- */
// Elk object is een paar cirkels (voor botsen en het rooster). Lokale x/z, vóór draaien.
export const SHAPES = {
  cnt: { circles: [[-0.4, 0, 0.5], [0.4, 0, 0.5]], ring: 1.2 },
  vit: { circles: [[-0.5, 0, 0.58], [0.5, 0, 0.58]], ring: 1.3 },
  table: { circles: [[0, 0, 0.55]], ring: 1.15 },
};
export const MAX_COUNTERS = 2; // twee kassa's op de toonbanklijn (de tweede na het vergroten)
const rotXZ = (x, z, r) => [x * Math.cos(r) + z * Math.sin(r), -x * Math.sin(r) + z * Math.cos(r)];

/* ---------------- standaardplekken ---------------- */
export const DEFAULT_CNT = CNT_X.map((x) => [x, COUNTER_Z, 0]);
export const DEFAULT_VIT = VITRINE_X.map((x) => [x, VITRINE_Z, 0]);
// nieuwe spelers: één toonbank (kassa) met één vitrine ernaast, vooraan bij de ingang
export const START_CNT = DEFAULT_CNT;
export const START_VIT = DEFAULT_VIT;

export const counterCount = (s) => Math.min(MAX_COUNTERS, s.counters ?? MAX_COUNTERS);
export const counterPos = (s, i) => s.floorPos?.cnt?.[i] ?? DEFAULT_CNT[i];
export const vitrinePos = (s, i) => s.floorPos?.vit?.[i] ?? DEFAULT_VIT[i];

/** Klantplek, personeelsplek en geldmatje afleiden uit de plek van een toonbankdeel. */
export function applyCounter(i, x, z, rot = 0) {
  const sp = LAYOUT.spots[i];
  if (!sp) return;
  const at = (lx, lz) => {
    const [dx, dz] = rotXZ(lx, lz, rot);
    return [x + dx, z + dz];
  };
  const [sx, sz] = at(0, 1.12);
  sp.stand.set(sx, 0, sz);
  const [fx, fz] = at(0, -0.75);
  sp.staff.set(fx, 0, fz);
  const [mx, mz] = at(0.42, 0.08);
  sp.mat.set(mx, 1.09, mz);
  sp.rot = rot;
  if (i === 0) LAYOUT.cashierSpot.set(fx, 0, fz);
}
/** Schepplek van het personeel voor een vitrine. */
export function applyVitrine(i, x, z, rot = 0) {
  const p = LAYOUT.scoop[i];
  if (!p) return;
  const [dx, dz] = rotXZ(0, -0.8, rot);
  p.set(x + dx, 0, z + dz);
}
export function applyFloor(s) {
  for (let i = 0; i < LAYOUT.spots.length; i++) applyCounter(i, ...counterPos(s, i));
  for (let i = 0; i < LAYOUT.scoop.length; i++) applyVitrine(i, ...vitrinePos(s, i));
  applyQueue(s);
}

/* ---------------- de zaak: opslag, toonbanklijn ---------------- */
export const roomBig = (s) => built(s, 'verbouw');
/** Linkermuur van de winkelruimte (eerst de tussenmuur van de opslag). */
export const roomX1 = (s) => (roomBig(s) ? SHOPDEF.x1 : SHOPDEF.split);
/** Begin en eind van de toonbanklijn (links is de doorloop voor personeel). */
export const lineX1 = (s) => roomX1(s) + HATCH;
export const lineX2 = () => SHOPDEF.x2 - 0.15;

/** Wachtrij: vanaf de eerste kassa langs de vitrines, en bij drukte buiten bij de deur. */
// buiten de deur: eerst recht naar voren, dan schuin de stoep op (naar de kant met de meeste ruimte)
const outsideQ = () => {
  const d = SHOPDEF.door,
    s = d > 0 ? 1 : -1;
  return [
    [d, 2.85],
    [d, 3.75],
    [d, 4.65],
    [d + s * 0.8, 5.4],
    [d + s * 1.7, 5.8],
    [d + s * 2.6, 6.1],
    [d + s * 3.5, 6.3],
    [d + s * 4.4, 6.5],
    [d + s * 5.3, 6.6],
    [d + s * 6.2, 6.7],
  ];
};
export function applyQueue(s) {
  const head = LAYOUT.spots[0].stand;
  const qz = head.z + 0.25;
  const lo = lineX1(s) + 0.55,
    hi = SHOPDEF.x2 - 0.6;
  const dir = head.x > (lo + hi) / 2 ? -1 : 1;
  const inside = [];
  for (let k = 1; k <= 7; k++) {
    const x = head.x + dir * 1.1 * k; // één voor één, met ruimte ertussen
    if (x < lo || x > hi) break;
    inside.push([x, qz]);
  }
  const pts = [...inside, ...outsideQ()];
  LAYOUT.queue.forEach((v, i) => v.set(pts[i][0], 0, pts[i][1]));
}
export function setCounter(s, i, x, z, rot) {
  s.floorPos = s.floorPos || {};
  s.floorPos.cnt = s.floorPos.cnt || DEFAULT_CNT.map((p, k) => counterPos(s, k));
  s.floorPos.cnt[i] = [x, z, rot];
  applyCounter(i, x, z, rot);
  markDirty();
  bus.emit('floor');
}
export function setVitrine(s, i, x, z, rot) {
  s.floorPos = s.floorPos || {};
  s.floorPos.vit = s.floorPos.vit || DEFAULT_VIT.map((p, k) => vitrinePos(s, k));
  s.floorPos.vit[i] = [x, z, rot];
  applyVitrine(i, x, z, rot);
  markDirty();
  bus.emit('floor');
}

/* ---------------- wat staat er (voor botsen, rooster en bereikbaarheid) ---------------- */
const tableOn = (s, i) => {
  const b = CONFIG.builds.find((x) => x.kind === 'table' && x.table === i);
  return !b || ((s.buildPaid?.[b.id] || 0) >= b.cost && !s.construction?.[b.id]);
};
const flavorOn = (s, i) => !!s.flavors?.[CONFIG.flavors[i]?.id]?.unlocked;
const built = (s, id) => {
  const b = CONFIG.builds.find((x) => x.id === id);
  return !!b && (s.buildPaid?.[id] || 0) >= b.cost && !s.construction?.[id];
};

/** Alle geplaatste objecten als { key, kind, x, z, rot }. */
export function placedObjects(s) {
  const out = [];
  for (let i = 0; i < counterCount(s); i++) {
    const [x, z, rot] = counterPos(s, i);
    out.push({ key: 'cnt' + i, kind: 'cnt', i, x, z, rot });
  }
  for (let i = 0; i < CONFIG.flavors.length; i++) {
    if (!flavorOn(s, i)) continue;
    const [x, z, rot] = vitrinePos(s, i);
    out.push({ key: 'vit' + i, kind: 'vit', i, x, z, rot });
  }
  LAYOUT.tables.forEach((tb, i) => tableOn(s, i) && out.push({ key: 'table' + i, kind: 'table', i, x: tb.pos.x, z: tb.pos.z, rot: 0 }));
  for (const p of s.layout || []) out.push({ key: 'decor' + p.uid, kind: 'decor', p, x: p.x, z: p.z, rot: p.rot || 0, item: p.item });
  for (const o of activeObstacles(s)) out.push({ key: 'obst' + o.id, kind: 'obst', x: o.x, z: o.z, r: o.r, rot: 0 });
  return out;
}
/** Cirkels van een object op een (andere) plek. */
export function circlesOf(o, x = o.x, z = o.z, rot = o.rot || 0) {
  if (o.kind === 'obst') return [[x, z, o.r]];
  if (o.kind === 'decor' || o.item) {
    const d = decor(o.item);
    return [[x, z, (d?.r ?? 0.4) * 0.85]];
  }
  return SHAPES[o.kind].circles.map(([lx, lz, r]) => {
    const [dx, dz] = rotXZ(lx, lz, rot);
    return [x + dx, z + dz, r];
  });
}

/* ---------------- zones voor functionele objecten ---------------- */
// 'front' = de toonbanklijn, 'shop' = de klantzone; de personeelsstrook en de opslag zijn niet vrij te bebouwen
export const FRONT = { x1: SHOPDEF.x1 + 0.25, x2: SHOPDEF.x2 - 0.25, z1: LINE_Z - 0.6, z2: LINE_Z + 0.6 };
const inRect = (r, x, z) => x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2;
export function zoneFor(s, x, z) {
  const x1 = roomX1(s);
  if (x > SHOPDEF.x1 && x < SHOPDEF.x2 && z > SHOPDEF.z1 && z < SHOPDEF.z2) {
    if (x < x1 + 0.2 || x > SHOPDEF.x2 - 0.2 || z > SHOPDEF.z2 - 0.2) return null;
    if (z >= LINE_Z - 0.6 && z <= LINE_Z + 0.6) return x >= lineX1(s) - 0.05 ? 'front' : null;
    // klantzone: de strook voor de toonbank (wachtrij) en het pad naar de deur blijven vrij
    if (z > LINE_Z + 0.6) return z > 0.75 && Math.abs(x - SHOPDEF.door) > 0.85 ? 'shop' : null;
    return null;
  }
  return zoneAt(s, x, z);
}

/* ---------------- looprooster ---------------- */
const CELL = 0.5;
const X0 = -9.5,
  Z0 = -6.5,
  COLS = 62,
  ROWS = 40; // tot x 21.5, z 13.5
const idx = (c, r) => r * COLS + c;
const cellOf = (x, z) => [Math.floor((x - X0) / CELL), Math.floor((z - Z0) / CELL)];
const centerOf = (c, r) => [X0 + (c + 0.5) * CELL, Z0 + (r + 0.5) * CELL];

let grid = null;
let dirty = true;
let stateRef = null;
export const markDirty = () => (dirty = true);
bus.on('layout', markDirty);
bus.on('built', markDirty);
bus.on('expansion', markDirty);
bus.on('obstacleRemoved', markDirty);

// vaste muren: jouw pand (voorgevel met deur, zijmuren, keukenmuurtje), het buurpand/binnenzaal en de buren
function staticBlocked(s, x, z) {
  const S = SHOPDEF,
    H = LAYOUT.hall;
  const hallOn = built(s, 'hall');
  const inBand = (v, c, w = 0.3) => v > c - w && v < c + w; // minstens één rij vakken (vak = 0,5 m)
  // buren links en rechts: hun panden staan tot aan de gevellijn
  if (z < S.z2 + 0.1 && (x < S.x1 - 0.1 || x > H.x2 + 0.1)) return true;
  // binnenzaal (of het lege buurpand)
  if (x > S.x2 + 0.1 && z < S.z2 + 0.1) {
    if (!hallOn) return true;
    if (z < H.z1 + 0.25 || x > H.x2 - 0.25) return true;
    if (inBand(z, H.z2)) return true; // voorgevel (geen deur)
    return false;
  }
  if (z < S.z1 + 0.25) return true; // achterwand
  // achter de werkbank (keuken/magazijn) kom je niet
  if (z < S.kitchenZ + 0.65 && x > S.x1 && x < S.x2) return true;
  // opslag links (tot je de zaak vergroot)
  if (!built(s, 'verbouw') && z < S.z2 + 0.1 && x > S.x1 - 0.1 && x < S.split + 0.3) return true;
  // de toonbanklijn zelf (links een doorloop voor het personeel)
  if (z > LINE_Z - 0.45 && z < LINE_Z + 0.45 && x > lineX1(s) && x < S.x2) return true;
  // zijmuren
  if (z < S.z2 + 0.1 && inBand(x, S.x1)) return true;
  if (z < S.z2 + 0.1 && inBand(x, S.x2)) return !(hallOn && Math.abs(z - H.door.z) < 0.75);
  // voorgevel met deur; binnen een halve meter vrij van de pui (anders steken klanten erdoorheen)
  if (z > S.z2 - 0.55 && z < S.z2 + 0.3 && x > S.x1 && x < S.x2 && Math.abs(x - S.door) > S.doorW / 2 - 0.3) return true;
  // gebouwtjes (personeelsruimte, kantoor)
  for (const id of ['staff', 'office']) {
    const b = CONFIG.builds.find((q) => q.id === id);
    if (b && built(s, id) && Math.abs(x - b.pos[0]) < 1.3 && Math.abs(z - b.pos[1]) < 1.1) return true;
  }
  return false;
}
const gardenGate = () => false;
/** Staat dit punt in een muur van de zaak (voorgevel buiten de deur, zijmuren)? Voor het opzij-duwen van mensen. */
export function inWall(s, x, z) {
  const S = SHOPDEF;
  const front = Math.abs(z - S.z2) < 0.32 && x > S.x1 - 0.2 && x < S.x2 + 0.2 && Math.abs(x - S.door) > S.doorW / 2 - 0.1;
  const side = z < S.z2 + 0.2 && z > S.z1 && (Math.abs(x - S.x1) < 0.3 || (Math.abs(x - S.x2) < 0.3 && !(built(s, 'hall') && Math.abs(z - LAYOUT.hall.door.z) < 0.75)));
  return front || side;
}

function buildGrid(s, extra = null, ignoreKey = null) {
  const g = new Uint8Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const [x, z] = centerOf(c, r);
      if (staticBlocked(s, x, z)) g[idx(c, r)] = 1;
    }
  const stamp = (circles) => {
    for (const [cx, cz, rad] of circles) {
      const rr = rad + 0.12;
      const [c0, r0] = cellOf(cx - rr, cz - rr);
      const [c1, r1] = cellOf(cx + rr, cz + rr);
      for (let r = Math.max(0, r0); r <= Math.min(ROWS - 1, r1); r++)
        for (let c = Math.max(0, c0); c <= Math.min(COLS - 1, c1); c++) {
          const [x, z] = centerOf(c, r);
          if (Math.hypot(x - cx, z - cz) < rr) g[idx(c, r)] = 1;
        }
    }
  };
  for (const o of placedObjects(s)) if (o.key !== ignoreKey) stamp(circlesOf(o));
  if (extra) stamp(extra);
  return g;
}
function getGrid(s) {
  if (dirty || !grid || stateRef !== s) {
    grid = buildGrid(s);
    dirty = false;
    stateRef = s;
  }
  return grid;
}

function nearestFree(g, c, r) {
  if (c >= 0 && r >= 0 && c < COLS && r < ROWS && !g[idx(c, r)]) return [c, r];
  for (let d = 1; d < 6; d++)
    for (let dr = -d; dr <= d; dr++)
      for (let dc = -d; dc <= d; dc++) {
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== d) continue;
        const cc = c + dc,
          rr = r + dr;
        if (cc >= 0 && rr >= 0 && cc < COLS && rr < ROWS && !g[idx(cc, rr)]) return [cc, rr];
      }
  return null;
}

const DIRS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.414],
  [1, -1, 1.414],
  [-1, 1, 1.414],
  [-1, -1, 1.414],
];
function astar(g, a, b) {
  const start = idx(...a),
    goal = idx(...b);
  if (start === goal) return [start];
  const N = COLS * ROWS;
  const gs = new Float32Array(N).fill(Infinity);
  const came = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const open = [start];
  gs[start] = 0;
  const h = (i) => Math.hypot((i % COLS) - b[0], Math.floor(i / COLS) - b[1]);
  const f = new Float32Array(N).fill(Infinity);
  f[start] = h(start);
  let guard = 0;
  while (open.length && guard++ < 6000) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (f[open[k]] < f[open[bi]]) bi = k;
    const cur = open[bi];
    open[bi] = open[open.length - 1];
    open.pop();
    if (cur === goal) {
      const out = [cur];
      let p = cur;
      while (came[p] >= 0) out.push((p = came[p]));
      return out.reverse();
    }
    closed[cur] = 1;
    const cc = cur % COLS,
      cr = Math.floor(cur / COLS);
    for (const [dc, dr, cost] of DIRS) {
      const nc = cc + dc,
        nr = cr + dr;
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
      const ni = idx(nc, nr);
      if (closed[ni] || (g[ni] && ni !== goal)) continue;
      if (dc && dr && (g[idx(cc + dc, cr)] || g[idx(cc, cr + dr)])) continue; // geen hoekjes afsnijden
      const ng = gs[cur] + cost;
      if (ng < gs[ni]) {
        if (gs[ni] === Infinity) open.push(ni);
        gs[ni] = ng;
        f[ni] = ng + h(ni);
        came[ni] = cur;
      }
    }
  }
  return null;
}
// rechte stukken samenvoegen als er niets tussen staat
function lineFree(g, ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az);
  const n = Math.ceil(d / (CELL * 0.4));
  for (let k = 1; k < n; k++) {
    const x = ax + ((bx - ax) * k) / n,
      z = az + ((bz - az) * k) / n;
    for (const [ox, oz] of [
      [0.18, 0],
      [-0.18, 0],
      [0, 0.18],
      [0, -0.18],
    ]) {
      const [c, r] = cellOf(x + ox, z + oz);
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS || g[idx(c, r)]) return false;
    }
  }
  return true;
}

/** Looproute van a naar b (lijst punten, b als laatste). Valt terug op een rechte lijn. */
// noodroute als er geen pad is: nooit dwars door de gevel, altijd via de deur
function viaDoor(from, to) {
  const S = SHOPDEF;
  const inShop = (p) => p.z < S.z2 && p.x > S.x1 && p.x < S.x2;
  if (inShop(from) === inShop(to)) return [to.clone()];
  const out = new THREE.Vector3(S.door, 0, S.z2 + 0.7),
    inn = new THREE.Vector3(S.door, 0, S.z2 - 0.8);
  return inShop(from) ? [inn, out, to.clone()] : [out, inn, to.clone()];
}
export function findPath(s, from, to) {
  const g = getGrid(s);
  const a0 = cellOf(from.x, from.z),
    b0 = cellOf(to.x, to.z);
  const inside = (c) => c[0] >= 0 && c[1] >= 0 && c[0] < COLS && c[1] < ROWS;
  if (!inside(a0) || !inside(b0)) return viaDoor(from, to);
  const a = nearestFree(g, ...a0),
    b = nearestFree(g, ...b0);
  if (!a || !b) return viaDoor(from, to);
  const cells = astar(g, a, b);
  if (!cells) return viaDoor(from, to);
  const pts = cells.map((i) => centerOf(i % COLS, Math.floor(i / COLS)));
  // vereenvoudigen
  const out = [];
  let cx = from.x,
    cz = from.z;
  let k = 0;
  while (k < pts.length) {
    let far = k;
    for (let j = pts.length - 1; j > k; j--)
      if (lineFree(g, cx, cz, pts[j][0], pts[j][1])) {
        far = j;
        break;
      }
    out.push(new THREE.Vector3(pts[far][0], 0, pts[far][1]));
    [cx, cz] = pts[far];
    k = far + 1;
  }
  if (out.length) out.pop();
  out.push(to.clone());
  return out;
}

/* ---------------- mag dit hier staan? ---------------- */
function reachableSet(g, start) {
  const seen = new Uint8Array(COLS * ROWS);
  const s0 = nearestFree(g, ...start);
  if (!s0) return seen;
  const q = [idx(...s0)];
  seen[q[0]] = 1;
  while (q.length) {
    const cur = q.pop();
    const cc = cur % COLS,
      cr = Math.floor(cur / COLS);
    for (const [dc, dr] of DIRS.slice(0, 4)) {
      const nc = cc + dc,
        nr = cr + dr;
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
      const ni = idx(nc, nr);
      if (seen[ni] || g[ni]) continue;
      seen[ni] = 1;
      q.push(ni);
    }
  }
  return seen;
}
/** Plekken die bereikbaar moeten blijven (klanten én personeel). */
function mustReach(s) {
  const pts = [LAYOUT.queue[0], LAYOUT.ownerHome];
  for (let i = 0; i < counterCount(s); i++) pts.push(LAYOUT.spots[i].stand, LAYOUT.spots[i].staff);
  for (let i = 0; i < CONFIG.flavors.length; i++) if (flavorOn(s, i)) pts.push(LAYOUT.scoop[i]);
  LAYOUT.tables.forEach((tb, i) => tableOn(s, i) && pts.push(tb.seats[0]));
  return pts;
}

/**
 * Kan object o (of een nieuw object van soort kind/item) op x,z,rot staan?
 * Geeft { ok, why } terug: why = 'zone' | 'overlap' | 'blocks'.
 */
export function checkPlace(s, o, x, z, rot = 0) {
  const kind = o.kind;
  if ((kind === 'cnt' || kind === 'vit') && (Math.abs(z - LINE_Z) > 0.01 || Math.abs(rot) > 0.01)) return { ok: false, why: 'front' };
  if ((kind === 'cnt' || kind === 'vit') && x - (kind === 'cnt' ? 0.85 : 1.0) < lineX1(s) - 0.02) return { ok: false, why: 'front' };
  // de eerste kassa hoort naast de eerste vitrine (daar rekent de klant af)
  if (kind === 'cnt' && o.i === 0 && s.placed?.vit0 !== false) {
    const [vx] = vitrinePos(s, 0);
    if (Math.abs(x - vx) > 3.0) return { ok: false, why: 'nextToVit' };
  }
  const circles = circlesOf(o, x, z, rot);
  // zone
  for (const [cx, cz] of circles) {
    const zn = zoneFor(s, cx, cz);
    if (!zn) return { ok: false, why: 'zone' };
    if (kind === 'decor' && decor(o.item)?.zone === 'out' && zn !== 'out') return { ok: false, why: 'zone' };
    // vitrines en kassa's staan altijd op de toonbanklijn
    if ((kind === 'cnt' || kind === 'vit') && zn !== 'front') return { ok: false, why: 'front' };
    if (kind === 'table' && zn === 'front') return { ok: false, why: 'zone' };
  }
  // overlap met andere objecten
  for (const other of placedObjects(s)) {
    if (other.key === o.key) continue;
    for (const [ax, az, ar] of circles)
      for (const [bx, bz, br] of circlesOf(other)) if (Math.hypot(ax - bx, az - bz) < (ar + br) * 0.92) return { ok: false, why: 'overlap' };
  }
  // functionele plekken mogen niet in een muur staan, en de looproutes moeten heel blijven
  const g = buildGrid(s, circles, o.key);
  // de eigen plekken van het object (alsof het al verplaatst is)
  const pts = mustReach(s).filter((p) => !ownPoint(o, p));
  pts.push(...ownPointsAt(o, x, z, rot));
  const seen = reachableSet(g, cellOf(LAYOUT.entry[0].x, LAYOUT.entry[0].z));
  for (const p of pts) {
    const c = nearestFree(g, ...cellOf(p.x, p.z));
    if (!c || !seen[idx(...c)]) return { ok: false, why: 'blocks' };
  }
  return { ok: true };
}
function ownPoint(o, p) {
  if (o.kind === 'cnt') return p === LAYOUT.spots[o.i]?.stand || p === LAYOUT.spots[o.i]?.staff;
  if (o.kind === 'vit') return p === LAYOUT.scoop[o.i];
  if (o.kind === 'table') return p === LAYOUT.tables[o.i]?.seats[0];
  return false;
}
function ownPointsAt(o, x, z, rot) {
  const V = (lx, lz) => {
    const [dx, dz] = rotXZ(lx, lz, rot);
    return new THREE.Vector3(x + dx, 0, z + dz);
  };
  if (o.kind === 'cnt') return [V(0, 1.12), V(0, -0.75)];
  if (o.kind === 'vit') return [V(0, -0.8)];
  if (o.kind === 'table') return [V(-0.8, 0)];
  return [];
}

/** Eerste vrije plek rond een punt (voor nieuw gekochte objecten). */
export function findSpot(s, o, cx, cz, rot = 0) {
  const snap = (v) => Math.round(v / 0.25) * 0.25;
  for (let r = 0; r < 10; r += 0.5)
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 10) {
      const x = snap(cx + Math.cos(a) * r),
        z = snap(cz + Math.sin(a) * r);
      if (checkPlace(s, o, x, z, rot).ok) return [x, z];
      if (r === 0) break;
    }
  return null;
}

/* ---------------- de ingang verplaatsen ---------------- */
export const DOOR_DEFAULT = 5.5;
export const SHOP_DOOR = () => SHOPDEF.door;
/** Waar de deur mag zitten (in de voorgevel van de winkelruimte, 0,5 m-stapjes). */
export function doorRange(s) {
  return [Math.ceil((roomX1(s) + 1.0) * 2) / 2, Math.floor((SHOPDEF.x2 - 0.95) * 2) / 2];
}
/** Deur uit de save toepassen (bij het opstarten). */
export function applyDoor(s) {
  const [lo, hi] = doorRange(s);
  let x = typeof s.doorX === 'number' ? s.doorX : DOOR_DEFAULT;
  if (x < lo || x > hi) x = DOOR_DEFAULT;
  SHOPDEF.door = x;
  LAYOUT.door.x = x;
}
/** Deur verplaatsen. Decor in het looppad gaat naar de opslag; tafels in de weg of geblokkeerde routes: niet. */
export function setDoor(s, x) {
  const [lo, hi] = doorRange(s);
  if (x < lo || x > hi) return { ok: false, why: 'range' };
  const lane = (o) => circlesOf(o).some(([cx, cz, r]) => Math.abs(cx - x) < 0.8 + r && cz > 0.6 && cz < 5.0);
  const objs = placedObjects(s);
  if (objs.some((o) => (o.kind === 'table' || o.kind === 'obst') && lane(o))) return { ok: false, why: 'table' };
  const old = SHOPDEF.door;
  SHOPDEF.door = x;
  markDirty();
  // bereikbaarheid controleren (met het decor in het pad alvast weg)
  const moved = objs.filter((o) => o.kind === 'decor' && lane(o)).map((o) => o.p);
  const g = buildGrid(s, null, null);
  for (const p of moved) for (const [cx, cz, r] of circlesOf({ kind: 'decor', item: p.item }, p.x, p.z)) unstamp(g, s, cx, cz, r);
  const seen = reachableSet(g, cellOf(LAYOUT.entry[0].x, LAYOUT.entry[0].z));
  const ok = mustReach(s).every((p) => {
    const c = nearestFree(g, ...cellOf(p.x, p.z));
    return c && seen[idx(...c)];
  });
  if (!ok) {
    SHOPDEF.door = old;
    markDirty();
    return { ok: false, why: 'blocks' };
  }
  s.doorX = x;
  LAYOUT.door.x = x;
  applyQueue(s);
  bus.emit('door', x, moved);
  bus.emit('floor');
  return { ok: true, moved };
}
function unstamp(g, s, cx, cz, rad) {
  const rr = rad + 0.12;
  const [c0, r0] = cellOf(cx - rr, cz - rr);
  const [c1, r1] = cellOf(cx + rr, cz + rr);
  for (let r = Math.max(0, r0); r <= Math.min(ROWS - 1, r1); r++)
    for (let c = Math.max(0, c0); c <= Math.min(COLS - 1, c1); c++) {
      const [x, z] = centerOf(c, r);
      if (Math.hypot(x - cx, z - cz) < rr && !staticBlocked(s, x, z)) g[idx(c, r)] = 0;
    }
}

export const _debug = { getGrid, COLS, ROWS, X0, Z0, CELL };
void DECOR;
