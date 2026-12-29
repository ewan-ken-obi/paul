import Paul from '../src/engine.js';
let bad = 0, n = 0; const ok = (c, m, x) => { n++; if (!c) { bad++; console.log('FAIL', m, x === undefined ? '' : JSON.stringify(x)); } };
const T = '2026-12-29'; // Tuesday
const projects = [{ id: 'grant', name: 'Spring grant application', area: 'Work', state: 'on', due: '2027-01-22' }, { id: 'porch', name: 'Repaint the porch', area: 'Personal', state: 'on' }, { id: 'board', name: 'Budget workshop', area: 'School board', state: 'on' }];
const c = { date: T, min: 8 * 60, items: [{ id: 'x', text: 'Old', who: 'Dana', state: 'waiting', made: '2026-12-20' }], projects, events: [], set: {} };
const P = (s, o) => { const r = Paul.parse(s, c); for (const k in o) ok(r[k] === o[k], `parse "${s}" ${k}`, { got: r[k], want: o[k] }); return r; };
P('call the plumber fri 2pm', { text: 'Call the plumber', day: '2027-01-01', time: '14:00' });
P('remind me to call mom tomorrow at 6', { text: 'Call mom', day: '2026-12-30', time: '18:00' });
P('Hey Paul, remind me to pick up the dry cleaning on Thursday', { text: 'Pick up the dry cleaning', day: '2026-12-31' });
P('submit the grant by jan 22', { text: 'Submit the grant', due: '2027-01-22', day: '', project: 'grant' });
P('renew passport by June 1 2027', { text: 'Renew passport', due: '2027-06-01' });
P('water plants every monday', { text: 'Water plants', rep: 'week', day: '2027-01-04' });
P('take vitamins every tuesday', { rep: 'week', day: '2026-12-29' });
P('pay rent every month on the 1st', { text: 'Pay rent', rep: 'month', day: '2027-01-01' });
P('waiting for Dana: travel line', { text: 'Travel line', who: 'Dana', state: 'waiting' });
P('waiting on Priya for the second letter', { text: 'Second letter', who: 'Priya', state: 'waiting' });
P('Dana owes me the travel line', { text: 'Travel line', who: 'Dana', state: 'waiting' });
P('Ask Luis about the outline next week', { text: 'Ask Luis about the outline', who: 'Luis', day: '2027-01-04' });
P('buy sandpaper for the porch', { text: 'Buy sandpaper for the porch', project: 'porch' });
P('porch: buy primer', { text: 'Buy primer', project: 'porch' });
P('#porch wash the railing sat', { text: 'Wash the railing', project: 'porch', day: '2027-01-02' });
P('new project: kitchen lights, by march 1', { kind: 'project', text: 'Kitchen lights', due: '2027-03-01' });
P('note: parking code is 4412', { kind: 'note', text: 'Parking code is 4412' });
P('someday learn to sail', { text: 'Learn to sail', state: 'someday' });
P('book dentist in 2 weeks', { text: 'Book dentist', day: '2027-01-12' });
P('dinner with Ana tonight at 7', { text: 'Dinner with Ana', day: T, time: '19:00' });
P('read board packet before 1/6', { text: 'Read board packet', due: '2027-01-06' });
P('finish slides by end of week', { text: 'Finish slides', due: '2027-01-01' });
P('done with the plumber', { kind: 'done', text: 'the plumber' });
P('move plumber to friday', { kind: 'move', text: 'plumber', day: '2027-01-01' });
P("what's on Thursday?", { kind: 'ask' });
P('call the bank at 9', { text: 'Call the bank', time: '09:00', day: T });
P('call the bank at 7:30am', { text: 'Call the bank', time: '07:30', day: '2026-12-30' });
P('Order 2 boxes of pens', { text: 'Order 2 boxes of pens', day: '', due: '' });
P('Review 3 to 5 applications', { text: 'Review 3 to 5 applications', time: '' });
P('Send May the schedule', { text: 'Send May the schedule', day: '' });
P('Email Dana the March 3 figures', { who: 'Dana' });
P('Read items 4 to 7', { text: 'Read items 4 to 7', time: '', day: '' });
P('Clean gutters this weekend', { text: 'Clean gutters', day: '2027-01-02' });
P('Pick up Sam at 3:15', { text: 'Pick up Sam', time: '15:15', day: T });
P('update the 2027 budget', { text: 'Update the 2027 budget' });
P('call plumber friday by 5pm', { text: 'Call plumber', day: '2027-01-01', time: '17:00' });
P('send the report by 5pm friday', { text: 'Send the report', time: '17:00' });
P("don't forget to water the plants", { text: 'Water the plants' });
P('sat navigation repair', { text: 'Sat navigation repair', day: '' });
P('Meet the sun room contractor monday', { day: '2027-01-04' });
P('buy milk', { text: 'Buy milk', day: '', state: 'open' });
P('  ', { text: '' });
P('fri', { text: '' });
P('prep slides for monday', { text: 'Prep slides for monday', due: '2027-01-04', day: '' });
P('book the table for jan 9', { due: '2027-01-09', text: 'Book the table for jan 9' });
P('call mom sun', { text: 'Call mom', day: '2027-01-03' });
P('gym sat at 9am', { text: 'Gym', day: '2027-01-02', time: '09:00' });
P('ask about the 15th floor', { text: 'Ask about the 15th floor', day: '' });
// said aloud: no commas, no question marks, numbers as words, and half of it about things already on the list
{
  const items = [{ id: 'pl', text: 'Call the plumber', kind: 'task', state: 'open', day: '2026-12-30', made: '2026-12-28' }, { id: 'bu', text: 'Email Dana about the budget', who: 'Dana', kind: 'task', state: 'open', day: T, made: '2026-12-28' }, { id: 'wa', text: 'Water bill', kind: 'task', state: 'open', due: '2027-01-04', made: '2026-12-28' }, { id: 'tl', text: 'Travel line', who: 'Dana', kind: 'task', state: 'waiting', since: '2026-12-23', made: '2026-12-23' }];
  const v = { date: T, min: 8 * 60, items, projects, events: [], set: {} }, V = (s, o) => { const r = Paul.parse(s, v); for (const k in o) ok(r[k] === o[k], `said "${s}" ${k}`, { got: r[k], want: o[k] }); return r; }, hit = (s, kind, id) => { const r = V(s, { kind }), i = Paul.meant(v, r); ok(i && i.id === id, `said "${s}" means ${id}`, i && i.id); return r; };
  const plumber = { kind: 'task', text: 'Call the plumber', day: '2026-12-30', time: '13:00' };
  for (const s of ['tell Paul to call the plumber tomorrow at one', 'hey Paul call the plumber tomorrow at one', 'Paul call the plumber tomorrow at 1', 'please tell Paul I need to call the plumber tomorrow at 1 pm', 'remind me tomorrow at one to call the plumber', 'set a reminder for tomorrow at one to call the plumber', 'um call the plumber tomorrow at one', 'can you remind me to call the plumber tomorrow at one o\'clock', 'add call the plumber to my list for tomorrow at one', 'tell Paul to remind me to call the plumber at 1 tomorrow']) V(s, { ...plumber, due: '' });
  V('tell Paul that Dana owes me the seating plan', { state: 'waiting', who: 'Dana', text: 'Seating plan' }); V('Paul owes me the map', { state: 'waiting', who: 'Paul', text: 'Map' }); V('Paul Smith owes me the contract', { state: 'waiting', who: 'Paul Smith', text: 'Contract' }); V('call Paul tomorrow', { kind: 'task', text: 'Call Paul', day: '2026-12-30' }); V("Paul's birthday on friday", { kind: 'task', text: "Paul's birthday", day: '2027-01-01' });
  V('remind me in an hour to call Dana', { text: 'Call Dana', day: T, time: '09:00' }); V('remind me in 20 minutes to move the car', { text: 'Move the car', day: T, time: '08:20' }); V('in two hours check the oven', { text: 'Check the oven', time: '10:00', day: T }); V('check the oven in half an hour', { text: 'Check the oven', time: '08:30' }); V('take the bread out in an hour and a half', { text: 'Take the bread out', time: '09:30' }); V('Run 5k in 30 minutes', { text: 'Run 5k in 30 minutes', time: '' });
  { const r = Paul.parse('remind me in 3 hours to take the pills', { ...v, min: 23 * 60 }); ok(r.day === '2026-12-30' && r.time === '02:00' && r.text === 'Take the pills', 'over midnight', r); }
  V('remind me tomorrow to call Dana', { text: 'Call Dana', day: '2026-12-30' }); V('remind me about the parking permit on friday', { text: 'The parking permit', day: '2027-01-01' });
  for (const s of ["ask Paul what's on tomorrow", 'what do I have today', "what's on tomorrow", 'what is next', 'who owes me something', 'anything late', 'read me my list', 'what have I got on friday', 'when is the budget workshop', 'am I free on thursday', 'tell me what is on tomorrow']) V(s, { kind: 'ask' });
  for (const [s, t] of [['what to buy for Maya', 'What to buy for Maya'], ['read the board packet', 'Read the board packet'], ['tell me the gate code', 'Tell me the gate code'], ['show Priya the draft', 'Show Priya the draft']]) V(s, { kind: 'task', text: t });
  V('add milk to the shopping list', { text: 'Add milk to the shopping list' }); V('add a task to order new chairs next week', { text: 'Order new chairs', day: '2027-01-04' }); V('add a slide on costs', { text: 'Add a slide on costs' }); V('put dentist on friday at 3', { text: 'Dentist', day: '2027-01-01', time: '15:00' }); V('put the bins out on friday', { text: 'Put the bins out', day: '2027-01-01' });
  V('make a note that the spring grant needs two letters', { kind: 'note', text: 'The spring grant needs two letters', project: 'grant' }); V('note to self the letters must be on letterhead', { kind: 'note', text: 'The letters must be on letterhead' }); V('idea a parent night in the spring', { kind: 'note', text: 'Idea a parent night in the spring' }); V('I had an idea for the porch paint it green', { kind: 'note', project: 'porch' }); V('note the meter reading on friday', { kind: 'task', text: 'Note the meter reading' });
  hit('I finished the plumber', 'done', 'pl'); hit('I called the plumber', 'done', 'pl'); hit("I've just emailed Dana about the budget", 'done', 'bu'); hit('mark the plumber as done', 'done', 'pl'); hit('the water bill is paid', 'done', 'wa'); hit('check off the water bill', 'done', 'wa'); hit('done with the plumber', 'done', 'pl'); hit('Dana sent the travel line', 'done', 'tl');
  V('I called Dana', { kind: 'note', text: 'I called Dana' }); V('I met the new registrar', { kind: 'note' }); V('the kitchen is finished', { kind: 'task' });
  hit('take the plumber off my list', 'drop', 'pl'); hit('remove the water bill from the list', 'drop', 'wa'); hit('forget the plumber', 'drop', 'pl'); V('cancel the gym membership', { kind: 'task', text: 'Cancel the gym membership' });
  hit('move the plumber to friday at ten', 'move', 'pl'); V('move the plumber to friday at ten', { day: '2027-01-01', time: '10:00' }); hit('put off the plumber until next week', 'move', 'pl'); hit('put the plumber off till friday', 'move', 'pl'); hit('postpone the water bill to monday', 'move', 'wa'); V('move the chairs to the hall on friday', { kind: 'task', text: 'Move the chairs to the hall', day: '2027-01-01' });
  for (const [s, t] of [["at five o'clock pick up Maya", '17:00'], ['pick up Maya at quarter past five', '17:15'], ['pick up Maya at half past five', '17:30'], ['pick up Maya at a quarter to six', '17:45'], ['pick up Maya at ten to six', '17:50'], ['pick up Maya at 5', '17:00'], ['pick up Maya by 5', '17:00'], ['pick up Maya at five thirty', '17:30'], ['pick up Maya at eight in the evening', '20:00'], ['pick up Maya tomorrow at eight in the morning', '08:00'], ['pick up Maya at nine at night', '21:00']]) V(s, { text: 'Pick up Maya', time: t });
  V('Order seating for ten to twelve people', { time: '', text: 'Order seating for ten to twelve people' }); V('Review the quarter to date numbers', { time: '', text: 'Review the quarter to date numbers' });
  ok(Paul.split('call the bank tomorrow and also email Dana; buy milk').join('|') === 'call the bank tomorrow|email Dana|buy milk', 'several things in one breath', Paul.split('call the bank tomorrow and also email Dana; buy milk')); ok(Paul.split('Dana also owes me the map').length === 1, 'one thing stays one');
  const a = Paul.answer(v, 'who owes me something'); ok(/Dana/.test(a.say) && /travel line/.test(a.say), 'the spoken answer names it', a); ok(/plumber/.test(Paul.answer(v, "what's on tomorrow").text), 'tomorrow read out', Paul.answer(v, "what's on tomorrow").text); ok(Paul.answer(v, 'read me my list').items.length === 0 && /has a date|have a date|every one has/.test(Paul.answer(v, 'read me my list').text), 'the list read out', Paul.answer(v, 'read me my list'));
}
// repeats
ok(Paul.repeat('2026-12-31', 'month', T) === '2027-01-31', 'month end', Paul.repeat('2026-12-31', 'month', T));
ok(Paul.repeat('2027-01-31', 'month', '2027-01-31') === '2027-02-28', 'feb', Paul.repeat('2027-01-31', 'month', '2027-01-31'));
ok(Paul.repeat('2027-01-01', 'workday', '2027-01-01') === '2027-01-04', 'workday');
ok(Paul.repeat('2024-02-29', 'year', T) === '2027-02-28', 'leap', Paul.repeat('2024-02-29', 'year', T));
// promise: random files, 60 days with nobody answering
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = a => a[Math.floor(rnd() * a.length)];
let worst = 0, cases = 0, in14 = 0; const late14 = [], kinds = {};
for (let round = 0; round < 60; round++) {
  const ps = Array.from({ length: 5 }, (_, i) => ({ id: 'p' + i, name: 'Project ' + 'ABCDE'[i] + 'xyz', area: pick(['Work', 'Personal']), state: pick(['on', 'on', 'on', 'someday']), made: Paul.plus(T, -Math.floor(rnd() * 40)), due: rnd() < .4 ? Paul.plus(T, Math.floor(rnd() * 90)) : '' }));
  const items = Array.from({ length: 30 }, (_, i) => ({ id: 'i' + i, text: 'Thing ' + i, kind: 'task', order: i, made: Paul.plus(T, -Math.floor(rnd() * 40)), state: pick(['open', 'open', 'open', 'open', 'waiting', 'someday']), day: rnd() < .45 ? Paul.plus(T, Math.floor(rnd() * 24) - 6) : '', due: rnd() < .3 ? Paul.plus(T, Math.floor(rnd() * 100) - 5) : '', project: rnd() < .6 ? pick(ps).id : '', who: rnd() < .3 ? 'Dana' : '', time: '' }));
  const events = []; for (let d = 0; d < 60; d++) for (let k = 0; k < Math.floor(rnd() * 4); k++) { const a = 480 + Math.floor(rnd() * 36) * 15; events.push({ id: d + '-' + k, title: 'Meeting ' + k, day: Paul.plus(T, d), a, b: a + pick([30, 60, 90]) }); }
  const x = { date: T, min: 450, items, projects: ps, events, set: {} }, seen = {}; items.forEach(i => i.day0 = i.day);
  for (let d = 0; d < 60; d++) {
    x.date = Paul.plus(T, d); ok(Paul.loose(x).length === 0, 'loose on day ' + d, Paul.loose(x).map(i => i.id));
    for (const s of Paul.settle(x)) { const i = x.items.find(i => i.id === s.id); i.day = s.day; i.by = s.by; }
    const pg = Paul.day(x, x.date), asked = Paul.questions(x).map(q => q.id || q.project), shown = new Set([...pg.items, ...pg.chase, ...pg.heads].map(i => i.id).concat(asked)); ok(asked.length <= 3, 'at most three questions', asked.length); for (const v of [...x.items, ...x.projects]) if (asked.includes(v.id)) v.asked = x.date; ok(JSON.stringify(Paul.questions(x).map(q => q.id || q.project)) === JSON.stringify(asked), 'questions stay put during the day');
    const rows = pg.rows.flatMap(r => r.items || []).map(i => i.id); ok(rows.length === pg.items.length && new Set(rows).size === rows.length, 'each task once on the page', { r: rows.length, i: pg.items.length });
    x.items.forEach(i => { const l = Paul.look(i, x); if (!l) return; if (l.why === 'after') { const n = Paul.next(x, Paul.proj(x, i.project)); if (shown.has(n.id) || shown.has(i.project)) seen[i.id] = seen[i.id] ?? d; return; } if (l.day === x.date && ['day', 'due', 'chase'].includes(l.why)) ok(shown.has(i.id), 'due back but not on the page', { i, l }); const p = Paul.proj(x, i.project); if (shown.has(i.id) || (p && p.state === 'someday' && shown.has(p.id))) seen[i.id] = seen[i.id] ?? d; });
    Paul.note(x); Paul.report(x);
  }
  x.items.forEach(i => { cases++; const first = seen[i.id]; ok(first !== undefined, 'never came up in 60 days', i); worst = Math.max(worst, first ?? 99); if (first <= 13) in14++; else if (!(i.day0 > Paul.plus(T, 13)) && i.state !== 'someday' && !i.due) { late14.push(first); const pr = Paul.proj(x, i.project); kinds[i.state + (i.day0 ? ' dated' : '') + (pr ? ' in ' + pr.state + ' project' : '')] = (kinds[i.state + (i.day0 ? ' dated' : '') + (pr ? ' in ' + pr.state + ' project' : '')] || 0) + 1; } });
}
console.log(`checks ${n}, failed ${bad}. ${cases} open items over 60 untouched days: longest wait before one came up ${worst} days. ${in14} came up within 14 days; the rest were parked, or carried a later date of their own (${late14.length} exceptions)`);
// days away: the pile becomes one question, and one tap sets it out four a day
{
  const T = '2027-01-12', items = Array.from({ length: 17 }, (_, i) => ({ id: 'z' + i, text: 'Thing ' + i, kind: 'task', state: 'open', day: i < 12 ? '2026-12-' + (15 + i) : '', due: i >= 12 ? (i < 15 ? '2027-01-0' + (i - 8) : '2027-01-14') : '', made: '2026-12-10', order: i })), c = { date: T, min: 480, items, projects: [], events: [], set: {} };
  const q = Paul.questions(c), s = Paul.spread(c), per = {}; s.forEach(x => { per[x.day] = (per[x.day] || 0) + 1; }); const bad = [];
  if (q[0].type !== 'spread' || q.length > 3 || q.some(x => x.type === 'stuck')) bad.push(['questions', q]); if (Math.max(...Object.values(per)) > 4) bad.push(['more than four a day', per]); if (s.some(x => !Paul.works(x.day, {}) || x.day < T)) bad.push(['bad day', s]);
  if (s.slice(0, 3).some(x => x.day !== T)) bad.push(['past deadlines first', s]); const after = { ...c, items: items.map(i => { const x = s.find(y => y.id === i.id); return x ? { ...i, day: x.day, hush: T } : i; }) }; if (Paul.loose(after).length || Paul.questions(after).some(x => x.type === 'spread' )) { const l = after.items.filter(i => Paul.late(i, T)).length; if (l >= 5 || Paul.loose(after).length) bad.push(['after', l]); }
  if (!/^\w+ things have passed their day/.test(Paul.askText(q[0], c))) bad.push(['words', Paul.askText(q[0], c)]);
  console.log('days away:', bad.length ? 'FAIL ' + JSON.stringify(bad).slice(0, 600) : 'ok', JSON.stringify(per)); if (bad.length) process.exitCode = 1;
}
console.log(kinds); process.exit(bad ? 1 : 0);
