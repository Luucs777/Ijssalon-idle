// Alle teksten via t('key'). Nu Nederlands; Engels later als extra bestand in /locales.
import nl from './locales/nl.js';

const dictionaries = { nl };
let dict = nl;

export function setLanguage(lang) {
  dict = dictionaries[lang] ?? nl;
}

export function t(key, vars) {
  let s = dict[key] ?? nl[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

const nf = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 });
const SUFFIX = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad', 'ae', 'af'];

/** Leesbare grote getallen: 999 / 1,2K / 3,4M / 5,6B */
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
  return v.toFixed(d).replace('.', ',').replace(/,0+$/, '') + SUFFIX[i];
}

const cents = new Intl.NumberFormat('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function money(n) {
  n = Math.max(0, n);
  if (n < 100 && n % 1 > 0.004) return '€ ' + cents.format(Math.floor(n * 100) / 100);
  return '€ ' + short(n);
}
