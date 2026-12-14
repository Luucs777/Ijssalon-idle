// Dagelijkse beloning (7-dagenkalender) en 3 dagopdrachten (B5).
import { CONFIG } from '../config.js';
import { INGREDIENTS } from './metadata.js';
import * as eco from './economy.js';

// nieuwe dag om 04:00 lokale tijd (wie na middernacht nog speelt, zit nog in "gisteren")
const today = () => {
  const d = new Date(Date.now() - 4 * 3600e3);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dayDiff = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);

// beloning per dag (geld × locatie-mult); dag 7 is een mooi decorstuk
export const CALENDAR = [
  { money: 60 },
  { ing: 2 },
  { sprinkles: 5 },
  { money: 200 },
  { ing: 3 },
  { sprinkles: 10 },
  { ing: 3, sprinkles: 10, decor: 'lichtslinger' },
];

// opdrachten per moeilijkheid; 'need' = alleen als je dat al hebt vrijgespeeld
const TIERS = {
  easy: [
    { type: 'serve', n: 25 },
    { type: 'selfServed', n: 8 },
    { type: 'cleaned', n: 4 },
    { type: 'placed', n: 2 },
    { type: 'petted', n: 3, need: (s) => s.G.pet?.adopted },
  ],
  medium: [
    { type: 'serve', n: 60 },
    { type: 'upgrades', n: 5 },
    { type: 'combo5', n: 2 },
    { type: 'earned', min: 8 },
    { type: 'menuServed', n: 8, need: (s) => Object.values(s.menu || {}).some((v) => v > 0) },
    { type: 'jobs', n: 1 },
  ],
  hard: [
    { type: 'serve', n: 150 },
    { type: 'upgrades', n: 15 },
    { type: 'earned', min: 25 },
    { type: 'crea', n: 1, need: (s) => s.goal >= 4 },
    { type: 'combo5', n: 5 },
  ],
};
const REWARD = { easy: { min: 3, ing: 1, sprinkles: 0 }, medium: { min: 6, ing: 1, sprinkles: 1 }, hard: { min: 12, ing: 2, sprinkles: 3 } };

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
    case 'placed':
      return s.stats.placed || 0;
    case 'petted':
      return s.stats.petted || 0;
    case 'menuServed':
      return s.stats.menuServed || 0;
    case 'jobs':
      return s.stats.jobs || 0;
    case 'crea':
      return Object.keys(s.G.creations || {}).length;
  }
  return 0;
}
// inkomen per minuut (gemeten), met een ondergrens voor het begin
const perMin = (s) => Math.max(2 * CONFIG.mult, (s.incomeRate || 0) * 60);

function makeTask(s, tier, avoid = []) {
  const opts = TIERS[tier].filter((o) => (!o.need || o.need(s)) && !avoid.includes(o.type));
  const o = opts[Math.floor(Math.random() * opts.length)] || TIERS[tier][0];
  const n = o.type === 'earned' ? Math.round(perMin(s) * o.min) : o.n;
  const r = REWARD[tier];
  return { type: o.type, tier, n, from: value(s, o.type), claimed: false, reward: { money: Math.round(perMin(s) * r.min * 100) / 100, ing: r.ing, sprinkles: r.sprinkles } };
}

export function ensureDaily(s) {
  const G = s.G;
  G.daily ??= { last: null, streak: 0, day: null, tasks: [] };
  const d = G.daily;
  if (d.day !== today() || d.loc !== CONFIG.loc.id || !d.tasks.every((t) => t.tier)) {
    // nieuwe dag (of andere locatie): makkelijk, gemiddeld en pittig
    d.day = today();
    d.loc = CONFIG.loc.id;
    d.rerolled = false;
    const used = [];
    d.tasks = ['easy', 'medium', 'hard'].map((tier) => {
      const tk = makeTask(s, tier, used);
      used.push(tk.type);
      return tk;
    });
  }
  return d;
}
/** Eén opdracht vervangen: 1× per dag gratis, daarna met een filmpje (free = false). */
export function canRerollFree(s) {
  return !ensureDaily(s).rerolled;
}
export function rerollTask(s, i) {
  const d = ensureDaily(s);
  const old = d.tasks[i];
  if (!old || old.claimed) return false;
  d.tasks[i] = makeTask(s, old.tier, d.tasks.map((t) => t.type));
  d.rerolled = true;
  return true;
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
  const r = task.reward || { ing: 1, sprinkles: 2 };
  // geld van een opdracht is al in euro's (niet nog eens × mult)
  const out = giveReward(s, { ing: r.ing, sprinkles: r.sprinkles });
  if (r.money) {
    eco.earn(s, r.money, 'daily');
    out.money = r.money;
  }
  return out;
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
  if (r.decor) {
    s.G.inventory = s.G.inventory || {};
    s.G.inventory[r.decor] = (s.G.inventory[r.decor] || 0) + 1;
    out.decor = r.decor;
  }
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
