// Terras-uitbreidingen in 3D: houten pergola met glazen dak, terrasheaters, lichtslingers en een plantenrand.
import * as THREE from 'three';
import gsap from 'gsap';
import { bus } from '../bus.js';
import { toon, PAL } from './materials.js';
import { M, rbox } from './builders.js';
import { terraceLvl } from '../game/terrace.js';

const T = { x1: -6.3, x2: 6.3, z1: 2.35, z2: 7.3 }; // voorste terras
export function createTerraceView({ scene, state, fx }) {
  const root = new THREE.Group();
  scene.add(root);
  const wood = toon(0x8a6448);
  const dark = toon(0x3a3330);
  const groups = {};
  const glass = new THREE.MeshToonMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.22, depthWrite: false });
  glass.userData.outlineParameters = { visible: false };
  const bulbOn = toon(0xfff2c4, { params: { emissive: 0xffc26b, emissiveIntensity: 0.6 } });

  function canopy() {
    const g = new THREE.Group();
    const H = 2.75;
    const posts = [];
    for (const x of [T.x1 + 0.2, -2.1, 2.1, T.x2 - 0.2]) posts.push([x, T.z2 - 0.15]);
    for (const [x, z] of posts) g.add(M(new THREE.BoxGeometry(0.14, H, 0.14), wood, x, H / 2, z));
    // balken naar de gevel
    for (const [x] of posts) g.add(M(new THREE.BoxGeometry(0.1, 0.14, T.z2 - T.z1), wood, x, H + 0.05, (T.z1 + T.z2) / 2));
    g.add(M(new THREE.BoxGeometry(T.x2 - T.x1, 0.16, 0.14), wood, 0, H + 0.05, T.z2 - 0.15));
    for (let z = T.z1 + 0.6; z < T.z2 - 0.3; z += 0.9) g.add(M(new THREE.BoxGeometry(T.x2 - T.x1, 0.06, 0.06), wood, 0, H + 0.14, z));
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(T.x2 - T.x1, T.z2 - T.z1), glass);
    roof.rotation.x = -Math.PI / 2;
    roof.position.set(0, H + 0.2, (T.z1 + T.z2) / 2);
    roof.renderOrder = 3;
    g.add(roof);
    // rankende plantjes langs de palen
    for (const [x, z] of posts) for (let k = 0; k < 4; k++) g.add(M(new THREE.SphereGeometry(0.12, 6, 5), toon(k % 2 ? 0x6f9f6a : 0x86b77a), x + Math.sin(k * 2) * 0.08, 0.5 + k * 0.55, z + 0.08));
    return g;
  }
  function heaters(n) {
    const g = new THREE.Group();
    const spots = [[-4.6, 3.0], [4.0, 5.2], [-1.0, 6.6]].slice(0, n);
    for (const [x, z] of spots) {
      const h = new THREE.Group();
      h.position.set(x, 0, z);
      h.add(M(new THREE.CylinderGeometry(0.22, 0.26, 0.12, 12), dark, 0, 0.06, 0));
      h.add(M(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 8), toon(0x8a8f93), 0, 1.1, 0));
      h.add(M(new THREE.ConeGeometry(0.42, 0.22, 14, 1, true), toon(0xc9cfd2), 0, 2.18, 0));
      const glow = M(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 10), toon(0xff9a52, { params: { emissive: 0xff7a2a, emissiveIntensity: 0.8 } }), 0, 1.95, 0, { cast: false });
      h.add(glow);
      h.userData.glow = glow;
      g.add(h);
    }
    return g;
  }
  function lights(n) {
    const g = new THREE.Group();
    const rows = n >= 2 ? [3.6, 5.0, 6.4] : [4.3, 6.0];
    for (const z of rows) {
      for (const x of [T.x1, T.x2]) g.add(M(new THREE.CylinderGeometry(0.04, 0.04, 2.9, 6), dark, x, 1.45, z));
      const N = 18;
      for (let i = 0; i <= N; i++) {
        const x = T.x1 + ((T.x2 - T.x1) * i) / N;
        const sag = Math.sin((i / N) * Math.PI) * 0.35;
        const b = M(new THREE.SphereGeometry(0.06, 8, 6), bulbOn, x, 2.85 - sag, z, { cast: false });
        g.add(b);
      }
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, T.x2 - T.x1, 4), dark);
      line.rotation.z = Math.PI / 2;
      line.position.set(0, 2.72, z);
      g.add(line);
    }
    return g;
  }
  function planters(n) {
    const g = new THREE.Group();
    const box = toon(0x6b4a36);
    const greens = [0x6f9f6a, 0x86b77a, 0x5f8d5b];
    const flowers = [0xe8465f, 0xf2c14e, 0xffffff, 0xe9a6a0, 0xb39ddb];
    // rand aan de straatkant met openingen voor de looproutes
    const segs = [[-6.2, -3.9], [-1.6, 0.9], [2.9, 4.6]];
    if (n >= 2) segs.push([-6.2, -6.2], [6.0, 6.0]);
    for (const [a, b] of segs) {
      const w = Math.max(0.6, b - a);
      const cx = (a + b) / 2;
      g.add(M(rbox(w, 0.45, 0.45, 0.04), box, cx, 0.22, T.z2 + 0.15));
      for (let x = a; x <= b + 0.01; x += 0.3) g.add(M(new THREE.SphereGeometry(0.17, 7, 6), toon(greens[Math.floor(Math.abs(x * 7)) % 3]), x, 0.55, T.z2 + 0.15));
      if (n >= 2) for (let x = a + 0.15; x <= b; x += 0.45) g.add(M(new THREE.SphereGeometry(0.07, 6, 5), toon(flowers[Math.floor(Math.abs(x * 5)) % 5]), x, 0.72, T.z2 + 0.22));
    }
    return g;
  }
  const BUILD = { canopy, heat: heaters, lights, planters };
  function refresh(id, anim = false) {
    const lvl = terraceLvl(state, id);
    if (groups[id]) {
      root.remove(groups[id]);
      groups[id].traverse((o) => o.geometry?.dispose());
      groups[id] = null;
    }
    if (!lvl) return;
    const g = BUILD[id](lvl);
    groups[id] = g;
    root.add(g);
    root.userData.dirty = true;
    if (anim) {
      gsap.from(g.scale, { y: 0.05, duration: 0.8, ease: 'elastic.out(1,0.5)' });
      fx?.confetti(new THREE.Vector3(0, 3, 4.8), 60);
    }
  }
  for (const id of Object.keys(BUILD)) refresh(id);
  bus.on('terrace', (id) => refresh(id, true));
  let t = 0;
  // net als de luifel: doorzichtig als je inzoomt op de zaak (anders zie je het terras niet)
  let alpha = 1;
  function setAlpha(a) {
    if (Math.abs(a - alpha) < 0.02 && !root.userData.dirty) return;
    root.userData.dirty = false;
    alpha = a;
    for (const id of ['canopy', 'lights']) {
      const g = groups[id];
      if (!g) continue;
      g.traverse((o) => {
        if (!o.isMesh || o.material === bulbOn) return;
        if (!o.material.userData.fadeClone) {
          o.material = o.material.clone();
          o.material.userData.fadeClone = true;
          o.material.userData.baseOpacity = o.material.opacity;
          o.material.transparent = true;
        }
        o.material.opacity = o.material.userData.baseOpacity * a;
        o.material.depthWrite = a > 0.95 && o.material.userData.baseOpacity >= 1;
        o.castShadow = a > 0.6;
        o.material.userData.outlineParameters = { visible: a > 0.6 };
      });
    }
  }
  return {
    setAlpha,
    update(dt, night = 0) {
      t += dt;
      const hg = groups.heat;
      if (hg) hg.children.forEach((h, i) => h.userData.glow && (h.userData.glow.material.emissiveIntensity = 0.6 + Math.sin(t * 7 + i) * 0.15));
      bulbOn.emissiveIntensity = 0.35 + night * 1.2;
    },
  };
}
void PAL;
