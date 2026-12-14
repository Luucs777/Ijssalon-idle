// Jouw eerste maand: op vaste speeldagen komt er iets nieuws (naast het dagcadeau en het weekevent).
// Dag = kalenderdagen sinds je eerste speeldag (dag 1 = de eerste dag).
import { bus } from '../bus.js';

export const ROADMAP = [
  { day: 2, feature: 'lab', decor: 'krijtbord' },
  { day: 3, feature: 'jobs', sprinkles: 10 },
  { day: 4, feature: 'wardrobe', decor: 'lantaarn' },
  { day: 5, decor: 'speaker', sprinkles: 5 },
  { day: 7, decor: 'fontein', sprinkles: 25 },
  { day: 10, feature: 'inside', sprinkles: 15 },
  { day: 14, crew: 'lotte', decor: 'olijfboom' },
  { day: 21, decor: 'bloemenkar', sprinkles: 40 },
  { day: 30, decor: 'vespa', sprinkles: 60 },
];

const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function playDay(G, now = new Date()) {
  if (!G.firstDay) G.firstDay = ymd(now);
  const [y, m, d] = G.firstDay.split('-').map(Number);
  const start = new Date(y, m - 1, d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - start) / 864e5) + 1;
}
/** Stappen die vandaag (of eerder) vrijkwamen en nog niet opgehaald zijn. */
export function ready(G) {
  const day = playDay(G);
  const got = G.roadmap || [];
  return ROADMAP.filter((r) => r.day <= day && !got.includes(r.day));
}
export function upcoming(G, n = 3) {
  const day = playDay(G);
  return ROADMAP.filter((r) => r.day > day).slice(0, n);
}
export function claim(state, r, addToInventory) {
  const G = state.G;
  if ((G.roadmap || []).includes(r.day)) return false;
  G.roadmap = [...(G.roadmap || []), r.day];
  if (r.feature) G.features = { ...(G.features || {}), [r.feature]: 1 };
  if (r.decor) addToInventory(G, r.decor);
  if (r.sprinkles) {
    G.sprinkles = (G.sprinkles || 0) + r.sprinkles;
    bus.emit('sprinkles', G.sprinkles);
  }
  if (r.crew) {
    state.crew = state.crew || {};
    state.crew.hired = { ...(state.crew.hired || {}), [r.crew]: 1 };
    bus.emit('crewHired', r.crew);
  }
  bus.emit('roadmap', r);
  return true;
}
