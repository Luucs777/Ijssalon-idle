// Seizoensknop naast de beoordeling: welk seizoen, favoriete smaak, weer en de weekopdracht.
import { bus } from '../bus.js';
import { t } from '../i18n.js';
import * as SEA from '../game/seasons.js';
import { decor } from '../game/decor.js';

export function createSeason({ state, hud, audio }) {
  const id = SEA.seasonId();
  const s = SEA.season();
  const btn = document.createElement('button');
  btn.className = 'season-chip';
  btn.setAttribute('aria-label', t('sea.' + id));
  const rating = document.getElementById('rating');
  rating?.after(btn);
  function label() {
    const q = SEA.quest(state.G);
    btn.innerHTML = `<span>${s.icon}</span><b>${q.done ? '✓' : `${Math.min(q.n, SEA.QUEST_N)}/${SEA.QUEST_N}`}</b>`;
    if (rating?.offsetWidth) {
      btn.style.left = rating.offsetLeft + rating.offsetWidth + 8 + 'px';
      btn.style.top = rating.offsetTop + 'px';
    }
    btn.style.display = rating && getComputedStyle(rating).display === 'none' ? 'none' : '';
  }
  label();
  setInterval(label, 1500);
  function render(body, api) {
    const q = SEA.quest(state.G);
    const fav = SEA.favFlavor(state);
    api.$('sheet-title').textContent = t('sea.' + id);
    api.$('sheet-sub').textContent = t('sea.sub');
    api.$('sheet-swatch').style.background = '#F5EEE3';
    api.$('sheet-swatch').innerHTML = `<span style="font-size:34px">${s.icon}</span>`;
    api.$('sheet-buy').hidden = true;
    const reward = decor(s.reward) ? t('decor.' + s.reward) : s.reward;
    const pct = Math.min(100, (q.n / SEA.QUEST_N) * 100);
    body.innerHTML = `<p class="sheet-text">${t('sea.text.' + id)}</p>
      <div class="sea-box"><small>${t('sea.fav')}</small><b>${t('flavor.' + fav)}</b><span>${t('sea.favSub', { p: Math.round(SEA.FAV_PRICE * 100) })}</span></div>
      <div class="sea-box"><small>${t('sea.quest')}</small><b>${t('sea.questText', { n: SEA.QUEST_N, f: t('flavor.' + fav) })}</b>
        <i class="sf-xp"><b style="width:${pct}%"></b></i><span>${q.done ? t('sea.questDone') : t('sea.questReward', { item: reward })}</span></div>
      <p class="sheet-text small">${t('sea.weather.' + id)}</p>`;
  }
  btn.addEventListener('click', () => {
    audio.play('tap');
    hud.openSheet({ kind: 'season', render });
  });
  bus.on('seasonQuestDone', (item) => {
    audio.play('cash');
    hud.toast(t('sea.doneToast', { item: t('decor.' + item) }));
    label();
  });
}
