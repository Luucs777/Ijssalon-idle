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
  // verf en kleuren voor je zaak
  { id: 'wall.munt', slot: 'wall', color: 0xbfe8dc, price: 0 },
  { id: 'wall.room', slot: 'wall', color: 0xf1e4d0, price: 6 },
  { id: 'wall.salie', slot: 'wall', color: 0x9fb59a, price: 10 },
  { id: 'wall.terra', slot: 'wall', color: 0xd9a38a, price: 10 },
  { id: 'wall.blauw', slot: 'wall', color: 0xa9c3d6, price: 12 },
  { id: 'wall.donker', slot: 'wall', color: 0x3e4a48, price: 15 },
  { id: 'floor.eiken', slot: 'floor', color: 0xe7c193, price: 0 },
  { id: 'floor.licht', slot: 'floor', color: 0xf0ddbd, price: 8 },
  { id: 'floor.walnoot', slot: 'floor', color: 0xa5714a, price: 10 },
  { id: 'floor.beton', slot: 'floor', color: 0xb8b2aa, price: 10 },
  { id: 'sign.aardbei', slot: 'sign', color: 0xc4705a, price: 0 },
  { id: 'sign.groen', slot: 'sign', color: 0x4f6b5a, price: 10 },
  { id: 'sign.navy', slot: 'sign', color: 0x2f3e55, price: 12 },
  { id: 'sign.goud', slot: 'sign', color: 0xc9973b, price: 15 },
  // gevel van je pand (borstwering, pilaren en gevelbalk)
  { id: 'gevel.baksteen', slot: 'gevel', color: 0x9c5a43, price: 0 },
  { id: 'gevel.wit', slot: 'gevel', color: 0xece5d8, price: 12 },
  { id: 'gevel.groen', slot: 'gevel', color: 0x4f6b5a, price: 15 },
  { id: 'gevel.blauw', slot: 'gevel', color: 0x52677f, price: 15 },
  { id: 'gevel.zwart', slot: 'gevel', color: 0x2e2e33, price: 20 },
  { id: 'gevel.roze', slot: 'gevel', color: 0xd9a0a6, price: 20 },
  // luifelpatroon
  { id: 'pattern.strepen', slot: 'pattern', price: 0 },
  { id: 'pattern.effen', slot: 'pattern', price: 8 },
  { id: 'pattern.breed', slot: 'pattern', price: 10 },
  // de winkelkat aankleden
  { id: 'pet.geen', slot: 'pet', acc: null, price: 0 },
  { id: 'pet.strik', slot: 'pet', acc: 'strik', price: 6 },
  { id: 'pet.sjaal', slot: 'pet', acc: 'sjaal', price: 8 },
  { id: 'pet.kroon', slot: 'pet', acc: 'kroon', price: 15 },
  // meer hoofddeksels
  { id: 'hat.bandana', slot: 'hat', hat: 'bandana', color: 0xc4705a, price: 6 },
  { id: 'hat.beanie', slot: 'hat', hat: 'beanie', color: 0x7d6b8f, price: 8 },
  { id: 'hat.bucket', slot: 'hat', hat: 'bucket', color: 0xc99a42, price: 10 },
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
  if (G.brand?.colors) delete G.brand.colors[c.slot];
  G.cosmetics.equipped[c.slot] = id;
  return true;
}
export function equip(G, id) {
  const c = cosmetic(id);
  if (!c || !owns(G, id)) return false;
  if (G.brand?.colors) delete G.brand.colors[c.slot]; // gekozen cosmetica gaat voor de eigen kleur
  G.cosmetics.equipped[c.slot] = id;
  return true;
}

/** Kleur van je zaak: eigen kleur uit het startscherm, anders de gekozen cosmetica. */
export const brandColor = (G, slot) => G.brand?.colors?.[slot] ?? equipped(G, slot)?.color;
