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
  spawn: [V(-11.5, 10.2), V(11.5, 10.2)],
  entry: [V(-3.2, 9.9), V(3.2, 9.9)],
  exitVia: [V(-3.3, 9.3), V(3.3, 9.3)],
  exit: [V(-16, 11.5), V(16, 11.5)],
  ownerHome: V(4.15, -1.65),
  workerHomes: [V(-1.5, -1.7), V(1.5, -1.7)],
  door: V(4.4, -3.35),
  tables: [
    { pos: V(-5.2, 4.3), seats: [V(-6.0, 4.3), V(-4.4, 4.3)] },
    { pos: V(5.2, 4.3), seats: [V(4.4, 4.3), V(6.0, 4.3)] },
  ],
};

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
