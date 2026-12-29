import { useEffect } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { VStack, HStack } from '@astryxdesign/core/Stack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Link } from '@astryxdesign/core/Link';
import { Button } from '@astryxdesign/core/Button';
import { useToast } from '@astryxdesign/core/Toast';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { MediaTheme } from '@astryxdesign/core/theme';
import { spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import Paul from './engine.js';
import { S, act, begin, sync, pending } from './store.js';
import { U, PAGES, useStore, go, set, onSay, say, item } from './ui';
import type { Said } from './ui';
import { Band, Inner, Strip, Two, shared } from './parts';
import { media } from './media.stylex';
import { Tell } from './Tell';
import { Questions } from './Questions';
import { Today } from './pages/Today';
import { ListPage, listLine } from './pages/ListPage';
import { Projects, ProjectPage, projectsLine, projectLine } from './pages/Projects';
import { CalendarPage, calendarLine } from './pages/CalendarPage';
import { ReportPage, reportLine } from './pages/ReportPage';
import { Settings, settingsLine, ConnectPage, connectLine } from './pages/Settings';
import { Editor } from './Editor';
import { Letter } from './Letter';
import { AskClaude } from './AskClaude';
import { HomeScreen, inSafari } from './HomeScreen';

const s = stylex.create({
  mark: { fontFamily: 'var(--font-family-heading)', fontWeight: 800, fontSize: 'var(--font-size-2xl)', lineHeight: 1 },
  head: { paddingBlockStart: { default: spacingVars['--spacing-4'], [media.wide]: spacingVars['--spacing-5'] } }, bar: { paddingBlockStart: { default: 'env(safe-area-inset-top)', '@media print': 0 } },
  on: { fontWeight: 700, textDecorationLine: 'underline', textDecorationThickness: '2px', textUnderlineOffset: '6px' },
  push: { marginInlineStart: 'auto' }, beside: { paddingBlockStart: spacingVars['--spacing-2'] }, note: { maxWidth: '34em' },
  dock: { position: 'fixed', insetInline: 0, insetBlockEnd: 0, zIndex: 4, backgroundColor: 'var(--paul-band)', paddingBlockEnd: 'max(var(--spacing-2), env(safe-area-inset-bottom))', transform: 'translateY(calc(-1 * var(--paul-keys, 0px)))', borderBlockStartWidth: 'var(--border-width)', borderBlockStartStyle: 'solid', borderBlockStartColor: 'var(--paul-band-rule)' },
  typing: { paddingBlockEnd: spacingVars['--spacing-3'] },
  onDock: { color: 'var(--paul-on-band)' },
  tab: { flexGrow: 1, flexBasis: 0, textAlign: 'center', minHeight: 'var(--size-element-md)', display: 'grid', placeItems: 'center' },
  page: { paddingBlockStart: spacingVars['--spacing-6'], paddingBlockEnd: { default: 'calc(var(--spacing-12) * 3.6)', [media.wide]: spacingVars['--spacing-12'], '@media print': 0 } },
  sample: { borderBlockEndWidth: 'var(--border-width)', borderBlockEndStyle: 'solid', borderBlockEndColor: 'var(--paul-band-rule)' }
});
const LINES: Record<string, (c: any) => { title: string; line: string }> = { list: listLine, projects: projectsLine, project: projectLine, calendar: calendarLine, report: reportLine, settings: settingsLine, connect: connectLine };

/* Trouble is said once, plainly, on every page, and only when it lasts or needs her. */
function Trouble() {
  const e = S.net as any, off = e.state === 'offline', needs = e.error && (e.state === 'on' || e.fails > 1 || ['key', 'page', 'link'].includes(e.why)); if (S.mode !== 'own' || !S.host || !(off ? pending() : needs) || (e.why === 'key' && U.page === 'settings')) return null;
  return <VStack xstyle={[s.sample, shared.screen]} role="status"><Inner paddingBlock={2}><HStack gap={4} align="center" wrap="wrap"><Text type="supporting" color="inherit">{off ? 'No signal. Changes are kept here and go up later.' : e.error}</Text>{off ? null : e.why === 'key' ? <Button label="Open Settings" size="sm" onClick={() => go('settings')} /> : <Button label="Try again" size="sm" onClick={() => sync({ fresh: true })} />}</HStack></Inner></VStack>;
}
function Nav({ c, wide }: { c: any; wide: boolean }) {
  const cur = U.page === 'project' ? 'projects' : U.page;
  return <HStack gap={6} align="end" wrap="wrap" xstyle={[s.head, shared.screen]}>
    <Link onClick={() => go('today')} label="Paul, today" color="inherit" type="inherit"><Text type="inherit" color="inherit" xstyle={s.mark}>Paul</Text></Link>
    {wide ? <HStack as="nav" gap={5} aria-label="Pages">{PAGES.map(([k, l]) => <Link key={k} href={'#' + k} color="inherit" aria-current={cur === k ? 'page' : undefined}><Text color="inherit" type="inherit" xstyle={cur === k && s.on}>{l}</Text></Link>)}</HStack> : null}
    <HStack gap={5} xstyle={s.push}><Link href="#report" color="inherit"><Text color="inherit" type="inherit" xstyle={U.page === 'report' && s.on}>Report</Text></Link><Link href="#settings" color="inherit"><Text color="inherit" type="inherit" xstyle={U.page === 'settings' && s.on}>Settings</Text></Link></HStack>
  </HStack>;
}
function Dock({ c, extra }: { c: any; extra: any }) {
  const cur = U.page === 'project' ? 'projects' : U.page, up = U.typing;
  return <VStack xstyle={[s.dock, up && s.typing, shared.screen]} role="region" aria-label="Tell Paul"><MediaTheme mode="dark"><VStack gap={1} paddingInline={4} paddingBlockStart={3} xstyle={s.onDock}><Tell extra={extra} dock />{up ? null : <HStack as="nav" aria-label="Pages">{PAGES.map(([k, l]) => <Link key={k} href={'#' + k} color="inherit" type="inherit" xstyle={s.tab} aria-current={cur === k ? 'page' : undefined}><Text color="inherit" xstyle={cur === k && s.on}>{l}</Text></Link>)}</HStack>}</VStack></MediaTheme></VStack>;
}

export function App() {
  const c = useStore(), wide = useMediaQuery('(min-width: 900px)'), toast = useToast();
  /* On a phone Paul answers in the dock, where he was spoken to. On a laptop that line may be out of sight, so he answers in the corner. */
  useEffect(() => { onSay((r: Said) => {
    if (!wide) { set({ reply: r, at: Date.now() }); return; }
    let close = () => {}; const n = r.next, b = (label: string, f: () => void) => <Button key={label} label={label} size="sm" variant="secondary" onClick={() => { close(); f(); }} />;
    close = toast({ uniqueID: 'paul', body: n ? `${r.say} Next: ${Paul.low(n.text)}` : r.left ? `${r.say} ${r.left.name} needs a next step.` : r.say, isAutoHide: true, autoHideDuration: n ? 9000 : 6000,
      endContent: <HStack gap={2} wrap="wrap">{n ? [b('Today', () => say(act.when(n.id, (c as any).date))), b('Tomorrow', () => say(act.when(n.id, Paul.plus(c.date, 1))))] : null}{r.left ? b('Add it', () => go('project/' + r.left.id)) : null}{r.undo ? b('Undo', r.undo) : null}</HStack> } as any);
  }); });
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName) || document.querySelector('dialog[open]')) return; if (e.key === 'n') { e.preventDefault(); dispatchEvent(new Event('paul-tell')); } else if (e.key === '/') { e.preventDefault(); set({ tab: 'open' }); go('list'); setTimeout(() => dispatchEvent(new Event('paul-find')), 60); } else if (/^[1-4]$/.test(e.key)) go(PAGES[+e.key - 1][0]); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  if (S.mode === 'boot') return <Band><Inner paddingBlock={8}><Text color="inherit" xstyle={s.mark}>Paul</Text></Inner></Band>;
  const at = U.page, extra = at === 'project' ? { project: U.arg } : at === 'calendar' && Paul.isDay(U.arg) ? { day: U.arg } : {}, note = Paul.note(c) as any, head = (LINES[at] || LINES.list)(c);
  const Page = at === 'list' ? ListPage : at === 'projects' ? Projects : at === 'project' ? ProjectPage : at === 'calendar' ? CalendarPage : at === 'report' ? ReportPage : at === 'settings' ? Settings : at === 'connect' ? ConnectPage : Today, today = Page === Today, asks = today && Paul.questions(c).length > 0;
  const tell = wide && !['settings', 'report', 'connect'].includes(at) ? <Tell key={at + U.arg} extra={extra} /> : null;
  return <VStack xstyle={shared.paper}><Strip /><Layout height="auto" content={<LayoutContent padding={0} isScrollable={false}>
    {/* the header and Paul's note stand on one green ground, but only the note is part of the page itself */}
    <Band as="header"><VStack xstyle={s.bar}>
      <Trouble />
      {inSafari() ? <VStack xstyle={[s.sample, shared.screen]}><Inner paddingBlock={3}><HomeScreen /></Inner></VStack> : S.mode === 'sample' && at !== 'connect' ? <VStack xstyle={[s.sample, shared.screen]}><Inner paddingBlock={2}><HStack gap={4} align="center" wrap="wrap"><Text type="supporting" color="inherit">{wide ? 'A made-up day at ten past eight. Try anything, nothing is saved.' : 'A made-up day. Try anything.'}</Text><Button label={(S as any).own ? 'Back to my list' : 'Start my own'} size="sm" variant="primary" onClick={() => { begin(); go('today'); set({ reply: null }); }} /></HStack></Inner></VStack> : null}
      <Inner paddingBlockEnd={wide ? 8 : 5}><Nav c={c} wide={wide} /></Inner>
    </VStack></Band>
    <VStack as="main">
      <Band joined><Inner paddingBlockEnd={6}>
        {today ? asks ? <Two><VStack gap={5}><Greeting note={note} />{tell}</VStack><Questions c={c} one={!wide} /></Two> : <VStack gap={5}><Greeting note={note} />{tell && <VStack maxWidth={680}>{tell}</VStack>}</VStack>
          : <Two><VStack gap={2}><Heading level={1} color="inherit" textWrap="balance">{head.title}</Heading><Text type="large" color="inherit" as="p" textWrap="pretty" xstyle={s.note}>{head.line}</Text></VStack>{tell && <VStack xstyle={s.beside}>{tell}</VStack>}</Two>}
      </Inner></Band>
      <Inner xstyle={s.page}><Page c={c} /></Inner>
    </VStack>
  </LayoutContent>} />
    {wide || at === 'connect' ? null : <Dock c={c} extra={extra} />}
    <Editor c={c} wide={wide} /><Letter c={c} wide={wide} /><AskClaude c={c} wide={wide} /></VStack>;
}
const Greeting = ({ note }: { note: any }) => <VStack gap={3}><Heading level={1} type="display-1" color="inherit">{note.hello}</Heading><Text type="large" color="inherit" as="p" textWrap="pretty" xstyle={s.note}>{note.lines.join(' ')}</Text></VStack>;
export { item };
