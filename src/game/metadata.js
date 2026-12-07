// Data voor de meta-lagen: sterrenwinkel (prestige), ingrediënten en recepten (smakenlab).

/** Permanente upgrades, betaald met Gouden Sterren. cost(l) = prijs van niveau l → l+1. */
export const STAR_SHOP = [
  { id: 'profit', max: 25, cost: (l) => 2 + l * 2, per: 0.1 }, // +10% winst
  { id: 'customers', max: 10, cost: (l) => 3 + l * 3, per: 0.08 }, // +8% klanten
  { id: 'walk', max: 10, cost: (l) => 2 + l * 2, per: 0.06 }, // +6% loopsnelheid
  { id: 'scoop', max: 10, cost: (l) => 3 + l * 2, per: 0.06 }, // +6% schepsnelheid
  { id: 'offline', max: 6, cost: (l) => 4 + l * 4, per: 1 }, // +1 uur offline
  { id: 'startcash', max: 5, cost: (l) => 3 + l * 3, per: 100 }, // start met € 100 × niveau (× locatie)
  { id: 'startworker', max: 1, cost: () => 8, per: 1 }, // start met een gratis medewerker
];

/** Ingrediënten voor het smakenlab. Je verdient ze met doelen, dagbeloningen, events en de ijscokar. */
export const INGREDIENTS = [
  { id: 'kers', color: '#E8465F' },
  { id: 'slagroom', color: '#FFFFFF' },
  { id: 'hagelslag', color: '#B39DDB' },
  { id: 'karamel', color: '#E8A33D' },
  { id: 'nootjes', color: '#B07A4E' },
  { id: 'chocosaus', color: '#7A4A30' },
  { id: 'munt', color: '#6FCF97' },
  { id: 'honing', color: '#FFC857' },
  { id: 'wafeltje', color: '#E9A955' },
];

/** Recepten: vaste combinaties (eerlijk, geen toeval). Elk recept geeft een kleine permanente bonus
 *  en verschijnt als topping in je vitrines. */
export const RECIPES = [
  { id: 'kersenkroon', needs: { kers: 1, slagroom: 1 }, bonus: { price: 0.05 }, topping: 'cherry' },
  { id: 'regenboog', needs: { hagelslag: 2, slagroom: 1 }, bonus: { customers: 0.06 }, topping: 'sprinkles' },
  { id: 'muntfris', needs: { munt: 1, chocosaus: 1 }, bonus: { scoop: 0.08 }, topping: 'mint' },
  { id: 'notenkraker', needs: { nootjes: 1, karamel: 1, honing: 1 }, bonus: { price: 0.08 }, topping: 'nuts' },
  { id: 'wafelwonder', needs: { wafeltje: 1, karamel: 1, slagroom: 1 }, bonus: { tip: 0.15 }, topping: 'wafer' },
  { id: 'honingdroom', needs: { honing: 2, slagroom: 1, nootjes: 1 }, bonus: { offline: 0.1 }, topping: 'honey' },
  { id: 'chocobom', needs: { chocosaus: 2, hagelslag: 1 }, bonus: { price: 0.08 }, topping: 'choco' },
  { id: 'zomerkus', needs: { kers: 1, munt: 1, honing: 1 }, bonus: { customers: 0.08 }, topping: 'cherry' },
  { id: 'karamelkrak', needs: { karamel: 2, nootjes: 1, wafeltje: 1 }, bonus: { price: 0.12 }, topping: 'caramel' },
  {
    id: 'bollesfavoriet',
    needs: { kers: 1, slagroom: 1, hagelslag: 1, wafeltje: 1, chocosaus: 1 },
    bonus: { price: 0.1, customers: 0.1 },
    topping: 'cherry',
  },
];
