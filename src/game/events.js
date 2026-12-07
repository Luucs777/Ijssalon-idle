// Tijdelijke events (C1), data-gedreven: elk event is een JSON-bestand in src/events/.
// Nieuw event toevoegen = alleen een JSON erbij (Vite pakt ze automatisch op).
const files = import.meta.glob('../events/*.json', { eager: true });
export const EVENTS = Object.values(files).map((m) => m.default ?? m);

const md = (d) => (d.getMonth() + 1) * 100 + d.getDate();
const parse = (s) => +s.slice(0, 2) * 100 + +s.slice(3, 5);

/** Is het event vandaag actief? (periodes mogen over de jaarwisseling lopen) */
export function isActive(ev, now = new Date()) {
  const n = md(now),
    a = parse(ev.start),
    b = parse(ev.end);
  return a <= b ? n >= a && n <= b : n >= a || n <= b;
}

/** Dagen tot het einde (afgerond naar boven) */
export function daysLeft(ev, now = new Date()) {
  const [m, d] = ev.end.split('-').map(Number);
  let end = new Date(now.getFullYear(), m - 1, d, 23, 59);
  if (end < now) end = new Date(now.getFullYear() + 1, m - 1, d, 23, 59);
  return Math.max(0, Math.ceil((end - now) / 864e5));
}

export const activeEvents = (now) => EVENTS.filter((e) => isActive(e, now));

/** Een event als locatie (zelfde vorm als LOCATIONS). */
export function eventLocation(ev) {
  return { id: 'event:' + ev.id, event: ev, theme: ev.theme, mult: ev.mult, mechanic: null, flavors: ev.flavors };
}
