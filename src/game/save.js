// Opslaan in localStorage, met versienummer en migratie.
// Opbouw: { v, current, G: globale staat, locs: { locatieId: locatiestaat } }
import { CONFIG } from '../config.js';
import { createGlobal, createLocState } from './economy.js';
import { locationById } from './locations.js';

const num = (x) => (Number.isFinite(+x) ? +x : 0);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});

export function createRoot() {
  return { v: CONFIG.saveVersion, current: 'dorpsplein', G: createGlobal(), locs: {}, savedAt: Date.now() };
}

let freshStart = false;
/** Was er een oude save die we niet meer gebruiken? (voor de melding "Nieuwe versie") */
export const wasReset = () => freshStart;
export function loadSave() {
  try {
    const raw = localStorage.getItem(CONFIG.save.key);
    if (!raw) return null;
    const d = JSON.parse(raw);
    // v7: nieuw ontwerp, iedereen begint opnieuw (oude saves worden niet omgezet)
    if (d && typeof d.v === 'number' && d.v < 7) {
      freshStart = true;
      localStorage.removeItem(CONFIG.save.key);
      return null;
    }
    return migrate(d);
  } catch {
    return null;
  }
}

export function writeSave(root) {
  try {
    root.savedAt = Date.now();
    const json = JSON.stringify(root);
    localStorage.setItem(CONFIG.save.key, json);
    autoBackup(json);
    cloudHook?.(json);
  } catch {
    /* opslag niet beschikbaar (privévenster) — spel werkt gewoon door */
  }
}

/* ---------- voortgang bewaren en overzetten ---------- */
let cloudHook = null;
/** Cloud-save (indien aangezet) krijgt elke opslag mee. */
export const setCloudHook = (fn) => (cloudHook = fn);
const BAK = () => CONFIG.save.key + '.backup';
/** Automatische back-up: één keer per uur een kopie, de laatste 3 blijven bewaard. */
function autoBackup(json) {
  try {
    const list = JSON.parse(localStorage.getItem(BAK()) || '[]');
    if (list.length && Date.now() - list[0].at < 3600e3) return;
    list.unshift({ at: Date.now(), data: json });
    localStorage.setItem(BAK(), JSON.stringify(list.slice(0, 3)));
  } catch {
    /* vol of niet beschikbaar: geen back-up */
  }
}
export function listBackups() {
  try {
    return JSON.parse(localStorage.getItem(BAK()) || '[]').map((b) => ({ at: b.at }));
  } catch {
    return [];
  }
}
export function restoreBackup(i) {
  try {
    const b = JSON.parse(localStorage.getItem(BAK()) || '[]')[i];
    if (!b) return false;
    localStorage.setItem(CONFIG.save.key, b.data);
    return true;
  } catch {
    return false;
  }
}
const PREFIX = 'SCOOP1-';
function crc(str) {
  let c = 0;
  for (let i = 0; i < str.length; i++) c = (c * 31 + str.charCodeAt(i)) >>> 0;
  return c.toString(36);
}
/** De hele voortgang als één code (tekst), om over te zetten naar een ander toestel of als reservekopie. */
export function exportCode(root) {
  const json = JSON.stringify(root);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return PREFIX + crc(b64) + '-' + b64;
}
/** Code terugzetten. Geeft { ok, error } terug; bij ok staat de voortgang klaar en moet de pagina herladen. */
export function importCode(code) {
  try {
    const c = String(code || '').trim().replace(/\s+/g, '');
    if (!c.startsWith(PREFIX)) return { ok: false, error: 'format' };
    const rest = c.slice(PREFIX.length);
    const dash = rest.indexOf('-');
    const sum = rest.slice(0, dash),
      b64 = rest.slice(dash + 1);
    if (crc(b64) !== sum) return { ok: false, error: 'damaged' };
    const root = JSON.parse(decodeURIComponent(escape(atob(b64))));
    if (!root || typeof root !== 'object' || !root.G || !root.locs) return { ok: false, error: 'format' };
    // huidige stand eerst als back-up bewaren
    const cur = localStorage.getItem(CONFIG.save.key);
    if (cur) {
      const list = JSON.parse(localStorage.getItem(BAK()) || '[]');
      list.unshift({ at: Date.now(), data: cur });
      localStorage.setItem(BAK(), JSON.stringify(list.slice(0, 3)));
    }
    localStorage.setItem(CONFIG.save.key, JSON.stringify(root));
    return { ok: true };
  } catch {
    return { ok: false, error: 'damaged' };
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(CONFIG.save.key);
  } catch {
    /* negeren */
  }
}

function migrate(d) {
  if (!d || typeof d.v !== 'number' || d.v > CONFIG.saveVersion) return null;
  if (d.v === 1) {
    d.buildPaid = {};
    if (d.flavors?.aardbei?.unlocked) d.buildPaid.flavor2 = 90;
    if (d.flavors?.pistache?.unlocked) d.buildPaid.flavor3 = 400;
    d.v = 2;
  }
  if (d.v === 2) {
    // v3: globale staat + per locatie. De oude save wordt het Dorpsplein.
    const bp = { ...obj(d.buildPaid) };
    if (bp.aardbei) (bp.flavor2 = bp.aardbei), delete bp.aardbei;
    if (bp.pistache) (bp.flavor3 = bp.pistache), delete bp.pistache;
    const G = { ...createGlobal(), muted: !!d.muted, tutorial: num(d.tutorial) };
    d = { v: 3, current: 'dorpsplein', G, locs: { dorpsplein: { ...d, buildPaid: bp } }, savedAt: num(d.savedAt) || Date.now() };
  }
  if (d.v === 3) d.v = 4; // v4: inrichting (velden krijgen standaardwaarden bij het opschonen)
  // v5: compleet pand met nieuwe indeling: posities van toonbanken, vitrines en tafels terug naar de standaard
  if (d.v === 4) {
    for (const loc of Object.values(d.locs || {})) {
      if (!loc || typeof loc !== 'object') continue;
      loc.floorPos = {};
      loc.tablePos = {};
      loc.expansion = [];
    }
    d.v = 5;
  }
  // v6: toonbanklijn en kleinere startzaak (opslag links); wie al 3 smaken of 2 kassa's had, krijgt de grote zaak
  if (d.v === 5) {
    for (const loc of Object.values(d.locs || {})) {
      if (!loc || typeof loc !== 'object') continue;
      loc.floorPos = {};
      loc.tablePos = {};
      const fl = Object.values(loc.flavors || {}).filter((f) => f && f.unlocked).length;
      if (fl >= 3 || (loc.counters || 1) >= 2) loc.buildPaid = { ...(loc.buildPaid || {}), verbouw: 1e9 };
    }
    d.v = 6;
  }
  // opschonen
  const root = { v: CONFIG.saveVersion, current: typeof d.current === 'string' ? d.current : 'dorpsplein', locs: {}, savedAt: num(d.savedAt) || Date.now() };
  root.G = { ...createGlobal(), ...obj(d.G) };
  root.G.unlocked = Array.isArray(root.G.unlocked) && root.G.unlocked.length ? root.G.unlocked : ['dorpsplein'];
  for (const k of ['starsFrom', 'starShop', 'completed', 'ingredients', 'recipes', 'events']) root.G[k] = obj(root.G[k]);
  root.G.cosmetics = { owned: obj(d.G?.cosmetics?.owned), equipped: obj(d.G?.cosmetics?.equipped) };
  // v4: inrichting. Bestaande spelers krijgen hetzelfde startdecor als nieuwe spelers.
  root.G.inventory = d.G?.inventory ? obj(d.G.inventory) : { ...createGlobal().inventory };
  for (const [id, loc] of Object.entries(obj(d.locs))) root.locs[id] = loc && loc.replayOf !== undefined ? { replayOf: num(loc.replayOf) } : cleanLoc(loc);
  // bedragen werden realistischer (dec 2026): oude saves omrekenen naar de nieuwe schaal
  if (!root.G.moneyV) {
    const OLD = { dorpsplein: 1, strand: 8, gracht: 60, pretpark: 450, berg: 3400, fabriek: 26000, maan: 200000 };
    for (const [id, s] of Object.entries(root.locs)) {
      const loc = locationById(id);
      const k = loc ? (CONFIG.moneyScale * loc.mult) / (OLD[id] ?? loc.mult) : CONFIG.moneyScale;
      if (s.replayOf !== undefined) s.replayOf *= k;
      else {
        for (const f of ['money', 'earned', 'earnedTotal', 'incomeRate']) s[f] *= k;
        s.counterCash = s.counterCash.map((x) => x * k);
        s.tableTips = s.tableTips.map((x) => x * k);
        for (const b of Object.keys(s.buildPaid)) s.buildPaid[b] = Math.round(s.buildPaid[b] * k * 100) / 100;
      }
    }
    root.G.moneyV = 1;
  }
  return root;
}

/** Zet een opgeslagen locatiestaat netjes om (onbekende velden vallen weg, getallen worden gecontroleerd). */
export function cleanLoc(d) {
  const s = createLocState();
  s.money = num(d.money);
  s.earned = num(d.earned);
  s.earnedTotal = num(d.earnedTotal) || s.earned;
  s.served = num(d.served);
  s.servedBy = obj(d.servedBy);
  // smaken: op volgorde (vitrine 1..3), zodat ids per locatie mogen verschillen
  const savedFlavors = Array.isArray(d._flavorList) ? d._flavorList : Object.values(obj(d.flavors));
  // wordt in hydrate() op volgorde aan de smaken van de locatie gekoppeld
  s._flavorList = savedFlavors.map((f) => {
    const level = clamp(Math.floor(num(f?.level)) || 1, 1, CONFIG.vitrine.maxLevel);
    // oude saves (vóór bakken/recept): het oude niveau omzetten zodat niemand er op achteruit gaat
    const old = f && f.recipe == null;
    // oude prijs op dat niveau (+7% per niveau, ×1,5 per mijlpaal) → het recept met ongeveer dezelfde prijs
    const oldMult = (1 + 0.07 * (level - 1)) * Math.pow(1.5, CONFIG.vitrine.milestones.filter((m) => level >= m).length);
    const fromOld = 1 + Math.round(Math.log(oldMult) / Math.log(CONFIG.vitrine.recipeMult));
    const recipe = clamp(Math.floor(num(f?.recipe)) || (old ? fromOld : 1), 1, CONFIG.vitrine.recipeMax);
    const tubs = clamp(Math.floor(num(f?.tubs)) || (old ? 1 + Math.floor(level / 20) : 1), 1, CONFIG.vitrine.tubsMax);
    return { unlocked: !!f?.unlocked, level, recipe, tubs };
  });
  s.workers = clamp(Math.floor(num(d.workers)), 0, CONFIG.staff.maxWorkers);
  s.staffUpg = { speed: clamp(num(d.staffUpg?.speed), 0, 10), capacity: clamp(num(d.staffUpg?.capacity), 0, 10) };
  s.managerLvl = clamp(Math.floor(num(d.managerLvl)), 0, CONFIG.manager.capHours.length);
  if (Array.isArray(d.counterCash)) s.counterCash = s.counterCash.map((_, i) => num(d.counterCash[i]));
  s.buildPaid = {};
  for (const [k, v] of Object.entries(obj(d.buildPaid))) s.buildPaid[k] = Math.max(0, num(v));
  if (Array.isArray(d.dirty)) s.dirty = s.dirty.map((_, i) => !!d.dirty[i]);
  if (Array.isArray(d.tableTips)) s.tableTips = s.tableTips.map((_, i) => num(d.tableTips[i]));
  s.cleaned = num(d.cleaned);
  s.goal = Math.floor(num(d.goal));
  s.goalsClaimed = Math.floor(num(d.goalsClaimed));
  s.rep = clamp(num(d.rep), 0, 100);
  s.incomeRate = Math.max(0, num(d.incomeRate));
  s.stats = obj(d.stats);
  s.marketing = {};
  for (const [k, v] of Object.entries(obj(d.marketing))) s.marketing[k] = clamp(Math.floor(num(v)), 0, 10);
  s.campaigns = obj(d.campaigns);
  s.createdAt = num(d.createdAt) || Date.now();
  s.leftAt = num(d.leftAt);
  s.construction = {};
  for (const [k, v] of Object.entries(obj(d.construction))) if (num(v) > 0) s.construction[k] = num(v);
  // klussen: wie doet wat, en voortgang van vitrine-verbouwingen en ingehuurde ambachtslui
  s.crewJob = {};
  for (const [k, v] of Object.entries(obj(d.crewJob))) if (s.construction[k] && v && typeof v === 'object') s.crewJob[k] = { who: String(v.who || ''), start: num(v.start), delivery: num(v.delivery), build: num(v.build), label: String(v.label || k) };
  s.crew = { hired: obj(d.crew?.hired), bikes: clamp(Math.floor(num(d.crew?.bikes)), 0, 5) };
  s.vitGate = {};
  for (const [k, v] of Object.entries(obj(d.vitGate))) s.vitGate[k] = clamp(Math.floor(num(v)), 0, CONFIG.vitrine.maxLevel);
  s.menu = {};
  for (const [k, v] of Object.entries(obj(d.menu))) s.menu[k] = clamp(Math.floor(num(v)), 0, CONFIG.menu.maxLevel);
  s.rating = clamp(num(d.rating) || CONFIG.rating.start, 1, 5);
  s.ratingParts = { speed: clamp(num(d.ratingParts?.speed) || 0.7, 0, 1), clean: clamp(d.ratingParts?.clean == null ? 1 : num(d.ratingParts.clean), 0, 1) };
  // inrichting
  s.layout = Array.isArray(d.layout) ? d.layout.filter((p) => p && typeof p.item === 'string').map((p, i) => ({ uid: num(p.uid) || i + 1, item: p.item, x: num(p.x), z: num(p.z), rot: num(p.rot) })) : [];
  // vrije plattegrond (bestaande zaken houden hun drie toonbanken)
  s.counters = d.counters == null ? 3 : clamp(Math.floor(num(d.counters)), 1, 3);
  s.floorPos = {};
  for (const k of ['cnt', 'vit']) if (Array.isArray(d.floorPos?.[k])) s.floorPos[k] = d.floorPos[k].map((v) => (Array.isArray(v) ? [num(v[0]), num(v[1]), num(v[2])] : null));
  // leeg pand bij de start (oudere v7-saves zonder deze velden: gewoon open)
  s.opened = d.opened !== false;
  s.firstServedAt = num(d.firstServedAt) || ((num(d.served) || 0) > 0 ? 1 : null);
  s.placed = { vit0: d.placed?.vit0 !== false, cnt0: d.placed?.cnt0 !== false };
  s.doorX = typeof d.doorX === 'number' && isFinite(d.doorX) ? d.doorX : undefined;
  s.tablePos = {};
  for (const [k, v] of Object.entries(obj(d.tablePos))) if (Array.isArray(v)) s.tablePos[k] = [num(v[0]), num(v[1])];
  s.slots = Array.isArray(d.slots) ? d.slots.slice(0, 3) : [];
  s.expansion = Array.isArray(d.expansion) ? d.expansion.map(Boolean) : [];
  s.wallItems = Array.isArray(d.wallItems) ? d.wallItems.filter((o) => o && typeof o.item === 'string' && ['back', 'left', 'right'].includes(o.wall)).map((o) => ({ uid: String(o.uid), item: o.item, wall: o.wall, t: num(o.t) })) : [{ uid: 'w1', item: 'lijst', wall: 'left', t: -2.2 }, { uid: 'w2', item: 'lijst', wall: 'left', t: -0.6 }, { uid: 'w3', item: 'klok', wall: 'back', t: 4.6 }, { uid: 'w4', item: 'wandlamp', wall: 'right', t: -1.6 }];
  {
    const w = obj(d.weekly);
    s.weekly = typeof w.key === 'string' ? { key: w.key, id: String(w.id || ''), served: Math.max(0, Math.floor(num(w.served))), claimed: Array.isArray(w.claimed) ? w.claimed.filter((i) => [0, 1, 2].includes(i)) : [] } : null;
  }
  s.terrace = {};
  for (const [k, v] of Object.entries(obj(d.terrace))) if (['canopy', 'heat', 'lights', 'planters'].includes(k)) s.terrace[k] = clamp(Math.floor(num(v)), 0, 3);
  s.long = obj(d.long);
  s.objLvl = { cnt: Array.isArray(d.objLvl?.cnt) ? d.objLvl.cnt.map((v) => clamp(Math.floor(num(v)) || 1, 1, 5)) : [], table: {} };
  for (const [k, v] of Object.entries(obj(d.objLvl?.table))) s.objLvl.table[k] = clamp(Math.floor(num(v)), 0, 3);
  s.ground = {};
  for (const [k, v] of Object.entries(obj(d.ground))) if (/^-?\d+,-?\d+$/.test(k) && typeof v === 'string') s.ground[k] = v;
  s.removed = {};
  for (const [k, v] of Object.entries(obj(d.removed))) if (v) s.removed[k] = true;
  s.staff = Array.isArray(d.staff) ? d.staff.map((x) => (x && typeof x === 'object' ? { name: String(x.name || '').slice(0, 16), trait: String(x.trait || 'snel'), lvl: clamp(Math.floor(num(x.lvl)) || 1, 1, 5), xp: Math.max(0, num(x.xp)) } : null)) : [];
  s.candidates = null;
  s.creationMenu = Array.isArray(d.creationMenu) ? d.creationMenu.filter((k) => typeof k === 'string').slice(0, 3) : [];
  s.ownerUpg = {};
  for (const [k, v] of Object.entries(obj(d.ownerUpg))) s.ownerUpg[k] = clamp(Math.floor(num(v)), 0, 20);
  s.got = obj(d.got);
  s.roles = Array.isArray(d.roles) ? d.roles.slice(0, CONFIG.staff.maxWorkers).map((r) => (typeof r === 'string' ? r : 'all')) : [];
  return s;
}

/**
 * Koppelt de locatiestaat aan de huidige locatie (na applyLocation) en aan de globale staat.
 * Geeft het `state`-object terug waar de rest van het spel mee werkt.
 */
export function hydrate(root) {
  const id = root.current;
  let s = root.locs[id];
  if (!s || s.replayOf !== undefined) {
    // nieuwe (of opnieuw gestarte) locatie: met startbonussen uit de sterrenwinkel
    const carry = s?.replayOf || 0;
    s = root.locs[id] = createLocState();
    s.earnedTotal = carry;
    const lvl = (k) => root.G.starShop?.[k] || 0;
    s.money = lvl('startcash') * 100 * CONFIG.mult;
    if (lvl('startworker')) {
      const staff = CONFIG.builds.find((b) => b.id === 'staff');
      const t1 = CONFIG.builds.find((b) => b.id === 'tafel1');
      if (staff && t1) {
        s.buildPaid.tafel1 = t1.cost;
        s.buildPaid.staff = staff.cost;
        s.workers = 1;
      }
    }
  }
  // smaken koppelen op volgorde
  if (s._flavorList) {
    const list = s._flavorList;
    s.flavors = {};
    CONFIG.flavors.forEach((f, i) => (s.flavors[f.id] = list[i] ? { ...list[i] } : { unlocked: i === 0, level: 1 }));
    delete s._flavorList;
  }
  CONFIG.flavors.forEach((f, i) => (s.flavors[f.id] ??= { unlocked: i === 0, level: 1 }));
  // gebouwde smaken zijn altijd ontgrendeld
  s.construction = s.construction || {};
  for (const b of CONFIG.builds) if (b.kind === 'flavor' && (s.buildPaid[b.id] || 0) >= b.cost && !s.construction[b.id]) s.flavors[b.flavor].unlocked = true;
  if ((s.buildPaid.office || 0) >= (CONFIG.builds.find((b) => b.id === 'office')?.cost ?? Infinity) && !s.construction.office && !s.managerLvl) s.managerLvl = 1;

  const hidden = (k, v) => Object.defineProperty(s, k, { value: v, enumerable: false, configurable: true, writable: true });
  hidden('G', root.G);
  hidden('root', root);
  // oude code leest nog state.muted / state.tutorial: doorverwijzen naar globaal
  Object.defineProperty(s, 'muted', { get: () => root.G.muted, set: (v) => (root.G.muted = v), enumerable: false, configurable: true });
  Object.defineProperty(s, 'tutorial', { get: () => root.G.tutorial, set: (v) => (root.G.tutorial = v), enumerable: false, configurable: true });
  return s;
}
