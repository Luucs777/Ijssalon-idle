// Versiering voor het wekelijkse event: vlaggenlijnen boven de kade en een marktkraampje.
import * as THREE from 'three';
import { toon } from './materials.js';

export function createEventDecor(scene) {
  const g = new THREE.Group();
  g.visible = false;
  scene.add(g);
  const flagGeo = new THREE.BufferGeometry();
  flagGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.16, 0, 0, 0.16, 0, 0, 0, -0.34, 0], 3));
  flagGeo.computeVertexNormals();
  const matA = toon(0xffffff, { outline: false });
  const matB = toon(0xffffff, { outline: false });
  matA.side = matB.side = THREE.DoubleSide;
  const ropeMat = toon(0x6b5a4a, { outline: false });
  const flags = [];
  // drie lijnen tussen palen langs de kade
  const lines = [
    [new THREE.Vector3(-9, 3.4, 8.4), new THREE.Vector3(9, 3.4, 8.4)],
    [new THREE.Vector3(-9, 3.4, 8.4), new THREE.Vector3(-2, 3.6, 3.2)],
    [new THREE.Vector3(9, 3.4, 8.4), new THREE.Vector3(2, 3.6, 3.2)],
  ];
  const poleGeo = new THREE.CylinderGeometry(0.06, 0.07, 3.5, 8);
  for (const x of [-9, 9]) {
    const pole = new THREE.Mesh(poleGeo, ropeMat);
    pole.position.set(x, 1.75, 8.4);
    g.add(pole);
  }
  for (const [a, b] of lines) {
    const n = Math.round(a.distanceTo(b) / 0.5);
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const p = a.clone().lerp(b, i / n);
      p.y -= Math.sin((i / n) * Math.PI) * 0.6;
      pts.push(p);
      if (i > 0 && i < n) {
        const f = new THREE.Mesh(flagGeo, i % 2 ? matA : matB);
        f.position.copy(p);
        f.lookAt(p.x + (b.z - a.z), p.y, p.z - (b.x - a.x));
        f.userData.ph = Math.random() * 6;
        flags.push(f);
        g.add(f);
      }
    }
    const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.015, 4), ropeMat);
    g.add(rope);
  }
  // marktkraampje
  const stall = new THREE.Group();
  const wood = toon(0xa77c55);
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 0.8), wood);
  table.position.y = 0.45;
  stall.add(table);
  for (const [x, z] of [[-0.85, -0.35], [0.85, -0.35], [-0.85, 0.35], [0.85, 0.35]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.1, 0.07), wood);
    leg.position.set(x, 1.05, z);
    stall.add(leg);
  }
  const roofMat = toon(0xffffff);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 1.1), roofMat);
  roof.position.set(0, 2.15, 0);
  roof.rotation.x = -0.18;
  stall.add(roof);
  const goods = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), toon(0xffffff, { outline: false }));
    m.position.set(-0.6 + i * 0.3, 0.98, 0);
    goods.push(m);
    stall.add(m);
  }
  stall.position.set(-6.5, 0, 9.6);
  stall.rotation.y = 0.25;
  stall.traverse((o) => o.isMesh && (o.castShadow = true));
  g.add(stall);

  let t = 0;
  let curKey = null;
  return {
    group: g,
    set(ev) {
      g.visible = !!ev;
      if (!ev || ev.key === curKey) return;
      curKey = ev.key;
      matA.color.set(ev.color);
      matB.color.set(ev.color2);
      roofMat.color.set(ev.color);
      goods.forEach((m, i) => m.material.color.set(i % 2 ? ev.color2 : ev.color));
    },
    update(dt) {
      if (!g.visible) return;
      t += dt;
      for (const f of flags) f.rotation.z = Math.sin(t * 2.2 + f.userData.ph) * 0.12;
    },
  };
}
