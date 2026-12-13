// Effecten: sprinkels, munten, confetti, zwevende tekst en hartjes.
import * as THREE from 'three';
import { PAL, toon } from './materials.js';
import { floatTextTexture, heartTexture, spriteFrom } from './sprites.js';

const SPRINKLES = [PAL.aardbei, PAL.mint, PAL.mango, 0xb39ddb, 0xffffff, 0x7ec8e3];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function createFx(scene, overlay) {
  const parts = [];
  const sprites = [];
  const sprinkleGeo = new THREE.CapsuleGeometry(0.025, 0.1, 2, 4);
  const coinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.035, 14);
  const confettiGeo = new THREE.BoxGeometry(0.12, 0.02, 0.08);
  const coinMat = toon(PAL.mango, { thick: 0.002 });
  const heartTex = heartTexture();

  function spawn(geo, mat, pos, v, { life = 1, g = 1, floor = 0, spin = 8 } = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(pos);
    m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    scene.add(m);
    parts.push({ m, v, life, max: life, g, floor, spin: new THREE.Vector3(rand(-spin, spin), rand(-spin, spin), rand(-spin, spin)) });
  }

  const arcs = [];
  return {
    /** munt die in een boogje van a naar b vliegt (geld storten) */
    coinArc(a, b, dur = 0.32) {
      const m = new THREE.Mesh(coinGeo, coinMat);
      m.position.copy(a);
      scene.add(m);
      arcs.push({ m, a: a.clone(), b: b.clone(), t: 0, dur });
    },
    sprinkles(pos, n = 12) {
      for (let i = 0; i < n; i++)
        spawn(sprinkleGeo, toon(pick(SPRINKLES), { outline: false }), pos, new THREE.Vector3(rand(-1.4, 1.4), rand(2, 3.6), rand(-0.6, 1.6)), {
          life: rand(0.6, 0.9),
          floor: 1.0,
        });
    },
    coins(pos, n = 6) {
      for (let i = 0; i < n; i++)
        spawn(coinGeo, coinMat, pos, new THREE.Vector3(rand(-1.2, 1.2), rand(2.5, 4), rand(-0.4, 1.2)), { life: rand(0.7, 1.0), floor: pos.y, spin: 10 });
    },
    /** stofwolkje bij het neerzetten van een object */
    dust(pos, n = 14) {
      const dustMat = toon(0xe9dcc7, { outline: false });
      const geo = new THREE.SphereGeometry(0.12, 8, 6);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        spawn(geo, dustMat, pos.clone().setY(0.15), new THREE.Vector3(Math.cos(a) * rand(1.4, 2.2), rand(0.6, 1.2), Math.sin(a) * rand(1.4, 2.2)), { life: rand(0.35, 0.55), g: 0.3, floor: 0.05, spin: 2 });
      }
    },
    confetti(pos, n = 40) {
      for (let i = 0; i < n; i++)
        spawn(confettiGeo, toon(pick(SPRINKLES), { outline: false }), pos, new THREE.Vector3(rand(-2.5, 2.5), rand(3, 6), rand(-2, 2.5)), {
          life: rand(1.2, 1.8),
          g: 0.45,
          floor: 0.02,
          spin: 12,
        });
    },
    floatText(pos, text, color, height = 0.55) {
      const sp = spriteFrom(floatTextTexture(text, color), height);
      sp.position.copy(pos);
      overlay.add(sp);
      sprites.push({ sp, life: 1.2, max: 1.2, rise: 1.3, ownTex: true });
    },
    flyer(pos) {
      for (let i = 0; i < 2; i++)
        spawn(confettiGeo, toon(0xffffff, { outline: false }), pos, new THREE.Vector3(rand(-1.5, 1.5), rand(1.5, 2.5), rand(0.3, 1.5)), { life: 1.2, g: 0.3, floor: 0.02, spin: 6 });
    },
    heart(pos) {
      const sp = spriteFrom(heartTex, 0.45);
      sp.position.copy(pos);
      overlay.add(sp);
      sprites.push({ sp, life: 1.1, max: 1.1, rise: 0.9, ownTex: false });
    },
    update(dt) {
      for (let i = arcs.length - 1; i >= 0; i--) {
        const c = arcs[i];
        c.t += dt / c.dur;
        const k = Math.min(1, c.t);
        c.m.position.lerpVectors(c.a, c.b, k);
        c.m.position.y += Math.sin(k * Math.PI) * 0.9;
        c.m.rotation.x += dt * 14;
        if (c.t >= 1) {
          scene.remove(c.m);
          arcs.splice(i, 1);
        }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life -= dt;
        p.v.y -= 9.8 * p.g * dt;
        p.m.position.addScaledVector(p.v, dt);
        if (p.m.position.y < p.floor) {
          p.m.position.y = p.floor;
          p.v.y *= -0.3;
          p.v.x *= 0.5;
          p.v.z *= 0.5;
        }
        p.m.rotation.x += p.spin.x * dt;
        p.m.rotation.y += p.spin.y * dt;
        p.m.rotation.z += p.spin.z * dt;
        const k = Math.min(1, p.life / (p.max * 0.3));
        p.m.scale.setScalar(Math.max(0.001, k));
        if (p.life <= 0) {
          scene.remove(p.m);
          parts.splice(i, 1);
        }
      }
      for (let i = sprites.length - 1; i >= 0; i--) {
        const s = sprites[i];
        s.life -= dt;
        const k = 1 - s.life / s.max;
        s.sp.position.y += s.rise * dt * (1 - k * 0.6);
        s.sp.material.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
        const pop = k < 0.15 ? 0.6 + (k / 0.15) * 0.4 : 1;
        if (!s.base) s.base = s.sp.scale.clone();
        s.sp.scale.set(s.base.x * pop, s.base.y * pop, 1);
        if (s.life <= 0) {
          overlay.remove(s.sp);
          if (s.ownTex) s.sp.material.map.dispose();
          s.sp.material.dispose();
          sprites.splice(i, 1);
        }
      }
    },
  };
}
