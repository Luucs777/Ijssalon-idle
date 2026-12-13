// Dagelijkse beloning (7-dagenkalender) en 3 dagopdrachten (B5).
import { CONFIG } from '../config.js';
import { INGREDIENTS } from './metadata.js';
import * as eco from './economy.js';

const today = () => new Date().toISOString().slice(0, 10);
const dayDiff = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);

// beloning per dag (geld × locatie-mult)
export const CALENDAR = [
  { money: 60 },
  { ing: 2 },
  { sprinkles: 5 },
  { money: 200 },
  { ing: 3 },
  { sprinkles: 10 },
  { ing: 5, sprinkles: 15 },
];

const TASK_POOL = [
  { type: 'serve', n: 40 },
  { type: 'selfServed', n: 12 },
  { type: 'cleaned', n: 6 },
  { type: 'upgrades', n: 5 },
  { type: 'combo5', n: 3 },
  { type: 'earned', n: 400 },
];

function value(s, type) {
  switch (type) {
    case 'serve':
      return s.served;
    case 'selfServed':
      return s.stats.selfServed || 0;
    case 'cleaned':
      return s.cleaned;
    case 'upgrades':
      return s.stats.upgrades || 0;
    case 'combo5':
      return s.stats.combo5 || 0;
    case 'earned':
      return s.earned;
  }
  return 0;
}

export function ensureDaily(s) {
  const G = s.G;
  G.daily ??= { last: null, streak: 0, day: null, tasks: [] };
  const d = G.daily;
  if (d.day !== today() || d.loc !== CONFIG.loc.id) {
    // nieuwe dag (of andere locatie): 3 nieuwe opdrachten met beginwaarden
    const pool = TASK_POOL.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    d.day = today();
    d.loc = CONFIG.loc.id;
    d.tasks = pool.map((p) => ({ ...p, n: p.type === 'earned' ? p.n * CONFIG.mult : p.n, from: value(s, p.type), claimed: false }));
  }
  return d;
}

export function calendarState(s) {
  const d = ensureDaily(s);
  const gap = d.last ? dayDiff(d.last, today()) : 99;
  const canClaim = gap >= 1;
  const streak = gap === 1 ? d.streak % 7 : gap === 0 ? (d.streak - 1 + 7) % 7 : 0;
  return { canClaim, index: canClaim ? (gap === 1 ? d.streak % 7 : 0) : streak };
}

export function claimCalendar(s) {
  const d = ensureDaily(s);
  const st = calendarState(s);
  if (!st.canClaim) return null;
  const r = CALENDAR[st.index];
  d.streak = st.index + 1;
  d.last = today();
  return giveReward(s, r);
}

export function taskProgress(s, task) {
  return Math.max(0, value(s, task.type) - task.from);
}

export function claimTask(s, i) {
  const d = ensureDaily(s);
  const task = d.tasks[i];
  if (!task || task.claimed || taskProgress(s, task) < task.n) return null;
  task.claimed = true;
  return giveReward(s, { ing: 1, sprinkles: 2 });
}

export function giveReward(s, r) {
  const out = { money: 0, ing: {}, sprinkles: r.sprinkles || 0 };
  if (r.money) {
    out.money = r.money * CONFIG.mult;
    eco.earn(s, out.money, 'daily');
  }
  for (let k = 0; k < (r.ing || 0); k++) {
    const id = INGREDIENTS[Math.floor(Math.random() * INGREDIENTS.length)].id;
    out.ing[id] = (out.ing[id] || 0) + 1;
    s.G.ingredients[id] = (s.G.ingredients[id] || 0) + 1;
  }
  s.G.sprinkles += out.sprinkles;
  return out;
}

/** Kistje: als alle drie de dagopdrachten opgehaald zijn. */
export const chestReady = (s) => {
  const d = ensureDaily(s);
  return d.tasks.length > 0 && d.tasks.every((t) => t.claimed) && d.chestDay !== d.day;
};
export function openChest(s, decorIds = []) {
  const d = ensureDaily(s);
  if (!chestReady(s)) return null;
  d.chestDay = d.day;
  const out = giveReward(s, { money: 40, ing: 2, sprinkles: 5 });
  if (decorIds.length) {
    const id = decorIds[Math.floor(Math.random() * decorIds.length)];
    s.G.inventory = s.G.inventory || {};
    s.G.inventory[id] = (s.G.inventory[id] || 0) + 1;
    out.decor = id;
  }
  return out;
}

export const dailyHasSomething = (s) => {
  const d = ensureDaily(s);
  return calendarState(s).canClaim || chestReady(s) || d.tasks.some((t) => !t.claimed && taskProgress(s, t) >= t.n);
};
