// Bouwplaatsen voor verbouwingen met bouwtijd: steigers, hekjes, een klok boven de plek. Tik = versnellen.
import * as THREE from 'three';
import gsap from 'gsap';
import { bus } from '../bus.js';
import * as eco from '../game/economy.js';
import { toon } from './materials.js';
import { M, hitbox } from './builders.js';
import { pillTexture, spriteFrom } from './sprites.js';

export const fmtTime = (ms) => {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
};

export function createConstruction({ scene, overlay, state, fx, audio }) {
  const sites = new Map(); // id -> { g, label, last }
  const wood = toon(0xb08a5c),
    metal = toon(0x8c8a86),
    stripe = toon(0xd6a548),
    white = toon(0xf3ece0);

  function build(id) {
    if (sites.has(id)) return;
    const def = eco.buildDef(id);
    if (!def) return;
    const big = def.kind === 'hall' || def.kind === 'phase';
    const w = big ? 3.6 : Math.max(1.6, def.size[0]),
      d = big ? 2.6 : Math.max(1.2, def.size[1]);
    const g = new THREE.Group();
    g.position.set(def.pos[0], 0, def.kind === 'flavor' ? -2.6 : def.pos[1]);
    // steigerpalen en planken
    for (const [x, z] of [
      [-w / 2, -d / 2],
      [w / 2, -d / 2],
      [-w / 2, d / 2],
      [w / 2, d / 2],
    ])
      g.add(M(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), metal, x, 1.1, z));
    for (const y of [0.9, 1.8]) {
      g.add(M(new THREE.BoxGeometry(w + 0.2, 0.06, 0.3), wood, 0, y, -d / 2));
      g.add(M(new THREE.BoxGeometry(w + 0.2, 0.06, 0.3), wood, 0, y, d / 2));
    }
    // hekje met strepen
    for (let i = 0; i < Math.round(w / 0.5); i++) g.add(M(new THREE.BoxGeometry(0.4, 0.14, 0.04), i % 2 ? stripe : white, -w / 2 + 0.25 + i * 0.5, 0.5, d / 2 + 0.2));
    g.add(M(new THREE.BoxGeometry(w, 0.04, 0.04), metal, 0, 0.42, d / 2 + 0.2));
    // pylonen
    for (const x of [-w / 2 - 0.3, w / 2 + 0.3]) {
      g.add(M(new THREE.ConeGeometry(0.14, 0.4, 10), toon(0xcf7a62), x, 0.2, d / 2 + 0.3));
      g.add(M(new THREE.CylinderGeometry(0.08, 0.1, 0.06, 10), white, x, 0.22, d / 2 + 0.3));
    }
    // kraantje bij grote verbouwingen
    if (big) {
      g.add(M(new THREE.BoxGeometry(0.18, 4, 0.18), stripe, w / 2 + 0.6, 2, -d / 2));
      g.add(M(new THREE.BoxGeometry(2.6, 0.14, 0.14), stripe, w / 2 - 0.5, 4, -d / 2));
      const hook = M(new THREE.CylinderGeometry(0.01, 0.01, 1.4, 4), metal, w / 2 - 1.4, 3.3, -d / 2);
      g.add(hook);
      g.userData.hook = hook;
    }
    const hit = hitbox(w + 0.6, 2.6, d + 0.8, { type: 'construction', id });
    hit.position.y = 1.2;
    g.add(hit);
    scene.add(g);
    gsap.from(g.scale, { y: 0.05, duration: 0.6, ease: 'back.out(2)' });
    const site = { g, hit, label: null, last: '', id };
    sites.set(id, site);
    refreshLabel(site);
  }
  function refreshLabel(site) {
    const txt = fmtTime(eco.constructionLeft(state, site.id));
    if (txt === site.last) return;
    site.last = txt;
    if (site.label) {
      overlay.remove(site.label);
      site.label.material.map.dispose();
      site.label.material.dispose();
    }
    const sp = spriteFrom(pillTexture(txt, { bg: '#2F2A26', fg: '#F5EEE3' }), 0.5);
    sp.position.copy(site.g.position).setY(2.7);
    sp.userData.tap = { type: 'construction', id: site.id };
    overlay.add(sp);
    site.label = sp;
  }
  function finish(id) {
    const site = sites.get(id);
    if (!site) return;
    sites.delete(id);
    if (site.label) overlay.remove(site.label);
    gsap.to(site.g.scale, { y: 0.01, duration: 0.35, ease: 'power2.in', onComplete: () => scene.remove(site.g) });
    fx.confetti(site.g.position.clone().setY(2.5), 60);
  }
  for (const id of Object.keys(state.construction || {})) build(id);
  bus.on('construction', (id) => {
    if (eco.underConstruction(state, id)) {
      if (!sites.has(id)) {
        build(id);
        audio.play('hire');
      }
    }
  });
  bus.on('built', (id) => finish(id));

  let t = 0;
  return {
    hits: () => [...sites.values()].map((s) => s.hit),
    update(dt) {
      t += dt;
      for (const s of sites.values()) {
        refreshLabel(s);
        if (s.g.userData.hook) s.g.userData.hook.rotation.z = Math.sin(t * 1.2) * 0.08;
        s.label && (s.label.position.y = 2.7 + Math.sin(t * 2) * 0.05);
      }
    },
  };
}
