// Winkelkat vrijspelen: vanaf dag 2 (na Zaak vergroten of 100 klanten) zit er af en toe een zwerfkatje bij de deur.
// De derde keer kun je erop tikken: "Mag hij blijven?" Daarna kies je een naam en een mandje; later kleding (Stijl).
import gsap from 'gsap';
import { bus } from '../bus.js';
import { t } from '../i18n.js';
import * as eco from '../game/economy.js';
import { playDay } from '../game/roadmap.js';
import { LAYOUT } from '../world/layout.js';

const BASKETS = ['#E9A6A0', '#A7BF9C', '#B3A7C6'];
const SEEN_FOR = 45; // seconden per bezoekje
const GAP = 3 * 60; // seconden tussen bezoekjes

export function createPet({ state, hud, audio, world }) {
  const G = state.G;
  G.pet = G.pet || { adopted: false, sightings: 0, next: 0 };
  const P = G.pet;
  const pets = world.pets;
  if (!pets?.setCatMode) return {};
  let visibleUntil = 0;
  const eligible = () =>
    !P.adopted && G.tutDone && playDay(G) >= 2 && (eco.isBuilt(state, 'verbouw') || (state.served || 0) >= 100);
  function check() {
    const now = Date.now();
    if (P.adopted) return;
    if (pets.catMode() === 'stray') {
      // de derde keer blijft hij zitten tot je op hem tikt
      if (P.sightings < 3 && now > visibleUntil) {
        pets.setCatMode('hidden', LAYOUT.door);
        P.next = now + GAP * 1000;
      }
      return;
    }
    if (!eligible() || now < (P.next || 0)) return;
    P.sightings = (P.sightings || 0) + 1;
    pets.setCatMode('stray', LAYOUT.door);
    visibleUntil = now + SEEN_FOR * 1000;
    hud.toast(t('pet.seen' + Math.min(3, P.sightings)));
    audio.play('giggle');
  }
  setInterval(check, 5000);

  function ask() {
    if (P.adopted || P.sightings < 3 || document.querySelector('.pet-card') || document.querySelector('#modal:not([hidden])')) return;
    let basket = BASKETS[0];
    const m = hud.openModal(`
      <div class="modal-card pet-card">
        <h2>${t('pet.askTitle')}</h2>
        <p>${t('pet.askText')}</p>
        <label class="st-label">${t('pet.name')}<input id="pet-name" maxlength="14" value="${t('pet.defaultName')}" autocomplete="off"></label>
        <div class="st-label">${t('pet.basket')}</div>
        <div class="pet-baskets">${BASKETS.map((c, i) => `<button class="pet-b ${i ? '' : 'on'}" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>
        <button class="buy can" id="pet-yes"><span>${t('pet.yes')}</span></button>
        <button class="pet-no" id="pet-no">${t('pet.no')}</button>
      </div>`);
    gsap.fromTo('.pet-card', { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.8)' });
    document.querySelectorAll('.pet-b').forEach((b) =>
      b.addEventListener('click', () => {
        basket = b.dataset.c;
        document.querySelectorAll('.pet-b').forEach((x) => x.classList.toggle('on', x === b));
      }),
    );
    document.getElementById('pet-yes').addEventListener('click', () => {
      P.adopted = true;
      P.name = (document.getElementById('pet-name').value || t('pet.defaultName')).slice(0, 14);
      P.basket = basket;
      pets.setCatMode('home', LAYOUT.door);
      pets.setBasket(basket);
      audio.play('upgrade');
      hud.toast(t('pet.adopted', { name: P.name }));
      bus.emit('petAdopted', P.name);
      m.close();
    });
    document.getElementById('pet-no').addEventListener('click', () => {
      // nog niet: hij komt later terug
      pets.setCatMode('hidden', LAYOUT.door);
      P.sightings = 2;
      P.next = Date.now() + GAP * 2000;
      m.close();
    });
  }
  bus.on('strayTap', ask);
  return { check, ask };
}
