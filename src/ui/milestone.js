// Grote mijlpalen vieren: "Zaak vergroten" (dag 1), de binnenzaal en het grand café.
// Confetti in de zaak, applaus, en een voorpagina van De Grachtkrant met wat er nu nieuw is.
import gsap from 'gsap';
import * as THREE from 'three';
import { bus } from '../bus.js';
import { t, dateText } from '../i18n.js';
import { FIEN } from './intro.js';

const BIG = {
  verbouw: { unlocks: ['counter', 'kees', 'flavor3', 'terras', 'tables'] },
  hall: { unlocks: ['binnen', 'wafel', 'rain'] },
  grandcafe: { unlocks: ['grand', 'bolbom', 'price'] },
  koffiehoek: { unlocks: ['bar', 'price', 'lux'] },
};

export function createMilestones({ state, hud, audio, world }) {
  const G = state.G;
  function party() {
    const fx = world.fx;
    if (!fx) return;
    const spots = [new THREE.Vector3(-3, 2.6, -1), new THREE.Vector3(0, 3, 0), new THREE.Vector3(3, 2.6, -1), new THREE.Vector3(0, 2.4, 3)];
    spots.forEach((p, i) => setTimeout(() => fx.confetti(p, 50), i * 260));
    audio.play('clap');
    setTimeout(() => audio.play('upgrade'), 300);
    // klanten juichen even mee
    for (const c of world.sim?.customers || []) if (c.p?.root && Math.random() < 0.7) setTimeout(() => fx.heart(c.p.root.position.clone().setY(2)), Math.random() * 900);
    overTheTop(fx);
  }
  /** Over-de-top (maar gezellig): vuurwerk, iedereen springt, muzieknootjes en een groot feestbord. */
  function overTheTop(fx) {
    const calm = !!window.__calm;
    // vuurwerk boven de zaak
    const bursts = calm ? 3 : 9;
    for (let i = 0; i < bursts; i++)
      setTimeout(() => {
        const p = new THREE.Vector3(-5 + Math.random() * 10, 5.5 + Math.random() * 2, -2 + Math.random() * 3);
        fx.sparkle(p, calm ? 10 : 22, 1.6);
        if (!calm) fx.confetti(p.clone().setY(p.y - 1), 25);
        if (i % 3 === 0) audio.play('pop');
      }, 400 + i * 320);
    // iedereen springt een paar keer (klanten, personeel en jij)
    const people = [...(world.sim?.customers || []).map((c) => c.p), ...(world.sim?.workers || []).map((w) => w.p), world.sim?.owner?.p].filter(Boolean);
    people.forEach((pp, i) => {
      const b = pp.body;
      if (!b) return;
      gsap.to(b.position, { y: 0.45, duration: 0.22, delay: 0.3 + (i % 5) * 0.08, yoyo: true, repeat: calm ? 1 : 5, ease: 'power1.out' });
    });
    // muzieknootjes: een fanfare uit de zaak
    if (!calm)
      for (let k = 0; k < 14; k++)
        setTimeout(() => fx.floatText(new THREE.Vector3(-4 + Math.random() * 8, 2.6, -1 + Math.random() * 3), ['♪', '♫', '♬'][k % 3], ['#FFC857', '#F6A6A0', '#BFE3D0'][k % 3], 0.5), k * 180);
    // groot feestbord over het scherm
    const ban = document.createElement('div');
    ban.className = 'party-banner';
    ban.innerHTML = `<span>${t('ms.party')}</span>`;
    document.body.appendChild(ban);
    gsap.fromTo(ban.firstChild, { scale: 0.2, rotate: -12 }, { scale: 1, rotate: -4, duration: 0.7, ease: 'elastic.out(1, 0.45)' });
    gsap.to(ban, { opacity: 0, delay: window.__partyHold || 3.2, duration: 0.4, onComplete: () => ban.remove() });
    // klein schokje van het beeld
    if (!calm) gsap.fromTo('#scene', { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.2)' });
  }
  function paper(id) {
    const shop = G.brand?.name || 'Zoet';
    const day = dateText(new Date(), { weekday: 'long', day: 'numeric', month: 'long' });
    const items = BIG[id].unlocks.map((u) => `<li>${t('ms.' + id + '.' + u)}</li>`).join('');
    const m = hud.openModal(`
      <div class="modal-card welcome paper front">
        <div class="np-head"><span>${day}</span><b>${t('np.name')}</b><span>${t('np.price')}</span></div>
        <div class="np-kicker">${t('ms.kicker')}</div>
        <h2 class="np-title big">${t('ms.' + id + '.head', { shop })}</h2>
        <p class="np-lead">${t('ms.' + id + '.lead', { shop })}</p>
        <div class="ms-new"><b>${t('ms.new')}</b><ul>${items}</ul></div>
        <div class="ms-fien"><span class="tut-ava">${FIEN}</span><p>${t('ms.' + id + '.fien')}</p></div>
        <button class="buy can" id="ms-ok" data-default><span>${t('ms.ok')}</span></button>
      </div>`);
    gsap.fromTo('.paper.front', { rotate: -540, scale: 0.1 }, { rotate: -2, scale: 1, duration: 0.9, ease: 'back.out(1.4)' });
    gsap.from('.ms-new li', { x: -20, opacity: 0, stagger: 0.12, delay: 0.8 });
    document.getElementById('ms-ok').addEventListener('click', () => {
      m.close();
      setTimeout(party, 200);
    });
  }
  bus.on('built', (id) => {
    if (!BIG[id]) return;
    G.party = G.party || {};
    if (G.party[id]) return;
    G.party[id] = Date.now();
    party();
    // nooit twee pop-ups over elkaar: wachten tot de vorige dicht is
    const whenFree = () => (document.querySelector('#modal:not([hidden])') || document.querySelector('.tut-final') ? setTimeout(whenFree, 1500) : paper(id));
    setTimeout(whenFree, 1400);
  });
  return { paper, party };
}
