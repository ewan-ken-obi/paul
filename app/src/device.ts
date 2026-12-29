/* Getting Paul, and his connection, onto a phone. */
import gs from '../google/paul.gs?raw';
import engine from './engine.js?raw';
import { link } from './store.js';

export const site = () => location.origin + location.pathname.replace(/index\.html$/, '');
const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
export const pack = (l: { url: string; key: string }) => b64(JSON.stringify([l.url.replace(/^https:\/\/script\.google\.com\/macros\/s\//, '~'), l.key]));
/* Takes the link, the code in it, or the whole mail. */
export function unpack(text: string): { url: string; key: string } | null { try { const t = String(text).trim(), m = (t.match(/#connect\/([\w-]+)/) || [t, t])[1], [u, key] = JSON.parse(un64(m)), url = u.replace(/^~/, 'https://script.google.com/macros/s/'); return /^(https:\/\/script\.google\.com|http:\/\/(localhost|127\.0\.0\.1):\d+)\/(\S+\/)?exec$/.test(url) && /^[\w-]{20,}$/.test(key) ? { url, key } : null; } catch { return null; } }
export const handoff = () => { const l = link(); return l ? `${site()}#connect/${pack(l)}` : ''; };

/* Paul's script, ready to paste. The code that opens the list is made by the script itself, so nothing here is secret. */
export const script = () => gs.replace("'__SITE__'", JSON.stringify(location.protocol === 'https:' ? site() : '')) + "\n/* ---------- Paul's rules, the same file the website runs ---------- */\n" + engine.replace(/\nexport default Paul;\s*$/, '\n');
export const permissions = () => JSON.stringify({ timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, runtimeVersion: 'V8', exceptionLogging: 'STACKDRIVER', dependencies: { enabledAdvancedServices: [{ userSymbol: 'Gmail', serviceId: 'gmail', version: 'v1' }] }, webapp: { executeAs: 'USER_DEPLOYING', access: 'ANYONE_ANONYMOUS' }, oauthScopes: ['spreadsheets', 'gmail.readonly', 'calendar', 'script.send_mail', 'script.external_request', 'script.scriptapp', 'userinfo.email'].map(x => 'https://www.googleapis.com/auth/' + x) }, null, 2);

/* On iPhone the site in Safari and the one on the Home Screen keep separate storage, but cookies are copied across when it is
   added. The connection is left in a cookie for one address that never leaves the phone: the worker in sw.js answers it, so the
   cookie is not sent to any server. */
const at = () => new URL('./connection-only', site()).pathname, tail = () => `; path=${at()}; samesite=strict${location.protocol === 'https:' ? '; secure' : ''}`;
export const leave = (packed: string) => { document.cookie = `paul=${packed}; max-age=3600${tail()}`; };
export async function collect(): Promise<string> {
  if (!('serviceWorker' in navigator)) return ''; await navigator.serviceWorker.ready; const f = document.createElement('iframe'); f.hidden = true;
  const got = await new Promise<string>(done => { const t = setTimeout(() => done(''), 5000); addEventListener('message', function hear(e) { if (e.origin !== location.origin || !e.data || typeof e.data.paul !== 'string') return; removeEventListener('message', hear); clearTimeout(t); done(e.data.paul); }); f.src = './connection-only'; document.body.append(f); });
  f.remove(); document.cookie = `paul=; max-age=0${tail()}`; return got;
}
export const saveFile = async (name: string, text: string, type: string, files?: any) => { if (files) { const f = await files; if (f && f.save) { await f.save({ filename: name, data: new Blob([text], { type }) }); return; } } const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
