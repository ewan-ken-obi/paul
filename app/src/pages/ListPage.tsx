/* Everything that is open, in the order it comes back. Nothing here is ever undated. */
import { useEffect, useRef } from 'react';
import { VStack, HStack } from '@astryxdesign/core/Stack';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Text } from '@astryxdesign/core/Text';
import { Link } from '@astryxdesign/core/Link';
import Paul from '../engine.js';
import { U, set } from '../ui';
import { Block, Quiet, Rows, Two, shared } from '../parts';
import { AddLine } from './Projects';
import { act } from '../store.js';

const TABS: [string, string][] = [['open', 'Open'], ['waiting', 'Waiting'], ['someday', 'Someday'], ['note', 'Notes'], ['done', 'Done']];
const NEAR = ['Late', 'Today', 'Tomorrow', 'This week'];
const of = (c: any, tab: string) => c.items.filter((i: any) => tab === 'note' ? i.kind === 'note' : i.kind !== 'note' && (tab === 'done' ? i.state === 'done' || i.state === 'dropped' : i.state === tab));
export function listLine(c: any) {
  const o = of(c, 'open'), w = of(c, 'waiting'), late = o.filter((i: any) => Paul.late(i, c.date)).length;
  return { title: 'The list', line: `${Paul.promise(c)} ${late ? `${Paul.many(late, 'thing')} ${late === 1 ? 'is' : 'are'} late.` : 'Nothing is late.'}${w.length ? ` ${Paul.many(w.length, 'thing')} ${w.length === 1 ? 'is' : 'are'} waiting on others.` : ''}` };
}
const match = (i: any, c: any, q: string) => { const p = Paul.proj(c, i.project) as any, h = `${i.text} ${i.who} ${i.note || ''} ${p ? p.name + ' ' + p.area : ''}`.toLowerCase(); return q.toLowerCase().split(/\s+/).filter(Boolean).every(w => h.includes(w)); };
export function groups(list: any[], c: any) {
  const t = c.date, sun = Paul.plus(Paul.monday(t), 6), g: Record<string, any[]> = {}, put = (k: string, i: any) => (g[k] = g[k] || []).push(i);
  const at = (i: any, l: any) => (i.day && i.due ? (i.day < i.due ? i.day : i.due) : i.day || i.due) || l.day;
  list.map(i => ({ i, l: Paul.look(i, c) as any })).sort((a, b) => { const x = at(a.i, a.l), y = at(b.i, b.l); return x < y ? -1 : x > y ? 1 : (a.i.time || '99') < (b.i.time || '99') ? -1 : (a.i.time || '99') > (b.i.time || '99') ? 1 : Paul.rank(b.i, c) - Paul.rank(a.i, c) || (a.i.order || 0) - (b.i.order || 0); }).forEach(({ i, l }) => {
    const d = i.day || i.due; if (Paul.late(i, t)) return put('Late', i); if (!d) return put(l.why === 'after' ? 'After an earlier step' : 'No day yet', i);
    const x = i.day && i.due ? (i.day < i.due ? i.day : i.due) : d; put(x === t ? 'Today' : x === Paul.plus(t, 1) ? 'Tomorrow' : x <= sun ? 'This week' : x <= Paul.plus(sun, 7) ? 'Next week' : 'Later', i);
  }); return ['Late', 'Today', 'Tomorrow', 'This week', 'Next week', 'Later', 'No day yet', 'After an earlier step'].filter(k => g[k]).map(k => [k, g[k]] as [string, any[]]);
}
export function ListPage({ c }: { c: any }) {
  const box = useRef<any>(null), tab = U.tab, q = U.search.trim(), list = of(c, tab).filter((i: any) => !q || match(i, c, q));
  useEffect(() => { const f = () => box.current && box.current.focus(); addEventListener('paul-find', f); return () => removeEventListener('paul-find', f); }, []);
  const when = (i: any) => { const d = i.day && i.due ? (i.day < i.due ? i.day : i.due) : i.day || i.due; return d && Paul.gap(c.date, d) > 1 ? Paul.brief(d) : ''; };
  return <VStack gap={8}>
    <HStack gap={4} wrap="wrap" hAlign="between" align="center"><HStack as="nav" gap={5} paddingBlock={2} aria-label="What to show">{TABS.map(([k, l]) => <Link key={k} onClick={() => set({ tab: k })} color={tab === k ? 'primary' : 'secondary'} type="inherit" aria-current={tab === k ? 'true' : undefined}><Text color="inherit" type="inherit" xstyle={tab === k && shared.on}>{l}</Text></Link>)}</HStack>
      <TextInput ref={box} label="Search the list" isLabelHidden placeholder="Search" type="search" value={U.search} onChange={v => set({ search: v })} hasClear width={260} /></HStack>
    {tab === 'open' ? (() => { const g = groups(list, c), show = ([k, l]: [string, any[]]) => <Block key={k} title={k} end={<Quiet as="span">{l.length}</Quiet>}><Rows list={l} c={c} end={k === 'This week' || k === 'Next week' || k === 'Later' ? when : undefined} hide={['due']} /></Block>, near = g.filter(([k]) => NEAR.includes(k)), far = g.filter(([k]) => !NEAR.includes(k)); return near.length && far.length ? <Two><VStack gap={8}>{near.map(show)}</VStack><VStack gap={8}>{far.map(show)}</VStack></Two> : <VStack gap={8}>{g.map(show)}</VStack>; })()
      : tab === 'done' ? byDay(list).map(([d, l]) => <Block key={d} title={Paul.cap(Paul.rel(d, c.date))} end={<Quiet as="span">{l.length}</Quiet>}><Rows list={l} c={c} /></Block>)
        : <Block title={tab === 'waiting' ? 'Waiting on others' : tab === 'someday' ? 'Someday' : 'Notes'}>{tab === 'note' ? <AddLine label="Add a note" place="Add a note" onAdd={t => { act.note(t); }} /> : null}<Rows list={[...list].sort((a, b) => (tab === 'waiting' ? (Paul.chaseDay(a, c) < Paul.chaseDay(b, c) ? -1 : 1) : (b.made || '') < (a.made || '') ? -1 : 1))} c={c} end={tab === 'note' ? undefined : i => { const l = Paul.look(i, c) as any; return l ? `back ${Paul.rel(l.day, c.date)}` : ''; }} /></Block>}
    {!list.length ? <Quiet>{q ? `Nothing matches “${q}” here.` : tab === 'open' ? 'Nothing is open. Tell Paul what comes next.' : tab === 'waiting' ? 'Nobody owes you anything. Try “Dana owes me the travel line”.' : tab === 'someday' ? 'Nothing is parked. Things put here come back once a month.' : tab === 'note' ? 'No notes yet. Start a line with “note:”.' : 'Nothing is done yet.'}</Quiet> : null}
  </VStack>;
}
function byDay(list: any[]) { const g: Record<string, any[]> = {}; list.forEach(i => (g[i.done || ''] = g[i.done || ''] || []).push(i)); return Object.keys(g).filter(Boolean).sort().reverse().slice(0, 30).map(k => [k, g[k]] as [string, any[]]); }
