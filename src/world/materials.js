// Eén palet en één toon-shader voor alles, zodat het als één eigen stijl voelt.
import * as THREE from 'three';

// Palet (stijlrevisie): helder en snoepig, maar warm en gezellig — geen felle neon.
export const PAL = {
  aardbei: 0xf2847a,
  aardbeiDark: 0xd2625a,
  pistache: 0xa6d98e,
  vanille: 0xfff2d8,
  mint: 0x7fd0bd,
  mango: 0xffbf4d,
  choc: 0x3a2e28,
  white: 0xffffff,
  cream: 0xf7f2ea,
  wafel: 0xf2b25a,
  wafelDark: 0xd48c3a,
  grass: 0x94db78,
  grassDark: 0x84cc6c,
  leaf: 0x7fcf72,
  leafDark: 0x5fb85c,
  trunk: 0x9b6b4a,
  sky: 0xcdeee9,
  steel: 0xdfe7ea,
  lilac: 0xc4aef0,
  sky2: 0x9bbfcf,
};

export const OUTLINE_RGB = [0x5b / 255, 0x3a / 255, 0x29 / 255];

let gradientMap;
function gradient() {
  if (gradientMap) return gradientMap;
  // 3 tonen: schaduw, midden, licht — zachte cartoon-overgang
  // zachter en lichter (casual-stijl): schaduwen blijven kleurrijk
  const data = new Uint8Array([150, 150, 150, 255, 182, 182, 182, 255, 212, 212, 212, 255, 236, 236, 236, 255, 252, 252, 252, 255, 255, 255, 255, 255]);
  gradientMap = new THREE.DataTexture(data, 6, 1, THREE.RGBAFormat);
  gradientMap.minFilter = gradientMap.magFilter = THREE.LinearFilter;
  gradientMap.generateMipmaps = false;
  gradientMap.needsUpdate = true;
  return gradientMap;
}

const cache = new Map();

// Stijl: 'soft' = zachte klei-look (zachte overgangen, warm strijklicht); 'toon' = de oude cartoontrappen (?toon)
export const STYLE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('toon') ? 'toon' : 'soft';
function makeMat(params) {
  if (STYLE === 'toon') return new THREE.MeshToonMaterial({ gradientMap: gradient(), ...params });
  const { gradientMap, ...rest } = params;
  void gradientMap;
  return new THREE.MeshLambertMaterial(rest);
}

/**
 * Toon-materiaal uit het palet. Gedeeld per kleur, tenzij `unique` of eigen params.
 * opts: { outline:false, thick:number, flat:true, unique:true, params:{...} }
 */
export function toon(color, opts = {}) {
  const key = `${color}|${opts.outline === false ? 0 : 1}|${opts.thick ?? ''}|${opts.flat ? 1 : 0}`;
  const shared = !opts.unique && !opts.params;
  if (shared && cache.has(key)) return cache.get(key);
  const m = makeMat({ color, ...(opts.params || {}) });
  if (opts.flat) m.flatShading = true;
  if (opts.outline === false) m.userData.outlineParameters = { visible: false };
  else if (opts.thick) m.userData.outlineParameters = { thickness: opts.thick };
  if (shared) cache.set(key, m);
  return m;
}

export function texturedToon(map, opts = {}) {
  map.colorSpace = THREE.SRGBColorSpace;
  return toon(0xffffff, { ...opts, params: { map, ...(opts.params || {}) } });
}

const toonCache = new Map();
/** Zet de materialen van een geladen model om naar onze toon-shading (gedeeld per origineel materiaal). */
export function toonify(obj, { outline = true } = {}) {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const out = mats.map((m) => {
      const key = m.uuid + (outline ? '' : '-no');
      if (!toonCache.has(key)) {
        if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        const t = makeMat({ color: m.color ?? 0xffffff, map: m.map ?? null });
        if (!outline) t.userData.outlineParameters = { visible: false };
        toonCache.set(key, t);
      }
      return toonCache.get(key);
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
  return obj;
}

// Zachte kistjes: alle meubels en kleine bouwdelen krijgen afgeronde randen (geen harde blokken).
// Heel dunne plaatjes blijven gewoon een blok (afronden zie je daar niet en kost alleen hoekpunten).
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export function softBox(w = 1, h = 1, d = 1) {
  const m = Math.min(w, h, d);
  if (STYLE === 'toon' || m < 0.035) return new THREE.BoxGeometry(w, h, d);
  return new RoundedBoxGeometry(w, h, d, 2, Math.min(m * 0.22, 0.07));
}
