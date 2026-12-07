// De 3D-weergave: scène, licht, camera, tikken. Leest de spelstaat, past hem alleen aan via economy.js.
import * as THREE from 'three';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import * as eco from '../game/economy.js';
import { bus } from '../bus.js';
import { money, t } from '../i18n.js';
import { PAL, OUTLINE_RGB } from './materials.js';
import { buildPlaza, buildShop, buildVitrine, buildBolle, buildTerraceTable } from './builders.js';
import { VIEW_POINTS, VIEW_CENTER, LAYOUT } from './layout.js';
import { createBuilds } from './builds.js';
import { createPlayer } from './player.js';
import { createFx } from './fx.js';
import { createCashPiles } from './cash.js';
import { createSim } from './sim.js';
import { createCameraRig } from './camera.js';

export function createWorld(canvas, state, { audio, hud }) {
  const isSmall = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isSmall ? 2 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(PAL.sky);

  const effect = new OutlineEffect(renderer, { defaultThickness: 0.0034, defaultColor: OUTLINE_RGB, defaultAlpha: 1 });

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(PAL.sky, 55, 110);
  const overlay = new THREE.Scene(); // ballonnetjes en kaartjes, altijd bovenop

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 250);

  // licht
  scene.add(new THREE.HemisphereLight(0xffffff, 0xf6e2cc, 1.35));
  const sun = new THREE.DirectionalLight(0xfff1dc, 1.85);
  sun.position.set(6, 15, 8);
  sun.castShadow = true;
  const sc = sun.shadow.camera;
  sc.left = -15;
  sc.right = 15;
  sc.top = 15;
  sc.bottom = -15;
  sc.near = 1;
  sc.far = 45;
  sun.shadow.mapSize.set(isSmall ? 1024 : 2048, isSmall ? 1024 : 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  // wereld bouwen
  const plaza = buildPlaza();
  scene.add(plaza);
  const shop = buildShop();
  scene.add(shop.group);
  const vitrines = CONFIG.flavors.map((f, i) => {
    const v = buildVitrine(i, f);
    scene.add(v.group);
    return v;
  });
  const bolle = buildBolle();
  bolle.group.position.copy(shop.signTop);
  bolle.group.scale.setScalar(0.95);
  scene.add(bolle.group);

  // terrastafels: pas zichtbaar als ze gebouwd zijn
  const tables = LAYOUT.tables.map((t, i) => {
    const g = buildTerraceTable(t);
    g.visible = eco.tableBuilt(state, i);
    scene.add(g);
    return g;
  });

  const fx = createFx(scene, overlay);
  const cash = createCashPiles(scene);
  state.counterCash.forEach((a, i) => cash.set(i, a));
  const sim = createSim({ scene, overlay, state, fx, audio, vitrines });
  const builds = createBuilds({
    scene,
    overlay,
    state,
    fx,
    audio,
    ghosts: Object.fromEntries(CONFIG.builds.filter((b) => b.kind === 'table').map((b) => [b.id, () => buildTerraceTable({ ...LAYOUT.tables[b.table], pos: new THREE.Vector3() })])),
  });
  const player = createPlayer({ state, sim, fx, audio, hud, vitrines, cash, builds, toScreen: (p) => toScreen(p) });

  bus.on('built', (id) => {
    const b = eco.buildDef(id);
    audio.play('upgrade');
    if (b.kind === 'table') {
      const g = tables[b.table];
      g.visible = true;
      gsap.fromTo(g.scale, { x: 0.2, y: 0.2, z: 0.2 }, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'elastic.out(1,0.45)' });
      fx.confetti(g.position.clone().setY(2), 50);
      hud.toast(t('toast.builtTable'));
    }
    builds.refresh();
  });
  bus.on('gotoBuild', (id) => player.walkTo(builds.center(id)));

  const trees = [];
  plaza.traverse((o) => o.userData.sway !== undefined && trees.push(o));

  function refreshVitrine(i) {
    const f = CONFIG.flavors[i];
    const st = state.flavors[f.id];
    const v = vitrines[i];
    v.setLocked(!st.unlocked);
    v.setLevel(st.level);
    v.refreshSprites(overlay, { locked: false, level: st.level, cost: f.unlockCost, moneyText: money });
    if (!st.unlocked && v.badge) v.badge.visible = false;
    const tap = { type: 'vitrine', index: i, id: f.id };
    if (v.tag) v.tag.userData.tap = tap;
    if (v.badge) v.badge.userData.tap = tap;
  }
  vitrines.forEach((_, i) => refreshVitrine(i));

  function celebrate(i) {
    const v = vitrines[i];
    gsap.fromTo(v.body.scale, { x: 1.15, y: 0.75, z: 1.15 }, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'elastic.out(1,0.35)' });
    fx.confetti(v.scoopTop.clone().setY(2.2), 50);
    audio.play('upgrade');
  }
  bus.on('upgrade', (id, lvl, milestone) => {
    const i = eco.flavorIndex(id);
    refreshVitrine(i);
    celebrate(i);
    if (milestone) {
      fx.confetti(vitrines[i].scoopTop.clone().setY(2.6), 90);
      fx.floatText(vitrines[i].scoopTop.clone().setY(2.9), t('fx.milestone'), '#FFC857', 0.6);
      hud.toast(t('toast.milestone', { flavor: t('flavor.' + id) }));
    }
  });
  bus.on('unlock', (id) => {
    const i = eco.flavorIndex(id);
    refreshVitrine(i);
    celebrate(i);
  });
  bus.on('counterCash', (spot, amount) => cash.set(spot, amount));

  // camera
  const rig = createCameraRig(camera, canvas, VIEW_POINTS, VIEW_CENTER, {
    onTap,
    onStick: (v, origin, cur) => {
      player.setStick(v);
      if (v) hud.showStick(origin, cur);
      else hud.hideStick();
    },
  });

  function resize() {
    const w = innerWidth,
      h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    rig.fit();
  }
  addEventListener('resize', resize);
  resize();

  // tikken
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function tapTargets() {
    return [
      ...cash.piles.map((p) => p.hit),
      ...sim.customerHits(),
      ...builds.hits(),
      ...vitrines.map((v) => v.hit),
      bolle.group.children.find((c) => c.userData.tap),
    ];
  }
  const PRIORITY = { cash: 0, customer: 1, build: 2, vitrine: 3, bolle: 4 };
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  function onTap(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    let tap = null;
    const ov = ray.intersectObjects(
      overlay.children.filter((o) => o.userData.tap),
      false,
    );
    if (ov.length) tap = ov[0].object.userData.tap;
    if (!tap) {
      const hits = ray.intersectObjects(tapTargets(), false);
      let best = null;
      for (const h of hits) {
        const tp = h.object.userData.tap;
        if (!tp) continue;
        if (tp.type === 'cash' && state.counterCash[tp.spot] <= 0) continue;
        if (tp.type === 'customer' && tp.c.state !== 'waiting') continue;
        if (!best || PRIORITY[tp.type] < PRIORITY[best.type]) best = tp;
      }
      tap = best;
    }
    if (tap) handleTap(tap, x, y);
    else {
      // tik op de grond: loop erheen
      const hitPt = new THREE.Vector3();
      if (ray.ray.intersectPlane(ground, hitPt)) {
        player.walkTo(hitPt);
        fx.floatText(hitPt.clone().setY(0.4), '•', '#FFFFFF', 0.35);
      }
    }
  }

  function handleTap(tap, x, y) {
    if (tap.type === 'customer') {
      const r = sim.tapCustomer(tap.c);
      if (r === 'ok') audio.play('tap');
      else if (r === 'busy' && tap.c.bubble) gsap.fromTo(tap.c.bubble.position, { x: tap.c.bubble.position.x - 0.08 }, { x: tap.c.bubble.position.x, duration: 0.3, ease: 'elastic.out(1,0.2)' });
    } else if (tap.type === 'cash') {
      const from = toScreen(cash.worldPos(tap.spot));
      const amount = eco.collectCounterCash(state, tap.spot);
      if (amount > 0) {
        audio.play('coin');
        hud.flyCoins(from, Math.min(10, 3 + Math.floor(Math.sqrt(amount))));
      }
    } else if (tap.type === 'build') {
      audio.play('tap');
      player.walkTo(builds.center(tap.id));
    } else if (tap.type === 'vitrine') {
      audio.play('tap');
      gsap.fromTo(vitrines[tap.index].body.scale, { y: 0.92 }, { y: 1, duration: 0.45, ease: 'elastic.out(1,0.4)' });
      hud.openVitrine(tap.id);
    } else if (tap.type === 'bolle') {
      audio.play('giggle');
      gsap
        .timeline()
        .to(bolle.group.position, { y: shop.signTop.y + 0.9, duration: 0.22, ease: 'power2.out' })
        .to(bolle.group.rotation, { y: bolle.group.rotation.y + Math.PI * 2, duration: 0.44, ease: 'power1.inOut' }, 0)
        .to(bolle.group.position, { y: shop.signTop.y, duration: 0.3, ease: 'bounce.out' });
      fx.confetti(shop.signTop.clone().setY(6.3), 18);
    }
    void x;
    void y;
  }

  const v3 = new THREE.Vector3();
  function toScreen(p) {
    v3.copy(p).project(camera);
    const r = canvas.getBoundingClientRect();
    return { x: r.left + ((v3.x + 1) / 2) * r.width, y: r.top + ((1 - v3.y) / 2) * r.height };
  }

  // doel voor de uitleg-wijzer
  function tutorialTarget(step) {
    if (step === 0) {
      // eerst naar de vitrine, met een hoorntje naar een klant
      if (!player.stackCount) return toScreen(vitrines[0].scoopTop.clone().setY(1.9));
      const c = sim.customers.find((q) => q.state === 'waiting' && player.stackHas(q.flavor));
      return c ? toScreen(c.p.root.position.clone().setY(2.8)) : null;
    }
    if (step === 2) {
      const b = CONFIG.builds.find((d) => eco.buildAvailable(state, d));
      return b ? toScreen(new THREE.Vector3(b.pos[0], 1.3, b.pos[1])) : null;
    }
    if (step === 1) {
      const i = state.counterCash.findIndex((a) => a > 0);
      return i >= 0 ? toScreen(cash.worldPos(i)) : null;
    }
    if (step === 3) {
      for (let i = 0; i < vitrines.length; i++) {
        const f = CONFIG.flavors[i];
        const st = state.flavors[f.id];
        if (!st.unlocked) continue;
        const cost = eco.upgradeCost(state, f.id);
        if (state.money >= cost && !eco.isMaxLevel(state, f.id)) {
          const sp = vitrines[i].tag ?? vitrines[i].badge;
          return sp ? toScreen(sp.position) : null;
        }
      }
    }
    return null;
  }

  let time = 0;
  function step(dt) {
    time += dt;
    sim.update(dt);
    player.update(dt);
    fx.update(dt);
  }
  function update(dt) {
    step(dt);
    bolle.update(dt);
    cash.update(time);
    rig.update(dt, player.position);
    for (const tr of trees) tr.rotation.z = Math.sin(time * 1.2 + tr.userData.sway) * 0.025;
    // betaalbare vitrine-kaartjes laten wiebelen
    vitrines.forEach((v, i) => {
      const sp = v.tag ?? v.badge;
      if (!sp) return;
      const f = CONFIG.flavors[i];
      const st = state.flavors[f.id];
      const cost = st.unlocked ? eco.upgradeCost(state, f.id) : Infinity;
      const can = state.money >= cost && !(st.unlocked && eco.isMaxLevel(state, f.id));
      if (!sp.userData.base) sp.userData.base = sp.scale.clone();
      const k = can ? 1 + Math.abs(Math.sin(time * 4)) * 0.18 : 1;
      sp.scale.set(sp.userData.base.x * k, sp.userData.base.y * k, 1);
      sp.position.y = (st.unlocked ? 2.55 : 2.4) + (can ? Math.abs(Math.sin(time * 4)) * 0.12 : 0);
    });

    effect.render(scene, camera);
    renderer.autoClear = false;
    renderer.render(overlay, camera);
    renderer.autoClear = true;
  }

  return { V3: THREE.Vector3, update, step, player, toScreen, tutorialTarget, renderer, scene, camera, sim };
}
