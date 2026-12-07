// Cosmetica (C2): alleen uiterlijk, geen voordeel. Te kopen met Sprinkels (verdiend in het spel) of via events.
export const COSMETICS = [
  { id: 'hat.chef', slot: 'hat', hat: 'chef', price: 0 },
  { id: 'hat.waffle', slot: 'hat', hat: 'waffle', price: 10 },
  { id: 'hat.sun', slot: 'hat', hat: 'sunhat', price: 15 },
  { id: 'hat.cap', slot: 'hat', hat: 'cap', color: 0x8ee3d0, price: 8 },
  { id: 'hat.crown', slot: 'hat', hat: 'crown', event: 'koningsdag' },
  { id: 'hat.witch', slot: 'hat', hat: 'witch', event: 'halloween' },
  { id: 'hat.santa', slot: 'hat', hat: 'santa', event: 'winter' },
  { id: 'staff.aardbei', slot: 'staff', color: 0xff8fb1, price: 0 },
  { id: 'staff.mint', slot: 'staff', color: 0x8ee3d0, price: 6 },
  { id: 'staff.mango', slot: 'staff', color: 0xffc857, price: 6 },
  { id: 'staff.bosbes', slot: 'staff', color: 0x9c8fe0, price: 8 },
  { id: 'awning.aardbei', slot: 'awning', color: 0xff8fb1, price: 0 },
  { id: 'awning.mint', slot: 'awning', color: 0x6fd6b8, price: 12 },
  { id: 'awning.mango', slot: 'awning', color: 0xffc857, price: 12 },
  { id: 'awning.bosbes', slot: 'awning', color: 0x9c8fe0, price: 15 },
  { id: 'awning.choco', slot: 'awning', color: 0x8b5a3c, price: 20 },
];
export const cosmetic = (id) => COSMETICS.find((c) => c.id === id);
export const owns = (G, id) => cosmetic(id)?.price === 0 || !!G.cosmetics.owned[id];
export const equipped = (G, slot) => cosmetic(G.cosmetics.equipped[slot]) ?? COSMETICS.find((c) => c.slot === slot && c.price === 0);
export function buyCosmetic(G, id) {
  const c = cosmetic(id);
  if (!c || owns(G, id) || c.price == null || G.sprinkles < c.price) return false;
  G.sprinkles -= c.price;
  G.cosmetics.owned[id] = true;
  G.cosmetics.equipped[c.slot] = id;
  return true;
}
export function equip(G, id) {
  const c = cosmetic(id);
  if (!c || !owns(G, id)) return false;
  G.cosmetics.equipped[c.slot] = id;
  return true;
}
