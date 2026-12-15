// Alle teksten via t('key'). Taal: eigen keuze (instellingen) → taal van het apparaat → Engels.
// Meervoud: een waarde mag { one, other } zijn; t() kiest met Intl.PluralRules op vars.n.
// Testtaal 'pseudo' (?lang=pseudo): ±35% langer met ş/ğ/ı/ã/ç, om afgekapte teksten te vinden.
import nl from './locales/nl.js';
import en from './locales/en.js';

export const LANGS = ['nl', 'en'];
const LOCALE = { nl: 'nl-NL', en: 'en-GB', pseudo: 'de-DE' };
const ACC = { a: 'ã', c: 'ç', e: 'ë', g: 'ğ', i: 'ı', o: 'ö', s: 'ş', u: 'ü', A: 'Ã', C: 'Ç', E: 'Ë', I: 'İ', O: 'Ö', S: 'Ş', U: 'Ü' };
function pseudoOf(v) {
  if (typeof v !== 'string') return v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pseudoOf(x)])) : v;
  // tags en {placeholders} niet aanraken
  const out = v.replace(/(<[^>]+>|\{\w+\}|&\w+;)|([A-Za-z])/g, (m, keep, ch) => keep || ACC[ch] || ch);
  const pad = Math.ceil(v.replace(/<[^>]+>/g, '').length * 0.35);
  return v.includes(',') && !v.includes(' ') ? out : out + (pad > 2 ? ' ' + '·'.repeat(pad - 1) : '');
}
let pseudo = null;
const dictionaries = { nl, en };

function detect() {
  let saved = null;
  try {
    saved = new URLSearchParams(location.search).get('lang') || localStorage.getItem('scoop-lang');
  } catch {}
  if (saved === 'pseudo' || LANGS.includes(saved)) return saved;
  // testscripts (?debug) draaien standaard in het Nederlands, ongeacht de browsertaal
  if (/[?&]debug/.test(location.search)) return 'nl';
  for (const l of navigator.languages || [navigator.language || 'en']) {
    const base = String(l).toLowerCase().split('-')[0];
    if (LANGS.includes(base)) return base;
  }
  return 'en';
}

export let lang = detect();
let dict = lang === 'pseudo' ? (pseudo = Object.fromEntries(Object.entries(nl).map(([k, v]) => [k, pseudoOf(v)]))) : dictionaries[lang] ?? en;
let plural = new Intl.PluralRules(LOCALE[lang] || 'en');
try {
  document.documentElement.lang = lang === 'pseudo' ? 'de' : lang;
} catch {}

/** Taal kiezen (wordt bewaard; de pagina laadt daarna opnieuw zodat ook 3D-borden meegaan). */
export function setLanguage(l, { reload = true } = {}) {
  try {
    localStorage.setItem('scoop-lang', l);
  } catch {}
  if (reload) location.reload();
}

export function t(key, vars) {
  let s = dict[key] ?? nl[key] ?? key;
  if (s && typeof s === 'object' && !Array.isArray(s)) s = s[plural.select(Number(vars?.n ?? 1))] ?? s.other ?? s.one ?? key;
  if (vars && typeof s === 'string') for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

/** Datum in de taal van de speler */
export const dateText = (d, opts) => d.toLocaleDateString(LOCALE[lang] || 'en-GB', opts);

const nf = new Intl.NumberFormat(LOCALE[lang] || 'en-GB', { maximumFractionDigits: 0 });
const DEC = new Intl.NumberFormat(LOCALE[lang] || 'en-GB').format(1.5).charAt(1);
const SUFFIX = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad', 'ae', 'af'];

/** Leesbare grote getallen: 999 / 1,2K / 3,4M / 5,6B (decimaalteken per taal) */
export function short(n) {
  n = Math.max(0, n);
  if (n < 1000) return nf.format(Math.floor(n));
  let i = 0;
  while (n >= 1000 && i < SUFFIX.length - 1) {
    n /= 1000;
    i++;
  }
  const d = n < 100 ? 1 : 0;
  const v = Math.floor(n * 10 ** d) / 10 ** d;
  return v.toFixed(d).replace('.', DEC).replace(new RegExp('\\' + DEC + '0+$'), '') + SUFFIX[i];
}

// Spelgeld is geen echte valuta: een munt in plaats van €.
export const COIN = '\uE000';
const cents = new Intl.NumberFormat(LOCALE[lang] || 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function money(n) {
  n = Math.max(0, n);
  if (n < 100 && n % 1 > 0.004) return COIN + ' ' + cents.format(Math.floor(n * 100) / 100);
  return COIN + ' ' + short(n);
}
/** Zonder munt (waar al een munticoon naast staat) */
export function amount(n) {
  return money(n).slice(COIN.length + 1);
}
/** Echte prijs (winkel): lokaal geformatteerd in euro's; de echte winkel geeft later zijn eigen prijstekst. */
export const realPrice = (eur) => new Intl.NumberFormat(LOCALE[lang] || 'en-GB', { style: 'currency', currency: 'EUR' }).format(eur);
