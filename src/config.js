// Alle balansgetallen op één plek. Pas hier aan om het spel sneller/trager te maken.
// Bedragen in de sjablonen gelden voor de eerste locatie; elke volgende locatie vermenigvuldigt ze met `mult`.

export const CONFIG = {
  moneyScale: 0.4, // schaal van alle bedragen (prijzen, kosten, beloningen)
  saveVersion: 7,
  save: { key: (typeof window !== 'undefined' && window.__SAVE_KEY__) || 'ijssalon-idle-save', intervalSec: 5 },

  startMoney: 0,
  counterSpots: 3, // aantal plekken aan de toonbank waar klanten bestellen

  // Wordt per locatie ingevuld door applyLocation(): de drie smaken (vitrine links → rechts).
  flavors: [],
  // Wordt per locatie ingevuld door applyLocation(): de bouwplekken met prijzen.
  builds: [],
  loc: null,

  /* ---------------- vitrines (A4) ---------------- */
  vitrine: {
    maxLevel: 100,
    upgradeGrowth: 1.16, // kosten × dit per niveau (sneller dan de opbrengst: geleidelijk trager, geen muur)
    upgradeBase: [20, 45, 140], // kosten niveau 1→2 per vitrine
    // Drie soorten upgrades per vitrine:
    //  - niveau = schepsnelheid (sneller scheppen; bij mijlpalen een flinke extra sprong)
    //  - bakken = aantal smaken in de vitrine (meer keuze: meer klanten, vaker een dubbele bol)
    //  - recept = de ijsprijs (weinig, grote, dure stappen; elke stap vraagt eerst 10 niveaus schepsnelheid)
    milestones: [10, 25, 50, 75, 100], // bij elk: verbouwing + extra snelheid, vitrine wordt mooier
    scoopTime: 1.5, // seconden scheppen op niveau 1
    scoopTimeFactor: 0.99, // × dit per niveau (sneller)
    milestoneSpeed: 0.92, // × scheptijd per bereikte mijlpaal
    minScoopTime: 0.35,
    tubsMax: 6,
    tubCost: 6, // × upgradeBase voor de 2e bak
    tubGrowth: 3.2,
    tubCustomers: 0.05, // +5% klanten per extra bak (alle vitrines samen)
    tubDouble: 0.05, // +5% kans op een dubbele bol per extra bak van die smaak
    recipeMax: 13,
    recipeMult: 1.4, // prijs × dit per receptstap
    recipeCost: 8, // × upgradeBase voor recept 2
    recipeGrowth: 2.2,
    recipeNeed: 5, // recept r+1 vraagt schepniveau ≥ r × dit
  },

  /* ---------------- personeel (A3) ---------------- */
  staff: {
    walkSpeed: 2.4,
    ownerWalkSpeed: 3.1,
    handOverTime: 0.3,
    ownerQueueMax: 3,
    maxWorkers: 4,
    hireCosts: [80, 700, 3500, 15000], // prijs medewerker 1..4 (× mult)
    // upgrades in de personeelsruimte: [kosten per niveau (× mult)], effect per niveau
    // taken: 'all' = iedereen doet alles; of vaste taken met een voordeel
    roles: {
      all: {},
      scoop: { scoopMult: 1.4 }, // schept sneller, zet hoorntjes klaar op de toonbank
      serve: { walkMult: 1.3 }, // brengt klaargezette ijsjes, ruimt tafels af
      cash: { upsell: 0.12 }, // achter de kassa: geld gaat meteen in je kas, +12% per verkoop
    },
    upgrades: {
      speed: { costs: [80, 300, 1100, 4000, 15000, 80000, 400000, 2000000], perLevel: 0.03, scoopPerLevel: 0.18 }, // vlotter werken: +18% scheppen/afrekenen, lopen maar heel licht sneller
      capacity: { costs: [150, 700, 3500, 18000, 150000, 1200000], perLevel: 1 }, // +1 hoorntje dragen (jij en personeel)
    },
    workerCapacity: 1, // medewerkers dragen standaard 1 hoorntje
  },

  /* ---------------- manager & offline (A5) ---------------- */
  manager: {
    // niveau 1 = bij het bouwen van het kantoor
    capHours: [5, 6, 8, 10, 12],
    efficiency: [0.75, 0.8, 0.85, 0.9, 0.95],
    upgradeCosts: [60000, 450000, 4000000, 20000000], // naar niveau 2..5 (× mult)
    minAwaySeconds: 60,
    // zonder kantoor verdien je ook een beetje als je weg bent
    baseHours: 4,
    baseEfficiency: 0.7,
  },

  /* ---------------- zelf tikken ---------------- */
  tap: {
    boostSeconds: 4,
    boostWalk: 1.12, // lopen gaat bij tikken maar een klein beetje sneller; scheppen wel flink
    boostScoop: 2.2,
    tip: 0.5,
  },

  /* ---------------- eigen poppetje (A1) ---------------- */
  player: {
    walkSpeed: 4.0,
    capacity: 3,
    scoopFactor: 1.4,
    tip: 0.3,
    autoAfter: 3,
    scoopRadius: 1.0,
    deliverRadius: 1.05,
    pickupRadius: 1.2,
    cleanRadius: 1.5,
    radius: 0.32,
  },

  /* ---------------- bouwplekken (A2) ---------------- */
  build: { fillSeconds: 1.6, minRate: 8, standStill: 0.25 },

  tables: 10, // 4 op het terras + 6 binnen

  /* ---------------- menukaart (tafelbediening) ---------------- */
  menu: {
    // prijs = gemiddelde ijsprijs × factor; kosten om op de kaart te zetten (× mult × moneyScale)
    items: {
      coupe: { factor: 2.4, prep: 2.6, cost: 60 },
      shake: { factor: 2.0, prep: 2.0, cost: 220, after: 'coupe' },
      wafel: { factor: 3.0, prep: 3.4, cost: 60000, after: 'shake', needs: 'hall' },
      bolbom: { factor: 5.0, prep: 4.5, cost: 6000000, after: 'wafel', needs: 'grandcafe' },
    },
    perLevel: 0.15, // +15% prijs per niveau
    maxLevel: 30,
    upgradeGrowth: 1.45,
    orderChance: 0.55, // kans dat een zittende gast iets van de kaart bestelt (× beoordeling)
    patience: 40,
    grandBonus: 0.25, // grand café: +25% op de kaart
  },

  /* ---------------- beoordeling (sterren van gasten) ---------------- */
  rating: {
    start: 3.2,
    weights: { speed: 0.35, clean: 0.25, choice: 0.2, comfort: 0.2 },
    crowdMin: 0.75, // 1 ster: 75% van de klanten
    crowdMax: 1.5, // 5 sterren: 150%
  },

  customers: {
    spawnMin: 2.4,
    spawnMax: 4.6,
    popularityPerFlavor: 0.3,
    walkSpeed: 1.7,
    sitChance: 0.55,
    sitTimeMin: 6,
    sitTimeMax: 11,
    tableTip: 0.5, // fooi op tafel = 50% van een ijsje
    patience: 32, // seconden wachten aan de toonbank voordat een klant boos weggaat
  },

  // Straat en reclame: voorbijgangers lopen langs; een deel komt ijs halen (aantrekkingskracht)
  street: {
    passerbyEvery: [0.9, 1.8], // seconden tussen voorbijgangers (drukke, levendige straat)
    maxPassersby: 13,
    baseAttraction: 0.2, // 20% komt binnen zonder reclame
    maxAttraction: 0.9,
  },
  marketing: {
    // vaste reclame: niveaus 1..5, kosten per niveau (× mult), extra aantrekking per niveau
    items: {
      board: { costs: [15, 60, 240, 900, 3500], per: 0.05 }, // stoepbord
      balloons: { costs: [120, 450, 1800, 7000, 26000], per: 0.04 }, // ballonnenboog
      promoter: { costs: [400, 1500, 6000, 24000, 90000], per: 0.06 }, // Bolle deelt folders uit
      neon: { costs: [1500, 6000, 24000, 90000, 350000], per: 0.06 }, // lichtreclame
    },
    // campagnes: tijdelijk extra aantrekking (actief spelen)
    campaigns: {
      flyers: { cost: 10, seconds: 60, boost: 0.2, cooldown: 90 },
      social: { cost: 150, seconds: 180, boost: 0.35, cooldown: 300, after: 'balloons' },
      radio: { cost: 2000, seconds: 300, boost: 0.5, cooldown: 600, after: 'neon' },
    },
  },

  // Snel achter elkaar helpen bouwt een combo op: elke stap +10% (max ×2)
  combo: { window: 5, step: 0.1, max: 10 },
  // vrije plattegrond: extra toonbanken (× locatie)
  floor: { counterCost: [35] },
  // perfecte bol (vaardigheidstik) en wekelijkse recensent
  skill: { zone: 0.2, speed: 0.75, timeout: 2.4, streakForSprinkle: 5, reviewSprinkles: 2 },
};

// Sjabloon bouwplekken (posities gelden voor elke locatie)
const BUILD_TEMPLATE = [
  // buildTime in seconden: seconden (eerste minuten) → minuten (eerste uur) → uren (dag 1–7) → 1–2 dagen
  { id: 'board', kind: 'marketing', cost: 15, pos: [2.2, 11.0], size: [1.8, 1.3], buildTime: 20 },
  { id: 'tafel1', kind: 'table', table: 0, cost: 25, pos: [-0.15, 1.3], size: [2.9, 1.9] },
  { id: 'flavor2', kind: 'flavor', flavorIndex: 1, cost: 120, pos: [1.0, -1.0], size: [1.9, 0.85], buildTime: 120 },
  // de opslag links erbij trekken: langere toonbank en meer zitplekken bij het raam
  { id: 'verbouw', kind: 'room', cost: 1500, after: 'flavor2', pos: [-4.0, -0.4], size: [3.0, 1.8], buildTime: 1800 },
  { id: 'staff', kind: 'staffroom', cost: 150, after: 'tafel1', pos: [-8.0, 4.4], size: [2.3, 1.8], buildTime: 300 },
  { id: 'tafel2', kind: 'table', table: 1, cost: 300, after: 'tafel1', pos: [2.4, 4.8], size: [2.9, 1.9], buildTime: 600 },
  { id: 'flavor3', kind: 'flavor', flavorIndex: 2, cost: 2500, after: 'verbouw', pos: [-1.5, -1.0], size: [1.9, 0.85], buildTime: 3600 },
  { id: 'office', kind: 'office', cost: 60000, after: 'staff', pos: [-8.0, 8.6], size: [2.3, 1.8], buildTime: 7200 },
  // fase 2: groter terras
  { id: 'tafel3', kind: 'table', table: 2, cost: 1500, after: 'tafel2', pos: [-2.0, 7.0], size: [2.5, 1.6], phase: 2, buildTime: 1200 },
  { id: 'tafel4', kind: 'table', table: 3, cost: 300000, after: 'tafel3', pos: [2.2, 7.4], size: [2.5, 1.6], phase: 2, buildTime: 2400 },
  // fase 3: binnenzaal (rechts van het plein)
  { id: 'hall', kind: 'hall', cost: 3000000, after: 'tafel3', pos: [12.2, 3.4], size: [3.0, 1.8], phase: 3, buildTime: 43200 },
  ...[0, 1, 2, 3, 4, 5].map((i) => ({
    id: 'binnen' + (i + 1),
    kind: 'table',
    table: 4 + i,
    cost: [1500000, 2500000, 4000000, 6500000, 10000000, 15000000][i],
    buildTime: [1800, 2700, 3600, 5400, 7200, 10800][i],
    after: i ? 'binnen' + i : 'hall',
    pos: [[9.2, 12.2, 15.2][i % 3], i < 3 ? -2.9 : 0.0],
    size: [2.5, 1.6],
    phase: 3,
  })),
  // fase 4: grand café (kroonluchters, piano, gouden luifel: alles op de kaart is meer waard)
  { id: 'grandcafe', kind: 'phase', cost: 90000000, after: 'binnen4', pos: [12.2, -1.4], size: [3.2, 1.2], phase: 4, buildTime: 172800 },
  // na het grand café: koffiehoek (eerste extra mijlpaal) en een dure reeks voor de kade, zodat geld een doel blijft
  { id: 'koffiehoek', kind: 'premium', premium: 0.15, cost: 120000000, after: 'grandcafe', pos: [15.2, -1.4], size: [2.5, 1.2], phase: 4, buildTime: 86400 },
  ...[0, 1, 2, 3, 4].map((i) => ({
    id: 'lux' + (i + 1),
    kind: 'premium',
    premium: 0.08,
    cost: [200000000, 350000000, 600000000, 1000000000, 1800000000][i],
    buildTime: [14400, 21600, 28800, 43200, 86400][i],
    after: i ? 'lux' + i : 'koffiehoek',
    pos: [[-9.5, -5, 5, 9.5, 13.5][i], 9.4],
    size: [1.6, 1.0],
    phase: 4,
  })),
];

// fases van de zaak (voor de titel en "Mijn zaken")
export const PHASES = [
  { id: 'kraam', needs: null },
  { id: 'terras', needs: 'tafel2' },
  { id: 'groot', needs: 'tafel4' },
  { id: 'binnen', needs: 'hall' },
  { id: 'grand', needs: 'grandcafe' },
];

/** Vult CONFIG.flavors en CONFIG.builds voor een locatie (aangeroepen bij het opstarten). */
export function applyLocation(loc) {
  // alle bedragen × moneyScale: een bolletje kost op het Dorpsplein zo'n € 1,60
  const m = loc.mult * CONFIG.moneyScale;
  CONFIG.loc = loc;
  CONFIG.flavors = loc.flavors.map((f, i) => ({
    id: f.id,
    color: f.color,
    basePrice: f.base * m,
    unlockCost: i === 0 ? 0 : Math.round(BUILD_TEMPLATE.find((b) => b.flavorIndex === i).cost * m * 100) / 100,
    upgradeBase: CONFIG.vitrine.upgradeBase[i] * m,
  }));
  CONFIG.builds = BUILD_TEMPLATE.map((b) => ({
    ...b,
    cost: Math.round(b.cost * m * 100) / 100,
    ...(b.kind === 'flavor' ? { flavor: loc.flavors[b.flavorIndex].id } : {}),
  }));
  CONFIG.mult = m;
}
