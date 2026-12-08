// Cosmetica (C2): alleen uiterlijk, geen voordeel. Te kopen met Sprinkels (verdiend in het spel) of via events.
export const COSMETICS = [
  { id: 'hat.chef', slot: 'hat', hat: 'chef', price: 0 },
  { id: 'hat.waffle', slot: 'hat', hat: 'waffle', price: 10 },
  { id: 'hat.sun', slot: 'hat', hat: 'sunhat', price: 15 },
  { id: 'hat.cap', slot: 'hat', hat: 'cap', color: 0x7f9f8c, price: 8 },
  { id: 'hat.crown', slot: 'hat', hat: 'crown', event: 'koningsdag' },
  { id: 'hat.witch', slot: 'hat', hat: 'witch', event: 'halloween' },
  { id: 'hat.santa', slot: 'hat', hat: 'santa', event: 'winter' },
  { id: 'staff.aardbei', slot: 'staff', color: 0xc4705a, price: 0 },
  { id: 'staff.mint', slot: 'staff', color: 0x7f9f8c, price: 6 },
  { id: 'staff.mango', slot: 'staff', color: 0xc99a42, price: 6 },
  { id: 'staff.bosbes', slot: 'staff', color: 0x7d6b8f, price: 8 },
  { id: 'awning.aardbei', slot: 'awning', color: 0xc4705a, price: 0 },
  { id: 'awning.mint', slot: 'awning', color: 0x7f9f8c, price: 12 },
  { id: 'awning.mango', slot: 'awning', color: 0xc99a42, price: 12 },
  { id: 'awning.bosbes', slot: 'awning', color: 0x7d6b8f, price: 15 },
  { id: 'awning.choco', slot: 'awning', color: 0x6b4a36, price: 20 },
  // exclusief: startpakket en IJspas
  { id: 'awning.nacht', slot: 'awning', color: 0x2f3e55, source: 'starter' },
  { id: 'hat.tophat', slot: 'hat', hat: 'tophat', source: 'pass' },
  { id: 'hat.beret', slot: 'hat', hat: 'beret', source: 'pass' },
  { id: 'staff.nacht', slot: 'staff', color: 0x2f3e55, source: 'pass' },
  { id: 'awning.salie', slot: 'awning', color: 0x5d6b52, source: 'pass' },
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
