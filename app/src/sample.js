/* A made-up day, so everything can be tried before anything real is typed. No real person, place or project is in here. */
import Paul from './engine.js';
export function sample(now) {
  let T = now.date; while (!Paul.works(T, {})) T = Paul.plus(T, 1);
  const d = n => Paul.plus(T, n), wd = n => Paul.workday(T, n, {}), back = n => { let s = T; while (n > 0) { s = Paul.plus(s, -1); if (Paul.works(s, {})) n--; } return s; }, mon = Paul.monday(T);
  const P = (id, name, area, o = {}) => ({ id, name, area, also: '', state: 'on', due: '', goal: '', made: d(-34), order: +id.slice(1), upd: 1, ...o });
  let n = 0; const I = (text, o = {}) => ({ id: 's' + ++n, text, kind: 'task', state: 'open', day: '', time: '', due: '', rep: '', project: '', who: '', note: '', since: '', made: d(-9), order: n, upd: 1, ...o });
  const done = (text, at, o = {}) => I(text, { state: 'done', done: at < mon ? mon : at, ...o });
  const projects = [
    P('p1', 'Spring grant', 'Work', { due: d(17), goal: 'The application is submitted, with budget, summary and two letters.', also: 'grants office, budget page' }),
    P('p2', 'Advising schedule', 'Work', { due: d(24), goal: 'Every advisor has a posted schedule for spring.', also: 'registrar' }),
    P('p3', 'Budget workshop', 'School board', { due: wd(1), goal: 'Questions asked, notes filed.', also: 'board packet, superintendent' }),
    P('p4', 'Kitchen repair', 'Personal', { goal: 'The tap works and the wall is closed.', also: 'plumber, electrician' }),
    P('p5', 'Trip to Portugal', 'Personal', { state: 'someday', seen: d(-12) })
  ];
  const items = [
    I('Send the budget page to the grants office', { due: back(1), project: 'p1' }),
    I('Travel line for the budget', { state: 'waiting', who: 'Dana', since: back(4), project: 'p1' }),
    I('Write the two-page summary', { project: 'p1', due: d(8) }),
    I('Second letter', { state: 'waiting', who: 'Priya', since: back(5), project: 'p1' }),
    I('Read the whole application aloud once', { project: 'p1' }),
    done('Outline the three aims', back(1), { project: 'p1' }), done('Read the call for proposals', d(-20), { project: 'p1' }),
    I('Reply to the registrar about the room change', { day: T, project: 'p2', src: { k: 'Email', subject: 'Room change for Tuesday sections', from: 'Registrar' } }),
    I('Post the draft for comments', { project: 'p2' }), I('Collect the rooms from Marcus', { state: 'waiting', who: 'Marcus', since: T, project: 'p2', text: 'Room numbers for the evening sections' }),
    done('List the advisors and their days', back(2), { project: 'p2' }),
    I('Read the board packet, items 4 to 7', { day: T, project: 'p3', note: 'Item 6 is the bus contract. Compare with last year.' }),
    I('Write three questions for the superintendent', { day: wd(1), project: 'p3' }),
    I('Call the plumber about the upstairs tap', { day: T, time: '13:00', project: 'p4', note: 'Ask for Saturday morning.' }),
    done('Get two quotes', back(1), { project: 'p4' }), I('Choose the tile', { project: 'p4' }),
    I('Renew the passport', { made: T }),
    I('Water the plants', { day: wd(1), rep: 'week' }), I('Comments on the course outline', { day: wd(1) }), I('Return the library books', { day: wd(2) }),
    I('Order a birthday gift for Maya', { due: d(9) }), I('Pay the water bill', { day: d(6), rep: 'month' }), I('Tutoring referral, row 87', { day: wd(2), who: 'Luis' }),
    I('Send the club budget to the treasurer', { day: wd(4) }), I('Sort the photos', { state: 'someday', seen: d(-8) }), I('Learn to make croissants', { state: 'someday', seen: d(-3) }),
    done('Thank Luis for the data', back(1)), done('Book the car service', back(2)),
    I('The budget can be two pages at most. Letters must be on letterhead.', { kind: 'note', project: 'p1', made: d(-6) }), I('The upstairs tap needs a 3/8 valve.', { kind: 'note', project: 'p4', made: d(-2) })
  ];
  const E = (day, a, b, title, cal, o = {}) => ({ id: 'e' + ++n, cal, title, people: '', day, a: Paul.mins(a), b: Paul.mins(b), all: false, free: false, link: '', ...o });
  const events = [
    E(T, '11:00', '12:00', 'Registrar meeting', 'work'), E(T, '14:00', '15:30', 'Course review group', 'work', { people: 'Dana, Luis' }),
    E(wd(1), '09:00', '09:30', 'Team check-in', 'work'), E(wd(1), '16:00', '17:30', 'Budget workshop', 'board'),
    E(wd(2), '10:00', '11:00', 'Spring grant call', 'work', { people: 'Priya' }), E(wd(2), '10:30', '11:30', 'Policy committee', 'board'), E(wd(2), '18:30', '20:00', 'Choir', 'home'),
    E(wd(3), '13:00', '14:00', 'Advising schedule review', 'work'), E(wd(4), '09:00', '09:30', 'Team check-in', 'work'), E(wd(5), '11:00', '12:00', 'Registrar meeting', 'work'), E(wd(6), '15:00', '16:30', 'Course review group', 'work'),
    { id: 'e' + ++n, cal: 'home', title: 'Maya visits', people: '', day: d(9), till: d(12), all: true, free: true, link: '' }
  ];
  for (let s = mon; s < T; s = Paul.plus(s, 1)) if (Paul.works(s, {})) events.push(E(s, '09:00', '09:30', 'Team check-in', 'work'), E(s, '13:00', '14:30', 'Spring grant working time', 'work'));
  return { now: { date: T, min: 490 }, items, projects, events, set: { name: '' }, cals: [{ id: 'work', name: 'Work', main: true, mine: true }, { id: 'board', name: 'School board', mine: true }, { id: 'home', name: 'Family', mine: true }] };
}
