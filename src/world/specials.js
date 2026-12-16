// Speciale momenten (B4) en de eigen mechaniek per locatie (B1).
// Weer, voedselcriticus, toeristenbus, kind dat zijn ijsje laat vallen, ijscokar,
// VIP-gasten, bezorgfietsen, gondelgroepen, lopende band en raketten.
import { season, seasonId } from '../game/seasons.js';
import { OBSTACLES } from './obstacles.js';
import * as THREE from 'three';
import { decorEffects, sfeerLevel } from '../game/decor.js';
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import * as eco from '../game/economy.js';
import { bus } from '../bus.js';
import { t, money } from '../i18n.js';
import { INGREDIENTS } from '../game/metadata.js';
import { makeKid, makeCone, makeWorker, makeWeird, WEIRD_LOOKS } from './characters.js';
import { buildIceCart, cartTier } from './icecart.js';
import { brandColor } from '../game/cosmetics.js';
import { prop } from './assets.js';
import { toonify, toon, PAL } from './materials.js';
import { orderBubbleTexture, spriteFrom } from './sprites.js';
import { M, rbox, hitbox } from './builders.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function createSpecials({ scene, overlay, state, sim, fx, audio, hud, player, sun }) {
  const mech = CONFIG.loc?.mechanic;
  const theme = CONFIG.loc?.theme;
  let time = 0;

  /* ================= weer ================= */
  const weather = { kind: 'none', until: 0, next: rand(70, 110) };
  // hittegolf: alleen een factor; de zonkleur zelf wordt in world.js samen met dag/nacht bepaald
  let heatK = 0;
  let rainK = 0;
  const rain = makeRain();
  overlay.add(rain.obj);
  sim.hooks.spawnMult = () => (weather.kind === 'heat' ? (mech === 'heatwave' ? 3 : 2.2) : weather.kind === 'rain' ? 0.6 : 1);

  function startWeather() {
    const sea = season();
    const heatChance = mech === 'heatwave' ? 0.75 : sea.heat;
    const r = Math.random();
    if (theme === 'moon') return;
    if (r < heatChance) {
      weather.kind = 'heat';
      weather.until = time + (mech === 'heatwave' ? 50 : 40);
      hud.toast(t('weather.heat'));
      audio.play('upgrade');
    } else if (r < heatChance + sea.rain && theme !== 'factory') {
      weather.kind = 'rain';
      weather.until = time + 35;
      hud.toast(t(seasonId() === 'winter' ? 'weather.snow' : 'weather.rain'));
    }
    bus.emit('weather', weather.kind);
  }

  /* ================= ijscokar ================= */
  // De ijscokar groeit mee met je zaak (duwkar → bakfiets → deluxe → bootje).
  const van = new THREE.Group();
  let cart = null;
  let cartTierNow = -1;
  const vendor = makeWorker(0, brandColor(state.G, 'staff'));
  vendor.root.scale.multiplyScalar(0.9);
  function rebuildCart() {
    const tier = cartTier((id) => eco.isBuilt(state, id));
    if (tier === cartTierNow) return;
    cartTierNow = tier;
    if (cart) van.remove(cart.group);
    cart = buildIceCart(tier, { color: brandColor(state.G, 'awning'), name: state.G.brand?.name || 'Zoet' });
    cart.group.traverse((o) => o.isMesh && (o.castShadow = true));
    cart.group.scale.setScalar(1.3);
    cart.base = 1.3;
    van.add(cart.group);
    cart.group.add(vendor.root);
    vendor.root.position.copy(cart.vendorSpot);
    vendor.root.rotation.y = Math.PI / 2;
    vendor.pose = cart.boat || tier === 0 ? 'idle' : 'sit';
  }
  rebuildCart();
  const cartObs = { pos: van.position, hx: 1.6, hz: 0.75, on: false };
  OBSTACLES.add(cartObs);
  const vanHit = hitbox(3.6, 2.6, 2.2, { type: 'van' });
  vanHit.position.y = 1.2;
  van.add(vanHit);
  van.visible = false;
  scene.add(van);
  const gift = spriteFrom(giftTexture(), 0.8);
  gift.visible = false;
  gift.userData.tap = { type: 'van' };
  overlay.add(gift);
  const vanState = { phase: 'off', t: 0, next: rand(60, 100), claimed: false };

  function cartZ() {
    return cart?.boat ? (CONFIG.loc?.theme === 'beach' ? 26 : 18.6) : 10.9;
  }
  // Rijden: wielen draaien, de verkoper trapt met squash & stretch, het bolletje wiebelt.
  function cartRide(dt, moving) {
    const T = vanState.t;
    for (const w of cart.wheels) if (moving) w.rotation.z -= (dt * 4.5) / w.userData.spin;
    if (cart.boat) {
      van.position.y = 0.05 + Math.sin(T * 1.6) * 0.06;
      van.rotation.z = Math.sin(T * 1.2) * 0.03;
    } else {
      van.position.y = moving ? Math.abs(Math.sin(T * 9)) * 0.03 : 0;
    }
    const pedal = moving ? Math.sin(T * 9) : 0;
    vendor.root.scale.set(0.9 * (1 + pedal * 0.04), 0.9 * (1 - pedal * 0.05), 0.9 * (1 + pedal * 0.04));
    vendor.walking = moving && !cart.boat && cartTierNow === 0;
    vendor.animate?.(dt);
    if (cart.wobble) {
      const k = moving ? 0.12 : 0.05;
      cart.wobble.rotation.z = Math.sin(T * 7) * k;
      cart.wobble.rotation.x = Math.cos(T * 5.3) * k * 0.6;
    }
  }
  function vanTick(dt) {
    cartObs.on = van.visible && !cart?.boat;
    cartObs.hx = cartTierNow === 0 ? 1.1 : 1.6;
    if (theme === 'moon') return;
    vanState.t += dt;
    if (vanState.phase === 'off') {
      vanState.next -= dt;
      if (vanState.next <= 0) {
        vanState.phase = 'in';
        vanState.t = 0;
        vanState.claimed = false;
        rebuildCart();
        van.visible = true;
        van.position.set(-17, 0, cartZ());
        audio.play('hire');
        hud.toast(t('van.arrives'));
      }
      return;
    }
    if (vanState.phase === 'in') {
      van.position.x = Math.min(0, van.position.x + dt * (cart.boat ? 3.5 : 4.5));
      cartRide(dt, true);
      if (van.position.x >= 0) {
        vanState.phase = 'wait';
        vanState.t = 0;
        // aankomst: belletje en muzieknootjes
        audio.play('bell');
        for (let k = 0; k < 4; k++) setTimeout(() => fx.floatText(van.position.clone().add(new THREE.Vector3(rand(-0.8, 0.8), 2.6, 0)), k % 2 ? '♪' : '♫', '#F5EEE3'), k * 260);
        gsap.fromTo(cart.group.scale, { x: 1.45, y: 1.12, z: 1.45 }, { x: 1.3, y: 1.3, z: 1.3, duration: 0.7, ease: 'elastic.out(1, 0.45)' });
      }
    } else if (vanState.phase === 'wait') {
      gift.visible = !vanState.claimed;
      gift.position.set(van.position.x, 3.2 + Math.sin(time * 4) * 0.15, van.position.z);
      cartRide(dt, false);
      if (!vanState.claimed && player.position.distanceTo(van.position) < 2.6) claimVan();
      if (vanState.t > 16) (vanState.phase = 'out'), (gift.visible = false);
    } else if (vanState.phase === 'out') {
      van.position.x += dt * (cart.boat ? 3.5 : 4.5);
      cartRide(dt, true);
      if (van.position.x > 17) {
        van.visible = false;
        van.rotation.z = 0;
        vanState.phase = 'off';
        vanState.next = rand(120, 180);
      }
    }
  }
  function claimVan() {
    if (vanState.claimed || vanState.phase !== 'wait') return false;
    vanState.claimed = true;
    gift.visible = false;
    const ing = pick(INGREDIENTS).id;
    const n = Math.random() < 0.3 ? 2 : 1;
    state.G.ingredients[ing] = (state.G.ingredients[ing] || 0) + n;
    const cash = Math.round(Math.max(20 * CONFIG.mult, (state.incomeRate || 0) * 30));
    eco.earn(state, cash, 'van');
    fx.confetti(van.position.clone().setY(3), 50);
    fx.floatText(van.position.clone().setY(3.6), '+' + money(cash), '#FFC857');
    audio.play('upgrade');
    hud.toast(t('van.gift', { n, ing: t('ing.' + ing) }));
    eco.stat(state, 'vanGifts');
    return true;
  }

  /* ================= kind laat ijsje vallen ================= */
  const kids = [];
  bus.on('customerLeft', (c) => {
    if (!c.kid || Math.random() > 0.55) return;
    setTimeout(() => {
      if (c.state !== 'leaving' || !c.p.holding) return;
      const dropped = c.p.drop();
      const wp = new THREE.Vector3();
      dropped.getWorldPosition(wp);
      scene.add(dropped);
      dropped.position.copy(wp);
      gsap.to(dropped.position, { y: 0.1, duration: 0.35, ease: 'bounce.out' });
      gsap.to(dropped.rotation, { z: 1.4, duration: 0.35 });
      setTimeout(() => scene.remove(dropped), 2500);
      c.p.path = [];
      c.p.onArrive = null;
      c.state = 'sad';
      c.sadUntil = time + 20;
      const b = spriteFrom(orderBubbleTexture(eco.flavorDef(c.flavor).color), 0.9);
      overlay.add(b);
      c.sadBubble = b;
      fx.floatText(c.p.root.position.clone().setY(2.2), t('kid.oops'), '#7EC8E3', 0.42);
      audio.play('nope');
      kids.push(c);
    }, 1100);
  });
  function kidTick() {
    for (let i = kids.length - 1; i >= 0; i--) {
      const c = kids[i];
      c.sadBubble.position.copy(c.p.root.position).setY(2.1 + Math.sin(time * 5) * 0.06);
      const near = player.position.distanceTo(c.p.root.position) < 1.4;
      if (near && player.stackHas(c.flavor)) {
        const cone2 = player.takeFrom(c.flavor);
        c.p.hold(cone2);
        state.rep = Math.min(100, (state.rep || 0) + 3);
        fx.heart(c.p.root.position.clone().setY(2.2));
        fx.heart(c.p.root.position.clone().setY(2.6));
        fx.floatText(c.p.root.position.clone().setY(3.0), t('kid.happy'), '#FF8FB1', 0.42);
        audio.play('hire');
        eco.stat(state, 'kidsHelped');
        finishKid(c, i);
      } else if (time > c.sadUntil) finishKid(c, i);
    }
  }
  function finishKid(c, i) {
    overlay.remove(c.sadBubble);
    kids.splice(i, 1);
    c.state = 'leaving';
    sim.sendAway(c);
  }

  /* ================= toeristenbus ================= */
  const bus2 = new THREE.Group();
  const busModel = prop('van', 2.2, toonify);
  busModel.rotation.y = -Math.PI / 2;
  busModel.scale.x *= 1.5;
  bus2.add(busModel);
  bus2.visible = false;
  scene.add(bus2);
  const tour = { next: rand(150, 210), phase: 'off', t: 0 };
  function busTick(dt) {
    if (!eco.isBuilt(state, 'flavor2')) return;
    tour.t += dt;
    if (tour.phase === 'off') {
      tour.next -= dt;
      if (tour.next <= 0) {
        tour.phase = 'in';
        tour.t = 0;
        bus2.visible = true;
        bus2.position.set(18, 0, 11.2);
      }
    } else if (tour.phase === 'in') {
      bus2.position.x = Math.max(7.5, bus2.position.x - dt * 8);
      if (bus2.position.x <= 7.5) {
        tour.phase = 'wait';
        tour.t = 0;
        hud.toast(t('bus.arrives'));
        audio.play('order');
        for (let k = 0; k < 5; k++) setTimeout(() => sim.spawn(false, { side: 1, from: new THREE.Vector3(7.5 + k * 0.3, 0, 10.2) }), k * 350);
      }
    } else if (tour.phase === 'wait' && tour.t > 4) tour.phase = 'out';
    else if (tour.phase === 'out') {
      bus2.position.x -= dt * 8;
      if (bus2.position.x < -18) (bus2.visible = false), (tour.phase = 'off'), (tour.next = rand(180, 260));
    }
  }

  /* ================= speciale klanten ================= */
  const timers = { weird: rand(70, 120), critic: rand(90, 130), kid: rand(25, 45), vip: rand(15, 25), bike: rand(30, 45), rocket: rand(35, 50), gondola: rand(40, 60) };
  const groupsSeen = new Set();
  let groupId = 0;
  function specialTick(dt) {
    for (const k of Object.keys(timers)) timers[k] -= dt;
    // heel zeldzaam: een over-de-top gast (duiker, ridder, steltloper, koeienpak, wandelend hoorntje)
    if (timers.weird <= 0) {
      timers.weird = rand(110, 200) * (window.__weirdFast ? 0.05 : 1);
      if (state.opened !== false && (state.served || 0) >= 15 && theme !== 'moon') {
        const ids = Object.keys(WEIRD_LOOKS);
        const seen = state.G.book?.visitors || {};
        // nog niet geziene gasten eerst, zodat het boek zich vult
        const fresh = ids.filter((id) => !seen['weird.' + id]);
        const pool = fresh.length && Math.random() < 0.7 ? fresh : ids;
        const id = pool[Math.floor(Math.random() * pool.length)];
        const c = sim.spawn(false, { person: makeWeird(id), extra: { weird: id, payMult: 2.5, patience: 30 } });
        if (c) {
          hud.toast(t('weird.' + id));
          bus.emit('visitor', 'weird.' + id);
          fx.floatText(c.p.root.position.clone().setY(c.p.lift ? 3.4 : 2.6), t('weird.' + id + '.say'), '#FFF4E3', 0.42);
        }
      }
    }
    // de recensent komt zelden: de eerste keer na een dag spelen, daarna hooguit één keer per week
    if (timers.critic <= 0) {
      timers.critic = 30;
      const G = state.G;
      if (!G.criticNext) G.criticNext = Date.now() + 864e5;
      const force = new URLSearchParams(location.search).has('critic');
      if ((force || Date.now() >= G.criticNext) && G.tutDone && state.opened !== false) {
        if (sim.spawn(false, { extra: { critic: true, hat: 'beret', patience: 16, payMult: 3, arrivedAt: Date.now() } })) {
          hud.toast(t('critic.arrives'));
          G.criticNext = Date.now() + 7 * 864e5;
        }
      }
    }
    if (timers.kid <= 0) {
      void makeKid; // kinderen als speciale gast: uitgezet (doelgroep 13+)
      timers.kid = rand(35, 60);
    }
    if (mech === 'vip' && timers.vip <= 0) {
      if (sim.spawn(false, { extra: { vip: true, hat: 'crown', patience: 18, payMult: 4 } })) hud.toast(t('vip.arrives'));
      timers.vip = rand(20, 32);
    }
    if (mech === 'bike' && timers.bike <= 0) {
      if (sim.spawn(false, { extra: { bike: true, hat: 'helmet', need: 3, payMult: 1.5 } })) hud.toast(t('bike.arrives'));
      timers.bike = rand(40, 60);
    }
    if (mech === 'rocket' && timers.rocket <= 0) {
      if (sim.spawn(false, { extra: { rocket: true, hat: 'helmet', need: 5, payMult: 2 } })) hud.toast(t('rocket.arrives'));
      timers.rocket = rand(50, 70);
    }
    if (mech === 'gondola' && timers.gondola <= 0) {
      const id = ++groupId;
      const side = Math.random() < 0.5 ? 0 : 1;
      for (let k = 0; k < 5; k++) setTimeout(() => sim.spawn(false, { side, extra: { group: id, hat: 'helmet' } }), k * 280);
      hud.toast(t('gondola.arrives'));
      timers.gondola = rand(60, 85);
    }
  }
  sim.hooks.onServe = (c) => {
    if (weather.kind === 'heat') eco.stat(state, 'heatwaveServed');
    if (c.critic) {
      // recensie: snel geholpen, schone tafels en een gezellige zaak
      const secs = (Date.now() - (c.arrivedAt || Date.now())) / 1000;
      const speed = secs < 25 ? 5 : secs < 40 ? 4 : secs < 60 ? 3 : secs < 80 ? 2 : 1;
      const dirty = (state.dirty || []).filter(Boolean).length;
      const clean = dirty === 0 ? 5 : dirty === 1 ? 4 : dirty === 2 ? 3 : 2;
      const lvl = sfeerLevel(decorEffects(state).sfeer);
      const score = Math.max(1, Math.min(5, Math.round((speed * 0.45 + clean * 0.25 + (1 + lvl * 0.8) * 0.3) * 2) / 2));
      state.rep = Math.min(100, (state.rep || 0) + score * 1.5);
      state.G.book = state.G.book || {};
      state.G.book.reviews = [...(state.G.book.reviews || []), Math.round(score * 2) / 2].slice(-20);
      if (score >= 4) state.reviewBoostUntil = Date.now() + 10 * 60 * 1000;
      fx.confetti(c.p.root.position.clone().setY(2.5), 20 + score * 8);
      bus.emit('review', { score, speed, clean, lvl });
    }
    if (c.vip) eco.stat(state, 'vipServed');
    if (c.bike) eco.stat(state, 'bikeOrders');
    if (c.rocket) eco.stat(state, 'rocketOrders');
    if (c.group && !groupsSeen.has(c.group)) {
      groupsSeen.add(c.group);
      eco.stat(state, 'gondolaGroups');
    }
  };

  /* ================= lopende band (fabriek) ================= */
  let belt = null;
  if (mech === 'conveyor') belt = makeBelt();
  function makeBelt() {
    const g = new THREE.Group();
    g.position.set(-7.0, 0, -2.3);
    g.add(M(rbox(1.2, 0.9, 3.2, 0.1), toon(0x8e9095), 0, 0.45, 0));
    const top = M(rbox(1.0, 0.06, 3.1, 0.03), toon(0x3d3f45), 0, 0.93, 0);
    g.add(top);
    g.add(M(rbox(1.3, 1.6, 0.9, 0.12), toon(PAL.aardbei), 0, 0.8, -1.8)); // machine
    g.add(M(new THREE.CylinderGeometry(0.15, 0.15, 0.5, 10), toon(0xc9cbcf), 0.3, 1.8, -1.8));
    scene.add(g);
    return { g, cones: [], t: 0, front: new THREE.Vector3(-7.0, 0, -0.3) };
  }
  function beltTick(dt) {
    if (!belt) return;
    belt.t += dt;
    const ids = eco.unlockedFlavors(state);
    if (belt.t > 2.6 && belt.cones.length < 6) {
      belt.t = 0;
      const f = pick(ids);
      const c = makeCone(eco.flavorDef(f).color);
      c.position.set(0, 1.1, -1.3);
      c.userData.flavor = f;
      belt.g.add(c);
      belt.cones.push(c);
    }
    belt.cones.forEach((c, i) => {
      const targetZ = 1.3 - i * 0.42;
      c.position.z = Math.min(targetZ, c.position.z + dt * 1.2);
    });
    // oppakken door ervoor te staan
    if (player.position.distanceTo(belt.front) < 1.3 && belt.cones.length && player.canCarry()) {
      const c = belt.cones.shift();
      belt.g.remove(c);
      player.give(c.userData.flavor);
      eco.stat(state, 'conveyorCones');
      audio.play('pop');
    }
  }

  /* ================= update ================= */
  function update(dt) {
    time += dt;
    // weer
    if (weather.kind === 'none') {
      weather.next -= dt;
      if (weather.next <= 0) {
        startWeather();
        weather.next = rand(110, 170);
      }
    } else if (time > weather.until) {
      weather.kind = 'none';
      bus.emit('weather', 'none');
    }
    const heat = weather.kind === 'heat' ? 1 : 0;
    heatK += (heat - heatK) * Math.min(1, dt / 20); // ± 20 s overgang
    rainK += ((weather.kind === 'rain' ? 1 : 0) - rainK) * Math.min(1, dt / 12);
    rain.update(dt, weather.kind === 'rain');
    if (heat && Math.random() < dt * 3) {
      const c = sim.customers[Math.floor(Math.random() * sim.customers.length)];
      if (c) fx.floatText(c.p.root.position.clone().setY(2.2), '💧', '#7EC8E3', 0.3);
    }
    vanTick(dt);
    busTick(dt);
    kidTick();
    specialTick(dt);
    beltTick(dt);
  }

  return {
    update,
    claimVan,
    /** test/debug: de ijscokar nu laten komen */
    forceWeird() {
      timers.weird = 0;
    },
    forceVan(tier) {
      if (tier != null) (cartTierNow = -1), (window.__cartTier = tier);
      vanState.phase = 'off';
      vanState.next = 0;
    },
    hits: () => (van.visible ? [vanHit] : []),
    heatK: () => heatK,
    rainK: () => rainK,
    get weather() {
      return weather.kind;
    },
    weatherLeft: () => Math.max(0, weather.until - time),
    /** test/debug: weer forceren */
    forceWeather(kind, sec = 35) {
      weather.kind = kind;
      weather.until = time + sec;
      bus.emit('weather', kind);
    },
  };
}

/* ---------- regen ---------- */
function makeRain() {
  const N = 500;
  const pos = new Float32Array(N * 6);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.0, depthTest: false });
  const obj = new THREE.LineSegments(geo, mat);
  const drops = Array.from({ length: N }, () => ({ x: rand(-14, 14), y: rand(0, 16), z: rand(-8, 14) }));
  return {
    obj,
    update(dt, on) {
      mat.opacity += ((on ? (window.__calm ? 0.22 : 0.45) : 0) - mat.opacity) * Math.min(1, dt / 6);
      obj.visible = mat.opacity > 0.02;
      if (!obj.visible) return;
      drops.forEach((d, i) => {
        d.y -= dt * 16;
        if (d.y < 0) (d.y = 16), (d.x = rand(-14, 14)), (d.z = rand(-8, 14));
        pos.set([d.x, d.y, d.z, d.x - 0.05, d.y + 0.5, d.z], i * 6);
      });
      geo.attributes.position.needsUpdate = true;
    },
  };
}

function giftTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.lineWidth = 8;
  g.strokeStyle = '#5B3A29';
  g.fillStyle = '#FF8FB1';
  g.fillRect(22, 48, 84, 64);
  g.strokeRect(22, 48, 84, 64);
  g.fillStyle = '#FFC857';
  g.fillRect(56, 48, 16, 64);
  g.fillRect(14, 36, 100, 18);
  g.strokeRect(14, 36, 100, 18);
  g.beginPath();
  g.ellipse(50, 28, 16, 10, -0.5, 0, Math.PI * 2);
  g.ellipse(78, 28, 16, 10, 0.5, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}
