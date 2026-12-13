// Waar alles staat op het Dorpsplein (x = links/rechts, z = naar de camera toe).
import * as THREE from 'three';

const V = (x, z) => new THREE.Vector3(x, 0, z);

// Indeling (v4): jouw zaak is een compleet pand in een rij gevels aan de gracht.
// Voorgevel op z = 2 met de ingang rechts; vitrine en kassa vooraan, keuken achterin.
export const SHOP = { x1: -6.6, x2: 6.6, z1: -5.6, z2: 2.0, door: 5.5, doorW: 1.5, kitchenZ: -3.8, kitchenOpen: 2.0 };
// vooraan één rij: vitrine(s) en kassa('s) naast elkaar, klanten kijken in de vitrine
export const VITRINE_X = [2.6, 4.8, -5.2];
export const VITRINE_Z = -1.0;
export const COUNTER_Z = -1.0;
export const CNT_X = [0.0, -2.6, -2.6];

export const LAYOUT = {
  // klantplekken aan de toonbanken (worden door de vrije plattegrond verplaatst)
  spots: CNT_X.map((x) => ({
    stand: V(x, COUNTER_Z + 1.12),
    staff: V(x, COUNTER_Z - 0.75),
    mat: new THREE.Vector3(x + 0.62, 1.09, COUNTER_Z + 0.08),
  })),
  scoop: VITRINE_X.map((x) => V(x, VITRINE_Z - 0.8)),
  // wachtrij: binnen langs de vitrine, en bij drukte door de deur naar buiten
  queue: [V(1.3, 0.95), V(2.2, 0.95), V(3.1, 0.95), V(4.0, 0.95), V(4.9, 1.0), V(5.5, 1.95), V(5.5, 2.85), V(5.5, 3.75), V(5.5, 4.65)],
  spawn: [V(-13, 12.4), V(13, 12.4)],
  entry: [V(-2.4, 9.9), V(4.6, 9.9)],
  exitVia: [V(-3.3, 9.3), V(3.3, 9.3)],
  exit: [V(-22, 12.5), V(22, 12.5)],
  ownerHome: V(1.3, -2.4),
  cashierSpot: V(-2.6, -2.0),
  workerHomes: [V(-1.3, -2.6), V(3.6, -2.6), V(-4.2, -2.7), V(0.2, -3.2)],
  staffDoor: V(-5.2, -5.0),
  door: V(5.5, 2.0),
  tables: [
    // terras voor de zaak
    { pos: V(-4.4, 3.15), seats: [V(-5.2, 3.15), V(-3.6, 3.15)] }, // buiten bij het raam (start)
    { pos: V(2.4, 4.8), seats: [V(1.6, 4.8), V(3.2, 4.8)] },
    { pos: V(-2.0, 7.0), seats: [V(-2.8, 7.0), V(-1.2, 7.0)] },
    { pos: V(2.2, 7.4), seats: [V(1.4, 7.4), V(3.0, 7.4)] },
    // binnenzaal (het buurpand dat je overneemt)
    ...[
      [9.2, -2.9],
      [12.2, -2.9],
      [15.2, -2.9],
      [9.2, 0.0],
      [12.2, 0.0],
      [15.2, 0.0],
    ].map(([x, z]) => ({ pos: V(x, z), seats: [V(x - 0.8, z), V(x + 0.8, z)], inside: true })),
  ],
  // binnenzaal: het pand rechts naast je zaak, met een doorgang vanuit de winkel
  hall: { x1: 6.6, x2: 17.8, z1: -5.6, z2: 2.0, door: V(6.6, 0.95), doorOut: V(5.7, 0.95), doorIn: V(7.5, 0.95), bar: V(12.2, -4.4), barStaff: V(12.2, -5.05) },
  prep: V(4.6, -3.2), // waar coupes en milkshakes klaargemaakt worden (bij de keuken)
};

// Route voor lopen: achter de toonbank, het plein, en de binnenzaal (via de deur).
const inShop = (p) => p.z < SHOP.z2 && Math.abs(p.x) < SHOP.x2;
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
export const WALK_BOUNDS = { x1: -8.6, x2: 17.6, z1: -5.4, z2: 11.3 };
export const OBSTACLE_BOXES = [];
export const OBSTACLE_BOXES_EXTRA = [];
export const OBSTACLE_CIRCLES = [];

// punten die de camera standaard in beeld houdt (zaak, terras en het bord bovenop de gevel)
export const VIEW_POINTS = [
  new THREE.Vector3(-7.0, 0, -5.8),
  new THREE.Vector3(7.0, 0, -5.8),
  new THREE.Vector3(-7.0, 0, 9.0),
  new THREE.Vector3(7.0, 0, 9.0),
  new THREE.Vector3(0, 4.6, 2.0),
];
export const VIEW_CENTER = new THREE.Vector3(0, 0.6, 1.6);
const HALL_VIEW = [new THREE.Vector3(6.2, 0, -5.8), new THREE.Vector3(18.2, 0, -5.8), new THREE.Vector3(6.2, 0, 4.5), new THREE.Vector3(18.2, 0, 4.5)];

// standaardbeelden (je kunt vrij rondkijken en zoomen)
export const VIEWS = {
  shop: { points: VIEW_POINTS, center: VIEW_CENTER },
  editShop: { points: [new THREE.Vector3(-8.0, 0, -5.8), new THREE.Vector3(8.0, 0, -5.8), new THREE.Vector3(-8.0, 0, 11), new THREE.Vector3(8.0, 0, 11)], center: new THREE.Vector3(0, 0, 2.6), elev: () => 60 },
  editInside: { points: [new THREE.Vector3(6.2, 0, -5.8), new THREE.Vector3(18.2, 0, -5.8), new THREE.Vector3(6.2, 0, 11), new THREE.Vector3(18.2, 0, 11)], center: new THREE.Vector3(12.2, 0, 2.5), elev: () => 60 },
  inside: {
    points: HALL_VIEW,
    center: new THREE.Vector3(12.2, 0.5, -1.4),
    elev: (aspect) => Math.min(64, 56 + (aspect - 0.45) * 12),
  },
};
