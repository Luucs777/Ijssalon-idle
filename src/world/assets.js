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
  'flower_red', 'rock_small', 'rock_large', 'fence', 'van', 'cat', 'pug', 'shiba', 'ice_cream', 'cupcake', 'donut',
  'pumpkin', 'rocket', 'satellite_dish', 'tent', 'crate', 'barrel',
  ...['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((x) => `kaykit/building_${x}_withoutBase.gltf`),
  'kaykit/bench.gltf', 'kaykit/streetlight.gltf', 'kaykit/firehydrant.gltf', 'kaykit/trash_A.gltf', 'kaykit/bush.gltf',
];

export const ASSETS = { chars: {}, props: {} };

export async function loadAssets(onProgress) {
  const loader = new GLTFLoader();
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
      onProgress?.(done / jobs.length);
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
