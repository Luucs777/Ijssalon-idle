// Waar alles staat op het Dorpsplein (x = links/rechts, z = naar de camera toe).
import * as THREE from 'three';

const V = (x, z) => new THREE.Vector3(x, 0, z);

export const VITRINE_X = [-3, 0, 3];
export const VITRINE_Z = -2.95;
export const COUNTER_Z = -0.5;

export const LAYOUT = {
  // klantplekken aan de toonbank
  spots: VITRINE_X.map((x) => ({
    stand: V(x, 0.62), // waar de klant staat
    staff: V(x, -1.25), // waar het personeel afgeeft
    mat: new THREE.Vector3(x + 0.62, 1.09, COUNTER_Z + 0.08), // waar het geld komt
  })),
  scoop: VITRINE_X.map((x) => V(x, -2.15)),
  queue: Array.from({ length: 7 }, (_, i) => V(0, 2.35 + i * 0.82)),
  spawn: [V(-13, 12.4), V(13, 12.4)],
  entry: [V(-3.2, 9.9), V(3.2, 9.9)],
  exitVia: [V(-3.3, 9.3), V(3.3, 9.3)],
  exit: [V(-22, 12.5), V(22, 12.5)],
  ownerHome: V(3.4, -1.65),
  cashierSpot: V(4.6, -1.7),
  workerHomes: [V(-1.5, -1.7), V(1.5, -1.7), V(-4.3, -1.6), V(0, -1.55)],
  staffDoor: V(-5.45, 8.7),
  door: V(4.4, -3.35),
  tables: [
    { pos: V(-5.2, 4.3), seats: [V(-6.0, 4.3), V(-4.4, 4.3)] },
    { pos: V(5.2, 4.3), seats: [V(4.4, 4.3), V(6.0, 4.3)] },
  ],
};

// Route voor lopen: tussen binnen (achter de toonbank) en het plein via de opening naast de toonbank.
const inShop = (p) => p.z < -0.98 && Math.abs(p.x) < 5.15;
export function route(from, to) {
  const fin = inShop(from),
    tin = inShop(to);
  if (fin === tin) return [to.clone()];
  const out = fin ? to : from;
  const side = Math.sign(out.x || 1);
  const a = V(side * 5.35, -1.3),
    b = V(side * 5.35, 0.35);
  return fin ? [a, b, to.clone()] : [b, a, to.clone()];
}

// Waar het eigen poppetje niet doorheen kan (rechthoeken: x1,x2,z1,z2; cirkels: x,z,r).
export const WALK_BOUNDS = { x1: -8.6, x2: 8.6, z1: -3.45, z2: 11.3 };
export const OBSTACLE_BOXES = [
  [-4.98, 4.98, -0.98, -0.02], // toonbank
  ...VITRINE_X.map((x) => [x - 1.08, x + 1.08, -3.6, -2.42]), // vitrines
  [5.18, 5.62, -3.9, -1.72], // zijmuurtjes
  [-5.62, -5.18, -3.9, -1.72],
  [7.0, 8.2, 1.3, 1.9], // plantenbakken
  [-8.2, -7.0, 1.3, 1.9],
];
export const OBSTACLE_BOXES_EXTRA = [
  [7.75, 8.45, 3.5, 5.1], // bankjes
  [-8.45, -7.75, 3.5, 5.1],
];
export const OBSTACLE_CIRCLES = [
  [7.2, 7.6, 0.35], // lantaarns
  [-7.2, 7.6, 0.35],
];

// punten die de camera standaard in beeld houdt (grond-hoeken + bord met Bolle)
export const VIEW_POINTS = [
  new THREE.Vector3(-5.7, 0, -4.1),
  new THREE.Vector3(5.7, 0, -4.1),
  new THREE.Vector3(-5.9, 0, 8.4),
  new THREE.Vector3(5.9, 0, 8.4),
  new THREE.Vector3(0, 6.6, -3.9),
  new THREE.Vector3(-5.6, 3.8, -3.9),
  new THREE.Vector3(5.6, 3.8, -3.9),
];
export const VIEW_CENTER = new THREE.Vector3(0, 0.6, 2.4);

// vaste schermen: de zaak met terras, en de straat ervoor
export const VIEWS = {
  shop: { points: VIEW_POINTS, center: VIEW_CENTER },
  street: {
    points: [new THREE.Vector3(-7.5, 0, 5.5), new THREE.Vector3(7.5, 0, 5.5), new THREE.Vector3(-7.5, 0, 18.5), new THREE.Vector3(7.5, 0, 18.5)],
    center: new THREE.Vector3(0, 0.5, 12),
    elev: (aspect) => Math.min(40, 27 + (aspect - 0.45) * 12),
  },
};
