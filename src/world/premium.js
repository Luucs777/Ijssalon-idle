// Dure bouwwerken na het grand café: koffiebar in de binnenzaal en de luxe kade (5 stuks op het plein).
// Laag aantal polygonen, gedeelde materialen; elk stuk wordt zichtbaar zodra het gebouwd is.
import * as THREE from 'three';
import { toon, PAL } from './materials.js';
import { M, rbox } from './builders.js';
import { CONFIG } from '../config.js';

const gold = () => toon(0xd8b25a);
const dark = () => toon(0x2f3e55);

function planters() {
  const g = new THREE.Group();
  for (const x of [-0.45, 0.45]) {
    g.add(M(rbox(0.8, 0.45, 0.45, 0.05), toon(0x3e5a4c), x, 0.23, 0));
    g.add(M(new THREE.BoxGeometry(0.84, 0.04, 0.49), gold(), x, 0.46, 0));
    const cols = [0xe9a6a0, 0xf3ece0, 0xb3a7c6, 0xf2c14e];
    for (let k = 0; k < 6; k++) g.add(M(new THREE.SphereGeometry(0.11, 7, 5), toon(k % 2 ? PAL.leaf : cols[k % 4]), x - 0.28 + (k % 3) * 0.28, 0.58 + (k > 2 ? 0.05 : 0), k > 2 ? 0.08 : -0.08));
  }
  return g;
}
function lanterns() {
  const g = new THREE.Group();
  for (const x of [-0.55, 0.55]) {
    g.add(M(new THREE.CylinderGeometry(0.05, 0.07, 2.2, 8), dark(), x, 1.1, 0));
    g.add(M(rbox(0.32, 0.42, 0.32, 0.04), toon(0xfff2c4, { params: { emissive: 0xffc26b, emissiveIntensity: 0.55 } }), x, 2.35, 0));
    g.add(M(new THREE.ConeGeometry(0.26, 0.2, 4), gold(), x, 2.66, 0));
  }
  return g;
}
function lounge() {
  const g = new THREE.Group();
  const cushion = toon(0xe9e2d6);
  g.add(M(rbox(1.5, 0.35, 0.65, 0.08), toon(0x7a4a36), 0, 0.2, 0));
  g.add(M(rbox(1.45, 0.14, 0.6, 0.06), cushion, 0, 0.42, 0.02));
  g.add(M(rbox(1.5, 0.45, 0.16, 0.06), cushion, 0, 0.62, -0.26));
  g.add(M(new THREE.SphereGeometry(0.12, 8, 6), toon(PAL.aardbei), -0.45, 0.55, -0.12));
  g.add(M(new THREE.SphereGeometry(0.12, 8, 6), toon(PAL.mint), 0.45, 0.55, -0.12));
  return g;
}
function fountain() {
  const g = new THREE.Group();
  g.add(M(new THREE.CylinderGeometry(0.75, 0.8, 0.35, 16), toon(0xd9d2c5), 0, 0.18, 0));
  g.add(M(new THREE.CylinderGeometry(0.65, 0.65, 0.04, 16), toon(0x8ec9d6, { outline: false }), 0, 0.34, 0));
  g.add(M(new THREE.CylinderGeometry(0.08, 0.12, 0.7, 8), toon(0xd9d2c5), 0, 0.6, 0));
  g.add(M(new THREE.CylinderGeometry(0.32, 0.18, 0.12, 12), toon(0xd9d2c5), 0, 0.95, 0));
  const spout = M(new THREE.SphereGeometry(0.12, 8, 6), toon(0xbfe6ee, { outline: false }), 0, 1.08, 0);
  spout.userData.spout = true;
  g.add(spout);
  return g;
}
function statue() {
  const g = new THREE.Group();
  g.add(M(rbox(0.7, 0.6, 0.7, 0.05), toon(0xd9d2c5), 0, 0.3, 0));
  const cone = M(new THREE.ConeGeometry(0.28, 0.9, 10), gold(), 0, 1.05, 0);
  cone.rotation.x = Math.PI;
  g.add(cone);
  g.add(M(new THREE.SphereGeometry(0.3, 12, 10), gold(), 0, 1.6, 0));
  g.add(M(new THREE.SphereGeometry(0.26, 12, 10), gold(), 0, 1.95, 0));
  g.add(M(new THREE.SphereGeometry(0.07, 8, 6), toon(0xc0392b), 0, 2.25, 0));
  return g;
}
function deckchairs() {
  const g = new THREE.Group();
  [0xe9a6a0, 0x8fb5c9].forEach((c, i) => {
    const x = i ? 0.5 : -0.5;
    g.add(M(new THREE.BoxGeometry(0.55, 0.05, 1.0), toon(0x9a7a58), x, 0.3, 0.1));
    const seat = M(new THREE.BoxGeometry(0.5, 0.03, 0.9), toon(c), x, 0.36, 0.15);
    seat.rotation.x = -0.15;
    g.add(seat);
    const back = M(new THREE.BoxGeometry(0.5, 0.75, 0.03), toon(c), x, 0.62, -0.38);
    back.rotation.x = -0.45;
    g.add(back);
  });
  return g;
}
function surfboards() {
  const g = new THREE.Group();
  g.add(M(new THREE.BoxGeometry(1.4, 0.08, 0.2), toon(0x9a7a58), 0, 0.9, -0.1));
  [0xf2d27a, 0x8fb5c9, 0xe9a6a0].forEach((c, i) => {
    const b = M(new THREE.CapsuleGeometry(0.17, 1.5, 4, 8), toon(c), -0.45 + i * 0.45, 1.0, 0);
    b.scale.z = 0.25;
    b.rotation.x = -0.2;
    g.add(b);
  });
  return g;
}
function windbreak() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    g.add(M(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), toon(0x9a7a58), -0.75 + i * 0.5, 0.6, 0));
    if (i < 3) g.add(M(new THREE.BoxGeometry(0.5, 0.9, 0.02), toon(i % 2 ? 0xfaf6ee : 0x6d8fb0), -0.5 + i * 0.5, 0.65, 0));
  }
  g.add(M(new THREE.SphereGeometry(0.22, 12, 8), toon(0xe9a6a0), 0.6, 0.22, 0.5));
  return g;
}
function sandcastle() {
  const g = new THREE.Group();
  const sand = toon(0xe2c48c);
  g.add(M(new THREE.BoxGeometry(1.2, 0.35, 1.0), sand, 0, 0.18, 0));
  for (const [x, z] of [[-0.45, -0.35], [0.45, -0.35], [-0.45, 0.35], [0.45, 0.35]]) {
    g.add(M(new THREE.CylinderGeometry(0.18, 0.2, 0.6, 8), sand, x, 0.5, z));
    g.add(M(new THREE.ConeGeometry(0.2, 0.25, 8), sand, x, 0.92, z));
  }
  g.add(M(new THREE.CylinderGeometry(0.25, 0.28, 0.8, 10), sand, 0, 0.6, 0));
  g.add(M(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 4), toon(0x7a5a40), 0, 1.25, 0));
  g.add(M(new THREE.BoxGeometry(0.25, 0.14, 0.01), toon(0xe9a6a0), 0.12, 1.42, 0));
  return g;
}
const MAKERS_CANAL = { lux1: planters, lux2: lanterns, lux3: lounge, lux4: fountain, lux5: statue };
const MAKERS_BEACH = { lux1: deckchairs, lux2: surfboards, lux3: windbreak, lux4: sandcastle, lux5: statue };
const makersFor = () => (CONFIG.loc?.theme === 'beach' ? MAKERS_BEACH : MAKERS_CANAL);

/** Koffiebar voor in de binnenzaal (positie in wereld-coördinaten van de zaal). */
export function buildCoffeeBar() {
  const g = new THREE.Group();
  g.add(M(rbox(1.8, 1.0, 0.6, 0.06), toon(0x5a3a2a), 0, 0.5, 0));
  g.add(M(new THREE.BoxGeometry(1.9, 0.06, 0.7), toon(0xd9d2c5), 0, 1.03, 0));
  // espressomachine
  g.add(M(rbox(0.55, 0.42, 0.35, 0.05), toon(0xc9cdd2), -0.4, 1.27, -0.05));
  g.add(M(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), dark(), -0.5, 1.1, 0.16));
  g.add(M(new THREE.SphereGeometry(0.08, 8, 6), gold(), -0.4, 1.52, -0.05));
  // kopjes
  for (let k = 0; k < 3; k++) g.add(M(new THREE.CylinderGeometry(0.06, 0.045, 0.08, 8), toon(PAL.white), 0.25 + k * 0.18, 1.1, 0.1));
  // krijtbord
  g.add(M(new THREE.BoxGeometry(1.2, 0.7, 0.05), toon(0x2b2b2b), 0, 2.1, -0.32));
  g.add(M(new THREE.BoxGeometry(1.3, 0.06, 0.07), toon(0x7a4a36), 0, 2.46, -0.32));
  g.userData.steamAt = new THREE.Vector3(-0.4, 1.6, 0.1);
  return g;
}

export function createPremium({ scene, state, isBuilt }) {
  const items = {};
  const MAKERS = makersFor();
  for (const b of CONFIG.builds.filter((b) => b.kind === 'premium' && MAKERS[b.id])) {
    const g = MAKERS[b.id]();
    g.position.set(b.pos[0], 0, b.pos[1]);
    g.traverse((o) => o.isMesh && (o.castShadow = true));
    g.visible = isBuilt(b.id);
    scene.add(g);
    items[b.id] = g;
  }
  let t = 0;
  return {
    items,
    show(id) {
      const g = items[id];
      if (!g) return null;
      g.visible = true;
      return g;
    },
    update(dt) {
      t += dt;
      const f = items.lux4;
      if (f?.visible) f.traverse((o) => o.userData.spout && (o.scale.y = 1 + Math.sin(t * 6) * 0.25));
    },
  };
  void state;
}
