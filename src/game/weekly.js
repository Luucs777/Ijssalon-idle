// Wekelijks event in je eigen zaak: elke week iets anders aan de gracht (marktdag, jazz, fietsweek...).
// Op echte feestdagen (Koningsdag, Sinterklaas, kerstmarkt, zomerfeest) wint de kalender.
// Tijdens het event: versiering in de straat, meer drukte, feestprijs, en drie beloningstreden.
import { bus } from '../bus.js';

export const WEEKLY = [
  { id: 'markt', icon: '🧺', color: '#E8A33D', color2: '#5E9E6E', attract: 0.15, price: 0.08, reward: 'bloemenkar' },
  { id: 'jazz', icon: '🎷', color: '#3E4C7A', color2: '#E8C35A', attract: 0.12, price: 0.12, reward: 'jukebox' },
  { id: 'fiets', icon: '🚲', color: '#D9534F', color2: '#F2F2F2', attract: 0.18, price: 0.05, reward: 'vespa' },
  { id: 'kunst', icon: '🎨', color: '#8E6BB8', color2: '#F2C14E', attract: 0.12, price: 0.1, reward: 'olijfboom' },
  { id: 'sloep', icon: '⛵', color: '#2F7FB5', color2: '#FFFFFF', attract: 0.15, price: 0.08, reward: 'lichtslinger' },
  { id: 'bloemen', icon: '🌷', color: '#E46A8C', color2: '#7FBF6A', attract: 0.14, price: 0.08, reward: 'tulpenbak' },
];
// vaste feestdagen (maand-dag, inclusief)
export const HOLIDAYS = [
  { id: 'koning', icon: '👑', color: '#F28C28', color2: '#FFFFFF', attract: 0.3, price: 0.1, reward: 'speaker', from: '04-21', to: '04-27' },
  { id: 'zomer', icon: '☀', color: '#F2C14E', color2: '#4FB0C6', attract: 0.25, price: 0.08, reward: 'strandparasol', from: '07-15', to: '07-31' },
  { id: 'sint', icon: '🎁', color: '#C0392B', color2: '#F2C14E', attract: 0.2, price: 0.1, reward: 'macarons', from: '11-25', to: '12-05' },
  { id: 'kerst', icon: '🎄', color: '#2E7D4F', color2: '#C0392B', attract: 0.25, price: 0.1, reward: 'kerstboom', from: '12-10', to: '12-31' },
];
export const TIERS = [
  { n: 40, sprinkles: 5 },
  { n: 120, decor: true },
  { n: 300, sprinkles: 15 },
];

const md = (d) => (d.getMonth() + 1) * 100 + d.getDate();
const p = (s) => +s.slice(0, 2) * 100 + +s.slice(3, 5);
/** Weeknummer sinds een vaste maandag (zodat iedereen dezelfde week hetzelfde event heeft). */
export function weekIndex(now = new Date()) {
  const monday = Date.UTC(2024, 0, 1); // maandag
  return Math.floor((now.getTime() - monday) / (7 * 864e5));
}
/** Welk event is er nu? */
export function current(now = new Date()) {
  const forced = new URLSearchParams(location.search).get('event');
  if (forced) {
    const f = [...HOLIDAYS, ...WEEKLY].find((e) => e.id === forced);
    return f ? { ...f, key: 'test-' + f.id } : null;
  }
  const n = md(now);
  const h = HOLIDAYS.find((e) => n >= p(e.from) && n <= p(e.to));
  if (h) return { ...h, key: h.id + now.getFullYear() };
  const w = weekIndex(now);
  return { ...WEEKLY[w % WEEKLY.length], key: 'w' + w };
}
/** Eindtijd van het huidige event (ms). */
export function endsAt(ev, now = new Date()) {
  if (ev.to) {
    const [m, d] = ev.to.split('-').map(Number);
    return new Date(now.getFullYear(), m - 1, d, 23, 59, 59).getTime();
  }
  const monday = Date.UTC(2024, 0, 1);
  return monday + (weekIndex(now) + 1) * 7 * 864e5;
}
/** Events beginnen na "Zaak vergroten" (eerst de basis leren). */
export const unlocked = (s) => (s.buildPaid?.verbouw || 0) > 0 && !s.construction?.verbouw;

/** Voortgang van dit event (wordt per event-sleutel bijgehouden). */
export function progress(s) {
  const ev = current();
  if (!ev) return null;
  if (!s.weekly || s.weekly.key !== ev.key) s.weekly = { key: ev.key, id: ev.id, served: 0, claimed: [] };
  return s.weekly;
}
export function active(s) {
  return unlocked(s) ? current() : null;
}
export const attractBonus = (s) => active(s)?.attract || 0;
export const priceBonus = (s) => active(s)?.price || 0;

export function claimable(s) {
  const w = progress(s);
  return w ? TIERS.map((t, i) => i).filter((i) => w.served >= TIERS[i].n && !w.claimed.includes(i)) : [];
}
/** Beloning ophalen. Geeft de beloning terug ({sprinkles} of {decor}). */
export function claim(s, i, addToInventory) {
  const w = progress(s);
  const ev = current();
  if (!w || !ev || w.claimed.includes(i) || w.served < TIERS[i].n) return null;
  w.claimed.push(i);
  const t = TIERS[i];
  if (t.sprinkles) {
    s.G.sprinkles = (s.G.sprinkles || 0) + t.sprinkles;
    bus.emit('sprinkles', s.G.sprinkles);
    return { sprinkles: t.sprinkles };
  }
  addToInventory(s.G, ev.reward);
  return { decor: ev.reward };
}
// elke verkoop tijdens het event telt mee
export function hook(s) {
  bus.on('sold', () => {
    if (!unlocked(s)) return;
    const w = progress(s);
    const before = claimable(s).length;
    w.served++;
    if (claimable(s).length > before) bus.emit('weeklyTier', w);
  });
}
