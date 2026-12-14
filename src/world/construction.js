// Bouwplaatsen voor verbouwingen met bouwtijd: steigers, hekjes, een klok boven de plek. Tik = versnellen.
import * as THREE from 'three';
import gsap from 'gsap';
import { bus } from '../bus.js';
import * as eco from '../game/economy.js';
import { toon } from './materials.js';
import { M, hitbox } from './builders.js';
import { pillTexture, spriteFrom } from './sprites.js';
import { CONFIG } from '../config.js';
import * as F from '../game/floor.js';
import * as CREW from '../game/crew.js';
import { makeWorker } from './characters.js';
import { SHOP } from './layout.js';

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

  // waar staat de bouwplaats van een klus?
  function placeOf(id) {
    const def = eco.buildDef(id);
    if (def) {
      const big = def.kind === 'hall' || def.kind === 'phase';
      return { x: def.pos[0], z: def.kind === 'flavor' ? -2.6 : def.pos[1], w: big ? 3.6 : Math.max(1.6, def.size[0]), d: big ? 2.6 : Math.max(1.2, def.size[1]), big };
    }
    const vm = /^vit\.(.+)\.(\d+)$/.exec(id);
    if (vm) {
      const i = CONFIG.flavors.findIndex((f) => f.id === vm[1]);
      const [x] = F.vitrinePos(state, Math.max(0, i));
      return { x, z: -2.3, w: 1.8, d: 0.9, big: false };
    }
    if (id.startsWith('terras.')) return { x: 0, z: 4.9, w: 2.2, d: 1.4, big: false };
    return null;
  }
  // de ambachtsman die de klus doet (staat ernaast te werken)
  const crewPeople = new Map();
  function addCrew(site) {
    const job = state.crewJob?.[site.id];
    const c = job?.who && CREW.craft(job.who);
    if (!c) return;
    const p = makeWorker(CREW.CRAFTS.indexOf(c), c.color);
    p.addHat?.(c.hat, c.color);
    p.root.position.set(site.g.position.x + site.w / 2 + 0.5, 0, site.g.position.z + 0.6);
    p.lookAt = site.g.position.clone();
    scene.add(p.root);
    crewPeople.set(site.id, p);
  }
  // bakfiets-koerier: rijdt aan, laadt uit bij de deur, rijdt weer weg
  const bikes = new Map();
  function cargoBike() {
    const g = new THREE.Group();
    const tyre = toon(0x2f2a26);
    for (const dx of [-0.55, 0.6]) {
      const w = M(new THREE.TorusGeometry(0.26, 0.04, 6, 14), tyre, dx, 0.28, 0);
      g.add(w);
    }
    g.add(M(new THREE.BoxGeometry(0.75, 0.45, 0.6), toon(0x2f6f8f), 0.55, 0.62, 0)); // bak
    g.add(M(new THREE.BoxGeometry(0.4, 0.3, 0.4), toon(0xc49a6c), 0.5, 0.98, 0)); // doos
    g.add(M(new THREE.BoxGeometry(0.7, 0.05, 0.05), toon(0x3a3330), -0.2, 0.62, 0));
    g.add(M(new THREE.BoxGeometry(0.05, 0.5, 0.05), toon(0x3a3330), -0.45, 0.65, 0));
    const rider = makeWorker(2, 0x2f6f8f);
    rider.addHat?.('cap', 0x2f6f8f);
    rider.root.position.set(-0.45, 0.15, 0);
    rider.root.rotation.y = Math.PI / 2;
    rider.pose = 'sit';
    g.add(rider.root);
    g.userData.rider = rider;
    scene.add(g);
    return g;
  }
  function build(id) {
    if (sites.has(id)) return;
    const pl = placeOf(id);
    if (!pl) return;
    const { big, w, d } = pl;
    const g = new THREE.Group();
    g.position.set(pl.x, 0, pl.z);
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
    const site = { g, hit, label: null, last: '', id, w, d };
    sites.set(id, site);
    addCrew(site);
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
    const p = crewPeople.get(id);
    if (p) {
      crewPeople.delete(id);
      gsap.to(p.root.position, { y: 0.4, duration: 0.25, yoyo: true, repeat: 1, onComplete: () => scene.remove(p.root) });
    }
    const bk = bikes.get(id);
    if (bk) (scene.remove(bk), bikes.delete(id));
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
  bus.on('jobDone', (id) => finish(id));

  let t = 0;
  return {
    hits: () => [...sites.values()].map((s) => s.hit),
    pos: (id) => sites.get(id)?.g.position.clone() ?? null,
    update(dt) {
      t += dt;
      for (const s of sites.values()) {
        refreshLabel(s);
        // ambachtsman aan het werk: om en om zagen/verven
        const p = crewPeople.get(s.id);
        if (p) {
          const delivering = CREW.jobPhase(state, s.id) === 'delivery';
          p.pose = delivering ? 'idle' : Math.sin(t * 3) > 0 ? 'scoop' : 'hand';
          p.update?.(dt);
        }
        // bakfiets tijdens de levering
        const job = state.crewJob?.[s.id];
        if (job?.delivery && CREW.jobPhase(state, s.id) === 'delivery') {
          let bk = bikes.get(s.id);
          if (!bk) bikes.set(s.id, (bk = cargoBike()));
          const k = Math.min(1, (Date.now() - job.start) / job.delivery);
          const door = SHOP.door;
          const ride = Math.min(1, k / 0.6);
          bk.position.set(-24 + (door + 1.4 + 24) * (1 - Math.pow(1 - ride, 2)), 0, ride < 1 ? 12.0 : 12.0 - Math.min(1, (k - 0.6) / 0.15) * 8.6);
          bk.rotation.y = ride < 1 ? 0 : -Math.PI / 2;
          bk.userData.rider.update?.(dt);
        } else if (bikes.has(s.id)) {
          const bk = bikes.get(s.id);
          bikes.delete(s.id);
          gsap.to(bk.position, { x: 30, z: 12, duration: 4, ease: 'power1.in', onComplete: () => scene.remove(bk) });
        }
        if (s.g.userData.hook) s.g.userData.hook.rotation.z = Math.sin(t * 1.2) * 0.08;
        s.label && (s.label.position.y = 2.7 + Math.sin(t * 2) * 0.05);
      }
    },
  };
}
