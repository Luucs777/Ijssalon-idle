// Grondvakken (instanced) en obstakels in 3D.
import * as THREE from 'three';
import { toon } from './materials.js';
import { M, rbox, hitbox } from './builders.js';
import { GROUNDS, OBSTACLES } from '../game/ground.js';

const MAXN = 600;
export function createGroundView(scene, state) {
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  const meshes = {};
  for (const g of GROUNDS) {
    if (!g.color) continue;
    const m = new THREE.InstancedMesh(geo, toon(g.color, { outline: false }), MAXN);
    m.receiveShadow = true;
    m.count = 0;
    m.position.y = 0.022;
    scene.add(m);
    meshes[g.id] = m;
  }
  // houten vloer: lijntjes; gras: iets lichter randje via kleurvariatie
  const tmp = new THREE.Object3D();
  const col = new THREE.Color();
  function rebuild() {
    const counts = {};
    for (const id of Object.keys(meshes)) counts[id] = 0;
    for (const [k, id] of Object.entries(state.ground || {})) {
      const m = meshes[id];
      if (!m || counts[id] >= MAXN) continue;
      const [x, z] = k.split(',').map(Number);
      tmp.position.set(x + 0.5, 0, z + 0.5);
      tmp.updateMatrix();
      m.setMatrixAt(counts[id], tmp.matrix);
      // kleine kleurvariatie zodat het levendig oogt
      const v = 0.94 + (((x * 73856093) ^ (z * 19349663)) & 15) / 140;
      col.setHex(GROUNDS.find((g) => g.id === id).color).multiplyScalar(v);
      m.setColorAt(counts[id], col);
      counts[id]++;
    }
    for (const [id, m] of Object.entries(meshes)) {
      m.count = counts[id];
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  rebuild();

  // obstakels
  const obst = {};
  const leaf = [0x6f9a6a, 0x5e8a5c, 0x7fa874];
  for (const o of OBSTACLES) {
    const g = new THREE.Group();
    g.position.set(o.x, 0, o.z);
    if (o.kind === 'tree') {
      g.add(M(new THREE.CylinderGeometry(0.13, 0.18, 1.8, 7), toon(0x6b4a36), 0, 0.9, 0));
      g.add(M(new THREE.SphereGeometry(0.9, 10, 8), toon(leaf[0]), 0, 2.2, 0));
      g.add(M(new THREE.SphereGeometry(0.6, 10, 8), toon(leaf[1]), 0.45, 1.9, 0.25));
      g.children[1].userData.leaf = g.children[2].userData.leaf = true;
      g.userData.sway = Math.random() * 6;
    } else if (o.kind === 'bush') {
      g.add(M(new THREE.SphereGeometry(0.55, 10, 8), toon(leaf[2]), 0, 0.4, 0));
      g.add(M(new THREE.SphereGeometry(0.4, 10, 8), toon(leaf[1]), 0.35, 0.35, 0.1));
    } else if (o.kind === 'crates') {
      g.add(M(rbox(0.7, 0.6, 0.7, 0.04), toon(0xa87d52), 0, 0.3, 0));
      g.add(M(rbox(0.6, 0.5, 0.6, 0.04), toon(0x8a6a48), 0.2, 0.85, 0.05));
      g.add(M(rbox(0.5, 0.45, 0.5, 0.04), toon(0xa87d52), -0.45, 0.22, 0.35));
    } else {
      g.add(M(new THREE.DodecahedronGeometry(0.55, 0), toon(0x9a958e), 0, 0.35, 0));
      g.add(M(new THREE.DodecahedronGeometry(0.3, 0), toon(0x8a857e), 0.45, 0.2, 0.2));
    }
    const hit = hitbox(o.r * 2.2, 2.2, o.r * 2.2, { type: 'obstacle', id: o.id });
    hit.position.y = 1;
    g.add(hit);
    g.visible = !state.removed?.[o.id];
    scene.add(g);
    obst[o.id] = g;
  }
  return {
    rebuild,
    obstacles: obst,
    hits: () => Object.values(obst).filter((g) => g.visible).map((g) => g.children.find((c) => c.userData.tap)),
  };
}
