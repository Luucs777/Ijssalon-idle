// Seizoen in beeld: bladkleur van de bomen, en vallende bloesem, blaadjes of sneeuw.
import * as THREE from 'three';
import { toon } from './materials.js';
import { season, seasonId } from '../game/seasons.js';

export function applySeasonLook(scene) {
  const s = season();
  applySeasonBuildings(scene);
  if (!s.leaf) return;
  const mats = [toon(s.leaf), toon(new THREE.Color(s.leaf).multiplyScalar(0.9).getHex())];
  let k = 0;
  scene.traverse((o) => {
    if (o.isMesh && o.userData.leaf) o.material = mats[k++ % 2];
  });
}

export function createSeasonParticles(scene) {
  const s = season();
  if (!s.particle) return { update() {} };
  const N = 140;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3);
  const vel = [];
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 36 + 4;
    pos[i * 3 + 1] = Math.random() * 9;
    pos[i * 3 + 2] = Math.random() * 26 - 9;
    vel.push({ fall: 0.5 + Math.random() * 0.6, sway: Math.random() * 6, amp: 0.3 + Math.random() * 0.5 });
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const snow = s.particle === 0xffffff;
  const mat = new THREE.PointsMaterial({ color: s.particle, size: snow ? 0.16 : 0.2, transparent: true, opacity: snow ? 0.9 : 0.8, depthWrite: false });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  let time = 0;
  return {
    update(dt) {
      time += dt;
      for (let i = 0; i < N; i++) {
        const v = vel[i];
        pos[i * 3 + 1] -= v.fall * dt * (snow ? 0.7 : 1);
        pos[i * 3] += Math.sin(time * 1.3 + v.sway) * v.amp * dt;
        if (pos[i * 3 + 1] < 0.05) pos[i * 3 + 1] = 8 + Math.random() * 2;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

/** Seizoenen op de gebouwen: sneeuw op daken en gevels (winter), bloembakken onder de ramen (lente),
 *  afgevallen bladeren op straat (herfst). */
function applySeasonBuildings(scene) {
  const id = seasonId();
  const houses = [];
  scene.traverse((o) => o.userData.house && houses.push(o));
  const white = toon(0xf7f9fb);
  if (id === 'winter') {
    for (const g of houses) {
      const { w, h, d, top } = g.userData.house;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.99, 0.14, d * 0.84), white);
      cap.position.set(0, h + 0.8, -0.25);
      g.add(cap);
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.06, 0.28), white);
      ledge.position.set(0, h + 0.09, d / 2 - 0.1);
      g.add(ledge);
      if (top === 'trap') {
        for (let i = 0; i < 3; i++) {
          const sw = w * (1 - (i + 1) / 4.4);
          const sn = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.04, 0.06, 0.26), white);
          sn.position.set(0, h + 0.5 + i * 0.45, d / 2 - 0.12);
          g.add(sn);
        }
      }
    }
  } else if (id === 'lente') {
    const cols = [0xe8465f, 0xf2c14e, 0xffffff, 0xe9a6a0, 0xb39ddb, 0xf6a6c1];
    const boxMat = toon(0x6b4a36);
    for (const g of houses) {
      const { w, d, cols: nc, base, fh, floors } = g.userData.house;
      if (floors < 1) continue;
      for (let c = 0; c < nc; c++) {
        if ((c + Math.round(w * 10)) % 2) continue;
        const x = (c - (nc - 1) / 2) * (w / nc);
        const y = base + 1.0 + 0.45 - 0.42;
        const bx = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.18), boxMat);
        bx.position.set(x, y + fh * 0, d / 2 + 0.1);
        g.add(bx);
        for (let k = 0; k < 4; k++) {
          const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), toon(cols[(k + c) % cols.length]));
          f.position.set(x - 0.21 + k * 0.14, y + 0.11, d / 2 + 0.1);
          g.add(f);
        }
      }
    }
  } else if (id === 'herfst') {
    // bladeren op de klinkers en het terras
    const n = 140;
    const geo = new THREE.CircleGeometry(0.09, 5);
    geo.rotateX(-Math.PI / 2);
    const leaf = new THREE.InstancedMesh(geo, toon(0xd98a3a, { outline: false }), n);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const cols = [0xd98a3a, 0xc4632f, 0xe0b04a, 0x9c5a2e];
    for (let i = 0; i < n; i++) {
      const x = (Math.random() - 0.5) * 34,
        z = 2.4 + Math.random() * 9.5;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6);
      const s = 0.7 + Math.random() * 0.8;
      m.compose(new THREE.Vector3(x, 0.02, z), q, new THREE.Vector3(s, 1, s));
      leaf.setMatrixAt(i, m);
      leaf.setColorAt(i, new THREE.Color(cols[i % cols.length]));
    }
    leaf.receiveShadow = true;
    scene.add(leaf);
  }
}
