// Eigen smaken: kies een basissmaak, een mix-in en een topping. De combinatie krijgt 1-3 sterren
// (smaakt het goed samen?). Zet tot drie creaties op de kaart: klanten bestellen ze voor meer geld.
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import { spend } from './economy.js';

export const MIXINS = [
  { id: 'kers', color: '#C8324A' },
  { id: 'karamel', color: '#E8A33D' },
  { id: 'nootjes', color: '#B07A4E' },
  { id: 'munt', color: '#6FCF97' },
  { id: 'honing', color: '#F2C14E' },
  { id: 'koekje', color: '#8A5A3C' },
  // gekke mix-ins (vrij na 5 eigen creaties): meestal vreemd, maar elk heeft één geheime topping die het geniaal maakt
  { id: 'zuurkool', color: '#E9E2B0', odd: true },
  { id: 'drop', color: '#2A2422', odd: true },
  { id: 'kaas', color: '#F2C14E', odd: true },
  { id: 'pindakaas', color: '#B07A3E', odd: true },
  { id: 'oliebol', color: '#C99A5A', odd: true },
];
export const ODD_UNLOCK = 5;
export const oddUnlocked = (G) => Object.keys(G.creations || {}).length >= ODD_UNLOCK;
export const mixinsFor = (G) => MIXINS.filter((m) => !m.odd || oddUnlocked(G));
// geheime combinaties: gekke mix-in + de juiste topping = drie sterren en een eigen, over-de-top naam
export const SECRET = { 'zuurkool:hagelslag': 'secret.zuurkool', 'drop:slagroom': 'secret.drop', 'kaas:kersje': 'secret.kaas', 'pindakaas:chocosaus': 'secret.pindakaas', 'oliebol:karamelsaus': 'secret.oliebol' };
export const TOPPINGS = [
  { id: 'slagroom', color: '#FFFFFF', name: 'Wolk' },
  { id: 'hagelslag', color: '#B39DDB', name: 'Feest' },
  { id: 'wafeltje', color: '#E9A955', name: 'Krokant' },
  { id: 'chocosaus', color: '#5C3424', name: 'Glans' },
  { id: 'karamelsaus', color: '#D9902F', name: 'Goud' },
  { id: 'kersje', color: '#E8465F', name: 'Kroon' },
];
// combinaties die klanten heerlijk vinden (mix-in met topping, en basis met mix-in)
const GOOD_MT = new Set(['kers:slagroom', 'kers:chocosaus', 'karamel:slagroom', 'karamel:wafeltje', 'nootjes:karamelsaus', 'nootjes:chocosaus', 'munt:chocosaus', 'munt:hagelslag', 'honing:wafeltje', 'honing:slagroom', 'koekje:chocosaus', 'koekje:slagroom']);
const GOOD_BM = new Set(['vanille:karamel', 'vanille:koekje', 'vanille:kers', 'aardbei:kers', 'aardbei:honing', 'pistache:nootjes', 'pistache:honing', 'chocolade:munt', 'chocolade:kers', 'mango:honing', 'citroen:munt', 'kokos:koekje', 'stracciatella:karamel']);
const hash = (s) => {
  let h = 7;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
};

export const creationKey = (b, m, t) => `${b}|${m}|${t}`;
export function rate(base, mix, top) {
  if (MIXINS.find((m) => m.id === mix)?.odd) return SECRET[`${mix}:${top}`] ? 3 : 1;
  let stars = 1;
  if (GOOD_MT.has(`${mix}:${top}`)) stars++;
  if (GOOD_BM.has(`${base}:${mix}`) || hash(base + mix) % 4 === 0) stars++;
  return Math.min(3, stars);
}
export const createCost = () => Math.round(12 * CONFIG.mult * 100) / 100;
export const MENU_MAX = 3;
export const priceMult = (stars) => 1.2 + 0.15 * stars; // 1★ +35%, 3★ +65%

export function nameOf(base, mix, top, t) {
  const sec = SECRET[`${mix}:${top}`];
  if (sec) return t(sec, { base: t('flavor.' + base) });
  return `${t('flavor.' + base)}-${t('mix.' + mix)} ${TOPPINGS.find((x) => x.id === top)?.name || ''}`.trim();
}

/** Nieuwe creatie maken (of een bestaande opnieuw bekijken). Geeft { key, stars, isNew }. */
export function create(s, base, mix, top) {
  const key = creationKey(base, mix, top);
  s.G.creations = s.G.creations || {};
  if (s.G.creations[key]) return { key, stars: s.G.creations[key].stars, isNew: false };
  if (!spend(s, createCost())) return null;
  const stars = rate(base, mix, top);
  s.G.creations[key] = { base, mix, top, stars, sold: 0 };
  // eerste keer drie sterren: kleine beloning
  if (stars === 3) s.G.sprinkles = (s.G.sprinkles || 0) + 2;
  bus.emit('creation', key, stars, !!SECRET[`${mix}:${top}`]);
  return { key, stars, isNew: true };
}
export const onMenu = (s) => (s.creationMenu || []).filter((k) => s.G.creations?.[k] && s.flavors?.[s.G.creations[k].base]?.unlocked);
export function toggleMenu(s, key) {
  s.creationMenu = s.creationMenu || [];
  const i = s.creationMenu.indexOf(key);
  if (i >= 0) s.creationMenu.splice(i, 1);
  else if (s.creationMenu.length < MENU_MAX) s.creationMenu.push(key);
  else return false;
  bus.emit('creationMenu');
  return true;
}
/** Kans dat een klant een creatie van de kaart bestelt. */
export const creationChance = (s) => Math.min(0.45, onMenu(s).length * 0.15);
