// Wanddecoratie: lijstjes, klok, neon, wandplanken en lampen aan de binnenmuren.
// Elk stuk hangt aan een muur ('back' = achterwand, 'left' / 'right' = zijmuren) op positie t (meter langs de muur).
import { bus } from '../bus.js';
import { SHOP, LAYOUT } from '../world/layout.js';

// w = breedte langs de muur (m), y = hoogte van het midden
export const WALL_ITEMS = {
  lijst: { w: 0.6, y: 2.1 },
  poster: { w: 0.8, y: 2.1 },
  spiegel: { w: 0.7, y: 2.2 },
  klok: { w: 0.55, y: 2.45 },
  neon: { w: 1.2, y: 2.35, light: true },
  wandplank: { w: 1.1, y: 2.0 },
  hangplant: { w: 0.6, y: 2.5 },
  wandlamp: { w: 0.4, y: 2.25, light: true },
  vlaggetjes: { w: 1.6, y: 2.75 },
};
export const isWallItem = (id) => !!WALL_ITEMS[id];

/** De muren van de winkelruimte nu (de linkermuur schuift mee met de verbouwing). */
export function walls(s) {
  const big = (s.buildPaid?.verbouw || 0) > 0 && !s.construction?.verbouw;
  const x1 = big ? SHOP.x1 : SHOP.split;
  const hall = (s.buildPaid?.hall || 0) > 0 && !s.construction?.hall;
  return {
    // achterwand: boven werkbank/deur; niet waar het menubord hangt
    back: { a: x1 + 0.35, b: SHOP.x2 - 0.35, y: 2.75, block: [[0.8, 4.1]] },
    left: { a: SHOP.kitchenZ + 0.4, b: SHOP.z2 - 0.4, y: 2.1, block: [] },
    right: { a: SHOP.kitchenZ + 0.4, b: SHOP.z2 - 0.4, y: 2.1, block: hall ? [[LAYOUT.hall.door.z - 0.9, LAYOUT.hall.door.z + 0.9]] : [] },
    x1,
  };
}
/** Wereldpositie en draaiing van een plek op een muur. */
export function wallPose(s, wall, t) {
  const W = walls(s);
  if (wall === 'back') return { x: t, z: SHOP.kitchenZ + 0.17, ry: 0 };
  if (wall === 'left') return { x: W.x1 + 0.17, z: t, ry: Math.PI / 2 };
  return { x: SHOP.x2 - 0.17, z: t, ry: -Math.PI / 2 };
}
/** Past een stuk hier? (binnen de muur, niet in een verboden stuk, niet over een ander stuk) */
export function canHang(s, item, wall, t, ignoreUid = null) {
  const d = WALL_ITEMS[item];
  const W = walls(s)[wall];
  if (!d || !W) return false;
  const a = t - d.w / 2,
    b = t + d.w / 2;
  if (a < W.a - 0.01 || b > W.b + 0.01) return false;
  if (W.block.some(([p, q]) => b > p && a < q)) return false;
  for (const o of s.wallItems || []) {
    if (o.uid === ignoreUid || o.wall !== wall) continue;
    const od = WALL_ITEMS[o.item];
    if (!od) continue;
    // stukken op verschillende hoogte mogen boven elkaar
    if (Math.abs(od.y - d.y) > 0.6) continue;
    if (b > o.t - od.w / 2 + 0.02 && a < o.t + od.w / 2 - 0.02) return false;
  }
  return true;
}
/** Dichtstbijzijnde passende plek op deze muur rond t (of null). */
export function nearestFit(s, item, wall, t, ignoreUid = null) {
  for (let d = 0; d <= 1.5; d += 0.25)
    for (const sgn of d ? [1, -1] : [1]) {
      const tt = Math.round((t + sgn * d) * 4) / 4;
      if (canHang(s, item, wall, tt, ignoreUid)) return tt;
    }
  return null;
}
/** Eerste vrije plek (voor een net gekocht stuk). */
export function findHang(s, item) {
  const W = walls(s);
  for (const wall of ['back', 'left', 'right'])
    for (let t = W[wall].b - 0.4; t >= W[wall].a; t -= 0.25) {
      const tt = Math.round(t * 4) / 4;
      if (canHang(s, item, wall, tt)) return { wall, t: tt };
    }
  return null;
}
let uidN = Date.now() % 100000;
export function hang(s, item, wall, t) {
  s.wallItems = s.wallItems || [];
  const o = { uid: 'w' + uidN++, item, wall, t };
  s.wallItems.push(o);
  touchWall(s);
  return o;
}
export function moveHang(s, o, wall, t) {
  o.wall = wall;
  o.t = t;
  touchWall(s);
}
export function unhang(s, o) {
  s.wallItems = (s.wallItems || []).filter((q) => q !== o);
  touchWall(s);
}
/** Na de verbouwing: stukken die niet meer passen schuiven op of gaan naar de opslag. */
export function fixWalls(s, toInventory) {
  for (const o of [...(s.wallItems || [])]) {
    if (canHang(s, o.item, o.wall, o.t, o.uid)) continue;
    unhang(s, o);
    const spot = findHang(s, o.item);
    if (spot) hang(s, o.item, spot.wall, spot.t);
    else toInventory(o.item);
  }
}
export function touchWall(s) {
  s.layoutRev = (s.layoutRev || 0) + 1;
  bus.emit('wall');
  bus.emit('layout');
}
