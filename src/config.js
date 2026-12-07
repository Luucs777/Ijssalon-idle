// Alle balansgetallen op één plek. Pas hier aan om het spel sneller/trager te maken.
export const CONFIG = {
  saveVersion: 1,
  save: { key: 'ijssalon-idle-save', intervalSec: 5 },

  startMoney: 0,
  counterSpots: 3, // aantal plekken aan de toonbank waar klanten bestellen

  // De drie smaken van de eerste zaak (Dorpsplein). Volgorde = vitrine links → rechts.
  flavors: [
    { id: 'vanille', color: 0xfff1c9, basePrice: 4, unlockCost: 0, upgradeBase: 20 },
    { id: 'aardbei', color: 0xff8fb1, basePrice: 7, unlockCost: 90, upgradeBase: 45 },
    { id: 'pistache', color: 0xa8d5a2, basePrice: 12, unlockCost: 400, upgradeBase: 140 },
  ],

  vitrine: {
    maxLevel: 10,
    upgradeGrowth: 1.62, // kosten × dit per niveau
    pricePerLevel: 0.35, // +35% prijs per niveau
    scoopTime: 1.5, // seconden scheppen op niveau 1
    scoopTimeFactor: 0.9, // × dit per niveau (sneller)
  },

  staff: {
    hireCosts: [50, 300], // prijs van medewerker 1 en 2
    walkSpeed: 2.4,
    ownerWalkSpeed: 3.1,
    handOverTime: 0.35,
    ownerQueueMax: 3, // hoeveel tikken de eigenaar vooruit onthoudt
  },

  // De eigenaar helpt ook zelf, maar zelf tikken loont: haast + fooi.
  tap: {
    boostSeconds: 4, // zo lang duurt de haast na een tik
    boostWalk: 1.7, // × loopsnelheid tijdens haast
    boostScoop: 2.2, // × schepsnelheid tijdens haast
    tip: 0.5, // +50% fooi op bestellingen waar jij op tikte
  },

  customers: {
    spawnMin: 2.4,
    spawnMax: 4.6,
    popularityPerFlavor: 0.3, // elke extra smaak = 30% meer klanten
    walkSpeed: 1.7,
    sitChance: 0.55,
    sitTimeMin: 6,
    sitTimeMax: 11,
  },
};
