// Privacyvriendelijke speelstatistiek voor de speltest: alleen op dit toestel, geen server, geen persoonsgegevens.
// Houdt bij: sessies, speelduur, op welke dagen je terugkwam (dag 1/3/7), en waar je bent (tutorialstap, doel, zaak)
// zodat Lucas bij testers kan aflezen waar mensen afhaken. Zichtbaar via het verborgen testscherm (5× op het versienummer).
const KEY = 'scoop-playstats';

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
}
function save(d) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    /* geen opslag */
  }
}
const dayIndex = (first, now = Date.now()) => Math.floor((now - first) / 86400e3);

export function createPlayStats({ state, root, bus }) {
  const d = load() || { first: Date.now(), sessions: 0, totalSec: 0, longestSec: 0, days: [], steps: {}, events: {}, last: {} };
  d.sessions++;
  const di = dayIndex(d.first);
  if (!d.days.includes(di)) d.days.push(di);
  let start = Date.now();
  let visible = !document.hidden;
  const mark = (k) => (d.events[k] = d.events[k] || dayIndex(d.first) + 'd ' + new Date().toTimeString().slice(0, 5));
  const snapshot = () => {
    d.last = {
      at: Date.now(),
      tut: window.__tut?.id ?? (state.G.tutDone ? 'klaar' : '-'),
      goal: state.goal,
      shop: root.current,
      served: state.served,
      opened: state.opened !== false,
    };
  };
  const flush = () => {
    if (visible) {
      const sec = Math.round((Date.now() - start) / 1000);
      d.totalSec += sec;
      d.longestSec = Math.max(d.longestSec, sec);
      start = Date.now();
    }
    snapshot();
    save(d);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      flush();
      visible = false;
    } else {
      visible = true;
      start = Date.now();
    }
  });
  addEventListener('pagehide', flush);
  setInterval(flush, 30e3);
  // mijlpalen: wanneer kwam een speler waar?
  bus.on('shopOpened', () => mark('zaakOpen'));
  bus.on('tutorialDone', () => mark('tutorialKlaar'));
  bus.on('built', (id) => mark('gebouwd:' + id));
  bus.on('goal', (n) => mark('doel:' + n));
  bus.on('hired', () => mark('personeel'));
  bus.on('locationUnlocked', (id) => mark('zaak2:' + id));
  bus.on('tutStep', (id) => (d.steps[id] = (d.steps[id] || 0) + 1));
  flush();
  return {
    get: () => (flush(), d),
    reset() {
      try {
        localStorage.removeItem(KEY);
      } catch {
        /* negeren */
      }
    },
  };
}

/** Samenvatting als tekst (voor het testscherm en om te kopiëren). */
export function summary(d) {
  const ret = (n) => (d.days.includes(n) || d.days.some((x) => x > n) ? 'ja' : 'nee');
  const lines = [
    `Eerste keer: ${new Date(d.first).toLocaleString()}`,
    `Sessies: ${d.sessions} · totale speeltijd: ${Math.round(d.totalSec / 60)} min · langste sessie: ${Math.round(d.longestSec / 60)} min`,
    `Gespeelde dagen: ${d.days.sort((a, b) => a - b).join(', ')} · terug op dag 1: ${ret(1)} · dag 3: ${ret(3)} · dag 7: ${ret(7)}`,
    `Laatste stand: zaak ${d.last.shop}, doel ${d.last.goal}, tutorial ${d.last.tut}, klanten geholpen ${d.last.served}`,
    `Mijlpalen: ${Object.entries(d.events).map(([k, v]) => `${k} (${v})`).join(' · ') || '–'}`,
  ];
  return lines.join('\n');
}
