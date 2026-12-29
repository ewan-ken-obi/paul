/* Pieces every page uses: a ruled section, a list row, a line of day buttons. */
import { memo, useState } from 'react';
import type { ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Stack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { createSwipe } from '@astryxdesign/core/Swipe';
import { MediaTheme } from '@astryxdesign/core/theme';
import { colorVars, spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import { media } from './media.stylex';
import Paul from './engine.js';
import { act, ctx } from './store.js';
import { open, say, go, item } from './ui';

const s = stylex.create({
  rule: { borderBlockEndWidth: 'var(--paul-rule)', borderBlockEndStyle: 'solid', borderBlockEndColor: colorVars['--color-accent'], paddingBlockEnd: spacingVars['--spacing-2'] },
  late: { color: colorVars['--color-error'], fontWeight: 700 },
  break: { overflowWrap: 'anywhere' }, lines: { whiteSpace: 'pre-line' },
  band: { backgroundColor: { default: 'var(--paul-band)', '@media print': 'transparent' } }, onBand: { color: { default: 'var(--paul-on-band)', '@media print': 'black' } },
  screen: { display: { default: 'flex', '@media print': 'none' } },
  /* laid a hair over the band above it, so no light line shows between the two on any screen */
  joined: { marginBlockStart: 'calc(-1 * var(--spacing-0-5))', paddingBlockStart: spacingVars['--spacing-0-5'] },
  paper: { backgroundColor: colorVars['--color-background-body'], minHeight: { default: '100dvh', '@media print': 0 }, zoom: { default: null, '@media print': 0.7 } },
  inner: { width: '100%', maxWidth: 'var(--paul-page)', marginInline: 'auto', boxSizing: 'border-box', paddingInlineStart: { default: 'max(var(--spacing-5), env(safe-area-inset-left))', [media.wide]: spacingVars['--spacing-10'], '@media print': 0 }, paddingInlineEnd: { default: 'max(var(--spacing-5), env(safe-area-inset-right))', [media.wide]: spacingVars['--spacing-10'], '@media print': 0 } },
  strip: { position: 'fixed', insetInline: 0, insetBlockStart: 0, height: 'env(safe-area-inset-top)', backgroundColor: 'var(--paul-band)', zIndex: 5 },
  two: { display: 'grid', alignItems: 'start', columnGap: spacingVars['--spacing-12'], rowGap: spacingVars['--spacing-8'], gridTemplateColumns: { default: 'minmax(0, 1fr)', [media.wide]: 'minmax(0, 1.25fr) minmax(0, 1fr)', '@media print': 'minmax(0, 1fr) minmax(0, 1fr)' } },
  end: { whiteSpace: 'nowrap' }, grow: { flexGrow: 1, minWidth: 0 },
  on: { fontWeight: 700, textDecorationLine: 'underline', textDecorationThickness: '2px', textUnderlineOffset: '6px' }
});

/* Green ground: Paul is speaking. */
export const Band = ({ children, as, joined }: { children: ReactNode; as?: any; joined?: boolean }) => <VStack as={as} xstyle={[s.band, joined && s.joined]}><MediaTheme mode="dark"><VStack xstyle={s.onBand}>{children}</VStack></MediaTheme></VStack>;
export const Inner = ({ children, ...p }: any) => <VStack {...p} xstyle={[s.inner, p.xstyle]}>{children}</VStack>;
export const Two = ({ children, as }: { children: ReactNode; as?: any }) => <VStack as={as} xstyle={s.two}>{children}</VStack>;
export const Strip = () => <VStack xstyle={s.strip} aria-hidden="true" />;
export const Block = ({ title, end, children, level = 2 }: { title: ReactNode; end?: ReactNode; children?: ReactNode; level?: 2 | 3 }) => <VStack as="section"><HStack hAlign="between" align="end" gap={3} xstyle={s.rule}><Heading level={level}>{title}</Heading>{end}</HStack>{children}</VStack>;
export const Quiet = ({ children, as = 'p' }: { children: ReactNode; as?: any }) => <Text type="supporting" color="secondary" as={as} textWrap="pretty">{children}</Text>;
export const Late = ({ children }: { children: ReactNode }) => <Text type="inherit" xstyle={s.late}>{children}</Text>;
export const Choices = ({ children }: { children: ReactNode }) => <HStack gap={2} wrap="wrap">{children}</HStack>;

/* On a phone a row swipes: right for done, left for tomorrow. The same two verbs are in the row's box and its editor. */
const swipe = createSwipe({
  swipeBehavior: 'commit',
  leading: [{ id: 'done', label: 'Done', onActivate: ({ itemKey }: any) => say(act.done(String(itemKey))) }],
  trailing: [{ id: 'tomorrow', label: 'Tomorrow', onActivate: ({ itemKey }: any) => { const i = item(String(itemKey)); if (i) say(act.when(i.id, Paul.plus(ctx().date, 1))); } }]
} as any);

/* One line under a task: only what changes what you do with it. Words heard by a microphone are marked, since they can be misheard. */
const FROM: Record<string, string> = { Email: 'from email', Voice: 'said to Siri', Claude: 'said to Claude' };
export function facts(i: any, c: any, hide: string[] = []) {
  const p = Paul.proj(c, i.project), out: string[] = [];
  if (i.state === 'waiting') out.push(`${i.who || 'Someone'} has had this since ${Paul.rel(i.since || i.made, c.date)}`);
  if (Paul.isTime(i.time)) { if (!hide.includes('time')) out.push(`${Paul.spoken(Paul.mins(i.time))}${c.alerts ? ', with an alert' : ''}`); else if (c.alerts) out.push('with an alert'); }
  if (i.who && i.state !== 'waiting' && !i.text.includes(i.who)) out.push(`with ${i.who}`);
  if (i.rep) out.push(Paul.REP[i.rep as keyof typeof Paul.REP]);
  if (p && !hide.includes('project')) out.push(p.name);
  if (i.src && FROM[i.src.k] && !hide.includes('src')) out.push(FROM[i.src.k]);
  if (i.moved >= 3) out.push(`moved ${Paul.num(i.moved).toLowerCase()} times`);
  return out;
}
type RowProps = { i: any; c: any; hide?: string[]; end?: ReactNode; still?: boolean };
/* a row is drawn again only when something it shows has changed */
const same = (a: RowProps, b: RowProps) => a.i === b.i && a.end === b.end && a.still === b.still && a.c.date === b.c.date && a.c.alerts === b.c.alerts && (a.hide || []).join() === (b.hide || []).join() && Paul.proj(a.c, a.i.project) === Paul.proj(b.c, b.i.project);
export const ItemRow = memo(function ItemRow({ i, c, hide = [], end, still }: RowProps) {
  const done = i.state === 'done', gone = done || i.state === 'dropped', late = !gone && Paul.late(i, c.date), l = gone ? '' : Paul.lateText(i, c.date), f = facts(i, c, hide), shown = l && !(hide.includes('due') && !late);
  return <ListItem itemKey={i.id} align="first-line" swipe={gone || still ? undefined : swipe} onClick={() => open(i.id)}
    startContent={i.kind === 'note' ? undefined : <CheckboxInput label={done ? `Put back: ${i.text}` : `Done: ${i.text}`} isLabelHidden value={done} onChange={() => say(act.done(i.id))} />}
    label={<Text display="block" maxLines={i.kind === 'note' ? 4 : 0} hasTruncateTooltip={false} xstyle={[s.break, i.kind === 'note' && s.lines]} textWrap="pretty" color={gone ? 'secondary' : 'primary'} hasStrikethrough={gone}>{i.text}</Text>}
    description={shown || f.length ? <Text type="supporting" color="secondary" xstyle={s.break}>{shown && (late ? <Late>{l}</Late> : l)}{shown && f.length ? '. ' : ''}{Paul.cap(f.join(', '))}</Text> : undefined}
    endContent={end ? <Text type="supporting" color="secondary" xstyle={s.end}>{end}</Text> : undefined} />;
}, same);
export function Rows({ list, c, hide, end, empty, first = 40 }: { list: any[]; c: any; hide?: string[]; end?: (i: any) => ReactNode; empty?: ReactNode; first?: number }) {
  const [all, setAll] = useState(false), show = all ? list : list.slice(0, first); if (!list.length) return empty ? <VStack paddingBlock={3}><Quiet>{empty}</Quiet></VStack> : null;
  return <><List edge="flush" density="balanced" hasDividers>{show.map(i => <ItemRow key={i.id} i={i} c={c} hide={hide} end={end && end(i)} />)}</List>{show.length < list.length ? <HStack paddingBlock={3}><Button label={`Show ${list.length - show.length} more`} onClick={() => setAll(true)} /></HStack> : null}</>;
}

/* The five answers to "when?" that cover almost everything. */
export function DayButtons({ i, c, size, onPick }: { i: any; c: any; size?: 'sm' | 'md'; onPick?: () => void }) {
  const t = c.date, fri = Paul.plus(Paul.monday(t), 4), next = Paul.plus(Paul.monday(t), 7), opts: [string, string][] = [['Today', t], ['Tomorrow', Paul.plus(t, 1)]];
  if (Paul.gap(t, fri) > 1) opts.push(['Friday', fri]); opts.push(['Next week', next]);
  const pick = (r: any) => { say(r); onPick && onPick(); };
  return <Choices>{opts.map(([l, d]) => <Button key={l} size={size} label={l} variant={i.day === d && i.state !== 'someday' ? 'primary' : 'secondary'} aria-pressed={i.day === d} onClick={() => pick(act.when(i.id, d))} />)}<Button size={size} label="Someday" variant={i.state === 'someday' ? 'primary' : 'secondary'} aria-pressed={i.state === 'someday'} onClick={() => pick(act.someday(i.id))} /></Choices>;
}
export const ProjectLink = ({ p }: { p: any }) => <Link onClick={() => go('project/' + p.id)} color="primary">{p.name}</Link>;
export { s as shared };
