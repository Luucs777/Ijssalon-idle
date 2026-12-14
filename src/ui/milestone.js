// Grote mijlpalen vieren: "Zaak vergroten" (dag 1), de binnenzaal en het grand café.
// Confetti in de zaak, applaus, en een voorpagina van De Grachtkrant met wat er nu nieuw is.
import gsap from 'gsap';
import * as THREE from 'three';
import { bus } from '../bus.js';
import { t } from '../i18n.js';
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
  }
  function paper(id) {
    const shop = G.brand?.name || 'Zoet';
    const day = new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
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
