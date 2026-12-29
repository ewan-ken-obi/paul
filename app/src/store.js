/* What Paul holds in memory, on the device and in the cloud. Every change is saved here first, so the site works with no signal. */
import Paul from './engine.js';
import { sample } from './sample.js';
import { scriptHost } from './hosts/script.js';
import { claudeHost } from './hosts/claude.js';

const KEY = 'paul.v1', LINK = 'paul.link';
const mem = {}; /* used when the browser refuses storage */
export const disk = { get(k) { try { return localStorage.getItem(k); } catch { return mem[k] ?? null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch { mem[k] = v; return false; } }, del(k) { try { localStorage.removeItem(k); } catch { delete mem[k]; } } };
const pad = n => String(n).padStart(2, '0');
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const S = { mode: 'boot', items: new Map(), projects: new Map(), set: {}, events: [], cals: [], log: [], out: { items: {}, projects: {}, set: 0 }, seq: 0, host: null, net: { state: 'off', at: 0, error: '', mail: '', phones: 0, push: '' }, tick: 0 };
const subs = new Set(); let snap = 0, cached = null;
export const subscribe = f => { subs.add(f); return () => subs.delete(f); };
export const version = () => snap;
export function bump() { snap++; cached = null; subs.forEach(f => f()); }

/* the context every rule reads */
export function clock() { const n = new Date(), q = S.fakeNow; if (q) return q; return { date: n.getFullYear() + '-' + pad(n.getMonth() + 1) + '-' + pad(n.getDate()), min: n.getHours() * 60 + n.getMinutes() }; }
export function ctx() {
  const t = clock(); if (cached && cached.date === t.date && cached.min === t.min) return cached;
  return (cached = { ...t, items: [...S.items.values()].filter(r => !r.gone), projects: [...S.projects.values()].filter(r => !r.gone), events: S.events.filter(e => !(S.set.hide || []).includes(e.cal)), set: S.set, alerts: S.mode === 'sample' || !!(S.host && S.host.kind === 'script') });
}

/* ---------- what comes in ---------- */
/* An entry can be written by hand in the Sheet, come from a saved copy, or be written by Claude. Whatever is odd in it is made
   harmless here, once, so that nothing on a page can fail on it. */
const line = (v, n) => (v == null || typeof v === 'object' ? '' : String(v)).slice(0, n), aDay = v => (Paul.isDay(v) ? v : ''), n0 = v => (Number.isFinite(+v) ? +v : 0), HOURS = /^(\d{1,2}):(\d{2})(?::\d{2})?$/;
export function sound(k, r) {
  const o = { ...r }, given = (...names) => names.map(n => line(r[n], 20000).trim()).find(Boolean) || '', t = clock().date; o.id = line(r.id, 60); o.order = n0(r.order) || Date.now(); o.upd = n0(r.upd); for (const x of ['due', 'made', 'seen', 'hush', 'asked']) if (x in r) o[x] = aDay(r[x]); if (!o.made) o.made = t;
  if (k === 'projects') { o.name = given('name', 'text', 'title').slice(0, 200) || 'A project without a name'; o.state = ['on', 'someday', 'done'].includes(r.state) ? r.state : 'on'; for (const x of ['area', 'goal', 'also']) o[x] = line(r[x], 2000); return o; }
  const state = line(r.state, 20).toLowerCase(), h = line(r.time, 8).match(HOURS); o.text = given('text', 'title', 'name') || 'An entry without words'; o.kind = r.kind === 'note' ? 'note' : 'task'; o.state = ['open', 'waiting', 'someday', 'done', 'dropped'].includes(state) ? state : r.done === true ? 'done' : 'open';
  o.day = aDay(r.day); o.time = h ? `${h[1].padStart(2, '0')}:${h[2]}` : ''; if (!Paul.isTime(o.time)) o.time = ''; o.rep = Paul.REP[r.rep] ? r.rep : ''; o.done = aDay(r.done) || (/^d/.test(o.state) ? o.made : ''); for (const x of ['project', 'who', 'since']) o[x] = line(r[x], 200); o.since = aDay(o.since); o.note = line(r.note, 20000); o.moved = n0(r.moved);
  o.src = r.src && typeof r.src === 'object' ? { ...r.src, k: line(r.src.k, 40), url: /^https:\/\//.test(r.src.url || '') ? r.src.url : '' } : undefined; return o;
}

/* ---------- saving on this device ---------- */
let timer = 0;
function keep() { clearTimeout(timer); timer = setTimeout(keepNow, 120); }
export function keepNow() { clearTimeout(timer); if (S.mode !== 'own') return; const ok = disk.set(KEY, JSON.stringify({ items: [...S.items.values()], projects: [...S.projects.values()], set: S.set, events: S.events, cals: S.cals, out: S.out, seq: S.seq })); if (!ok) S.net.error = 'This browser is not keeping data. Connect Google, or leave private browsing.'; }
function read() { try { return JSON.parse(disk.get(KEY)); } catch { return null; } }

/* ---------- changing things: every edit returns its own undo ---------- */
const table = k => (k === 'items' ? S.items : S.projects);
function write(k, r) { table(k).set(r.id, r); if (S.mode === 'own') S.out[k][r.id] = r.upd; }
export function edit(fn) {
  const before = [], now = Date.now(); let setBefore = null;
  fn({
    put(k, r) { const p = table(k).get(r.id); before.push([k, r.id, p || null]); write(k, { ...(p || {}), ...r, upd: Math.max(now, ((p && p.upd) || 0) + 1) }); },
    drop(k, id) { const p = table(k).get(id); if (p) { before.push([k, id, p]); write(k, { ...p, gone: 1, upd: Math.max(now, (p.upd || 0) + 1) }); } },
    set(o) { if (!setBefore) setBefore = S.set; S.set = { ...S.set, ...o, upd: Math.max(now, (S.set.upd || 0) + 1) }; if (S.mode === 'own') S.out.set = S.set.upd; }
  });
  after();
  return () => { before.reverse().forEach(([k, id, p]) => { const c = table(k).get(id); write(k, p ? { ...p, upd: Math.max(Date.now(), ((c && c.upd) || 0) + 1) } : { ...c, gone: 1, upd: Math.max(Date.now(), ((c && c.upd) || 0) + 1) }); }); if (setBefore) { S.set = { ...setBefore, upd: Math.max(Date.now(), (S.set.upd || 0) + 1) }; if (S.mode === 'own') S.out.set = S.set.upd; } after(); };
}
function after() { bump(); keep(); soon(); badge(); }
let syncTimer = 0; const soon = () => { if (S.mode === 'own' && S.host) { clearTimeout(syncTimer); syncTimer = setTimeout(() => sync(), S.host.kind === 'claude' ? 250 : 1200); } };
export const pending = () => Object.keys(S.out.items).length + Object.keys(S.out.projects).length + (S.out.set ? 1 : 0);
export function badge() { try { if (S.mode === 'own' && navigator.setAppBadge) { const c = ctx(); navigator.setAppBadge(Paul.day(c, c.date).items.length).catch(() => {}); } } catch { /* not offered here */ } }

/* ---------- the things a person does ---------- */
/* words about something already on the list */
const KNOWN = ['done', 'move', 'drop'], already = (p, i) => (p.kind === 'done' ? act.done(i.id) : p.kind === 'drop' ? act.drop(i.id) : act.when(i.id, p.day, p.time || undefined));
const base = () => ({ kind: 'task', state: 'open', day: '', time: '', due: '', rep: '', project: '', who: '', note: '', since: '', made: ctx().date, order: Date.now() });
export const act = {
  /* anything typed or said to Paul. extra = { project, day } from the page it was typed on */
  tell(text, extra = {}) {
    const raw = text.replace(/\r/g, '').split('\n'), lines = raw.filter(l => l.trim()); if (lines.length > 1) return pasted(raw, extra);
    const c = ctx(), p = Paul.parse(lines[0] || '', c);
    if (p.kind === 'ask') return { answer: Paul.answer(c, p.text), ask: p.text };
    if (!p.text) return { say: 'What should happen? Only a day or time was given.', miss: 1 };
    if (KNOWN.includes(p.kind)) { const i = Paul.meant(c, p); return i ? already(p, i) : { say: `Nothing on the list matches \u201c${p.text}\u201d.`, miss: 1 }; }
    if (p.kind === 'project') { let id = ''; const undo = edit(w => { id = begun(w, p.text, extra.area, p.due); }); return { say: `Started ${p.text}. It needs a first step.`, undo, project: id }; }
    const r = make(p, extra, 0); let fresh = ''; const undo = edit(w => { if (p.miss && r.kind === 'task') { fresh = Paul.cap(p.miss.replace(/[-_]+/g, ' ')); r.project = begun(w, fresh, extra.area); r.text = Paul.untag(r.text, p.miss); } w.put('items', r); });
    return { say: (r.kind === 'note' ? 'Noted.' : Paul.noted(r, ctx())) + (fresh ? ' That project is new.' : ''), undo, id: r.id };
  },
  note(text, extra = {}) { const g = Paul.guess(ctx(), text), r = { ...base(), id: uid(), text: text.trim().slice(0, 20000), kind: 'note', project: extra.project || (g && g.id) || '' }, undo = edit(w => w.put('items', r)); return { say: 'Kept as one note' + (r.project ? ' under ' + S.projects.get(r.project).name : '') + '.', undo, id: r.id }; },
  done(id) {
    const i = S.items.get(id), c = ctx(); if (!i) return {}; if (i.state === 'done') { const undo = edit(w => w.put('items', { id, state: 'open', done: '' })); return { say: 'Back on the list.', undo }; }
    const p = Paul.proj(c, i.project), undo = edit(w => {
      if (i.rep) { w.put('items', { ...i, id: uid(), rep: '', state: 'done', done: c.date, at: c.min }); w.put('items', { id, day: Paul.repeat(i.day, i.rep, c.date), moved: 0, due: '', state: 'open' }); }
      else w.put('items', { id, state: 'done', done: c.date, at: c.min });
    });
    const n = p && p.state === 'on' && !i.rep ? Paul.next(ctx(), p) : null;
    return { say: i.rep ? `Done. Back ${Paul.rel(S.items.get(id).day, c.date)}.` : 'Done.', undo, next: n && n.state === 'open' && !n.day && !n.due ? n : null, left: p && !n && !i.rep ? p : null };
  },
  when(id, day, time) { const i = S.items.get(id), c = ctx(); if (!i) return {}; const o = { id, day, state: i.state === 'someday' ? 'open' : i.state, by: '', hush: c.date, moved: (i.moved || 0) + (i.day && i.day <= c.date && day > c.date ? 1 : 0) }; if (time !== undefined) o.time = time; const undo = edit(w => w.put('items', o)); return { say: `${Paul.cap(Paul.rel(day, c.date))}: ${Paul.low(i.text)}.`, undo }; },
  someday(id) { const undo = edit(w => w.put('items', { id, state: 'someday', day: '', time: '', seen: ctx().date, hush: ctx().date })); return { say: 'Set aside. It comes back in a month.', undo }; },
  drop(id) { const undo = edit(w => w.put('items', { id, state: 'dropped', done: ctx().date })); return { say: 'Dropped.', undo }; },
  remove(k, id) { const undo = edit(w => w.drop(k, id)); return { say: 'Deleted.', undo }; },
  change(id, o) { return { undo: edit(w => w.put('items', { id, ...o })) }; },
  project(id, o) { return { undo: edit(w => w.put('projects', { id, ...o })) }; },
  chased(id, days = 3) { const c = ctx(); return { undo: edit(w => w.put('items', { id, day: Paul.workday(c.date, days, c.set), hush: c.date, moved: (S.items.get(id).moved || 0) + 1 })), say: `Back in ${days} working days.` }; },
  first(id) { const i = S.items.get(id), c = ctx(), p = Paul.proj(c, i.project), n = p && Paul.next(c, p); return { undo: edit(w => w.put('items', { id, order: (n ? n.order : Date.now()) - 1 })), say: 'Moved to next.' }; },
  set(o) { return { undo: edit(w => w.set(o)) }; }
};
function begun(w, name, area, due = '') { const id = uid(); w.put('projects', { id, name, area: area || Paul.opts(ctx()).areas[0], state: 'on', due, goal: '', also: '', made: ctx().date, order: Date.now() + Math.random() }); return id; }
/* A pasted list. "Spring grant:" on a line of its own starts a project, and the lines under it are its steps until a gap. */
function pasted(raw, extra) {
  const undo = []; let under = '', tasks = 0, projects = 0;
  raw.slice(0, 400).forEach((l, n) => {
    if (!l.trim()) { under = ''; return; } const t = l.replace(/^\s*(?:[-*\u2022]|\d+[.)]|\[[ x]?\])\s+/i, '').trim(), head = t.match(/^([^:]{2,60}):$/); if (!t) return;
    if (head && !/^(notes?|tasks?|to ?do|list|today|tomorrow|this week)$/i.test(head[1])) { const p = Paul.findProject(ctx(), head[1], true); if (p) under = p.id; else { undo.push(edit(w => { under = begun(w, Paul.cap(head[1])); })); projects++; } return; } if (head) return;
    const c = ctx(), p = Paul.parse(t, c); if (KNOWN.includes(p.kind)) { const i = Paul.meant(c, p); if (i) { undo.push(already(p, i).undo); tasks++; return; } p.kind = 'ask'; }
    if (p.kind === 'project') { undo.push(edit(w => { begun(w, p.text, extra.area, p.due); })); projects++; return; }
    if (p.kind === 'ask' || !p.text) { p.text = t; p.kind = 'task'; p.state = 'open'; p.day = p.due = p.time = p.rep = ''; }
    undo.push(edit(w => { const r = make(p, under ? { ...extra, project: under } : extra, n); if (p.miss && r.kind === 'task') { r.project = begun(w, Paul.cap(p.miss.replace(/[-_]+/g, ' ')), extra.area); r.text = Paul.untag(r.text, p.miss); projects++; } w.put('items', r); })); tasks++;
  });
  return { say: `${Paul.many(tasks, 'thing')} filed${projects ? `, and ${Paul.many(projects, 'project').toLowerCase()} started` : ''}.`, undo: () => undo.reverse().forEach(f => f()) };
}
function make(p, extra, i) {
  const c = ctx(), r = { ...base(), id: uid(), order: Date.now() + i, text: p.text, kind: p.kind === 'note' ? 'note' : 'task', state: p.state, day: p.day, time: p.time, due: p.due, rep: p.rep, who: p.who, project: p.project || extra.project || '' };
  if (extra.src) r.src = extra.src; if (extra.kind === 'note') r.kind = 'note'; if (!r.day && !r.due && extra.day && r.kind === 'task' && r.state === 'open') r.day = extra.day; if (r.state === 'waiting') r.since = c.date; return r;
}

/* the questions of the day are fixed once a day, so there are never more than a few */
export function fixQuestions() { const c = ctx(), q = Paul.questions(c), fresh = q.filter(x => (x.id || x.project) && (x.id ? S.items.get(x.id) : S.projects.get(x.project)).asked !== c.date); if (fresh.length) edit(w => fresh.forEach(x => w.put(x.id ? 'items' : 'projects', { id: x.id || x.project, asked: c.date }))); return q; }
/* the pile after days away, set out over the week with one tap */
export function spreadOut() { const c = ctx(), s = Paul.spread(c), undo = edit(w => { s.forEach(x => w.put('items', { id: x.id, day: x.day, hush: c.date })); w.set({ spread: c.date }); }), n = s.filter(x => x.day === c.date).length, last = s.map(x => x.day).sort().pop(); return { say: `${Paul.many(s.length, 'thing')} set out, ${n ? `${Paul.num(n).toLowerCase()} for today and ` : ''}the last on ${Paul.brief(last)}.`, undo }; }
export function settle() { const c = ctx(), s = Paul.settle(c); if (s.length) edit(w => s.forEach(x => w.put('items', { id: x.id, day: x.day, by: x.by }))); }

/* A message sent to Paul, inside Claude. The website's script does the same with the same rules. */
export const fromMail = m => Paul.mail(ctx(), m).map(step => () => { const x = step(ctx()), src = { ...(x.tell ? x.src : x.item.src), id: m.id }; if (x.tell) act.tell(x.tell, { src, project: (Paul.guess(ctx(), src.subject) || {}).id || '' }); else edit(w => w.put('items', { ...base(), ...x.item, id: uid(), src })); });

/* ---------- the cloud ---------- */
let busy = false, again = false;
export async function sync(o = {}) {
  if (S.mode !== 'own' || !S.host) return; if (busy) { again = true; return; } busy = true; if (!o.quiet) { S.net.state = 'busy'; bump(); }
  const c = clock(), sent = { items: { ...S.out.items }, projects: { ...S.out.projects }, set: S.out.set };
  try {
    const r = await S.host.sync({ since: S.seq, put: { items: Object.keys(sent.items).map(id => S.items.get(id)).filter(Boolean), projects: Object.keys(sent.projects).map(id => S.projects.get(id)).filter(Boolean), set: sent.set ? S.set : undefined }, from: Paul.plus(Paul.monday(c.date), -7), to: Paul.plus(c.date, 28), fresh: !!o.fresh, ctx: ctx(), seen: new Set([...(S.set.mail || []), ...[...S.items.values()].map(i => i.src && i.src.id).filter(Boolean)]), make: fromMail });
    for (const k of ['items', 'projects']) { for (const id in sent[k]) if (S.out[k][id] === sent[k][id]) delete S.out[k][id]; merge(k, r[k] || [], r.ids && r.ids[k]); }
    if (S.out.set === sent.set) S.out.set = 0; if (r.set && (r.set.upd || 0) > (S.set.upd || 0)) S.set = r.set;
    if (r.events) S.events = r.events; if (r.cals) S.cals = r.cals; if (r.log) S.log = r.log; if (r.seq) S.seq = r.seq;
    /* mail read once stays read, also when its task is deleted later */
    if (r.read && r.read.length) { r.add.forEach(step => step()); edit(w => w.set({ mail: [...(S.set.mail || []), ...r.read].slice(-200) })); }
    Object.assign(S.net, { state: 'on', at: Date.now(), error: '', why: '', fails: 0 }, r.mail && { mail: r.mail }, r.push && { push: r.push }, r.phones !== undefined && { phones: r.phones }); if (r.notice) S.net.error = r.notice;
  } catch (e) { S.net.state = navigator.onLine === false ? 'offline' : 'error'; S.net.error = e.say || 'Google did not answer. Changes are safe on this device and go up later.'; S.net.why = e.code || ''; S.net.fails = (S.net.fails || 0) + 1; }
  busy = false; keep(); bump(); badge(); if (again) { again = false; soon(); }
}
function merge(k, list, ids) {
  const m = table(k); list.forEach(r => { const mine = m.get(r.id); if (S.out[k][r.id] && mine && (mine.upd || 0) > (r.upd || 0)) return; m.set(r.id, { ...sound(k, r), s: 1 }); }); fill(k, list);
  if (ids) { const live = new Set(ids); m.forEach((r, id) => { if (!live.has(id) && !S.out[k][id] && (r.s || r.gone)) m.delete(id); else if (live.has(id) && !r.s) m.set(id, { ...r, s: 1 }); }); }
}
export function link() { try { return JSON.parse(disk.get(LINK)); } catch { return null; } }
/* sure: the link came from a device that is already connected, so it is kept even when the network is not there yet */
export async function connect(url, key, sure) {
  const h = scriptHost(url.trim(), key), r = sure ? null : await h.hello(); disk.set(LINK, JSON.stringify({ url: url.trim(), key })); S.host = h; S.seq = 0;
  S.items.forEach((x, id) => { S.out.items[id] = x.upd || 1; }); S.projects.forEach((x, id) => { S.out.projects[id] = x.upd || 1; }); if (S.set.upd) S.out.set = S.set.upd; h.remember(); await sync(); return r;
}
export function disconnect() { disk.del(LINK); S.host = null; S.net = { state: 'off', at: 0, error: '', mail: '', phones: 0, push: '' }; S.events = []; S.cals = []; bump(); keep(); }

/* inside Claude, another open copy of the page shows up here as it saves */
let watching = false;
function watch() { if (watching || !S.host || !S.host.watch) return; watching = true; S.host.watch((k, l, ids) => { if (S.mode !== 'own') return; merge(k, l, ids); bump(); keep(); }, set => { if (S.mode === 'own' && (set.upd || 0) > (S.set.upd || 0)) { S.set = set; bump(); } }); }

/* ---------- starting ---------- */
function load(d) { S.items = new Map((d.items || []).map(r => [r.id, sound('items', r)])); S.projects = new Map((d.projects || []).map(r => [r.id, sound('projects', r)])); S.set = d.set || {}; S.events = d.events || []; S.cals = d.cals || []; S.out = d.out || { items: {}, projects: {}, set: 0 }; S.seq = d.seq || 0; fill('items', d.items); fill('projects', d.projects); }
/* an entry that came without its date of birth is saved with one, so that it ages like any other */
function fill(k, list) { (list || []).forEach(r => { if (!aDay(r.made) && !r.gone) { const x = table(k).get(r.id); if (x) S.out[k][r.id] = x.upd || 1; } }); }
/* looking at the made-up day never touches the real list: it is set aside and comes back as it was */
export function showSample() { if (S.mode === 'own') { keepNow(); S.own = { items: [...S.items.values()], projects: [...S.projects.values()], set: S.set, events: S.events, cals: S.cals, out: S.out, seq: S.seq }; } S.fakeNow = null; const d = sample(clock()); S.mode = 'sample'; load(d); S.fakeNow = d.now; bump(); }
export function begin(o = {}) {
  if (S.own) { const d = S.own; S.own = null; S.fakeNow = null; S.mode = 'own'; load(d); bump(); if (S.host && S.host.load) S.host.load().then(x => { if (x) { merge('items', x.items, x.items.map(i => i.id)); merge('projects', x.projects, x.projects.map(i => i.id)); bump(); } }).catch(() => {}); sync(); return; }
  S.mode = 'own'; S.fakeNow = null; load({}); S.set = { ...o, upd: Date.now() }; S.out.set = S.set.upd; S.events = []; watch(); keepNow(); bump(); soon(); }
const settleIn = () => { try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch { /* not offered here */ } };
export async function start() {
  const claude = await claudeHost(); if (claude) { S.host = claude; const d = await claude.load(); if (d) { S.mode = 'own'; load(d); S.net.state = 'on'; watch(); } else showSample(); run(); return; }
  const l = link(), d = read(); if (d || l) { S.mode = 'own'; load(d || {}); if (l) S.host = scriptHost(l.url, l.key); } else showSample(); run();
}
function run() {
  bump(); settleIn(); if (S.mode === 'own') { settle(); fixQuestions(); sync({ quiet: S.items.size > 0 }); badge(); }
  setInterval(() => { if (document.visibilityState === 'visible') { const d = cached && cached.date; bump(); if (d && d !== ctx().date && S.mode === 'own') { settle(); fixQuestions(); } } }, 30000);
  setInterval(() => { if (document.visibilityState === 'visible' && S.mode === 'own') sync({ quiet: true }); }, 60000);
  addEventListener('online', () => sync()); addEventListener('pagehide', keepNow);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keepNow(); else { bump(); if (S.mode === 'own') { settle(); fixQuestions(); sync({ quiet: true }); } } });
  upkeep();
}
/* How long the list itself takes to look after: seconds of real use, per day, on this device. */
function upkeep() {
  let last = 0; const hit = () => { last = Date.now(); }; ['pointerdown', 'keydown', 'scroll'].forEach(e => addEventListener(e, hit, { passive: true, capture: true }));
  setInterval(() => { if (document.visibilityState !== 'visible' || Date.now() - last > 15000) return; const k = 'paul.kept', d = JSON.parse(disk.get(k) || '{}'), t = clock().date; d[t] = (d[t] || 0) + 5; Object.keys(d).sort().slice(0, -40).forEach(x => delete d[x]); disk.set(k, JSON.stringify(d)); }, 5000);
}
export const kept = (from, to) => { try { const d = JSON.parse(disk.get('paul.kept') || '{}'); return Object.keys(d).filter(k => k >= from && k <= to).reduce((n, k) => n + d[k], 0); } catch { return 0; } };
export function backup() { return JSON.stringify({ app: 'paul', saved: new Date().toISOString(), items: ctx().items, projects: ctx().projects, set: S.set }, null, 1); }
export function restore(text) { const d = JSON.parse(text); if (d.app !== 'paul') throw new Error('not a Paul backup'); if (S.mode !== 'own') begin(); let n = 0; edit(w => { for (const k of ['projects', 'items']) for (const r of d[k] || []) if (/^[\w-]{1,40}$/.test(r.id)) { w.put(k, { ...sound(k, r), gone: 0 }); n++; } }); return n; }
