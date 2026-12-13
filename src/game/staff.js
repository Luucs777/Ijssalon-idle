// Personeel met skills: elke medewerker heeft een naam, één talent en een niveau.
// Je kiest bij het aannemen uit drie kandidaten; ze worden beter door te werken (ervaring) of door training.
import { CONFIG } from '../config.js';
import { bus } from '../bus.js';
import { hireWorker, hireCost, canHire, spend } from './economy.js';

export const TRAITS = {
  snel: { icon: '⚡', scoop: 0.3 }, // schept sneller
  vriendelijk: { icon: '💛', tip: 0.25 }, // klanten geven meer fooi
  netjes: { icon: '✨', clean: 0.6 }, // ruimt tafels sneller op, betere beoordeling
  sterk: { icon: '💪', carry: 1 }, // draagt een hoorntje extra
};
const NAMES = ['Sam', 'Noor', 'Daan', 'Lieke', 'Mila', 'Jesse', 'Fenna', 'Ravi', 'Yara', 'Bram', 'Sanne', 'Omar', 'Tess', 'Luuk', 'Ilse', 'Mees', 'Zoë', 'Joep'];
export const MAX_LVL = 5;
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export const staffOf = (s, i) => s.staff?.[i] || { name: NAMES[i % NAMES.length], trait: ['snel', 'vriendelijk', 'netjes', 'sterk'][i % 4], lvl: 1, xp: 0 };
/** Sterkte van het talent: groeit 30% per niveau. */
export const traitPower = (s, i, kind) => {
  const st = staffOf(s, i);
  const v = TRAITS[st.trait]?.[kind] || 0;
  return v ? v * (1 + 0.3 * (st.lvl - 1)) : 0;
};

/** Drie kandidaten (blijven staan tot je iemand aanneemt). */
export function candidates(s) {
  if (!s.candidates || s.candidates.length !== 3) {
    const used = new Set((s.staff || []).map((x) => x?.name));
    const traits = Object.keys(TRAITS).sort(() => Math.random() - 0.5);
    s.candidates = traits.slice(0, 3).map((trait) => {
      let name = pick(NAMES);
      for (let k = 0; k < 10 && used.has(name); k++) name = pick(NAMES);
      used.add(name);
      return { name, trait, lvl: Math.random() < 0.25 ? 2 : 1, xp: 0 };
    });
  }
  return s.candidates;
}
export function hireCandidate(s, k) {
  const c = candidates(s)[k];
  if (!c || !canHire(s) || hireCost(s) == null) return false;
  const i = s.workers;
  s.staff = s.staff || [];
  s.staff[i] = { ...c };
  if (!hireWorker(s)) {
    s.staff.length = i;
    return false;
  }
  s.candidates = null;
  return true;
}

export const xpNeed = (lvl) => 20 + lvl * 15;
export const trainCost = (s, i) => {
  const l = staffOf(s, i).lvl;
  return l < MAX_LVL ? Math.round(25 * CONFIG.mult * Math.pow(2.1, l - 1) * 100) / 100 : null;
};
function levelUp(s, i) {
  s.staff = s.staff || [];
  const st = (s.staff[i] = { ...staffOf(s, i) });
  st.lvl = Math.min(MAX_LVL, st.lvl + 1);
  st.xp = 0;
  bus.emit('staffLevel', i, st.lvl);
}
export function train(s, i) {
  const c = trainCost(s, i);
  if (c == null || !spend(s, c)) return false;
  levelUp(s, i);
  return true;
}
/** Ervaring na een klus; bij genoeg ervaring een niveau omhoog. */
export function gainXp(s, i, n = 1) {
  s.staff = s.staff || [];
  const st = (s.staff[i] = { ...staffOf(s, i) });
  if (st.lvl >= MAX_LVL) return;
  st.xp = (st.xp || 0) + n;
  if (st.xp >= xpNeed(st.lvl)) levelUp(s, i);
}
