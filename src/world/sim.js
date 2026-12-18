// Het leven in de zaak: klanten komen, wachten, bestellen; personeel schept, levert af en ruimt tafels af.
import * as THREE from 'three';
import { avoidObstacles } from './obstacles.js';
import gsap from 'gsap';
import { toon } from './materials.js';
import { CONFIG } from '../config.js';
import { LAYOUT, route } from './layout.js';
import { makeCustomer, makeOwner, makeWorker, makeCone } from './characters.js';
import * as CHARS from './characters.js';
import { orderBubbleTexture, menuBubbleTexture, spriteFrom, creationBubbleTexture } from './sprites.js';
import { makeMenuItem } from './hall.js';
import { decorEffects } from '../game/decor.js';
import { counterCount, inWall } from '../game/floor.js';
import * as ST from '../game/staff.js';
import * as CR from '../game/creations.js';
import * as SEA from '../game/seasons.js';
import * as eco from '../game/economy.js';
import { bus } from '../bus.js';
import { equipped, brandColor } from '../game/cosmetics.js';
import { money, t } from '../i18n.js';

const rand = (a, b) => a + Math.random() * (b - a);
const BUBBLE_Y = 2.45;

export function createSim({ scene, overlay, state, fx, audio, vitrines }) {
  const customers = [];
  const spots = LAYOUT.spots.map(() => null);
  const seats = LAYOUT.tables.flatMap((t, ti) => t.seats.map((p) => ({ p, table: t.pos, ti, who: null })));
  const bubbleTex = Object.fromEntries(CONFIG.flavors.map((f) => [f.id, orderBubbleTexture(f.color)]));
  const countTex = {};
  const bubbleFor = (flavor, n) => (n > 1 ? (countTex[flavor + n] ??= orderBubbleTexture(eco.flavorDef(flavor).color, n)) : bubbleTex[flavor]);
  let spawnTimer = 0.3;
  let warmup = 2;
  let sinceSpawn = 99;
  let time = 0;
  let combo = 0,
    lastServe = -99;
  const hooks = { spawnMult: () => 1, onServe: null, decorate: null, weather: () => 'none' }; // voor weer/events/specials (B4)
  const menuTex = {};
  const crTex = {};
  bus.on('creation', (k) => delete crTex[k]);
  const menuBubble = (id) => (menuTex[id] ??= menuBubbleTexture(id));

  /* ================= personeel ================= */
  function makeStaff(person, kind, home, speed) {
    person.root.position.copy(home);
    person.speed = speed;
    person.lookAt = new THREE.Vector3(home.x, 0, 6);
    scene.add(person.root);
    const stackRoot = new THREE.Group();
    stackRoot.position.set(0, 1.0, 0.4);
    person.body.add(stackRoot);
    return { p: person, kind, home, baseSpeed: speed, task: null, tasks: [], cones: [], stackRoot, queue: [], state: 'idle', wait: null };
  }
  const hatC = equipped(state.G, 'hat');
  const staffColor = brandColor(state.G, 'staff');
  const owner = makeStaff(makeOwner(hatC?.hat ?? 'chef', hatC?.color, state.G.avatar), 'owner', LAYOUT.ownerHome, CONFIG.staff.ownerWalkSpeed);
  owner.boostUntil = 0;
  owner.mode = 'auto';
  owner.p.hit.userData.tap = { type: 'owner' };
  let stack = null; // stapel van het eigen poppetje (player.js)
  const boosted = (s) => s.kind === 'owner' && time < s.boostUntil;
  const workers = [];
  for (let i = 0; i < state.workers; i++) workers.push(Object.assign(makeStaff(makeWorker(i, staffColor), 'worker', LAYOUT.workerHomes[i], CONFIG.staff.walkSpeed), { index: i }));
  // taak van een medewerker: 'all' | 'scoop' | 'serve' | 'cash' (de eigenaar doet altijd alles)
  const roleOf = (s) => (s.kind === 'worker' ? eco.roleOf(state, s.index) : 'all');
  const hasRole = (r) => workers.some((w) => roleOf(w) === r && w.state !== 'arriving');

  bus.on('hire', (n) => {
    const i = n - 1;
    const s = makeStaff(makeWorker(i, staffColor), 'worker', LAYOUT.workerHomes[i], CONFIG.staff.walkSpeed);
    s.index = i;
    s.p.root.position.copy(LAYOUT.staffDoor);
    s.state = 'arriving';
    s.p.pose = 'cheer';
    fx.confetti(LAYOUT.staffDoor.clone().setY(1.6), 46);
    s.wait = {
      t: 0.9,
      fn: () => {
        s.p.pose = 'idle';
        s.p.setPath(route(s.p.root.position, s.home), () => {
          s.state = 'idle';
          s.p.lookAt = new THREE.Vector3(s.home.x, 0, 6);
        });
      },
    };
    workers.push(s);
  });

  // eigen poppetje opnieuw aankleden (Stijl → Jij)
  bus.on('avatar', () => {
    const hc = equipped(state.G, 'hat');
    const np = makeOwner(hc?.hat ?? 'chef', hc?.color, state.G.avatar);
    np.root.position.copy(owner.p.root.position);
    np.speed = owner.p.speed;
    np.lookAt = owner.p.lookAt;
    np.path = owner.p.path;
    np.onArrive = owner.p.onArrive;
    scene.remove(owner.p.root);
    scene.add(np.root);
    np.body.add(owner.stackRoot);
    np.hit.userData.tap = { type: 'owner' };
    owner.p = np;
    fx.confetti(np.root.position.clone().setY(2.2), 30);
  });

  bus.on('staffLevel', (i, lvl) => {
    const w = workers.find((x) => x.index === i);
    if (!w) return;
    fx.floatText(w.p.root.position.clone().setY(2.8), t('staff.lvlUp', { n: lvl }), '#F2C14E', 0.5);
    fx.confetti(w.p.root.position.clone().setY(2.2), 25);
  });
  bus.on('roles', (i) => {
    const w = workers.find((x) => x.index === i);
    if (w && (w.state === 'cashier' || w.state === 'toCashier') && roleOf(w) !== 'cash') {
      w.state = 'idle';
      w.p.path = [];
      w.p.onArrive = null;
    }
  });

  function setStaffSpeed(s) {
    const base = s.kind === 'owner' ? CONFIG.staff.ownerWalkSpeed : CONFIG.staff.walkSpeed;
    const roleWalk = CONFIG.staff.roles[roleOf(s)]?.walkMult || 1;
    const own = s.kind === 'owner' ? eco.ownerMult(state, 'walk') : 1;
    s.p.speed = base * eco.walkMult(state) * roleWalk * own * (boosted(s) ? CONFIG.tap.boostWalk : 1);
  }

  function goHome(s) {
    s.state = 'toHome';
    s.p.pose = 'idle';
    s.p.lookAt = null;
    s.p.setPath(route(s.p.root.position, s.home), () => {
      s.state = 'idle';
      s.p.lookAt = new THREE.Vector3(s.home.x, 0, 6);
    });
  }

  function claim(c, s) {
    c.claimedBy = s;
    if (c.bubble) {
      gsap.to(c.bubble.material, { opacity: 0.55, duration: 0.2 });
      gsap.to(c.bubble.scale, { x: c.bubbleBase * 0.8, y: c.bubbleBase * 0.8, duration: 0.2 });
    }
  }
  function unclaim(c) {
    c.claimedBy = null;
    c.tapped = false;
    if (c.bubble) {
      gsap.to(c.bubble.material, { opacity: 1, duration: 0.2 });
      gsap.to(c.bubble.scale, { x: c.bubbleBase, y: c.bubbleBase, duration: 0.2 });
    }
  }

  function findOrder(s) {
    let best = null;
    for (const c of customers) if (c.state === 'waiting' && !c.claimedBy && !c.ready && (!best || c.waitStart < best.waitStart)) best = c;
    if (best) claim(best, s);
    return best;
  }
  /** klaargezet ijsje op de toonbank dat nog naar de klant moet */
  function findReady(s) {
    let best = null;
    for (const c of customers) if (c.state === 'waiting' && !c.claimedBy && c.ready && (!best || c.waitStart < best.waitStart)) best = c;
    if (best) claim(best, s);
    return best;
  }
  function startDeliverReady(s, c) {
    if (c.claimedBy !== s) claim(c, s);
    s.tasks = [];
    s.task = c;
    s.state = 'toSpot';
    s.p.pose = 'idle';
    s.p.lookAt = null;
    s.p.setPath(route(s.p.root.position, LAYOUT.spots[c.spot].staff), () => {
      s.state = 'handing';
      s.p.lookAt = new THREE.Vector3(c.p.root.position.x, 0, 6);
      s.p.pose = 'hand';
      s.wait = {
        t: CONFIG.staff.handOverTime * 0.7,
        fn: () => {
          s.p.pose = 'idle';
          s.task = null;
          s.state = 'idle';
          if (c.state === 'waiting' && c.ready) {
            const m = c.ready;
            c.ready = null;
            m.parent?.remove(m);
            serve(c, m, c.tapped ? CONFIG.tap.tip : 0);
            if (c.tapped) {
              eco.stat(state, 'selfServed');
              bus.emit('playerServed');
            }
          } else if (c.claimedBy === s) unclaim(c);
          nextTask(s);
        },
      };
    });
  }
  function dropReady(c) {
    if (!c.ready) return;
    const m = c.ready;
    c.ready = null;
    gsap.to(m.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.3, onComplete: () => m.parent?.remove(m) });
  }
  function goCashier(s) {
    s.state = 'toCashier';
    s.p.pose = 'idle';
    s.p.lookAt = null;
    s.p.setPath(route(s.p.root.position, LAYOUT.cashierSpot), () => {
      s.state = 'cashier';
      s.p.lookAt = new THREE.Vector3(LAYOUT.cashierSpot.x, 0, 6);
    });
  }
  /** iets te doen zoeken, afhankelijk van de taak */
  function pickWork(s) {
    const role = roleOf(s);
    if (role === 'cash') {
      goCashier(s);
      return true;
    }
    if (role !== 'scoop') {
      const r = findReady(s);
      if (r) return startDeliverReady(s, r), true;
    }
    // serveerders: eerst de tafels; de rest: eerst de toonbank
    if (role === 'serve') {
      const m = findMenuOrder(s);
      if (m) return startMenuTask(s, m), true;
    }
    if (role !== 'serve') {
      const c = findOrder(s);
      if (c) return startTask(s, c), true;
    }
    if (role !== 'scoop') {
      const m = findMenuOrder(s);
      if (m) return startMenuTask(s, m), true;
    }
    if (role !== 'scoop' && tryClean(s)) return true;
    return false;
  }

  // ---- cones in handen/op het dienblad van een medewerker ----
  function giveCone(s, mesh) {
    s.cones.push(mesh);
    if (s.cones.length === 1 && s.tasks.length <= 1) s.p.hold(mesh);
    else {
      if (s.p.holding) {
        const h = s.p.drop();
        s.stackRoot.add(h);
      }
      s.stackRoot.add(mesh);
      s.p.carrying = true;
    }
    layoutStaffStack(s);
  }
  function takeCone(s) {
    const m = s.cones.shift();
    if (!m) return null;
    if (s.p.holding === m) s.p.drop();
    else s.stackRoot.remove(m);
    layoutStaffStack(s);
    return m;
  }
  function layoutStaffStack(s) {
    s.stackRoot.children.forEach((m, i) => {
      m.position.set(0, i * 0.34, 0);
      m.rotation.set(0, 0, 0);
    });
    s.p.carrying = s.stackRoot.children.length > 0;
  }
  function clearCones(s) {
    while (s.cones.length) takeCone(s);
    s.p.carrying = false;
  }

  function nextTask(s) {
    if (s.kind === 'owner' && s.mode === 'manual') return;
    if (s.kind === 'owner' && tryDeliverStack()) return;
    let c = null;
    if (s.kind === 'owner') {
      while (s.queue.length && !c) {
        const q = s.queue.shift();
        if (q.state === 'waiting' || (q.state === 'sitting' && q.order && q.order.by === s)) c = q;
      }
    }
    if (c) return c.state === 'sitting' ? startMenuTask(s, c) : c.ready ? startDeliverReady(s, c) : startTask(s, c);
    if (pickWork(s)) return;
    s.task = null;
    goHome(s);
  }

  function startTask(s, c) {
    const cap = s.kind === 'worker' ? eco.workerCapacity(state) + Math.round(ST.traitPower(state, s.index, 'carry')) : 1;
    s.tasks = [c];
    s.task = c;
    if (cap > 1)
      for (const q of customers) {
        if (s.tasks.length >= cap) break;
        if (q !== c && q.state === 'waiting' && !q.claimedBy && q.flavor === c.flavor) {
          claim(q, s);
          s.tasks.push(q);
        }
      }
    const fi = eco.flavorIndex(c.flavor);
    const target = LAYOUT.scoop[fi];
    s.state = 'toVitrine';
    s.p.pose = 'idle';
    s.p.lookAt = null;
    s.p.setPath(route(s.p.root.position, target), () => {
      s.state = 'scooping';
      s.p.pose = 'scoop';
      if (s.kind === 'owner' || Math.random() < 0.35) audio.play('scoop');
      s.p.lookAt = new THREE.Vector3(target.x, 0, -6);
      s.scoopLeft = s.tasks.length;
      s.scoopT = eco.scoopTime(state, c.flavor);
      s.sprT = 0.1;
    });
  }

  // zichtbaar scheppen: een bal ijs vliegt in een boogje van de bak naar de hand
  const scoopBallGeo = new THREE.SphereGeometry(0.12, 12, 10);
  function scoopArc(s, flavor) {
    if (!s.p?.hand || window.__calm) return;
    const v = vitrines[eco.flavorIndex(flavor)]?.body;
    if (!v) return;
    const from = v.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 1.35, 0));
    const ball = new THREE.Mesh(scoopBallGeo, toon(eco.flavorDef(flavor).color));
    ball.position.copy(from);
    scene.add(ball);
    const o = { k: 0 };
    gsap.to(o, {
      k: 1,
      duration: 0.32,
      ease: 'power1.in',
      onUpdate: () => {
        const to = s.p.hand.getWorldPosition(new THREE.Vector3());
        ball.position.lerpVectors(from, to, o.k);
        ball.position.y += Math.sin(o.k * Math.PI) * 0.55;
        ball.scale.setScalar(1 - o.k * 0.35);
      },
      onComplete: () => {
        scene.remove(ball);
        ball.material.dispose();
        fx.sparkle?.(s.p.hand.getWorldPosition(new THREE.Vector3()), 4, 0.25);
      },
    });
  }
  function finishOneScoop(s) {
    const flavor = s.task.flavor;
    scoopArc(s, flavor);
    audio.play('pop');
    const cone = makeCone(eco.flavorDef(flavor).color);
    giveCone(s, cone);
    gsap.from(cone.scale, { x: 0.2, y: 0.2, z: 0.2, duration: 0.35, ease: 'back.out(3)' });
    const v = vitrines[eco.flavorIndex(flavor)].body;
    gsap.fromTo(v.scale, { y: 0.94 }, { y: 1, duration: 0.35, ease: 'elastic.out(1,0.4)' });
    s.scoopLeft--;
    if (s.scoopLeft > 0) {
      s.scoopT = eco.scoopTime(state, flavor);
      return;
    }
    s.p.pose = 'idle';
    deliverNext(s);
  }

  function deliverNext(s) {
    // klanten die intussen al geholpen zijn vallen af (cone gaat weg)
    while (s.tasks.length && (s.tasks[0].state !== 'waiting' || s.tasks[0].claimedBy !== s)) {
      s.tasks.shift();
      const m = takeCone(s);
      if (m) fx.sprinkles(s.p.root.position.clone().setY(1.2), 3);
    }
    if (!s.tasks.length) {
      clearCones(s);
      s.task = null;
      s.state = 'idle';
      return nextTask(s);
    }
    const c = (s.task = s.tasks[0]);
    s.state = 'toSpot';
    const putReady = roleOf(s) === 'scoop' && hasRole('serve') && !c.tapped;
    s.p.setPath(route(s.p.root.position, LAYOUT.spots[c.spot].staff), () => {
      if (putReady) {
        s.state = 'handing';
        s.p.pose = 'hand';
        s.p.lookAt = new THREE.Vector3(LAYOUT.spots[c.spot].staff.x, 0, 6);
        s.wait = { t: 0.25, fn: () => placeReady(s, c) };
        return;
      }
      s.state = 'handing';
      s.p.lookAt = new THREE.Vector3(c.p.root.position.x, 0, 6);
      s.p.pose = 'hand';
      s.wait = { t: CONFIG.staff.handOverTime, fn: () => handOver(s, c) };
    });
  }

  function placeReady(s, c) {
    s.p.pose = 'idle';
    s.tasks.shift();
    const cone = takeCone(s);
    if (cone && c.state === 'waiting' && !c.ready) {
      const sp = LAYOUT.spots[c.spot];
      cone.position.set(sp.staff.x - 0.35, 1.12, sp.mat.z - 0.05);
      cone.rotation.set(0, 0, 0);
      scene.add(cone);
      gsap.from(cone.position, { y: 1.5, duration: 0.25, ease: 'bounce.out' });
      c.ready = cone;
      unclaim(c);
      audio.play('pop');
    } else if (cone) cone.parent?.remove(cone);
    deliverNext(s);
  }

  function handOver(s, c) {
    s.p.pose = 'idle';
    s.tasks.shift();
    if (c.state === 'waiting') {
      const cone = takeCone(s);
      const friendly = s.kind === 'worker' ? ST.traitPower(state, s.index, 'tip') : 0;
      serve(c, cone, c.tapped ? CONFIG.tap.tip * eco.ownerMult(state, 'tip') * streakMult() : friendly);
      if (s.kind === 'worker') ST.gainXp(state, s.index, 1);
      if (c.tapped) {
        eco.stat(state, 'selfServed');
        bus.emit('playerServed');
      }
    }
    deliverNext(s);
  }

  /** Klant krijgt zijn ijsje en betaalt (prijs + fooi) op de toonbank. */
  function serve(c, cone, tipFactor) {
    // grote bestelling (bezorgfiets, raket): pas betalen bij het laatste hoorntje
    if (c.need > 1) {
      c.need--;
      if (cone) cone.parent?.remove(cone);
      c.delivered = (c.delivered || 0) + 1;
      fx.floatText(c.p.root.position.clone().setY(2.9), t('fx.more', { n: c.need }), '#FFFFFF', 0.4);
      fx.sprinkles(c.p.root.position.clone().setY(1.6), 6);
      audio.play('pop');
      if (c.bubble) c.bubble.material.map = bubbleFor(c.flavor, c.need);
      unclaim(c);
      return;
    }
    if (c.delivered) c.payMult = (c.payMult || 1) * (c.delivered + 1);
    eco.rateSample(state, 'speed', Math.max(0, Math.min(1, 1.2 - (time - (c.waitStart ?? time)) / (c.patience ?? CONFIG.customers.patience))));
    if (cone) c.p.hold(cone);
    if (Math.random() < 0.35) fx.floatText(c.p.root.position.clone().setY(3.0), ['😋', '❤️', '🤩', '🍦', '😍'][Math.floor(Math.random() * 5)], '#FFFFFF', 0.35);
    // combo: snel achter elkaar helpen
    combo = time - lastServe < CONFIG.combo.window ? Math.min(combo + 1, CONFIG.combo.max + 1) : 1;
    lastServe = time;
    const comboMult = 1 + (combo - 1) * CONFIG.combo.step;
    bus.emit('combo', combo, comboMult);
    if (combo === 5) eco.stat(state, 'combo5');
    // meer bakken in de vitrine: soms neemt een klant er een tweede bol bij
    if (Math.random() < eco.doubleChance(state, c.flavor)) {
      c.payMult = (c.payMult || 1) * 2;
      fx.floatText(c.p.root.position.clone().setY(3.5), t('vit.double'), '#F2C14E', 0.4);
    }
    const crD = c.creation && state.G.creations?.[c.creation];
    const isFav = c.flavor === SEA.favFlavor(state);
    if (isFav && SEA.countFav(state.G)) bus.emit('toastSeason');
    const base = eco.priceOf(state, c.flavor) * (c.payMult || 1) * comboMult * (c.spot >= 0 ? eco.cntMult(state, c.spot) : 1) * (crD ? CR.priceMult(crD.stars) : 1) * (isFav ? 1 + SEA.FAV_PRICE : 1);
    if (crD) {
      crD.sold = (crD.sold || 0) + 1;
      eco.stat(state, 'creationsSold');
      fx.floatText(c.p.root.position.clone().setY(3.2), CR.nameOf(crD.base, crD.mix, crD.top, t), '#F2C14E', 0.4);
    }
    const tipBonus = (1 + eco.bonus(state, 'tip')) * decorEffects(state).tips * (c.perfect ? 2 : 1);
    const tip = tipFactor ? Math.max(1, Math.round(base * tipFactor * tipBonus)) : 0;
    const cashier = eco.hasCashier(state) ? workers.find((w) => roleOf(w) === 'cash' && w.state === 'cashier') : null;
    const upsell = cashier ? base * CONFIG.staff.roles.cash.upsell : 0;
    const price = Math.round((base + upsell) * 100) / 100 + tip;
    const spot = c.spot;
    eco.addCounterCash(state, spot, price, c.flavor);
    if (cashier) {
      eco.collectCounterCash(state, spot);
      cashier.p.pose = 'hand';
      cashier.wait = { t: 0.4, fn: () => (cashier.p.pose = 'idle') };
      bus.emit('cashierCollect', spot, price);
    }
    const mat = LAYOUT.spots[spot].mat;
    // munt-pop: hoe langer je combo, hoe hoger het muntje klinkt en hoe groter het bedrag
    const cb = Math.min(combo, 12);
    fx.coins(mat.clone().setY(1.15), (tip ? 8 : 5) + Math.min(6, cb - 1));
    // combo-mijlpalen: een klein feestje bij 5, 10, 20 en 30 klanten op rij
    if ([5, 10, 20, 30].includes(combo)) {
      fx.confetti(mat.clone().setY(2.4), combo >= 20 ? 60 : 30);
      fx.floatText(mat.clone().setY(3.3), t('combo.big', { n: combo }), '#FF8FB1', 0.62);
      audio.play('upgrade');
    }
    fx.floatText(mat.clone().setY(1.75), '+' + money(base), '#FFC857', 0.55 + Math.min(0.3, (cb - 1) * 0.03));
    // combo: toonhoogte stijgt rustig, maximaal ± 6 halve tonen
    if (cb >= 2) setTimeout(() => audio.play('coin', Math.min(1.41, 0.94 + (cb - 2) * 0.06)), 90);
    if (cb >= 3) fx.floatText(mat.clone().setY(2.9), t('fx.combo', { n: cb }), cb >= 8 ? '#FF8FB1' : '#FFFFFF', 0.36 + Math.min(0.2, cb * 0.015));
    if (tip) fx.floatText(mat.clone().setY(2.35), '+' + money(tip) + ' ' + t('fx.tip'), '#8EE3D0', 0.42);
    fx.heart(c.p.root.position.clone().setY(2.1));
    // blije gezichten: af en toe een emoji boven het hoofd, en een klein huppeltje
    if (Math.random() < 0.4) {
      const em = ['😋', '😍', '🤩', '🥰', '😄', '🍦'][Math.floor(Math.random() * 6)];
      setTimeout(() => fx.floatText(c.p.root.position.clone().setY((c.p.lift || 0) + 2.7), em, '#FFFFFF', 0.5), 350);
      if (c.p.body) gsap.fromTo(c.p.body.position, { y: 0 }, { y: 0.25, duration: 0.18, yoyo: true, repeat: 1, ease: 'power1.out' });
    }
    audio.play('cash');
    hooks.onServe?.(c, price);
    leave(c);
  }

  // ---- eigenaar: stapel afleveren in automatische stand ----
  function tryDeliverStack() {
    if (!stack?.count()) return false;
    let best = null;
    for (const q of customers)
      if (q.state === 'waiting' && (!q.claimedBy || q.claimedBy === owner) && stack.has(q.flavor) && (!best || q.waitStart < best.waitStart)) best = q;
    if (!best) return false;
    claim(best, owner);
    owner.task = best;
    owner.state = 'toSpot';
    owner.p.pose = 'idle';
    owner.p.setPath(route(owner.p.root.position, LAYOUT.spots[best.spot].staff), () => {
      owner.state = 'handing';
      owner.p.lookAt = new THREE.Vector3(best.p.root.position.x, 0, 6);
      owner.wait = {
        t: 0.15,
        fn: () => {
          if (best.state === 'waiting') serve(best, stack.take(best.flavor), CONFIG.player.tip);
          owner.task = null;
          owner.state = 'idle';
          nextTask(owner);
        },
      };
    });
    return true;
  }

  /* ================= tafels afruimen ================= */
  function tryClean(s) {
    const ti = state.dirty.findIndex((d, i) => d && !cleaningBy[i]);
    if (ti < 0) return false;
    cleaningBy[ti] = s;
    const tp = LAYOUT.tables[ti].pos;
    const spot = new THREE.Vector3(tp.x, 0, tp.z + 1.15);
    s.state = 'toClean';
    s.p.pose = 'idle';
    s.p.lookAt = null;
    s.p.setPath(route(s.p.root.position, spot), () => {
      s.state = 'cleaning';
      s.p.lookAt = tp.clone();
      s.p.pose = 'scoop';
      s.wait = {
        t: 0.8 / (1 + (s.kind === 'worker' ? ST.traitPower(state, s.index, 'clean') : 0)),
        fn: () => {
          if (s.kind === 'worker') {
            ST.gainXp(state, s.index, 1);
            if (ST.traitPower(state, s.index, 'clean')) eco.rateSample(state, 'clean', 1, 0.05);
          }
          cleanTable(ti, s.kind === 'owner' ? null : s);
          s.p.pose = 'idle';
          s.state = 'idle';
          nextTask(s);
        },
      };
    });
    return true;
  }
  const cleaningBy = Array(CONFIG.tables).fill(null);
  function cleanTable(ti) {
    cleaningBy[ti] = null;
    if (!state.dirty[ti]) return false;
    const tip = state.tableTips[ti];
    state.dirty[ti] = false;
    state.tableTips[ti] = 0;
    state.cleaned++;
    const tp = LAYOUT.tables[ti].pos;
    fx.sprinkles(tp.clone().setY(1.1), 10);
    fx.floatText(tp.clone().setY(1.9), t('fx.clean'), '#8EE3D0', 0.42);
    if (tip > 0) {
      eco.earn(state, tip, 'tip');
      fx.floatText(tp.clone().setY(2.5), '+' + money(tip), '#FFC857');
      audio.play('coin');
    }
    bus.emit('tableClean', ti);
    return true;
  }

  /* ================= zelf spelen ================= */
  function takeManual() {
    if (owner.mode === 'manual') return;
    owner.mode = 'manual';
    const c = owner.task;
    if (owner.p.holding && c) stack?.push(owner.p.drop(), c.flavor);
    else owner.p.drop();
    if (c && c.claimedBy === owner) unclaim(c);
    for (const q of owner.queue) if (q.claimedBy === owner) unclaim(q);
    cleaningBy.forEach((w, i) => w === owner && (cleaningBy[i] = null));
    owner.queue = [];
    owner.task = null;
    owner.tasks = [];
    owner.wait = null;
    owner.state = 'manual';
    owner.p.path = [];
    owner.p.onArrive = null;
    owner.p.pose = 'idle';
    owner.p.lookAt = null;
    owner.p.manual = true;
  }
  function releaseManual() {
    if (owner.mode !== 'manual') return;
    owner.mode = 'auto';
    owner.p.manual = false;
    owner.p.manualMoving = false;
    owner.p.pose = 'idle';
    owner.state = 'idle';
    nextTask(owner);
  }
  function cancelWorkerFor(w, c) {
    const i = w.tasks.indexOf(c);
    if (i >= 0) w.tasks.splice(i, 1);
    const m = takeCone(w);
    void m;
    if (!w.tasks.length) {
      w.wait = null;
      w.task = null;
      w.p.pose = 'idle';
      w.p.path = [];
      clearCones(w);
      w.state = 'idle';
      nextTask(w);
    } else if (w.task === c) {
      w.wait = null;
      deliverNext(w);
    }
  }
  function playerDeliver(c, cone) {
    if (c.state !== 'waiting') return false;
    const prev = c.claimedBy;
    c.claimedBy = owner;
    eco.stat(state, 'selfServed');
    serve(c, cone, CONFIG.player.tip);
    if (prev && prev !== owner) cancelWorkerFor(prev, c);
    bus.emit('playerServed');
    return true;
  }

  /* ================= klanten ================= */
  const inQueue = () => customers.filter((c) => c.state === 'toQueue' || c.state === 'queue');

  function spawn(near = false, opts = {}) {
    if (state.opened === false) return null; // lege zaak: nog dicht
    // nooit als blokje: minstens 1,6 s tussen nieuwe klanten, en eerst de allereerste klant helpen
    if (!opts.force && !opts.extra?.first) {
      if (sinceSpawn < 1.6) return null;
      if (state.served === 0 && !state.firstServedAt && customers.length > 0) return null;
      const since = state.firstServedAt > 1 ? (Date.now() - state.firstServedAt) / 1000 : 999;
      if (since < 90 && Math.random() < 0.66 * (1 - since / 90)) return null; // rustige opbouw na de eerste klant
    }
    const q = inQueue().length;
    if (q >= LAYOUT.queue.length) return null;
    const side = opts.side ?? (Math.random() < 0.5 ? 0 : 1);
    const p = opts.person ?? makeCustomer();
    p.speed = CONFIG.customers.walkSpeed * rand(0.9, 1.15);
    p.path = [];
    p.onArrive = null;
    p.root.position.copy(near ? LAYOUT.entry[side].clone().add(new THREE.Vector3(side ? 1.5 : -1.5, 0, 0.4)) : opts.from ?? LAYOUT.spawn[side]);
    scene.add(p.root);
    const c = { p, state: 'toQueue', qi: q, side, flavor: null, claimedBy: null, bubble: null, spot: -1, wait: null, ...opts.extra };
    if (opts.extra?.hat) p.addHat?.(opts.extra.hat);
    // bijzondere bezoekers voor het verzamelboek
    for (const k of ['critic', 'vip', 'bike', 'rocket', 'tourist'])
      if (opts.extra?.[k]) bus.emit('visitor', k);
    if (opts.extra?.group) bus.emit('visitor', 'group');
    p.hit.userData.tap = { type: 'customer', c };
    customers.push(c);
    sinceSpawn = 0;
    // ieder een iets ander looppad (niet allemaal exact over hetzelfde punt)
    const via = LAYOUT.entry[side].clone().add(new THREE.Vector3(rand(-0.6, 0.6), 0, rand(-0.4, 0.4)));
    p.setPath([via, ...route(via, LAYOUT.queue[q])], () => arriveQueue(c));
    hooks.decorate?.(c);
    return c;
  }

  function arriveQueue(c) {
    c.state = 'queue';
    // achter elkaar: kijk naar wie vóór je staat (de eerste kijkt naar de kassa)
    const ahead = c.qi > 0 ? LAYOUT.queue[c.qi - 1] : LAYOUT.spots[0].stand;
    c.p.lookAt = ahead.clone();
  }

  function advanceQueue() {
    const head = customers.find((c) => c.qi === 0 && c.state === 'queue');
    if (!head) return;
    const free = [];
    spots.forEach((x, i) => !x && i < counterCount(state) && free.push(i));
    if (!free.length) return;
    const s = free[Math.floor(Math.random() * free.length)];
    spots[s] = head;
    head.state = 'toSpot';
    head.spot = s;
    head.qi = -1;
    head.p.lookAt = null;
    head.p.setPath(route(head.p.root.position, LAYOUT.spots[s].stand), () => arriveSpot(head));
    for (const c of inQueue()) {
      c.qi--;
      const target = LAYOUT.queue[c.qi];
      // altijd een echte route (van buiten de rij naar binnen gaat via de deur, nooit door de gevel)
      const path = route(c.p.root.position, target);
      c.state = 'toQueue';
      c.p.setPath(path, () => arriveQueue(c));
    }
  }

  function pickFlavor() {
    const ids = eco.unlockedFlavors(state);
    const fav = SEA.favFlavor(state);
    const weights = ids.map((id, i) => (1 + i * 0.35) * (id === fav && ids.length > 1 ? 2.2 : 1) * (1 + (eco.tubsOf(state, id) - 1) * 0.25));
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ids.length; i++) {
      r -= weights[i];
      if (r <= 0) return ids[i];
    }
    return ids[0];
  }

  function arriveSpot(c) {
    c.state = 'waiting';
    c.waitStart = time;
    c.p.lookAt = new THREE.Vector3(c.p.root.position.x, 0, -6);
    c.flavor = c.flavor ?? pickFlavor();
    // soms bestelt iemand een eigen creatie van de kaart
    if (!c.need && !c.creation && Math.random() < CR.creationChance(state)) {
      const list = CR.onMenu(state);
      const key = list[Math.floor(Math.random() * list.length)];
      const cr = state.G.creations[key];
      c.flavor = cr.base;
      c.creation = key;
    }
    const cr = c.creation && state.G.creations?.[c.creation];
    const b = spriteFrom(
      cr ? (crTex[c.creation] ??= creationBubbleTexture(eco.flavorDef(cr.base).color, CR.MIXINS.find((m) => m.id === cr.mix)?.color || '#fff', CR.TOPPINGS.find((m) => m.id === cr.top)?.color || '#fff', cr.stars)) : bubbleFor(c.flavor, c.need || 1),
      1.05,
    );
    c.bubbleBase = b.scale.x;
    b.userData.tap = { type: 'customer', c };
    b.position.copy(c.p.root.position).setY(BUBBLE_Y);
    overlay.add(b);
    c.bubble = b;
    gsap.from(b.scale, { x: 0.01, y: 0.01, duration: 0.45, ease: 'back.out(2.2)' });
    audio.play('order');
    bus.emit('customerWaiting', c);
  }

  function removeBubble(c) {
    if (!c.bubble) return;
    const b = c.bubble;
    c.bubble = null;
    gsap.to(b.scale, {
      x: 0.01,
      y: 0.01,
      duration: 0.2,
      onComplete: () => {
        overlay.remove(b);
        b.material.dispose();
      },
    });
  }

  function leave(c) {
    const spot = c.spot;
    c.state = 'leaving';
    removeBubble(c);
    c.wait = { t: 0.7, fn: () => (spots[spot] = null) };
    const x = c.p.root.position.x;
    const side = x < -0.1 ? 0 : x > 0.1 ? 1 : Math.random() < 0.5 ? 0 : 1;
    c.side = side;
    const sp = LAYOUT.spots[spot];
    const rr = sp?.rot || 0;
    const step = sp ? sp.stand.clone().add(new THREE.Vector3(Math.sin(rr) * 0.9 + (side ? 0.6 : -0.6) * Math.cos(rr), 0, Math.cos(rr) * 0.9)) : c.p.root.position.clone();
    let seat = null;
    const weather = hooks.weather();
    const sitChance = CONFIG.customers.sitChance + (weather === 'rain' && eco.isBuilt(state, 'hall') ? 0.2 : 0) + (eco.onMenu(state).length ? 0.1 : 0);
    if (!c.noSit && Math.random() < sitChance) {
      const free = seats.filter((se) => !se.who && eco.tableBuilt(state, se.ti) && !state.dirty[se.ti]);
      const inside = free.filter((se) => LAYOUT.tables[se.ti].inside);
      const outside = free.filter((se) => !LAYOUT.tables[se.ti].inside);
      // regen: liefst binnen; zon: liefst buiten; anders willekeurig
      const wantIn = weather === 'rain' ? (decorEffects(state).covered ? 0.5 : 0.9) : weather === 'heat' ? 0.15 : 0.5;
      const pool = inside.length && (Math.random() < wantIn || !outside.length) ? inside : outside.length ? outside : inside;
      seat = pool.find((se) => !LAYOUT.tables[se.ti].inside && Math.sign(se.p.x) === (side ? 1 : -1)) ?? pool[Math.floor(Math.random() * pool.length)] ?? null;
      // in de regen zit niemand graag buiten
      // bij regen alleen binnen, of buiten onder de overkapping (voorste terras)
      if (seat && weather === 'rain' && !LAYOUT.tables[seat.ti].inside && !(decorEffects(state).covered && LAYOUT.tables[seat.ti].pos.z < 7.4)) seat = null;
      // klantwens: soms wil iemand graag onder een parasol, binnen, of in een sfeervolle zaak
      if (seat && Math.random() < 0.28) {
        const fx2 = decorEffects(state);
        const opts = ['shade', 'sfeer'];
        if (eco.isBuilt(state, 'hall')) opts.push('inside');
        c.wish = opts[Math.floor(Math.random() * opts.length)];
        // als er een plek is die de wens vervult, kiest de gast die
        const fits = (se) => (c.wish === 'shade' ? fx2.shaded.has(se.ti) : c.wish === 'inside' ? LAYOUT.tables[se.ti].inside : true);
        const better = free.find(fits);
        if (better && !fits(seat)) seat = better;
        fx.floatText(c.p.root.position.clone().setY(2.6), t('wish.want.' + c.wish), '#F5EEE3', 0.36);
      }
    }
    c.p.lookAt = null;
    if (seat) {
      seat.who = c;
      c.seat = seat;
      c.p.setPath([step, ...route(step, seat.p)], () => {
        c.state = 'sitting';
        c.p.pose = 'sit';
        c.p.lookAt = seat.table.clone();
        const fxD = decorEffects(state);
        const shaded = fxD.shaded.has(seat.ti);
        c.sitT = c.sitMax = rand(CONFIG.customers.sitTimeMin, CONFIG.customers.sitTimeMax) * (shaded ? 1.4 : 1) * (1 + eco.tableStats(state, seat.ti).sit);
        checkWish(c, seat, fxD);
        maybeOrderMenu(c);
      });
    } else {
      c.p.setPath([step, ...route(step, LAYOUT.exitVia[side]), LAYOUT.exit[side]], () => despawn(c));
    }
    bus.emit('customerLeft', c);
  }

  function angryLeave(c) {
    fx.floatText(c.p.root.position.clone().setY(2.9), t('fx.tooLong'), '#FF6B6B', 0.42);
    audio.play('nope');
    state.rep = Math.max(0, (state.rep || 0) - 1);
    combo = 0;
    bus.emit('combo', 0, 1);
    c.noSit = true;
    eco.rateSample(state, 'speed', 0, 0.12);
    dropReady(c);
    leave(c);
  }

  /* ================= klantwensen ================= */
  function checkWish(c, seat, fxD) {
    if (!c.wish) return;
    const ok = c.wish === 'shade' ? fxD.shaded.has(seat.ti) : c.wish === 'inside' ? LAYOUT.tables[seat.ti].inside : fxD.sfeer >= 30;
    const at = c.p.root.position.clone().setY(2.5);
    if (ok) {
      state.G.sprinkles = (state.G.sprinkles || 0) + 1;
      eco.stat(state, 'wishes');
      fx.floatText(at, t('wish.ok.' + c.wish), '#7FC29B', 0.42);
      fx.heart(at.clone().setY(2.1));
      bus.emit('wish', c.wish, true);
    } else {
      fx.floatText(at, t('wish.no.' + c.wish), '#F5EEE3', 0.38);
      bus.emit('wish', c.wish, false);
    }
  }

  /* ================= menukaart: bestellen aan tafel ================= */
  function maybeOrderMenu(c) {
    const items = eco.onMenu(state);
    if (!items.length) return;
    const chance = CONFIG.menu.orderChance * (0.6 + (state.rating ?? 3) / 7.5);
    if (Math.random() > chance) return;
    const id = items[Math.floor(Math.random() * items.length)];
    c.order = { id, t0: time, by: null };
    const b = spriteFrom(menuBubble(id), 0.95);
    c.bubbleBase = b.scale.x;
    b.userData.tap = { type: 'customer', c };
    b.position.copy(c.p.root.position).setY(BUBBLE_Y);
    overlay.add(b);
    c.bubble = b;
    gsap.from(b.scale, { x: 0.01, y: 0.01, duration: 0.45, ease: 'back.out(2.2)' });
    audio.play('order');
  }
  function findMenuOrder(s) {
    let best = null;
    for (const c of customers) if (c.state === 'sitting' && c.order && !c.order.by && (!best || c.order.t0 < best.order.t0)) best = c;
    if (best) best.order.by = s;
    return best;
  }
  function startMenuTask(s, c) {
    const inside = LAYOUT.tables[c.seat.ti].pos.x > LAYOUT.hall.x1 && eco.isBuilt(state, 'hall');
    const prep = inside ? LAYOUT.hall.barStaff : LAYOUT.prep;
    const id = c.order.id;
    s.task = c;
    s.tasks = [];
    s.state = 'toPrep';
    s.p.pose = 'idle';
    s.p.lookAt = null;
    if (c.bubble) gsap.to(c.bubble.material, { opacity: 0.55, duration: 0.2 });
    s.p.setPath(route(s.p.root.position, prep), () => {
      s.state = 'preparing';
      s.p.pose = 'scoop';
      s.p.lookAt = new THREE.Vector3(prep.x, 0, prep.z - 3);
      const speed = (CONFIG.staff.roles[roleOf(s)]?.scoopMult || 1) * (boosted(s) ? CONFIG.tap.boostScoop * streakMult() : 1) * (s.kind === 'owner' ? eco.ownerMult(state, 'scoop') : 1 + ST.traitPower(state, s.index, 'scoop'));
      s.wait = {
        t: CONFIG.menu.items[id].prep / speed,
        fn: () => {
          s.p.pose = 'idle';
          if (c.state !== 'sitting' || !c.order) {
            s.task = null;
            s.state = 'idle';
            return nextTask(s);
          }
          const dish = makeMenuItem(id);
          s.p.hold(dish);
          audio.play('pop');
          s.state = 'toTable';
          const front = new THREE.Vector3(c.seat.p.x, 0, c.seat.p.z + 0.85);
          s.p.setPath(route(s.p.root.position, front), () => {
            s.state = 'handing';
            s.p.pose = 'hand';
            s.p.lookAt = c.seat.table.clone();
            s.wait = { t: 0.35, fn: () => deliverMenu(s, c, dish) };
          });
        },
      };
    });
  }
  function deliverMenu(s, c, dish) {
    s.p.pose = 'idle';
    s.p.drop();
    s.task = null;
    s.state = 'idle';
    if (c.state === 'sitting' && c.order) {
      const id = c.order.id;
      const wait = time - c.order.t0;
      c.order = null;
      removeBubble(c);
      dish.position.copy(c.seat.table).add(new THREE.Vector3((c.seat.p.x - c.seat.table.x) * 0.35, 0.82, 0));
      dish.rotation.set(0, 0, 0);
      scene.add(dish);
      c.dish = dish;
      // warm: wafels, en met de koffiemachine (lange klus) een kop koffie erbij
      dish.userData.warm = id === 'wafel' || (state.long?.koffie?.lvl || 0) > 0;
      const tapped = c.tapped;
      const price = eco.menuPrice(state, id) * (tapped ? 1 + CONFIG.tap.tip : 1);
      eco.earn(state, price, 'menu');
      eco.stat(state, 'menuServed');
      state.served++;
      eco.rateSample(state, 'speed', Math.max(0, 1 - wait / CONFIG.menu.patience));
      const at = c.seat.table.clone().setY(1.6);
      fx.coins(at, 6);
      fx.floatText(at.clone().setY(2.2), '+' + money(price), '#FFC857');
      fx.heart(c.p.root.position.clone().setY(2.1));
      audio.play('cash');
      bus.emit('menuServed', id, price, at);
      if (tapped) bus.emit('playerServed');
      c.sitT = Math.max(c.sitT, 4); // nog even genieten
    } else dish.parent?.remove(dish);
    nextTask(s);
  }

  function standUp(c) {
    if (c.order) {
      c.order = null;
      removeBubble(c);
    }
    if (c.dish) {
      const d = c.dish;
      c.dish = null;
      gsap.to(d.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.3, delay: 0.5, onComplete: () => d.parent?.remove(d) });
    }
    c.state = 'leaving';
    c.p.pose = 'idle';
    c.p.lookAt = null;
    c.p.drop();
    c.seat.who = null;
    const ti = c.seat.ti;
    // tafel wordt vies, met een fooitje erop
    // schaduw = blijere gast (bij hitte nog meer); sfeer verhoogt fooien
    const fxT = decorEffects(state);
    const shadeK = fxT.shaded.has(ti) ? (hooks.weather() === 'heat' ? 2 : 1.4) : 1;
    const tip = Math.max(1, Math.round(eco.priceOf(state, c.flavor) * CONFIG.customers.tableTip * shadeK * fxT.tips * (1 + eco.tableStats(state, ti).tip)));
    state.tableTips[ti] += tip;
    if (!state.dirty[ti]) {
      state.dirty[ti] = true;
      bus.emit('tableDirty', ti);
    }
    const side = c.seat.p.x < 0 ? 0 : 1;
    if (LAYOUT.tables[ti].inside) {
      c.p.setPath([...route(c.p.root.position, LAYOUT.exitVia[1]), LAYOUT.exit[1]], () => despawn(c));
    } else c.p.setPath([...route(c.p.root.position, LAYOUT.exitVia[side]), LAYOUT.exit[side]], () => despawn(c));
  }

  function despawn(c) {
    dropReady(c);
    scene.remove(c.p.root);
    const i = customers.indexOf(c);
    if (i >= 0) customers.splice(i, 1);
  }

  // bij het laden één klant (de rest komt één voor één via de straat, nooit als blokje)
  if (state.served > 0) spawn(true, { force: true });

  /* ================= tikken ================= */
  // tikreeks: snel achter elkaar zelf klanten helpen = sneller lopen en scheppen en meer fooi
  let streak = 0,
    lastTap = -99;
  const streakMax = () => 3 + eco.ownerLvl(state, 'streak');
  const streakMult = () => 1 + Math.min(streak, streakMax()) * 0.12;
  function bumpStreak() {
    streak = time - lastTap < 7 ? Math.min(streak + 1, streakMax()) : 1;
    lastTap = time;
    if (streak > 1) fx.floatText(owner.p.root.position.clone().setY(2.9), t('fx.streak', { n: streak }), '#F2C14E', 0.45);
    bus.emit('streak', streak);
  }
  function tapCustomer(c) {
    if (c.state === 'sitting' && c.order) {
      if (c.order.by && c.order.by !== owner) return 'busy';
      if (c.order.by === owner) return 'busy';
      c.order.by = owner;
      c.tapped = true;
      owner.boostUntil = time + CONFIG.tap.boostSeconds;
      fx.floatText(owner.p.root.position.clone().setY(2.4), t('fx.haste'), '#FF8FB1', 0.4);
      if (!owner.task) startMenuTask(owner, c);
      else owner.queue.unshift(c);
      gsap.fromTo(c.p.body.scale, { y: 0.85 }, { y: 1, duration: 0.4, ease: 'elastic.out(1,0.35)' });
      return 'ok';
    }
    if (c.state !== 'waiting') return 'no';
    if (c.tapped) return 'busy';
    if (c.claimedBy && c.claimedBy !== owner) return 'busy';
    releaseManual();
    if (!c.claimedBy) {
      if (owner.queue.length >= CONFIG.staff.ownerQueueMax) return 'busy';
      claim(c, owner);
      owner.queue.push(c);
    }
    if (c.ready && !owner.task) {
      owner.queue = owner.queue.filter((q) => q !== c);
      c.tapped = true;
      bumpStreak();
      owner.boostUntil = time + CONFIG.tap.boostSeconds;
      startDeliverReady(owner, c);
      return 'ok';
    }
    c.tapped = true;
    bumpStreak();
    owner.boostUntil = time + CONFIG.tap.boostSeconds;
    fx.floatText(owner.p.root.position.clone().setY(2.4), t('fx.haste'), '#FF8FB1', 0.4);
    if (!owner.task) nextTask(owner);
    else if (owner.task !== c) {
      const i = owner.queue.indexOf(c);
      if (i > 0) owner.queue.unshift(owner.queue.splice(i, 1)[0]);
    }
    gsap.fromTo(c.p.body.scale, { y: 0.85 }, { y: 1, duration: 0.4, ease: 'elastic.out(1,0.35)' });
    return 'ok';
  }

  /* ================= update ================= */
  function tickWait(o, dt) {
    if (!o.wait) return;
    o.wait.t -= dt;
    if (o.wait.t <= 0) {
      const fn = o.wait.fn;
      o.wait = null;
      fn();
    }
  }

  let cleanT = 0;
  // niet door elkaar heen lopen: wie loopt, schuift zachtjes opzij voor wie er staat of ook loopt.
  // Tegenliggers houden rechts aan; wie langer dan ~1 s geen meter opschiet, mag er even doorheen
  // (zo kan een drukke deur nooit muurvast komen te zitten).
  const SEP = 0.68; // persoonlijke ruimte
  let sepClock = 0;
  function progress(p, dt) {
    const tg = p.path?.[0];
    if (!tg || !p.walking) {
      p._stuck = 0;
      p._best = Infinity;
      return;
    }
    const d = Math.hypot(tg.x - p.root.position.x, tg.z - p.root.position.z);
    if (d < (p._best ?? Infinity) - 0.05 || p._tg !== tg) {
      p._best = d;
      p._tg = tg;
      p._stuck = 0;
    } else if ((p._stuck = (p._stuck || 0) + dt) > 1.1) {
      p._ghost = sepClock + 1.6;
      p._stuck = 0;
      p._best = d;
    }
  }
  function separate(dt) {
    sepClock += dt;
    const ppl = [owner.p, ...workers.map((w) => w.p)];
    for (const c of customers) if (c.state !== 'sitting' && c.p.pose !== 'sit') ppl.push(c.p);
    for (const p of ppl) progress(p, dt);
    const before = ppl.map((p) => [p.root.position.x, p.root.position.z]);
    for (let i = 0; i < ppl.length; i++)
      for (let j = i + 1; j < ppl.length; j++) {
        const pa = ppl[i],
          pb = ppl[j];
        if ((pa._ghost || 0) > sepClock || (pb._ghost || 0) > sepClock) continue;
        const a = pa.root.position,
          b = pb.root.position;
        const dx = b.x - a.x,
          dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        if (d >= SEP || d < 1e-4) continue;
        const wa = pa.walking ? 1 : 0.15,
          wb = pb.walking ? 1 : 0.15;
        const push = Math.min((SEP - d) * 0.5, dt * 2.2) / d;
        // tegenliggers: een zijwaarts zetje (allebei naar hun eigen rechterkant)
        let sx = 0,
          sz = 0;
        if (pa.walking && pb.walking) {
          const ta = pa.path?.[0],
            tb = pb.path?.[0];
          if (ta && tb) {
            const ax = ta.x - a.x, az = ta.z - a.z, bx = tb.x - b.x, bz = tb.z - b.z;
            const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1;
            if ((ax * bx + az * bz) / (la * lb) < -0.2) {
              sx = (-dz / d) * dt * 0.9;
              sz = (dx / d) * dt * 0.9;
            }
          }
        }
        a.x -= dx * push * (wa / (wa + wb)) * 2 + sx;
        a.z -= dz * push * (wa / (wa + wb)) * 2 + sz;
        b.x += dx * push * (wb / (wa + wb)) * 2 + sx;
        b.z += dz * push * (wb / (wa + wb)) * 2 + sz;
      }
    // nooit in een muur duwen: dan blijft iemand staan waar hij stond
    ppl.forEach((p, i) => {
      const r = p.root.position;
      if (inWall(state, r.x, r.z) && !inWall(state, before[i][0], before[i][1])) {
        r.x = before[i][0];
        r.z = before[i][1];
      }
    });
  }
  // waakhond: een klant die 'geclaimd' is door iemand die niets meer doet, wordt weer vrijgegeven
  // (anders wacht de hele rij op een vergeten bestelling)
  let watchT = 0;
  function watchdog(dt) {
    watchT += dt;
    if (watchT < 1) return;
    watchT = 0;
    for (const c of customers) {
      if (c.state !== 'waiting' || !c.claimedBy) {
        c._orphan = 0;
        continue;
      }
      const s = c.claimedBy;
      const busy = s.task || s.wait || s.p.path?.length || (s.state && s.state !== 'idle');
      if (busy) {
        c._orphan = 0;
        continue;
      }
      c._orphan = (c._orphan || 0) + 1;
      if (s === owner && owner.queue.includes(c) && c._orphan < 3) {
        nextTask(owner);
        continue;
      }
      if (c._orphan >= 2) {
        if (s === owner) owner.queue = owner.queue.filter((q) => q !== c);
        if (s.tasks?.includes(c)) {
          s.tasks = s.tasks.filter((q) => q !== c);
          if (!s.tasks.length) clearCones(s);
        }
        unclaim(c);
        c._orphan = 0;
      }
    }
  }
  function update(dt) {
    separate(dt);
    watchdog(dt);
    time += dt;
    cleanT -= dt;
    if (cleanT <= 0) {
      cleanT = 4;
      const built = state.dirty.map((_, i) => i).filter((i) => eco.tableBuilt(state, i));
      if (built.length) eco.rateSample(state, 'clean', built.filter((i) => !state.dirty[i]).length / built.length, 0.08);
    }
    eco.tickRating(state, dt);

    spawnTimer -= dt;
    sinceSpawn += dt;
    // net open: eerst alleen de eerste klant; pas als die geholpen is komt de stroom rustig op gang
    // tutorial: vaste, vlotte stroom (elke 4–6 s, hooguit 3 tegelijk) zodat je nooit staat te wachten
    const tutFlow = state.opened !== false && state.firstServedAt && document.getElementById('hud')?.classList.contains('tut-on');
    if (tutFlow && spawnTimer <= 0 && inQueue().length >= 3) spawnTimer = 1;
    else if (tutFlow && spawnTimer <= 0 && !hooks.externalSpawn) {
      spawn();
      spawnTimer = rand(4, 6);
    } else if (spawnTimer <= 0 && !hooks.externalSpawn) {
      spawn();
      const n = eco.unlockedFlavors(state).length;
      const pop = (1 + CONFIG.customers.popularityPerFlavor * (n - 1)) * eco.customerMult(state) * eco.ratingCrowd(state) * decorEffects(state).customers * hooks.spawnMult();
      const empty = inQueue().length === 0 && spots.some((s) => !s);
      // opbouw na de eerste klant: 60 s van iets rustiger (1,5×) naar normaal
      const since = state.firstServedAt ? (Date.now() - state.firstServedAt) / 1000 : 999;
      const ramp = since < 60 ? 1.5 - 0.5 * (since / 60) : 1;
      spawnTimer = warmup > 0 ? rand(1.8, 3.2) : (rand(CONFIG.customers.spawnMin, CONFIG.customers.spawnMax) / pop) * (empty ? 0.5 : 1) * ramp;
      warmup--;
    }
    advanceQueue();

    for (const c of [...customers]) {
      tickWait(c, dt);
      c.p.update(dt);
      if (c.p.root.position.z > 4) avoidObstacles(c.p.root.position);
      if (c.bubble) {
        let shake = 0;
        if (c.state === 'waiting' && !c.claimedBy) {
          const k = (time - c.waitStart) / (((c.patience ?? CONFIG.customers.patience) + decorEffects(state).patience) * (c.need > 1 ? 2.5 : 1));
          // wit → oranje → rood naarmate het geduld opraakt
          c.bubble.material.color.setRGB(1, k < 0.5 ? 1 : 1 - (k - 0.5) * 1.1, k < 0.5 ? 1 : 1 - (k - 0.5) * 1.6);
          if (k > 0.75) shake = Math.sin(time * 40) * 0.05;
          if (k >= 1) angryLeave(c);
        } else c.bubble?.material.color.setRGB(1, 1, 1);
        c.bubble?.position.set(c.p.root.position.x + shake, BUBBLE_Y + Math.sin(time * 3 + c.p.t) * 0.05, c.p.root.position.z);
      }
      if (c.state === 'sitting' && c.order) {
        if (c.bubble) c.bubble.position.set(c.p.root.position.x, BUBBLE_Y + Math.sin(time * 3 + c.p.t) * 0.05, c.p.root.position.z);
        const k = (time - c.order.t0) / CONFIG.menu.patience;
        if (c.bubble && !c.order.by) c.bubble.material.color.setRGB(1, k < 0.5 ? 1 : 1 - (k - 0.5) * 1.1, k < 0.5 ? 1 : 1 - (k - 0.5) * 1.6);
        if (k >= 1 && !c.order.by) {
          c.order = null;
          removeBubble(c);
          fx.floatText(c.p.root.position.clone().setY(2.6), t('fx.tooLong'), '#FF6B6B', 0.42);
          eco.rateSample(state, 'speed', 0, 0.1);
          audio.play('nope');
          c.sitT = Math.min(c.sitT, 1);
        }
      } else if (c.state === 'sitting') {
        c.sitT -= dt;
        const sc = c.p.holding?.userData.scoop;
        if (sc) sc.scale.setScalar(Math.max(0.05, c.sitT / c.sitMax));
        if (c.sitT <= 0) standUp(c);
      } else if (c.state === 'leaving' && c.p.holding) {
        const sc = c.p.holding.userData.scoop;
        if (sc) sc.scale.setScalar(Math.max(0.3, sc.scale.x - dt * 0.05));
      }
    }

    for (const s of [owner, ...workers]) {
      tickWait(s, dt);
      if (!(s.kind === 'owner' && s.mode === 'manual')) setStaffSpeed(s);
      s.p.update(dt);
      if (boosted(s) && s.p.walking && Math.random() < dt * 12) fx.sprinkles(s.p.root.position.clone().setY(0.4), 1);
      if (s.state === 'scooping') {
        s.scoopT -= dt * (boosted(s) ? CONFIG.tap.boostScoop * streakMult() : 1) * (CONFIG.staff.roles[roleOf(s)]?.scoopMult || 1) * (s.kind === 'owner' ? eco.ownerMult(state, 'scoop') : 1 + ST.traitPower(state, s.index, 'scoop'));
        s.sprT -= dt;
        if (s.sprT <= 0) {
          fx.sprinkles(vitrines[eco.flavorIndex(s.task.flavor)].scoopTop, 3);
          s.sprT = 0.3;
        }
        if (s.scoopT <= 0) finishOneScoop(s);
      }
      if (s.kind === 'owner' && s.mode === 'manual') continue;
      if (!s.task && (s.state === 'idle' || s.state === 'toHome')) {
        if (s.kind === 'owner' && tryDeliverStack()) continue;
        if (roleOf(s) === 'cash') goCashier(s);
        else if (s.state === 'idle') pickWork(s);
        else {
          // onderweg naar huis: alleen oppakken als er echt iets ligt
          const role = roleOf(s);
          const r = role !== 'scoop' ? findReady(s) : null;
          if (r) startDeliverReady(s, r);
          else {
            const c = role !== 'serve' ? findOrder(s) : null;
            if (c) startTask(s, c);
            else {
              const m = role !== 'scoop' ? findMenuOrder(s) : null;
              if (m) startMenuTask(s, m);
            }
          }
        }
      }
    }
  }

  return { CHARS,
    update,
    tapCustomer,
    /** tik op het plein: de eigenaar even aanmoedigen (sneller lopen en scheppen) */
    cheer() {
      owner.boostUntil = Math.max(owner.boostUntil, time) + 0.6;
      owner.boostUntil = Math.min(owner.boostUntil, time + CONFIG.tap.boostSeconds * 2);
    },
    owner,
    workers,
    roleOf,
    hooks,
    spawn,
    takeManual,
    releaseManual,
    playerDeliver,
    cleanTable,
    sendAway(c) {
      const side = c.p.root.position.x < 0 ? 0 : 1;
      c.p.pose = 'idle';
      c.p.setPath([...route(c.p.root.position, LAYOUT.exitVia[side]), LAYOUT.exit[side]], () => despawn(c));
    },
    setStack(api) {
      stack = api;
    },
    isBoosted: () => boosted(owner),
    customerAt: (spot) => spots[spot],
    customerHits: () => customers.map((c) => c.p.hit),
    firstOpenOrder() {
      let best = null;
      for (const c of customers) if (c.state === 'waiting' && !c.tapped && (!c.claimedBy || c.claimedBy === owner) && (!best || c.waitStart < best.waitStart)) best = c;
      return best ? best.p.root.position.clone().setY(BUBBLE_Y) : null;
    },
    get customers() {
      return customers;
    },
    get seats() {
      return seats;
    },
    get time() {
      return time;
    },
  };
}
