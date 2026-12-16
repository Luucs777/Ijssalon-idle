// Gedeelde materialen voor ramen en lantaarns die 's avonds gaan gloeien (los, om kringverwijzingen te voorkomen).
import * as THREE from 'three';
export const windowGlow = new THREE.MeshLambertMaterial({ color: 0x6f8fa6, emissive: 0xffc26b, emissiveIntensity: 0 });
export const lampGlow = new THREE.MeshLambertMaterial({ color: 0xfff2c4, emissive: 0xffc26b, emissiveIntensity: 0 });
