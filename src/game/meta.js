// Meta-laag: locaties reizen, prestige (Gouden Sterren) en de sterrenwinkel (B1 + B2).
import { bus } from '../bus.js';
import { LOCATIONS, locationById, locationIndex } from './locations.js';
import { STAR_SHOP } from './metadata.js';

/** Gouden Sterren die een locatie in totaal waard is (groeit met de wortel van wat je er verdiende). */
export function starsDeserved(locId, s) {
  const loc = locationById(locId);
  if (!loc || !s) return 0;
  return Math.floor(4 * Math.sqrt((s.earnedTotal || 0) / (1000 * loc.mult)));
}

export function starsAvailable(root, locId) {
  return Math.max(0, starsDeserved(locId, root.locs[locId]) - (root.G.starsFrom[locId] || 0));
}

export function claimStars(root, locId) {
  const n = starsAvailable(root, locId);
  if (n > 0) {
    root.G.stars += n;
    root.G.starsFrom[locId] = (root.G.starsFrom[locId] || 0) + n;
  }
  return n;
}

export const isUnlocked = (root, id) => root.G.unlocked.includes(id);

/** Reizen: sterren van de huidige zaak innen en naar de andere locatie gaan (pagina laadt opnieuw). */
export function travel(root, id) {
  if (!isUnlocked(root, id) || id === root.current) return 0;
  const n = claimStars(root, root.current);
  root.current = id;
  return n;
}

/** Een locatie opnieuw beginnen (voor meer sterren). earnedTotal blijft bewaard. */
export function replay(root, id) {
  const n = claimStars(root, id);
  const keep = root.locs[id];
  root.locs[id] = { replayOf: keep?.earnedTotal || 0 };
  root.current = id;
  return n;
}

/** Volgende locatie vrijspelen als alle doelen gehaald zijn. */
export function onLocationComplete(root, id) {
  root.G.completed[id] = true;
  const next = LOCATIONS[locationIndex(id) + 1];
  if (next && !isUnlocked(root, next.id)) {
    root.G.unlocked.push(next.id);
    bus.emit('locationUnlocked', next.id);
  }
}

/* ---- sterrenwinkel ---- */
export const starItem = (id) => STAR_SHOP.find((x) => x.id === id);
export const starLvl = (G, id) => G.starShop[id] || 0;
export const starCost = (G, id) => {
  const it = starItem(id);
  const l = starLvl(G, id);
  return l >= it.max ? null : it.cost(l);
};
export function buyStar(G, id) {
  const c = starCost(G, id);
  if (c == null || G.stars < c) return false;
  G.stars -= c;
  G.starShop[id] = starLvl(G, id) + 1;
  bus.emit('starShop', id);
  return true;
}
