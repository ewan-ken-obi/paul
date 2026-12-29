/* Every calendar in one place, a week to view like a desk diary. It only shows: nobody is invited or notified. */
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Stack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Link } from '@astryxdesign/core/Link';
import { List } from '@astryxdesign/core/List';
import { Switch } from '@astryxdesign/core/Switch';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { colorVars, spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import Paul from '../engine.js';
import { act, S } from '../store.js';
import { U, go } from '../ui';
import { Block, Quiet, ItemRow, Late } from '../parts';
import { media } from '../media.stylex';

const s = stylex.create({
  week: { display: 'grid', gap: { default: spacingVars['--spacing-6'], [media.wide]: spacingVars['--spacing-4'] }, gridTemplateColumns: { default: 'minmax(0, 1fr)', [media.wide]: 'repeat(5, minmax(0, 1fr))' } },
  ends: { gridColumn: { default: 'auto', [media.wide]: 'span 5' }, display: 'grid', gap: spacingVars['--spacing-4'], gridTemplateColumns: { default: 'minmax(0, 1fr)', [media.wide]: 'repeat(2, minmax(0, 1fr))' } },
  day: { borderBlockStartWidth: 'var(--paul-rule)', borderBlockStartStyle: 'solid', borderBlockStartColor: colorVars['--color-accent'], paddingBlockStart: spacingVars['--spacing-2'] }, past: { borderBlockStartColor: colorVars['--color-border'] },
  now: { textDecorationLine: 'underline', textDecorationThickness: 'var(--paul-rule)', textUnderlineOffset: '4px' }, row: { paddingBlock: spacingVars['--spacing-2'], overflowWrap: 'anywhere', borderBlockStartWidth: 'var(--border-width)', borderBlockStartStyle: 'solid', borderBlockStartColor: colorVars['--color-border'] }, first: { borderBlockStartWidth: 0 },
  time: { fontFamily: 'var(--font-family-heading)', fontWeight: 600 }
});
const start = (c: any) => Paul.monday(Paul.isDay(U.arg) ? U.arg : c.date);
export function calendarLine(c: any) {
  const m = start(c), days = Array.from({ length: 7 }, (_, n) => Paul.plus(m, n)), n = days.reduce((k, d) => k + Paul.timed(c, d).length, 0), cl = days.flatMap(d => (Paul.clashes(c, d) as any[]).map(x => [d, x])), work = days.filter(d => Paul.works(d, c.set) && d >= c.date), o = Paul.opts(c), free = work.map(d => ({ d, m: (Paul.openTime(c, d, Paul.mins(o.from), Paul.mins(o.to)) as any[]).reduce((k, g) => k + g[1] - g[0], 0) })).sort((a, b) => b.m - a.m)[0];
  if (S.mode === 'own' && !S.events.length) return { title: 'Calendar', line: S.host ? 'Nothing on the calendar for these weeks.' : 'Connect Google in Settings and every calendar shows here together.' };
  return { title: m === Paul.monday(c.date) ? 'This week' : `Week of ${Paul.brief(m).replace(/^\w+, /, '')}`, line: `${n ? Paul.many(n, 'meeting') : 'No meetings'}.${cl.length ? ` ${(cl[0][1] as any)[0].title} and ${(cl[0][1] as any)[1].title} overlap ${Paul.rel(cl[0][0] as string, c.date)}.` : ''}${free && work.length > 1 ? ` ${Paul.cap(Paul.rel(free.d, c.date))} is the most open, with ${Paul.dur(free.m)} free.` : ''}` };
}
function Day({ d, c }: { d: string; c: any }) {
  const ev = Paul.on(c, d) as any[], hit = new Set((Paul.clashes(c, d) as any[]).flat().map((e: any) => e.id)), items = c.items.filter((i: any) => (d < c.date ? i.kind !== 'note' && i.state === 'done' && i.done === d : Paul.onDay(i, c, d))), o = Paul.opts(c), open = Paul.works(d, c.set) && d >= c.date ? (Paul.openTime(c, d, Math.max(Paul.mins(o.from), d === c.date ? c.min : 0), Paul.mins(o.to)) as any[]).filter(g => g[1] - g[0] >= 60) : [], name = (id: string) => ((S.cals as any[]).find(x => x.id === id) || {}).name, main = ((S.cals as any[]).find(x => x.main) || {}).id;
  return <VStack as="section" gap={2} xstyle={[s.day, d < c.date && s.past]}><Heading level={3} accessibilityLevel={2} color={d < c.date ? 'secondary' : 'primary'}><Text type="inherit" color="inherit" xstyle={d === c.date && s.now}>{Paul.brief(d).replace(/^(\w+), \w+ (\d+)$/, '$1 $2')}</Text></Heading>
    {ev.length ? <VStack>{ev.map((e, n) => <VStack key={e.id} xstyle={[s.row, n === 0 && s.first]}><Text type="supporting" xstyle={s.time}>{e.all ? 'All day' : `${Paul.clock(e.a)} to ${Paul.clock(e.b)}`}</Text>{e.link ? <Link href={e.link} target="_blank" rel="noopener" color="primary">{e.title}</Link> : <Text>{e.title}</Text>}{hit.has(e.id) ? <Text type="supporting"><Late>Overlaps</Late></Text> : null}{e.cal !== main && name(e.cal) ? <Quiet as="span">{name(e.cal)}</Quiet> : null}</VStack>)}</VStack> : <Quiet>{d < c.date ? 'Nothing.' : 'No meetings.'}</Quiet>}
    {open.length && ev.length ? <Quiet>Open {Paul.list(open.map((g: any) => `${Paul.short(g[0])} to ${Paul.short(g[1])}`))}.</Quiet> : null}
    {items.length ? <List edge="flush" density="compact">{items.map((i: any) => <ItemRow key={i.id} i={i} c={c} hide={['project', 'src']} />)}</List> : null}</VStack>;
}
export function CalendarPage({ c }: { c: any }) {
  const wide = useMediaQuery('(min-width: 900px)'), m = start(c), roll = !wide && m === Paul.monday(c.date), work = roll ? [0, 1, 2, 3, 4, 5, 6].map(n => Paul.plus(c.date, n)) : [0, 1, 2, 3, 4].map(n => Paul.plus(m, n)), ends = roll ? [] : [5, 6].map(n => Paul.plus(m, n)), hide = (c.set.hide || []) as string[], cals = S.cals as any[], now = Paul.monday(c.date);
  return <VStack gap={8}><HStack gap={2} wrap="wrap"><Button label="Earlier" onClick={() => go('calendar/' + Paul.plus(m, -7))} isDisabled={m <= Paul.plus(now, -7)} /><Button label="This week" onClick={() => go('calendar')} variant={m === now ? 'primary' : 'secondary'} /><Button label="Later" onClick={() => go('calendar/' + Paul.plus(m, 7))} isDisabled={m >= Paul.plus(now, 21)} /></HStack>
    <VStack xstyle={s.week}>{work.map(d => <Day key={d} d={d} c={c} />)}{ends.length ? <VStack xstyle={s.ends}>{ends.map(d => <Day key={d} d={d} c={c} />)}</VStack> : null}</VStack>
    {cals.length ? <Block title="Calendars shown"><VStack gap={3} paddingBlock={4} maxWidth={480}>{cals.map(k => <Switch key={k.id} label={k.name} value={!hide.includes(k.id)} onChange={v => act.set({ hide: v ? hide.filter(x => x !== k.id) : [...hide, k.id] })} />)}<Quiet>Turning one off hides it here only. Nothing changes in Google Calendar.</Quiet></VStack></Block> : null}</VStack>;
}
