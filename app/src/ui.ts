/* Where the reader is, what is open, and what Paul just said. */
import { useSyncExternalStore } from 'react';
import { subscribe, version, bump, ctx, S } from './store.js';

export type Said = { say?: string; undo?: () => void; next?: any; left?: any; answer?: any; ask?: string; id?: string; ids?: string[]; project?: string };
export const PAGES: [string, string][] = [['today', 'Today'], ['list', 'List'], ['projects', 'Projects'], ['calendar', 'Calendar']];
export const U = { page: 'today', arg: '', item: '', letter: '', claude: null as any, tell: '', reply: null as Said | null, tab: 'open', search: '', at: 0, typing: false };

function read() { const [p, ...a] = location.hash.replace(/^#/, '').split('/'); U.page = p || 'today'; U.arg = decodeURIComponent(a.join('/')); }
if (typeof window !== 'undefined') { read(); addEventListener('hashchange', () => { read(); U.item = ''; scrollTo(0, 0); bump(); }); }
export const go = (to: string) => { if (location.hash.slice(1) === to) scrollTo({ top: 0, behavior: 'smooth' }); else location.hash = to; };
export const set = (o: Partial<typeof U>) => { Object.assign(U, o); bump(); };
export const open = (id: string) => set({ item: id });

/* Every page reads the same store, so one line keeps all of them current. */
export const useStore = () => { useSyncExternalStore(subscribe, version, version); return ctx() as any; };
export const item = (id: string) => S.items.get(id) as any;
export const project = (id: string) => S.projects.get(id) as any;

let speaker: (s: Said) => void = () => {};
export const onSay = (f: (s: Said) => void) => { speaker = f; };
export const say = (s: Said | string) => { const x = typeof s === 'string' ? { say: s } : s; if (x && x.say) speaker(x); };
export const standalone = () => typeof window !== 'undefined' && (matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true);
export const iphone = () => typeof navigator !== 'undefined' && (/iPhone|iPod/.test(navigator.userAgent) || (/iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
export const copy = async (text: string) => { try { await navigator.clipboard.writeText(text); return true; } catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* no clipboard */ } t.remove(); return ok; } };
