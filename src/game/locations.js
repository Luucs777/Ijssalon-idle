// Alle locaties (levels). Elke locatie: eigen thema, 3 smaken, prijsniveau en één eigen mechaniek.
// De zaak zelf (toonbank, vitrines, tafels) heeft overal dezelfde indeling.

export const LOCATIONS = [
  {
    id: 'dorpsplein',
    theme: 'village',
    mult: 1,
    mechanic: null,
    flavors: [
      { id: 'vanille', color: 0xfff1c9, base: 4 },
      { id: 'aardbei', color: 0xff8fb1, base: 7 },
      { id: 'pistache', color: 0xa8d5a2, base: 12 },
    ],
  },
  {
    id: 'strand',
    theme: 'beach',
    mult: 8,
    mechanic: 'heatwave', // hittegolven komen vaker en zijn heftiger
    flavors: [
      { id: 'mango', color: 0xffc857, base: 4 },
      { id: 'kokos', color: 0xfbf7ef, base: 7 },
      { id: 'citroen', color: 0xfff27a, base: 12 },
    ],
  },
  {
    id: 'gracht',
    theme: 'city',
    mult: 60,
    mechanic: 'bike', // bezorgfietsen halen grote bestellingen op
    flavors: [
      { id: 'stroopwafel', color: 0xe2b06a, base: 4 },
      { id: 'chocolade', color: 0x9b6a4a, base: 7 },
      { id: 'bosbes', color: 0x9c8fe0, base: 12 },
    ],
  },
  {
    id: 'pretpark',
    theme: 'fair',
    mult: 450,
    mechanic: 'vip', // VIP-gasten betalen extra veel
    flavors: [
      { id: 'suikerspin', color: 0xffb3d9, base: 4 },
      { id: 'bubblegum', color: 0x8fd3ff, base: 7 },
      { id: 'tuttifrutti', color: 0xffa07a, base: 12 },
    ],
  },
  {
    id: 'berg',
    theme: 'snow',
    mult: 3400,
    mechanic: 'gondola', // de gondel brengt groepen skiërs tegelijk
    flavors: [
      { id: 'hazelnoot', color: 0xc9a27a, base: 4 },
      { id: 'karamel', color: 0xe8a33d, base: 7 },
      { id: 'munt', color: 0x8ee3d0, base: 12 },
    ],
  },
  {
    id: 'fabriek',
    theme: 'factory',
    mult: 26000,
    mechanic: 'conveyor', // een lopende band maakt zelf hoorntjes
    flavors: [
      { id: 'tiramisu', color: 0xd8b48c, base: 4 },
      { id: 'cookies', color: 0xeadbc8, base: 7 },
      { id: 'passievrucht', color: 0xffb347, base: 12 },
    ],
  },
  {
    id: 'maan',
    theme: 'moon',
    mult: 200000,
    mechanic: 'rocket', // raketten bestellen grote ladingen
    flavors: [
      { id: 'sterrenstof', color: 0xb9a8ff, base: 4 },
      { id: 'komeet', color: 0x7ee8fa, base: 7 },
      { id: 'ufo', color: 0xa8f07a, base: 12 },
    ],
  },
];

import { EVENTS, eventLocation } from './events.js';

export const locationById = (id) => {
  if (id?.startsWith('event:')) {
    const ev = EVENTS.find((e) => 'event:' + e.id === id);
    return ev ? eventLocation(ev) : null;
  }
  return LOCATIONS.find((l) => l.id === id);
};
export const locationIndex = (id) => LOCATIONS.findIndex((l) => l.id === id);
