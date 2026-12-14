// Terras uitbouwen: vaste uitbreidingen die je ziet én die iets doen (geld uitgeven na de eerste kwartier).
//  overkapping  → bij regen blijven gasten gewoon buiten zitten, +Sfeer
//  verwarming   → in herfst en winter blijven gasten langer, +geduld (3 niveaus: meer heaters)
//  lichtslingers→ 's avonds gezellig, +Sfeer en iets meer voorbijgangers (2 niveaus)
//  plantenrand  → groene rand om het terras, +Sfeer en meer voorbijgangers
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import { seasonId } from './seasons.js';

export const TERRACE = {
  canopy: { costs: [900], sfeer: 6 },
  heat: { costs: [300, 700, 1500], sfeer: 2 },
  lights: { costs: [250, 800], sfeer: 5 },
  planters: { costs: [400, 1200], sfeer: 4 },
};
export const terraceLvl = (s, id) => s.terrace?.[id] || 0;
export const terraceMax = (id) => TERRACE[id].costs.length;
export const terraceCost = (s, id) => {
  const l = terraceLvl(s, id);
  return l < terraceMax(id) ? Math.round(TERRACE[id].costs[l] * CONFIG.mult * 100) / 100 : null;
};
export function buyTerrace(s, id) {
  const c = terraceCost(s, id);
  if (c == null || s.money < c) return false;
  s.money -= c;
  bus.emit('money', s.money, -c, 'terrace');
  s.terrace = s.terrace || {};
  s.terrace[id] = terraceLvl(s, id) + 1;
  s.layoutRev = (s.layoutRev || 0) + 1; // Sfeer opnieuw berekenen
  bus.emit('terrace', id, s.terrace[id]);
  bus.emit('layout');
  return true;
}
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
