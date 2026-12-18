// De straat voor het plein: voorbijgangers, auto's en reclame. Een deel van de voorbijgangers
// komt binnen (aantrekkingskracht); is de rij vol, dan lopen ze teleurgesteld door.
import * as THREE from 'three';
import { avoidObstacles } from './obstacles.js';
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import * as eco from '../game/economy.js';
import { bus } from '../bus.js';
import { t } from '../i18n.js';
import { makeCustomer, makeWorker } from './characters.js';
import { prop } from './assets.js';
import { toonify, toon, PAL } from './materials.js';
import { M, rbox, hitbox } from './builders.js';
import { signTexture } from './sprites.js';
import { route } from './layout.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const SIDEWALK_Z = [12.2, 12.75];
const ROAD = { z1: 13.2, z2: 15.8 };

export function buildStreet(theme) {
  const g = new THREE.Group();
  if (theme === 'moon') return g;
  const side = M(new THREE.PlaneGeometry(80, 1.7), toon(0xd9d4cc, { outline: false }), 0, 0.012, 12.45, { cast: false });
  side.rotation.x = -Math.PI / 2;
  g.add(side);
  const kerb = M(new THREE.BoxGeometry(80, 0.12, 0.22), toon(0xbfb8ae, { outline: false }), 0, 0.06, 13.25, { cast: false });
  g.add(kerb);
  const road = M(new THREE.PlaneGeometry(80, ROAD.z2 - ROAD.z1), toon(0x6e6b73, { outline: false }), 0, 0.01, (ROAD.z1 + ROAD.z2) / 2, { cast: false });
  road.rotation.x = -Math.PI / 2;
  g.add(road);
  for (let x = -38; x < 40; x += 3) {
    const d = M(new THREE.PlaneGeometry(1.4, 0.14), toon(0xffffff, { outline: false }), x, 0.015, (ROAD.z1 + ROAD.z2) / 2, { cast: false });
    d.rotation.x = -Math.PI / 2;
    g.add(d);
  }
  const far = M(new THREE.PlaneGeometry(80, 1.2), toon(0xd9d4cc, { outline: false }), 0, 0.012, ROAD.z2 + 0.6, { cast: false });
  far.rotation.x = -Math.PI / 2;
  g.add(far);
  // zebrapad naar de ingang
  for (let i = 0; i < 6; i++) {
    const z = M(new THREE.PlaneGeometry(0.5, 2.6), toon(0xffffff, { outline: false }), -0.9 + i * 0.36 + 0, 0.016, (ROAD.z1 + ROAD.z2) / 2, { cast: false });
    z.rotation.x = -Math.PI / 2;
    z.scale.x = 0.55;
    g.add(z);
  }
  // overkant: een laag parkje (heg, bloemen, bankjes, geparkeerde fietsen) zodat het straatbeeld vol is
  const P = (id, h) => prop(id, h, toonify);
  const put = (o, x, z, ry = 0) => {
    if (!o) return;
    o.position.set(x, 0, z);
    o.rotation.y = ry;
    g.add(o);
  };
  // dorp: aan de overkant ligt de gracht (canal.js) in plaats van een parkje
  if (!theme || theme === 'village' || theme === 'beach' || theme === 'italy') return g;
  const lawn = M(new THREE.PlaneGeometry(80, 10), toon(theme === 'beach' ? 0xf3dfae : theme === 'snow' ? 0xf4f7fa : 0x9ed88b, { outline: false }), 0, 0.008, ROAD.z2 + 6.2, { cast: false });
  lawn.rotation.x = -Math.PI / 2;
  g.add(lawn);
  const path = M(new THREE.PlaneGeometry(80, 1.1), toon(0xe8dcc4, { outline: false }), 0, 0.011, ROAD.z2 + 4.2, { cast: false });
  path.rotation.x = -Math.PI / 2;
  g.add(path);
  for (let x = -16; x <= 16; x += 2.2) {
    if (Math.abs(x) < 1.3) continue;
    put(P('kaykit/bush.gltf', 0.75), x, ROAD.z2 + 1.9, x * 0.7);
  }
  for (const x of [-9.5, -5.5, 5.5, 9.5]) put(P('flower_red', 0.5), x + 0.9, ROAD.z2 + 2.7);
  put(P('kaykit/bench.gltf', 0.32), -3.6, ROAD.z2 + 3.3, Math.PI);
  put(P('kaykit/bench.gltf', 0.32), 3.6, ROAD.z2 + 3.3, Math.PI);
  put(P('kaykit/streetlight.gltf', 3.6), -7.6, ROAD.z2 + 1.4, Math.PI);
  put(P('kaykit/streetlight.gltf', 3.6), 7.6, ROAD.z2 + 1.4, Math.PI);
  for (const [x, z] of [[-11, 7], [-6.5, 7.6], [0.5, 8], [6, 7.4], [11.5, 7]]) put(P(theme === 'beach' ? 'tree_palm' : theme === 'snow' ? 'tree_pine' : 'tree_oak', 3.2), x, ROAD.z2 + z, x);
  return g;
}

export function createStreet({ scene, overlay, state, sim, fx, audio, hud, shop, pets, getWeather }) {
  const benchBusy = new Set();
  const theme = CONFIG.loc?.theme;
  const walkers = [];
  const cars = [];
  let walkT = 1,
    carT = rand(3, 7),
    time = 0,
    lostShown = 0;
  sim.hooks.externalSpawn = theme !== 'moon'; // op de maan komen klanten gewoon met raketjes

  /* ---- reclame-objecten ---- */
  const board = buildBoard();
  const bdef = CONFIG.builds.find((b) => b.id === 'board');
  if (bdef) board.position.set(bdef.pos[0], 0, bdef.pos[1]);
  scene.add(board);
  const balloons = buildBalloons();
  balloons.position.set(-3.2, 0, 10.6);
  scene.add(balloons);
  const neon = buildNeon();
  neon.position.set(-2.4, 2.4, -5.35);
  shop.group.add(neon);
  // promotor: een medewerker die op de stoep folders uitdeelt
  const promoP = makeWorker(3);
  promoP.root.position.set(-5, 0, 11.6);
  promoP.speed = 1.2;
  const promoter = { group: promoP.root, update: (dt) => promoP.update(dt) };
  scene.add(promoter.group);
  const promo = { flyerT: 1 };
  const promoWalk = (x) => promoP.setPath([new THREE.Vector3(x, 0, 11.6)], () => promoWalk(-x));
  promoWalk(5);

  function refreshMarketing() {
    // het stoepbord staat waar jij het neerzette (decor 'stoepbord')
    const spot = (state.layout || []).find((p) => p.item === 'stoepbord');
    if (spot) {
      board.position.set(spot.x, 0, spot.z);
      board.rotation.y = spot.rot || 0;
    }
    const built = eco.isBuilt(state, 'board') && !!spot;
    board.visible = built;
    board.userData.level?.(eco.mktLevel(state, 'board'));
    balloons.visible = eco.mktLevel(state, 'balloons') > 0;
    neon.visible = eco.mktLevel(state, 'neon') > 0;
    promoter.group.visible = eco.mktLevel(state, 'promoter') > 0;
  }
  refreshMarketing();
  bus.on('marketing', (id) => {
    refreshMarketing();
    const obj = { board, balloons, neon, promoter: promoter.group }[id];
    if (obj) {
      gsap.fromTo(obj.scale, { x: obj.scale.x * 0.3, y: obj.scale.y * 0.3, z: obj.scale.z * 0.3 }, { x: obj.scale.x, y: obj.scale.y, z: obj.scale.z, duration: 0.7, ease: 'elastic.out(1,0.45)' });
      const wp = new THREE.Vector3();
      obj.getWorldPosition(wp);
      fx.confetti(wp.setY(2.2), 40);
    }
  });
  bus.on('built', (id) => id === 'board' && (refreshMarketing(), bus.emit('marketing', 'board', 1)));
  bus.on('layout', refreshMarketing);
  bus.on('campaign', (id) => {
    fx.confetti(new THREE.Vector3(0, 3, 12), 60);
    hud.toast(t('mkt.started.' + id));
  });

  /* ---- voorbijgangers ---- */
  function spawnWalker() {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const p = makeCustomer();
    p.speed = rand(1.3, 1.9);
    const z = dir > 0 ? SIDEWALK_Z[0] : SIDEWALK_Z[1];
    p.root.position.set(-22 * dir, 0, z);
    p.setPath([new THREE.Vector3(22 * dir, 0, z)]);
    scene.add(p.root);
    // waar besluit hij of hij binnenkomt?
    walkers.push({ p, dir, decideX: rand(-6, 6), decided: false });
  }

  // wat doet een voorbijganger die niet bij jou binnenkomt? (buren bezoeken, etalage kijken, kletsen)
  const NEIGHBOUR_X = [[-20, -8], [19.5, 28]];
  function activity(w, force) {
    const r = force ?? Math.random();
    const [x1, x2] = pick(NEIGHBOUR_X);
    const x = rand(x1, x2);
    const back = new THREE.Vector3(22 * w.dir, 0, w.p.root.position.z);
    if (r < 0.3) {
      // buurwinkel in en weer uit
      w.p.setPath([new THREE.Vector3(x, 0, 4.0), new THREE.Vector3(x, 0, 2.5)], () => {
        w.p.root.visible = false;
        w.wait = { t: rand(4, 9), fn: () => ((w.p.root.visible = true), w.p.setPath([new THREE.Vector3(x, 0, 4.0), back])) };
      });
    } else if (r < 0.55) {
      // even naar een etalage kijken
      w.p.setPath([new THREE.Vector3(x, 0, 3.4)], () => {
        w.p.lookAt = new THREE.Vector3(x, 0, -5);
        w.wait = { t: rand(2, 4), fn: () => ((w.p.lookAt = null), w.p.setPath([back])) };
      });
    } else if (r < 0.62) {
      // op een bankje op jouw terras uitrusten
      const benches = (state.layout || []).filter((q) => ['bankje', 'rozebank', 'ligstoel'].includes(q.item) && q.z > 2.3 && !benchBusy.has(q.uid));
      const bp = benches.length ? pick(benches) : null;
      if (!bp) return;
      benchBusy.add(bp.uid);
      const fwd = new THREE.Vector3(Math.sin(bp.rot || 0), 0, Math.cos(bp.rot || 0));
      const seat = new THREE.Vector3(bp.x, 0, bp.z).addScaledVector(fwd, 0.08);
      const front = seat.clone().addScaledVector(fwd, 0.75);
      w.p.setPath([...route(w.p.root.position, front), seat], () => {
        w.p.pose = 'sit';
        w.p.lookAt = seat.clone().addScaledVector(fwd, 4);
        if (Math.random() < 0.6) setTimeout(() => fx.floatText(seat.clone().setY(2.1), pick(['😌', '☀️', '🍦', '📖']), '#FFFFFF', 0.35), 1200);
        w.wait = {
          t: rand(6, 12),
          fn: () => {
            w.p.pose = 'idle';
            w.p.lookAt = null;
            benchBusy.delete(bp.uid);
            w.p.setPath([front, ...route(front, back)]);
          },
        };
      });
    } else if (r < 0.7 && pets) {
      // de hond (of kat) aaien als die in de buurt is
      const i = pets.find('shiba'); // de kat woont binnen in de zaak
      const pp = i >= 0 ? pets.pos(i) : null;
      if (!pp || pp.distanceTo(w.p.root.position) > 9) return;
      const spot = pp.clone().add(new THREE.Vector3(0.55, 0, 0.35));
      pets.hold(i, 6, spot);
      w.p.setPath([spot], () => {
        w.p.lookAt = pp.clone();
        w.p.pose = 'hand';
        pets.hold(i, 3, w.p.root.position);
        fx.floatText(pp.clone().setY(1.1), '♥', '#FF8FB1', 0.45);
        setTimeout(() => fx.floatText(pp.clone().setY(1.3), '♥', '#FF8FB1', 0.45), 500);
        w.wait = { t: 2.8, fn: () => ((w.p.pose = 'idle'), (w.p.lookAt = null), w.p.setPath([back])) };
      });
    } else if (r < 0.78) {
      // kletsen met iemand in de buurt
      const o = walkers.find((q) => q !== w && !q.wait && Math.abs(q.p.root.position.x - w.p.root.position.x) < 4);
      if (!o) return;
      const mid = w.p.root.position.clone().add(o.p.root.position).multiplyScalar(0.5);
      w.p.path = [];
      o.p.path = [];
      w.p.lookAt = o.p.root.position.clone();
      o.p.lookAt = w.p.root.position.clone();
      fx.floatText(mid.clone().setY(2.5), pick(['💬', '😄', '👋']), '#FFFFFF', 0.3);
      const t1 = rand(2.5, 4.5);
      w.wait = { t: t1, fn: () => ((w.p.lookAt = null), w.p.setPath([back])) };
      o.wait = { t: t1, fn: () => ((o.p.lookAt = null), o.p.setPath([new THREE.Vector3(22 * o.dir, 0, o.p.root.position.z)])) };
    }
  }

  function decide(w) {
    w.decided = true;
    const a = Math.min(0.95, eco.attraction(state, getWeather()) * (sim.hooks.attractMult?.() ?? 1));
    if (Math.random() > a) {
      if (theme !== 'moon' && Math.random() < 0.5) activity(w);
      return;
    }
    // wil binnenkomen
    const side = w.p.root.position.x < 0 ? 0 : 1;
    const c = sim.spawn(false, { person: w.p, side, from: w.p.root.position.clone() });
    if (c) {
      walkers.splice(walkers.indexOf(w), 1);
      fx.heart(w.p.root.position.clone().setY(2.1));
    } else {
      // rij vol: teleurgesteld door
      eco.stat(state, 'lostCustomers');
      if (time - lostShown > 2.5) {
        lostShown = time;
        fx.floatText(w.p.root.position.clone().setY(2.3), t('street.busy'), '#FF6B6B', 0.38);
        bus.emit('lostCustomer');
      }
    }
  }

  /* ---- fietsers ---- */
  const bikes = [];
  let bikeT = rand(2, 5);
  function spawnBike() {
    if (Math.random() < 0.45) setTimeout(() => audio.play('bell'), 1500 + Math.random() * 2500);
    const dir = Math.random() < 0.5 ? 1 : -1;
    const g = new THREE.Group();
    const tyre = toon(0x2e2e33);
    const wheels = [-0.45, 0.45].map((dx) => {
      const w = M(new THREE.TorusGeometry(0.3, 0.035, 6, 14), tyre, dx, 0.32, 0);
      g.add(w);
      return w;
    });
    const fr = toon(pick([0x2f3e55, 0x6b2d2d, 0x7f9f8c, 0xd9c7a8, 0x2e2e33]));
    g.add(M(new THREE.BoxGeometry(0.9, 0.05, 0.05), fr, 0, 0.58, 0));
    g.add(M(new THREE.BoxGeometry(0.05, 0.42, 0.05), fr, -0.18, 0.52, 0));
    g.add(M(new THREE.BoxGeometry(0.05, 0.48, 0.05), fr, 0.38, 0.58, 0));
    const rider = makeCustomer();
    rider.pose = 'sit';
    rider.root.position.set(-0.12, 0.12, 0);
    rider.root.rotation.y = Math.PI / 2;
    g.add(rider.root);
    g.rotation.y = dir > 0 ? 0 : Math.PI;
    g.position.set(-28 * dir, 0, dir > 0 ? 14.35 : 14.75);
    scene.add(g);
    bikes.push({ g, dir, sp: rand(2.8, 4.2), wheels, rider });
  }

  /* ---- auto's ---- */
  const CAR_MODELS = ['taxi', 'sedan', 'van'];
  function spawnCar() {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const c = prop(pick(CAR_MODELS), 1.15, toonify);
    c.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    c.position.set(-26 * dir, 0, dir > 0 ? 14.0 : 15.1);
    scene.add(c);
    cars.push({ o: c, dir, speed: rand(5, 7.5) });
  }

  function update(dt) {
    time += dt;
    if (theme === 'moon') return;
    // voorbijgangers
    walkT -= dt;
    if (walkT <= 0 && walkers.length < CONFIG.street.maxPassersby) {
      spawnWalker();
      walkT = rand(...CONFIG.street.passerbyEvery) / (getWeather() === 'rain' ? 0.7 : 1);
    }
    for (let i = walkers.length - 1; i >= 0; i--) {
      const w = walkers[i];
      if (w.wait) {
        w.wait.t -= dt;
        if (w.wait.t <= 0) {
          const f = w.wait.fn;
          w.wait = null;
          f();
        }
      }
      w.p.update(dt);
      avoidObstacles(w.p.root.position);
      if (w.wait) continue;
      if (!w.decided && (w.dir > 0 ? w.p.root.position.x > w.decideX : w.p.root.position.x < w.decideX)) {
        decide(w);
        if (!walkers.includes(w)) continue;
      }
      if (!w.p.path.length) {
        scene.remove(w.p.root);
        walkers.splice(i, 1);
      }
    }
    // fietsers op straat
    bikeT -= dt;
    if (bikeT <= 0) {
      bikeT = rand(6, 14);
      spawnBike();
    }
    for (let i = bikes.length - 1; i >= 0; i--) {
      const bk = bikes[i];
      bk.g.position.x += bk.dir * bk.sp * dt;
      bk.wheels.forEach((wh) => (wh.rotation.z -= bk.dir * bk.sp * dt * 3));
      bk.rider.update?.(dt);
      if (Math.abs(bk.g.position.x) > 28) {
        scene.remove(bk.g);
        bikes.splice(i, 1);
      }
    }
    // auto's
    carT -= dt;
    if (carT <= 0) {
      spawnCar();
      carT = rand(5, 11);
    }
    for (let i = cars.length - 1; i >= 0; i--) {
      const c = cars[i];
      c.o.position.x += c.dir * c.speed * dt;
      c.o.position.y = Math.abs(Math.sin(time * 18 + i)) * 0.02;
      if (Math.abs(c.o.position.x) > 27) {
        scene.remove(c.o);
        cars.splice(i, 1);
      }
    }
    // Bolle de promotor loopt heen en weer en deelt folders uit
    if (promoter.group.visible) {
      promoter.update(dt);
      const pg = promoter.group.position;
      promo.flyerT -= dt;
      if (promo.flyerT <= 0) {
        promo.flyerT = rand(1.2, 2.2);
        fx.flyer?.(pg.clone().setY(1.2));
      }
    }
    // stoepbord wiebelt, neon knippert
    board.rotation.z = Math.sin(time * 2) * 0.02;
    if (neon.visible) neon.userData.flicker?.(time);
    balloons.children.forEach((b, i) => b.userData.bob && (b.position.y = b.userData.bob + Math.sin(time * 2 + i) * 0.06));
  }

  return {
    update,
    /** testhaak: een voorbijganger iets laten doen (r kiest de activiteit) */
    _act: (r) => {
      const w = walkers.find((q) => !q.wait && q.p.root.visible && Math.abs(q.p.root.position.x) < 14);
      if (w) {
        w.decided = true;
        activity(w, r);
      }
      return !!w;
    },
    _walkers: () => walkers.map((w) => ({ pose: w.p.pose, x: w.p.root.position.x, z: w.p.root.position.z, wait: !!w.wait })),
    boardHit: () => (board.visible ? [board.userData.hit] : []),
    attraction: () => Math.min(0.95, eco.attraction(state, getWeather()) * (sim.hooks.attractMult?.() ?? 1)),
  };
}

/* ---------------- modellen ---------------- */

function buildBoard() {
  const g = new THREE.Group();
  const front = new THREE.Group();
  front.add(M(rbox(1.0, 1.25, 0.08, 0.05), toon(PAL.choc), 0, 0.68, 0));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.08), new THREE.MeshBasicMaterial({ map: boardTexture(), transparent: true }));
  sign.material.userData.outlineParameters = { visible: false };
  sign.position.set(0, 0.68, 0.05);
  front.add(sign);
  front.rotation.x = -0.22;
  front.position.z = 0.15;
  g.add(front);
  const back = M(rbox(1.0, 1.25, 0.08, 0.05), toon(PAL.choc), 0, 0.68, -0.15);
  back.rotation.x = 0.22;
  g.add(back);
  const hit = hitbox(1.6, 1.8, 1.2, { type: 'marketing' });
  hit.position.y = 0.8;
  g.add(hit);
  g.userData.hit = hit;
  // grotere stoepborden bij hoger niveau
  g.userData.level = (l) => g.scale.setScalar(1 + Math.max(0, l - 1) * 0.08);
  return g;
}

function boardTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const x = c.getContext('2d');
  x.fillStyle = '#2E3B33';
  x.fillRect(0, 0, 256, 320);
  x.strokeStyle = '#E9A955';
  x.lineWidth = 10;
  x.strokeRect(8, 8, 240, 304);
  x.fillStyle = '#F5EEE3';
  x.textAlign = 'center';
  x.font = '700 52px ScoopCoin, Outfit, sans-serif';
  x.fillText('IJS!', 128, 78);
  x.font = '600 30px ScoopCoin, Outfit, sans-serif';
  x.fillText('vers geschept', 128, 120);
  // hoorntje
  x.fillStyle = '#E9A955';
  x.beginPath();
  x.moveTo(98, 190);
  x.lineTo(158, 190);
  x.lineTo(128, 290);
  x.closePath();
  x.fill();
  x.fillStyle = '#CF7A62';
  x.beginPath();
  x.arc(128, 175, 34, 0, Math.PI * 2);
  x.fill();
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

function buildBalloons() {
  const g = new THREE.Group();
  const cols = [PAL.aardbei, PAL.mint, PAL.mango, 0xb39ddb, 0xffffff];
  for (const x of [-1.2, 1.2]) g.add(M(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6), toon(PAL.white), x, 1.3, 0));
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    const b = M(new THREE.SphereGeometry(0.22, 12, 10), toon(cols[i % cols.length]), -Math.cos(a) * 1.2, 2.6 + Math.sin(a) * 0.9, 0);
    b.scale.y = 1.15;
    b.userData.bob = b.position.y;
    g.add(b);
  }
  return g;
}

function buildNeon() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map: signTexture('OPEN'), transparent: true, color: 0xffb3d9 });
  mat.userData.outlineParameters = { visible: false };
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.47), mat);
  g.add(p);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.7), new THREE.MeshBasicMaterial({ color: 0xff8fb1, transparent: true, opacity: 0.35 }));
  glow.material.userData.outlineParameters = { visible: false };
  glow.position.z = -0.01;
  g.add(glow);
  g.userData.flicker = (t) => (glow.material.opacity = 0.28 + Math.abs(Math.sin(t * 3)) * 0.18 + (Math.random() < 0.01 ? -0.2 : 0));
  return g;
}
