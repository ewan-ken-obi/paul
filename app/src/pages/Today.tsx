import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { VStack, HStack } from '@astryxdesign/core/Stack';
import { Grid } from '@astryxdesign/core/Grid';
import { Text } from '@astryxdesign/core/Text';
import { Link } from '@astryxdesign/core/Link';
import { Button } from '@astryxdesign/core/Button';
import { colorVars, spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import Paul from '../engine.js';
import { act } from '../store.js';
import { say, set, open } from '../ui';
import { Block, Quiet, Rows, Two, ItemRow, shared, Late } from '../parts';
import { List } from '@astryxdesign/core/List';

const s = stylex.create({
  slot: { display: 'grid', gridTemplateColumns: 'var(--paul-time) minmax(0, 1fr)', columnGap: spacingVars['--spacing-3'], borderBlockStartWidth: 'var(--border-width)', borderBlockStartStyle: 'solid', borderBlockStartColor: colorVars['--color-border'] },
  top: { borderBlockStartWidth: 0 }, time: { paddingBlockStart: spacingVars['--spacing-3'] }, body: { paddingBlock: spacingVars['--spacing-3'], overflowWrap: 'anywhere' },
  serif: { fontFamily: 'var(--font-family-heading)', fontWeight: 600 }, fill: { display: 'block', width: '100%', height: '100%', textAlign: 'start', verticalAlign: 'top', minHeight: 'var(--size-element-lg)', borderBlockEndWidth: 'var(--border-width)', borderBlockEndStyle: 'solid', borderBlockEndColor: colorVars['--color-border'] },
  cell: { width: '100%', height: '100%', textAlign: 'start', justifyContent: 'flex-start', fontFamily: 'var(--font-family-heading)' },
  now: { fontWeight: 800, textDecorationLine: 'underline', textDecorationThickness: 'var(--paul-rule)', textUnderlineOffset: '4px' }, box: { width: 'var(--paul-tally)', height: 'var(--paul-tally)', backgroundColor: 'currentColor', flexShrink: 0 }, faint: { color: colorVars['--color-text-secondary'] }, picked: { backgroundColor: colorVars['--color-background-muted'] }, tally: { minHeight: 'var(--paul-tally)', maxWidth: 'calc(var(--paul-tally) * 4 + var(--spacing-0-5) * 3)' }
});

/* The day like a printed itinerary: meetings at their time, tasks in the open stretches between them. */
export function Itinerary({ c, day, compact }: { c: any; day: string; compact?: boolean }) {
  const d = Paul.day(c, day) as any;
  return <VStack>{d.rows.map((r: any, n: number) => <VStack key={r.kind + r.label + n} xstyle={[s.slot, n === 0 && s.top]}>
    <Text xstyle={[s.time, r.event && s.serif]} color={r.event ? 'primary' : 'secondary'} type={r.event ? 'body' : 'supporting'}>{r.label}</Text>
    {r.event ? <VStack xstyle={s.body}><Text weight="bold" color={r.past ? 'secondary' : 'primary'}>{r.event.title}</Text><Text type="supporting" color="secondary">{r.kind === 'all' ? 'all day' : `until ${Paul.clock(r.event.b)}`}{(r.ask || []).map((i: any) => `. ${i.state === 'waiting' ? `Ask ${i.who} for this: ` : 'Raise this: '}${Paul.low(i.text)}`).join('')}{r.event.link && !compact ? <>{'. '}<Link href={r.event.link} target="_blank" rel="noopener" color="inherit" hasUnderline type="inherit">Open</Link></> : null}</Text></VStack>
      : <List edge="flush" density="balanced">{r.items.map((i: any) => <ItemRow key={i.id} i={i} c={c} hide={r.kind === 'task' ? ['time'] : []} />)}</List>}
  </VStack>)}</VStack>;
}

/* Every open thing has a day it comes back. Three weeks of that promise at a glance. */
export function Coming({ c }: { c: any }) {
  const mon = Paul.monday(c.date), f = Paul.file(c, mon, 21) as Record<string, any[]>, days = Object.keys(f), [pick, setPick] = useState('');
  const soon = days.filter(x => x > c.date && f[x].length).slice(0, 4), show = pick ? [pick] : soon;
  return <Block title="Coming back to you"><VStack gap={3} paddingBlockStart={2}>
    <Grid columns={7} gap={0} align="stretch">{days.map((x, n) => { const k = f[x].length, past = x < c.date; return <Link key={x} label={`${Paul.long(x)}, ${k ? Paul.many(k, 'thing').toLowerCase() : 'nothing'}`} onClick={() => setPick(pick === x ? '' : x)} color="primary" type="inherit" xstyle={s.fill}><VStack gap={1.5} paddingBlock={2} xstyle={[s.cell, (past || n % 7 > 4) && s.faint, pick === x && s.picked]}><Text type="inherit" color="inherit" xstyle={x === c.date && s.now}>{+x.slice(8)}</Text><HStack gap={0.5} wrap="wrap" xstyle={s.tally}>{Array.from({ length: Math.min(k, 8) }, (_, j) => <VStack key={j} xstyle={s.box} />)}</HStack></VStack></Link>; })}</Grid>
    <VStack>{show.map((x, n) => <VStack key={x} xstyle={[s.slot, n === 0 && s.top]}><Text type="supporting" color="secondary" xstyle={s.time}>{Paul.brief(x).replace(/,.*? (\d+)$/, ' $1')}</Text><VStack xstyle={s.body}>{f[x].length ? f[x].slice(0, pick ? 20 : 3).map((i: any) => <Text key={i.id} xstyle={shared.break}><Link onClick={() => open(i.id)} color="primary">{i.text}</Link></Text>) : <Quiet>Nothing yet.</Quiet>}{!pick && f[x].length > 3 ? <Quiet>and {f[x].length - 3} more</Quiet> : null}</VStack></VStack>)}</VStack>
    <VStack xstyle={shared.rule} /><Text as="p">{Paul.promise(c)}</Text></VStack></Block>;
}

/* The first minutes: lines to try, in the words Paul reads. */
const TRY = ['Call the dentist Thursday at 2', 'Dana owes me the travel line', 'New project: spring grant by May 1', 'Water the plants every Monday', 'Renew the passport by March 15', 'What is on tomorrow?'];
export const Examples = () => <Block title="Say it in your own words"><VStack gap={3} paddingBlock={3}><Quiet>Tap one to try it. Paul works out the day, the deadline, the project and the person.</Quiet><VStack gap={2}>{TRY.map(t => <Text key={t}><Link onClick={() => dispatchEvent(new CustomEvent('paul-try', { detail: t }))} color="primary" hasUnderline>{t}</Link></Text>)}</VStack><Quiet>Paste a whole list and each line becomes its own entry. Forwarded mail can do the same once Google is connected.</Quiet></VStack></Block>;

export function Today({ c }: { c: any }) {
  const d = Paul.day(c, c.date) as any, asked = new Set((Paul.questions(c) as any[]).map(q => q.id)), owed = d.chase.filter((i: any) => !asked.has(i.id));
  return <Two><VStack gap={8}>
    <Block title={Paul.long(c.date)}>{d.rows.length ? <Itinerary c={c} day={c.date} /> : <VStack paddingBlock={3}><Quiet>{d.done.length ? 'Nothing left for today.' : 'Nothing is set for today. Tell Paul what is on your mind.'}</Quiet></VStack>}</Block>
    {owed.length ? <Block title="Owed to you"><Rows list={owed} c={c} /></Block> : null}
    {d.heads.length ? <Block title="Coming due"><Rows list={d.heads} c={c} /></Block> : null}
    {d.done.length ? <Block title="Done today"><Rows list={d.done} c={c} /></Block> : null}
  </VStack>{c.items.length < 3 ? <Examples /> : <Coming c={c} />}</Two>;
}
export { say, act, set, Button, Late };
