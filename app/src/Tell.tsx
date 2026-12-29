/* One field for everything. Paul reads the line as it is typed and shows how he will file it. */
import { useEffect, useRef, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Stack';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Link } from '@astryxdesign/core/Link';
import { MediaTheme } from '@astryxdesign/core/theme';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { colorVars } from '@astryxdesign/core/theme/tokens.stylex';
import Paul from './engine.js';
import { act, ctx, S } from './store.js';
import { U, set, open, go, item, project } from './ui';
import { DayButtons, Choices } from './parts';
import { canSpeak, speaking, speak } from './voice';
import { notesPrompt } from './AskClaude';

const s = stylex.create({ field: { backgroundColor: colorVars['--color-background-body'], borderColor: 'var(--paul-on-band)', borderWidth: '2px' }, grow: { flexGrow: 1, minWidth: 0 } });

export function reading(text: string, extra: any = {}) {
  const c = ctx() as any, p = Paul.parse(text, c) as any, q = Paul.proj(c, p.project || extra.project) as any, t = c.date, a: string[] = [];
  if (p.kind === 'ask') return 'Press return for the answer.'; if (p.kind === 'project') return `A new project${p.due ? ', due ' + Paul.rel(p.due, t) : ''}.`; if (p.kind === 'note') return `A note${q ? ' for ' + q.name : ''}.`;
  if (p.kind === 'done' || p.kind === 'move' || p.kind === 'drop') { const i = Paul.meant(c, p) as any; return !i ? 'Nothing on the list matches that yet.' : p.kind === 'done' ? `Marks as done: ${Paul.low(i.text)}.` : p.kind === 'drop' ? `Takes it off the list: ${Paul.low(i.text)}.` : `Moves to ${Paul.rel(p.day, t)}: ${Paul.low(i.text)}.`; }
  if (!p.text) return p.day || p.due ? 'What should happen then?' : 'What should happen?';
  if (p.state === 'waiting') a.push(`${p.who || 'Someone'} owes you this`); if (p.day) a.push(Paul.cap(Paul.rel(p.day, t)) + (p.time ? ` at ${Paul.spoken(Paul.mins(p.time))}${c.alerts ? ', with an alert' : ''}` : '')); if (p.due && p.due !== p.day) a.push(`${a.length ? 'due' : 'Due'} ${Paul.rel(p.due, t)}`);
  if (p.state === 'someday') a.push('Someday'); if (p.rep) a.push(Paul.REP[p.rep as keyof typeof Paul.REP]); if (q) a.push(a.length ? `filed under ${q.name}` : `Filed under ${q.name}`); if (!p.day && !p.due && p.state === 'open') a.push(a.length ? 'no day yet' : 'No day yet, so it comes up in the next note');
  return Paul.cap(a.join(', ')) + '.';
}

/* While the phone's keyboard is up, the dock sits on top of it: the visible part of the page is measured, since iPhone does not
   move fixed things out of the keyboard's way. */
function onKeyboard(el: HTMLElement) {
  const v = window.visualViewport, root = document.documentElement, fit = () => { if (v) root.style.setProperty('--paul-keys', `${Math.max(0, Math.round(innerHeight - v.height - v.offsetTop))}px`); };
  const up = () => { if (!matchMedia('(pointer: coarse)').matches) return; set({ typing: true }); fit(); v && (v.addEventListener('resize', fit), v.addEventListener('scroll', fit)); }, down = () => { v && (v.removeEventListener('resize', fit), v.removeEventListener('scroll', fit)); root.style.removeProperty('--paul-keys'); setTimeout(() => { if (document.activeElement !== el && U.typing) set({ typing: false }); }, 120); };
  el.addEventListener('focus', up); el.addEventListener('blur', down); return () => { el.removeEventListener('focus', up); el.removeEventListener('blur', down); down(); };
}
export function Tell({ extra = {}, label = 'Tell Paul', hint, auto, dock }: { extra?: any; label?: string; hint?: string; auto?: boolean; dock?: boolean }) {
  const dark = useMediaQuery('(prefers-color-scheme: dark)'), box = useRef<HTMLInputElement>(null), [text, setText] = useState(U.tell), lines = useRef<string>('');
  useEffect(() => { const f = () => box.current && box.current.focus(); addEventListener('paul-tell', f); return () => removeEventListener('paul-tell', f); }, []);
  /* a pasted list keeps its lines, although the field shows one */
  useEffect(() => { const el = box.current; if (!el) return; const f = (e: ClipboardEvent) => { const t = (e.clipboardData && e.clipboardData.getData('text/plain')) || ''; if (/\n.*\S/.test(t.trim())) { e.preventDefault(); lines.current = t; const n = t.split('\n').filter(x => x.trim()).length; setText(`${n} lines pasted`); } }; el.addEventListener('paste', f); return () => el.removeEventListener('paste', f); }, []);
  useEffect(() => { const f = (e: any) => { setText(e.detail); U.tell = e.detail; box.current && box.current.focus(); }; addEventListener('paul-try', f); return () => removeEventListener('paul-try', f); }, []);
  useEffect(() => (dock && box.current ? onKeyboard(box.current) : undefined), [dock]);
  const change = (v: string) => { lines.current = ''; U.tell = v; setText(v); if (U.reply) set({ reply: null }); };
  const clear = () => { lines.current = ''; U.tell = ''; setText(''); }, word2 = (t: string, f: () => void) => <Link onClick={f} hasUnderline color="inherit" type="inherit">{t}</Link>;
  const send = (spoken?: string) => { const t = spoken ? Paul.split(spoken).join('\n') : lines.current || text; if (!t.trim()) return; const r = act.tell(t, extra) as any; if (r.miss) { U.tell = t; setText(t); return; } /* not understood: the words stay in the field */ clear(); set({ reply: r, at: Date.now() }); };
  const typed = text.trim();
  const line = <VStack role="status" aria-live="polite">{typed ? <Text type="supporting" color="inherit">{lines.current ? <>Each line becomes its own entry. {word2('Keep it as one note', () => { const r = act.note(lines.current, extra); clear(); set({ reply: r as any }); })} {word2('Let Claude sort it', () => { const t = lines.current; clear(); set({ claude: { ...notesPrompt(ctx() as any), fill: t } }); })}</> : reading(text, extra)}</Text> : U.reply ? <Reply /> : hint ? <Text type="supporting" color="secondary">{hint}</Text> : null}</VStack>;
  return <VStack gap={2}>{dock ? line : null}
    <HStack gap={2} align="end">
      <VStack xstyle={s.grow}><MediaTheme mode={dark ? 'dark' : 'light'}><TextInput ref={box as any} label={label} isLabelHidden size="lg" width="100%" value={text} onChange={change} onEnter={() => send()} placeholder={speaking() ? 'Listening' : label} enterKeyHint="send" autoCapitalize="sentences" autoComplete="off" hasAutoFocus={auto} controlXstyle={s.field} /></MediaTheme></VStack>
      {typed && !speaking() ? <Button label="Note it" variant="primary" size="lg" onClick={() => send()} /> : canSpeak() ? <Button label={speaking() ? 'Stop' : 'Speak'} size="lg" aria-pressed={speaking()} onClick={() => speak(setText, t => send(t))} /> : null}
    </HStack>
    {dock ? null : line}
  </VStack>;
}

function Reply() {
  const r = U.reply!, c = ctx() as any, i = r.id ? item(r.id) : null, n = r.next, word = (t: string, f: () => void) => <Link onClick={f} hasUnderline color="inherit" type="inherit">{t}</Link>, undo = r.undo && word('Undo', () => { r.undo!(); set({ reply: null }); });
  useEffect(() => { const t = setTimeout(() => { if (U.reply === r && !r.answer) set({ reply: null }); }, 14000); return () => clearTimeout(t); }, [r]);
  if (r.answer) return <VStack gap={2}><Text color="inherit" as="p">{r.answer.text}</Text>{(r.answer.items || []).slice(0, 6).map((x: any) => <Text key={x.id} type="supporting" color="inherit">{word(x.text, () => open(x.id))}</Text>)}</VStack>;
  const loose = i && i.kind === 'task' && i.state === 'open' && !i.day && !i.due, step = i && i.project && Paul.next(c, project(i.project));
  return <VStack gap={2}><Text type="supporting" color="inherit" as="p">{r.say}{n ? ` Next: ${Paul.low(n.text)}.` : r.left ? ` ${r.left.name} needs a next step.` : ''} {undo}{i ? <> {word('Change', () => open(i.id))}</> : null}{r.project ? <> {word('Open it', () => go('project/' + r.project))}</> : null}{r.left ? <> {word('Add it', () => go('project/' + r.left.id))}</> : null}{n ? <> {word('Today', () => set({ reply: act.when(n.id, c.date) as any }))} {word('Tomorrow', () => set({ reply: act.when(n.id, Paul.plus(c.date, 1)) as any }))}</> : null}</Text>
    {loose && (!step || step.id === i.id) ? <DayButtons i={i} c={c} onPick={() => set({ reply: null })} /> : null}</VStack>;
}
export { Choices, S };
