// Terras uitbouwen: vaste uitbreidingen die je ziet én die iets doen (geld uitgeven na de eerste kwartier).
//  overkapping  → bij regen blijven gasten gewoon buiten zitten, +Sfeer
//  verwarming   → in herfst en winter blijven gasten langer, +geduld (3 niveaus: meer heaters)
//  lichtslingers→ 's avonds gezellig, +Sfeer en iets meer voorbijgangers (2 niveaus)
//  plantenrand  → groene rand om het terras, +Sfeer en meer voorbijgangers
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import { seasonId } from './seasons.js';
import * as CREW from './crew.js';
import { longBusy } from './longjobs.js';

// minutes = bouwtijd per niveau (een ambachtsman doet de klus; bij lange klussen eerst levering)
export const TERRACE = {
  canopy: { costs: [900], minutes: [120], sfeer: 6 },
  heat: { costs: [300, 700, 1500], minutes: [20, 60, 180], sfeer: 2 },
  lights: { costs: [250, 800], minutes: [15, 60], sfeer: 5 },
  planters: { costs: [400, 1200], minutes: [30, 120], sfeer: 4 },
};
export const terraceKey = (id) => 'terras.' + id;
export const terraceBusy = (s, id) => !!s.construction?.[terraceKey(id)];
export const terraceMinutes = (s, id) => TERRACE[id].minutes[Math.min(terraceLvl(s, id), TERRACE[id].minutes.length - 1)];
export const terraceLvl = (s, id) => s.terrace?.[id] || 0;
export const terraceMax = (id) => TERRACE[id].costs.length;
export const terraceCost = (s, id) => {
  const l = terraceLvl(s, id);
  return l < terraceMax(id) ? Math.round(TERRACE[id].costs[l] * CONFIG.mult * 100) / 100 : null;
};
export function buyTerrace(s, id) {
  const c = terraceCost(s, id);
  if (c == null || s.money < c || terraceBusy(s, id)) return false;
  const quick = new URLSearchParams(location.search).has('instant');
  if (!quick && !CREW.freeCraft(s, longBusy(s))) return 'busy';
  s.money -= c;
  bus.emit('money', s.money, -c, 'terrace');
  if (quick) finishTerrace(s, id);
  else CREW.startJob(s, terraceKey(id), terraceMinutes(s, id) * 60e3, { longBusy: longBusy(s) });
  return true;
}
function finishTerrace(s, id) {
  s.terrace = s.terrace || {};
  s.terrace[id] = terraceLvl(s, id) + 1;
  s.layoutRev = (s.layoutRev || 0) + 1; // Sfeer opnieuw berekenen
  bus.emit('terrace', id, s.terrace[id]);
  bus.emit('layout');
}
bus.on('jobDone', (key, s) => key.startsWith('terras.') && s && finishTerrace(s, key.slice(7)));
/** Wat het terras oplevert (wordt bij de Sfeer opgeteld). */
export function terraceEffects(s) {
  let sfeer = 0;
  for (const [id, d] of Object.entries(TERRACE)) sfeer += terraceLvl(s, id) * d.sfeer;
  const cold = ['herfst', 'winter'].includes(seasonId());
  return {
    sfeer,
    covered: terraceLvl(s, 'canopy') > 0,
    patience: terraceLvl(s, 'heat') * (cold ? 4 : 1.5),
    attract: terraceLvl(s, 'planters') * 0.03 + terraceLvl(s, 'lights') * 0.02,
  };
}
