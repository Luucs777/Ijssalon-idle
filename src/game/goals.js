// Doelenlijst per locatie (A6). Altijd één actueel doel bovenaan; halen = beloning + volgend doel.
// Bedragen gelden voor de eerste locatie en worden vermenigvuldigd met CONFIG.mult.
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import * as eco from './economy.js';

// type, waarde(n), beloning: money (× mult), optioneel ingrediënten en sprinkels
const TEMPLATE = [
  // Hoofdstuk 1 (eerste speeldag): je ijskraampje leren kennen, eerste klussen, groot doel: zaak vergroten
  { t: 'selfServe', n: 3, r: { money: 15 } },
  { t: 'build', id: 'board', r: { money: 15 } },
  { t: 'level', f: 0, n: 3, r: { money: 20 } },
  { t: 'stat', key: 'placed', n: 1, r: { money: 15, sprinkles: 2 } },
  { t: 'crea', n: 1, r: { money: 25, ing: { kers: 1 } } },
  { t: 'serve', n: 15, r: { money: 30 } },
  { t: 'build', id: 'staff', r: { money: 30 } },
  { t: 'hire', n: 1, r: { money: 40, ing: { kers: 1 } } },
  { t: 'build', id: 'flavor2', r: { money: 60, ing: { slagroom: 1 } } },
  { t: 'level', f: 0, n: 10, r: { money: 80, sprinkles: 3 } },
  { t: 'serve', n: 40, r: { money: 90 } },
  { t: 'build', id: 'tafel2', r: { money: 100 } },
  { t: 'build', id: 'verbouw', r: { money: 200, sprinkles: 10 } },
  // Hoofdstuk 2 (dag 2–3): grote zaak, terras, derde smaak, team
  { t: 'counters', n: 2, r: { money: 150 } },
  { t: 'terrace', n: 1, r: { money: 150 } },
  { t: 'sell', f: 1, n: 25, r: { money: 180 } },
  { t: 'build', id: 'flavor3', r: { money: 300, ing: { nootjes: 1 } } },
  { t: 'hire', n: 2, r: { money: 300 } },
  { t: 'clean', n: 10, r: { money: 250 } },
  { t: 'staffUpg', id: 'speed', n: 1, r: { money: 300, ing: { karamel: 1 } } },
  { t: 'terrace', n: 3, r: { money: 400, sprinkles: 5 } },
  { t: 'mkt', id: 'balloons', n: 1, r: { money: 400 } },
  { t: 'level', f: 1, n: 10, r: { money: 500 } },
  { t: 'build', id: 'office', r: { money: 600, ing: { wafeltje: 1 } } },
  // Hoofdstuk 3 (dag 4–7): menukaart, binnenzaal (grote klus van een halve dag)
  { t: 'build', id: 'tafel3', r: { money: 700 } },
  { t: 'crea', n: 3, r: { money: 800, sprinkles: 5 } },
  { t: 'stat', key: 'campaigns', n: 1, r: { money: 600 } },
  { t: 'menu', id: 'coupe', n: 1, r: { money: 900 } },
  { t: 'level', f: 0, n: 25, r: { money: 1200, ing: { kers: 1, slagroom: 1 } } },
  { t: 'build', id: 'hall', r: { money: 100000, sprinkles: 15 } },
  { t: 'build', id: 'binnen2', r: { money: 1800 } },
  { t: 'rating', n: 3.8, r: { money: 50000, ing: { kers: 1 } } },
  // Hoofdstuk 4 (week 2): team en terras compleet
  { t: 'terrace', n: 6, r: { money: 2500 } },
  { t: 'hire', n: 3, r: { money: 3000 } },
  { t: 'level', f: 2, n: 10, r: { money: 3000 } },
  { t: 'staffUpg', id: 'capacity', n: 1, r: { money: 3500 } },
  { t: 'serve', n: 1500, r: { money: 4000, ing: { munt: 1 }, sprinkles: 5 } },
  { t: 'manager', n: 2, r: { money: 5000, sprinkles: 10 } },
  { t: 'build', id: 'tafel4', r: { money: 5000 } },
  { t: 'earn', n: 5000000, r: { money: 200000, ing: { honing: 1 } } },
  // Hoofdstuk 5–6 (week 2–3): grand café en de weg naar het strand
  { t: 'level', f: 1, n: 25, r: { money: 8000, ing: { kers: 1, slagroom: 1 } } },
  { t: 'menu', id: 'wafel', n: 1, r: { money: 9000 } },
  { t: 'build', id: 'binnen4', r: { money: 300000, sprinkles: 5 } },
  { t: 'level', f: 0, n: 50, r: { money: 250000, sprinkles: 10 } },
  { t: 'crea', n: 6, r: { money: 200000, sprinkles: 5 } },
  { t: 'terrace', n: 8, r: { money: 400000, sprinkles: 10 } },
  // Hoofdstuk 6 (week 3–4): de binnenzaal vol, vitrines op topniveau, dan het grand café
  { t: 'build', id: 'binnen6', r: { money: 800000, sprinkles: 10 } },
  { t: 'level', f: 1, n: 50, r: { money: 600000, sprinkles: 10 } },
  { t: 'serve', n: 5000, r: { money: 800000, sprinkles: 15 } },
  { t: 'level', f: 0, n: 75, r: { money: 1500000, sprinkles: 15 } },
  { t: 'build', id: 'grandcafe', r: { money: 2000000, sprinkles: 30 } },
  { t: 'build', id: 'koffiehoek', r: { money: 10000000, sprinkles: 30 } },
  { t: 'level', f: 0, n: 100, r: { money: 5000000, sprinkles: 40 } },
  // Hoofdstuk 7: koffiehoek en de luxe kade
  { t: 'build', id: 'lux2', r: { money: 30000000, sprinkles: 20 } },
  { t: 'build', id: 'lux5', r: { money: 150000000, sprinkles: 50 } },
];

// extra doel per locatie-mechaniek (komt op plek 12)
const MECHANIC_GOAL = {
  heatwave: { t: 'stat', key: 'heatwaveServed', n: 20, r: { money: 250, ing: { munt: 1 } } },
  bike: { t: 'stat', key: 'bikeOrders', n: 5, r: { money: 250, ing: { wafeltje: 1 } } },
  vip: { t: 'stat', key: 'vipServed', n: 5, r: { money: 250, ing: { kers: 1 } } },
  gondola: { t: 'stat', key: 'gondolaGroups', n: 3, r: { money: 250, ing: { honing: 1 } } },
  conveyor: { t: 'stat', key: 'conveyorCones', n: 30, r: { money: 250, ing: { karamel: 1 } } },
  rocket: { t: 'stat', key: 'rocketOrders', n: 3, r: { money: 250, ing: { hagelslag: 2 } } },
};

export function goalList() {
  if (CONFIG.loc?.event) return TEMPLATE.slice(0, CONFIG.loc.event.goals || 12);
  const list = TEMPLATE.slice();
  const extra = CONFIG.loc?.mechanic && MECHANIC_GOAL[CONFIG.loc.mechanic];
  if (extra) list.splice(12, 0, extra);
  return list;
}

export const goalCount = () => goalList().length;

/* ---- hoofdstukken: de doelen in brokjes van ~6, met een naam (rode draad) ---- */
const CHAPTER_KEYS = ['kraam', 'personeel', 'salon', 'binnen', 'topzaak', 'grand'];
export function chapters() {
  const n = goalCount();
  const size = Math.ceil(n / CHAPTER_KEYS.length);
  return CHAPTER_KEYS.map((key, i) => ({ key, index: i, from: i * size, to: Math.min(n, (i + 1) * size) })).filter((c) => c.from < n);
}
export function chapterOf(s) {
  const list = chapters();
  return list.find((c) => s.goal < c.to) ?? list[list.length - 1];
}

/** { cur, target } voortgang van een doel */
export function goalProgress(s, g) {
  const m = CONFIG.mult;
  const fid = (i) => CONFIG.flavors[i]?.id;
  switch (g.t) {
    case 'selfServe':
      return { cur: s.stats.selfServed || 0, target: g.n };
    case 'serve':
      return { cur: s.served, target: g.n };
    case 'sell':
      return { cur: s.servedBy[fid(g.f)] || 0, target: g.n };
    case 'build': {
      if (eco.isBuilt(s, g.id)) return { cur: 1, target: 1 };
      // spaar-indicator: hoeveel heb je al, hoeveel heb je nodig
      const d = eco.buildDef(g.id);
      const need = d ? Math.max(0, d.cost - eco.buildPaid(s, g.id)) : 0;
      return { cur: 0, target: 1, save: { have: Math.min(s.money, need), need, busy: eco.underConstruction(s, g.id) } };
    }
    case 'level':
      return { cur: s.flavors[fid(g.f)]?.level || 0, target: g.n };
    case 'hire':
      return { cur: s.workers, target: g.n };
    case 'clean':
      return { cur: s.cleaned, target: g.n };
    case 'staffUpg':
      return { cur: eco.upgLevel(s, g.id), target: g.n };
    case 'manager':
      return { cur: s.managerLvl, target: g.n };
    case 'earn':
      return { cur: s.earned, target: g.n * m };
    case 'stat':
      return { cur: s.stats[g.key] || 0, target: g.n };
    case 'mkt':
      return { cur: eco.mktLevel(s, g.id), target: g.n };
    case 'menu':
      return { cur: eco.menuLevel(s, g.id), target: g.n };
    case 'counters':
      return { cur: s.counters ?? 3, target: g.n };
    case 'crea':
      return { cur: Object.keys(s.G?.creations || {}).length, target: g.n };
    case 'terrace':
      return { cur: Object.values(s.terrace || {}).reduce((a, v) => a + v, 0), target: g.n };
    case 'rating':
      return { cur: Math.floor((s.rating ?? 0) * 10) / 10, target: g.n };
  }
  return { cur: 0, target: 1 };
}

export function currentGoal(s) {
  return goalList()[s.goal] ?? null;
}

export function goalDone(s) {
  const g = currentGoal(s);
  if (!g) return false;
  const p = goalProgress(s, g);
  return p.cur >= p.target;
}

/** Sterren van deze locatie (0-3): 1/3, 2/3 en alle doelen. */
export function starsOf(s) {
  const n = goalCount();
  return s.goal >= n ? 3 : s.goal >= Math.ceil((n * 2) / 3) ? 2 : s.goal >= Math.ceil(n / 3) ? 1 : 0;
}

export function rewardOf(g) {
  const r = g.r;
  return { money: (r.money || 0) * CONFIG.mult, ing: r.ing || null, sprinkles: r.sprinkles || 0 };
}

/** Beloning innen en naar het volgende doel. */
export function claimGoal(s) {
  const g = currentGoal(s);
  if (!g || !goalDone(s)) return null;
  const r = rewardOf(g);
  const starsBefore = starsOf(s);
  s.goal++;
  s.goalsClaimed++;
  if (r.money) eco.earn(s, r.money, 'goal');
  if (r.ing) for (const [k, v] of Object.entries(r.ing)) s.G.ingredients[k] = (s.G.ingredients[k] || 0) + v;
  if (r.sprinkles) s.G.sprinkles += r.sprinkles;
  const stars = starsOf(s);
  bus.emit('goal', s.goal, r, stars > starsBefore ? stars : 0);
  // hoofdstuk af? extra beloning
  const ch = chapters().find((c) => c.to === s.goal);
  if (ch) {
    s.G.sprinkles = (s.G.sprinkles || 0) + 5;
    bus.emit('chapter', ch);
  }
  if (stars === 3 && starsBefore < 3) bus.emit('locationComplete', CONFIG.loc.id);
  return r;
}
