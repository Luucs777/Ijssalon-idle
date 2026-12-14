// 3D-modellen voor het decor (eenvoudige low-poly vormen in de rustige kleurstijl).
import * as THREE from 'three';
import { toon, PAL } from './materials.js';
import { M, rbox, buildParasol } from './builders.js';
import { isWallItem } from '../game/wall.js';
import { buildWall3D } from './wallView.js';

const C = {
  terra: 0xc4705a,
  sage: 0x7f9f8c,
  cream: 0xf3ece0,
  navy: 0x2f3e55,
  wood: 0xb08a5c,
  dark: 0x3a2e28,
  gold: 0xd6a548,
  leaf: 0x6f9a6a,
  leaf2: 0x86b07a,
  pink: 0xe3b0a8,
  mint: 0x9cc3b3,
  sand: 0xe3cfa3,
};
const cyl = (rt, rb, h, col, y = h / 2, x = 0, z = 0, seg = 12) => M(new THREE.CylinderGeometry(rt, rb, h, seg), toon(col), x, y, z);
const ball = (r, col, x, y, z, sy = 1) => {
  const m = M(new THREE.SphereGeometry(r, 12, 9), toon(col), x, y, z);
  m.scale.y = sy;
  return m;
};

const B = {
  pot: (g) => {
    g.add(cyl(0.2, 0.15, 0.3, C.terra));
    g.add(ball(0.24, C.leaf, 0, 0.48, 0));
  },
  bloembak: (g) => {
    g.add(M(rbox(0.9, 0.32, 0.4, 0.05), toon(C.wood), 0, 0.16, 0));
    for (let i = 0; i < 5; i++) g.add(ball(0.09, [C.terra, C.cream, C.gold, C.pink, C.terra][i], -0.34 + i * 0.17, 0.4, 0));
    g.add(M(rbox(0.86, 0.08, 0.36, 0.03), toon(C.leaf), 0, 0.33, 0));
  },
  olijfboom: (g) => {
    g.add(cyl(0.26, 0.2, 0.36, C.terra));
    g.add(cyl(0.04, 0.06, 0.9, C.dark, 0.8));
    for (const [x, y, z] of [
      [0, 1.35, 0],
      [0.18, 1.2, 0.1],
      [-0.16, 1.22, -0.08],
    ])
      g.add(ball(0.26, 0x8fa47e, x, y, z, 0.8));
  },
  palm: (g) => {
    g.add(cyl(0.07, 0.1, 1.8, 0x9b7a55, 0.9));
    for (let i = 0; i < 6; i++) {
      const leaf = M(new THREE.BoxGeometry(0.9, 0.03, 0.22), toon(C.leaf2), 0, 1.8, 0);
      leaf.rotation.set(0, (i / 6) * Math.PI * 2, -0.45);
      leaf.translateX(0.4);
      g.add(leaf);
    }
  },
  bloemenkar: (g) => {
    g.add(M(rbox(1.0, 0.4, 0.55, 0.05), toon(C.mint), 0, 0.45, 0));
    for (const x of [-0.4, 0.4]) {
      const w = M(new THREE.TorusGeometry(0.2, 0.04, 6, 14), toon(C.dark), x, 0.22, 0.3);
      g.add(w);
    }
    for (let i = 0; i < 7; i++) g.add(ball(0.1, [C.pink, C.cream, C.terra, C.gold][i % 4], -0.36 + i * 0.12, 0.72, (i % 2) * 0.12 - 0.06));
  },
  parasol: (g) => {
    g.add(cyl(0.22, 0.24, 0.06, C.dark, 0.03));
    g.add(cyl(0.03, 0.03, 2.2, C.cream, 1.1));
    g.add(buildParasol(1.25, C.terra, C.cream, 0, 2.25, 0));
  },
  strandparasol: (g) => {
    g.add(cyl(0.03, 0.03, 2.1, C.wood, 1.05));
    g.add(buildParasol(1.2, 0x6f8fa6, C.cream, 0, 2.15, 0));
  },
  pastelparasol: (g) => {
    g.add(cyl(0.2, 0.22, 0.06, C.cream, 0.03));
    g.add(cyl(0.03, 0.03, 2.2, C.cream, 1.1));
    g.add(buildParasol(1.25, C.pink, C.cream, 0, 2.25, 0));
  },
  lantaarn: (g) => {
    g.add(cyl(0.12, 0.14, 0.08, C.dark, 0.04));
    g.add(cyl(0.035, 0.035, 1.6, C.dark, 0.85));
    g.add(M(rbox(0.22, 0.3, 0.22, 0.03), toon(0xfff1c9, { outline: false }), 0, 1.78, 0));
    g.add(M(new THREE.ConeGeometry(0.18, 0.14, 4), toon(C.dark), 0, 2.0, 0));
  },
  lichtslinger: (g) => {
    for (const x of [-0.9, 0.9]) g.add(cyl(0.03, 0.03, 2.2, C.dark, 1.1, x));
    for (let i = 0; i < 7; i++) {
      const x = -0.75 + i * 0.25;
      g.add(ball(0.05, i % 2 ? 0xfff1c9 : C.gold, x, 2.05 - Math.sin((i / 6) * Math.PI) * 0.25, 0));
    }
  },
  fakkel: (g) => {
    g.add(cyl(0.03, 0.04, 1.4, 0x9b7a55, 0.7));
    g.add(cyl(0.08, 0.05, 0.16, 0x9b7a55, 1.45));
    g.add(M(new THREE.ConeGeometry(0.07, 0.2, 8), toon(0xe8a33d, { outline: false }), 0, 1.62, 0));
  },
  bistrolamp: (g) => {
    g.add(cyl(0.14, 0.16, 0.06, C.navy, 0.03));
    g.add(cyl(0.03, 0.03, 1.7, C.navy, 0.9));
    for (const x of [-0.2, 0.2]) g.add(ball(0.09, 0xfff1c9, x, 1.75, 0));
    g.add(M(new THREE.BoxGeometry(0.5, 0.03, 0.03), toon(C.navy), 0, 1.7, 0));
  },
  bankje: (g) => {
    g.add(M(rbox(1.1, 0.07, 0.4, 0.02), toon(C.wood), 0, 0.45, 0));
    g.add(M(rbox(1.1, 0.3, 0.06, 0.02), toon(C.wood), 0, 0.68, -0.18));
    for (const x of [-0.45, 0.45]) g.add(M(new THREE.BoxGeometry(0.06, 0.45, 0.36), toon(C.dark), x, 0.22, 0));
  },
  ligstoel: (g) => {
    const s = M(rbox(0.5, 0.05, 1.1, 0.02), toon(0x6f8fa6), 0, 0.3, 0);
    s.rotation.x = -0.25;
    g.add(s);
    g.add(M(new THREE.BoxGeometry(0.5, 0.04, 0.04), toon(C.wood), 0, 0.15, 0.45));
    g.add(M(new THREE.BoxGeometry(0.5, 0.04, 0.04), toon(C.wood), 0, 0.4, -0.45));
  },
  rozebank: (g) => {
    g.add(M(rbox(1.1, 0.12, 0.45, 0.04), toon(C.pink), 0, 0.45, 0));
    g.add(M(rbox(1.1, 0.35, 0.08, 0.04), toon(C.pink), 0, 0.7, -0.2));
    for (const x of [-0.45, 0.45]) g.add(cyl(0.025, 0.025, 0.42, C.navy, 0.21, x));
  },
  krijtbord: (g) => {
    const b = M(rbox(0.55, 0.75, 0.05, 0.02), toon(C.dark), 0, 0.5, 0);
    b.rotation.x = -0.15;
    g.add(b);
    g.add(M(new THREE.BoxGeometry(0.45, 0.04, 0.06), toon(C.cream), 0, 0.65, 0.04));
  },
  fontein: (g) => {
    g.add(cyl(0.8, 0.85, 0.35, C.cream, 0.175, 0, 0, 20));
    g.add(cyl(0.68, 0.68, 0.06, 0x8fbfcf, 0.34, 0, 0, 20));
    g.add(cyl(0.12, 0.16, 0.8, C.cream, 0.6));
    g.add(cyl(0.35, 0.25, 0.1, C.cream, 1.0));
    g.add(ball(0.12, 0x8fbfcf, 0, 1.12, 0, 0.6));
  },
  vespa: (g) => {
    g.add(M(rbox(0.35, 0.4, 1.0, 0.12), toon(0x8fb5a6), 0, 0.42, 0));
    g.add(M(rbox(0.3, 0.1, 0.45, 0.05), toon(C.dark), 0, 0.68, -0.2));
    for (const z of [-0.38, 0.4]) {
      const w = M(new THREE.TorusGeometry(0.16, 0.05, 6, 14), toon(C.dark), 0, 0.17, z);
      w.rotation.y = Math.PI / 2;
      g.add(w);
    }
    g.add(cyl(0.02, 0.02, 0.45, C.dark, 0.85, 0, 0.42));
    g.add(M(new THREE.BoxGeometry(0.5, 0.03, 0.03), toon(C.dark), 0, 1.05, 0.42));
  },
  surfplank: (g) => {
    const b = M(new THREE.CapsuleGeometry(0.2, 1.3, 4, 10), toon(0xe9b4a8), 0, 0.9, 0);
    b.scale.z = 0.25;
    b.rotation.z = 0.15;
    g.add(b);
  },
  macarons: (g) => {
    g.add(cyl(0.18, 0.2, 0.7, C.cream, 0.35));
    for (let i = 0; i < 5; i++) g.add(ball(0.18 - i * 0.025, [C.pink, C.mint, C.gold, 0xc9b6e0, C.pink][i], 0, 0.78 + i * 0.12, 0, 0.6));
  },
  speaker: (g) => {
    g.add(M(rbox(0.3, 0.5, 0.25, 0.04), toon(C.dark), 0, 0.25, 0));
    g.add(M(new THREE.CircleGeometry(0.08, 12), toon(0x8c8a86), 0, 0.32, 0.13));
  },
  jukebox: (g) => {
    g.add(M(rbox(0.6, 1.1, 0.4, 0.08), toon(C.terra), 0, 0.55, 0));
    const top = M(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 16, 1, false, 0, Math.PI), toon(C.gold), 0, 1.1, 0);
    top.rotation.z = Math.PI / 2;
    top.rotation.y = Math.PI / 2;
    g.add(top);
    g.add(M(rbox(0.44, 0.4, 0.02, 0.03), toon(0xfff1c9, { outline: false }), 0, 0.7, 0.21));
  },
  kerstboom: (g) => {
    g.add(cyl(0.2, 0.16, 0.25, C.terra));
    for (let i = 0; i < 3; i++) g.add(M(new THREE.ConeGeometry(0.5 - i * 0.12, 0.6, 10), toon(0x4f7a5a), 0, 0.55 + i * 0.35, 0));
    g.add(ball(0.07, C.gold, 0, 1.75, 0));
    for (let i = 0; i < 6; i++) g.add(ball(0.04, i % 2 ? C.terra : C.gold, Math.cos(i) * 0.3, 0.6 + i * 0.15, Math.sin(i) * 0.3));
  },
  stoepbord: (g) => {
    // het bord zelf staat in street.js (met reclameniveaus); hier alleen een onzichtbaar vlak om te kunnen pakken
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
    g.add(m);
  },
  tulpenbak: (g) => {
    g.add(M(rbox(0.9, 0.32, 0.4, 0.05), toon(C.terra), 0, 0.16, 0));
    const cols = [0xe8465f, 0xf2c14e, 0xe9a6a0, 0xb39ddb, 0xffffff];
    for (let i = 0; i < 7; i++) {
      const x = -0.36 + i * 0.12;
      g.add(cyl(0.012, 0.012, 0.28, 0x5e8a5c, 0.46, x, (i % 2) * 0.08 - 0.04, 5));
      g.add(ball(0.055, cols[i % cols.length], x, 0.62, (i % 2) * 0.08 - 0.04));
    }
  },
  pompoenen: (g) => {
    for (const [x, z, r] of [[0, 0, 0.26], [0.36, 0.1, 0.18], [-0.3, 0.14, 0.15]]) {
      const p = ball(r, 0xe8862f, x, r * 0.85, z);
      p.scale.y = 0.8;
      g.add(p);
      g.add(cyl(0.025, 0.03, 0.08, 0x5e4a30, r * 1.6, x, z, 6));
    }
  },
  sneeuwpop: (g) => {
    g.add(ball(0.32, 0xf7f4ee, 0, 0.3, 0));
    g.add(ball(0.22, 0xf7f4ee, 0, 0.75, 0));
    g.add(ball(0.15, 0xf7f4ee, 0, 1.08, 0));
    const n = M(new THREE.ConeGeometry(0.03, 0.12, 6), toon(0xe8a33d), 0, 1.08, 0.18);
    n.rotation.x = Math.PI / 2;
    g.add(n);
    g.add(cyl(0.12, 0.12, 0.14, C.dark, 1.25));
  },
};

export function buildDecor3D(id) {
  if (isWallItem(id)) return buildWall3D(id);
  const g = new THREE.Group();
  (B[id] ?? B.pot)(g);
  g.traverse((o) => o.isMesh && (o.castShadow = true));
  return g;
}
void PAL;
