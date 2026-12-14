// Wanddecoratie in 3D (eigen ontwerp, simpele vormen) + tikvlakken voor de inrichtmodus.
import * as THREE from 'three';
import { bus } from '../bus.js';
import { toon, PAL, texturedToon } from './materials.js';
import { M, rbox } from './builders.js';
import { WALL_ITEMS, wallPose } from '../game/wall.js';

const lit = (c, k = 0.6) => toon(c, { params: { emissive: c, emissiveIntensity: k } });
export const lightMats = [];

function frameArt(colors) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 80;
  const x = c.getContext('2d');
  x.fillStyle = colors[0];
  x.fillRect(0, 0, 64, 80);
  x.fillStyle = colors[1];
  x.beginPath();
  x.arc(32, 34, 16, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#D9A24E';
  x.beginPath();
  x.moveTo(20, 46);
  x.lineTo(44, 46);
  x.lineTo(32, 72);
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildWall3D(id) {
  const g = new THREE.Group();
  const d = WALL_ITEMS[id];
  const choc = toon(PAL.choc);
  switch (id) {
    case 'lijst': {
      g.add(M(rbox(0.6, 0.72, 0.05, 0.02), choc, 0, 0, 0.025));
      const art = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.6), texturedToon(frameArt(['#F4E3C8', '#E98C8C']), { outline: false }));
      art.position.z = 0.055;
      g.add(art);
      break;
    }
    case 'poster': {
      g.add(M(rbox(0.8, 1.0, 0.03, 0.01), toon(0xf3ece0), 0, 0, 0.015));
      const art = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.88), texturedToon(frameArt(['#A8DCC1', '#F6E3B4']), { outline: false }));
      art.position.z = 0.035;
      g.add(art);
      break;
    }
    case 'spiegel': {
      g.add(M(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 24), toon(0xd6a548), 0, 0, 0.025).rotateX(Math.PI / 2));
      g.add(M(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 24), toon(0xcfe6ee), 0, 0, 0.055).rotateX(Math.PI / 2));
      break;
    }
    case 'klok': {
      g.add(M(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 24), toon(0xf5eee3), 0, 0, 0.03).rotateX(Math.PI / 2));
      g.add(M(new THREE.TorusGeometry(0.27, 0.03, 8, 24), choc, 0, 0, 0.05));
      const h1 = M(new THREE.BoxGeometry(0.03, 0.15, 0.01), choc, 0, 0.06, 0.07);
      const h2 = M(new THREE.BoxGeometry(0.02, 0.22, 0.01), choc, 0.06, 0.04, 0.075);
      h2.rotation.z = -0.9;
      g.add(h1, h2);
      g.userData.hands = [h1, h2];
      break;
    }
    case 'neon': {
      g.add(M(rbox(1.2, 0.6, 0.03, 0.04), toon(0x2f2a26), 0, 0, 0.015));
      const pink = lit(0xff8fb1, 0.9);
      lightMats.push(pink);
      const cone = M(new THREE.TorusGeometry(0.12, 0.022, 6, 16, Math.PI), lit(0xffc857, 0.9), -0.32, 0.06, 0.05);
      cone.rotation.z = Math.PI;
      g.add(cone);
      g.add(M(new THREE.TorusGeometry(0.12, 0.022, 6, 16), pink, -0.32, 0.12, 0.05));
      for (let k = 0; k < 3; k++) g.add(M(new THREE.BoxGeometry(0.06, 0.24, 0.02), pink, 0.0 + k * 0.17, 0.0, 0.05));
      lightMats.push(cone.material);
      break;
    }
    case 'wandplank': {
      g.add(M(rbox(1.1, 0.05, 0.25, 0.01), toon(0x8a6f5a), 0, -0.1, 0.13));
      const cols = [PAL.aardbei, PAL.mint, PAL.vanille, 0xd6a548];
      for (let k = 0; k < 4; k++) g.add(M(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 10), toon(cols[k]), -0.38 + k * 0.25, 0.05, 0.13));
      break;
    }
    case 'hangplant': {
      g.add(M(new THREE.CylinderGeometry(0.15, 0.11, 0.2, 10), toon(0xc4705a), 0, 0, 0.2));
      for (let k = 0; k < 7; k++) g.add(M(new THREE.SphereGeometry(0.09, 6, 5), toon(k % 2 ? 0x6f9f6a : 0x86b77a), Math.sin(k) * 0.14, -0.08 - k * 0.07, 0.2 + Math.cos(k) * 0.08));
      g.add(M(new THREE.BoxGeometry(0.25, 0.03, 0.2), choc, 0, 0.18, 0.1));
      break;
    }
    case 'wandlamp': {
      g.add(M(rbox(0.12, 0.2, 0.04, 0.02), toon(0xd6a548), 0, 0, 0.02));
      g.add(M(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6), toon(0xd6a548), 0, 0.05, 0.12).rotateX(Math.PI / 2));
      const shade = M(new THREE.ConeGeometry(0.13, 0.18, 14, 1, true), toon(0xf3ece0), 0, 0.12, 0.23);
      g.add(shade);
      const bulb = lit(0xffe7a8, 0.5);
      lightMats.push(bulb);
      g.add(M(new THREE.SphereGeometry(0.05, 8, 6), bulb, 0, 0.07, 0.23));
      break;
    }
    case 'vlaggetjes': {
      const cols = [0xe8465f, 0xf2c14e, 0x7f9f8c, 0x6f8fa6, 0xf5eee3];
      for (let k = 0; k < 9; k++) {
        const f = M(new THREE.ConeGeometry(0.08, 0.2, 3), toon(cols[k % 5]), -0.72 + k * 0.18, -Math.sin((k / 8) * Math.PI) * 0.12, 0.04);
        f.rotation.x = Math.PI;
        g.add(f);
      }
      break;
    }
  }
  // onzichtbaar tikvlak
  const hit = new THREE.Mesh(new THREE.BoxGeometry(d.w, 0.8, 0.35), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.z = 0.15;
  g.add(hit);
  g.userData.hit = hit;
  return g;
}

export function createWallView({ scene, state }) {
  const root = new THREE.Group();
  scene.add(root);
  const meshes = new Map();
  function place(g, o, wall = o.wall, t = o.t) {
    const p = wallPose(state, wall, t);
    g.position.set(p.x, WALL_ITEMS[o.item].y, p.z);
    g.rotation.y = p.ry;
  }
  function sync() {
    const live = new Set((state.wallItems || []).map((o) => o.uid));
    for (const [uid, g] of meshes)
      if (!live.has(uid)) {
        root.remove(g);
        meshes.delete(uid);
      }
    for (const o of state.wallItems || []) {
      let g = meshes.get(o.uid);
      if (!g) {
        g = buildWall3D(o.item);
        g.userData.hit.userData.wallItem = o;
        meshes.set(o.uid, g);
        root.add(g);
      }
      place(g, o);
    }
  }
  sync();
  bus.on('wall', sync);
  bus.on('built', sync);
  return {
    hits: () => [...meshes.values()].map((g) => g.userData.hit),
    mesh: (o) => meshes.get(o.uid),
    preview(o, wall, t) {
      const g = meshes.get(o.uid);
      if (g) place(g, o, wall, t);
    },
    update(night) {
      for (const m of lightMats) m.emissiveIntensity = 0.35 + night * 1.0;
      const now = new Date();
      for (const g of meshes.values())
        if (g.userData.hands) {
          g.userData.hands[0].rotation.z = -((now.getHours() % 12) / 12) * Math.PI * 2;
          g.userData.hands[1].rotation.z = -(now.getMinutes() / 60) * Math.PI * 2;
        }
    },
  };
}
