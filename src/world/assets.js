// Laadt de 3D-modellen (Kenney Mini Characters, Nature/Food/Car Kit — CC0) vooraf, met voortgang.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const MODELS = (import.meta.env.BASE_URL || './') + 'models/';
const BASE = MODELS + 'kenney/';

export const CHARACTER_IDS = [
  'mini_female_a', 'mini_female_b', 'mini_female_c', 'mini_female_d', 'mini_female_e', 'mini_female_f',
  'mini_male_a', 'mini_male_b', 'mini_male_c', 'mini_male_d', 'mini_male_e', 'mini_male_f',
];
const PROPS = [
  'tree_oak', 'tree_fat', 'tree_pine', 'tree_pine_tall', 'tree_palm', 'tree_autumn', 'bush', 'bush_large',
  'flower_red', 'rock_small', 'rock_large', 'fence', 'van', 'taxi', 'sedan', 'cat', 'pug', 'shiba', 'ice_cream', 'cupcake', 'donut',
  'pumpkin', 'rocket', 'satellite_dish', 'tent', 'crate', 'barrel',
  ...['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((x) => `kaykit/building_${x}_withoutBase.gltf`),
  'kaykit/bench.gltf', 'kaykit/streetlight.gltf', 'kaykit/firehydrant.gltf', 'kaykit/trash_A.gltf', 'kaykit/bush.gltf',
];

export const ASSETS = { chars: {}, props: {} };

/** Preview-versie (zonder losse binaire bestanden): alle modellen zitten base64 in één JSON-bestand. */
async function modelPackManager(onProgress) {
  const url = window.__MODEL_PACK__;
  if (!url) return undefined;
  const res = await fetch(url);
  const total = +res.headers.get('content-length') || 0;
  const reader = res.body.getReader();
  const chunks = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    onProgress?.(total ? (got / total) * 0.5 : Math.min(0.5, got / 6e6));
  }
  const pack = JSON.parse(new TextDecoder().decode(await new Blob(chunks).arrayBuffer()));
  const map = {};
  for (const [path, b64] of Object.entries(pack)) {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const type = path.endsWith('.png') ? 'image/png' : 'application/octet-stream';
    map[path] = URL.createObjectURL(new Blob([bin], { type }));
  }
  const mgr = new THREE.LoadingManager();
  mgr.setURLModifier((u) => map[u.replace(/^.*?models\//, 'models/')] ?? u);
  return mgr;
}

export async function loadAssets(onProgress) {
  const mgr = await modelPackManager(onProgress);
  const loader = new GLTFLoader(mgr);
  loader.setMeshoptDecoder(MeshoptDecoder);
  const jobs = [...CHARACTER_IDS.map((id) => ['chars', id]), ...PROPS.map((id) => ['props', id])];
  let done = 0;
  await Promise.all(
    jobs.map(async ([kind, id]) => {
      try {
        ASSETS[kind][id] = await loader.loadAsync(id.includes('/') ? MODELS + id : BASE + id + '.glb');
      } catch (e) {
        console.warn('model niet geladen', id, e);
      }
      done++;
      onProgress?.(mgr ? 0.5 + (done / jobs.length) * 0.5 : done / jobs.length);
    }),
  );
  return ASSETS;
}

/** Kopie van een prop-model met onze toon-shading. hoogte = gewenste hoogte in wereld-eenheden. */
export function prop(id, height, toonify) {
  const g = ASSETS.props[id];
  if (!g) return new THREE.Group();
  const o = g.scene.clone(true);
  toonify(o);
  if (height) {
    const box = new THREE.Box3().setFromObject(o);
    const h = box.max.y - box.min.y || 1;
    o.scale.multiplyScalar(height / h);
    const box2 = new THREE.Box3().setFromObject(o);
    o.position.y -= box2.min.y;
  }
  const wrap = new THREE.Group();
  wrap.add(o);
  return wrap;
}
