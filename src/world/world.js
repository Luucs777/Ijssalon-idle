// De 3D-weergave: scène, licht, camera, tikken. Leest de spelstaat, past hem alleen aan via economy.js.
import * as THREE from 'three';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import * as eco from '../game/economy.js';
import { bus } from '../bus.js';
import { money, t } from '../i18n.js';
import { PAL, OUTLINE_RGB, toon as toonMat } from './materials.js';
import { buildPlaza, buildShop, buildVitrine, buildBolle, buildTerraceTable, buildHut, buildTableMess, hitbox, buildCounterPiece } from './builders.js';
import * as F from '../game/floor.js';
import { buildTableModel, TABLE_MODELS } from './tables.js';
import { createGroundView } from './groundView.js';
import { applySeasonLook, createSeasonParticles } from './seasonFx.js';
import { createCounterLine } from './counterline.js';
import { createDiorama } from './diorama.js';
import { createTerraceView } from './terraceView.js';
import { createWallView } from './wallView.js';
import { fixWalls } from '../game/wall.js';
import { buildCanal, nightness, applyNight, buildShopRow, buildStreetGround } from './canal.js';
import { boardTexture } from './sprites.js';
import { SHOP as SHOPDEF } from './layout.js';
import { upArrowTexture, spriteFrom, pillTexture } from './sprites.js';
import { buildDecor, createPets } from './decor.js';
import { themeOf } from './themes.js';
import { equipped, brandColor } from '../game/cosmetics.js';
import { toppings } from '../game/meta.js';
import { VIEWS, LAYOUT, setRouter, setShopView } from './layout.js';
import { createBuilds } from './builds.js';
import { createPlayer } from './player.js';
import { createStreetLife } from './streetLife.js';
import { createPremium } from './premium.js';
import { buildCoast, buildCoastLot } from './coast.js';
import { buildPiazza, buildPiazzaLot } from './piazza.js';
import { createSpecials } from './specials.js';
import { buildStreet, createStreet } from './street.js';
import { buildHall, buildLot, buildIndoorTable, buildTuin } from './hall.js';
import { ZONES } from '../game/decor.js';
import * as D from '../game/decor.js';
import { createOddities } from './oddities.js';
import { createConstruction } from './construction.js';
import { rankOf } from '../game/meta.js';
import { createEditor } from './editor.js';

function starGeo() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2,
      r = i % 2 ? 0.09 : 0.22;
    i ? shape.lineTo(Math.cos(a) * r, -Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, -Math.sin(a) * r);
  }
  return new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false });
}
import { createFx } from './fx.js';
import { createCashPiles } from './cash.js';
import { createSim } from './sim.js';
import { createEventDecor } from './eventDecor.js';
import * as WEEK from '../game/weekly.js';
import { createCameraRig } from './camera.js';

export function createWorld(canvas, state, { audio, hud }) {
  const isSmall = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isSmall ? 2 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(PAL.sky);
  renderer.toneMapping = THREE.NoToneMapping;

  const OUTLINES = new URLSearchParams(location.search).has('outline');
  const effect = new OutlineEffect(renderer, { defaultThickness: 0.0026, defaultColor: OUTLINE_RGB, defaultAlpha: 0.85 });

  const diorama = createDiorama(renderer);
  const scene = new THREE.Scene();
  const th0 = themeOf(CONFIG.loc?.theme);
  scene.fog = new THREE.Fog(th0.fog, 110, 230);
  scene.background = skyTexture(th0.sky);
  const overlay = new THREE.Scene(); // ballonnetjes en kaartjes, altijd bovenop

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 250);

  // licht
  // zachte klei-look: veel warm omgevingslicht (geen zwarte schaduwkanten), een warme zon en een strijklicht van achteren
  const hemi = new THREE.HemisphereLight(0xf4f8ff, 0xffd9b0, 2.05);
  scene.add(hemi);
  const rim = new THREE.DirectionalLight(0xffe8f0, 0.75);
  rim.position.set(-8, 10, -14);
  scene.add(rim);
  const sun = new THREE.DirectionalLight(0xfff0d6, 1.9);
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
  const theme = themeOf(CONFIG.loc?.theme);
  const plaza = buildPlaza(theme);
  scene.add(plaza);
  const decor = buildDecor(CONFIG.loc?.theme ?? 'village');
  scene.add(decor);
  scene.add(buildStreet(CONFIG.loc?.theme));
  // Hollandse gracht aan de overkant van de straat (dorp)
  const isVillage = !CONFIG.loc?.theme || CONFIG.loc.theme === 'village';
  const canal = isVillage ? buildCanal() : null;
  if (canal) scene.add(canal);
  // winkelstraat: buren links en rechts sluiten aan op jouw gevel (en op het buurpand/de binnenzaal)
  // tweede zaak aan de kust: strand, zee, duinen, vuurtoren en strandhuisjes
  const isCoast = CONFIG.loc?.theme === 'beach';
  const coast = isCoast ? buildCoast() : null;
  // derde zaak: Italiaans plein met fontein, klokkentoren en gestuukte panden
  const isItaly = CONFIG.loc?.theme === 'italy';
  const piazza = isItaly ? buildPiazza() : null;
  if (piazza) {
    scene.add(piazza.group);
    decor.visible = false;
  }
  if (coast) {
    scene.add(coast.group);
    plaza.traverse((o) => {
      if (o.isMesh && !o.userData.water) o.visible = false;
    });
    decor.visible = false;
  }
  if (isVillage) {
    const tex = (name, col) => boardTexture(name, '#' + col.toString(16).padStart(6, '0'), '#F5EEE3');
    scene.add(buildShopRow(tex, { gaps: [[-34, SHOPDEF.x1 - 0.2], [LAYOUT.hall.x2 + 0.2, 36]] }));
    scene.add(buildStreetGround());
    plaza.traverse((o) => {
      // het lichte tegelplein en het gras eromheen horen niet bij een grachtenstraat
      if (o.isMesh && !o.userData.water) o.visible = false;
    });
  }
  // dag en nacht volgens de klok (ramen en lantaarns gaan 's avonds aan)
  // de lucht vloeit langzaam over (geen sprongen of wissel van achtergrond: dat oogde als 'pulseren')
  const skyCols = th0.sky || ['#8fd3f4', '#cdeee9', '#fff1d6'];
  const NIGHT_COLS = ['#1f2742', '#2f3a5c', '#58507a'];
  const skyCanvas = scene.background?.image;
  const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  let nightK = -1;
  let shownK = -1;
  function paintSky(k) {
    if (!skyCanvas?.getContext) return;
    const g = skyCanvas.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, skyCanvas.height);
    gr.addColorStop(0, mix(skyCols[0], NIGHT_COLS[0], k));
    gr.addColorStop(0.6, mix(skyCols[1], NIGHT_COLS[1], k));
    gr.addColorStop(1, mix(skyCols[2], NIGHT_COLS[2], k));
    g.fillStyle = gr;
    g.fillRect(0, 0, skyCanvas.width, skyCanvas.height);
    scene.background.needsUpdate = true;
  }
  function updateNight(dt = 1) {
    const target = nightness(new Date(), state.G.settings?.dayNight !== false);
    // zacht naar het doel toe (ook als de instelling ineens omgaat)
    nightK = nightK < 0 ? target : nightK + (target - nightK) * Math.min(1, dt * 0.8);
    if (Math.abs(nightK - shownK) < 0.004) return;
    shownK = nightK;
    applyNight(nightK, { hemi, sun });
    paintSky(nightK);
    scene.fog.color.setHex(th0.fog).lerp(new THREE.Color(0x2b3352), nightK);
  }
  updateNight();
  bus.on('dayNight', () => updateNight(0.3));
  const pets = createPets(scene, CONFIG.loc?.theme, {
    shopZone: () => {
      const x1 = F.roomX1(state) + 0.5,
        d = SHOPDEF.door;
      return d - 1.0 > x1 + 1.5 ? { x1, x2: d - 1.0 } : { x1: d + 1.0, x2: SHOPDEF.x2 - 0.5 };
    },
  });
  // de winkelkat moet je eerst vrijspelen (zwerfkatje → "mag hij blijven?")
  if (pets.setCatMode) {
    const pet = state.G.pet || {};
    pets.setCatMode(pet.adopted ? 'home' : 'hidden', LAYOUT.door);
    if (pet.adopted && pet.basket) pets.setBasket(pet.basket);
  }
  F.applyDoor(state);
  const shop = buildShop(brandColor(state.G, 'awning'), state.G.brand?.name || 'Zoet');
  scene.add(shop.group);
  // vrije plattegrond: posities toepassen en looproutes via het rooster
  F.applyFloor(state);
  setRouter((a, b) => F.findPath(state, a, b));
  const vitrines = CONFIG.flavors.map((f, i) => {
    const v = buildVitrine(i, f);
    v.moveTo(...F.vitrinePos(state, i));
    v.group.visible = !!state.flavors[f.id]?.unlocked;
    scene.add(v.group);
    return v;
  });
  // losse toonbankdelen (elk een klantplek met kassa)
  const counters = LAYOUT.spots.map((_, i) => {
    const g = buildCounterPiece(i);
    const [x, z, rot] = F.counterPos(state, i);
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    g.visible = i < F.counterCount(state) && (i > 0 || state.placed?.cnt0 !== false);
    g.userData.setLevel(eco.cntLvl(state, i));
    scene.add(g);
    return g;
  });
  bus.on('obstacleRemoved', (id) => {
    const g = groundView.obstacles[id];
    if (!g) return;
    fx.dust(g.position.clone());
    fx.confetti(g.position.clone().setY(1.5), 20);
    gsap.to(g.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.35, ease: 'back.in(2)', onComplete: () => (g.visible = false) });
  });
  bus.on('objLvl', (kind, i) => {
    const g = kind === 'cnt' ? counters[i] : tables[i];
    if (!g) return;
    if (kind === 'cnt') g.userData.setLevel(eco.cntLvl(state, i));
    else if (kind === 'tableInside') return setModel(i);
    else setModel(i);
    gsap.fromTo(g.scale, { x: 1.15, y: 0.8, z: 1.15 }, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'elastic.out(1,0.4)' });
    fx.confetti(g.position.clone().setY(1.8), 30);
  });
  const bolle = buildBolle();
  bolle.group.position.copy(shop.signTop);
  bolle.group.scale.setScalar(0.95);
  // gouden sterretjes boven het bord: één per rang (prestige zichtbaar in je zaak)
  {
    const r = rankOf(state.G).index;
    const gold = new THREE.MeshLambertMaterial({ color: 0xe0b862 });
    for (let i = 0; i < Math.min(6, r); i++) {
      const st = new THREE.Mesh(starGeo(), gold);
      st.position.set(shop.signTop.x + (i - (Math.min(6, r) - 1) / 2) * 0.55, shop.signTop.y + 0.25, shop.signTop.z + 0.1);
      st.castShadow = true;
      scene.add(st);
      gsap.to(st.rotation, { y: Math.PI * 2, duration: 6 + i, repeat: -1, ease: 'none' });
    }
  }
  // (de mascotte staat niet meer op het bord: rustiger, volwassener uiterlijk)
  bolle.group.visible = false;

  // terrastafels: pas zichtbaar als ze gebouwd zijn
  // binnenzaal (of bouwterrein)
  const hall = buildHall();
  hall.visible = eco.isBuilt(state, 'hall');
  hall.userData.grand.visible = eco.isBuilt(state, 'grandcafe');
  hall.userData.coffee.visible = eco.isBuilt(state, 'koffiehoek');
  const premium = createPremium({ scene, state, isBuilt: (id) => eco.isBuilt(state, id) });
  const streetLife = createStreetLife({ scene, theme: CONFIG.loc?.theme });
  scene.add(hall);
  const tuin = buildTuin(ZONES.tuin);
  const refreshTuin = () => tuin.userData.update(state.expansion || [], eco.isBuilt(state, 'hall'));
  refreshTuin();
  scene.add(tuin);
  bus.on('expansion', () => {
    refreshTuin();
    editor?.redrawGrid();
  });
  bus.on('built', refreshTuin);
  const lot = isCoast ? buildCoastLot(LAYOUT.hall) : isItaly ? buildPiazzaLot(LAYOUT.hall) : buildLot();
  lot.visible = !hall.visible;
  shop.hallFiller.visible = !hall.visible;
  scene.add(lot);
  const barHit = hitbox(4.4, 1.8, 1.4, { type: 'menu' });
  barHit.position.set(LAYOUT.hall.bar.x, 0.9, LAYOUT.hall.bar.z);
  scene.add(barHit);
  const tableBuilder = (t) => (t.inside ? buildIndoorTable(t) : buildTerraceTable(t));
  // tafel = houder op de tafelplek, met het gekozen model erin (te wisselen)
  const relSeats = (t) => t.seats.map((q) => q.clone().sub(t.pos));
  function setModel(i) {
    const g = tables[i];
    if (g.userData.model) g.remove(g.userData.model);
    const t = LAYOUT.tables[i];
    const m = buildTableModel(TABLE_MODELS[eco.tableModel(state, i)].id, relSeats(t), t.inside);
    g.add(m);
    g.userData.model = m;
  }
  const tables = LAYOUT.tables.map((t, i) => {
    const g = new THREE.Group();
    g.position.copy(t.pos);
    const th = hitbox(1.3, 1.0, 1.3, { type: 'tableObj', index: i });
    th.position.y = 0.6;
    g.add(th);
    g.visible = eco.tableBuilt(state, i);
    scene.add(g);
    return g;
  });

  tables.forEach((_, i) => setModel(i));
  // grond en obstakels (bomen, struiken, kratten)
  const groundView = createGroundView(scene, state);
  bus.on('ground', () => groundView.rebuild());
  // vieze tafels (kopje + fooi)
  const messes = LAYOUT.tables.map((tb, i) => {
    const m = buildTableMess();
    m.position.copy(tb.pos);
    m.visible = !!state.dirty[i];
    scene.add(m);
    return m;
  });
  bus.on('tableDirty', (i) => {
    messes[i].visible = true;
    gsap.from(messes[i].scale, { x: 0.3, y: 0.3, z: 0.3, duration: 0.3, ease: 'back.out(2)' });
  });
  bus.on('tableClean', (i) => (messes[i].visible = false));

  // personeelsruimte en kantoor: pas zichtbaar als ze gebouwd zijn
  const huts = {};
  for (const kind of ['staff', 'office']) {
    const b = CONFIG.builds.find((x) => x.id === kind);
    if (!b) continue;
    const g = buildHut(kind);
    g.position.set(b.pos[0], 0, b.pos[1] - 0.2);
    g.rotation.y = Math.PI / 2 - 0.25;
    g.userData.s = 0.82;
    g.scale.setScalar(0.82);
    g.visible = eco.isBuilt(state, kind);
    const hit = hitbox(2.6, 2.8, 2.2, { type: kind });
    hit.position.y = 1.2;
    g.add(hit);
    scene.add(g);
    huts[kind] = g;
  }

  const fx = createFx(scene, overlay);
  const eventDecor = createEventDecor(scene);
  let evT = 0;
  const HEAT_COL = new THREE.Color(0xffd9a8);
  let steamT = 0;
  let lastMood = null;
  // één doorlopende toonbank: opvulling tussen vitrines en kassa's
  const line = createCounterLine({ scene, state, counters, vitrines });
  bus.on('lineMove', () => line.refresh());
  // ingang verplaatst: gevel opnieuw, decor dat in het looppad stond naar de opslag
  bus.on('door', (x, moved) => {
    shop.buildFront();
    shop.group.userData.placeHanging?.();
    for (const p of moved || []) D.storeDecor(state, p);
    fx.dust(new THREE.Vector3(x, 0, SHOPDEF.z2 + 0.4));
  });
  shop.setBig(F.roomBig(state));
  setShopView(F.roomBig(state));
  const cash = createCashPiles(scene);
  state.counterCash.forEach((a, i) => cash.set(i, a));
  cash.reposition();
  // na verplaatsen of kopen: alles op de juiste plek zetten
  function syncFloor() {
    F.applyFloor(state);
    counters.forEach((g, i) => {
      const [x, z, rot] = F.counterPos(state, i);
      g.position.set(x, 0, z);
      g.rotation.y = rot;
      g.visible = i < F.counterCount(state) && (i > 0 || state.placed?.cnt0 !== false);
    });
    vitrines.forEach((v, i) => {
      v.moveTo(...F.vitrinePos(state, i));
      const vis = !!state.flavors[CONFIG.flavors[i].id]?.unlocked && (i > 0 || state.placed?.vit0 !== false);
      v.group.visible = vis;
      if (v.tag) v.tag.visible = vis && v.tag.visible;
      if (v.badge) v.badge.visible = vis && v.badge.visible;
    });
    cash.reposition();
    line.refresh();
  }
  bus.on('floor', syncFloor);
  syncFloor();
  // "Te huur"-bord op de gevel tot je de zaak opent
  const forRent = (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#F5EEE3';
    x.fillRect(0, 0, 256, 128);
    x.strokeStyle = '#B23A2E';
    x.lineWidth = 10;
    x.strokeRect(6, 6, 244, 116);
    x.fillStyle = '#B23A2E';
    x.font = '700 54px ScoopCoin, Outfit, system-ui, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(t('sign.forRent'), 128, 66, 236);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group();
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshBasicMaterial({ map: tex }));
    g.add(board);
    g.position.set(1.2, 1.6, LAYOUT.door.z + 0.2);
    g.rotation.x = -0.25;
    g.visible = state.opened === false;
    scene.add(g);
    return g;
  })();
  // leeg pand: geen keukeninventaris en geen ijsmaker tot je opent
  shop.kit.visible = state.opened !== false;
  bus.on('shopOpened', () => {
    shop.kit.visible = true;
    shop.kit.children.forEach((m, i) => gsap.from(m.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.5, delay: 0.05 * i, ease: 'back.out(2)' }));
    if (sim.owner?.p?.root) {
      const o = sim.owner.p.root;
      o.visible = true;
      gsap.from(o.scale, { x: 0.2, y: 0.2, z: 0.2, duration: 0.6, ease: 'back.out(2.2)' });
      fx.confetti(o.position.clone().setY(2), 20);
    }
    gsap.to(forRent.position, { y: -0.5, duration: 0.7, ease: 'back.in(1.6)', onComplete: () => (forRent.visible = false) });
    gsap.to(forRent.rotation, { z: 0.6, duration: 0.7 });
    fx.dust(forRent.position.clone().setY(0.1));
    fx.confetti(LAYOUT.door.clone().setY(2.4), 40);
  });
  bus.on('placedFirst', syncFloor);
  const sim = createSim({ scene, overlay, state, fx, audio, vitrines });
  if (state.opened === false && sim.owner?.p?.root) sim.owner.p.root.visible = false;
  const builds = createBuilds({
    scene,
    overlay,
    state,
    fx,
    audio,
    ghosts: {
      ...Object.fromEntries(CONFIG.builds.filter((b) => b.kind === 'table').map((b) => [b.id, () => tableBuilder({ ...LAYOUT.tables[b.table], pos: new THREE.Vector3() })])),
      staff: () => buildHut('staff'),
      office: () => buildHut('office'),
    },
  });
  const player = createPlayer({ state, sim, fx, audio, hud, vitrines, cash, builds, toScreen: (p) => toScreen(p) });

  const specials = createSpecials({ scene, overlay, state, sim, fx, audio, hud, player, sun });
  sim.hooks.weather = () => specials.weather;
  const construction = createConstruction({ scene, overlay, state, fx, audio });
  const oddities = createOddities({ scene, overlay, state, sim, fx, audio, hud, toScreen: (p) => toScreen(p) });
  const street = createStreet({ scene, overlay, state, sim, fx, audio, hud, shop, pets, getWeather: () => specials.weather });
  const terraceView = createTerraceView({ scene, state, fx });
  // luifels in de wind (eigen zaak en buren)
  const swayers = [];
  scene.traverse((o) => o.userData.awnSway && swayers.push(o));
  // molen in de verte en de kapperspaal draaien rustig
  const spinners = [];
  scene.traverse((o) => (o.userData.mill || o.userData.spin) && spinners.push(o));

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
    if (id === 'verbouw') {
      // de tussenmuur gaat eruit: de zaak wordt twee keer zo breed
      F.markDirty();
      shop.setBig(true);
      setShopView(true);
      fixWalls(state, (id) => D.addToInventory(state.G, id));
      rig.fit();
      F.applyQueue(state);
      line.refresh();
      fx.confetti(new THREE.Vector3(-4, 3, -1), 90);
      hud.toast(t('toast.builtRoom'));
    }
    if (id === 'hall') {
      lot.visible = false;
      shop.hallFiller.visible = false;
      hall.visible = true;
      hall.scale.set(1, 0.05, 1);
      gsap.to(hall.scale, { y: 1, duration: 1.1, ease: 'elastic.out(1,0.5)' });
      fx.confetti(new THREE.Vector3(12.2, 3, -1.5), 90);
      hud.toast(t('toast.builtHall'));
    }
    if (id === 'koffiehoek') {
      const c = hall.userData.coffee;
      c.visible = true;
      gsap.from(c.scale, { x: 0.3, y: 0.3, z: 0.3, duration: 0.9, ease: 'back.out(2)' });
      fx.confetti(c.getWorldPosition(new THREE.Vector3()).setY(2.6), 90);
    }
    if (premium.items[id]) {
      const g = premium.show(id);
      gsap.fromTo(g.scale, { x: 0.2, y: 0.2, z: 0.2 }, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'elastic.out(1,0.45)' });
      fx.confetti(g.position.clone().setY(2.2), 60);
    }
    if (id === 'grandcafe') {
      const gr = hall.userData.grand;
      gr.visible = true;
      gsap.from(gr.scale, { x: 0.3, y: 0.3, z: 0.3, duration: 0.9, ease: 'back.out(2)' });
      fx.confetti(new THREE.Vector3(15.4, 3, 1), 120);
      hud.toast(t('toast.builtGrand'));
    }
    if (huts[b.kind] || huts[id]) {
      const g = huts[id];
      g.visible = true;
      gsap.fromTo(g.scale, { x: 0.2, y: 0.2, z: 0.2 }, { x: 0.82, y: 0.82, z: 0.82, duration: 0.8, ease: 'elastic.out(1,0.45)' });
      fx.confetti(g.position.clone().setY(2.5), 60);
      hud.toast(t(id === 'staff' ? 'toast.builtStaff' : 'toast.builtOffice'));
    }
    builds.refresh();
  });
  bus.on('gotoBuild', (id) => builds.tapPay(id, sim.owner.p.root.position.clone().setY(1.4)));
  // verf: muren, vloer en uithangbord
  function applyPaint() {
    const hp = hall.userData.paint, sp = shop.group.userData.paint;
    const col = (slot) => (slot === 'sign' ? brandColor(state.G, slot) : equipped(state.G, slot)?.color);
    if (hp) {
      hp.wall.color.setHex(col('wall'));
      hp.floor.color.setHex(col('floor'));
      hp.plank.color.setHex(col('floor')).multiplyScalar(0.86);
    }
    if (sp) {
      sp.sign.color.setHex(col('sign'));
      sp.signInner.color.setHex(col('sign')).multiplyScalar(0.8);
      const sc = new THREE.Color(col('sign'));
      shop.group.userData.setSignFg?.(0.299 * sc.r + 0.587 * sc.g + 0.114 * sc.b > 0.55 ? '#2F2A26' : '#F5EEE3');
    }
  }
  applyPaint();
  // gevelkleur en luifelpatroon
  function applyFacade() {
    shop.setFacade(equipped(state.G, 'gevel')?.color ?? 0x9c5a43);
    const pat = equipped(state.G, 'pattern')?.id ?? 'pattern.strepen';
    const aw = brandColor(state.G, 'awning');
    shop.group.traverse((o) => {
      if (!o.userData.awnCream && !o.userData.awning) return;
      const i = o.userData.awnIndex ?? 0;
      const colored = pat === 'pattern.effen' ? true : pat === 'pattern.breed' ? Math.floor(i / 2) % 2 === 0 : i % 2 === 0;
      o.material = toonMat(colored ? aw : PAL.cream);
    });
    shop.group.userData.bandDirty = true;
  }
  applyFacade();
  pets.setAccessory(equipped(state.G, 'pet')?.acc ?? null);
  // cosmetica direct toepassen
  bus.on('cosmetics', () => {
    const hat = equipped(state.G, 'hat');
    sim.owner.p.addHat(hat?.hat ?? 'chef', hat?.color);
    const staffC = brandColor(state.G, 'staff');
    sim.workers.forEach((w) => w.p.addHat('cap', staffC));
    const aw = brandColor(state.G, 'awning');
    shop.group.traverse((o) => o.userData.awning && (o.material = toonMat(aw)));
    shop.group.userData.bandDirty = true;
    applyFacade();
    pets.setAccessory(equipped(state.G, 'pet')?.acc ?? null);
    applyPaint();
    fx.confetti(sim.owner.p.root.position.clone().setY(2.2), 30);
  });

  const trees = [];
  decor.traverse((o) => o.userData.sway !== undefined && trees.push(o));

  function refreshVitrine(i) {
    const f = CONFIG.flavors[i];
    const st = state.flavors[f.id];
    const v = vitrines[i];
    v.setLocked(!st.unlocked);
    v.setLevel(st.level);
    v.refreshSprites(overlay, { locked: false, level: st.level, cost: f.unlockCost, moneyText: money });
    if (!st.unlocked && v.badge) v.badge.visible = false;
    if (i === 0 && state.placed?.vit0 === false) {
      if (v.tag) v.tag.visible = false;
      if (v.badge) v.badge.visible = false;
    }
    const tap = { type: 'vitrine', index: i, id: f.id };
    if (v.tag) v.tag.userData.tap = tap;
    if (v.badge) v.badge.userData.tap = tap;
  }
  vitrines.forEach((_, i) => refreshVitrine(i));
  bus.on('unlock', () => setTimeout(() => line.refresh(), 0));
  const applyToppings = () => vitrines.forEach((v) => v.setToppings(toppings(state.G)));
  applyToppings();
  bus.on('recipe', () => {
    applyToppings();
    vitrines.forEach((v) => celebrateBody(v));
  });
  function celebrateBody(v) {
    gsap.fromTo(v.body.scale, { y: 0.8 }, { y: 1, duration: 0.7, ease: 'elastic.out(1,0.35)' });
    fx.confetti(v.scoopTop.clone().setY(2.2), 25);
  }

  function celebrate(i) {
    const v = vitrines[i];
    gsap.fromTo(v.body.scale, { x: 1.1, y: 0.85, z: 1.1 }, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'elastic.out(1,0.4)' });
    // rustig: een paar sprinkels en een glinstering over het ijs
    fx.confetti(v.scoopTop.clone().setY(2.2), 14);
    fx.sparkle(v.scoopTop.clone().setY(1.6), 8, 0.7);
    audio.play('upgrade');
  }
  bus.on('upgrade', (id, lvl, milestone, kind) => {
    const i = eco.flavorIndex(id);
    refreshVitrine(i);
    celebrate(i);
    if (milestone) {
      fx.confetti(vitrines[i].scoopTop.clone().setY(2.6), 90);
      fx.floatText(vitrines[i].scoopTop.clone().setY(2.9), t('fx.milestone'), '#FFC857', 0.6);
      if (kind !== 'recipe') hud.toast(t('toast.milestone', { flavor: t('flavor.' + id) }));
    }
  });
  bus.on('unlock', (id) => {
    const i = eco.flavorIndex(id);
    refreshVitrine(i);
    celebrate(i);
  });
  bus.on('counterCash', (spot, amount) => cash.set(spot, amount));
  bus.on('cashierCollect', (spot) => hud.flyCoins(toScreen(cash.worldPos(spot)), 3));

  // camera
  const rig = createCameraRig(camera, canvas, VIEWS, {
    onTap,
    onStick: () => {}, // geen joystick: de eigenaar loopt zelf, jij tikt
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
      sim.owner.p.hit,
      ...builds.hits(),
      ...specials.hits(),
      ...street.boardHit(),
      ...oddities.hits(),
      ...pets.hits(),
      ...construction.hits(),
      ...(hall.visible ? [barHit] : []),
      ...(shop.storage.visible ? [shop.storage.userData.hit] : []),
      ...shopMenuHit,
      ...vitrines.map((v) => v.hit),
      ...groundView.hits(),
      ...counters.filter((g) => g.visible).map((g) => g.children.find((c) => c.userData.tap?.type === 'counter')),
      ...tables.filter((g) => g.visible).map((g) => g.children.find((c) => c.userData.tap?.type === 'tableObj')),
      ...Object.values(huts)
        .filter((h) => h.visible)
        .map((h) => h.children.find((c) => c.userData.tap)),
    ];
  }
  const shopMenuHit = [];
  shop.group.traverse((o) => o.userData.tap?.type === 'menu' && shopMenuHit.push(o));
  const PRIORITY = { pet: 2, storage: 5, construction: 1, odd: 1, menu: 3, marketing: 2, cash: 0, van: 0, customer: 1, build: 2, vitrine: 3, staff: 3, office: 3, bolle: 4 };
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  function pick(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const ov = ray.intersectObjects(overlay.children.filter((o) => o.userData.tap && o.visible), false);
    const hits = ray.intersectObjects(tapTargets(), false);
    return { ov: ov.map((h) => h.object.userData.tap?.type), hits: hits.map((h) => h.object.userData.tap?.type) };
  }
  function onTap(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    let tap = null;
    const ov = ray.intersectObjects(
      overlay.children.filter((o) => o.userData.tap && o.visible),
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
      // tik op de grond: vieze tafel afruimen, of je eigenaar aanmoedigen
      const hitPt = new THREE.Vector3();
      if (ray.ray.intersectPlane(ground, hitPt)) {
        const ti = state.dirty.findIndex((d, i) => d && LAYOUT.tables[i].pos.distanceTo(new THREE.Vector3(hitPt.x, LAYOUT.tables[i].pos.y, hitPt.z)) < 1.6);
        if (ti >= 0 && sim.cleanTable(ti)) {
          audio.play('pop');
          fx.sprinkles(LAYOUT.tables[ti].pos.clone().setY(1), 8);
        } else {
          sim.cheer();
          fx.sprinkles(hitPt.clone().setY(0.3), 4);
          fx.floatText(hitPt.clone().setY(0.6), '♥', '#FF8FB1', 0.4);
        }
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
    } else if (tap.type === 'obstacle') {
      audio.play('tap');
      bus.emit('openObstacle', tap.id);
    } else if (tap.type === 'counter' || tap.type === 'tableObj') {
      audio.play('tap');
      bus.emit('openObj', tap.type === 'counter' ? 'cnt' : 'table', tap.index);
    } else if (tap.type === 'owner') {
      audio.play('tap');
      bus.emit('openYou');
    } else if (tap.type === 'construction') {
      audio.play('tap');
      hud.openConstruction(tap.id);
    } else if (tap.type === 'odd') {
      oddities.tap();
    } else if (tap.type === 'menu') {
      audio.play('tap');
      hud.openMenu();
    } else if (tap.type === 'pet' && pets._list?.[tap.index]?.mode === 'stray') {
      bus.emit('strayTap');
      pets.hold(tap.index, 2, camera.position);
    } else if (tap.type === 'pet') {
      // aaien: even stilstaan, blij huppeltje, hartjes
      const pp = pets.pos(tap.index);
      pets.hold(tap.index, 2.6, camera.position);
      audio.play('giggle');
      for (let k = 0; k < 3; k++) setTimeout(() => fx.floatText(pp.clone().setY(1.1 + k * 0.15), '♥', '#FF8FB1', 0.45), k * 220);
      eco.stat(state, 'petted');
    } else if (tap.type === 'storage') {
      audio.play('tap');
      bus.emit('openBuildShop', 'bld');
    } else if (tap.type === 'marketing') {
      audio.play('tap');
      hud.openMarketing();
    } else if (tap.type === 'van') {
      specials.claimVan(true);
    } else if (tap.type === 'staff') {
      audio.play('tap');
      gsap.fromTo(huts.staff.scale, { y: 0.74 }, { y: 0.82, duration: 0.45, ease: 'elastic.out(1,0.4)' });
      hud.openStaff();
    } else if (tap.type === 'office') {
      audio.play('tap');
      gsap.fromTo(huts.office.scale, { y: 0.74 }, { y: 0.82, duration: 0.45, ease: 'elastic.out(1,0.4)' });
      hud.openOffice();
    } else if (tap.type === 'build') {
      audio.play('tap');
      const from = sim.owner.p.root.position.clone().setY(1.4);
      if (!builds.tapPay(tap.id, from)) hud.toast(t('toast.notEnough'));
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
      // tik op een wachtende klant
      const c = sim.customers.find((q) => q.state === 'waiting' && !q.tapped);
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

  // bordjes in de straat: zie je volgende grote stap (opslag vergroten, het pand naast je huren)
  const GOAL_SIGNS = [
    { id: 'verbouw', pos: new THREE.Vector3(-0.6, 4.1, -1.2) },
    { id: 'hall', pos: new THREE.Vector3(9.4, 4.4, 1.0) },
  ];
  const signKey = {};
  for (const s of GOAL_SIGNS) {
    s.sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false }));
    s.sp.renderOrder = 5;
    s.sp.position.copy(s.pos);
    s.sp.userData.tap = { type: 'storage' };
    s.sp.visible = false;
    overlay.add(s.sp);
  }
  function refreshGoalSigns() {
    for (const s of GOAL_SIGNS) {
      const b = eco.buildDef(s.id);
      // tijdens de tutorial niet: dan zit het bordje over de knoppen en leidt het af van Fien
      const tut = document.getElementById('hud')?.classList.contains('tut-on');
      const show = b && !tut && !eco.isBuilt(state, s.id) && !eco.underConstruction(state, s.id) && !editor?.active;
      // niet over de knoppenkolom links of de bovenbalk heen (telefoon): dan liever even weg
      const sc = show ? toScreen(s.pos) : null;
      const clash = sc && (sc.x < 170 || sc.y < 200);
      s.sp.visible = !!show && !clash;
      if (!show || clash) continue;
      const avail = eco.buildAvailable(state, b);
      const left = b.cost - eco.buildPaid(state, s.id);
      const can = avail && state.money >= left;
      const text = avail ? `${t('bs.bld.' + s.id)} · ${money(left)}` : t('bs.bld.' + s.id);
      const key = text + can;
      if (signKey[s.id] === key) continue;
      signKey[s.id] = key;
      const tx = pillTexture(text, { bg: can ? '#FFC857' : '#F5EEE3', icon: avail ? null : 'lock' });
      s.sp.material.map?.dispose();
      s.sp.material.map = tx;
      s.sp.material.needsUpdate = true;
      const h = 0.5;
      s.sp.scale.set(h * tx.userData.aspect, h, 1);
    }
  }
  setInterval(refreshGoalSigns, 800);

  // groene pijlen "hier kun je iets verbeteren"
  const arrowTex = upArrowTexture();
  const arrows = {};
  function arrowAt(key, pos, show) {
    let a = arrows[key];
    if (!a) {
      a = arrows[key] = spriteFrom(arrowTex, 0.62);
      a.userData.base = pos.clone();
      overlay.add(a);
    }
    a.visible = show;
    return a;
  }
  function updateArrows(time) {
    vitrines.forEach((v, i) => {
      const f = CONFIG.flavors[i];
      const st = state.flavors[f.id];
      const show = st.unlocked && !eco.isMaxLevel(state, f.id) && state.money >= eco.upgradeCost(state, f.id);
      const a = arrowAt('v' + i, v.scoopTop.clone().add(new THREE.Vector3(0.75, 1.35, 0.5)), show);
      a.position.copy(a.userData.base).setY(a.userData.base.y + Math.abs(Math.sin(time * 4 + i)) * 0.18);
      a.userData.tap = { type: 'vitrine', index: i, id: f.id };
    });
    if (huts.staff) {
      const hc = eco.hireCost(state),
        cheapest = Math.min(hc ?? Infinity, eco.upgCost(state, 'speed') ?? Infinity, eco.upgCost(state, 'capacity') ?? Infinity);
      const a = arrowAt('staff', huts.staff.position.clone().add(new THREE.Vector3(0, 3.6, 0.5)), huts.staff.visible && state.money >= cheapest);
      a.position.copy(a.userData.base).setY(a.userData.base.y + Math.abs(Math.sin(time * 4)) * 0.18);
      a.userData.tap = { type: 'staff' };
    }
    if (huts.office) {
      const c = eco.managerUpgradeCost(state);
      const a = arrowAt('office', huts.office.position.clone().add(new THREE.Vector3(0, 3.6, 0.5)), huts.office.visible && c != null && state.money >= c);
      a.position.copy(a.userData.base).setY(a.userData.base.y + Math.abs(Math.sin(time * 4 + 1)) * 0.18);
      a.userData.tap = { type: 'office' };
    }
  }

  /** Schermpositie voor de wijzer bij het huidige doel. */
  function goalTarget(g) {
    const fi = (i) => vitrines[i];
    switch (g.t) {
      case 'selfServe': {
        // wijs naar een wachtende klant (daar tik je op), niet naar de vitrine
        const c = sim.customers.find((q) => q.state === 'waiting' && !q.tapped);
        return c ? toScreen(c.p.root.position.clone().setY(3.1)) : null;
      }
      case 'terrace':
        return navTarget(t('bs.title'));
      case 'crea':
        return navTarget(t('lab.title'));
      case 'counters':
        return state.money >= (CONFIG.floor.counterCost[(state.counters ?? 3) - 1] ?? Infinity) * CONFIG.mult ? navTarget(t('bs.title')) : null;
      case 'mkt':
      case 'stat':
        if (g.t === 'stat' && g.key === 'placed') return navTarget(t('edit.title'));
        if (g.t === 'stat' && g.key !== 'campaigns') return null;
        return eco.isBuilt(state, 'board') ? toScreen(new THREE.Vector3(2.2, 2.4, 11.0)) : null;
      case 'build': {
        const b = eco.buildDef(g.id);
        if (!b || !eco.buildAvailable(state, b)) return null;
        // tafels en vitrines: wijs naar de bouwknop
        // alles koop je in de bouwwinkel: wijs naar de bouwknop als je het kunt betalen
        return state.money >= b.cost - eco.buildPaid(state, b.id) ? navTarget(t('bs.title')) : null;
        const v = toScreen(new THREE.Vector3(b.pos[0], b.kind === 'flavor' ? 2.7 : 1.5, b.kind === 'flavor' ? -2.75 : b.pos[1]));
        return v.x > 0 && v.x < innerWidth && v.y > 0 && v.y < innerHeight ? v : null;
      }
      case 'menu': {
        const v = toScreen(new THREE.Vector3(-4.55, 2.6, -3.7));
        return state.money >= (eco.menuCost(state, g.id) ?? Infinity) ? v : null;
      }
      case 'level':
        return state.money >= eco.upgradeCost(state, CONFIG.flavors[g.f].id) ? toScreen(fi(g.f).scoopTop.clone().setY(2.6)) : null;
      case 'hire':
      case 'staffUpg':
        return huts.staff?.visible ? toScreen(huts.staff.position.clone().setY(4.3)) : null;
      case 'manager':
        return huts.office?.visible ? toScreen(huts.office.position.clone().setY(4.3)) : null;
      case 'clean': {
        const i = state.dirty.findIndex(Boolean);
        return i >= 0 ? toScreen(LAYOUT.tables[i].pos.clone().setY(1.6)) : null;
      }
    }
    return null;
  }

  let time = 0;
  function step(dt) {
    time += dt;
    sim.update(dt);
    player.update(dt);
    specials.update(dt);
    premium.update(dt);
    streetLife.update(dt, Math.max(0, nightK));
    street.update(dt);
    oddities.update(dt);
    construction.update(dt);
    fx.update(dt);
  }
  let ambT = 8;
  // dt = rest van de simulatie-stap, vdt = echte frametijd (voor animaties, ook op trage toestellen)
  function update(dt, vdt = dt) {
    step(dt);
    if ((evT -= vdt) <= 0) {
      evT = 2;
      eventDecor.set(WEEK.active(state));
    }
    eventDecor.update(vdt);
    // muziek bij de stemming: regen, avond of dag
    {
      const m = specials.weather === 'rain' ? 'regen' : nightK > 0.5 ? 'avond' : 'dag';
      if (m !== lastMood) {
        lastMood = m;
        audio.setMood?.(m);
      }
    }
    if ((steamT -= vdt) <= 0) {
      steamT = 0.45;
      for (const c of sim.customers) if (c.dish?.userData.warm && c.dish.parent) fx.steam(c.dish.position.clone().setY(c.dish.position.y + 0.18));
    }
    bolle.update(vdt);
    cash.update(time);
    rig.update(vdt);
    line.tick(vdt);
    updateNight(vdt);
    // licht in één keer per beeldje: dag/nacht als basis, daarboven hitte (warmer) en regen (iets donkerder)
    {
      const hk = specials.heatK?.() || 0, rk = specials.rainK?.() || 0;
      if (sun.userData.nightColor) sun.color.copy(sun.userData.nightColor).lerp(HEAT_COL, hk * 0.6);
      if (sun.userData.baseI != null) sun.intensity = sun.userData.baseI * (1 - 0.22 * rk);
      if (hemi.userData.baseI != null) hemi.intensity = hemi.userData.baseI * (1 - 0.1 * rk);
    }
    terraceView.update(vdt, nightK);
    wallView.update(nightK);
    // voorgevelband: doorzichtig als je de zaak in kijkt, dicht als je uitzoomt
    const frontA = rig.view === 'inside' ? 1 : THREE.MathUtils.clamp((rig.zoom - 1.12) / 0.3, 0, 1) * 0.66 + 0.34;
    shop.setFrontAlpha(frontA);
    terraceView.setAlpha(frontA < 0.99 ? Math.max(0.18, frontA - 0.12) : 1);
    pets.update(vdt);
    for (const tr of trees) tr.rotation.z = Math.sin(time * 1.2 + tr.userData.sway) * 0.025;
    const wind = specials.weather === 'rain' ? 2.2 : 1;
    shop.awning.rotation.x = (shop.awning.userData.baseRot ?? 0.45) + Math.sin(time * 1.3) * 0.02 * wind + Math.sin(time * 3.1) * 0.006 * wind;
    for (const o of swayers) o.rotation.x = o.userData.awnSway.base + Math.sin(time * 1.6 + o.userData.awnSway.ph) * 0.03 * wind;
    for (const o of spinners) o.userData.mill ? (o.rotation.z -= vdt * 0.35) : (o.rotation.y += vdt * 1.2);
    canal?.userData.update(vdt);
    coast?.update(vdt, time);
    piazza?.update(vdt, time);
    // grachtgeluiden af en toe: meeuwen (overdag) en een bootje
    ambT -= vdt;
    if (ambT <= 0) {
      ambT = 14 + Math.random() * 20;
      if (Math.random() < 0.6 && nightK < 0.5) audio.play('gull', 0.9 + Math.random() * 0.25);
      else audio.play('boat');
    }
    seasonParticles?.update(vdt);
    updateArrows(time);

    quality(vdt);
    // zonder dikke cartoonlijnen: rustiger, volwassener beeld
    if (OUTLINES) effect.render(scene, camera);
    else if (state.G.settings?.depth !== false && qLevel < 2 && !editor.active) diorama.render(scene, camera, { band: rig.zoom < 0.8 ? 0.26 : 0.17 });
    else renderer.render(scene, camera);
    renderer.autoClear = false;
    renderer.render(overlay, camera);
    renderer.autoClear = true;
  }

  // beeldkwaliteit: trage toestellen schakelen vanzelf terug (schaduw minder vaak, dan uit en scherpte omlaag)
  const basePR = renderer.getPixelRatio();
  const qFixed = new URLSearchParams(location.search).has('hq');
  let qLevel = 0, qApplied = 0, qEma = 1 / 60, qT = 0, qSlow = 0, qFrame = 0;
  function applyQuality(l) {
    qApplied = l;
    document.body.classList.toggle('saver', l >= 2);
    renderer.shadowMap.autoUpdate = l === 0;
    renderer.shadowMap.needsUpdate = true;
    sun.castShadow = l < 2;
    renderer.setPixelRatio(l >= 2 ? Math.min(basePR, 1.25) : basePR);
    dispatchEvent(new Event('resize'));
  }
  function quality(dt) {
    qT += dt;
    qEma = qEma * 0.95 + Math.min(dt, 0.2) * 0.05;
    if (state.G.settings?.saver) qLevel = 2;
    else if (qApplied === 2 && state.G.settings?.saver === false && !state.G.settings?.saverAuto) qLevel = 0;
    // na het opstarten meten: blijft het traag, dan een stapje terug (nooit vanzelf weer omhoog)
    if (qT > 5 && !qFixed && !state.G.settings?.saver && qLevel < 2 && document.visibilityState === 'visible') {
      qSlow = qEma > 0.03 ? qSlow + dt : 0;
      if (qSlow > 3) {
        qLevel++;
        qSlow = 0;
        qEma = 1 / 60;
        if (qLevel === 2) state.G.settings.saverAuto = 1;
      }
    }
    if (state.G.settings?.saverAuto && !state.G.settings?.saver && qLevel < 2 && qT < 1) qLevel = 2;
    if (qLevel !== qApplied) applyQuality(qLevel);
    if (qLevel === 1 && ++qFrame % 3 === 0) renderer.shadowMap.needsUpdate = true;
  }

  // inrichtmodus (decor, tafels verplaatsen)
  applySeasonLook(scene);
  const seasonParticles = createSeasonParticles(scene);
  const wallView = createWallView({ scene, state });
  const editor = createEditor({ scene, camera, canvas, rig, state, sim, tables, messes, counters, vitrines, fx, audio, toast: (m) => hud.toast(m), t, wallView });
  // tafels die verplaatst zijn: binnen/buiten opnieuw bepalen; decor dat niet meer past gaat naar de opslag
  LAYOUT.tables.forEach((tb, i) => {
    const inside = /^(in|shop)$/.test(F.zoneFor(state, tb.pos.x, tb.pos.z) || '');
    if (inside !== !!tb.inside) {
      tb.inside = inside;
      setModel(i);
    }
  });
  for (const p of [...(state.layout || [])]) if (!F.checkPlace(state, { key: 'decor' + p.uid, kind: 'decor', item: p.item }, p.x, p.z, p.rot || 0).ok) D.storeDecor(state, p);
  editor.rebuild();
  // schermpositie van een knop in de zijbalk (voor de wijzer van de gids)
  function navTarget(label) {
    const btn = [...document.querySelectorAll('#nav button')].find((b) => b.getAttribute('aria-label') === label);
    if (!btn || btn.classList.contains('feature-off')) return null;
    const r = btn.getBoundingClientRect();
    return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  }
  /** Foto: één beeld renderen en als PNG teruggeven. */
  function snapshot() {
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');
  }
  const fxText = (c, txt, col) => fx.floatText(c.p.root.position.clone().setY(2.7), txt, col, 0.55);
  // alle shaders vooraf klaarzetten (voorkomt haperen in de eerste seconden, ook als je meteen een menu opent)
  try {
    renderer.compile(scene, camera);
  } catch {
    /* oudere toestellen: dan gewoon bij de eerste beelden */
  }
  return { overlay, fx, construction, pets, pick, V3: THREE.Vector3, fxText, snapshot, counters, syncFloor, tables, messes, cash, specials, street, rig, oddities, builds, vitrines, editor, update, step, player, toScreen, tutorialTarget, goalTarget, renderer, scene, camera, sim };
}

/** Lucht: zacht verloop van hemelsblauw naar een warme horizon. */
function skyTexture(cols = ['#8fd3f4', '#cdeee9', '#fff1d6']) {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, cols[0]);
  gr.addColorStop(0.6, cols[1]);
  gr.addColorStop(1, cols[2]);
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
