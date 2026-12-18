// Pure spellogica: geld, prijzen, upgrades, personeel, bouwplekken. Geen 3D, geen DOM.
// `s` = de staat van de huidige locatie; `s.G` = de globale staat (sterren, recepten, ingrediënten...).
import { CONFIG, PHASES } from '../config.js';
import { bus } from '../bus.js';
import { STAR_SHOP, RECIPES } from './metadata.js';
import { decorEffects } from './decor.js';
import { longBonus, longBusy } from './longjobs.js';
import * as CREW from './crew.js';
import * as WEEK from './weekly.js';

/* ================= staat ================= */

export function createLocState() {
  const flavors = {};
  CONFIG.flavors.forEach((f, i) => (flavors[f.id] = { unlocked: i === 0, level: 1 }));
  return {
    money: CONFIG.startMoney,
    earned: 0, // deze run
    earnedTotal: 0, // alle runs op deze locatie (voor sterren)
    served: 0,
    servedBy: {},
    flavors,
    workers: 0,
    roles: [], // taak per medewerker (zie ROLE_IDS)
    construction: {}, // id -> klaar-tijdstip (ms)
    // startinrichting: een buurt-ijssalon die meteen af en gezellig is
    layout: [
      { uid: 1, item: 'bankje', x: 1.0, z: 2.8, rot: 0 },
      { uid: 2, item: 'pot', x: 1.6, z: 1.5, rot: 0 },
      { uid: 3, item: 'bloembak', x: 3.6, z: 2.95, rot: 0 },
      { uid: 4, item: 'krijtbord', x: -1.4, z: 2.85, rot: 0 },
      { uid: 5, item: 'pot', x: -5.9, z: 2.8, rot: 0 },
    ], // geplaatst decor: { uid, item, x, z, rot }
    tablePos: {}, // verplaatste tafels: index -> [x, z]
    // wanddecoratie: lijstjes aan de tussenmuur, een wandlamp en een klokje boven de deur
    wallItems: [
      { uid: 'w1', item: 'lijst', wall: 'left', t: -2.2 },
      { uid: 'w2', item: 'lijst', wall: 'left', t: -0.6 },
      { uid: 'w3', item: 'klok', wall: 'back', t: 4.6 },
      { uid: 'w4', item: 'wandlamp', wall: 'right', t: -1.6 },
    ],
    objLvl: { cnt: [], table: { 0: 1 } }, // starttafel: bistro
    counters: 1, // aantal toonbanken (klantplekken); nieuwe zaken beginnen kaal met één
    floorPos: {}, // vrije plattegrond: standaard één kassa met één vitrine ernaast, vooraan bij de ingang
    slots: [], // opgeslagen inrichtingen
    expansion: [], // gekochte terrasvakken (tuinterras)
    long: {}, // lange klussen: id -> { lvl, until }
    staffUpg: { speed: 0, capacity: 0 },
    managerLvl: 0, // 0 = nog geen kantoor
    counterCash: Array.from({ length: CONFIG.counterSpots }, () => 0),
    buildPaid: {}, // leeg pand: alles zet je zelf neer
    opened: false, // de zaak gaat pas open als vitrine en kassa staan en jij de deur opent
    placed: { vit0: false, cnt0: false }, // eerste vitrine en kassa: nog in de doos
    dirty: Array(CONFIG.tables).fill(false), // vieze tafels (terras + binnen)
    tableTips: Array(CONFIG.tables).fill(0),
    menu: {}, // id -> niveau (0 = niet op de kaart)
    rating: CONFIG.rating.start,
    ratingParts: { speed: 0.7, clean: 1 },
    cleaned: 0,
    goal: 0, // index van het huidige doel
    goalsClaimed: 0,
    rep: 0, // reputatie 0..100 (B4)
    marketing: {}, // vaste reclame (niveaus)
    campaigns: {}, // lopende campagnes
    incomeRate: 0, // gemeten inkomsten per seconde (voor offline)
    stats: {},
    createdAt: Date.now(),
  };
}

export function createGlobal() {
  return {
    muted: false,
    moneyV: 1, // versie van de geldschaal (zie save.js)
    inventory: { parasol: 1, pot: 1 }, // extra decor om zelf neer te zetten
    tutorial: 0,
    stars: 0,
    starsFrom: {}, // per locatie: al uitgekeerde sterren
    starShop: {},
    unlocked: ['dorpsplein'], // locaties die je mag bezoeken
    completed: {}, // locaties met 3 sterren
    ingredients: {},
    recipes: {},
    sprinkles: 0, // premium munteenheid (nu alleen te verdienen)
    daily: null,
    cosmetics: { owned: {}, equipped: {} },
    events: {},
    turboUntil: 0,
    freeUpgradeAt: 0,
    createdAt: Date.now(),
  };
}

/* ================= bonussen (sterren, recepten, turbo, reputatie) ================= */

export function starLevel(G, id) {
  return G?.starShop?.[id] || 0;
}

/** Totale bonus van een soort: 'price' | 'customers' | 'walk' | 'scoop' | 'tip' | 'offline' */
export function bonus(s, kind) {
  const G = s.G;
  let b = 0;
  const star = STAR_SHOP.find((x) => x.id === (kind === 'price' ? 'profit' : kind));
  if (star && kind !== 'offline') b += starLevel(G, star.id) * star.per;
  for (const r of RECIPES) if (G?.recipes?.[r.id]) b += r.bonus[kind] || 0;
  if (kind === 'customers') b += (s.rep || 0) * 0.004;
  if (kind === 'price' && G?.perks?.starter) b += 0.5; // startpakket: blijvend +50% winst
  if (kind === 'price' && G?.starsFrom) b += rankBonus(G);
  if (kind === 'price' || kind === 'tip' || kind === 'scoop') b += longBonus(s, kind);
  return b;
}
// rang (prestige): +5% winst per rang, berekend zoals meta.rankOf (geen import om kringen te vermijden)
const RANK_NEEDS = [0, 4, 12, 28, 55, 100, 170];
export function rankBonus(G) {
  const n = Object.values(G.starsFrom || {}).reduce((a, b) => a + (+b || 0), 0);
  return RANK_NEEDS.filter((x) => n >= x).length * 0.05 - 0.05;
}
export const turboOn = (s) => (s.G?.turboUntil || 0) > Date.now();
/** extra waarde uit de dure bouwwerken na het grand café (koffiehoek, luxe kade) */
export const premiumBonus = (s) => CONFIG.builds.reduce((a, b) => a + (b.kind === 'premium' && isBuilt(s, b.id) ? b.premium : 0), 0);
export const priceMult = (s) => (1 + bonus(s, 'price') + WEEK.priceBonus(s) + premiumBonus(s)) * (turboOn(s) ? 2 : 1);
export const walkMult = (s) => Math.min(1.25, (1 + bonus(s, 'walk') * 0.3 + upgLevel(s, 'speed') * CONFIG.staff.upgrades.speed.perLevel) * (turboOn(s) ? 1.05 : 1));
export const scoopMult = (s) => 1 + bonus(s, 'scoop') + upgLevel(s, 'speed') * (CONFIG.staff.upgrades.speed.scoopPerLevel || 0);
export const customerMult = (s) => (1 + bonus(s, 'customers')) * (1 + (s.flavors ? extraTubs(s) : 0) * CONFIG.vitrine.tubCustomers);

/* ================= smaken & vitrines (A4) ================= */

export const flavorDef = (id) => CONFIG.flavors.find((f) => f.id === id);
export const flavorIndex = (id) => CONFIG.flavors.findIndex((f) => f.id === id);
export const unlockedFlavors = (s) => CONFIG.flavors.filter((f) => s.flavors[f.id]?.unlocked).map((f) => f.id);

export const milestonesReached = (lvl) => CONFIG.vitrine.milestones.filter((m) => lvl >= m).length;
export const nextMilestone = (lvl) => CONFIG.vitrine.milestones.find((m) => m > lvl) ?? null;

/** Prijs per bolletje: alleen het recept bepaalt de basisprijs (plus je algemene winstbonussen). */
export function priceAtRecipe(id, recipe = 1, s = null) {
  const f = flavorDef(id);
  const base = f.basePrice * Math.pow(CONFIG.vitrine.recipeMult, Math.max(1, recipe) - 1);
  const v = base * (s ? priceMult(s) : 1);
  return v < 100 ? Math.round(v * 20) / 20 : Math.round(v);
}
// oude naam (verzamelboek, uitleg): prijs op receptstap 1
export const priceAtLevel = (id, _lvl, s = null) => priceAtRecipe(id, 1, s);
export const recipeOf = (s, id) => s.flavors[id]?.recipe || 1;
export const tubsOf = (s, id) => s.flavors[id]?.tubs || 1;
export const priceOf = (s, id) => priceAtRecipe(id, recipeOf(s, id), s);

export function scoopTimeAtLevel(lvl) {
  const V = CONFIG.vitrine;
  return Math.max(V.minScoopTime, V.scoopTime * Math.pow(V.scoopTimeFactor, lvl - 1) * Math.pow(V.milestoneSpeed, milestonesReached(lvl)));
}

/* ---- smaken in de vitrine (bakken) ---- */
export const isMaxTubs = (s, id) => tubsOf(s, id) >= CONFIG.vitrine.tubsMax;
export const tubCost = (s, id) => Math.round(flavorDef(id).upgradeBase * CONFIG.vitrine.tubCost * Math.pow(CONFIG.vitrine.tubGrowth, tubsOf(s, id) - 1));
export function buyTub(s, id) {
  if (!s.flavors[id]?.unlocked || isMaxTubs(s, id)) return false;
  if (!spend(s, tubCost(s, id))) return false;
  s.flavors[id].tubs = tubsOf(s, id) + 1;
  stat(s, 'upgrades', 1);
  bus.emit('upgrade', id, s.flavors[id].level, false, 'tubs');
  return true;
}
/** Alle extra bakken samen: meer keuze trekt meer klanten. */
export const extraTubs = (s) => unlockedFlavors(s).reduce((a, id) => a + tubsOf(s, id) - 1, 0);
export const doubleChance = (s, id) => (tubsOf(s, id) - 1) * CONFIG.vitrine.tubDouble;

/* ---- recept (de prijs) ---- */
export const isMaxRecipe = (s, id) => recipeOf(s, id) >= CONFIG.vitrine.recipeMax;
export const recipeNeedLevel = (s, id) => recipeOf(s, id) * CONFIG.vitrine.recipeNeed;
export const recipeReady = (s, id) => !isMaxRecipe(s, id) && s.flavors[id].level >= recipeNeedLevel(s, id);
export const recipeCost = (s, id) => Math.round(flavorDef(id).upgradeBase * CONFIG.vitrine.recipeCost * Math.pow(CONFIG.vitrine.recipeGrowth, recipeOf(s, id) - 1));
export function buyRecipe(s, id) {
  if (!s.flavors[id]?.unlocked || !recipeReady(s, id)) return false;
  if (!spend(s, recipeCost(s, id))) return false;
  s.flavors[id].recipe = recipeOf(s, id) + 1;
  stat(s, 'upgrades', 1);
  bus.emit('upgrade', id, s.flavors[id].level, true, 'recipe');
  return true;
}
export const scoopTime = (s, id) => scoopTimeAtLevel(s.flavors[id].level) / scoopMult(s);

/** Kosten om `n` niveaus te kopen vanaf het huidige niveau. */
export function upgradeCostN(s, id, n) {
  const f = flavorDef(id);
  const g = CONFIG.vitrine.upgradeGrowth;
  const c0 = f.upgradeBase * Math.pow(g, s.flavors[id].level - 1);
  return Math.round((c0 * (Math.pow(g, n) - 1)) / (g - 1));
}
export const upgradeCost = (s, id) => upgradeCostN(s, id, 1);
export const isMaxLevel = (s, id) => s.flavors[id].level >= CONFIG.vitrine.maxLevel;
/** Kan er nu een gewone upgrade (niet geblokkeerd door een verbouwing)? */
export const canUpgradeNow = (s, id) => !isMaxLevel(s, id) && s.flavors[id].level < levelCap(s, id);

/* ---- mijlpalen: de vitrine verbouwen (klus voor een ambachtsman) voor je verder kunt ---- */
export const GATE_SECONDS = { 10: 180, 25: 2700, 50: 14400, 75: 43200, 100: 86400 };
export const gateKey = (id, m) => `vit.${id}.${m}`;
/** Tot welk niveau je nu mag upgraden (vóór de volgende mijlpaal moet de vitrine verbouwd worden). */
export function levelCap(s, id) {
  const m = nextMilestone(s.flavors[id].level);
  if (!m || (s.vitGate?.[id] || 0) >= m) return CONFIG.vitrine.maxLevel;
  return m - 1;
}
/** Wacht deze vitrine op een verbouwing? Geeft het mijlpaalniveau terug. */
export function gatePending(s, id) {
  const lvl = s.flavors[id].level;
  const m = nextMilestone(lvl);
  return m && lvl === m - 1 && (s.vitGate?.[id] || 0) < m ? m : null;
}
export const gateCost = (s, id) => Math.round(upgradeCostN(s, id, 1) * 4 * 100) / 100;
export function startVitGate(s, id) {
  const m = gatePending(s, id);
  if (!m || s.construction?.[gateKey(id, m)]) return false;
  if (!crewFree(s)) return 'busy';
  if (!spend(s, gateCost(s, id))) return false;
  const quick = new URLSearchParams(location.search).has('instant');
  if (quick) {
    finishGate(s, id, m);
    return true;
  }
  CREW.startJob(s, gateKey(id, m), GATE_SECONDS[m] * 1000, { longBusy: longBusy(s) });
  return true;
}
function finishGate(s, id, m) {
  s.vitGate = { ...(s.vitGate || {}), [id]: m };
  const before = milestonesReached(s.flavors[id].level);
  s.flavors[id].level = Math.max(s.flavors[id].level, m);
  bus.emit('upgrade', id, s.flavors[id].level, milestonesReached(s.flavors[id].level) > before);
}
bus.on('jobDone', (key, s) => {
  const mm = /^vit\.(.+)\.(\d+)$/.exec(key);
  if (mm && s?.flavors?.[mm[1]]) finishGate(s, mm[1], +mm[2]);
});

/** Hoeveel niveaus je wilt kopen bij keuze 1 | 10 | 'max' (begrensd door max-niveau en, bij max, je geld). */
export function upgradeAmount(s, id, choice) {
  const left = levelCap(s, id) - s.flavors[id].level;
  if (left <= 0) return 0;
  if (choice !== 'max') return Math.min(choice, left);
  let n = 0;
  while (n < left && upgradeCostN(s, id, n + 1) <= s.money) n++;
  return Math.max(1, n);
}

export function upgradeFlavor(s, id, n = 1) {
  if (!s.flavors[id].unlocked || isMaxLevel(s, id) || n < 1) return false;
  n = Math.min(n, levelCap(s, id) - s.flavors[id].level);
  if (n < 1) return false;
  if (!spend(s, upgradeCostN(s, id, n))) return false;
  const before = milestonesReached(s.flavors[id].level);
  s.flavors[id].level += n;
  stat(s, 'upgrades', n);
  const milestone = milestonesReached(s.flavors[id].level) > before;
  bus.emit('upgrade', id, s.flavors[id].level, milestone);
  return true;
}

/** Gratis 1 niveau (plaatshouder beloningsvideo). */
export function freeUpgrade(s, id) {
  if (!s.flavors[id].unlocked || !canUpgradeNow(s, id)) return false;
  const before = milestonesReached(s.flavors[id].level);
  s.flavors[id].level++;
  bus.emit('upgrade', id, s.flavors[id].level, milestonesReached(s.flavors[id].level) > before);
  return true;
}

/* ================= geld ================= */

export function spend(s, amount) {
  if (s.money < amount) return false;
  s.money -= amount;
  bus.emit('money', s.money, -amount);
  return true;
}

export function earn(s, amount, src) {
  s.money += amount;
  s.earned += amount;
  s.earnedTotal += amount;
  bus.emit('money', s.money, amount, src);
}

export function addCounterCash(s, spot, amount, flavor) {
  s.counterCash[spot] += amount;
  s.served++;
  if (!s.firstServedAt) s.firstServedAt = Date.now();
  if (flavor) s.servedBy[flavor] = (s.servedBy[flavor] || 0) + 1;
  bus.emit('counterCash', spot, s.counterCash[spot], amount);
  bus.emit('sold', flavor, amount);
}

export function collectCounterCash(s, spot) {
  const amount = s.counterCash[spot];
  if (amount <= 0) return 0;
  s.counterCash[spot] = 0;
  bus.emit('counterCash', spot, 0, -amount);
  earn(s, amount);
  return amount;
}

export function stat(s, key, add = 1) {
  s.stats[key] = (s.stats[key] || 0) + add;
  bus.emit('stat', key, s.stats[key]);
}

/* ================= bouwplekken (A2) ================= */

export const buildDef = (id) => CONFIG.builds.find((b) => b.id === id);
export const buildDefs = () => CONFIG.builds;
export const buildForFlavor = (fid) => CONFIG.builds.find((b) => b.kind === 'flavor' && b.flavor === fid);
export const buildPaid = (s, id) => s.buildPaid[id] || 0;
export const isBuilt = (s, id) => !!buildDef(id) && buildPaid(s, id) >= buildDef(id).cost && !s.construction?.[id];
export const underConstruction = (s, id) => !!s.construction?.[id];
export const buildAvailable = (s, b) => !isBuilt(s, b.id) && !underConstruction(s, b.id) && (!b.after || isBuilt(s, b.after));

/* ---- verbouwingen met bouwtijd (reden om terug te komen) ---- */
export const constructionLeft = (s, id) => Math.max(0, (s.construction?.[id] || 0) - Date.now());
export const skipCost = (s, id) => CREW.skipPrice(constructionLeft(s, id)); // 1 Sprinkel per begonnen 5 minuten
/** Is er een ambachtsman vrij voor een nieuwe klus? */
export const crewFree = (s) => !!CREW.freeCraft(s, longBusy(s));
export function tickConstruction(s) {
  for (const [id, until] of Object.entries(s.construction || {})) {
    if (Date.now() >= until) {
      delete s.construction[id];
      if (s.crewJob) delete s.crewJob[id];
      const b = buildDef(id);
      if (b) completeBuild(s, b);
      else bus.emit('jobDone', id, s);
    }
  }
}
export function speedUp(s, id, ms) {
  if (!s.construction?.[id]) return false;
  s.construction[id] -= ms;
  bus.emit('construction', id);
  tickConstruction(s);
  return true;
}
export function skipWithSprinkles(s, id) {
  const c = skipCost(s, id);
  if (!s.construction?.[id] || (s.G.sprinkles || 0) < c) return false;
  s.G.sprinkles -= c;
  return speedUp(s, id, constructionLeft(s, id) + 1000);
}
export function tableBuilt(s, i) {
  const b = CONFIG.builds.find((x) => x.kind === 'table' && x.table === i);
  return !b || isBuilt(s, b.id);
}

export function payBuild(s, id, amount) {
  const b = buildDef(id);
  const left = b.cost - buildPaid(s, id);
  const a = Math.min(amount, left, s.money);
  if (a <= 0) return 0;
  s.money -= a;
  s.buildPaid[id] = buildPaid(s, id) + a;
  bus.emit('money', s.money, -a, 'build');
  if (s.buildPaid[id] >= b.cost - 1e-6) {
    s.buildPaid[id] = b.cost;
    if (b.buildTime && !new URLSearchParams(location.search).has('instant')) {
      // een ambachtsman pakt de klus op (eventueel eerst levering per bakfiets)
      if (!CREW.startJob(s, id, b.buildTime * 1000, { longBusy: longBusy(s) })) {
        s.construction = s.construction || {};
        s.construction[id] = Date.now() + b.buildTime * 1000;
        bus.emit('construction', id);
      }
    } else completeBuild(s, b);
  }
  return a;
}

function completeBuild(s, b) {
  if (b.kind === 'flavor') {
    s.flavors[b.flavor].unlocked = true;
    bus.emit('unlock', b.flavor);
  }
  if (b.kind === 'office' && s.managerLvl < 1) s.managerLvl = 1;
  bus.emit('built', b.id);
}

/* ================= personeel (A3) ================= */

export const maxWorkers = () => CONFIG.staff.maxWorkers;
export const hireCost = (s) => (s.workers < CONFIG.staff.maxWorkers ? CONFIG.staff.hireCosts[s.workers] * CONFIG.mult : null);
export const canHire = (s) => isBuilt(s, 'staff');

export function hireWorker(s) {
  const cost = hireCost(s);
  if (!canHire(s) || cost == null || !spend(s, cost)) return false;
  s.workers++;
  bus.emit('hire', s.workers);
  return true;
}

export const upgLevel = (s, id) => s.staffUpg?.[id] || 0;
export const upgMax = (id) => CONFIG.staff.upgrades[id].costs.length;
export const upgCost = (s, id) => {
  const l = upgLevel(s, id);
  return l < upgMax(id) ? CONFIG.staff.upgrades[id].costs[l] * CONFIG.mult : null;
};
export function buyStaffUpgrade(s, id) {
  const c = upgCost(s, id);
  if (c == null || !spend(s, c)) return false;
  s.staffUpg[id] = upgLevel(s, id) + 1;
  bus.emit('staffUpgrade', id, s.staffUpg[id]);
  return true;
}
export const playerCapacity = (s) => CONFIG.player.capacity + upgLevel(s, 'capacity');
export const workerCapacity = (s) => CONFIG.staff.workerCapacity + upgLevel(s, 'capacity');

/* ================= menukaart ================= */
export const MENU_IDS = Object.keys(CONFIG.menu.items);
export const menuLevel = (s, id) => s.menu?.[id] || 0;
export const onMenu = (s) => MENU_IDS.filter((id) => menuLevel(s, id) > 0);
export function menuAvailable(s, id) {
  const it = CONFIG.menu.items[id];
  return (!it.after || menuLevel(s, it.after) > 0) && (!it.needs || isBuilt(s, it.needs));
}
export function menuCost(s, id) {
  const l = menuLevel(s, id);
  if (l >= CONFIG.menu.maxLevel) return null;
  return Math.round(CONFIG.menu.items[id].cost * CONFIG.mult * Math.pow(CONFIG.menu.upgradeGrowth, l));
}
export function buyMenu(s, id) {
  if (!menuAvailable(s, id)) return false;
  const c = menuCost(s, id);
  if (c == null || !spend(s, c)) return false;
  s.menu = s.menu || {};
  s.menu[id] = menuLevel(s, id) + 1;
  bus.emit('menu', id, s.menu[id]);
  return true;
}
/** prijs van een gerecht: gemiddelde ijsprijs × factor × niveau */
export function menuPrice(s, id) {
  const fl = unlockedFlavors(s);
  const avg = fl.reduce((a, f) => a + priceOf(s, f), 0) / Math.max(1, fl.length);
  const lvl = Math.max(1, menuLevel(s, id));
  const grand = isBuilt(s, 'grandcafe') ? 1 + CONFIG.menu.grandBonus : 1;
  const v = avg * CONFIG.menu.items[id].factor * (1 + CONFIG.menu.perLevel * (lvl - 1)) * grand;
  return v < 100 ? Math.round(v * 20) / 20 : Math.round(v);
}

/* ================= beoordeling ================= */
export function ratingParts(s) {
  const fl = unlockedFlavors(s).length;
  const choice = Math.min(1, (fl + onMenu(s).length) / (CONFIG.flavors.length + MENU_IDS.length));
  const built = CONFIG.builds.filter((b) => b.kind === 'table' && isBuilt(s, b.id)).length;
  const comfort = Math.min(1, built / CONFIG.tables + (isBuilt(s, 'grandcafe') ? 0.15 : 0));
  return { speed: s.ratingParts?.speed ?? 0.7, clean: s.ratingParts?.clean ?? 1, choice, comfort };
}
export function ratingTarget(s) {
  const p = ratingParts(s);
  const w = CONFIG.rating.weights;
  return 1 + 4 * (w.speed * p.speed + w.clean * p.clean + w.choice * p.choice + w.comfort * p.comfort);
}
/** meting van een gast (0..1) in een onderdeel; de score beweegt langzaam mee */
export function rateSample(s, part, v, k = 0.06) {
  s.ratingParts = s.ratingParts || { speed: 0.7, clean: 1 };
  s.ratingParts[part] = s.ratingParts[part] * (1 - k) + v * k;
}
export function tickRating(s, dt) {
  const target = ratingTarget(s);
  s.rating = (s.rating ?? CONFIG.rating.start) + (target - (s.rating ?? CONFIG.rating.start)) * Math.min(1, dt * 0.05);
  return s.rating;
}
export const ratingCrowd = (s) => {
  const r = Math.min(5, Math.max(1, s.rating ?? CONFIG.rating.start));
  return CONFIG.rating.crowdMin + ((r - 1) / 4) * (CONFIG.rating.crowdMax - CONFIG.rating.crowdMin);
};
export function phaseOf(s) {
  let i = 0;
  PHASES.forEach((ph, k) => {
    if (!ph.needs || isBuilt(s, ph.needs)) i = k;
  });
  return i;
}

/* ================= taken van medewerkers ================= */
export const ROLE_IDS = ['all', 'scoop', 'serve', 'cash'];
export const roleOf = (s, i) => (ROLE_IDS.includes(s.roles?.[i]) ? s.roles[i] : 'all');
export function setRole(s, i, role) {
  if (!ROLE_IDS.includes(role) || i >= s.workers) return false;
  // maar één kassa
  if (role === 'cash') for (let k = 0; k < s.workers; k++) if (k !== i && roleOf(s, k) === 'cash') s.roles[k] = 'all';
  s.roles = s.roles || [];
  s.roles[i] = role;
  bus.emit('roles', i, role);
  return true;
}
export const hasCashier = (s) => Array.from({ length: s.workers }, (_, i) => roleOf(s, i)).includes('cash');

/* ================= manager & offline (A5) ================= */

export const managerCapHours = (s) => (s.managerLvl ? CONFIG.manager.capHours[s.managerLvl - 1] : CONFIG.manager.baseHours) + starLevel(s.G, 'offline') + longBonus(s, 'offlineCap') + (s.G?.perks?.kluisPlus ? 8 : 0);
export const managerEfficiency = (s) => Math.min(1.2, (s.managerLvl ? CONFIG.manager.efficiency[s.managerLvl - 1] : CONFIG.manager.baseEfficiency) + bonus(s, 'offline') + longBonus(s, 'offlineEff'));
export const managerUpgradeCost = (s) =>
  s.managerLvl >= 1 && s.managerLvl < CONFIG.manager.capHours.length ? CONFIG.manager.upgradeCosts[s.managerLvl - 1] * CONFIG.mult : null;
export function upgradeManager(s) {
  const c = managerUpgradeCost(s);
  if (c == null || !spend(s, c)) return false;
  s.managerLvl++;
  bus.emit('manager', s.managerLvl);
  return true;
}

/** Offline-opbrengst over `seconds` weg. */
export function offlineEarnings(s, seconds) {
  if (seconds < CONFIG.manager.minAwaySeconds) return { amount: 0, seconds: 0, capped: false };
  const cap = managerCapHours(s) * 3600;
  const used = Math.min(seconds, cap);
  // gemeten inkomsten; met een ondergrens zodat een korte sessie niet tot 0 leidt
  const floor = unlockedFlavors(s).reduce((a, id) => a + priceOf(s, id), 0) / 12;
  const rate = Math.max(s.incomeRate || 0, floor);
  return { amount: Math.round(rate * used * managerEfficiency(s)), seconds: used, capped: seconds > cap };
}

/* ================= straat en reclame ================= */

export const mktLevel = (s, id) => s.marketing?.[id] || 0;
export const mktMax = (id) => CONFIG.marketing.items[id].costs.length;
export const mktCost = (s, id) => {
  const l = mktLevel(s, id);
  return l < mktMax(id) ? CONFIG.marketing.items[id].costs[l] * CONFIG.mult : null;
};
export function buyMarketing(s, id) {
  const c = mktCost(s, id);
  if (c == null || !spend(s, c)) return false;
  s.marketing = s.marketing || {};
  s.marketing[id] = mktLevel(s, id) + 1;
  bus.emit('marketing', id, s.marketing[id]);
  return true;
}
export const campaignCost = (id) => CONFIG.marketing.campaigns[id].cost * CONFIG.mult;
export const campaignActive = (s, id) => (s.campaigns?.[id]?.until || 0) > Date.now();
export const campaignReady = (s, id) => Date.now() >= (s.campaigns?.[id]?.readyAt || 0);
export const campaignAvailable = (s, id) => {
  const a = CONFIG.marketing.campaigns[id].after;
  return !a || mktLevel(s, a) > 0;
};
export function startCampaign(s, id) {
  const c = CONFIG.marketing.campaigns[id];
  if (!campaignAvailable(s, id) || !campaignReady(s, id) || !spend(s, campaignCost(id))) return false;
  s.campaigns = s.campaigns || {};
  s.campaigns[id] = { until: Date.now() + c.seconds * 1000, readyAt: Date.now() + (c.seconds + c.cooldown) * 1000 };
  stat(s, 'campaigns');
  bus.emit('campaign', id);
  return true;
}

/** Kans dat een voorbijganger binnenkomt (0..1). */
export function attraction(s, weather = 'none') {
  let a = CONFIG.street.baseAttraction;
  for (const [id, it] of Object.entries(CONFIG.marketing.items)) a += mktLevel(s, id) * it.per;
  for (const [id, c] of Object.entries(CONFIG.marketing.campaigns)) if (campaignActive(s, id)) a += c.boost;
  a += (unlockedFlavors(s).length - 1) * 0.05;
  a += Array.from({ length: CONFIG.tables }, (_, i) => i).filter((i) => tableBuilt(s, i)).length * 0.02;
  a += bonus(s, 'customers') * 0.5;
  if (weather === 'heat') a += 0.25;
  // regen: zonder binnenzaal blijven mensen weg, met binnenzaal juist gezellig
  if (weather === 'rain') a += isBuilt(s, 'hall') ? 0.05 : -0.12;
  const dfx = decorEffects(s);
  a += dfx.attract;
  a += WEEK.attractBonus(s);
  a *= ratingCrowd(s) * Math.sqrt(dfx.customers);
  // goede recensie in De Grachtkrant: even extra druk
  if ((s.reviewBoostUntil || 0) > Date.now()) a *= 1.3;
  return Math.max(0.05, Math.min(CONFIG.street.maxAttraction * 1.3, a));
}

/* ================= uitleg ================= */

export function setTutorial(s, step) {
  if (step <= s.G.tutorial) return;
  s.G.tutorial = step;
  bus.emit('tutorial', step);
}

/* ================= jij: kleine upgrades voor je eigen poppetje ================= */
export const OWNER_UPG = {
  walk: { per: 0.02, max: 5, base: 6 }, // heel subtiel: maximaal +10%
  scoop: { per: 0.12, max: 12, base: 8 }, // merkbaar sneller scheppen en afrekenen
  tip: { per: 0.06, max: 12, base: 10 },
  streak: { per: 1, max: 4, base: 25 }, // langere tikreeks
};
export const ownerLvl = (s, id) => s.ownerUpg?.[id] || 0;
export const ownerUpgCost = (s, id) => {
  const u = OWNER_UPG[id];
  const l = ownerLvl(s, id);
  return l < u.max ? Math.round(u.base * CONFIG.mult * Math.pow(1.55, l) * 100) / 100 : null;
};
export function buyOwnerUpg(s, id) {
  const c = ownerUpgCost(s, id);
  if (c == null || !spend(s, c)) return false;
  s.ownerUpg = s.ownerUpg || {};
  s.ownerUpg[id] = ownerLvl(s, id) + 1;
  bus.emit('ownerUpg', id, s.ownerUpg[id]);
  return true;
}
export const ownerMult = (s, id) => 1 + ownerLvl(s, id) * OWNER_UPG[id].per;

/* ================= upgrades per object (toonbank en tafel) ================= */
export const OBJ = {
  cnt: { max: 20, base: 18, grow: 2.0, per: 0.06 }, // + omzet aan deze toonbank
  table: { costs: [40, 160], sit: 0.2, tip: 0.18 }, // plastic → hout → luxe
};
export const cntLvl = (s, i) => s.objLvl?.cnt?.[i] || 1;
export const cntCost = (s, i) => {
  const l = cntLvl(s, i);
  return l < OBJ.cnt.max ? Math.round(OBJ.cnt.base * CONFIG.mult * Math.pow(OBJ.cnt.grow, l - 1) * 100) / 100 : null;
};
export const cntMult = (s, i) => 1 + (cntLvl(s, i) - 1) * OBJ.cnt.per;
export function upgradeCounter(s, i) {
  const c = cntCost(s, i);
  if (c == null || !spend(s, c)) return false;
  s.objLvl = s.objLvl || {};
  s.objLvl.cnt = s.objLvl.cnt || [];
  s.objLvl.cnt[i] = cntLvl(s, i) + 1;
  bus.emit('objLvl', 'cnt', i);
  return true;
}
// tafelmodel per tafel (index in TABLE_MODELS van world/tables.js; prijzen hier om kringen te vermijden)
export const TABLE_MODEL_STATS = [
  { cost: 0, sit: 0, tip: 0 },
  { cost: 40, sit: 0.2, tip: 0.15 },
  { cost: 70, sit: 0.35, tip: 0.1 },
  { cost: 160, sit: 0.4, tip: 0.35 },
];
export const tableModel = (s, i) => Math.min(TABLE_MODEL_STATS.length - 1, s.objLvl?.table?.[i] || 0);
export const tableStats = (s, i) => TABLE_MODEL_STATS[tableModel(s, i)];
export const tableModelCost = (m) => Math.round(TABLE_MODEL_STATS[m].cost * CONFIG.mult * 100) / 100;
export function setTableModel(s, i, m) {
  if (m === tableModel(s, i)) return true;
  if (!spend(s, tableModelCost(m))) return false;
  s.objLvl = s.objLvl || {};
  s.objLvl.table = s.objLvl.table || {};
  s.objLvl.table[i] = m;
  bus.emit('objLvl', 'table', i);
  return true;
}
// oude namen (niveau = model)
export const tableTier = tableModel;
