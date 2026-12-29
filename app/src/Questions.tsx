/* At most a few a day, each answered with one tap. This is all the upkeep the list needs. */
import { useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Stack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Link } from '@astryxdesign/core/Link';
import { MediaTheme } from '@astryxdesign/core/theme';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { spacingVars } from '@astryxdesign/core/theme/tokens.stylex';
import Paul from './engine.js';
import { act, edit, spreadOut, S } from './store.js';
import { say, open, set, item, project, go } from './ui';
import { shared } from './parts';

const s = stylex.create({ ask: { borderBlockStartWidth: 'var(--border-width)', borderBlockStartStyle: 'solid', borderBlockStartColor: 'var(--paul-band-rule)', paddingBlock: spacingVars['--spacing-3'] }, first: { borderBlockStartWidth: 'var(--border-width)' }, field: { backgroundColor: 'var(--color-background-body)', borderColor: 'var(--paul-on-band)' } });
const put = (o: any, words: string, k = 'items') => say({ say: words, undo: edit((w: any) => w.put(k, o)) });

function answers(q: any, c: any): [string, () => void][] {
  const t = c.date, i = q.id && item(q.id), p = q.project && project(q.project), day = (d: string) => Paul.cap(Paul.rel(d, t));
  if (q.type === 'spread') return [['Spread them out', () => say(spreadOut())], ['Leave them', () => act.set({ spread: t })]];
  if (q.type === 'when') return [[day(q.best), () => say(act.when(i.id, q.best))], ['Today', () => say(act.when(i.id, t))], ['Another day', () => open(i.id)], ['Someday', () => say(act.someday(i.id))]];
  if (q.type === 'chase') return [[`Write to ${i.who ? i.who.split(' ')[0] : 'them'}`, () => set({ letter: i.id })], ['It came', () => say(act.done(i.id))], ['Not yet', () => say(act.chased(i.id))]];
  if (q.type === 'stuck') return [['Today, first', () => put({ id: i.id, day: t, top: t, moved: 0, hush: t }, `First today: ${Paul.low(i.text)}.`)], [day(q.best), () => put({ id: i.id, day: q.best, moved: 0, hush: t }, `${day(q.best)}: ${Paul.low(i.text)}.`)], ['Make it smaller', () => open(i.id)], ['Drop it', () => say(act.drop(i.id))]];
  if (q.type === 'someday') return [['Not yet', () => put({ id: i.id, seen: t, hush: t }, 'Asked again in a month.')], ['Bring it back', () => put({ id: i.id, state: 'open', day: q.best || Paul.lightest(c, 4), hush: t }, 'Back on the list.')], ['Drop it', () => say(act.drop(i.id))]];
  if (q.type === 'parked') return [['Another month', () => put({ id: p.id, seen: t, hush: t }, 'Asked again in a month.', 'projects')], ['Bring it back', () => { put({ id: p.id, state: 'on', hush: t }, `${p.name} is active again.`, 'projects'); go('project/' + p.id); }], ['It is finished', () => put({ id: p.id, state: 'done', ended: t, hush: t }, `${p.name} is closed.`, 'projects')]];
  return [];
}
function NextStep({ q, c }: { q: any; c: any }) {
  const dark = useMediaQuery('(prefers-color-scheme: dark)'), [text, setText] = useState(''), p = project(q.project), t = c.date;
  const add = () => { if (!text.trim()) return; const r = act.tell(text, { project: p.id }) as any; edit((w: any) => w.put('projects', { id: p.id, hush: t })); setText(''); const i = r.id && item(r.id);
    /* a step without a day gets the lightest one at once, so one answer does not lead to another question */
    if (i && i.state === 'open' && !i.day && !i.due) { const d = Paul.lightest(c, 4), x = act.when(i.id, d) as any; say({ say: `Noted for ${Paul.rel(d, t)}, the lightest day. Filed under ${p.name}.`, id: i.id, undo: () => { x.undo(); r.undo(); } }); } else say(r); };
  return <VStack gap={2}><HStack gap={2} align="end"><VStack xstyle={shared.grow}><MediaTheme mode={dark ? 'dark' : 'light'}><TextInput label={`Next step on ${p.name}`} isLabelHidden placeholder="Next step" size="lg" width="100%" value={text} onChange={setText} onEnter={add} enterKeyHint="done" controlXstyle={s.field} /></MediaTheme></VStack>{text.trim() ? <Button label="Add" variant="primary" size="lg" onClick={add} /> : null}</HStack>
    <HStack gap={2} wrap="wrap"><Button label="It is finished" onClick={() => put({ id: p.id, state: 'done', ended: t, hush: t }, `${p.name} is closed.`, 'projects')} /><Button label="Park it" onClick={() => put({ id: p.id, state: 'someday', seen: t, hush: t }, `${p.name} is parked for a month.`, 'projects')} /></HStack></VStack>;
}
export function Question({ q, c }: { q: any; c: any }) {
  const i = q.id && item(q.id), text = Paul.askText(q, c);
  return <VStack gap={2} xstyle={s.ask}><Text color="inherit" as="p" textWrap="pretty">{i ? <Link onClick={() => open(i.id)} color="inherit">{text}</Link> : text}</Text>
    {q.type === 'next' ? <NextStep key={q.project} q={q} c={c} /> : <HStack gap={2} wrap="wrap">{answers(q, c).map(([l, f], n) => <Button key={l} label={l} variant={n ? 'secondary' : 'primary'} onClick={f} />)}</HStack>}</VStack>;
}
/* All together on a laptop, one at a time on a phone. */
export function Questions({ c, one }: { c: any; one?: boolean }) {
  const q = Paul.questions(c) as any[]; if (!q.length) return null;
  const n = q.length, title = n === 1 ? 'One answer, please' : `${Paul.num(n)} answers, please`;
  return <VStack as="section" gap={2}><Heading level={2} color="inherit">{title}</Heading><VStack>{(one ? q.slice(0, 1) : q).map(x => <Question key={(x.id || x.project || '') + x.type} q={x} c={c} />)}</VStack></VStack>;
}
export { S };
