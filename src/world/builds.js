// Bouwplekken: een gestippelde contour op de vloer met prijskaartje. Ga erop staan en je geld stroomt erin.
import * as THREE from 'three';
import gsap from 'gsap';
import { CONFIG } from '../config.js';
import * as eco from '../game/economy.js';
import { money } from '../i18n.js';
import { pillTexture, spriteFrom } from './sprites.js';
import { hitbox } from './builders.js';

const ghostMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false });
ghostMat.userData.outlineParameters = { visible: false };

export function createBuilds({ scene, overlay, state, fx, audio, ghosts = {} }) {
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  dashMat.userData.outlineParameters = { visible: false };
  const fillMat = new THREE.MeshBasicMaterial({ color: 0x7f9f8c, transparent: true, opacity: 0.85, depthWrite: false });
  fillMat.userData.outlineParameters = { visible: false };
  const baseMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false });
  baseMat.userData.outlineParameters = { visible: false };

  // tafels en vitrines koop je in de bouwwinkel en zet je zelf neer
  const spots = CONFIG.builds.filter((def) => def.kind !== 'table' && def.kind !== 'flavor').map((def) => {
    const [w, d] = def.size;
    const g = new THREE.Group();
    g.position.set(def.pos[0], 0.03, def.pos[1]);
    scene.add(g);

    // gestippelde rand
    const dash = 0.24,
      gap = 0.14,
      thick = 0.07;
    const addEdge = (len, horizontal, offset) => {
      const n = Math.max(1, Math.floor(len / (dash + gap)));
      const step = len / n;
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(horizontal ? dash : thick, 0.02, horizontal ? thick : dash), dashMat);
        const t = -len / 2 + step * (i + 0.5);
        if (horizontal) m.position.set(t, 0, offset);
        else m.position.set(offset, 0, t);
        g.add(m);
      }
    };
    addEdge(w, true, -d / 2);
    addEdge(w, true, d / 2);
    addEdge(d, false, -w / 2);
    addEdge(d, false, w / 2);

    const base = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, d - 0.1), baseMat);
    base.rotation.x = -Math.PI / 2;
    g.add(base);
    // voortgang: groeit van links naar rechts
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(1, d - 0.16), fillMat);
    fill.rotation.x = -Math.PI / 2;
    fill.position.y = 0.005;
    g.add(fill);

    // spookversie van wat er komt
    if (ghosts[def.id]) {
      const gh = ghosts[def.id]();
      gh.traverse((o) => {
        if (o.isMesh) {
          o.material = ghostMat;
          o.castShadow = o.receiveShadow = false;
        }
      });
      gh.position.set(0, -0.03, 0);
      g.add(gh);
    }

    const hit = hitbox(w, 1.2, d, { type: 'build', id: def.id });
    hit.position.y = 0.6;
    g.add(hit);

    return { def, g, fill, hit, w, d, label: null, labelLeft: -1, payT: 0, coinT: 0 };
  });

  // smaak-kaartjes boven de afgedekte vitrine, anders vallen ze weg achter de toonbank
  const labelY = (def) => (def.kind === 'flavor' ? 2.25 : 1.05);
  const labelZ = (def) => (def.kind === 'flavor' ? -2.75 : def.pos[1]);

  function setLabel(s) {
    const left = Math.ceil(s.def.cost - eco.buildPaid(state, s.def.id));
    if (left === s.labelLeft) return;
    s.labelLeft = left;
    if (s.label) {
      overlay.remove(s.label);
      s.label.material.map.dispose();
      s.label.material.dispose();
    }
    s.label = spriteFrom(pillTexture(money(left), { bg: '#FFC857', icon: s.def.kind === 'flavor' ? 'lock' : null }), 0.48);
    s.label.position.set(s.def.pos[0], labelY(s.def), labelZ(s.def));
    s.label.userData.tap = { type: 'build', id: s.def.id };
    overlay.add(s.label);
  }

  function refresh() {
    for (const s of spots) {
      const vis = eco.buildAvailable(state, s.def);
      s.g.visible = vis;
      if (vis) setLabel(s);
      else if (s.label) {
        overlay.remove(s.label);
        s.label = null;
        s.labelLeft = -1;
      }
      const k = eco.buildPaid(state, s.def.id) / s.def.cost;
      s.fill.scale.x = Math.max(0.001, (s.w - 0.16) * k);
      s.fill.position.x = -(s.w - 0.16) / 2 + ((s.w - 0.16) * k) / 2;
    }
  }
  refresh();

  let t = 0;
  return {
    spots,
    refresh,
    hits: () => spots.filter((s) => s.g.visible).map((s) => s.hit),
    center: (id) => {
      const d = eco.buildDef(id);
      return new THREE.Vector3(d.pos[0], 0, d.pos[1]);
    },
    /** tik op een bouwplek: zoveel betalen als je hebt, met een muntenstroom */
    tapPay(id, from) {
      const s = spots.find((x) => x.def.id === id);
      if (!s || state.money < 0.01) return 0;
      const paid = eco.payBuild(state, id, state.money);
      if (paid <= 0) return 0;
      const to = new THREE.Vector3(s.def.pos[0], 0.1, s.def.pos[1]);
      const n = Math.min(12, 3 + Math.floor(Math.sqrt(paid)));
      for (let i = 0; i < n; i++) setTimeout(() => (fx.coinArc(from.clone(), to), audio.play('tick')), i * 60);
      refresh();
      if (!eco.buildAvailable(state, s.def)) gsap.fromTo(s.g.scale, { x: 1, z: 1 }, { x: 1.3, z: 1.3, duration: 0.2 });
      return paid;
    },
    /** standing = hoe lang het poppetje al stilstaat (s) */
    update(dt, playerPos, standing) {
      t += dt;
      let paying = false;
      for (const s of spots) {
        if (!s.g.visible) continue;
        if (s.label) s.label.position.y = labelY(s.def) + Math.sin(t * 3 + s.def.pos[0]) * 0.06;
        const inside = Math.abs(playerPos.x - s.def.pos[0]) < s.w / 2 && Math.abs(playerPos.z - s.def.pos[1]) < s.d / 2;
        if (!inside || standing < CONFIG.build.standStill || state.money < 0.01) {
          s.payT = 0;
          continue;
        }
        const rate = Math.max(s.def.cost / CONFIG.build.fillSeconds, CONFIG.build.minRate);
        const paid = eco.payBuild(state, s.def.id, rate * dt);
        if (paid > 0) {
          paying = true;
          s.coinT -= dt;
          if (s.coinT <= 0) {
            s.coinT = 0.07;
            fx.coinArc(playerPos.clone().setY(1.4), new THREE.Vector3(s.def.pos[0], 0.1, s.def.pos[1]));
            audio.play('tick');
          }
          refresh();
        }
        if (!eco.buildAvailable(state, s.def)) {
          // klaar! (het object zelf "plopt" in world.js via het 'built'-event)
          gsap.fromTo(s.g.scale, { x: 1, z: 1 }, { x: 1.3, z: 1.3, duration: 0.2 });
          refresh();
        }
      }
      return paying;
    },
  };
}
