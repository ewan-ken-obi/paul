/* Paul's rules. The same file runs on the website and in Google Apps Script, so the
   morning email and the screen always agree.
   Days are 'YYYY-MM-DD' strings. Clock times are 'HH:MM' strings. Minutes count from midnight.
   c (context) = { date, min, items, projects, events, set } */
var Paul = (function () {
  'use strict';

  /* ---------- days and words ---------- */
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
  var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
  var D = function (s) { var a = s.split('-'); return new Date(Date.UTC(+a[0], a[1] - 1, +a[2], 12)); };
  var iso = function (d) { return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); };
  var plus = function (s, n) { var d = D(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  var gap = function (a, b) { return Math.round((D(b) - D(a)) / 864e5); };
  var dow = function (s) { return D(s).getUTCDay(); };
  var monday = function (s) { return plus(s, -((dow(s) + 6) % 7)); };
  var isDay = function (s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(D(s)) === s; };
  var isTime = function (s) { return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s); };
  var works = function (s, set) { return ((set && set.work) || [1, 2, 3, 4, 5]).indexOf(dow(s)) >= 0; };
  function workday(s, n, set) { var i = 0; while (n > 0 && i++ < 60) { s = plus(s, 1); if (works(s, set)) n--; } return s; }
  var mins = function (t) { return +t.slice(0, 2) * 60 + +t.slice(3); };
  var hhmm = function (m) { m = ((m % 1440) + 1440) % 1440; return p2(Math.floor(m / 60)) + ':' + p2(m % 60); };
  var clock = function (m) { m = m % 1440; var h = Math.floor(m / 60); return ((h + 11) % 12 + 1) + ':' + p2(m % 60); };          /* 2:00 */
  var short = function (m) { return clock(m).replace(':00', ''); };                                                                  /* 2 or 2:30 */
  var spoken = function (m) { return short(m) + (m % 1440 < 720 ? ' am' : ' pm'); };                                                 /* 2 pm */
  var long = function (s) { return DAYS[dow(s)] + ', ' + MONTHS[D(s).getUTCMonth()] + ' ' + D(s).getUTCDate(); };
  var brief = function (s) { return DAYS[dow(s)].slice(0, 3) + ', ' + MONTHS[D(s).getUTCMonth()].slice(0, 3) + ' ' + D(s).getUTCDate(); };
  function rel(s, t) {                                                                                                                /* how a person would say it */
    var n = gap(t, s);
    if (n === 0) return 'today'; if (n === 1) return 'tomorrow'; if (n === -1) return 'yesterday';
    if (n > 1 && n < 7) return DAYS[dow(s)]; if (n < 0 && n > -7) return DAYS[dow(s)];
    return brief(s) + (s.slice(0, 4) !== t.slice(0, 4) && Math.abs(n) > 200 ? ', ' + s.slice(0, 4) : '');
  }
  var cap = function (s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
  var lc = function (s) { return s.charAt(0).toLowerCase() + s.slice(1); };
  var VERB = /^(Ask|Call|Email|Text|Meet|Tell|Send|Read|Write|Book|Buy|Pay|See|Reply|Return|Order|Pick|Drop|Visit|Thank|Remind|Review|Finish|Submit|Sign|Check|Update|Fix|Find|Get|Give|Bring|Help|Schedule|Plan|Prepare|Prep|Draft|Print|Renew|Cancel|Confirm|Follow|The|A|An|My) /;
  var low = function (s) { return !VERB.test(s) && /^(I\b|[A-Z]{2,}|[A-Z][a-z]+('s)? [A-Z])/.test(s) ? s : lc(s); };
  var num = function (n) { return n < NUM.length ? NUM[n] : String(n); };
  var many = function (n, one, more) { return num(n) + ' ' + (n === 1 ? one : more || one + 's'); };
  var cut = function (s, n) { return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '\u2026' : s; };
  var stop = function (s) { return /[.!?\u2026]$/.test(s) ? s : s + '.'; };
  var list = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; };
  var maxDay = function (a, b) { return a > b ? a : b; };

  /* ---------- items and projects ---------- */
  var SET = { name: '', work: [1, 2, 3, 4, 5], from: '08:00', to: '17:30', ask: 3, areas: ['Work', 'School board', 'Personal'], morning: '07:30', report: '15:00', reportDay: 5 };
  var opts = function (c) { var o = {}, k; for (k in SET) o[k] = SET[k]; for (k in (c.set || {})) if (c.set[k] !== undefined && c.set[k] !== null) o[k] = c.set[k]; return o; };
  var live = function (it) { return it.kind !== 'note' && (it.state === 'open' || it.state === 'waiting' || it.state === 'someday'); };
  var proj = function (c, id) { if (!id) return null; for (var i = 0; i < c.projects.length; i++) if (c.projects[i].id === id) return c.projects[i]; return null; };
  var byOrder = function (a, b) { return (a.order || 0) - (b.order || 0) || (a.id < b.id ? -1 : 1); };
  var steps = function (c, p) { return c.items.filter(function (i) { return i.project === p.id && i.kind !== 'note' && i.state !== 'dropped'; }).sort(byOrder); };
  function next(c, p) {                                   /* the one step a project is on, worked out once for each reading of the list */
    if (c._of !== c.items) { c._of = c.items; c._next = {}; } if (c._next[p.id] === undefined) c._next[p.id] = nextOf(c, p); return c._next[p.id];
  }
  function nextOf(c, p) {
    var s = steps(c, p), o = s.filter(function (i) { return i.state === 'open'; })[0];
    if (o) return o;
    return s.filter(function (i) { return i.state === 'waiting'; }).sort(function (a, b) { return chaseDay(a, c) < chaseDay(b, c) ? -1 : 1; })[0] || null;
  }
  var made = function (it) { return it.made || '2020-01-01'; };
  var chaseDay = function (it, c) { return it.day || workday(it.since || made(it), 3, c.set); };
  var MARKS = [60, 30, 14, 7, 3, 1, 0];                   /* days before a deadline when it comes up */
  function mark(due, t, from) {
    var first = plus(due, -MARKS[0]), s = from || t, i;
    if (first > t) { do s = plus(s, 30); while (s < t); return s < first ? s : first; }
    for (i = 0; i < MARKS.length; i++) { var d = plus(due, -MARKS[i]); if (d >= t) return d; }
    return t;
  }
  var isHome = function (c, it) { var p = proj(c, it.project), a = p ? p.area : it.area; return !!a && /personal|home|family|life|house/i.test(a); };

  /* The promise: every open item has a date when it comes back, and a reason. */
  function look(it, c) {
    var t = c.date, p, n, day = '', why = '';
    if (!live(it)) return null;
    if (it.state === 'someday') return { day: maxDay(t, plus(it.seen || made(it), 30)), why: 'someday' };
    if (it.state === 'waiting') return { day: maxDay(t, chaseDay(it, c)), why: 'chase' };
    if (it.day) { day = maxDay(t, it.day); why = 'day'; }
    if (it.due) { var k = mark(it.due, t, made(it)); if (!day || k < day) { day = k; why = 'due'; } }
    if (day) return { day: day, why: why };
    p = proj(c, it.project);
    if (p && p.state === 'someday') return { day: maxDay(t, plus(p.seen || p.made || t, 30)), why: 'someday' };
    if (p && p.state === 'on') { n = next(c, p); if (n && n.id !== it.id) { var l = look(n, c); return { day: l ? l.day : t, why: 'after' }; } }
    return { day: t, why: 'when' };
  }
  function lookProject(p, c) {
    if (p.state === 'done') return null;
    if (p.state === 'someday') return { day: maxDay(c.date, plus(p.seen || p.made || c.date, 30)), why: 'someday' };
    var n = next(c, p); return n ? look(n, c) : { day: c.date, why: 'next' };
  }
  function loose(c) {                                     /* must always be empty */
    return c.items.filter(function (i) { return live(i) && !look(i, c); }).concat(c.projects.filter(function (p) { return p.state !== 'done' && !lookProject(p, c); }));
  }
  var openCount = function (c) { return c.items.filter(live).length; };
  var late = function (it, t) { return it.state === 'open' && ((it.due && it.due < t) || (it.day && it.day < t)); };
  function onDay(it, c, s) {                              /* does it belong on this day's page */
    if (it.state !== 'open' || it.kind === 'note') return false;
    if (s === c.date) return !!((it.day && it.day <= s) || (it.due && gap(s, it.due) <= 1));
    return it.day === s || (it.due === s && !(it.day && it.day <= s));
  }
  var ago = function (s, t) { var n = gap(t, s); return n < -1 && n > -7 ? 'last ' + DAYS[dow(s)] : rel(s, t); };
  function lateText(it, t) {
    if (it.due) { var n = gap(t, it.due); if (n < 0) return 'Due ' + ago(it.due, t); if (n === 0) return 'Due today'; if (n === 1) return 'Due tomorrow'; return 'Due ' + rel(it.due, t); }
    return it.day && it.day < t ? 'From ' + ago(it.day, t) : '';
  }

  /* ---------- the calendar ---------- */
  var on = function (c, s) { return c.events.filter(function (e) { return e.all ? e.day <= s && s < (e.till || plus(e.day, 1)) : e.day === s; }).sort(function (a, b) { return (a.all ? -1 : a.a) - (b.all ? -1 : b.a) || a.b - b.b; }); };
  var timed = function (c, s) { return on(c, s).filter(function (e) { return !e.all && !e.free; }); };
  function openTime(c, s, from, to) {                      /* free stretches of 20 minutes or more */
    var out = [], at = from; timed(c, s).forEach(function (e) { if (e.a - at >= 20 && at < to) out.push([at, Math.min(e.a, to)]); at = Math.max(at, e.b); });
    if (to - at >= 20) out.push([at, to]); return out;
  }
  function clashes(c, s) {
    var t = timed(c, s), out = []; for (var i = 0; i < t.length; i++) for (var j = i + 1; j < t.length; j++) if (t[j].a < t[i].b && t[i].a < t[j].b) out.push([t[i], t[j]]); return out;
  }
  var words = function (s) { return (s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(Boolean); };
  var DULL = ('the a an and or of for to in on at by with from my our your new get make do send call write read finish plan project trip work home week month year group team meeting review application page pages next last first second about into over under this that these those spring summer fall winter all some more').split(' ');
  function keys(p) { return words(p.name + ' ' + (p.also || '')).filter(function (w) { return w.length > 3 && DULL.indexOf(w) < 0; }); }
  function guess(c, text) {                                /* file it under the one project it mentions */
    var w = words(text), hit = c.projects.filter(function (p) { return p.state !== 'done' && (words(text).join(' ').indexOf(words(p.name).join(' ')) >= 0 || keys(p).some(function (k) { return w.indexOf(k) >= 0; })); });
    return hit.length === 1 ? hit[0] : null;
  }
  function meets(c, s) {                                   /* people waiting items name who are in a meeting that day */
    var out = []; c.items.forEach(function (i) {
      if (i.kind === 'note' || !i.who || (i.state !== 'waiting' && i.state !== 'open')) return; var w = i.who.toLowerCase();
      timed(c, s).forEach(function (e) { if ((' ' + words(e.title + ' ' + (e.people || '')).join(' ') + ' ').indexOf(' ' + words(w).join(' ') + ' ') >= 0) out.push({ item: i, event: e }); });
    }); return out;
  }

  /* The day set like an itinerary: meetings at their time, tasks in the open stretches between them. */
  function day(c, s) {
    var o = opts(c), now = s === c.date ? c.min : 0, from = Math.max(mins(o.from), now), to = mins(o.to), ev = on(c, s), rows = [];
    var mine = c.items.filter(function (i) { return onDay(i, c, s); }), fixed = mine.filter(function (i) { return isTime(i.time); });
    var rest = mine.filter(function (i) { return !isTime(i.time); }).sort(function (a, b) { return (rank(b, c) - rank(a, c)) || byOrder(a, b); });
    var home = works(s, c.set) && c.min < 1200 ? rest.filter(function (i) { return isHome(c, i) && !/^(call|phone|ring|book|email|text|order|pay)\b/i.test(i.text); }) : [];
    var desk = rest.filter(function (i) { return home.indexOf(i) < 0; });
    var ahead = timed(c, s).filter(function (e) { return e.b > now; }), slots = openTime({ events: ahead, date: c.date }, s, from, Math.max(to, from));
    if (!slots.length) slots = [[Math.max(from, to), 1439]];
    var left = desk.slice(), seen = {};
    slots.forEach(function (g, i) {
      var room = i === slots.length - 1 ? left.length : Math.min(left.length, Math.max(1, Math.floor((g[1] - g[0]) / 40)));
      var take = left.splice(0, room); if (!take.length) return;
      var before = ahead.filter(function (e) { return e.a >= g[1]; })[0], after = ahead.filter(function (e) { return e.b <= g[0]; }).pop();
      rows.push({ kind: 'open', at: g[0], label: before && after ? short(g[0]) + ' to ' + short(before.a) : before ? 'Before ' + short(before.a) : after ? 'After ' + short(after.b) : ev.some(function (e) { return !e.all; }) || now > mins(o.from) ? 'Next' : 'Any time', items: take });
    });
    if (home.length) rows.push({ kind: 'open', at: Math.max(to, now), label: 'Evening', items: home });
    ev.forEach(function (e) { if (e.all) rows.push({ kind: 'all', at: -1, label: 'All day', event: e }); else rows.push({ kind: 'event', at: e.a, label: clock(e.a), event: e, past: s === c.date && e.b <= c.min, ask: meets(c, s).filter(function (m) { return m.event === e; }).map(function (m) { return m.item; }) }); });
    fixed.forEach(function (i) { rows.push({ kind: 'task', at: mins(i.time), label: clock(mins(i.time)), items: [i] }); });
    var w = { all: 0, event: 1, task: 2, open: 3 };
    rows.sort(function (a, b) { return a.at - b.at || w[a.kind] - w[b.kind]; });
    var chase = [], heads = [];
    if (s === c.date) c.items.forEach(function (i) { var l = look(i, c); if (!l || l.day > s) return; if (l.why === 'chase') chase.push(i); else if (l.why === 'due' && i.state === 'open' && mine.indexOf(i) < 0) heads.push(i); });
    chase.sort(function (a, b) { return chaseDay(a, c) < chaseDay(b, c) ? -1 : 1; }); heads.sort(function (a, b) { return a.due < b.due ? -1 : 1; });
    return { rows: rows, items: mine, chase: chase, heads: heads, done: c.items.filter(function (i) { return i.state === 'done' && i.done === s && i.kind !== 'note'; }) };
  }
  function rank(it, c) { var t = c.date, n = 0; if (it.due) n += it.due < t ? 100 : it.due === t ? 80 : gap(t, it.due) <= 1 ? 60 : 10; if (it.day && it.day < t) n += 30 + Math.min(20, gap(it.day, t)); if (it.top === t) n += 200; return n; }
  function fit(c, s, len) { var o = opts(c), from = Math.max(mins(o.from), s === c.date ? Math.ceil((c.min + 5) / 15) * 15 : 0), g = openTime(c, s, from, mins(o.to)).filter(function (x) { return x[1] - x[0] >= len; })[0]; return g ? g[0] : null; }
  function load(c, s) { return c.items.filter(function (i) { return i.state === 'open' && i.day === s; }).length + timed(c, s).reduce(function (n, e) { return n + (e.b - e.a) / 60; }, 0); }
  function lightest(c, n) { var best = '', low = 1e9, s = c.date; for (var i = 0; i < n; i++) { s = workday(s, 1, c.set); var l = load(c, s) + i * 0.4; if (l < low) { low = l; best = s; } } return best; }

  /* ---------- questions ---------- */
  /* After days away the pile is one question, not many: spread it over the coming working days, four a day, deadlines first. */
  var passed = function (c) { return c.items.filter(function (i) { return i.kind !== 'note' && late(i, c.date); }); };
  function spread(c) {
    var t = c.date, s = works(t, c.set) ? t : workday(t, 1, c.set), days = [], n = {}, L = passed(c).sort(function (a, b) { return rank(b, c) - rank(a, c) || byOrder(a, b); }), ids = L.map(function (i) { return i.id; });
    for (var k = 0; k < 15; k++) { days.push(s); n[s] = c.items.filter(function (i) { return i.state === 'open' && i.kind !== 'note' && i.day === s && ids.indexOf(i.id) < 0; }).length; s = workday(s, 1, c.set); }
    return L.map(function (i) { var d = days.filter(function (x) { return n[x] < 4 && (!i.due || i.due < t || x <= i.due); })[0] || days[i.due ? 0 : days.length - 1]; n[d]++; return { id: i.id, day: d }; });
  }
  function questions(c, max) {
    var t = c.date, q = [], o = opts(c), pile = passed(c).length >= 5 && o.spread !== t;
    c.items.forEach(function (i) {
      var l = look(i, c); if (!l || l.day > t) return;
      if (i.hush && i.hush >= t) return;                                        /* already answered today */
      if (l.why === 'when') q.push({ type: 'when', id: i.id, n: 50 + 5 * Math.min(6, gap(made(i), t)) + (i.src ? 10 : 0), best: lightest(c, 4) });
      else if (l.why === 'chase') q.push({ type: 'chase', id: i.id, n: 80 + Math.min(15, gap(chaseDay(i, c), t)) });
      else if (l.why === 'someday') q.push({ type: 'someday', id: i.id, n: 10 });
      else if (i.state === 'open') { var from = i.due && i.due < t ? i.due : i.day && i.day < t ? i.day : '', wd = 0, s = from; while (s && s < t) { s = plus(s, 1); if (works(s, c.set)) wd++; } if (!(pile && from) && (wd >= 3 || (i.moved || 0) >= 3)) q.push({ type: 'stuck', id: i.id, n: 70 + Math.min(20, wd) + (i.due ? 10 : 0), best: lightest(c, 4) }); }
    });
    c.projects.forEach(function (p) { if (p.hush && p.hush >= t) return; var l = lookProject(p, c); if (!l || l.day > t) return; if (l.why === 'next') q.push({ type: 'next', project: p.id, n: 60 + (p.due && gap(t, p.due) < 21 ? 25 : 0) }); else if (p.state === 'someday') q.push({ type: 'parked', project: p.id, n: 11 }); });
    q.sort(function (a, b) { return b.n - a.n || ((a.id || a.project) < (b.id || b.project) ? -1 : 1); });
    if (max === 0) return pile ? [{ type: 'spread', n: 999 }].concat(q) : q;
    /* a fixed number a day. The last place goes to whatever has waited longest to be asked, so nothing sits for ever behind louder items. */
    var was = function (x) { var v = (x.id ? c.items : c.projects).filter(function (y) { return y.id === (x.id || x.project); })[0]; return (v && v.asked) || ''; };
    var used = c.items.concat(c.projects).filter(function (y) { return y.asked === t; }).length, shown = q.filter(function (x) { return was(x) === t; }), rest = q.filter(function (x) { return was(x) !== t; }), room = (max || o.ask) - used - (pile ? 1 : 0);
    if (room > 0 && rest.length <= room) shown = shown.concat(rest);
    else if (room > 0) { var top = rest.slice(0, room - 1), tail = rest.slice(room - 1).sort(function (a, b) { return was(a) < was(b) ? -1 : was(a) > was(b) ? 1 : b.n - a.n; }); shown = shown.concat(top, tail[0]); }
    shown.sort(function (a, b) { return b.n - a.n; });
    return pile ? [{ type: 'spread', n: 999 }].concat(shown.slice(0, (max || o.ask) - 1)) : shown;
  }
  function askText(q, c) {
    var i = c.items.filter(function (x) { return x.id === q.id; })[0], p = proj(c, q.project), t = c.date;
    if (q.type === 'spread') return many(passed(c).length, 'thing') + ' have passed their day. Spread them over the coming days, four a day, deadlines first?';
    if (q.type === 'when') return 'When should this happen: ' + low(i.text) + '?';
    if (q.type === 'chase') return (i.who ? i.who + ' has had this since ' : 'Waiting since ') + rel(i.since || made(i), t) + ': ' + low(i.text) + '.';
    if (q.type === 'stuck') return (i.moved >= 3 ? 'Moved ' + num(i.moved).toLowerCase() + ' times: ' : (i.due && i.due < t ? 'Due ' + ago(i.due, t) + ' and still open: ' : 'Open since ' + ago(i.day, t) + ': ')) + low(i.text) + '.';
    if (q.type === 'next') return 'What is the next step on ' + p.name + '?';
    if (q.type === 'someday') return 'Still want this one day: ' + low(i.text) + '?';
    if (q.type === 'parked') return p.name + ' has been parked for a month. Bring it back?';
    return '';
  }
  /* Three days without an answer: Paul picks the lightest working day himself and says so. */
  function settle(c) {
    var out = [], t = c.date, mine = { date: t, min: c.min, items: c.items.slice(), projects: c.projects, events: c.events, set: c.set };
    c.items.forEach(function (i, at) { var l = look(i, c); if (l && l.why === 'when' && gap(made(i), t) >= 3) { var d = lightest(mine, 5); out.push({ id: i.id, day: d, by: t }); var copy = {}; for (var k in i) copy[k] = i[k]; copy.day = d; mine.items[at] = copy; } });
    return out;
  }

  /* ---------- the note at the top ---------- */
  var hello = function (c) { var o = opts(c), w = c.min < 720 ? 'Good morning' : c.min < 1020 ? 'Good afternoon' : 'Good evening'; return w + (o.name ? ', ' + o.name : '') + '.'; };
  function note(c) {
    var t = c.date, o = opts(c), wk = works(t, c.set), every = timed(c, t), eve = every.filter(function (e) { return wk && e.a >= mins(o.to) && e.a > c.min; })[0];
    var all = every.filter(function (e) { return !wk || e.a < mins(o.to); }), ahead = all.filter(function (e) { return e.a > c.min; }), nowOn = all.filter(function (e) { return e.a <= c.min && e.b > c.min; })[0], word = wk ? 'meeting' : 'thing on the calendar', words2 = wk ? 'meetings' : 'things on the calendar';
    var d = day(c, t), left = d.items, lines = [], n = ahead.length, last = all.length ? Math.max.apply(null, all.map(function (e) { return e.b; })) : 0;
    var over = left.filter(function (i) { return late(i, t); }).sort(function (a, b) { return rank(b, c) - rank(a, c); });
    if (nowOn) lines.push('You are in ' + nowOn.title + ' until ' + short(nowOn.b) + '.');
    else if (!all.length) lines.push(c.min < 720 ? 'No meetings today.' : left.length ? 'Nothing else on the calendar today.' : '');
    else if (n) { var fresh = n === all.length; lines.push(n === 1 ? (fresh ? 'One ' + word + ' today, at ' + short(ahead[0].a) + '.' : 'One ' + word + ' left, at ' + short(ahead[0].a) + '.') : (fresh ? many(n, word, words2) + ' today, the first at ' : many(n, word, words2) + ' left, the next at ') + short(ahead[0].a) + (last < mins(o.to) - 45 ? ', and nothing after ' + short(last) : '') + '.'); }
    else if (c.min < mins(o.to)) lines.push('No more meetings today.');
    if (eve) lines[lines.length - 1] = (lines[lines.length - 1] || '') + ' ' + eve.title + ' is at ' + short(eve.a) + '.';
    if (over.length === 1) lines.push((over[0].due && over[0].due < t ? 'Due ' + ago(over[0].due, t) + ' and still open: ' : 'Still open from ' + ago(over[0].day, t) + ': ') + low(stop(over[0].text)));
    else if (over.length > 1) { var old = over.map(function (i) { return i.due && i.due < t ? i.due : i.day; }).sort()[0]; lines.push(many(over.length, 'thing') + ' are late, the oldest from ' + ago(old, t) + '.'); }
    var m = meets(c, t).filter(function (x) { return x.event.b > c.min; })[0];
    if (m) lines.push('You see ' + m.item.who + ' at ' + short(m.event.a) + (m.item.state === 'waiting' ? '. Still owed: ' : '. To raise: ') + low(stop(m.item.text)));
    var cl = clashes(c, t).concat(clashes(c, plus(t, 1)))[0];
    if (cl) lines.push(cl[0].title + ' and ' + cl[1].title + ' overlap ' + rel(cl[0].day, t) + ' at ' + short(cl[1].a) + '.');
    var pd = c.projects.filter(function (p) { return p.state === 'on' && p.due && gap(t, p.due) >= 0 && gap(t, p.due) <= 10; }).sort(function (a, b) { return a.due < b.due ? -1 : 1; })[0];
    if (pd) { var ls = steps(c, pd).filter(function (i) { return i.state !== 'done' && i.state !== 'someday'; }).length; lines.push(pd.name + ' is due ' + rel(pd.due, t) + (ls ? ', with ' + many(ls, 'step').toLowerCase() + ' left.' : '.')); }
    var soon = c.items.filter(function (i) { return i.state === 'open' && i.due && gap(t, i.due) > 1 && gap(t, i.due) <= 3 && !onDay(i, c, t); })[0];
    if (soon) lines.push('Due ' + rel(soon.due, t) + ': ' + low(stop(soon.text)));
    var by = c.items.filter(function (i) { return i.state === 'open' && i.by === t && i.day; });
    if (by.length) lines.push(by.length === 1 ? 'This had no day, so it is set for ' + rel(by[0].day, t) + ': ' + low(stop(by[0].text)) : many(by.length, 'thing') + ' had no day. Each now has one.');
    lines = lines.filter(Boolean);
    if (!left.length && (c.min >= 720 || !all.length)) {
      var tm = plus(t, 1), e1 = timed(c, tm)[0], ct = c.items.filter(function (i) { return onDay(i, c, tm); }).length, dn = d.done.length;
      lines = [dn ? 'That is everything for today. ' + many(dn, 'thing') + ' done.' : 'Nothing is set for today.'].concat(lines.filter(function (x) { return / left, | is at |^You are in|^You see/.test(x); }).slice(0, 2));
      if (c.min >= 720 && (e1 || ct)) lines.push('Tomorrow ' + (e1 ? 'starts at ' + short(e1.a) + ' with ' + e1.title + (ct ? ', and has ' + many(ct, 'thing').toLowerCase() + ' to do.' : '.') : 'has ' + many(ct, 'thing').toLowerCase() + ' to do.'));
    }
    return { hello: hello(c), lines: lines.slice(0, 4) };
  }
  function promise(c) {
    var n = openCount(c), l = loose(c).length;
    if (!n) return 'Nothing is open.';
    return (n === 1 ? 'One thing is open and it has a date to come back.' : num(n) + ' things are open and every one has a date to come back.') + (l ? ' ' + l + ' to check.' : '');
  }
  function file(c, from, n) {                              /* what comes back on each of the next n days */
    var out = {}, i; for (i = 0; i < n; i++) out[plus(from, i)] = [];
    c.items.forEach(function (x) { var l = look(x, c); if (l && l.why !== 'after' && out[l.day]) out[l.day].push(x); }); return out;
  }

  /* ---------- plain words to an item ---------- */
  var DAYW = '(sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?', MONW = '(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
  var dn = function (w) { return ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'].indexOf(w.toLowerCase().slice(0, 2)); };
  var coming = function (n, t) { return plus(t, ((n - dow(t) + 7) % 7) || 7); };
  /* Said aloud there are no commas or question marks, numbers are words, and half of it is about something already on the list. */
  var HOUR = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve', hourOf = function (w) { return /^\d/.test(w) ? +w : HOUR.split('|').indexOf(w.toLowerCase()) + 1; };
  var AMOUNT = { a: 1, an: 1, 'half an': 0.5, 'quarter of an': 0.25, 'a quarter of an': 0.25, 'a couple of': 2, fifteen: 15, twenty: 20, 'twenty five': 25, thirty: 30, forty: 40, 'forty five': 45, fifty: 50 }, STEP = { five: 5, ten: 10, twenty: 20, 'twenty five': 25 };
  var AWAY = 'today|tonight|tomorrow|next |this |in |at |noon|the \\d|\\d|mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec';
  var ASK = new RegExp('^ (?:' + ["what(?:'s| is| are) (?:on|next|left|late|overdue|due|open|coming|happening|planned|my|today|tomorrow)\\b", "what(?:'s| is| are) .*\\b(?:today|tomorrow|this week|next week|(?:mon|tues|wednes|thurs|fri|satur|sun)day) $", 'what (?:do|have|did|am|should) i\\b', 'who (?:owes|am i|do i|have i)\\b', 'when (?:is|do|am|does|are) ', 'where (?:is|am|do) ', 'am i\\b', 'do i (?:have|need|owe)\\b', 'is (?:there|anything)\\b', 'are there\\b', 'anything (?:late|due|on|left|else|today|tomorrow|for me)\\b', '(?:read|tell|give|show) me (?:my (?:list|day|tasks)|the (?:list|day)|today|tomorrow|what)\\b'].join('|') + ')', 'i');
  var PAST = { called: 'call', emailed: 'email', texted: 'text', wrote: 'write', sent: 'send', paid: 'pay', bought: 'buy', booked: 'book', returned: 'return', ordered: 'order', read: 'read', submitted: 'submit', signed: 'sign', renewed: 'renew', fixed: 'fix', cleaned: 'clean', met: 'meet', asked: 'ask', told: 'tell', reviewed: 'review', cancelled: 'cancel', canceled: 'cancel', confirmed: 'confirm', replied: 'reply', washed: 'wash', filed: 'file', printed: 'print', scheduled: 'schedule', watered: 'water', took: 'take', made: 'make', got: 'get', gave: 'give', updated: 'update', checked: 'check', visited: 'visit', thanked: 'thank', changed: 'change', picked: 'pick', dropped: 'drop', brought: 'bring', drafted: 'draft', prepared: 'prepare' };
  /* several things in one breath: a new line, a semicolon, or the words "and also" */
  var split = function (text) { return String(text || '').split(/\s*(?:[\n\r]+|;|,?\s+and also\s|,?\s+and then also\s)\s*/i).map(function (x) { return x.trim(); }).filter(Boolean); };
  function parse(text, c) {
    var t = c.date, r = { kind: 'task', text: '', day: '', time: '', due: '', rep: '', project: '', who: '', state: 'open', miss: '' };
    var s = ' ' + String(text || '').replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim() + ' ', by = false, eve = /\b(tonight|evening|dinner|supper|drinks|movie|concert|choir|party|reservation|book (a )?table|parent night)\b/i.test(s), m;
    s = s.replace(new RegExp(' (at |by )?(?:a )?(quarter|half) (past|after|to|till) (' + HOUR + '|\\d{1,2})(?= (?!date|people|[a-z]+s ))', 'i'), function (a, b, q, w, h) { h = hourOf(h); var past = /past|after/i.test(w), half = /half/i.test(q); if (h < 1 || h > 12 || (half && !past)) return a; return ' at ' + (past ? h : h === 1 ? 12 : h - 1) + (half ? ':30' : past ? ':15' : ':45'); })
      .replace(new RegExp(' at (five|ten|twenty five|twenty|\\d{1,2}) (past|after|to|till) (' + HOUR + '|\\d{1,2})(?= )', 'i'), function (a, n, w, h) { h = hourOf(h); n = STEP[n.toLowerCase()] || +n; if (!n || n > 29 || h < 1 || h > 12) return a; return ' at ' + (/past|after/i.test(w) ? h + ':' + p2(n) : (h === 1 ? 12 : h - 1) + ':' + p2(60 - n)); })
      .replace(new RegExp(' at (' + HOUR + ')( thirty| fifteen| forty five)?(?= )', 'i'), function (a, h, m2) { return ' at ' + hourOf(h) + (m2 ? ':' + { thirty: '30', fifteen: '15', 'forty five': '45' }[m2.trim().toLowerCase()] : ''); })
      .replace(new RegExp(' (?:(?:at|by|around) )?(' + HOUR + "|\\d{1,2}) o'? ?clock(?= )", 'i'), function (a, h) { return ' at ' + hourOf(h); })
      .replace(new RegExp(' by (' + HOUR + '|\\d{1,2})(?= (?:$|today|tonight|tomorrow|on ' + DAYW + '|' + DAYW + ' $))', 'i'), function (a, h) { h = hourOf(h); return h >= 1 && h <= 12 ? ' at ' + h : a; })
      .replace(/ at (\d{1,2}(?::\d{2})?) (?:in the (morning|afternoon|evening)|at night)(?= )/i, function (a, h, w) { return ' at ' + h + (/morning/i.test(w || '') ? 'am' : 'pm'); });
    var eat = function (re, fn) { s = s.replace(re, function () { var a = arguments, L = a.length; back = a[L - 1].slice(0, a[L - 2]); rest = a[L - 1].slice(a[L - 2] + a[0].length).trim(); return fn.apply(null, a) === false ? a[0] : ' '; }); };
    var back = '', rest = '', the = function () { return / (the|a|an|my|our|your)$/i.test(back); };
    var date = function (d, b) { if (!isDay(d)) return false; if (b) { if (r.due) return false; r.due = d; } else { if (r.day) return false; r.day = d; } };
    var told = false, start = function (re, to) { var x = s.replace(re, to === undefined ? ' ' : to), y = x !== s; s = x; return y; };
    start(/^ (?:(?:um+|uh+|er|oh|ok|okay|also|and also|and then|please),? |so, )+(?=\S)/i);
    if (start(/^ (?:(?:hey|hi|hello|please|can you|could you|will you),? )*(?:tell|ask) paul(?: know)?(?:,| to| that|:)? (?=\S)/i) || start(/^ (?:hey|hi|hello),? paul[,:]? (?=\S)/i)) told = true;
    else start(/^ paul(?:[,:] ?| (?!(?:owes?|is|was|has|had|wants?|needs?|will|would|said|says|asked|sent|gave|and|or|about|at|on|to|for|from|in|with|still)\b|[\w'-]+ (?:still )?(?:owes|has|wants|needs|said|asked|sent)\b))(?=\S)/i);
    var asked = start(/^ (?:please )?(?:can you |could you |will you )?remind me (?:to |about |that )?/i) || start(/^ (?:please )?(?:can you |could you |will you )?(?:set|set up|make|create|add|put in|start) (?:a |an |another )?(?:new )?(?:reminder|task|to ?do)(?: (?:called|named|that says))?(?::|,)? (?:to |about |that )?/i);
    if (asked) start(new RegExp('^ (?:for|on) (?=' + AWAY + ')', 'i'));
    if (!asked) start(/^ (?:please )?(?:can you |could you )?(?:i need to |i have to |i should |i must |i've got to |i(?:'ve)? got to |i gotta |i want to |i'd like to |we need to |we have to |don't (?:let me )?forget (?:to |about )?|remember to |make sure (?:to |i |that i )?|todo:? |to do: ?)/i);
    start(/^ (?:add|put) (.+?) (?:to|on|onto|in) (?:my|the|paul's|our) (?:to[ -]?do |task )?list(?: (?:for|on))?(?= )/i, function (a, x) { return ' ' + x + (/(?:for|on)$/i.test(a) ? ' on' : ''); });
    if (/\?\s*$/.test(s) || ASK.test(s)) { r.kind = 'ask'; r.text = s.trim(); return r; }
    var means = function (kind, i) { r.kind = kind; r.hit = i.id; r.text = i.text; return r; }, named = function (w) { return find(c, w); };
    if ((m = s.match(/^ (?:done|finished|completed|did)(?: with)?:? (.+)$/i)) || (m = s.match(/^ (?:mark|set|check|tick|cross) (.+?) (?:as |is |to )?(?:done|finished|complete|completed|off) $/i)) || (m = s.match(/^ (?:check|tick|cross) off (.+)$/i))) { r.kind = 'done'; r.text = m[1].trim(); return r; }
    if ((m = s.match(/^ (.+?) (?:is|are|has been|have been|got) (?:all |now |already )?(?:done|finished|complete|completed|sorted|paid|sent|handled|taken care of) $/i)) && (m = named(m[1]))) return means('done', m);
    if ((m = s.match(/^ i(?:'ve| have)?(?: just| already| finally)? (?:done|did|finished|completed)(?: with)? (.+)$/i))) { if (named(m[1])) return means('done', named(m[1])); r.kind = 'note'; }
    else if ((m = s.match(/^ (i|we|[\w.'-]{2,20})(?:'ve| have| has)?(?: just| already| finally)? ([a-z]+) (.+)$/i)) && PAST[m[2].toLowerCase()] && !/^(my|the|a|an|to|for|and|of)$/i.test(m[1])) {      /* "I called the plumber", "Dana sent the travel line" */
      var mine = /^(i|we)$/i.test(m[1]), verb = PAST[m[2].toLowerCase()], who = m[1].toLowerCase(), done = find({ items: c.items.filter(function (i) { return mine ? words(i.text)[0] === verb : i.state === 'waiting' && (i.who || '').toLowerCase().split(' ')[0] === who; }) }, m[3]);
      if (done) return means('done', done); if (mine) r.kind = 'note';
    }
    if ((m = s.match(/^ (?:take|remove|delete|drop|scratch|strike|cross) (.+?) (?:off|from) (?:of )?(?:the|my|paul's|our) (?:to[ -]?do |task )?list $/i))) { r.kind = 'drop'; r.text = m[1].trim(); return r; }
    if ((m = s.match(/^ (?:forget|never ?mind|scrap) (?:about )?(.+)$/i)) && named(m[1])) return means('drop', named(m[1]));
    if ((m = s.match(/^ (?:move|push|reschedule|bump|postpone|delay|snooze|shift|put off|push back) (.+?) (?:back )?(?:to|until|till) (.+)$/i)) || (m = s.match(/^ (?:put|push) (.+?) (?:off|back) (?:to|until|till) (.+)$/i))) { var sub = parse('x ' + m[2], c); if ((sub.day || sub.due) && sub.text === 'X') { r.kind = 'move'; r.text = m[1].trim(); r.day = sub.day || sub.due; r.time = sub.time; return r; } }
    start(new RegExp('^ put (?!.*\\b(?:out|away|up|back|down|into|together|off|through|aside)\\b)(.+?) (?:on|for) (?=' + AWAY + ')', 'i'), ' $1 on ');
    if ((m = s.match(/^ (?:new |start (?:a )?(?:new )?)project:? (.+)$/i))) { r.kind = 'project'; s = ' ' + m[1] + ' '; }
    else if ((m = s.match(/^ (?:note:|note to self:?|note that|(?:make|take|add|write) a (?:quick )?note(?: to self)?(?: that| about| of|:|,)?|-|\u2013|\u2022) ?(.+)$/i))) { r.kind = 'note'; s = ' ' + m[1] + ' '; }
    else if (/^ (?:(?:i|i've) (?:just )?(?:had|have|got) (?:an|another|this) idea|(?:an |another |new )?idea(?::|,| for| about| is| a | an | the ))/i.test(s)) r.kind = 'note';
    if (r.kind === 'task') {
      if ((m = s.match(/^ (?:i'm |im |am )?(?:still )?waiting (?:for|on) ([^:]+?)(?::| for | about | to (?=send|give|reply|confirm|finish|call|sign|return|review|get)) ?(.+)$/i))) { r.state = 'waiting'; r.who = cap(m[1].trim()); s = ' ' + m[2].replace(/^(the|a|an) /i, '') + ' '; }
      else if ((m = s.match(/^ ([\w.' -]{2,30}?) (?:still )?owes me (.+)$/i))) { r.state = 'waiting'; r.who = cap(m[1].trim()); s = ' ' + m[2].replace(/^(the|a|an) /i, '') + ' '; }
    }
    if (r.kind === 'note') { r.text = cap(s.trim()); eat(/ #([\w-]+)(?= )/, function (a, w) { var p = findProject(c, w); if (p) { r.project = p.id; r.text = cap(s.replace(a, ' ').trim()); } return false; }); if (!r.project) { var gp = guess(c, r.text); if (gp) r.project = gp.id; } return r; }
    eat(/ #([\w-]+)(?= )/, function (a, w) { var p = findProject(c, w); if (!p) { r.miss = w; return false; } r.project = p.id; });
    eat(/ @([\w.-]+)(?= )/, function (a, w) { r.who = cap(w.replace(/_/g, ' ')); });
    /* repeats */
    eat(new RegExp(' (?:every|each) (other )?(?:' + DAYW + '|(day|weekday|workday|week|month|year|morning|evening))(?= )', 'i'), function (a, oth, d, u) { u = (u || '').toLowerCase(); r.rep = d ? (oth ? '2week' : 'week') : u === 'weekday' || u === 'workday' ? 'workday' : u === 'morning' || u === 'evening' ? 'day' : oth && u === 'week' ? '2week' : u; if (d) date(coming(dn(d), plus(t, -1)) < t ? t : coming(dn(d), plus(t, -1))); if (u === 'evening') eve = true; });
    eat(/ (daily|weekly|monthly|yearly|annually)(?= )/i, function (a, w) { if (r.rep) return false; r.rep = { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year', annually: 'year' }[w.toLowerCase()]; });
    /* from now */
    eat(new RegExp(' in (half an|(?:a )?quarter of an|a couple of|an?|' + HOUR + '|fifteen|twenty five|twenty|thirty|forty five|forty|fifty|\\d{1,3})(?: more)? (minute|min|hour|hr)s?( and a half)?(?= )', 'i'), function (a, n, u, h) { if (!asked && !told && /^ (?:run|walk|swim|bike|ride|finish|complete|cook|learn|read|write|make|do)\b/i.test(back)) return false; n = n.toLowerCase(); n = (AMOUNT[n] || hourOf(n) || +n) + (h ? 0.5 : 0); if (!n) return false; var x = c.min + Math.round(n * (/^h/i.test(u) ? 60 : 1)); r.time = hhmm(x); r.day = plus(t, Math.floor(x / 1440)); });
    /* clock times */
    eat(/ (?:at |@ ?|by |before |around )?(\d{1,2})(?::(\d{2}))? ?([ap])\.?m\.?(?= )/i, function (a, h, mm, ap) { h = +h; if (h > 12 || h < 1 || +(mm || 0) > 59) return false; r.time = hhmm((h % 12 + (/p/i.test(ap) ? 12 : 0)) * 60 + +(mm || 0)); });
    if (!r.time) eat(/ (?:at |@ ?)(\d{1,2})(?::(\d{2}))?(?= )/i, function (a, h, mm) { h = +h; mm = +(mm || 0); if (h > 23 || mm > 59) return false; if (h < 7 || (eve && h < 12)) h += h && h < 12 ? 12 : 0; r.time = hhmm(h * 60 + mm); });
    if (!r.time) eat(/ (\d{1,2}):(\d{2})(?= )/, function (a, h, mm) { h = +h; if (h > 23 || +mm > 59) return false; if (h < 7 || (eve && h < 12)) h += h ? 12 : 0; r.time = hhmm(h * 60 + +mm); });
    if (!r.time) eat(/ (?:at )?(noon|midday)(?= )/i, function () { r.time = '12:00'; });
    /* days: "by" makes a deadline, anything else is the day to do it */
    var B = '(?:(by|due|before|no later than|deadline|for)(?: on)?(?: the)? |(?:on|from|starting)(?: the)? )?';
    var isBy = function (b) { return !!b; }, keep = function (b, ok) { return ok === false || /^for$/i.test(b || '') ? false : ok; };
    eat(new RegExp(' ' + B + 'yesterday(?= )', 'i'), function (a, b) { return date(plus(t, -1), isBy(b)); });
    eat(new RegExp(' ' + B + '(today|tonight|tomorrow night|tomorrow morning|tomorrow afternoon|tomorrow|tmrw|tmr)(?= )', 'i'), function (a, b, w) { if (/night/i.test(w) && !r.time) r.time = ''; return date(/^to(day|night)/i.test(w) ? t : plus(t, 1), isBy(b)); });
    eat(/ this (morning|afternoon|evening)(?= )/i, function () { return date(t); });
    eat(new RegExp(' ' + B + '(?:end of (?:the )?|eo)(day|week|month|year|d|w|m|y)(?= )', 'i'), function (a, b, w) { w = w.toLowerCase().charAt(0); var x = D(t); return date(w === 'd' ? t : w === 'w' ? (dow(t) === 5 ? t : coming(5, t)) : w === 'm' ? iso(new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0, 12))) : x.getUTCFullYear() + '-12-31', true); });
    eat(new RegExp(' ' + B + '(?:this |the )?weekend(?= )', 'i'), function (a, b) { return date(dow(t) === 6 || dow(t) === 0 ? t : coming(6, t), isBy(b)); });
    eat(new RegExp(' ' + B + 'next week(?= )', 'i'), function (a, b) { return date(plus(monday(t), b ? 11 : 7), isBy(b)); });
    eat(new RegExp(' ' + B + 'next month(?= )', 'i'), function (a, b) { var x = D(t); return date(iso(new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 1, 12))), isBy(b)); });
    eat(/ in (a|an|one|two|three|four|five|six|\d{1,3}) (day|week|month)s?(?= )/i, function (a, n, u) { n = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 }[n.toLowerCase()] || +n; if (/^m/i.test(u)) return date(addMonths(t, n)); return date(plus(t, n * (/^w/i.test(u) ? 7 : 1))); });
    eat(new RegExp(' ' + B + MONW + ' (\\d{1,2})(?:st|nd|rd|th)?(?:,? (20\\d\\d))?(?= )', 'gi'), function (a, b, mo, d, y) { if (!b && the()) return false; return keep(b, date(future(mo, d, y, t), isBy(b))); });
    eat(new RegExp(' ' + B + '(\\d{1,2})(?:st|nd|rd|th)? (?:of )?' + MONW + '(?:,? (20\\d\\d))?(?= )', 'i'), function (a, b, d, mo, y) { if (!b && the()) return false; return keep(b, date(future(mo, d, y, t), isBy(b))); });
    eat(new RegExp(' ' + B + '(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?(?= )', 'i'), function (a, b, mo, d, y) { if (+mo > 12) return false; return date(future(MONTHS[mo - 1], d, y ? (+y < 100 ? 2000 + +y : +y) : 0, t), isBy(b)); });
    eat(new RegExp(' ' + B + '(next |this |coming )?' + DAYW + '(?= )', 'gi'), function (a, b, nx, d) { var bare = !/ (by|due|before|on|from|starting|for|next|this|coming) /i.test(a); if (bare && rest && (the() || !/day$/i.test(a.trim())) && !/^(at |by |\\d|$)/i.test(rest)) return false; var x = coming(dn(d), t); if (/^next/i.test(nx || '') && x < plus(monday(t), 7)) x = plus(x, 7); return keep(b, date(x, isBy(b))); });
    eat(/ (?:(by|due|before) |on |for )?the (\d{1,2})(?:st|nd|rd|th)(?= )/i, function (a, b, d) { if (!/ (by|due|before|on|for) /i.test(a) && rest) return false; return date(dayOfMonth(+d, t), isBy(b)); });
    if (r.rep === 'month') eat(/ (?:on )?(?:the )?(\d{1,2})(?:st|nd|rd|th)(?= )/i, function (a, d) { return date(dayOfMonth(+d, t)); });
    eat(/ (?:maybe )?(someday|some day|one day|eventually)(?= )/i, function () { r.state = 'someday'; });
    if (r.rep && !r.day) r.day = r.due || (r.rep === 'workday' && !works(t, c.set) ? workday(t, 1, c.set) : t);
    if (r.time && !r.day && !r.due) r.day = r.time > hhmm(c.min) ? t : plus(t, 1);
    if (r.time && !r.day && r.due) r.day = r.due;
    if (/\b(tonight|this evening)\b/i.test(String(text)) && !r.day && !r.due) r.day = t;
    s = s.replace(/\s+/g, ' ').trim().replace(/^[,;:\-\s]+|[,;:\-\s]+$/g, '').replace(/ (at|on|by|for|due|before|and)$/i, '');
    s = s.replace(asked ? /^(?:to|that|about) (?=\S)/i : /^to (?!do\b|whom\b)(?=[a-z])/i, '');
    if (r.kind === 'task' && !r.project) { m = s.match(/^([\w' ]{3,40}): (.+)$/); var pp = m && findProject(c, m[1], true); if (pp) { r.project = pp.id; s = m[2]; } }
    if (r.kind === 'task' && !r.project) { var g = guess(c, s); if (g) { r.project = g.id; r.filed = true; } }
    if (!r.who) { m = s.match(/\b(?:[Aa]sk|[Tt]ell|[Ee]mail|[Tt]ext|[Cc]all|[Rr]emind|[Tt]hank|[Mm]eet|[Ss]ee|[Nn]udge|[Ww]rite to|[Ff]ollow up with|[Cc]heck with|[Rr]eply to|[Tt]alk to|[Ss]end) ([A-Z][a-z]+(?: [A-Z][a-z]+)?)\b/); if (m && DAYS.concat(MONTHS).indexOf(m[1]) < 0) r.who = m[1]; else { var ks = people(c); for (var i = 0; i < ks.length; i++) if ((' ' + words(s).join(' ') + ' ').indexOf(' ' + ks[i].toLowerCase() + ' ') >= 0) { r.who = ks[i]; break; } } }
    r.text = cap(s); if (r.kind === 'project') { r.due = r.due || r.day; r.day = ''; }
    return r;
  }
  /* ---------- a message sent to Paul ---------- */
  /* What was typed on top becomes the tasks. The forwarded part, the greeting and the signature stay in the mail. */
  var STUDENT = /\b(student\s*(id|number|#)|ferpa|transcripts?|account hold|enrollment hold|registration hold|financial aid)\b/i;
  var CUTS = [/^-{3,}\s*(forwarded|original) message\s*-{3,}/im, /^_{8,}\s*$/m, /^begin forwarded message:/im, /^\s*>?\s*\*?from:\*?\s.+$/im, /^on .+ wrote:\s*$/im];
  var BYE = /^(?:-- ?|(?:many |with |kind |best |warm |all |my )*(?:thanks|thank you|thx|best|regards|sincerely|cheers|warmly|yours|yours truly)(?: (?:so much|again|a lot|in advance))?[\s,.!-]*|(?:sent from|get outlook for) .*)$/i, HI = /^(?:hi|hello|hey|dear|good (?:morning|afternoon|evening))(?: [\w.'-]+){0,3}[\s,.!-]*$/i;
  function mail(c, m) {                                    /* m = { subject, text, from, own, url }. Gives one step for each line, taken in turn, since a line can be about the one before it */
    var one = function (o) { return [function () { return { item: o }; }]; };
    var raw = String(m.subject || '').trim(), passed = /^(fwd?|fw|re):/i.test(raw), subject = raw.replace(/^((fwd?|fw|re):\s*)+/i, '').slice(0, 200) || 'No subject', s = String(m.text || '').replace(/\r/g, '').replace(/\u00a0/g, ' '), at = -1;
    CUTS.forEach(function (re) { var i = s.search(re); if (i >= 0 && (at < 0 || i < at)) at = i; });
    var top = (at < 0 ? s : s.slice(0, at)).trim().slice(0, 6000), under = at < 0 ? '' : s.slice(at, at + 4000), f = under.match(/^\s*>?\s*\*?from:\*?\s*(.+)$/im), src = { k: m.own && /^for paul$/i.test(subject) ? 'Claude' : 'Email', subject: subject, from: f ? f[1].replace(/<.*>|\[mailto:.*\]/g, '').replace(/["*]/g, '').trim().slice(0, 80) : '', url: /^https:\/\//.test(m.url || '') ? m.url : '' };
    if (c.set.hold !== false && STUDENT.test(subject + '\n' + top + '\n' + under)) return one({ text: 'Open a held email', src: { k: 'Email', held: 1, subject: 'It may hold student records, so nothing was copied here.', url: src.url } });
    var name = words(String(m.from || '').replace(/<.*>/, '').replace(/\S+@\S+/g, '')), lines = [], all = top.split('\n'), i, x;
    for (i = 0; i < all.length; i++) {
      x = all[i].replace(/^[\s\-*\u2022\d.)]+(?=\D)/, '').trim(); if (BYE.test(all[i].trim())) break; var w = words(x);
      if (name.length > 1 && w.length <= name.length + 4 && name.every(function (n) { return w.indexOf(n) >= 0; }) && (lines.length || i > 0)) break;                        /* her own name on a line: the signature starts */
      if (x.length > 1 && !HI.test(x)) lines.push(x);
    }
    lines = lines.slice(0, passed || under ? 6 : 40);
    if (!lines.length && m.own && !passed && !under && raw) lines = [subject];                                                                                            /* a note to self with only a subject */
    if (!lines.length) return one({ text: 'Answer \u201c' + subject + '\u201d', project: (guess(c, subject) || {}).id || '', src: src });
    return lines.map(function (x) { return function (c) {
      var p = parse(x, c), known = p.kind === 'done' || p.kind === 'move' || p.kind === 'drop';
      if (m.own && p.text && p.kind !== 'ask' && (!known || meant(c, p))) return { tell: x, src: src };                                                                    /* only her own mail can finish or move something */
      if ((p.kind !== 'task' && p.kind !== 'note') || !p.text) p = { kind: 'task', text: x, state: 'open' };
      return { item: { text: cap(p.text), kind: p.kind, state: p.state, day: p.day || '', time: p.time || '', due: p.due || '', rep: p.rep || '', who: p.who || '', project: p.project || (guess(c, subject) || {}).id || '', since: p.state === 'waiting' ? c.date : '', src: src } };
    }; });
  }
  var untag = function (text, w) { return cap(text.replace(new RegExp('\\s*#' + w.replace(/[^\w-]/g, '') + '\\b', 'i'), '').trim()); };
  function future(mo, d, y, t) { var i = MONTHS.map(function (x) { return x.slice(0, 3).toLowerCase(); }).indexOf(mo.toLowerCase().slice(0, 3)), yy = y ? +y : +t.slice(0, 4), s = yy + '-' + p2(i + 1) + '-' + p2(+d); if (!isDay(s)) return ''; if (!y && s < t) s = (yy + 1) + s.slice(4); return isDay(s) ? s : ''; }
  function dayOfMonth(d, t) { var x = D(t), y = x.getUTCFullYear(), m = x.getUTCMonth(); for (var i = 0; i < 13; i++) { var s = iso(new Date(Date.UTC(y, m + i, d, 12))); if (+s.slice(8) === d && s >= t) return s; } return ''; }
  function addMonths(s, n, keep) { var x = D(s), d = keep || x.getUTCDate(), y = x.getUTCFullYear(), m = x.getUTCMonth() + n, last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return iso(new Date(Date.UTC(y, m, Math.min(d, last), 12))); }
  function people(c) { var out = []; c.items.forEach(function (i) { if (i.who && out.indexOf(i.who) < 0) out.push(i.who); }); return out; }
  function findProject(c, w, whole) {
    var k = words(w).join(''), ps = c.projects.filter(function (p) { return p.state !== 'done'; }), n = function (p) { return words(p.name).join(''); }; if (!k) return null;
    return ps.filter(function (p) { return n(p) === k; })[0] || ps.filter(function (p) { return n(p).indexOf(k) === 0; })[0] || ps.filter(function (p) { return keys(p).indexOf(words(w)[0]) >= 0 && (!whole || words(w).length < 3); })[0] || (whole ? null : ps.filter(function (p) { return n(p).indexOf(k) >= 0; })[0]) || null;
  }
  function find(c, text) {                                 /* the open item someone means by a few words */
    var w = words(text).filter(function (x) { return x.length > 2 && ['the', 'and', 'for', 'with'].indexOf(x) < 0; }), best = null, top = 0; if (!w.length) return null;
    c.items.filter(live).forEach(function (i) { var h = words(i.text + ' ' + (i.who || '')), n = w.filter(function (x) { return h.some(function (y) { return y === x || (x.length > 3 && y.indexOf(x.slice(0, -1)) === 0); }); }).length / w.length; if (n > top) { top = n; best = i; } });
    return top >= 0.5 ? best : null;
  }
  var meant = function (c, p) { if (p.hit) for (var i = 0; i < c.items.length; i++) if (c.items[i].id === p.hit) return c.items[i]; return find(c, p.text); };
  function repeat(from, rep, t) {
    var s = from || t, keep = D(s).getUTCDate(), i = 0;
    do {
      if (rep === 'day') s = plus(s, 1); else if (rep === 'workday') { do s = plus(s, 1); while (dow(s) === 0 || dow(s) === 6); } else if (rep === '2week') s = plus(s, 14);
      else if (rep === 'month') s = addMonths(s, 1, keep); else if (rep === 'year') s = addMonths(s, 12, keep); else s = plus(s, 7);
    } while (s <= t && i++ < 4000);
    return s;
  }
  var REP = { day: 'every day', workday: 'every weekday', week: 'every week', '2week': 'every other week', month: 'every month', year: 'every year' };
  /* What Paul says back when something is noted. Siri reads the same words aloud. */
  function noted(it, c) {
    var t = c.date, p = proj(c, it.project), a = [];
    if (it.state === 'waiting') a.push(it.who ? 'Noted. If ' + it.who + ' has not sent it, it comes up again ' + rel(chaseDay(it, c), t) : 'Noted. It comes up again ' + rel(chaseDay(it, c), t));
    else if (it.state === 'someday') a.push('Noted for someday. It comes back in a month');
    else if (it.day) a.push('Noted for ' + rel(it.day, t) + (isTime(it.time) ? ' at ' + spoken(mins(it.time)) + (c.alerts === false ? '' : ', with an alert') : ''));
    else if (it.due) a.push('Noted. Due ' + rel(it.due, t));
    else a.push('Noted. No day yet, so it comes up in the next note');
    if (it.day && it.due && it.due !== it.day) a.push('Due ' + rel(it.due, t));
    if (it.rep) a.push('Repeats ' + REP[it.rep]);
    if (p) a.push('Filed under ' + p.name);
    return a.join('. ') + '.';
  }
  function nudge(it, c) {
    var o = opts(c), s = it.since || made(it);
    return 'Hello' + (it.who ? ' ' + it.who.split(' ')[0] : '') + ',\n\nChecking on this from ' + (gap(s, c.date) < 7 && gap(s, c.date) > 0 ? rel(s, c.date) : MONTHS[D(s).getUTCMonth()] + ' ' + D(s).getUTCDate()) + ': ' + low(it.text) + '.' + (it.due ? ' It is needed by ' + long(it.due) + '.' : '') + ' When can you send it?\n\nThank you' + (o.name ? ',\n' + o.name : '.');
  }

  /* ---------- reports ---------- */
  function hours(c, from, to) {                            /* time by project, read from the calendar, nothing to log */
    var sum = {}, tot = 0; for (var s = from; s <= to; s = plus(s, 1)) timed(c, s).forEach(function (e) { var p = guess(c, e.title), n = p ? p.name : 'Other meetings', m = Math.min(e.b, 1440) - e.a; sum[n] = (sum[n] || 0) + m; tot += m; });
    var out = Object.keys(sum).map(function (n) { return { name: n, mins: sum[n] }; }).sort(function (a, b) { return (a.name === 'Other meetings') - (b.name === 'Other meetings') || b.mins - a.mins; }); out.total = tot; return out;
  }
  var dur = function (m) { var h = Math.floor(m / 60), r = Math.round(m % 60); return (h ? h + '\u00a0h' : '') + (r || !h ? (h ? ' ' : '') + r + '\u00a0min' : ''); };
  function report(c, end) {
    var t = end || c.date, mon = monday(t), sun = plus(mon, 6), nx = plus(mon, 7), nxe = plus(mon, 13), it = c.items.filter(function (i) { return i.kind !== 'note'; });
    var done = it.filter(function (i) { return i.state === 'done' && i.done >= mon && i.done <= sun; }), over = it.filter(function (i) { return late(i, t); }).sort(function (a, b) { return rank(b, c) - rank(a, c); });
    var wait = it.filter(function (i) { return i.state === 'waiting'; }).sort(function (a, b) { return chaseDay(a, c) < chaseDay(b, c) ? -1 : 1; });
    var ahead = it.filter(function (i) { var d = i.due || i.day; return i.state === 'open' && d && d > (t > sun ? t : sun) && d <= nxe; }).sort(function (a, b) { return (a.due || a.day) < (b.due || b.day) ? -1 : 1; });
    var line = function (i, tail) { var p = proj(c, i.project); return { text: i.text, tail: [p ? p.name : '', tail].filter(Boolean).join(', ') }; };
    var r = { from: mon, to: sun, title: 'Week of ' + MONTHS[D(mon).getUTCMonth()] + ' ' + D(mon).getUTCDate() };
    r.lead = [done.length ? many(done.length, 'thing') + ' done' : 'Nothing marked done', over.length ? many(over.length, 'thing').toLowerCase() + ' late' : 'nothing late', wait.length ? many(wait.length, 'thing').toLowerCase() + ' waiting on others' : ''].filter(Boolean).join(', ') + '. ' + promise(c);
    r.parts = [
      { name: 'Needs you', rows: over.map(function (i) { return line(i, lc(lateText(i, t))); }), none: 'Nothing is late.' },
      { name: 'Done', rows: done.map(function (i) { return line(i, ''); }), none: 'Nothing was marked done.' },
      { name: 'Waiting on others', rows: wait.map(function (i) { return line(i, (i.who ? i.who + ', ' : '') + 'since ' + rel(i.since || made(i), t)); }), none: 'Nobody owes you anything.' },
      { name: 'Next week', rows: ahead.map(function (i) { return line(i, (i.due ? 'due ' : '') + brief(i.due || i.day)); }), none: 'Nothing dated yet.' },
      { name: 'Projects', rows: c.projects.filter(function (p) { return p.state === 'on'; }).sort(function (a, b) { return (a.due || '9') < (b.due || '9') ? -1 : 1; }).map(function (p) { var n = next(c, p), l = lookProject(p, c); return { text: p.name, tail: (n ? 'next: ' + low(n.text) + (l && l.why !== 'when' ? ', ' + rel(l.day, t) : ', no day yet') : 'no next step') + (p.due ? '. Due ' + brief(p.due) : '') }; }), none: 'No projects yet.' }
    ];
    r.time = hours(c, mon, sun); return r;
  }
  function reportText(r, max) {
    max = max || 8; return r.title + '\n\n' + r.lead + '\n\n' + r.parts.map(function (p) { return p.name + '\n' + (p.rows.length ? p.rows.slice(0, max).map(function (x) { return '- ' + x.text + (x.tail ? ' (' + x.tail + ')' : ''); }).join('\n') + (p.rows.length > max ? '\n- and ' + (p.rows.length - max) + ' more' : '') : '- ' + p.none); }).join('\n\n') + (r.time.length ? '\n\nTime in meetings\n' + r.time.slice(0, 6).map(function (x) { return '- ' + x.name + ': ' + dur(x.mins); }).join('\n') : '');
  }
  function morningText(c) {                                /* the same note as the screen, for email, alerts and Siri */
    var n = note(c), d = day(c, c.date), q = questions(c).filter(function (x) { return x.type !== 'chase'; }), out = [n.hello + ' ' + n.lines.join(' ')];
    var rows = d.rows.filter(function (r) { return !r.past; }); if (rows.length) out.push(rows.map(function (r) { return r.kind === 'event' || r.kind === 'all' ? r.label + '  ' + r.event.title + (r.kind === 'event' ? ', until ' + clock(r.event.b) : '') : r.items.map(function (i) { var x = lateText(i, c.date); return r.label + '  ' + i.text + (x ? ' (' + lc(x) + ')' : ''); }).join('\n'); }).join('\n'));
    if (d.chase.length) out.push('Owed to you\n' + d.chase.slice(0, 6).map(function (i) { return '- ' + (i.who ? i.who + ': ' : '') + low(i.text) + ', since ' + rel(i.since || made(i), c.date); }).join('\n'));
    if (d.heads.length) out.push('Coming due\n' + d.heads.slice(0, 6).map(function (i) { return '- ' + i.text + ', ' + brief(i.due); }).join('\n'));
    if (q.length) out.push((q.length === 1 ? 'One answer, please' : num(q.length) + ' answers, please') + '\n' + q.map(function (x) { return '- ' + askText(x, c); }).join('\n'));
    out.push(promise(c)); return out.join('\n\n');
  }
  function answer(c, text) {                               /* "what is on Thursday?" "what about Dana?" */
    var q = parse('x ' + text.replace(/\?+\s*$/, ' '), { date: c.date, min: c.min, items: c.items, projects: c.projects, events: c.events, set: c.set }), s = q.day || q.due, w = words(text).filter(function (x) { return ['what', 'whats', 'is', 'on', 'about', 'the', 'do', 'i', 'have', 'my', 'am', 'for', 'when', 'who', 'where', 'how', 'show', 'me', 'any', 'anything', 'with', 'did', 'a', 'to', 'of', 'it', 'are', 's', 'be', 'next', 'open', 'still', 'left', 'doing', 'read', 'tell', 'give', 'list', 'day', 'there', 'got', 'get', 'else', 'now', 'up', 'should', 'paul', 'tasks', 'coming', 'planned', 'happening', 'free'].indexOf(x) < 0; });
    var aloud = function (l, f) { return l.length ? ': ' + list(l.slice(0, 5).map(f)) + (l.length > 5 ? ', and ' + num(l.length - 5).toLowerCase() + ' more' : '') + '.' : ''; };
    if (/\b(waiting|owe|owes|owed)\b/i.test(text)) { var wt = c.items.filter(function (i) { return i.state === 'waiting'; }); return { text: wt.length ? many(wt.length, 'thing') + ' waiting on others.' : 'Nobody owes you anything.', say: wt.length ? many(wt.length, 'thing') + ' waiting on others' + aloud(wt, function (i) { return (i.who ? i.who + ', ' : '') + low(i.text); }) : '', items: wt }; }
    if (/\b(late|overdue|behind)\b/i.test(text)) { var lt = c.items.filter(function (i) { return late(i, c.date); }); return { text: lt.length ? many(lt.length, 'thing') + ' late.' : 'Nothing is late.', say: lt.length ? many(lt.length, 'thing') + ' late' + aloud(lt, function (i) { return low(i.text); }) : '', items: lt }; }
    if (s) { var ev = timed(c, s), its = c.items.filter(function (i) { return onDay(i, c, s); }); return { day: s, text: long(s) + '. ' + (ev.length ? many(ev.length, 'meeting') + ': ' + list(ev.map(function (e) { return e.title + ' at ' + short(e.a); })) + '. ' : 'No meetings. ') + (its.length ? many(its.length, 'thing') + ' to do: ' + list(its.map(function (i) { return low(i.text); })) + '.' : 'Nothing set to do.'), items: its }; }
    var hit = w.length ? c.items.filter(function (i) { var p = proj(c, i.project), h = words(i.text + ' ' + (i.who || '') + ' ' + (p ? p.name : '') + ' ' + (i.note || '')); return i.state !== 'dropped' && w.some(function (x) { return x.length > 2 && h.some(function (y) { return y.indexOf(x) === 0; }); }); }) : [];
    hit.sort(function (a, b) { return (a.state === 'done') - (b.state === 'done'); });
    if (!w.length) return { text: note(c).lines.join(' ') + ' ' + promise(c), items: [] };
    return { text: hit.length ? many(hit.length, 'match', 'matches') + ': ' + list(hit.slice(0, 4).map(function (i) { return low(i.text) + (i.state === 'done' ? ' (done)' : ''); })) + '.' : 'Nothing on file about that.', items: hit };
  }

  return { DAYS: DAYS, MONTHS: MONTHS, REP: REP, SET: SET, D: D, plus: plus, gap: gap, dow: dow, monday: monday, isDay: isDay, isTime: isTime, workday: workday, works: works, mins: mins, hhmm: hhmm, clock: clock, short: short, spoken: spoken, long: long, brief: brief, rel: rel, cap: cap, low: low, lc: lc, num: num, many: many, cut: cut, dur: dur, list: list, opts: opts, live: live, proj: proj, steps: steps, next: next, chaseDay: chaseDay, look: look, lookProject: lookProject, loose: loose, late: late, lateText: lateText, onDay: onDay, on: on, timed: timed, openTime: openTime, clashes: clashes, meets: meets, guess: guess, day: day, rank: rank, fit: fit, lightest: lightest, questions: questions, spread: spread, askText: askText, settle: settle, hello: hello, note: note, promise: promise, file: file, parse: parse, untag: untag, split: split, meant: meant, mail: mail, STUDENT: STUDENT, find: find, findProject: findProject, people: people, repeat: repeat, noted: noted, nudge: nudge, hours: hours, report: report, reportText: reportText, morningText: morningText, answer: answer };
})();
export default Paul;
