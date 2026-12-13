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
  staffDoor: V(-5.0, 9.9),
  door: V(4.4, -3.35),
  tables: [
    // terras
    { pos: V(-5.2, 4.3), seats: [V(-6.0, 4.3), V(-4.4, 4.3)] },
    { pos: V(5.2, 4.3), seats: [V(4.4, 4.3), V(6.0, 4.3)] },
    { pos: V(-2.7, 5.9), seats: [V(-3.5, 5.9), V(-1.9, 5.9)] },
    { pos: V(2.7, 5.9), seats: [V(1.9, 5.9), V(3.5, 5.9)] },
    // binnenzaal
    ...[
      [12.4, 0.4],
      [15.4, 0.4],
      [18.4, 0.4],
      [12.4, 4.6],
      [15.4, 4.6],
      [18.4, 4.6],
    ].map(([x, z]) => ({ pos: V(x, z), seats: [V(x - 0.8, z), V(x + 0.8, z)], inside: true })),
  ],
  // binnenzaal rechts van het plein, met een deur vanaf het terras
  hall: { x1: 9.6, x2: 20.8, z1: -4.2, z2: 7.6, door: V(9.6, 2.6), doorOut: V(8.0, 2.6), doorIn: V(10.6, 2.6), bar: V(15.4, -2.3), barStaff: V(15.4, -2.9) },
  prep: V(-4.4, -1.3), // waar coupes en milkshakes klaargemaakt worden (achter de toonbank)
};

// Route voor lopen: achter de toonbank, het plein, en de binnenzaal (via de deur).
const inShop = (p) => p.z < -0.98 && Math.abs(p.x) < 5.15;
export const inHall = (p) => p.x > LAYOUT.hall.x1 - 0.1;
function shopLeg(from, to) {
  const fin = inShop(from),
    tin = inShop(to);
  if (fin === tin) return [];
  const out = fin ? to : from;
  const side = Math.sign(out.x || 1);
  const a = V(side * 5.35, -1.3),
    b = V(side * 5.35, 0.35);
  return fin ? [a, b] : [b, a];
}
// vrije plattegrond: de wereld zet hier de rooster-router (A*) in
let router = null;
export const setRouter = (f) => (router = f);
export function route(from, to) {
  if (router) return router(from, to);
  const H = LAYOUT.hall;
  const fh = inHall(from),
    th = inHall(to);
  if (fh === th) return [...shopLeg(from, to), to.clone()];
  if (th) return [...shopLeg(from, H.doorOut), H.doorOut.clone(), H.doorIn.clone(), to.clone()];
  return [H.doorIn.clone(), H.doorOut.clone(), ...shopLeg(H.doorOut, to), to.clone()];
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
const HALL_VIEW = [new THREE.Vector3(9.2, 0, -4.6), new THREE.Vector3(21.2, 0, -4.6), new THREE.Vector3(9.2, 0, 8.2), new THREE.Vector3(21.2, 0, 8.2), new THREE.Vector3(15, 3.4, -4.4)];

// vaste schermen: de zaak met terras, en de straat ervoor
export const VIEWS = {
  shop: { points: VIEW_POINTS, center: VIEW_CENTER },
  editShop: { points: [new THREE.Vector3(-8.4, 0, -3.8), new THREE.Vector3(8.4, 0, -3.8), new THREE.Vector3(-8.4, 0, 11), new THREE.Vector3(8.4, 0, 11)], center: new THREE.Vector3(0, 0, 3.6), elev: () => 62 },
  editInside: { points: [new THREE.Vector3(9.4, 0, -4), new THREE.Vector3(21, 0, -4), new THREE.Vector3(9.4, 0, 11.8), new THREE.Vector3(21, 0, 11.8)], center: new THREE.Vector3(15, 0, 3.5), elev: () => 66 },
  inside: {
    points: HALL_VIEW,
    center: new THREE.Vector3(15, 0.5, 1.8),
    elev: (aspect) => Math.min(64, 56 + (aspect - 0.45) * 12),
  },
};
