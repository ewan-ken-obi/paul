/* One item, opened. Changes save as they are made, so the only button that matters is Done. */
import { useState } from 'react';
import { VStack, HStack } from '@astryxdesign/core/Stack';
import { BottomSheet } from '@astryxdesign/core/BottomSheet';
import { Dialog } from '@astryxdesign/core/Dialog';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { DateInput } from '@astryxdesign/core/DateInput';
import { TimeInput } from '@astryxdesign/core/TimeInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Switch } from '@astryxdesign/core/Switch';
import { Button } from '@astryxdesign/core/Button';
import { Link } from '@astryxdesign/core/Link';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Grid } from '@astryxdesign/core/Grid';
import Paul from './engine.js';
import { act, edit, S, bump } from './store.js';
import { U, set, item, say, go } from './ui';
import { DayButtons, Quiet, Choices } from './parts';
import { stepsPrompt, notesPrompt } from './AskClaude';

export function Sheet({ isOpen, onClose, label, wide, children, width = 560 }: any) {
  return wide ? <Dialog isOpen={isOpen} onOpenChange={(v: boolean) => { if (!v) onClose(); }} width={width} maxHeight="88dvh" padding={6} aria-label={label}>{children}</Dialog>
    : <BottomSheet isOpen={isOpen} onOpenChange={(v: boolean) => { if (!v) onClose(); }} label={label} height="capped" padding={5}>{children}</BottomSheet>;
}
export function Editor({ c, wide }: { c: any; wide: boolean }) {
  const i = U.item ? item(U.item) : null, on = !!i && !i.gone, close = () => set({ item: '' });
  return <Sheet isOpen={on} onClose={close} wide={wide} label={i ? i.text : 'Item'}>{on ? <Body key={i.id} i={i} c={c} close={close} /> : null}</Sheet>;
}
function Body({ i, c, close }: { i: any; c: any; close: () => void }) {
  const t = c.date, put = (o: any) => act.change(i.id, o), note = i.kind === 'note', over = i.state === 'done' || i.state === 'dropped', projects = [{ value: '-', label: 'None' }, ...c.projects.filter((p: any) => p.state !== 'done' || p.id === i.project).map((p: any) => ({ value: p.id, label: p.name }))], p = Paul.proj(c, i.project) as any, l = over ? null : (Paul.look(i, c) as any), out = (r: any) => { close(); say(r); };
  const repeats = <Selector label="Repeats" options={[{ value: '-', label: 'Never' }, ...Object.entries(Paul.REP).map(([value, label]) => ({ value, label: Paul.cap(label as string) }))]} value={i.rep || '-'} onChange={v => put({ rep: v === '-' ? '' : v, day: v === '-' ? i.day : i.day || t })} presentation="adaptive" />;
  return <VStack gap={5}>
    <VStack gap={1}><TextArea label={note ? 'Note' : 'Task'} isLabelHidden value={i.text} onChange={v => put({ text: note ? v : v.replace(/\n/g, ' ') })} rows={note ? 10 : 2} />
      {l && l.why !== 'day' ? <Quiet>{l.why === 'when' ? 'No day yet, so Paul asks.' : l.why === 'due' ? `Comes up ${Paul.rel(l.day, t)}, ahead of its deadline.` : l.why === 'chase' ? `Paul brings this up ${Paul.rel(l.day, t)}.` : l.why === 'someday' ? `Comes back ${Paul.rel(l.day, t)}.` : `Comes up after ${Paul.low(((Paul.next(c, p) as any) || { text: 'the step before it' }).text)}.`}</Quiet> : null}
      {i.src && i.src.k === 'Email' ? <Quiet>From an email{i.src.from ? ` by ${i.src.from}` : ''}: {i.src.subject}{i.src.url ? <>{'. '}<Link href={i.src.url} target="_blank" rel="noopener" color="inherit" hasUnderline type="inherit">Open it in Gmail</Link></> : null}</Quiet> : null}</VStack>
    {over ? <HStack gap={2}><Button label="Put it back on the list" variant="primary" onClick={() => out({ say: 'Back on the list.', undo: put({ state: 'open', done: '' }).undo })} /></HStack> : note ? null : <VStack gap={3}><Heading level={3}>When</Heading><DayButtons i={i} c={c} />
      <Grid columns={{ minWidth: 200, max: 2 }} gap={3}><DateInput label="Day" value={(i.day || undefined) as any} onChange={v => put({ day: v || '', state: i.state === 'someday' ? 'open' : i.state, hush: t })} hasClear placeholder="None" width="100%" /><TimeInput label={c.alerts ? 'Time, with an alert' : 'Time'} value={(i.time || undefined) as any} onChange={v => put({ time: v ? String(v).slice(0, 5) : '', day: i.day || t })} hasClear placeholder="None" width="100%" /><DateInput label="Deadline" value={(i.due || undefined) as any} onChange={v => put({ due: v || '' })} hasClear placeholder="None" width="100%" />{repeats}</Grid></VStack>}
    <Grid columns={{ minWidth: 200, max: 2 }} gap={3}><Selector label="Project" options={projects} value={i.project || '-'} onChange={v => put({ project: v === '-' ? '' : v })} presentation="adaptive" />{note ? null : <TextInput label="Person" value={i.who || ''} onChange={v => put({ who: v })} placeholder="Who it involves" width="100%" />}</Grid>
    {note || over ? null : <VStack gap={3}><Switch label={i.who ? `Waiting on ${i.who}` : 'Waiting on someone'} description="Paul brings it up again after three working days." value={i.state === 'waiting'} onChange={v => put(v ? { state: 'waiting', since: t, day: '' } : { state: 'open', since: '' })} /></VStack>}
    {note ? null : <TextArea label="Notes" value={i.note || ''} onChange={v => put({ note: v })} rows={3} />}
    {over || note ? null : <Hold i={i} c={c} />}
    <HStack gap={2} wrap="wrap">{note ? <><Button label="Find the tasks in it" variant="primary" onClick={() => set({ item: '', claude: { ...notesPrompt(c), fill: i.text, project: i.project } })} /><Button label="Make it a task" onClick={() => put({ kind: 'task', state: 'open', text: i.text.replace(/\n/g, ' ') })} /></> : over ? null : <Button label="Done" variant="primary" onClick={() => out(act.done(i.id))} />}
      {note || over ? null : <><Button label={i.who ? `Write to ${i.who.split(' ')[0]}` : 'Write a message'} onClick={() => set({ item: '', letter: i.id })} /><Button label="Make it a project" onClick={() => { const id = 'p' + i.id; edit((w: any) => { w.put('projects', { id, name: i.text, area: p ? p.area : (Paul.opts(c).areas as string[])[0], state: 'on', due: i.due || '', goal: '', also: '', made: t, order: Date.now() }); w.put('items', { id: i.id, state: 'dropped', done: t }); }); go('project/' + id); }} /><Button label="Ask Claude to split it" onClick={() => set({ item: '', claude: stepsPrompt({ name: i.text, goal: i.note, due: i.due, id: i.project }, c, i) })} /></>}
      <Button label="Delete" variant="destructive" onClick={() => out(act.remove('items', i.id))} /></HStack>
  </VStack>;
}
/* Time for the task on the calendar, in the first stretch that is really open. */
function Hold({ i, c }: { i: any; c: any }) {
  const [busy, setBusy] = useState(false), t = c.date, day = i.day && i.day > t ? i.day : t, h = i.hold && i.hold.day >= t ? i.hold : null;
  const find = (len: number) => { if (Paul.isTime(i.time) && (day > t || Paul.mins(i.time) > c.min)) return { day, a: Paul.mins(i.time), b: Paul.mins(i.time) + len }; for (let n = 0, d = day; n < 10; n++, d = Paul.workday(d, 1, c.set)) { if (!Paul.works(d, c.set)) continue; const a = Paul.fit(c, d, len) as number | null; if (a !== null) return { day: d, a, b: a + len }; } return null; };
  const hold = async (len: number) => { const g = find(len); if (!g) { say('No open stretch that long in the next two weeks.'); return; } const host = S.host as any, words = `${Paul.cap(Paul.rel(g.day, t))}, ${Paul.clock(g.a)} to ${Paul.clock(g.b)}`;
    if (S.mode === 'sample') { S.events = [...S.events, { id: 'h' + Date.now(), cal: 'work', title: i.text, day: g.day, a: g.a, b: g.b, all: false, free: false, link: '', people: '' }] as any; act.change(i.id, { hold: g, day: g.day }); say(`Held: ${words}.`); return; }
    if (host && host.hold && (host.kind !== 'claude' || c.set.google)) { setBusy(true); try { const e = await host.hold({ title: i.text, ...g }); S.events = [...S.events, e] as any; act.change(i.id, { hold: { ...g, link: e.link }, day: g.day }); bump(); say(`Held on your calendar: ${words}.`); } catch (e: any) { say(e.say || 'The calendar did not answer.'); } setBusy(false); return; }
    if (host && host.kind === 'claude') { say('Connect Google in Settings first.'); return; }
    const z = (m: number) => `${g.day.replace(/-/g, '')}T${Paul.hhmm(m).replace(':', '')}00`; open(`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(i.text)}&dates=${z(g.a)}/${z(g.b)}&details=${encodeURIComponent('Time set aside by Paul.')}`, '_blank', 'noopener'); act.change(i.id, { hold: g, day: g.day }); };
  return <VStack gap={2}><Heading level={3}>Time on the calendar</Heading>{h ? <Text type="supporting">Held {Paul.rel(h.day, t)}, {Paul.clock(h.a)} to {Paul.clock(h.b)}.{h.link ? <>{' '}<Link href={h.link} target="_blank" rel="noopener" color="inherit" hasUnderline type="inherit">Open</Link></> : null}</Text> : <Quiet>{Paul.isTime(i.time) ? `Starts at ${Paul.spoken(Paul.mins(i.time))}, so your calendar app can remind you. Nobody is invited.` : 'Paul takes the first open stretch and invites nobody.'}</Quiet>}<Choices>{([[30, '30 minutes'], [60, '1 hour'], [120, '2 hours']] as [number, string][]).map(([n, w]) => <Button key={n} label={w} size="sm" isDisabled={busy} onClick={() => hold(n)} />)}</Choices></VStack>;
}
