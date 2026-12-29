/* A project is a finish line and one next step. The rest of its steps wait their turn. */
import { useMemo, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { createReorderable } from '@astryxdesign/core';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { DateInput } from '@astryxdesign/core/DateInput';
import { Selector } from '@astryxdesign/core/Selector';
import Paul from '../engine.js';
import { act, edit, S } from '../store.js';
import { U, go, say, set, project } from '../ui';
import { Block, Quiet, Rows, Two, ItemRow, Late, Choices, shared } from '../parts';
import { stepsPrompt } from '../AskClaude';

const s = stylex.create({ add: { paddingBlockStart: 'var(--spacing-3)' } });
const area = (c: any) => { const a = Paul.opts(c).areas as string[], own = [...new Set(c.projects.map((p: any) => p.area).filter(Boolean))] as string[]; return [...a, ...own.filter(x => !a.includes(x))]; };
export function projectsLine(c: any) {
  const on = c.projects.filter((p: any) => p.state === 'on'), stuck = on.filter((p: any) => !Paul.next(c, p)).length, soon = on.filter((p: any) => p.due && p.due >= c.date).sort((a: any, b: any) => (a.due < b.due ? -1 : 1))[0];
  return { title: 'Projects', line: on.length ? `${Paul.many(on.length, 'project')} in hand. ${stuck ? `${Paul.many(stuck, 'project')} ${stuck === 1 ? 'needs' : 'need'} a next step.` : 'Every one has a next step.'}${soon ? ` ${soon.name} is due first, ${Paul.rel(soon.due, c.date)}.` : ''}` : 'None yet. Type “new project” and its name.' };
}
function state(p: any, c: any) {
  const n = Paul.next(c, p) as any, l = Paul.lookProject(p, c) as any; if (p.state === 'someday') return `Parked. Back ${Paul.rel(l.day, c.date)}.`; if (p.state === 'done') return `Finished ${p.ended ? Paul.rel(p.ended, c.date) : ''}`.trim() + '.';
  return !n ? 'Needs a next step.' : n.state === 'waiting' ? `Waiting on ${n.who || 'someone'}: ${Paul.low(n.text)}.` : `Next: ${Paul.low(n.text)}${l && l.why !== 'when' ? `, ${Paul.rel(l.day, c.date)}` : ''}.`;
}
export function Projects({ c }: { c: any }) {
  const row = (p: any) => { const st = Paul.steps(c, p) as any[], d = st.filter(i => i.state === 'done').length, over = p.due && p.due < c.date && p.state === 'on'; return <ListItem key={p.id} itemKey={p.id} align="first-line" onClick={() => go('project/' + p.id)} label={<Text weight="bold" xstyle={shared.break}>{p.name}</Text>} description={<Text type="supporting" color="secondary" xstyle={shared.break}>{state(p, c)}{st.length && p.state === 'on' ? ` ${d} of ${st.length} done.` : ''}</Text>} endContent={p.due && p.state !== 'done' ? <Text type="supporting" color="secondary" xstyle={shared.end}>{over ? <Late>{`due ${Paul.brief(p.due)}`}</Late> : `due ${Paul.brief(p.due)}`}</Text> : undefined} />; };
  const on = c.projects.filter((p: any) => p.state === 'on'), rest = c.projects.filter((p: any) => p.state !== 'on'), by = (a: any, b: any) => (a.due || '9') < (b.due || '9') ? -1 : (a.due || '9') > (b.due || '9') ? 1 : (a.order || 0) - (b.order || 0);
  return <VStack gap={8}>{area(c).map(a => { const l = on.filter((p: any) => (p.area || area(c)[0]) === a).sort(by); return l.length ? <Block key={a} title={a}><List edge="flush" hasDividers>{l.map(row)}</List></Block> : null; })}
    <NewProject c={c} />
    {rest.length ? <Block title="Parked and finished"><List edge="flush" hasDividers>{rest.sort((a: any, b: any) => (a.state < b.state ? 1 : -1)).map(row)}</List></Block> : null}</VStack>;
}
function NewProject({ c }: { c: any }) {
  const [name, setName] = useState(''), [step, setStep] = useState(''), [ar, setAr] = useState(area(c)[0]);
  const add = () => { if (!name.trim()) return; const r = act.tell('new project: ' + name, { area: ar }) as any; if (step.trim() && r.project) act.tell(step, { project: r.project }); setName(''); setStep(''); if (r.project) go('project/' + r.project); };
  return <Block title="Start a project"><VStack gap={3} maxWidth={680} xstyle={s.add}><HStack gap={3} wrap="wrap"><TextInput label="Name" value={name} onChange={setName} onEnter={add} width={320} placeholder="Spring grant by May 1" /><Selector label="Area" options={area(c)} value={ar} onChange={v => setAr(v as string)} presentation="adaptive" width={200} /></HStack><TextInput label="First step" value={step} onChange={setStep} onEnter={add} width="100%" placeholder="The next thing anyone could do about it" /><HStack><Button label="Start it" variant="primary" onClick={add} isDisabled={!name.trim()} /></HStack></VStack></Block>;
}

export function projectLine(c: any) {
  const p = project(U.arg); if (!p || p.gone) return { title: 'Not found', line: 'That project is not in the list any more.' };
  const st = Paul.steps(c, p) as any[], left = st.filter(i => i.state === 'open' || i.state === 'waiting').length, h = (Paul.hours(c, Paul.monday(c.date), Paul.plus(Paul.monday(c.date), 6)) as any[]).find(x => x.name === p.name);
  return { title: p.name, line: `${state(p, c)}${p.state === 'on' && left ? ` ${Paul.many(left, 'step')} left.` : ''}${p.due && p.state === 'on' ? ` Due ${Paul.rel(p.due, c.date)}.` : ''}${h ? ` ${Paul.dur(h.mins)} on the calendar this week.` : ''}` };
}
export function ProjectPage({ c }: { c: any }) {
  const p = project(U.arg), st = p ? (Paul.steps(c, p) as any[]) : [], open = st.filter(i => i.state === 'open'), key = open.map(i => i.id).join();
  /* a dragged step takes a place between its new neighbours */
  const order = useMemo(() => createReorderable({ onReorder: ({ key: k, to }: any) => { const l = open.filter(i => i.id !== k), a = l[to - 1], b = l[to], n = a && b ? ((a.order || 0) + (b.order || 0)) / 2 : a ? (a.order || 0) + 1 : (b ? b.order || 0 : 0) - 1; edit((w: any) => w.put('items', { id: String(k), order: n })); } }), [key]); // eslint-disable-line
  if (!p || p.gone) return <HStack><Button label="All projects" onClick={() => go('projects')} /></HStack>;
  const wait = st.filter(i => i.state === 'waiting'), some = st.filter(i => i.state === 'someday'), done = st.filter(i => i.state === 'done').reverse(), notes = c.items.filter((i: any) => i.kind === 'note' && i.project === p.id), n = Paul.next(c, p) as any, put = (o: any) => act.project(p.id, o), t = c.date;
  const state3 = (o: any, words: string) => say({ say: words, undo: put(o).undo });
  return <Two><VStack gap={8}>
    <Block title="Steps">{open.length ? <List edge="flush" hasDividers reorderable={open.length > 1 ? order : undefined}>{open.map(i => <ItemRow key={i.id} i={i} c={c} hide={['project']} end={n && n.id === i.id ? 'next' : ''} still />)}</List> : <VStack paddingBlock={3}><Quiet>{wait.length ? 'Everything left is with someone else.' : 'No step is set. What is the next thing anyone could do about it?'}</Quiet></VStack>}
      <AddLine label="Add a step" place="Add a step" onAdd={t2 => { const r = act.tell(t2, { project: p.id }) as any; say(r); }} /><Choices><Button label="Ask Claude for the steps" onClick={() => set({ claude: stepsPrompt(p, c) })} /></Choices></Block>
    {wait.length ? <Block title="Waiting on others"><Rows list={wait} c={c} hide={['project']} /></Block> : null}
    <Block title="Notes"><Rows list={notes} c={c} hide={['project']} /><AddLine label="Add a note" place="Add a note" onAdd={t2 => { act.tell(t2, { project: p.id, kind: 'note' }); }} /></Block>
    {some.length ? <Block title="Someday"><Rows list={some} c={c} hide={['project']} /></Block> : null}
    {done.length ? <Block title={`Done, ${done.length} of ${st.length}`}><Rows list={done.slice(0, 20)} c={c} hide={['project']} end={i => (i.done ? Paul.rel(i.done, t) : '')} /></Block> : null}
  </VStack>
    <Block title="About this project"><VStack gap={4} paddingBlock={4}>
      <TextArea label="Done means" value={p.goal || ''} onChange={v => put({ goal: v })} rows={3} placeholder="One sentence that is true when it is finished" />
      <DateInput label="Deadline" value={(p.due || undefined) as any} onChange={v => put({ due: v || '' })} hasClear placeholder="None" />
      <Selector label="Area" options={area(c)} value={p.area || area(c)[0]} onChange={v => put({ area: v })} presentation="adaptive" />
      <TextInput label="Name" value={p.name} onChange={v => put({ name: v })} /><TextInput label="Words that also mean this project" description="Paul files lines and meetings that hold one of these words here." value={p.also || ''} onChange={v => put({ also: v })} />
      <HStack gap={2} wrap="wrap">{p.state === 'on' ? <><Button label="It is finished" variant="primary" onClick={() => state3({ state: 'done', ended: t }, `${p.name} is closed.`)} /><Button label="Park it" onClick={() => state3({ state: 'someday', seen: t }, `${p.name} is parked. It comes back in a month.`)} /></> : <Button label="Bring it back" variant="primary" onClick={() => state3({ state: 'on' }, `${p.name} is active again.`)} />}
        <Button label="Delete" variant="destructive" onClick={() => { const undo = edit((w: any) => { w.drop('projects', p.id); c.items.filter((i: any) => i.project === p.id).forEach((i: any) => w.put('items', { id: i.id, project: '' })); }); go('projects'); say({ say: 'Deleted. Its steps are still on the list.', undo }); }} /></HStack>
    </VStack></Block></Two>;
}
export function AddLine({ label, place, onAdd }: { label: string; place: string; onAdd: (t: string) => void }) {
  const [v, setV] = useState(''), add = () => { if (v.trim()) { onAdd(v); setV(''); } };
  return <HStack gap={2} align="end" paddingBlock={3}><VStack xstyle={shared.grow}><TextInput label={label} isLabelHidden placeholder={place} value={v} onChange={setV} onEnter={add} width="100%" enterKeyHint="done" /></VStack>{v.trim() ? <Button label="Add" variant="primary" onClick={add} /> : null}</HStack>;
}
export { S, Link };
