// Aankleding rond de zaak met echte CC0-modellen (Kenney Nature/Food, KayKit City Builder).
// Per thema (locatie) een andere set: dorp, strand, stad, pretpark, sneeuw, fabriek, maan.
import { buildCanalTown } from './canal.js';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { prop, ASSETS } from './assets.js';
import { toonify, toon } from './materials.js';
import gsap from 'gsap';

const rnd = (a, b) => a + Math.random() * (b - a);

// rechts van het plein staat de binnenzaal: daar geen huizen, bomen of struiken
const inHallArea = (x, z) => x > 8.9 && x < 21.6 && z > -5 && z < 8.6;
function place(group, obj, x, z, rotY = 0, scale = 1) {
  if (inHallArea(x, z)) return;
  obj.position.set(x, 0, z);
  obj.rotation.y = rotY;
  obj.scale.multiplyScalar(scale);
  group.add(obj);
  return obj;
}

const P = (id, h) => prop(id, h, toonify);

/** Huizenrij achter en naast de zaak */
function town(g, ids) {
  const back = [
    [-12.5, -8.2],
    [-6.6, -8.6],
    [6.8, -8.6],
    [12.6, -8.2],
    [0, -9.6],
  ];
  back.forEach(([x, z], i) => place(g, P(ids[i % ids.length], 6.2 + (i % 3) * 0.8), x, z, 0));
  const sides = [
    [-11.5, -1.5, Math.PI / 2],
    [11.5, -1.5, -Math.PI / 2],
    [-12, 5.5, Math.PI / 2],
    [12, 5.5, -Math.PI / 2],
  ];
  sides.forEach(([x, z, r], i) => place(g, P(ids[(i + 2) % ids.length], 5.6), x, z, r));
}

function ring(g, ids, h, positions) {
  positions.forEach(([x, z], i) => {
    const o = P(ids[i % ids.length], h * rnd(0.85, 1.15));
    place(g, o, x, z, rnd(0, Math.PI * 2));
    if (o.children[0]) o.userData.sway = Math.random() * 6;
  });
}

// randen van het plein (bomen, struiken)
const TREE_SPOTS = [
  [-8.4, -1.6],
  [8.6, -1.0],
  [-10.2, 9.8],
  [10.4, 10.6],
  [-13.5, 2.5],
  [13.8, 2.0],
  [-9.8, 17.8],
  [9.6, 18.2],
];
const BUSH_SPOTS = [
  [-9.6, 1.2],
  [-9.7, 5.0],
  [9.6, 1.6],
  [9.7, 5.4],
  [-6.5, 11.2],
  [-1.6, 11.25],
  [1.6, 11.25],
  [6.4, 11.2],
  [-9.5, 8.0],
  [9.5, 8.2],
];

export function buildDecor(theme) {
  const g = new THREE.Group();
  const city = ['kaykit/building_A_withoutBase.gltf', 'kaykit/building_E_withoutBase.gltf', 'kaykit/building_G_withoutBase.gltf', 'kaykit/building_B_withoutBase.gltf', 'kaykit/building_H_withoutBase.gltf'];

  switch (theme) {
    case 'beach':
      ring(g, ['tree_palm'], 4.2, TREE_SPOTS);
      ring(g, ['rock_small', 'bush'], 0.7, BUSH_SPOTS);
      break;
    case 'snow':
      ring(g, ['tree_pine_tall', 'tree_pine'], 4.6, TREE_SPOTS.concat([[-12, -6], [12, -6], [0, -9]]));
      ring(g, ['rock_large', 'rock_small'], 1.0, BUSH_SPOTS);
      break;
    case 'moon':
      ring(g, ['rock_large', 'rock_small'], 1.4, TREE_SPOTS.concat(BUSH_SPOTS));
      place(g, P('rocket', 6), -10, -6, 0.3);
      place(g, P('satellite_dish', 3), 10, -5, -0.6);
      break;
    case 'fair':
      town(g, city);
      ring(g, ['tree_fat', 'tree_oak'], 3.4, TREE_SPOTS);
      ring(g, ['bush_large', 'flower_red'], 0.9, BUSH_SPOTS);
      place(g, P('tent', 3.2), -10.5, -5, 0.4);
      place(g, P('tent', 3.2), 10.5, -5, -0.4);
      break;
    case 'halloween':
      town(g, city);
      ring(g, ['tree_autumn'], 3.4, TREE_SPOTS);
      ring(g, ['pumpkin'], 0.7, BUSH_SPOTS);
      break;
    case 'kingsday':
      town(g, city);
      ring(g, ['tree_oak', 'tree_fat'], 3.6, TREE_SPOTS);
      ring(g, ['flower_red', 'bush'], 0.85, BUSH_SPOTS);
      g.add(bunting(0xff8c20));
      break;
    case 'factory':
      town(g, ['kaykit/building_C_withoutBase.gltf', 'kaykit/building_D_withoutBase.gltf', 'kaykit/building_F_withoutBase.gltf']);
      ring(g, ['crate', 'barrel'], 0.9, BUSH_SPOTS);
      break;
    case 'city':
      town(g, city);
      ring(g, ['tree_oak', 'tree_fat'], 3.6, TREE_SPOTS);
      ring(g, ['kaykit/bush.gltf'], 1.1, BUSH_SPOTS);
      break;
    default: // dorp: grachtenpanden in de straat erachter (de winkelstraat zelf staat in world.js)
      g.add(buildCanalTown());
  }

  // straatmeubilair (overal behalve maan)
  if (theme !== 'moon') {
    place(g, P('kaykit/trash_A.gltf', 0.9), -9.6, 11.0, 0);
    place(g, P('kaykit/firehydrant.gltf', 0.7), 19.2, 11.2, 0);
  }
  return g;
}

/** Huisdieren die over het plein scharrelen (geanimeerd, Quaternius CC0). */
export function createPets(scene, theme, { shopZone = null } = {}) {
  if (theme === 'moon') return { update() {} };
  const pets = [
    { id: 'cat', len: 0.75 },
    { id: 'shiba', len: 0.95 },
  ]
    .filter((p) => ASSETS.props[p.id])
    .map((p) => {
      const src = ASSETS.props[p.id];
      const model = cloneSkinned(src.scene);
      toonify(model);
      const wrap = new THREE.Group();
      wrap.add(model);
      scene.add(wrap);
      // grootte meten op de echte (geskinde) vorm
      const mixer = new THREE.AnimationMixer(model);
      const find = (name) => src.animations.find((a) => a.name.split('|').pop() === name);
      const walk = find('Walk') && mixer.clipAction(find('Walk'));
      const idle = find('Idle') && mixer.clipAction(find('Idle'));
      (idle || walk)?.play();
      mixer.update(0);
      wrap.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model, true);
      const size = box.getSize(new THREE.Vector3());
      model.scale.multiplyScalar(p.len / Math.max(size.x, size.z, 1e-3));
      wrap.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(model, true);
      model.position.y -= box2.min.y;
      const pos = new THREE.Vector3(rnd(-7, 7), 0, rnd(5, 10));
      wrap.position.copy(pos);
      // onzichtbare tikbol: aaien!
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.35;
      wrap.add(hit);
      return { id: p.id, o: wrap, mixer, walk, idle, moving: false, target: pos.clone(), wait: rnd(1, 4), hit, hold: 0, face: null, h: box2.max.y - box2.min.y, len: p.len };
    });
  pets.forEach((p, i) => (p.hit.userData.tap = { type: 'pet', index: i }));
  // de kat woont in je zaak: loopt binnen rond en slaapt graag in de etalage
  const shopCat = shopZone ? pets.find((p) => p.id === 'cat') : null;
  if (shopCat) {
    const z = shopZone();
    shopCat.o.position.set((z.x1 + z.x2) / 2, 0, 1.3);
    shopCat.target.copy(shopCat.o.position);
    shopCat.home = true;
  }
  // mandje (na adoptie): de kat slaapt er graag in
  let basket = null;
  function setBasket(color) {
    if (!shopCat) return;
    if (basket) scene.remove(basket);
    basket = null;
    if (color == null) return;
    const z = shopZone();
    basket = new THREE.Group();
    const wicker = toon(0xb98a55);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 20), wicker);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.16;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.27, 0.16, 18), wicker);
    bowl.position.y = 0.08;
    const pillow = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 18), toon(color));
    pillow.position.y = 0.15;
    basket.add(bowl, rim, pillow);
    basket.position.set(z.x2 - 0.7, 0, 1.35);
    basket.traverse((o) => o.isMesh && (o.castShadow = true));
    scene.add(basket);
  }
  function catTarget(p) {
    const z = shopZone();
    if (basket && Math.random() < 0.3) {
      p.sill = false;
      p.inBasket = true;
      return basket.position.clone();
    }
    p.inBasket = false;
    if (Math.random() < 0.35) {
      // in de etalage: op de vensterbank
      p.sill = true;
      return new THREE.Vector3(rnd(z.x1 + 0.4, z.x2 - 0.4), 0, 1.78);
    }
    p.sill = false;
    return new THREE.Vector3(rnd(z.x1 + 0.3, z.x2), 0, rnd(0.85, 1.6));
  }
  // accessoire voor de kat (aankleden in Stijl)
  let acc = null;
  function setAccessory(kind) {
    if (!shopCat) return;
    if (acc) shopCat.o.remove(acc);
    acc = null;
    if (!kind) return;
    const g = new THREE.Group();
    const h = shopCat.h || 0.4,
      L = shopCat.len;
    g.position.set(0, h * 0.78, L * 0.32);
    if (kind === 'strik') {
      const m = toon(0xe8465f);
      for (const s of [-1, 1]) {
        const b = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.09, 4), m);
        b.rotation.z = (s * Math.PI) / 2;
        b.position.x = s * 0.045;
        g.add(b);
      }
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), m));
    } else if (kind === 'sjaal') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.025, 6, 14), toon(0x7f9f8c));
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.02), toon(0x7f9f8c));
      tail.position.set(0.05, -0.06, 0.05);
      g.add(tail);
    } else if (kind === 'kroon') {
      g.position.set(0, h * 1.02, L * 0.36);
      const m = toon(0xf2c14e);
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.05, 8, 1, true), m));
      for (let k = 0; k < 5; k++) {
        const s = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.05, 4), m);
        s.position.set(Math.cos((k / 5) * Math.PI * 2) * 0.055, 0.045, Math.sin((k / 5) * Math.PI * 2) * 0.055);
        g.add(s);
      }
    }
    acc = g;
    shopCat.o.add(g);
  }
  const setMoving = (p, m) => {
    if (p.moving === m || !p.walk || !p.idle) return;
    p.moving = m;
    const [from, to] = m ? [p.idle, p.walk] : [p.walk, p.idle];
    to.reset().play();
    from.crossFadeTo(to, 0.25, false);
  };
  return {
    hits: () => pets.filter((p) => p.o.visible).map((p) => p.hit),
    /** Even stilstaan en naar iemand kijken (geaaid worden). */
    hold(i, t, face) {
      const p = pets[i];
      if (!p) return;
      p.hold = t;
      p.face = face ? face.clone() : null;
      p.target.copy(p.o.position);
    },
    pos: (i) => pets[i]?.o.position,
    setBasket,
    /** Kat: 'hidden' (nog niet vrijgespeeld), 'stray' (zwerfkatje bij de deur) of 'home' (woont in je zaak). */
    setCatMode(mode, door) {
      if (!shopCat) return;
      shopCat.mode = mode;
      shopCat.o.visible = mode !== 'hidden';
      shopCat.hit.visible = false;
      shopCat.home = mode === 'home';
      if (mode === 'stray') {
        shopCat.stray = door.clone();
        shopCat.o.position.set(door.x + (Math.random() < 0.5 ? -4 : 4), 0, door.z + 1.6);
        shopCat.target.set(door.x + 0.7, 0, door.z + 0.9);
        shopCat.wait = 6;
      } else shopCat.stray = null;
      if (mode === 'home') {
        const z = shopZone();
        shopCat.o.position.set((z.x1 + z.x2) / 2, 0, 1.3);
        shopCat.target.copy(shopCat.o.position);
      }
    },
    catMode: () => shopCat?.mode || 'home',
    find: (id) => pets.findIndex((p) => p.id === id),
    setAccessory,
    _list: pets,
    update(dt) {
      for (const p of pets) {
        p.mixer.update(dt);
        if (p.hold > 0) {
          p.hold -= dt;
          setMoving(p, false);
          if (p.face) {
            const ang = Math.atan2(p.face.x - p.o.position.x, p.face.z - p.o.position.z);
            p.o.rotation.y += Math.atan2(Math.sin(ang - p.o.rotation.y), Math.cos(ang - p.o.rotation.y)) * Math.min(1, dt * 6);
          }
          // kwispelen / blij huppeltje
          p.o.position.y = Math.abs(Math.sin(p.hold * 9)) * 0.05;
          continue;
        }
        if (!(p.sill || p.inBasket) || p.moving) p.o.position.y = 0;
        const d = p.target.clone().sub(p.o.position);
        d.y = 0;
        const len = d.length();
        if (len < 0.1) {
          setMoving(p, false);
          // aangekomen op de vensterbank: hupje omhoog en lekker liggen
          if (p.home && p.sill && p.o.position.y < 0.01) gsap.to(p.o.position, { y: 0.68, duration: 0.35, ease: 'power2.out' });
          if (p.home && p.inBasket && p.o.position.y < 0.01) p.o.position.y = 0.13;
          p.wait -= dt;
          if (p.wait <= 0) {
            if (p.stray) {
              // zwerfkatje: blijft rond de deur hangen, kijkt naar binnen
              p.target.set(p.stray.x + rnd(-0.9, 0.9), 0, p.stray.z + rnd(0.7, 1.4));
              p.wait = rnd(4, 9);
            } else if (p.home) {
              if (p.sill) gsap.to(p.o.position, { y: 0, duration: 0.3, ease: 'power2.in' });
              p.target.copy(catTarget(p));
              p.wait = p.sill ? rnd(10, 18) : rnd(3, 7);
            } else {
              p.target.set(rnd(-8.5, 8.5), 0, rnd(4.8, 11));
              p.wait = rnd(2, 6);
            }
          }
        } else {
          setMoving(p, true);
          p.o.position.addScaledVector(d.normalize(), Math.min(len, dt * 1.1));
          const ang = Math.atan2(d.x, d.z);
          p.o.rotation.y += Math.atan2(Math.sin(ang - p.o.rotation.y), Math.cos(ang - p.o.rotation.y)) * Math.min(1, dt * 6);
        }
      }
    },
  };
}

/** Slinger met vlaggetjes over het plein (feestdagen). */
function bunting(color) {
  const g = new THREE.Group();
  const cols = [color, 0xffffff, 0x3a5fcd, color, 0xffffff];
  for (let row = 0; row < 2; row++) {
    const z = 3 + row * 4.5;
    for (let i = 0; i < 18; i++) {
      const x = -8.5 + i * 1.0;
      const y = 3.4 - Math.sin((i / 17) * Math.PI) * 0.6;
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 3), toonMat(cols[i % cols.length]));
      f.position.set(x, y - 0.2, z);
      f.rotation.z = Math.PI;
      g.add(f);
    }
  }
  return g;
}
import { toon as toonMat } from './materials.js';
