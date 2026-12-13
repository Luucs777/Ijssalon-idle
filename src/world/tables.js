// Tafelmodellen om uit te kiezen: standaard (terras of binnen), bistro, picknicktafel en lounge.
// Elk model heeft twee zitplekken links en rechts (zelfde plekken als de simulatie gebruikt).
import * as THREE from 'three';
import { PAL, toon } from './materials.js';
import { M, rbox, buildTerraceTable } from './builders.js';
import { buildIndoorTable } from './hall.js';

export const TABLE_MODELS = [
  { id: 'standaard', cost: 0, sit: 0, tip: 0 },
  { id: 'bistro', cost: 40, sit: 0.2, tip: 0.15 },
  { id: 'picknick', cost: 70, sit: 0.35, tip: 0.1 },
  { id: 'lounge', cost: 160, sit: 0.4, tip: 0.35 },
];

const legs = (g, mat, pts, h, r = 0.03) => pts.forEach(([x, z]) => g.add(M(new THREE.CylinderGeometry(r, r, h, 6), mat, x, h / 2, z)));

/** Bouwt het model rond (0,0); seats zijn relatieve stoelposities. */
export function buildTableModel(id, seats, inside = false) {
  if (id === 'standaard' || !id) return inside ? buildIndoorTable({ pos: new THREE.Vector3(), seats }) : buildTerraceTable({ pos: new THREE.Vector3(), seats });
  const g = new THREE.Group();
  if (id === 'bistro') {
    const iron = toon(0x2e2e33);
    g.add(M(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20), toon(0xf3f0ea), 0, 0.76, 0));
    g.add(M(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), iron, 0, 0.38, 0));
    g.add(M(new THREE.CylinderGeometry(0.26, 0.28, 0.04, 14), iron, 0, 0.02, 0));
    g.add(M(new THREE.CylinderGeometry(0.06, 0.05, 0.16, 8), toon(0xdff4ff), 0.1, 0.87, 0));
    for (const s of seats) {
      const ch = new THREE.Group();
      ch.position.set(s.x, 0, s.z);
      const side = Math.sign(s.x) || 1;
      const wood = toon(0x7a4f35);
      ch.add(M(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 14), wood, 0, 0.48, 0));
      legs(ch, iron, [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]], 0.46, 0.02);
      const back = M(new THREE.TorusGeometry(0.17, 0.025, 6, 12, Math.PI), iron, side * 0.2, 0.78, 0);
      back.rotation.y = Math.PI / 2;
      ch.add(back);
      ch.children.forEach((c) => (c.userData.chair = true));
      g.add(ch);
    }
  } else if (id === 'picknick') {
    const wood = toon(0xb08a5c);
    const dark = toon(0x8a6a48);
    g.add(M(rbox(0.9, 0.07, 1.5, 0.03), wood, 0, 0.74, 0));
    for (const z of [-0.55, 0.55]) {
      const a = M(new THREE.BoxGeometry(0.06, 0.8, 0.06), dark, 0, 0.38, z);
      a.rotation.z = 0.5;
      g.add(a);
      const b = M(new THREE.BoxGeometry(0.06, 0.8, 0.06), dark, 0, 0.38, z);
      b.rotation.z = -0.5;
      g.add(b);
    }
    for (const s of seats) {
      const bench = M(rbox(0.3, 0.06, 1.5, 0.02), wood, s.x, 0.45, 0);
      bench.userData.chair = true;
      g.add(bench);
    }
  } else if (id === 'lounge') {
    const velvet = toon(0x2f3e55);
    const gold = toon(0xd6a548);
    g.add(M(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 20), toon(0xf3f0ea), 0, 0.48, 0));
    g.add(M(new THREE.TorusGeometry(0.4, 0.02, 6, 24), gold, 0, 0.5, 0)).rotation.x = Math.PI / 2;
    g.add(M(new THREE.CylinderGeometry(0.05, 0.12, 0.46, 10), gold, 0, 0.23, 0));
    g.add(M(new THREE.CylinderGeometry(0.06, 0.08, 0.2, 10), toon(0xf2c14e, { params: { emissive: 0xffc26b, emissiveIntensity: 0.5 } }), 0.12, 0.62, 0));
    for (const s of seats) {
      const side = Math.sign(s.x) || 1;
      const ch = new THREE.Group();
      ch.position.set(s.x, 0, s.z);
      ch.add(M(rbox(0.6, 0.32, 0.6, 0.14), velvet, 0, 0.3, 0));
      ch.add(M(rbox(0.16, 0.5, 0.62, 0.08), velvet, side * 0.24, 0.62, 0));
      for (const z of [-0.27, 0.27]) ch.add(M(rbox(0.5, 0.18, 0.1, 0.05), velvet, 0, 0.5, z));
      ch.children.forEach((c) => (c.userData.chair = true));
      g.add(ch);
    }
  }
  g.traverse((o) => o.isMesh && (o.castShadow = true));
  return g;
}
void PAL;
