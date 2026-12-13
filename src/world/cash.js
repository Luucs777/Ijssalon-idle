// Stapeltjes geld op de toonbank. Hoe meer geld, hoe hoger de stapels.
import * as THREE from 'three';
import { PAL, toon } from './materials.js';
import { rbox, hitbox } from './builders.js';
import { LAYOUT } from './layout.js';

export function createCashPiles(scene) {
  const coinGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.045, 14);
  const coinMat = toon(PAL.mango, { thick: 0.002 });
  const billGeo = rbox(0.42, 0.03, 0.24, 0.02, 2);
  const billMat = toon(0x9ee0a8, { thick: 0.002 });

  const piles = LAYOUT.spots.map((s, i) => {
    const g = new THREE.Group();
    g.position.copy(s.mat);
    scene.add(g);
    const coins = [];
    const stacks = [
      [-0.13, -0.07],
      [0.12, -0.08],
      [0.0, 0.1],
    ];
    for (let k = 0; k < 15; k++) {
      const st = stacks[k % 3];
      const c = new THREE.Mesh(coinGeo, coinMat);
      c.castShadow = true;
      c.position.set(st[0] + (Math.random() - 0.5) * 0.02, 0.03 + Math.floor(k / 3) * 0.047, st[1] + (Math.random() - 0.5) * 0.02);
      c.rotation.y = Math.random() * 3;
      c.visible = false;
      g.add(c);
      coins.push(c);
    }
    const bills = [];
    for (let k = 0; k < 3; k++) {
      const b = new THREE.Mesh(billGeo, billMat);
      b.position.set(0.02, 0.03 + k * 0.035, 0.0);
      b.rotation.y = -0.3 + k * 0.35;
      b.visible = false;
      g.add(b);
      bills.push(b);
    }
    const hit = hitbox(1.05, 0.9, 0.95, { type: 'cash', spot: i });
    hit.position.y = 0.2;
    g.add(hit);
    return { g, coins, bills, hit, amount: 0 };
  });

  return {
    piles,
    set(spot, amount) {
      const p = piles[spot];
      p.amount = amount;
      const nCoins = amount <= 0 ? 0 : Math.min(15, Math.ceil(Math.sqrt(amount) * 1.1));
      const nBills = amount < 25 ? 0 : Math.min(3, Math.floor(Math.log10(amount / 2.5)));
      p.coins.forEach((c, k) => (c.visible = k < nCoins));
      p.bills.forEach((b, k) => {
        b.visible = k < nBills;
        b.position.y = 0.03 + Math.ceil(nCoins / 3) * 0.047 + k * 0.035;
      });
      p.hit.visible = amount > 0; // alleen voor de duidelijkheid; raycast filtert op amount
    },
    /** Na verplaatsen van een toonbank: stapeltjes meeverhuizen. */
    reposition() {
      piles.forEach((p, i) => p.g.position.copy(LAYOUT.spots[i].mat));
    },
    worldPos(spot) {
      return piles[spot].g.position.clone().add(new THREE.Vector3(0, 0.25, 0));
    },
    update(t) {
      for (const p of piles) {
        const s = p.amount > 0 ? 1 + Math.sin(t * 5) * 0.04 : 1;
        p.g.scale.set(s, s, s);
      }
    },
  };
}
