// Cloud-save (voorbereid, staat standaard UIT): Supabase in de EU, anonieme login, één rij per speler.
// Aanzetten: zet bij het bouwen VITE_CLOUD_SAVE=1, VITE_SUPABASE_URL en VITE_SUPABASE_ANON_KEY (zie docs/CLOUDSAVE.md).
// Er staan geen sleutels in de repo. Zonder die waarden doet deze module niets.
const ENV = import.meta.env || {};
const URL_ = ENV.VITE_SUPABASE_URL || '';
const KEY = ENV.VITE_SUPABASE_ANON_KEY || '';
export const cloudEnabled = ENV.VITE_CLOUD_SAVE === '1' && !!URL_ && !!KEY;
const SESSION = 'scoop-cloud-session';

function session() {
  try {
    return JSON.parse(localStorage.getItem(SESSION) || 'null');
  } catch {
    return null;
  }
}
function keep(s) {
  try {
    localStorage.setItem(SESSION, JSON.stringify({ access: s.access_token, refresh: s.refresh_token, user: s.user?.id, exp: Date.now() + (s.expires_in || 3600) * 1000 }));
  } catch {
    /* geen opslag */
  }
}
async function auth(path, body) {
  const r = await fetch(`${URL_}/auth/v1/${path}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  if (!r.ok) throw new Error('auth ' + r.status);
  const s = await r.json();
  keep(s);
  return session();
}
/** Anoniem inloggen (eenmalig) en het token verversen als het bijna verloopt. */
async function ensure() {
  let s = session();
  if (!s) return auth('signup', {});
  if (Date.now() > s.exp - 60e3) s = await auth('token?grant_type=refresh_token', { refresh_token: s.refresh });
  return s;
}
const headers = (s) => ({ apikey: KEY, Authorization: `Bearer ${s.access}`, 'Content-Type': 'application/json' });

let pending = null;
let timer = null;
/** Bewaren (hooguit eens per 30 s). */
export function push(json) {
  if (!cloudEnabled || !navigator.onLine) return;
  pending = json;
  if (timer) return;
  timer = setTimeout(async () => {
    timer = null;
    const data = pending;
    pending = null;
    try {
      const s = await ensure();
      await fetch(`${URL_}/rest/v1/saves?on_conflict=user_id`, {
        method: 'POST',
        headers: { ...headers(s), Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ user_id: s.user, data: JSON.parse(data), updated_at: new Date().toISOString() }),
      });
    } catch {
      /* offline of niet ingesteld: de lokale opslag blijft gewoon werken */
    }
  }, 30e3);
}
/** De cloudversie ophalen (of null). */
export async function pull() {
  if (!cloudEnabled || !navigator.onLine) return null;
  try {
    const s = await ensure();
    const r = await fetch(`${URL_}/rest/v1/saves?select=data,updated_at&user_id=eq.${encodeURIComponent(s.user)}`, { headers: headers(s) });
    if (!r.ok) return null;
    const rows = await r.json();
    return rows[0] || null;
  } catch {
    return null;
  }
}
