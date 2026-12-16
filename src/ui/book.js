// Verzamelboek (D2) en de recensie in De Grachtkrant.
// Pagina's: Decor, Bijzondere bezoekers, Eigen smaken, Recensies. Bij elke mijlpaal een beloning.
import gsap from 'gsap';
import { bus } from '../bus.js';
import { t, money } from '../i18n.js';
import * as D from '../game/decor.js';
import { thumb } from '../world/thumbs.js';
import { buildDecor3D } from '../world/decorModels.js';
import { ICON } from './hud.js';

const VISITORS = ['critic', 'vip', 'bike', 'rocket', 'group', 'odd.pigeons', 'odd.musician', 'odd.dogs', 'odd.juggler', 'odd.gull', 'odd.plank', 'odd.cat', 'weird.duiker', 'weird.ridder', 'weird.steltloper', 'weird.koe', 'weird.hoorntje'];
const V_EMOJI = { critic: '📝', vip: '👑', bike: '🚲', rocket: '🚀', group: '🧳', 'odd.pigeons': '🕊️', 'odd.musician': '🎻', 'odd.dogs': '🐕', 'odd.juggler': '🤹', 'odd.gull': '🐦', 'odd.plank': '🪵', 'odd.cat': '🐈', 'weird.duiker': '🤿', 'weird.ridder': '🛡️', 'weird.steltloper': '🎪', 'weird.koe': '🐄', 'weird.hoorntje': '🍦' };
const BOOK_IC = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 8c5-2 10-2 14 1v24c-4-3-9-3-14-1z" fill="#F3ECE0" stroke="#2F2A26" stroke-width="2.5" stroke-linejoin="round"/><path d="M34 8c-5-2-10-2-14 1v24c4-3 9-3 14-1z" fill="#E98C8C" stroke="#2F2A26" stroke-width="2.5" stroke-linejoin="round"/><path d="M10 14h6M10 19h6M24 14h6" stroke="#2F2A26" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const MILESTONES = [5, 10, 20, 30];

export function createBook({ state, hud, audio, menus }) {
  const G = state.G;
  const book = () => (G.book = G.book || { decor: {}, visitors: {}, reviews: [], claimed: {} });
  const B = book();
  B.decor = B.decor || {};
  B.visitors = B.visitors || {};
  B.claimed = B.claimed || {};
  // decor dat je bezit telt (geplaatst, aan de muur of in de opslag)
  function scanDecor() {
    for (const p of state.layout || []) B.decor[p.item] = 1;
    for (const o of state.wallItems || []) B.decor[o.item] = 1;
    for (const [id, n] of Object.entries(G.inventory || {})) if (n > 0) B.decor[id] = 1;
  }
  scanDecor();
  bus.on('layout', scanDecor);
  bus.on('visitor', (id) => {
    if (B.visitors[id]) return;
    B.visitors[id] = 1;
    hud.toast(t('book.newVisitor', { what: t('book.v.' + id) }));
  });

  const pages = () => {
    const decorAll = D.DECOR.filter((d) => !d.hidden);
    const crea = Object.entries(G.creations || {});
    return {
      decor: { have: decorAll.filter((d) => B.decor[d.id]).length, total: decorAll.length },
      visitors: { have: VISITORS.filter((v) => B.visitors[v]).length, total: VISITORS.length },
      crea: { have: crea.length, total: Math.max(crea.length, 25) },
      reviews: { have: (B.reviews || []).length, total: 20 },
    };
  };
  const nextMilestone = (page, have) => MILESTONES.find((m) => m > (B.claimed[page] || 0) && m <= have);

  let tab = 'decor';
  function render(body, api) {
    api.$('sheet-title').textContent = t('book.title');
    const P = pages();
    const tot = Object.values(P).reduce((a, p) => a + p.have, 0);
    api.$('sheet-sub').textContent = t('book.sub', { n: tot });
    api.$('sheet-swatch').style.background = '#FFF4E3';
    api.$('sheet-swatch').innerHTML = BOOK_IC;
    api.$('sheet-buy').hidden = true;
    const tabs = Object.keys(P)
      .map((k) => `<button class="bs-tab ${k === tab ? 'on' : ''}" data-tab="${k}">${t('book.tab.' + k)} <small>${P[k].have}</small></button>`)
      .join('');
    let grid = '';
    if (tab === 'decor')
      grid = D.DECOR.filter((d) => !d.hidden)
        .map((d) => {
          const got = !!B.decor[d.id];
          return `<div class="bk-card ${got ? '' : 'missing'}">${got ? `<img alt="" src="${thumb('decor' + d.id, () => buildDecor3D(d.id))}">` : '<span class="bk-q">?</span>'}<small>${got ? t('decor.' + d.id) : '???'}</small></div>`;
        })
        .join('');
    else if (tab === 'visitors')
      grid = VISITORS.map((v) => {
        const got = !!B.visitors[v];
        return `<div class="bk-card ${got ? '' : 'missing'}"><span class="bk-em">${got ? V_EMOJI[v] : '?'}</span><small>${got ? t('book.v.' + v) : t('book.unknown')}</small></div>`;
      }).join('');
    else if (tab === 'crea')
      grid =
        Object.entries(G.creations || {})
          .map(([k, c]) => `<div class="bk-card"><span class="bk-em">🍨</span><small>${'★'.repeat(c.stars || 1)}<br>${t('flavor.' + c.base)}</small></div>`)
          .join('') || `<p class="sheet-text small">${t('book.creaEmpty')}</p>`;
    else
      grid =
        (B.reviews || [])
          .slice()
          .reverse()
          .map((s, k) => `<button class="bk-card bk-paper" data-paper="${(B.reviews || []).length - 1 - k}"><span class="bk-em">📰</span><small>${'★'.repeat(Math.floor(s))}${s % 1 ? '½' : ''}</small></button>`)
          .join('') || `<p class="sheet-text small">${t('book.revEmpty')}</p>`;
    const p = P[tab];
    const ms = nextMilestone(tab, p.have);
    const nextGoal = MILESTONES.find((m) => m > (B.claimed[tab] || 0));
    const bar = `<div class="bk-bar"><span class="goal-bar"><i style="width:${Math.min(100, (p.have / Math.max(1, nextGoal || p.total)) * 100)}%"></i><em>${p.have} / ${nextGoal || p.total}</em></span>${
      ms ? `<button class="row-buy can" data-claim>${t('book.claim')} +${ms} ${ICON.sprinkle}</button>` : `<small>${nextGoal ? t('book.next', { n: nextGoal }) : t('book.done')}</small>`
    }</div>`;
    body.innerHTML = `<div class="bs-tabs">${tabs}</div>${bar}<div class="bk-grid">${grid}</div>`;
    body.querySelectorAll('[data-paper]').forEach((b) =>
      b.addEventListener('click', () => {
        const r = (B.papers || [])[+b.dataset.paper];
        audio.play('tap');
        if (r) openReview(r);
      }),
    );
    if (tab === 'reviews' && G.paperUnread) {
      G.paperUnread = 0;
      menus.buttons.book?.querySelector('.dot')?.setAttribute('hidden', '');
    }
    body.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => ((tab = b.dataset.tab), audio.play('tap'), render(body, api))));
    body.querySelector('[data-claim]')?.addEventListener('click', () => {
      B.claimed[tab] = ms;
      G.sprinkles = (G.sprinkles || 0) + ms;
      bus.emit('sprinkles', G.sprinkles);
      audio.play('upgrade');
      hud.toast(t('book.got', { n: ms }));
      hud.refresh();
      render(body, api);
    });
  }
  menus.addNav('book', BOOK_IC, t('book.title'), () => {
    if (G.paperUnread) tab = 'reviews';
    hud.openSheet({ kind: 'book', render });
  });

  // recensie in De Grachtkrant: niet meer als pop-up, maar in het archief (badge op het boek)
  bus.on('review', (r) => {
    const B = book();
    B.papers = [...(B.papers || []), { ...r, at: Date.now() }].slice(-20);
    G.paperUnread = 1;
    menus.buttons.book?.querySelector('.dot')?.removeAttribute('hidden');
    hud.toast(t('rv.inbox'));
    audio.play('tap');
  });
  if (G.paperUnread) setTimeout(() => menus.buttons.book?.querySelector('.dot')?.removeAttribute('hidden'), 500);
  function openReview({ score, speed, clean, lvl }) {
    const stars = (n) => '★'.repeat(Math.floor(n)) + (n % 1 ? '½' : '');
    const shop = G.brand?.name || 'Zoet';
    {
      const m = hud.openModal(`
        <div class="modal-card welcome paper">
          <div class="np-head"><span>${t('np.review')}</span><b>${t('np.name')}</b><span>${t('np.price')}</span></div>
          <h2 class="np-title">${t('rv.head', { shop, n: stars(score) })}</h2>
          <div class="np-cols">
            <p>${t('rv.q' + Math.min(4, Math.max(0, Math.floor(score - 1))))}</p>
            <p>${t('rv.speed')}: ${stars(speed)}<br>${t('rv.clean')}: ${stars(clean)}<br>${t('rv.sfeer')}: ${stars(Math.min(5, 1 + lvl))}</p>
          </div>
          <div class="np-earn"><small>${score >= 4 ? t('rv.boost') : t('rv.tip')}</small></div>
          <button class="buy can" id="rv-ok" data-default><span>${t('rv.ok')}</span></button>
        </div>`);
      gsap.fromTo('.paper', { rotate: -8, scale: 0.7 }, { rotate: 0, scale: 1, duration: 0.6, ease: 'back.out(1.8)' });
      audio.play(score >= 4 ? 'upgrade' : 'tap');
      document.getElementById('rv-ok').addEventListener('click', () => m.close());
    }
  }
  return { pages };
}
void money;
