// Eén palet en één toon-shader voor alles, zodat het als één eigen stijl voelt.
import * as THREE from 'three';

export const PAL = {
  aardbei: 0xcf7a62,
  aardbeiDark: 0xa95a45,
  pistache: 0xa7bf9c,
  vanille: 0xf3ece0,
  mint: 0x8fb5a6,
  mango: 0xd6a548,
  choc: 0x3a2e28,
  white: 0xffffff,
  cream: 0xf7f2ea,
  wafel: 0xe9a955,
  wafelDark: 0xc98535,
  grass: 0x8fcf7e,
  grassDark: 0x86c27a,
  leaf: 0x86c98a,
  leafDark: 0x6fb879,
  trunk: 0x9b6b4a,
  sky: 0xcdeee9,
  steel: 0xdfe7ea,
  lilac: 0xb3a7c6,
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

/**
 * Toon-materiaal uit het palet. Gedeeld per kleur, tenzij `unique` of eigen params.
 * opts: { outline:false, thick:number, flat:true, unique:true, params:{...} }
 */
export function toon(color, opts = {}) {
  const key = `${color}|${opts.outline === false ? 0 : 1}|${opts.thick ?? ''}|${opts.flat ? 1 : 0}`;
  const shared = !opts.unique && !opts.params;
  if (shared && cache.has(key)) return cache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: gradient(), ...(opts.params || {}) });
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
        const t = new THREE.MeshToonMaterial({ color: m.color ?? 0xffffff, map: m.map ?? null, gradientMap: gradient() });
        if (!outline) t.userData.outlineParameters = { visible: false };
        toonCache.set(key, t);
      }
      return toonCache.get(key);
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
  return obj;
}
