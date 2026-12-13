// Extra bronnen van hagelslag (✦): mijlpalen, Sfeer-niveaus en eerste lange klussen.
import { bus } from '../bus.js';
import { t } from '../i18n.js';
import { decorEffects, sfeerLevel } from './decor.js';

export const SERVED_MILESTONES = [50, 150, 300, 600, 1000, 2000, 4000, 8000];

export function createSources({ state, hud, audio }) {
  const G = state.G;
  const give = (n, key, vars) => {
    G.sprinkles = (G.sprinkles || 0) + n;
    audio?.play('upgrade');
    hud.toast(t(key, { ...vars, n }));
  };
  state.got = state.got || {};
  bus.on('stat', (key, v) => {
    if (key === 'served' && SERVED_MILESTONES.includes(v) && !state.got['served' + v]) {
      state.got['served' + v] = 1;
      give(v >= 1000 ? 5 : 3, 'src.served', { v });
    }
  });
  // Sfeer-niveau omhoog: eenmalig per niveau per zaak
  state.got.sfeer = state.got.sfeer ?? sfeerLevel(decorEffects(state).sfeer);
  bus.on('layout', () => {
    const lvl = sfeerLevel(decorEffects(state).sfeer);
    if (lvl > state.got.sfeer) {
      state.got.sfeer = lvl;
      give(2 + lvl, 'src.sfeer', { lvl: t('sfeer.lvl' + lvl) });
    }
  });
  bus.on('longDone', (id, lvl) => {
    if (lvl === 1 && !G['firstJob_' + id]) {
      G['firstJob_' + id] = 1;
      give(2, 'src.job', { name: t('job.' + id) });
    }
  });
}
