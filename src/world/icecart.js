// De ijscokar: groeit mee met je zaak. Eigen ontwerp, laag aantal polygonen, gedeelde materialen.
//  0 = duwkar met parasolletje
//  1 = Hollandse bakfiets met mini-vitrine, gestreepte parasol en een reuzenhoorntje met wiebelend bolletje
//  2 = bakfiets deluxe: stapel bolletjes met hagelslag op het hoorntje, extra lampjes
//  3 = ijsbootje op de gracht (na het grand café)
import * as THREE from 'three';
import { toon, PAL } from './materials.js';
import { M, rbox } from './builders.js';
import { boardTexture } from './sprites.js';

const SPOKES = [0xe9a6a0, 0xa7bf9c, 0xf2c14e, 0xb3a7c6];

function wheel(r, color) {
  const g = new THREE.Group();
  g.add(M(new THREE.TorusGeometry(r, r * 0.12, 6, 18), toon(0x2f2a26)));
  g.add(M(new THREE.CylinderGeometry(r * 0.15, r * 0.15, 0.08, 8).rotateX(Math.PI / 2), toon(color)));
  for (let k = 0; k < 6; k++) {
    const sp = M(new THREE.BoxGeometry(0.025, r * 1.9, 0.02), toon(SPOKES[k % SPOKES.length]));
    sp.rotation.z = (k * Math.PI) / 6;
    g.add(sp);
  }
  g.userData.spin = r;
  return g;
}

function parasol(color, r = 0.75) {
  const g = new THREE.Group();
  g.add(M(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6), toon(0xf5eee3), 0, 0.65, 0));
  const n = 8;
  for (let k = 0; k < n; k++) {
    const seg = M(new THREE.ConeGeometry(r, 0.35, n, 1, true, (k / n) * Math.PI * 2, (Math.PI * 2) / n), toon(k % 2 ? 0xf5eee3 : color));
    seg.position.y = 1.4;
    g.add(seg);
  }
  g.add(M(new THREE.SphereGeometry(0.05, 6, 5), toon(PAL.aardbei), 0, 1.6, 0));
  return g;
}

function vitrine(color, scoops) {
  const g = new THREE.Group();
  g.add(M(rbox(0.9, 0.35, 0.6, 0.05), toon(color), 0, 0.17, 0));
  const glass = M(new THREE.BoxGeometry(0.86, 0.32, 0.56), new THREE.MeshToonMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.45 }), 0, 0.5, 0);
  g.add(glass);
  const cols = [0xe9a6a0, 0xf3ece0, 0xa7bf9c, 0x7a4a36, 0xf2c14e];
  for (let k = 0; k < scoops; k++) g.add(M(new THREE.SphereGeometry(0.1, 8, 6), toon(cols[k % cols.length]), -0.3 + (k % 4) * 0.2, 0.42, k < 4 ? -0.08 : 0.12));
  return g;
}

/** Reuzenhoorntje met bolletje(s); het bovenste bolletje wiebelt (userData.wobble). */
function bigCone(stack) {
  const g = new THREE.Group();
  const cone = M(new THREE.ConeGeometry(0.28, 0.75, 10), toon(PAL.wafel), 0, 0.38, 0);
  cone.rotation.x = Math.PI;
  g.add(cone);
  const cols = [PAL.aardbei, PAL.mint, PAL.vanille];
  let top = null;
  for (let k = 0; k < stack; k++) {
    const b = M(new THREE.SphereGeometry(0.3 - k * 0.03, 12, 10), toon(cols[k % cols.length]), 0, 0.85 + k * 0.4, 0);
    g.add(b);
    top = b;
  }
  if (stack >= 2) {
    // hagelslag en een kers bovenop
    const sp = [0xe9a6a0, 0xa7bf9c, 0xf2c14e, 0xb3a7c6, 0xffffff];
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4,
        y = top.position.y + 0.1 + (k % 3) * 0.05;
      const s = M(new THREE.CapsuleGeometry(0.015, 0.05, 2, 4), toon(sp[k % sp.length]), Math.cos(a) * 0.2, y, Math.sin(a) * 0.2);
      s.rotation.set(a, a * 0.5, 0);
      g.add(s);
    }
    g.add(M(new THREE.SphereGeometry(0.07, 8, 6), toon(0xc0392b), 0, top.position.y + 0.32, 0));
  }
  g.userData.wobble = true;
  return g;
}

function namePlate(name, color) {
  const hex = '#' + new THREE.Color(color).getHexString();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.27), new THREE.MeshBasicMaterial({ map: boardTexture(name, hex, '#F5EEE3') }));
  return m;
}

/**
 * Bouw de ijskar voor een niveau. Geeft { group, wheels, wobble, vendorSpot } terug.
 * De kar rijdt langs de x-as (voorkant naar +x).
 */
export function buildIceCart(tier, { color = PAL.aardbei, name = 'Zoet' } = {}) {
  const g = new THREE.Group();
  const wheels = [];
  let wobble = null;
  const frame = toon(0x2f3e55);
  if (tier === 0) {
    // duwkar: kist op twee wielen, parasolletje, klein hoorntje voorop
    g.add(M(rbox(1.2, 0.7, 0.75, 0.08), toon(color), 0, 0.75, 0));
    g.add(M(rbox(1.24, 0.08, 0.79, 0.03), toon(0xf5eee3), 0, 1.12, 0));
    for (const z of [-0.42, 0.42]) {
      const w = wheel(0.32, color);
      w.position.set(0.1, 0.32, z);
      g.add(w);
      wheels.push(w);
    }
    g.add(M(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6).rotateZ(1.1), toon(0x2f2a26), -0.95, 1.05, 0));
    const p = parasol(color, 0.6);
    p.position.set(0.1, 1.1, 0);
    g.add(p);
    const c = bigCone(1);
    c.scale.setScalar(0.6);
    c.position.set(0.5, 1.15, 0);
    g.add(c);
    wobble = c;
    const np = namePlate(name, color);
    np.position.set(0, 0.75, 0.38);
    g.add(np);
    return { group: g, wheels, wobble, vendorSpot: new THREE.Vector3(-1.35, 0, 0) };
  }
  if (tier === 3) {
    // ijsbootje: rompje met vitrine en parasol
    const hull = M(rbox(2.6, 0.5, 1.1, 0.2), toon(0x2f5a45), 0, 0.15, 0);
    g.add(hull);
    g.add(M(rbox(2.7, 0.08, 1.16, 0.04), toon(0xf5eee3), 0, 0.42, 0));
    const v = vitrine(color, 8);
    v.position.set(0.3, 0.45, 0);
    g.add(v);
    const p = parasol(color, 0.8);
    p.position.set(0.3, 0.45, 0);
    g.add(p);
    const c = bigCone(3);
    c.scale.setScalar(0.7);
    c.position.set(1.15, 0.5, 0);
    g.add(c);
    wobble = c;
    const np = namePlate(name, color);
    np.position.set(0, 0.18, 0.57);
    g.add(np);
    return { group: g, wheels, wobble, vendorSpot: new THREE.Vector3(-0.9, 0.35, 0), boat: true };
  }
  // bakfiets: bak voorop (op twee wielen), frame, zadel, achterwiel
  const bak = M(rbox(1.25, 0.55, 0.95, 0.06), toon(color), 0.55, 0.72, 0);
  g.add(bak);
  g.add(M(rbox(1.29, 0.07, 0.99, 0.03), toon(0xf5eee3), 0.55, 1.0, 0));
  const v = vitrine(color, tier >= 2 ? 8 : 5);
  v.position.set(0.55, 1.03, 0);
  g.add(v);
  for (const z of [-0.45, 0.45]) {
    const w = wheel(0.3, color);
    w.position.set(0.55, 0.3, z);
    g.add(w);
    wheels.push(w);
  }
  const back = wheel(0.36, color);
  back.position.set(-1.05, 0.36, 0);
  g.add(back);
  wheels.push(back);
  const bar = M(new THREE.BoxGeometry(1.2, 0.06, 0.06), frame, -0.45, 0.62, 0);
  bar.rotation.z = -0.25;
  g.add(bar);
  g.add(M(new THREE.BoxGeometry(0.06, 0.7, 0.06), frame, -0.75, 0.85, 0));
  g.add(M(rbox(0.28, 0.06, 0.16, 0.03), toon(0x2f2a26), -0.75, 1.22, 0)); // zadel
  g.add(M(new THREE.BoxGeometry(0.06, 0.06, 0.6), frame, -0.15, 1.25, 0)); // stuur
  g.add(M(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 10), toon(0xe9c46a), -0.15, 1.3, 0.25)); // belletje
  const p = parasol(color, 0.85);
  p.position.set(0.55, 1.05, 0);
  g.add(p);
  const c = bigCone(tier >= 2 ? 3 : 1);
  c.scale.setScalar(0.75);
  c.position.set(1.3, 1.05, 0);
  g.add(c);
  wobble = c;
  const np = namePlate(name, color);
  np.position.set(0.55, 0.72, 0.485);
  g.add(np);
  if (tier >= 2) {
    // lampjes langs de bak
    for (let k = 0; k < 5; k++) g.add(M(new THREE.SphereGeometry(0.04, 6, 5), toon(0xfff2c4, { params: { emissive: 0xffc26b, emissiveIntensity: 0.5 } }), 0.05 + k * 0.25, 1.06, 0.5));
  }
  return { group: g, wheels, wobble, vendorSpot: new THREE.Vector3(-0.75, 0.55, 0) };
}

/** Welk niveau past bij de zaak? */
export const cartTier = (isBuilt) => (window.__cartTier != null ? window.__cartTier : isBuilt('grandcafe') ? 3 : isBuilt('hall') ? 2 : isBuilt('verbouw') ? 1 : 0);
