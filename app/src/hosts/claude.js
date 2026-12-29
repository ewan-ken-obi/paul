/* The same site opened as a Claude artifact: the list is kept in the artifact's private store, and Gmail,
   Google Calendar and Claude itself are reached through the owner's own Claude account. */
import Paul from '../engine.js';
const STUDENT = Paul.STUDENT;
const NOGOOGLE = 'Gmail and Calendar work when Paul is open on claude.ai or in the Claude app, signed in.';
const FIX = {
  needs_reauth: s => `${s} needs to be reconnected. Open Connectors in claude.ai settings, reconnect it, then try again.`, server_not_connected: s => `${s} is not connected to this Claude account. Add it under Connectors in claude.ai settings.`,
  selection_required: s => `This Claude account has more than one ${s} connection. Choose one when Claude asks, then try again.`, not_in_manifest: s => `${s} is turned off for this page. Allow it in the page\u2019s permissions.`,
  approval_required: s => `${s} needs approval. Try again and choose Allow.`, blocked_by_policy: s => `${s} is not available to this page for this account.`, rate_limited: s => `${s} was called too often. Wait a minute, then try again.`
};
const DENIED = ['needs_reauth', 'server_not_connected', 'blocked_by_policy', 'approval_required', 'not_granted', 'not_in_manifest'];
const WHY = { not_granted: 'Claude was not allowed on this page. Reload the page to be asked again.', sampling_disabled: 'Claude is not available for this account.', rate_limited: 'The Claude limit for this plan is reached for now. Everything else still works.', session_expired: 'Sign in to Claude again, then retry.', refused: 'Claude declined this one.', prompt_too_large: 'That is too much text at once. Try a shorter part.', image_rejected: 'That picture could not be used. Try a JPEG or PNG.' };
const wait = ms => new Promise(r => setTimeout(r, ms)), clean = r => { const o = {}; for (const k in r) if (k !== 's' && r[k] !== undefined && r[k] !== '') o[k] = r[k]; return o; };
const pad = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), at = d => d.getHours() * 60 + d.getMinutes(), safe = u => (/^https:\/\//.test(u || '') ? u : '');

export async function claudeHost() {
  const cl = typeof window !== 'undefined' && window.claude; if (!cl || !cl.use) return null;
  const use = n => Promise.resolve(cl.use(n)).catch(() => null), late = { mcp: use('mcp'), sample: use('sample'), mic: use('dictation'), files: use('downloads') };
  const [db, user] = await Promise.all([use('db'), use('user')]), me = user ? await user.id().catch(() => null) : null; if (!db || !me) return null;
  const at0 = `data/users/${me}/lists/`, col = c => db.collection(at0 + c), doc = (c, id) => db.doc(at0 + c + '/' + id), rows = q => q.docs.map(d => ({ ...d.data(), id: d.id }));
  let mcp = null, think = null, cache = { key: '', at: 0, events: [] }, cals = [], mailAt = 0, on = false; late.mcp.then(m => { mcp = m; }); late.sample.then(f => { think = f; host.think = f ? host._think : null; });
  async function g(server, tool, input, opts, change, again) {
    if (!mcp) mcp = await late.mcp; if (!mcp) throw { say: NOGOOGLE };
    try { return (await mcp.callTool(server, tool, input, opts)).payload || {}; } catch (e) {
      if (e && e.retryable && !change && !again) { await wait(Math.min(e.retryAfterMs || 900, 15000) + Math.random() * 400); return g(server, tool, input, opts, change, true); }
      const c = e && e.code; let m = FIX[c] ? FIX[c](server) : ['not_granted', 'capability_disabled', 'capability_removed', 'held_export'].includes(c) ? NOGOOGLE : c === 'tool_error' ? `${server} said: ${String(e.message || 'the request failed').slice(0, 160)}` : `${server} did not answer. Try again.`;
      if (change && !FIX[c] && c !== 'tool_error') m += ` Check ${server} first, since the change may have gone through.`; throw { say: m, code: c };
    }
  }
  const event = (e, cal) => { if (e.status === 'cancelled' || !e.start) return []; const base = { cal, title: String(e.summary || 'Busy'), people: (e.attendees || []).map(p => p.displayName || String(p.email || '').split('@')[0].replace(/[._]/g, ' ')).filter(Boolean).slice(0, 12).join(', '), free: e.availability === 'AVAILABILITY_FREE' || e.transparency === 'transparent', link: safe(e.htmlLink) };
    if (e.start.date) return [{ ...base, id: e.id + e.start.date, all: true, day: e.start.date, till: (e.end && e.end.date) || Paul.plus(e.start.date, 1) }]; const a = new Date(e.start.dateTime), b = new Date((e.end && e.end.dateTime) || e.start.dateTime), out = []; if (isNaN(a)) return out;
    const s = iso(a), f = iso(b); for (let d = s, n = 0; d <= f && n < 15; d = Paul.plus(d, 1), n++) { const x = { ...base, all: false, id: e.id + d, day: d, a: d === s ? at(a) : 0, b: d === f ? at(b) : 1440 }; if (x.b > x.a) out.push(x); } return out; };
  async function calendar(from, to, set, fresh) {
    const key = from + to + (set.hide || []).join(); if (!fresh && cache.key === key && Date.now() - cache.at < 240000) return cache.events;
    if (!cals.length || fresh) cals = ((await g('Google Calendar', 'list_calendars', { pageSize: 100 })).calendars || []).map(c => ({ id: String(c.id), name: String(c.summary || c.id), main: !!c.primary || /@(gmail|googlemail)\.com$/.test(c.id), mine: true }));
    const out = []; let bad = null; await Promise.all(cals.filter(c => !(set.hide || []).includes(c.id)).slice(0, 10).map(async c => { try { const r = await g('Google Calendar', 'list_events', { calendarId: c.id, startTime: from + 'T00:00:00', endTime: Paul.plus(to, 1) + 'T00:00:00', orderBy: 'startTime', pageSize: 250 }, { cache: fresh ? { refresh: true } : { staleTime: 120000, gcTime: 600000 } }); (r.events || []).forEach(e => out.push(...event(e, c.id))); } catch (e) { bad = e; if (!DENIED.includes(e.code)) out.push(...cache.events.filter(x => x.cal === c.id)); } }));
    cache = { key, at: Date.now(), events: out }; if (bad && !out.length) throw bad; return out;
  }
  /* each message is read once, so a second forward from the same conversation is not missed */
  const toPaul = m => /\+paul@/i.test(JSON.stringify([m.toRecipients, m.ccRecipients, m.bccRecipients]));
  async function mail(ctx, seen, make) {
    const out = { add: [], read: [] }, main = cals.find(c => c.main); if (!main) return out; const me = (ctx.set.gmail || main.id).toLowerCase(), to = me.replace('@', '+paul@');
    const r = await g('Gmail', 'search_threads', { query: `{to:${to} deliveredto:${to}} newer_than:14d`, pageSize: 20, view: 'THREAD_VIEW_METADATA_ONLY' });
    for (const t of (r.threads || []).filter(x => /^[\w-]+$/.test(x.id) && !seen.has(`t${x.id}.${x.messageCount || 0}`)).slice(0, 10).reverse()) {
      const th = await g('Gmail', 'get_thread', { threadId: String(t.id), messageFormat: 'PLAIN_TEXT' }), all = th.messages || [], hers = all.filter(toPaul);
      for (const m of hers.length ? hers : all.slice(-1)) { if (seen.has('m' + m.id)) continue; const from = String(m.sender || ''), called = (m.addressDisplayNames || {})[from]; out.read.push('m' + m.id); out.add.push(...make({ id: 'm' + m.id, subject: m.subject, text: String(m.plaintextBody || m.snippet || ''), from: typeof called === 'string' ? called : from, own: from.toLowerCase().includes(me), url: safe(m.viewUrl || th.viewUrl) })); }
      out.read.push(`t${t.id}.${t.messageCount || 0}`);
    } return out;
  }
  const host = {
    kind: 'claude', address: () => { const m = cals.find(c => c.main); return m ? m.id.replace('@', '+paul@') : ''; },
    async load() { const [i, p, m] = await Promise.all([col('items').get(), col('projects').get(), col('meta').get()]), set = rows(m).find(x => x.id === 'settings'); if (!i.docs.length && !p.docs.length && !set) return null; on = !!(set && set.google); return { items: rows(i), projects: rows(p), set: set || {} }; },
    watch(change, setting) { for (const c of ['items', 'projects']) col(c).onSnapshot(q => { if (!q.metadata.fromCache) change(c, rows(q), q.docs.map(d => d.id)); }, () => {}); doc('meta', 'settings').onSnapshot(d => { if (d.exists && !d.metadata.fromCache) { on = !!d.data().google; setting({ ...d.data(), id: undefined }); } }, () => {}); },
    async sync(o) {
      const jobs = []; for (const k of ['projects', 'items']) for (const r of (o.put && o.put[k]) || []) jobs.push(() => (r.gone ? doc(k, r.id).delete() : doc(k, r.id).set(clean(r)))); if (o.put && o.put.set) { on = !!o.put.set.google; jobs.push(() => doc('meta', 'settings').set(clean(o.put.set))); }
      try { await Promise.all([0, 1, 2, 3].map(async n => { for (let i = n; i < jobs.length; i += 4) await jobs[i](); })); } catch { throw { say: 'Saving did not go through. Changes are still here. Trying again.' }; }
      const out = { seq: 1 }; if (!on) return out;
      try { out.events = await calendar(o.from, o.to, o.ctx.set, o.fresh); out.cals = cals; out.mail = host.address(); } catch (e) { out.notice = e.say; if (DENIED.includes(e.code)) out.events = []; }
      if (o.fresh || Date.now() - mailAt > 180000) { mailAt = Date.now(); try { Object.assign(out, await mail(o.ctx, o.seen, o.make)); } catch (e) { out.notice = out.notice || e.say; } } return out;
    },
    async google() { await g('Google Calendar', 'list_calendars', { pageSize: 100 }); await g('Gmail', 'search_threads', { query: 'newer_than:1d', pageSize: 1, view: 'THREAD_VIEW_IDS_ONLY' }); on = true; mailAt = 0; cache.at = 0; },
    async hold({ title, day, a, b }) { const r = await g('Google Calendar', 'create_event', { summary: title, startTime: `${day}T${Paul.hhmm(a)}:00`, endTime: `${day}T${Paul.hhmm(b)}:00`, description: 'Time set aside by Paul.', notificationLevel: 'NONE' }, undefined, true); cache.at = 0; return { id: String(r.id || Date.now()) + day, cal: (cals.find(c => c.main) || {}).id || '', title, day, a, b, link: safe(r.htmlLink) }; },
    async draft(subject, body) { await g('Gmail', 'create_draft', { subject, body }, undefined, true); },
    async _think(prompt, onText) { try { const r = await think(prompt, { cache: false, onText: t => { if (onText && t && t.text && !/^Thinking/.test(t.text)) onText(t.text); } }); return typeof r === 'string' ? r : r.text; } catch (e) { throw { say: WHY[e && e.code] || 'Claude did not answer. Try again.' }; } },
    think: null, files: late.files, mic: late.mic, student: s => STUDENT.test(s)
  };
  await Promise.race([late.sample, wait(1500)]); return host;
}
export { STUDENT };
