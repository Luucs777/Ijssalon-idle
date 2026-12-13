// Seizoenen volgens de kalender: lente, zomer, herfst, winter. Elk seizoen heeft eigen weer,
// een favoriete smaak (klanten bestellen hem vaker en betalen meer), een weekopdracht en seizoensdecor.
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';

export const SEASONS = {
  lente: { icon: '🌷', fav: 1, heat: 0.25, rain: 0.35, leaf: 0xe9b4c6, ground: null, particle: 0xf6c6d6, reward: 'tulpenbak' },
  zomer: { icon: '☀️', fav: 2, heat: 0.65, rain: 0.12, leaf: null, ground: null, particle: null, reward: 'strandparasol' },
  herfst: { icon: '🍂', fav: 0, heat: 0.08, rain: 0.55, leaf: 0xd98a3a, ground: null, particle: 0xd98a3a, reward: 'pompoenen' },
  winter: { icon: '❄️', fav: 0, heat: 0, rain: 0.45, leaf: 0xcfd8d6, ground: null, particle: 0xffffff, reward: 'kerstboom' },
};
export function seasonId(date = new Date()) {
  const forced = new URLSearchParams(location.search).get('season');
  if (forced && SEASONS[forced]) return forced;
  const m = date.getMonth(); // 0 = januari
  return m >= 2 && m <= 4 ? 'lente' : m >= 5 && m <= 7 ? 'zomer' : m >= 8 && m <= 10 ? 'herfst' : 'winter';
}
export const season = () => SEASONS[seasonId()];

/** Favoriete smaak van dit seizoen (valt terug op de eerste smaak als hij nog niet open is). */
export function favFlavor(s) {
  const f = CONFIG.flavors[season().fav] ?? CONFIG.flavors[0];
  return s.flavors?.[f.id]?.unlocked ? f.id : CONFIG.flavors[0].id;
}
export const FAV_PRICE = 0.15;

/* ---- weekopdracht ---- */
export const weekNo = (ms = Date.now()) => Math.floor((ms / 86400000 + 3) / 7);
export const QUEST_N = 25;
export function quest(G) {
  const wk = weekNo();
  if (!G.seasonQuest || G.seasonQuest.week !== wk) G.seasonQuest = { week: wk, season: seasonId(), n: 0, done: false };
  return G.seasonQuest;
}
/** Telt een verkochte favoriet; geeft true als de opdracht net klaar is. */
export function countFav(G) {
  const q = quest(G);
  if (q.done) return false;
  q.n++;
  if (q.n >= QUEST_N) {
    q.done = true;
    G.sprinkles = (G.sprinkles || 0) + 5;
    const item = season().reward;
    G.inventory = G.inventory || {};
    G.inventory[item] = (G.inventory[item] || 0) + 1;
    bus.emit('seasonQuestDone', item);
    return true;
  }
  return false;
}
