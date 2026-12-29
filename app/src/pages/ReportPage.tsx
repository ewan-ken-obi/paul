/* One page a week, written from the list. It is ready to print, send or read aloud. */
import { useState } from 'react';
import { VStack, HStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { List, ListItem } from '@astryxdesign/core/List';
import Paul from '../engine.js';
import { S, kept } from '../store.js';
import { say, copy } from '../ui';
import { Block, Quiet, Two, shared } from '../parts';

let back = 0;
const make = (c: any) => Paul.report(c, back ? Paul.plus(Paul.monday(c.date), -1) : c.date) as any;
export function reportLine(c: any) { const r = make(c); return { title: r.title, line: r.lead }; }
export function ReportPage({ c }: { c: any }) {
  const [, turn] = useState(0), [busy, setBusy] = useState(false), r = make(c), text = Paul.reportText(r, 12), k = Math.round(kept(r.from, r.to) / 60), host = S.host as any, [need, done, wait, next, proj] = r.parts;
  const part = (p: any) => <Block key={p.name} title={p.name}>{p.rows.length ? <List edge="flush" hasDividers>{p.rows.slice(0, 10).map((x: any, n: number) => <ListItem key={n} itemKey={n} align="first-line" label={<Text>{x.text}</Text>} description={x.tail ? <Text type="supporting" color="secondary">{Paul.cap(x.tail)}</Text> : undefined} />)}</List> : <VStack paddingBlock={3}><Quiet>{p.none}</Quiet></VStack>}{p.rows.length > 10 ? <VStack paddingBlock={3}><Quiet>and {p.rows.length - 10} more</Quiet></VStack> : null}</Block>;
  return <VStack gap={8}><HStack gap={2} wrap="wrap" xstyle={shared.screen}>
    <Button label={back ? 'This week' : 'Last week'} onClick={() => { back = back ? 0 : 1; turn(x => x + 1); dispatchEvent(new Event('hashchange')); }} />
    {(window as any).claude ? null : <Button label="Print" onClick={() => print()} />}
    {typeof navigator.share === 'function' && !(window as any).claude ? <Button label="Share" onClick={() => navigator.share({ title: r.title, text }).catch(() => {})} /> : null}
    <Button label="Copy" onClick={async () => say((await copy(text)) ? 'Copied. Paste it anywhere.' : 'Copying is blocked here. Select the text instead.')} />
    {host && host.report ? <Button label="Email it to me" isLoading={busy} onClick={async () => { setBusy(true); try { await host.report(); say('Sent to your own inbox.'); } catch (e: any) { say(e.say || 'It could not be sent.'); } setBusy(false); }} /> : null}</HStack>
    <Two><VStack gap={8}>{[need, done, wait].map(part)}</VStack><VStack gap={8}>{[next, proj].map(part)}
      {r.time.length ? <Block title="Time in meetings"><List edge="flush" hasDividers>{r.time.map((x: any) => <ListItem key={x.name} itemKey={x.name} label={<Text>{x.name}</Text>} endContent={<Text color="secondary" hasTabularNumbers>{Paul.dur(x.mins)}</Text>} />)}</List><VStack paddingBlock={3}><Quiet>Read from the calendar. Nothing to log.{k ? ` Time spent on this list: ${Paul.dur(Math.max(1, k))}.` : ''}</Quiet></VStack></Block> : k ? <Quiet>Time spent on this list: {Paul.dur(Math.max(1, k))}.</Quiet> : null}
      {(S as any).log.length ? <VStack xstyle={shared.screen}><Block title="What Paul did by himself"><List edge="flush" hasDividers>{(S as any).log.slice(0, 8).map((l: string[], n: number) => <ListItem key={n} itemKey={n} align="first-line" label={<Text>{l[1]}</Text>} endContent={<Text type="supporting" color="secondary" xstyle={shared.end}>{Paul.isDay(l[0].slice(0, 10)) ? `${Paul.rel(l[0].slice(0, 10), c.date)}, ${Paul.clock(Paul.mins(l[0].slice(11, 16)))}` : ''}</Text>} />)}</List></Block></VStack> : null}</VStack></Two></VStack>;
}
