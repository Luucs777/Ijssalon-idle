// Korte intro (±25 seconden, altijd over te slaan): je krijgt de sleutel van een leeg ijszaakje aan de gracht.
// Vier plaatjes met korte tekst; tik om door te gaan. Fien, de oude ijsmaker, is je mentor.
import gsap from 'gsap';
import { t } from '../i18n.js';

export const FIEN = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#C9B6D8"/><circle cx="20" cy="9" r="4.5" fill="#D9D4CE"/><circle cx="20" cy="18" r="8" fill="#EBC3A4"/><path d="M12 17c0-7 16-7 16 0-2-3-5-4-8-4s-6 1-8 4z" fill="#E4DFD8"/><circle cx="16.8" cy="18.5" r="2.4" fill="none" stroke="#5B3A29" stroke-width="1"/><circle cx="23.2" cy="18.5" r="2.4" fill="none" stroke="#5B3A29" stroke-width="1"/><path d="M19.2 18.5h1.6" stroke="#5B3A29" stroke-width="1"/><circle cx="16.8" cy="18.6" r=".8" fill="#2A2422"/><circle cx="23.2" cy="18.6" r=".8" fill="#2A2422"/><path d="M17.5 22.6c1.6 1.2 3.4 1.2 5 0" stroke="#9A5A48" stroke-width="1" fill="none" stroke-linecap="round"/><path d="M8 37c2-7 7-10 12-10s10 3 12 10" fill="#F3ECE0"/><path d="M14 28c2 3 10 3 12 0l1 9H13z" fill="#C4705A"/></svg>`;

// eenvoudige, warme plaatjes (eigen tekeningen)
const SKY = (top, bot) => `<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient></defs><rect width="320" height="220" fill="url(#sk)"/>`;
const HOUSE = (x, w, h, c, roof = 'step') => {
  const y = 170 - h;
  const top =
    roof === 'step'
      ? `<path d="M${x} ${y}h${w * 0.2}v-10h${w * 0.2}v-10h${w * 0.2}v10h${w * 0.2}v10h${w * 0.2}z" fill="${c}"/>`
      : `<path d="M${x} ${y}L${x + w / 2} ${y - 22}L${x + w} ${y}z" fill="${c}"/>`;
  let win = '';
  for (let r = 0; r < Math.floor((h - 50) / 26); r++)
    for (let k = 0; k < 2; k++) win += `<rect x="${x + w * 0.18 + k * w * 0.38}" y="${y + 12 + r * 26}" width="${w * 0.26}" height="16" rx="2" fill="#F7E7C4" opacity=".85"/>`;
  return `${top}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>${win}`;
};
const WATER = `<rect y="182" width="320" height="38" fill="#7FA7B5"/><path d="M20 196h40M90 204h50M190 196h44M260 206h40" stroke="#B9D3DA" stroke-width="3" stroke-linecap="round"/><rect y="170" width="320" height="12" fill="#B3664E"/>`;
const SHOP = (lit) => `<g>
  <rect x="122" y="96" width="76" height="74" fill="#F2E6CF"/>
  <path d="M116 96h88l-6-14h-76z" fill="#A85B47"/>
  <rect x="132" y="112" width="34" height="40" rx="3" fill="${lit ? '#FFE3A8' : '#8C8478'}"/>
  <rect x="172" y="112" width="18" height="58" rx="2" fill="#5B3A29"/>
  ${lit ? '' : '<rect x="134" y="120" width="30" height="14" rx="2" fill="#FFFFFF"/><text x="149" y="131" font-size="8" text-anchor="middle" fill="#A85B47" font-family="Outfit, sans-serif" font-weight="700">TE HUUR</text>'}
  ${lit ? '<path d="M118 100h84v8h-84z" fill="#E98C8C"/><path d="M118 100h12v8h-12zM142 100h12v8h-12zM166 100h12v8h-12zM190 100h12v8h-12z" fill="#FFF4E0"/>' : ''}
</g>`;
const KEY = `<g transform="translate(206 120) rotate(-20)"><circle r="16" fill="none" stroke="#D6A548" stroke-width="7"/><rect x="14" y="-4" width="44" height="8" rx="3" fill="#D6A548"/><rect x="44" y="4" width="6" height="10" fill="#D6A548"/><rect x="52" y="4" width="5" height="7" fill="#D6A548"/></g>`;

const PANELS = [
  () => `<svg viewBox="0 0 320 220">${SKY('#F6C99A', '#F9E8CF')}${HOUSE(10, 60, 120, '#9C5A43')}${HOUSE(70, 50, 100, '#C9A27E', 'gable')}${SHOP(false)}${HOUSE(200, 56, 110, '#6F7F8C')}${HOUSE(256, 60, 128, '#A86A52')}${WATER}</svg>`,
  () => `<svg viewBox="0 0 320 220">${SKY('#F9E1C2', '#FFF4E3')}<circle cx="110" cy="112" r="70" fill="#E8D8EA"/><g transform="translate(62 50) scale(2.6)">${FIEN.replace('<svg viewBox="0 0 40 40" aria-hidden="true">', '').replace('</svg>', '')}</g>${KEY}</svg>`,
  () => `<svg viewBox="0 0 320 220">${SKY('#BFE0EA', '#F3F1E6')}${HOUSE(10, 60, 120, '#9C5A43')}${HOUSE(70, 50, 100, '#C9A27E', 'gable')}${SHOP(true)}${HOUSE(200, 56, 110, '#6F7F8C')}${HOUSE(256, 60, 128, '#A86A52')}${WATER}
    <g fill="#5B3A29"><circle cx="100" cy="160" r="5"/><rect x="96" y="164" width="8" height="10" rx="3"/><circle cx="226" cy="160" r="5"/><rect x="222" y="164" width="8" height="10" rx="3"/></g>
    <g><path d="M150 54l4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1z" fill="#FFC857"/></g></svg>`,
  () => `<svg viewBox="0 0 320 220">${SKY('#2E3A5C', '#6F6A8F')}
    ${Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 47) % 320}" cy="${(i * 29) % 110}" r="${i % 3 ? 1.2 : 2}" fill="#FFF4E0"/>`).join('')}
    <circle cx="258" cy="52" r="26" fill="#F3EBD6"/><circle cx="250" cy="46" r="5" fill="#DCD2BB"/><circle cx="266" cy="60" r="4" fill="#DCD2BB"/>
    <g opacity=".9"><rect x="18" y="112" width="20" height="58" fill="#4E5874"/><rect x="42" y="96" width="26" height="74" fill="#59627F"/><rect x="72" y="120" width="18" height="50" fill="#4E5874"/></g>
    ${SHOP(true)}<rect y="170" width="320" height="50" fill="#3E4A68"/>
    <path d="M160 92c20-40 60-56 98-40" stroke="#FFC857" stroke-width="3" fill="none" stroke-dasharray="6 6"/></svg>`,
];

export function intro() {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.id = 'intro';
    el.innerHTML = `<button class="intro-skip">${t('intro.skip')}</button>
      <div class="intro-art"></div>
      <div class="intro-card"><span class="intro-ava">${FIEN}</span><div><b class="intro-who"></b><p class="intro-txt"></p></div></div>
      <div class="intro-foot"><span class="intro-dots">${PANELS.map(() => '<i></i>').join('')}</span><button class="intro-next"></button></div>`;
    document.body.appendChild(el);
    const art = el.querySelector('.intro-art');
    let i = -1;
    let busy = false;
    const done = () => {
      gsap.to(el, { opacity: 0, duration: 0.3, onComplete: () => (el.remove(), resolve()) });
    };
    function show(n) {
      i = n;
      busy = true;
      art.innerHTML = PANELS[n]();
      el.querySelector('.intro-who').textContent = n === 0 ? '' : t('intro.who');
      el.querySelector('.intro-ava').style.display = n === 0 ? 'none' : '';
      el.querySelector('.intro-txt').textContent = t('intro.p' + (n + 1));
      el.querySelector('.intro-next').textContent = n === PANELS.length - 1 ? t('intro.go') : t('intro.next');
      el.querySelectorAll('.intro-dots i').forEach((d, k) => d.classList.toggle('on', k === n));
      gsap.fromTo(art.firstElementChild, { scale: 1.06, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: 'power2.out' });
      gsap.fromTo(el.querySelector('.intro-card'), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, delay: 0.15, ease: 'back.out(1.6)', onComplete: () => (busy = false) });
    }
    const next = () => {
      if (busy) return;
      if (i >= PANELS.length - 1) return done();
      show(i + 1);
    };
    el.addEventListener('click', (e) => {
      if (e.target.closest('.intro-skip')) return done();
      next();
    });
    gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.4 });
    show(0);
  });
}
