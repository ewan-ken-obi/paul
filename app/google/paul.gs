/* ==========================================================================
   Paul, the Google side. Runs in your own Google account, with the site closed.
   1. Keeps the list in this Google Sheet.   2. Reads mail sent to you+paul@gmail.com.
   3. Reads your calendars.                  4. Sends the morning note, alerts and the weekly report, to you only.
   It never sends mail to anyone else, never deletes mail and never changes an event it did not make.
   Nothing secret is written in this file. Paul makes the code that opens the list when he is set up.
   ========================================================================== */
var SITE = '__SITE__';
var VERSION = 1;

var TABS = {
  List: ['Item', 'State', 'Day', 'Time', 'Due', 'Project', 'Who', 'Repeats', 'Notes', 'Done', 'ID', 'More', 'Changed'],
  Projects: ['Project', 'Area', 'State', 'Due', 'Done means', 'Also called', 'ID', 'More', 'Changed'],
  Settings: ['Name', 'Value', 'Changed'],
  Log: ['When', 'What Paul did']
};

/* The menu in the Sheet. */
function onOpen() { SpreadsheetApp.getUi().createMenu('Paul').addItem('Set up', 'setUp').addItem('Check every part', 'check').addSeparator().addItem('Mail me the link for a device', 'mailLink').addItem('Lock every device out', 'lockOut').addToUi(); }

/* Run this once. It makes the tabs, the timer and the code. Google asks for permission here. Running it again does no harm. */
function setUp() {
  if (ScriptApp.requireAllScopes) ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);      /* asks again if one box was left empty */
  var ss = SpreadsheetApp.getActive(); prop_('SHEET', ss.getId()); key_(); if (/^Copy of /.test(ss.getName())) ss.rename('Paul');
  Object.keys(TABS).forEach(function (n) {
    var sh = ss.getSheetByName(n) || ss.insertSheet(n), w = TABS[n].length;
    sh.getRange(1, 1, 1, w).setValues([TABS[n]]).setBackground('#d9d9d9').setFontWeight('bold'); sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), w).setNumberFormat('@');
  });
  var first = ss.getSheetByName('Sheet1'); if (first && ss.getSheets().length > 4 && first.getLastRow() === 0) ss.deleteSheet(first);
  if (!prop_('SEQ')) prop_('SEQ', '1');
  if (!prop_('VAPID')) prop_('VAPID', newKey_());
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'tick') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(5).create();
  CalendarApp.getDefaultCalendar().getName(); MailApp.getRemainingDailyQuota(); mails_('newer_than:1d', 1); prop_('TICK', String(Date.now()));
  log_('Set up. Next: Deploy, New deployment, Web app, access Anyone, then open the link it shows.');
  tell_owner_('Paul is set up', prop_('MET') === '1' ? 'Everything is in place.' : 'Next, choose Extensions, Apps Script. There press Deploy, New deployment, Deploy, and open the link it shows.');
}
/* Tries every part once and says how it went, here and in the Log. */
function check() {
  var out = [], test = function (name, f) { try { out.push(name + ': works' + (f() || '')); } catch (x) { out.push(name + ': does not work. ' + x.message); } }, fail = function (t) { throw new Error(t); };
  test('The list', function () { return ', ' + open_().items.live().filter(function (i) { return i.kind !== 'note' && ['open', 'waiting', 'someday'].indexOf(i.state) >= 0; }).length + ' open'; });
  test('Reading mail', function () { mails_('newer_than:1d', 1); });
  test('Sending mail', function () { var n = MailApp.getRemainingDailyQuota(); if (n < 1) fail('Google allows no more mail today.'); return ', ' + n + ' left today'; });
  test('Calendars', function () { return ', ' + cals_().length + ' found'; });
  test('The timer', function () { var t = +prop_('TICK') || 0, m = Math.round((Date.now() - t) / 60000); if (!t || m > 45) fail('Choose Paul, then Set up.'); return ', last looked ' + (m < 1 ? 'just now' : m + ' minutes ago'); });
  test('The link for devices', function () { if (!answers_(prop_('URL'))) fail('Choose Paul, then Mail me the link for a device.'); });
  test('Phones with alerts', function () { return ', ' + subs_().length + ' set up'; });
  log_('Checked. ' + out.join('. ')); SpreadsheetApp.getUi().alert('How Paul is doing', out.join('\n'), SpreadsheetApp.getUi().ButtonSet.OK);
}
function tell_owner_(head, text) { try { SpreadsheetApp.getActive().toast(text, head, -1); } catch (x) { } }

/* ---------- the connection ---------- */
/* The code is made once and kept with the script, not in its text, so the text can be shown to anyone. */
function key_(fresh) { var k = fresh ? '' : prop_('KEY'); if (!k) { k = b64_(sha_(bytes_([1, 2, 3, 4].map(function () { return Utilities.getUuid(); }).join('')))); prop_('KEY', k); } return k; }
/* Google does not always tell a script its right address, and access may be set too tight, so an address is tried before it is used. */
function answers_(u) { if (!/^https?:\/\/[^\s]+\/exec$/.test(u || '')) return false; try { return JSON.parse(UrlFetchApp.fetch(u, { method: 'post', contentType: 'text/plain', muteHttpExceptions: true, payload: JSON.stringify({ k: key_(), 'do': 'here' }) }).getContentText()).paul === 1; } catch (x) { return false; } }
function sendLink_() {
  var link = SITE + '#connect/' + b64_(bytes_(JSON.stringify([prop_('URL').replace(/^https:\/\/script\.google\.com\/macros\/s\//, '~'), key_()])));
  var parts = [{ name: 'On an iPhone', rows: [{ text: 'Tap Open Paul above. Then tap Share, and Add to Home Screen.' }] }, { name: 'On a computer', rows: [{ text: 'Open Paul above, then press Connect this device.' }] }, { name: 'Keep this mail to yourself', rows: [{ text: 'The link opens your list. If a phone is lost, open the Sheet and choose Paul, then Lock every device out. Every old link stops at once.' }] }];
  mailMe_('Open Paul on this device', 'Open this mail on each phone or computer that should have the list.\n\n' + parts.map(function (p) { return p.name + ': ' + p.rows[0].text.replace('above', 'below'); }).join('\n'), letter_('Open Paul on this device', 'Open this mail on each phone or computer that should have the list.', parts, link), link);
  log_('Mailed the link that connects a device.');
}
/* Opened once, right after Deploy. Paul mails his owner the link. A stranger learns nothing here, and causes no mail once a device is connected. */
function doGet() {
  var say = function (t) { return ContentService.createTextOutput(t); }, d = JSON.parse(prop_('DOOR') || '{"n":0,"at":0}'), u = '';
  if (!prop_('SHEET')) return say('Paul is here, but not set up yet. In his Sheet choose Paul, then Set up. Then open this page again.');
  if (Date.now() - d.at < 60000) return say('Paul is here. If he is new, the link is on its way to his owner by mail.');
  if (prop_('MET') === '1' && !answers_(prop_('URL'))) { prop_('MET', '0'); d.n = 0; }      /* deployed again under a new address */
  prop_('DOOR', JSON.stringify({ n: d.n + 1, at: Date.now() }));
  if (prop_('MET') === '1' || d.n >= 5) return say('Paul is here and at work. To connect one more device, open his Sheet and choose Paul, then Mail me the link for a device.');
  try { u = ScriptApp.getService().getUrl(); } catch (x) { }
  if (!answers_(u)) return say('Paul is here, but he cannot be reached from outside yet. In Apps Script press Deploy, Manage deployments, and check that Who has access is set to Anyone. If it is, copy the address of this page. Then open the Sheet, choose Paul, then Mail me the link for a device, and paste it there.');
  prop_('URL', u); sendLink_(); return say('Paul is here. He has just mailed his owner a link. Open that mail on each phone or computer that should have the list.');
}
/* From the menu. */
function mailLink() {
  var ui = SpreadsheetApp.getUi(), u = prop_('URL'), r;
  if (!answers_(u)) {
    r = ui.prompt('Where does Paul answer?', 'Paste the web app link. It is in Apps Script, under Deploy, Manage deployments, and ends with /exec.', ui.ButtonSet.OK_CANCEL); if (r.getSelectedButton() !== ui.Button.OK) return; u = r.getResponseText().trim();
    if (!answers_(u)) { ui.alert('That link does not answer', 'Check that it ends with /exec, and that Who has access is set to Anyone.', ui.ButtonSet.OK); return; } prop_('URL', u);
  }
  sendLink_(); tell_owner_('The link is in your inbox', 'Open that mail on the device that should have the list.');
}
function lockOut() {
  var ui = SpreadsheetApp.getUi(); if (ui.alert('Lock every device out?', 'Every phone and computer loses its connection at once. Paul then mails you a new link for the ones you still have. The list stays as it is.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  key_(true); prop_('SUBS', '[]'); log_('Locked every device out.'); mailLink();
}

function doPost(e) {
  var q; try { q = JSON.parse(e.postData.contents); } catch (x) { return out_({ error: 'bad_request' }); }
  if (!q || !q.k || q.k !== key_()) return out_({ error: 'key' }); if (q['do'] === 'here') return out_({ ok: 1, paul: 1 }); if (prop_('MET') !== '1') prop_('MET', '1');
  var lock = LockService.getScriptLock(); if (!lock.tryLock(25000)) return out_({ error: 'busy' });
  try { var r = act_(q); return q.as === 'text' ? ContentService.createTextOutput(r.say || '') : out_(r); }
  catch (x) { log_('Error: ' + x.message); return q.as === 'text' ? ContentService.createTextOutput('Paul could not do that. ' + x.message) : out_({ error: 'failed', message: String(x.message).slice(0, 300) }); }
  finally { lock.releaseLock(); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function act_(q) {
  var db = open_(), c;
  if (q['do'] === 'sync') {
    /* the first device sets the clock of the Sheet. After that it is changed in the Sheet, under File, Settings */
    if (!prop_('ZONE') && /^[A-Z][\w+-]+(\/[\w+-]+)+$/.test(q.zone || '')) { ss_().setSpreadsheetTimeZone(q.zone); prop_('ZONE', q.zone); }
    var made = db.adopt();                                   /* edits made by hand in the sheet win */
    (q.put && q.put.items || []).forEach(function (r) { db.items.take(r); }); (q.put && q.put.projects || []).forEach(function (r) { db.projects.take(r); });
    if (q.put && q.put.set) db.set.take(q.put.set);
    var ev = null, cal = null, notice = ''; if (q.from) try { ev = events_(q.from, q.to, db.set.data, q.fresh); cal = cals_(); } catch (x) { notice = 'Google Calendar did not answer. The list itself is saved.'; log_('Error in the calendar: ' + x.message); }
    if (!notice) notice = trouble_()[0] || ''; db.save(); var since = +q.since || 0, ids = function (t) { return t.live().map(function (r) { return r.id; }); };
    return { ok: 1, version: VERSION, seq: +prop_('SEQ'), made: made, items: db.items.since(since), projects: db.projects.since(since), set: db.set.since(since), ids: { items: ids(db.items), projects: ids(db.projects) }, events: ev, cals: cal, notice: notice, log: q.from ? told_(12) : null, mail: address_(), push: JSON.parse(prop_('VAPID')).pub, phones: subs_().length };
  }
  if (q['do'] === 'add') { var said = Paul.split(String(q.text || '').slice(0, 2000)).slice(0, 12).map(function (x) { return tell_(db, ctx_(db), x, q.from || 'Voice'); }); db.save(); return { ok: 1, say: said.join(' ') || 'Nothing was heard.' }; }
  if (q['do'] === 'brief') { c = ctx_(db); return { ok: 1, say: spoken_(c) }; }
  if (q['do'] === 'box') { var b = JSON.parse(prop_('BOX') || 'null'); c = ctx_(db); return { ok: 1, box: b, badge: Paul.day(c, c.date).items.length }; }
  if (q['do'] === 'hold') return { ok: 1, event: hold_(q) };
  if (q['do'] === 'sub') { var s = subs_().filter(function (x) { return x.endpoint !== q.sub.endpoint; }); s.push({ endpoint: q.sub.endpoint, name: String(q.name || 'Phone').slice(0, 40), at: iso_(new Date()) }); prop_('SUBS', JSON.stringify(s.slice(-6))); return { ok: 1, phones: s.length }; }
  if (q['do'] === 'unsub') { var left = subs_().filter(function (x) { return x.endpoint !== q.endpoint; }); prop_('SUBS', JSON.stringify(left)); return { ok: 1, phones: left.length }; }
  if (q['do'] === 'test') { var n = push_('Paul is on duty', 'Alerts reach this phone.', ''); return { ok: 1, sent: n }; }
  if (q['do'] === 'mail') { c = ctx_(db); var k = mail_(db, c); db.save(); return { ok: 1, found: k }; }
  if (q['do'] === 'report') { c = ctx_(db); sendReport_(c); return { ok: 1 }; }
  if (q['do'] === 'morning') { c = ctx_(db); sendMorning_(c, true); return { ok: 1 }; }
  return { error: 'unknown' };
}

/* ---------- every five minutes ---------- */
/* One thing failing (Gmail busy, a calendar gone) never stops the others, and nothing is sent twice: each is marked before it goes. */
function tick() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return;
  var fail = JSON.parse(prop_('FAIL') || '{}'), was = JSON.stringify(fail), step = function (name, f) { try { f(); delete fail[name]; } catch (x) { log_('Error in ' + name + ': ' + x.message); fail[name] = { n: (fail[name] || { n: 0 }).n + 1, at: (fail[name] || { at: Date.now() }).at, why: String(x.message).slice(0, 160) }; } };
  try {
    prop_('TICK', String(Date.now())); var db = open_(); db.adopt(); step('reading mail', function () { mail_(db, ctx_(db)); });
    var c = ctx_(db), o = Paul.opts(c), sent = JSON.parse(prop_('SENT') || '{}'), today = c.date, mark = function () { prop_('SENT', JSON.stringify(sent)); }, due = function (t) { var m = Paul.mins(t); return c.min >= m && c.min < m + 90; };
    if (due(o.morning) && sent.morning !== today) {
      sent.morning = today; mark();
      step('the morning note', function () {
        Paul.settle(c).forEach(function (x) { var i = db.items.get(x.id); i.day = x.day; i.by = x.by; db.items.touch(i); log_('Gave a day to "' + i.text + '": ' + x.day); }); c = ctx_(db);
        Paul.questions(c).forEach(function (x) { if (!x.id && !x.project) return; var t = x.id ? db.items : db.projects, r = t.get(x.id || x.project); if (r && r.asked !== today) { r.asked = today; t.touch(r); } });
        if (Paul.works(today, c.set) || Paul.day(c, today).items.length || Paul.timed(c, today).length) sendMorning_(c);
      });
    }
    if (Paul.dow(today) === +o.reportDay && due(o.report) && sent.report !== today) { sent.report = today; mark(); step('the weekly report', function () { sendReport_(c); }); }
    step('the alerts', function () { alerts_(c, sent, mark); });
    db.save();
  } catch (x) { log_('Error in the timer: ' + x.message); }
  finally { if (JSON.stringify(fail) !== was) prop_('FAIL', JSON.stringify(fail)); lock.releaseLock(); }
}
/* What needs a hand, in words, for the site and the morning note. One hiccup is not worth a word; a note that did not go out is. */
function trouble_() {
  var last = +prop_('TICK') || 0, f = JSON.parse(prop_('FAIL') || '{}'), when = function (ms) { var d = new Date(ms); return Paul.brief(iso_(d)) + ' at ' + Paul.clock(+Utilities.formatDate(d, zone_(), 'H') * 60 + +Utilities.formatDate(d, zone_(), 'm')); };
  return (last && Date.now() - last > 2700000 ? ['Paul has not worked by himself since ' + when(last) + '. In the Sheet choose Paul, then Set up.'] : []).concat(Object.keys(f).filter(function (k) { return f[k].n >= (/note|report/.test(k) ? 1 : 3); }).map(function (k) { return 'This has not worked since ' + when(f[k].at) + ': ' + k + '. Google says: ' + f[k].why; }));
}
/* Timed items alert at their time. People you are about to meet are matched with what they owe you, ten minutes before. */
function alerts_(c, sent, mark) {
  if (sent.day !== c.date) { sent.day = c.date; sent.alerts = []; }
  var ring = function (id, title, body) { if (sent.alerts.indexOf(id) >= 0) return; sent.alerts.push(id); mark(); if (!push_(title, body, '')) mailMe_('Paul: ' + title, body, ''); };
  Paul.day(c, c.date).items.forEach(function (i) { if (!Paul.isTime(i.time)) return; var m = Paul.mins(i.time); if (m <= c.min + 4 && m > c.min - 20) ring(i.id + i.time, i.text, 'Set for ' + Paul.spoken(m) + (i.note ? '. ' + i.note.slice(0, 120) : '')); });
  var by = {}; Paul.meets(c, c.date).forEach(function (x) { if (x.event.a > c.min && x.event.a <= c.min + 14) { var k = x.event.title + x.event.a; (by[k] = by[k] || { e: x.event, l: [] }).l.push(x.item); } });
  Object.keys(by).forEach(function (k) { var x = by[k]; ring('m' + k, x.e.title + ' at ' + Paul.clock(x.e.a), x.l.map(function (i) { return (i.who || '') + (i.state === 'waiting' ? ' owes you: ' : ': ') + Paul.low(i.text); }).join('. ')); });
}

/* ---------- things said, forwarded or typed elsewhere ---------- */
function tell_(db, c, text, from, src) {
  var p = Paul.parse(text, c), t = c.date, i;
  if (!p.text) return p.day || p.due ? 'What should happen then? Say it again with the day.' : 'Nothing was heard.';
  if (p.kind === 'ask') { var a = Paul.answer(c, p.text); return a.say || a.text + (/^Nothing on file/.test(a.text) ? ' To keep it, say note first.' : ''); }
  if (p.kind === 'done' || p.kind === 'move' || p.kind === 'drop') {
    i = Paul.meant(c, p); if (!i) return 'Nothing on the list matches ' + p.text + '.';
    if (p.kind === 'done') { finish_(db, c, i); return 'Done: ' + Paul.low(i.text) + '.'; }
    if (p.kind === 'drop') { i.state = 'dropped'; i.done = t; db.items.touch(i); return 'Off the list: ' + Paul.low(i.text) + '.'; }
    i.day = p.day; if (p.time) i.time = p.time; db.items.touch(i); return 'Moved to ' + Paul.rel(p.day, t) + ': ' + Paul.low(i.text) + '.';
  }
  var begin = function (name, due) { return db.projects.add({ id: id_(), name: name, area: Paul.opts(c).areas[0], state: 'on', due: due || '', goal: '', also: '', made: t, order: Date.now() }).id; };
  if (p.kind === 'project') { begin(p.text, p.due); return 'Started the project ' + p.text + '. It needs a first step.'; }
  if (p.miss && p.kind !== 'note') { p.project = begin(Paul.cap(p.miss.replace(/[-_]+/g, ' '))); p.text = Paul.untag(p.text, p.miss); }
  i = db.items.add(task_({ text: p.text, kind: p.kind === 'note' ? 'note' : 'task', state: p.state, day: p.day, time: p.time, due: p.due, rep: p.rep, project: p.project || (src ? (Paul.guess(c, src.subject) || {}).id : '') || '', who: p.who, made: t, since: p.state === 'waiting' ? t : '', src: src || { k: from } }));
  return i.kind === 'note' ? 'Noted.' : Paul.noted(i, ctx_(db));
}
function finish_(db, c, i) {
  if (i.rep) { var copy = JSON.parse(JSON.stringify(i)); copy.id = id_(); copy.rep = ''; copy.state = 'done'; copy.done = c.date; db.items.add(copy); i.day = Paul.repeat(i.day, i.rep, c.date); i.moved = 0; i.due = ''; } else { i.state = 'done'; i.done = c.date; }
  db.items.touch(i);
}
function spoken_(c) { var n = Paul.note(c), d = Paul.day(c, c.date), l = d.items.map(function (i) { return Paul.low(i.text) + (i.time ? ' at ' + Paul.spoken(Paul.mins(i.time)) : ''); }); return n.hello + ' ' + n.lines.join(' ') + (l.length ? ' On the list: ' + Paul.list(l.slice(0, 8)) + '.' : '') + ' ' + Paul.promise(c); }

/* ---------- mail to you+paul@gmail.com ---------- */
function mail_(db, c) {
  var to = address_(); if (!to) return 0;
  var seen = JSON.parse(prop_('MAIL') || '[]'), me = Session.getEffectiveUser().getEmail().toLowerCase(), n = 0;
  mails_('{to:' + to + ' deliveredto:' + to + '} newer_than:4d', 15).sort(function (a, b) { return (a.at || 0) - (b.at || 0); }).forEach(function (m) {
    if (seen.indexOf(m.id) >= 0) return; seen.push(m.id); n++; if (n > 1) c = ctx_(db);
    m.own = ((String(m.from || '').match(/<([^>]+)>/) || [])[1] || String(m.from || '')).trim().toLowerCase() === me; m.text = m.body;
    Paul.mail(c, m).forEach(function (step) {
      var x = step(c); if (x.tell) { var said = tell_(db, c, x.tell, 'Email', x.src); if (!/^Noted/.test(said)) log_('From your own mail. ' + said); c = ctx_(db); return; }
      if (x.item.src.held) log_('Held an email that may hold student records.'); x.item.made = c.date; db.items.add(task_(x.item));
    });
  });
  if (n) { prop_('MAIL', JSON.stringify(seen.slice(-300))); log_('Read ' + n + ' new ' + (n === 1 ? 'message' : 'messages') + ' sent to Paul.'); }
  return n;
}
function task_(o) { var r = { id: id_(), kind: 'task', state: 'open', day: '', time: '', due: '', rep: '', project: '', who: '', note: '', since: '', order: Date.now() }; for (var k in o) r[k] = o[k]; return r; }
/* Uses the read-only Gmail service when it is switched on, else the built-in one. */
function mails_(query, max) {
  if (typeof Gmail !== 'undefined') return ((Gmail.Users.Messages.list('me', { q: query, maxResults: max }) || {}).messages || []).map(function (x) {
    var m = Gmail.Users.Messages.get('me', x.id, { format: 'full' }), h = {}; m.payload.headers.forEach(function (y) { h[y.name.toLowerCase()] = y.value; });
    var find = function (p) { if (p.mimeType === 'text/plain' && p.body && p.body.data) return Utilities.newBlob(typeof p.body.data === 'string' ? Utilities.base64DecodeWebSafe(p.body.data) : p.body.data).getDataAsString(); return (p.parts || []).map(find).filter(Boolean)[0] || ''; };
    return { id: m.id, at: +m.internalDate, subject: h.subject, from: h.from, body: find(m.payload) || m.snippet, url: 'https://mail.google.com/mail/u/0/#all/' + m.threadId };
  });
  var out = []; GmailApp.search(query, 0, max).forEach(function (t) { t.getMessages().forEach(function (m) { out.push({ id: m.getId(), at: +m.getDate(), subject: m.getSubject(), from: m.getFrom(), body: m.getPlainBody(), url: t.getPermalink(), to: [m.getTo(), m.getCc(), m.getHeader('Delivered-To')].join(' ') }); }); });
  return out.filter(function (m) { return !m.to || /\+paul@/i.test(m.to) || query.indexOf('+paul') < 0; });
}
function address_() { return Session.getEffectiveUser().getEmail().replace('@', '+paul@'); }

/* ---------- calendars ---------- */
function cals_() { return CalendarApp.getAllCalendars().slice(0, 30).map(function (k) { return { id: k.getId(), name: k.getName(), mine: k.isOwnedByMe(), main: k.isMyPrimaryCalendar() }; }); }
function events_(from, to, set, fresh) {
  var hide = (set && set.hide) || [], ck = 'ev' + from + to + hide.length + (prop_('EV') || ''), cache = CacheService.getScriptCache(), hit = !fresh && cache.get(ck); if (hit) return JSON.parse(hit);
  var tz = zone_(), day = function (d) { return Utilities.formatDate(d, tz, 'yyyy-MM-dd'); }, min = function (d) { return +Utilities.formatDate(d, tz, 'H') * 60 + +Utilities.formatDate(d, tz, 'm'); }, a = Utilities.parseDate(from + ' 00:00', tz, 'yyyy-MM-dd HH:mm'), b = Utilities.parseDate(Paul.plus(to, 1) + ' 00:00', tz, 'yyyy-MM-dd HH:mm'), out = [];
  CalendarApp.getAllCalendars().forEach(function (k) {
    if (hide.indexOf(k.getId()) >= 0 || k.isHidden()) return; var evs; try { evs = k.getEvents(a, b); } catch (x) { return; }
    evs.slice(0, 250).forEach(function (e) {
      if (String(e.getMyStatus()) === 'NO') return; var base = { cal: k.getId(), title: e.getTitle() || 'Busy', where: (e.getLocation() || '').slice(0, 80), free: String(e.getTransparency ? e.getTransparency() : '') === 'TRANSPARENT', link: 'https://www.google.com/calendar/event?eid=' + Utilities.base64EncodeWebSafe(e.getId().split('@')[0] + ' ' + k.getId()).replace(/=+$/, '') };
      if (e.isAllDayEvent()) { base.all = true; base.day = day(e.getAllDayStartDate()); base.till = day(e.getAllDayEndDate()); base.id = e.getId() + base.day; out.push(base); return; }
      try { base.people = e.getGuestList().slice(0, 12).map(function (g) { return g.getName() || g.getEmail().split('@')[0].replace(/[._]/g, ' '); }).join(', '); } catch (x) { }
      var s = day(e.getStartTime()), f = day(e.getEndTime()), sm = min(e.getStartTime()), fm = min(e.getEndTime()), d = s, n = 0;
      while (d <= f && n++ < 15) { var x = {}; for (var q in base) x[q] = base[q]; x.day = d; x.a = d === s ? sm : 0; x.b = d === f ? fm : 1440; x.id = e.getId() + d; if (x.b > x.a && d >= from && d <= to) out.push(x); d = Paul.plus(d, 1); }
    });
  });
  var txt = JSON.stringify(out); if (txt.length < 95000) cache.put(ck, txt, 240); return out;
}
/* A block of time on your main calendar. Nobody is invited. */
function hold_(q) {
  if (!Paul.isDay(q.day) || !(q.b > q.a)) throw new Error('That time is not valid.');
  var tz = zone_(), at = function (m) { return Utilities.parseDate(q.day + ' ' + Paul.hhmm(m), tz, 'yyyy-MM-dd HH:mm'); }, k = CalendarApp.getDefaultCalendar(), e = k.createEvent(String(q.title).slice(0, 200), at(q.a), at(q.b), { description: 'Time set aside by Paul.' });
  log_('Held time on the calendar: ' + q.title + ', ' + q.day + ' ' + Paul.hhmm(q.a)); prop_('EV', String(Date.now()));
  return { id: e.getId() + q.day, cal: k.getId(), title: String(q.title).slice(0, 200), day: q.day, a: q.a, b: q.b, link: 'https://www.google.com/calendar/event?eid=' + Utilities.base64EncodeWebSafe(e.getId().split('@')[0] + ' ' + k.getId()).replace(/=+$/, '') };
}

/* ---------- letters, to you only ---------- */
var esc_ = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
function mailMe_(subject, text, html, link) { MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: subject, body: text + (link || SITE ? '\n\n' + (link || SITE) : ''), htmlBody: html || undefined, name: 'Paul' }); }
function letter_(head, lead, parts, link) {
  var g = '#0d3b2a', serif = "Rockwell,'Roboto Slab',Georgia,serif", sans = "'Gill Sans','Gill Sans MT',Calibri,sans-serif";
  return '<div style="max-width:620px;margin:0 auto;font:17px/1.45 ' + sans + ';color:' + g + '"><div style="background:' + g + ';color:#f4f8f5;padding:22px 24px 24px"><div style="font:700 22px/1 ' + serif + '">Paul</div><div style="font:400 28px/1.15 ' + serif + ';margin:22px 0 8px">' + esc_(head) + '</div><div style="font-size:18px">' + esc_(lead) + '</div></div>' + (link ? '<div style="padding:26px 24px 8px"><a href="' + esc_(link) + '" style="display:inline-block;background:' + g + ';color:#ffffff;font-weight:700;font-size:18px;text-decoration:none;padding:14px 24px">Open Paul</a></div>' : '') +
    parts.map(function (p) { return '<div style="padding:18px 24px 4px"><div style="font:700 18px/1.3 ' + serif + ';border-bottom:3px solid ' + g + ';padding-bottom:6px">' + esc_(p.name) + '</div><table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font:16px/1.4 ' + sans + ';color:' + g + '">' + (p.rows.length ? p.rows.map(function (r) { return '<tr>' + (p.cols ? '<td style="width:92px;padding:8px 10px 8px 0;border-bottom:1px solid #c3d3ca;vertical-align:top;color:#476657">' + esc_(r.label || '') + '</td>' : '') + '<td style="padding:8px 0;border-bottom:1px solid #c3d3ca">' + esc_(r.text) + (r.tail ? '<br><span style="font-size:14px;color:' + (r.late ? '#a3301c' : '#476657') + '">' + esc_(Paul.cap(r.tail)) + '</span>' : '') + '</td></tr>'; }).join('') : '<tr><td style="padding:8px 0;color:#476657">' + esc_(p.none || '') + '</td></tr>') + '</table></div>'; }).join('') +
    (SITE && !link ? '<div style="padding:20px 24px"><a href="' + esc_(SITE) + '" style="color:' + g + '">Open Paul</a></div>' : '') + '</div>';
}
function sendMorning_(c, force) {
  var n = Paul.note(c), d = Paul.day(c, c.date), q = Paul.questions(c).filter(function (x) { return x.type !== 'chase'; }), bad = trouble_(), parts = [], rows = [];
  d.rows.forEach(function (r) { if (r.event) rows.push({ label: r.label, text: r.event.title, tail: r.kind === 'event' ? 'until ' + Paul.clock(r.event.b) : '' }); else r.items.forEach(function (i) { var x = Paul.lateText(i, c.date); rows.push({ label: r.label, text: i.text, tail: x, late: Paul.late(i, c.date) }); }); });
  parts.push({ name: Paul.long(c.date), cols: 1, rows: rows, none: 'Nothing is set for today.' });
  if (d.chase.length) parts.push({ name: 'Owed to you', cols: 1, rows: d.chase.slice(0, 6).map(function (i) { return { label: i.who || 'Waiting', text: i.text, tail: 'since ' + Paul.rel(i.since || i.made, c.date) }; }) });
  if (d.heads.length) parts.push({ name: 'Coming due', cols: 1, rows: d.heads.slice(0, 6).map(function (i) { return { label: Paul.brief(i.due).replace(/^\w+, /, ''), text: i.text }; }) });
  if (q.length) parts.push({ name: q.length === 1 ? 'One answer, please' : Paul.num(q.length) + ' answers, please', rows: q.map(function (x) { return { text: Paul.askText(x, c) }; }) });
  parts.push({ name: 'The list', rows: [{ text: Paul.promise(c) }] }); if (bad.length) parts.push({ name: 'Needs a look', rows: bad.map(function (x) { return { text: x }; }) });
  mailMe_(Paul.brief(c.date) + ': ' + (d.items.length ? Paul.many(d.items.length, 'thing').toLowerCase() + ' today' : 'nothing set for today'), Paul.morningText(c) + (bad.length ? '\n\nNeeds a look\n' + bad.join('\n') : ''), letter_(n.hello, n.lines.join(' '), parts));
  push_(n.hello.replace(/\.$/, ''), n.lines.slice(0, 2).join(' '), ''); log_('Sent the morning note.');
}
function sendReport_(c) {
  var from = Paul.monday(c.date), r = Paul.report({ date: c.date, min: c.min, items: c.items, projects: c.projects, events: events_(from, Paul.plus(from, 6), c.set), set: c.set });
  var parts = r.parts.map(function (p) { return { name: p.name, none: p.none, rows: p.rows.slice(0, 8).concat(p.rows.length > 8 ? [{ text: 'and ' + (p.rows.length - 8) + ' more' }] : []) }; });
  if (r.time.length) parts.push({ name: 'Time in meetings', cols: 1, rows: r.time.slice(0, 6).map(function (x) { return { label: Paul.dur(x.mins), text: x.name }; }) });
  mailMe_('Your week: ' + r.lead.split('. ')[0], Paul.reportText(r), letter_(r.title, r.lead, parts)); push_('The weekly report is ready', r.lead, '#report'); log_('Sent the weekly report.');
}

/* ---------- alerts on the phone: standard web push, signed with a key made in setUp ---------- */
function subs_() { return JSON.parse(prop_('SUBS') || '[]'); }
function push_(title, body, url) {
  var s = subs_(); prop_('BOX', JSON.stringify({ title: String(title).slice(0, 120), body: String(body).slice(0, 400), url: url || '', at: Date.now() })); if (!s.length) return 0;
  var ok = 0, keep = s.filter(function (x) { try { var r = UrlFetchApp.fetch(x.endpoint, { method: 'post', muteHttpExceptions: true, headers: { TTL: '3600', Urgency: 'high', Authorization: vapid_(x.endpoint) }, payload: '' }), n = r.getResponseCode(); if (n < 300) { ok++; return true; } if (n === 404 || n === 410) return false; log_('Alert not accepted: ' + n + ' ' + r.getContentText().slice(0, 120)); return true; } catch (e) { log_('Alert failed: ' + e.message); return true; } });
  if (keep.length !== s.length) prop_('SUBS', JSON.stringify(keep)); return ok;
}
function vapid_(endpoint) {
  var k = JSON.parse(prop_('VAPID')), aud = endpoint.match(/^https:\/\/[^/]+/)[0], b = function (o) { return b64_(bytes_(JSON.stringify(o))); };
  var msg = b({ typ: 'JWT', alg: 'ES256' }) + '.' + b({ aud: aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'mailto:' + Session.getEffectiveUser().getEmail() });
  return 'vapid t=' + msg + '.' + sign_(msg, k.key) + ', k=' + k.pub;
}
var P_ = BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'), N_ = BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'), G_ = [BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5'), BigInt(1)];
function mod_(a, m) { a %= m; return a < BigInt(0) ? a + m : a; }
function inv_(a, m) { var z = BigInt(0), o = BigInt(1), r = m, s = mod_(a, m), t = z, u = o, q, x; while (s !== z) { q = r / s; x = r - q * s; r = s; s = x; x = t - q * u; t = u; u = x; } return mod_(t, m); }
function dbl_(p) { var X = p[0], Y = p[1], Z = p[2], two = BigInt(2), three = BigInt(3), d = mod_(Z * Z, P_), g = mod_(Y * Y, P_), b = mod_(X * g, P_), a = mod_(three * (X - d) * (X + d), P_), x = mod_(a * a - BigInt(8) * b, P_), z = mod_((Y + Z) * (Y + Z) - g - d, P_), y = mod_(a * (BigInt(4) * b - x) - BigInt(8) * g * g, P_); return [x, y, z]; }
function sum_(p, q) { if (!p) return q; if (!q) return p; var z1 = mod_(p[2] * p[2], P_), z2 = mod_(q[2] * q[2], P_), u1 = mod_(p[0] * z2, P_), u2 = mod_(q[0] * z1, P_), s1 = mod_(p[1] * q[2] * z2, P_), s2 = mod_(q[1] * p[2] * z1, P_), h = mod_(u2 - u1, P_), r = mod_(s2 - s1, P_); if (h === BigInt(0)) return r === BigInt(0) ? dbl_(p) : null; var h2 = mod_(h * h, P_), h3 = mod_(h * h2, P_), v = mod_(u1 * h2, P_), x = mod_(r * r - h3 - BigInt(2) * v, P_); return [x, mod_(r * (v - x) - s1 * h3, P_), mod_(p[2] * q[2] * h, P_)]; }
function mul_(k) { var r = null, a = G_, one = BigInt(1), z = BigInt(0); while (k > z) { if (k & one) r = sum_(r, a); a = dbl_(a); k >>= one; } var i = inv_(r[2], P_), i2 = mod_(i * i, P_); return [mod_(r[0] * i2, P_), mod_(r[1] * i2 * i, P_)]; }
var hex_ = function (n) { var s = n.toString(16); while (s.length < 64) s = '0' + s; return s; };
var toBytes_ = function (h) { var o = []; for (var i = 0; i < h.length; i += 2) o.push(parseInt(h.substr(i, 2), 16)); return o; };
var num_ = function (b) { return BigInt('0x' + b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('')); };
var signed_ = function (b) { return b.map(function (x) { return x > 127 ? x - 256 : x; }); };
var b64_ = function (b) { return Utilities.base64EncodeWebSafe(signed_(b)).replace(/=+$/, ''); };
var bytes_ = function (s) { return Utilities.newBlob(s).getBytes(); };
var sha_ = function (b) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, signed_(b)); };
function newKey_() { var d; do { d = num_(sha_(bytes_([1, 2, 3, 4].map(function () { return Utilities.getUuid(); }).join('')))); } while (d === BigInt(0) || d >= N_); var q = mul_(d); return JSON.stringify({ key: hex_(d), pub: b64_([4].concat(toBytes_(hex_(q[0])), toBytes_(hex_(q[1])))) }); }
function sign_(msg, key) {
  var z = num_(sha_(bytes_(msg))), d = BigInt('0x' + key), k, p, r, s;
  do { k = mod_(num_(sha_(bytes_(key + msg + Utilities.getUuid() + Utilities.getUuid()))), N_); if (k === BigInt(0)) continue; p = mul_(k); r = mod_(p[0], N_); s = mod_(inv_(k, N_) * (z + r * d), N_); } while (!r || !s);
  return b64_(toBytes_(hex_(r) + hex_(s)));
}

/* ---------- the sheet ---------- */
function prop_(k, v) { var p = PropertiesService.getScriptProperties(); if (v === undefined) return p.getProperty(k); p.setProperty(k, v); return v; }
function id_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 14); }
function zone_() { return ss_().getSpreadsheetTimeZone(); }
var SS_ = null; function ss_() { if (!SS_) SS_ = prop_('SHEET') ? SpreadsheetApp.openById(prop_('SHEET')) : SpreadsheetApp.getActive(); return SS_; }
function iso_(d) { return Utilities.formatDate(d, zone_(), 'yyyy-MM-dd'); }
function log_(s) { try { var sh = ss_().getSheetByName('Log'), k = sh.getLastRow(); if (/^Error/.test(s) && k > 1 && String(sh.getRange(k, 2, 1, 1).getValues()[0][0]) === s) return; sh.appendRow([Utilities.formatDate(new Date(), zone_(), 'yyyy-MM-dd HH:mm'), s]); if (sh.getLastRow() > 600) sh.deleteRows(2, 200); } catch (e) { } }
function told_(n) { var sh = ss_().getSheetByName('Log'), k = sh.getLastRow(); if (k < 2) return []; var a = Math.max(2, k - n + 1); return sh.getRange(a, 1, k - a + 1, 2).getValues().map(function (v) { return [Object.prototype.toString.call(v[0]) === '[object Date]' ? Utilities.formatDate(v[0], zone_(), 'yyyy-MM-dd HH:mm') : String(v[0]), String(v[1]).slice(0, 200)]; }).reverse(); }
function ctx_(db) {
  var now = new Date(), tz = zone_(), t = Utilities.formatDate(now, tz, 'yyyy-MM-dd'), set = db.set.data, ev = []; try { ev = events_(t, Paul.plus(t, 8), set); } catch (x) { log_('Error in the calendar: ' + x.message); }
  return { date: t, min: +Utilities.formatDate(now, tz, 'H') * 60 + +Utilities.formatDate(now, tz, 'm'), items: db.items.live(), projects: db.projects.live(), events: ev, set: set };
}
/* one table: rows in memory, changed rows written back together */
function table_(name, toRow, toRec) {
  var sh = ss_().getSheetByName(name), w = TABS[name].length, last = sh.getLastRow(), vals = last > 1 ? sh.getRange(2, 1, last - 1, w).getValues() : [], rows = vals.map(function (v, i) { var r = toRec(v); if (r) r._ = { at: i, seq: +v[w - 1] || 0, hand: !(+v[w - 1] > 0) }; return r; }).filter(Boolean), dirty = {}, by = {};
  rows.forEach(function (r) { if (r.id) by[r.id] = r; }); var end = vals.length;
  var T = {
    rows: rows, get: function (id) { return by[id]; }, live: function () { return rows.filter(function (r) { return !r.gone; }); },
    touch: function (r) { r.upd = Date.now(); dirty[r.id] = r; return r; },
    add: function (r) { r._ = { at: end++, seq: 0 }; rows.push(r); by[r.id] = r; return T.touch(r); },
    take: function (r) { if (!r || !/^[\w-]{1,40}$/.test(r.id)) return; var m = by[r.id]; if (m && (m.upd || 0) >= (r.upd || 0) && !m._.hand) return; var _ = m ? m._ : { at: end++, seq: 0 }; if (m) { Object.keys(m).forEach(function (k) { if (k !== '_') delete m[k]; }); } else { m = {}; rows.push(m); by[r.id] = m; } for (var k in r) if (k !== '_') m[k] = r[k]; m._ = _; _.hand = false; dirty[m.id] = m; },
    since: function (n) { return rows.filter(function (r) { return r._.seq > n; }).map(function (r) { var o = {}; for (var k in r) if (k !== '_') o[k] = r[k]; return o; }); },
    adopt: function (fill) { var n = 0; rows.forEach(function (r) { if (r._.hand) { if (!r.id) { r.id = id_(); by[r.id] = r; } fill(r); r._.hand = false; T.touch(r); n++; } }); return n; },
    dirty: function () { return Object.keys(dirty).length > 0; },
    save: function (seq) { var ids = Object.keys(dirty); if (!ids.length) return; ids.forEach(function (id) { dirty[id]._.seq = seq; }); if (sh.getMaxRows() < end + 1) sh.insertRowsAfter(sh.getMaxRows(), end + 1 - sh.getMaxRows() + 50);
      if (ids.length > 12) { var all = rows.slice().sort(function (a, b) { return a._.at - b._.at; }), out = []; all.forEach(function (r) { while (out.length < r._.at) out.push(TABS[name].map(function () { return ''; })); out.push(toRow(r).concat([String(r._.seq)])); }); sh.getRange(2, 1, out.length, w).setNumberFormat('@').setValues(out); }
      else ids.forEach(function (id) { var r = dirty[id]; sh.getRange(r._.at + 2, 1, 1, w).setNumberFormat('@').setValues([toRow(r).concat([String(seq)])]); }); dirty = {}; }
  }; return T;
}
var STATES = ['open', 'waiting', 'someday', 'done', 'dropped', 'note', 'deleted'];
function open_() {
  var day = function (v) { if (!v) return ''; if (Object.prototype.toString.call(v) === '[object Date]') return iso_(v); v = String(v).trim(); if (Paul.isDay(v)) return v; var t = iso_(new Date()), p = Paul.parse('x ' + v, { date: t, min: 0, items: [], projects: [], events: [], set: {} }); return p.day || p.due || ''; };
  var time = function (v) { if (!v) return ''; if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, zone_(), 'HH:mm'); v = String(v).trim(); if (Paul.isTime(v)) return v; return Paul.parse('x at ' + v, { date: iso_(new Date()), min: 0, items: [], projects: [], events: [], set: {} }).time || ''; };
  var more = function (v) { try { return JSON.parse(v) || {}; } catch (e) { return {}; } }, rest = function (r, skip) { var o = {}; for (var k in r) if (k !== '_' && skip.indexOf(k) < 0 && r[k] !== '' && r[k] !== null && r[k] !== undefined) o[k] = r[k]; return JSON.stringify(o); };
  var projects = table_('Projects', function (r) { return [r.name || '', r.area || '', r.gone ? 'deleted' : r.state === 'on' ? 'active' : r.state || 'active', r.due || '', r.goal || '', r.also || '', r.id, rest(r, ['name', 'area', 'state', 'due', 'goal', 'also', 'id', 'gone'])]; },
    function (v) { if (!String(v[0]).trim() && !v[6]) return null; var r = more(v[7]), s = String(v[2]).toLowerCase(); r.id = String(v[6]); r.name = String(v[0]); r.area = String(v[1]); r.gone = s === 'deleted' ? 1 : 0; r.state = s === 'someday' ? 'someday' : s === 'done' ? 'done' : 'on'; r.due = day(v[3]); r.goal = String(v[4]); r.also = String(v[5]); return r; });
  var nameOf = function (id) { var p = projects.get(id); return p ? p.name : ''; }, idOf = function (n) { n = String(n).trim().toLowerCase(); if (!n) return ''; var p = projects.rows.filter(function (x) { return !x.gone && x.name.toLowerCase() === n; })[0]; return p ? p.id : ''; };
  var items = table_('List', function (r) { return [r.text || '', r.gone ? 'deleted' : r.kind === 'note' ? 'note' : r.state || 'open', r.day || '', r.time || '', r.due || '', nameOf(r.project), r.who || '', Paul.REP[r.rep] || '', r.note || '', r.done || '', r.id, rest(r, ['text', 'state', 'day', 'time', 'due', 'who', 'rep', 'note', 'done', 'id', 'gone', 'kind'])]; },
    function (v) { if (!String(v[0]).trim() && !v[10]) return null; var r = more(v[11]), s = String(v[1]).toLowerCase().trim(); r.id = String(v[10]); r.text = String(v[0]); r.kind = s === 'note' ? 'note' : 'task'; r.gone = s === 'deleted' ? 1 : 0; r.state = s === 'note' || STATES.indexOf(s) < 0 || s === 'deleted' ? 'open' : s; r.day = day(v[2]); r.time = time(v[3]); r.due = day(v[4]); var p = idOf(v[5]); if (p || !String(v[5]).trim()) r.project = p; r.who = String(v[6]); r.rep = Object.keys(Paul.REP).filter(function (k) { return Paul.REP[k] === String(v[7]).toLowerCase(); })[0] || ''; r.note = String(v[8]); r.done = day(v[9]); return r; });
  var sh = ss_().getSheetByName('Settings'), n = sh.getLastRow(), data = {}, seq = 0; if (n > 1) sh.getRange(2, 1, n - 1, 3).getValues().forEach(function (v) { if (!v[0]) return; try { data[v[0]] = JSON.parse(v[1]); } catch (e) { data[v[0]] = String(v[1]); } seq = Math.max(seq, +v[2] || 0); });
  var setDirty = false, set = { data: data, take: function (s) { if ((data.upd || 0) >= (s.upd || 0)) return; Object.keys(data).forEach(function (k) { delete data[k]; }); for (var k in s) if (/^[\w:-]{1,40}$/.test(k)) data[k] = s[k]; setDirty = true; }, since: function (x) { return seq > x ? data : null; } };
  return { items: items, projects: projects, set: set,
    adopt: function () { var t = iso_(new Date()); return projects.adopt(function (p) { p.made = p.made || t; p.order = p.order || Date.now(); }) + items.adopt(function (i) { i.made = i.made || t; i.order = i.order || Date.now(); if (i.state === 'waiting' && !i.since) i.since = t; if (i.state === 'done' && !i.done) i.done = t; }); },
    save: function () { if (!projects.dirty() && !items.dirty() && !setDirty) return; var s = +prop_('SEQ') + 1; prop_('SEQ', String(s)); projects.save(s); items.save(s); if (setDirty) { var ks = Object.keys(data); if (n > 1) sh.getRange(2, 1, n - 1, 3).clearContent(); if (ks.length) sh.getRange(2, 1, ks.length, 3).setNumberFormat('@').setValues(ks.map(function (k) { return [k, JSON.stringify(data[k]), String(s)]; })); n = ks.length + 1; seq = s; setDirty = false; } } };
}
/* Edits made by hand in the sheet are picked up the next time Paul looks. */
function onEdit(e) { var sh = e.range.getSheet(), n = sh.getName(); if ((n !== 'List' && n !== 'Projects') || e.range.getRow() < 2) return; var w = TABS[n].length; if (e.range.getColumn() >= w) return; sh.getRange(e.range.getRow(), w, e.range.getNumRows(), 1).setValue('hand'); }
