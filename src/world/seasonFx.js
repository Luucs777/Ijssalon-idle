// Seizoen in beeld: bladkleur van de bomen, en vallende bloesem, blaadjes of sneeuw.
import * as THREE from 'three';
import { toon } from './materials.js';
import { season } from '../game/seasons.js';

export function applySeasonLook(scene) {
  const s = season();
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
