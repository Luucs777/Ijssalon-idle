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
const SUFFIX = ['', 'K', 'mln', 'mld', 'bln'];

export function money(n) {
  n = Math.max(0, Math.floor(n));
  if (n < 100000) return '€ ' + nf.format(n);
  let i = 0;
  while (n >= 1000 && i < SUFFIX.length - 1) {
    n /= 1000;
    i++;
  }
  return '€ ' + n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0).replace('.', ',') + ' ' + SUFFIX[i];
}
