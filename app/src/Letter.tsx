/* Paul drafts, she sends. Nothing leaves without her pressing send in her own mail or messages. */
import { useEffect, useState } from 'react';
import { VStack, HStack } from '@astryxdesign/core/Stack';
import { Heading } from '@astryxdesign/core/Heading';
import { TextArea } from '@astryxdesign/core/TextArea';
import { Button } from '@astryxdesign/core/Button';
import Paul from './engine.js';
import { act, S } from './store.js';
import { U, set, item, say, copy } from './ui';
import { Sheet } from './Editor';
import { Quiet } from './parts';

export function Letter({ c, wide }: { c: any; wide: boolean }) {
  const i = U.letter ? item(U.letter) : null, [text, setText] = useState(''), [busy, setBusy] = useState(false), host = S.host as any, inClaude = !!(window as any).claude;
  useEffect(() => { if (i) setText(Paul.nudge(i, c)); }, [U.letter]); // eslint-disable-line
  const close = () => set({ letter: '' }), subject = i ? Paul.cut(i.text, 80) : '', sent = (words: string) => { const r = i.state === 'waiting' ? act.chased(i.id) : null; close(); say({ say: words + (r ? ' It comes back in three working days.' : ''), undo: r ? r.undo : undefined }); };
  return <Sheet isOpen={!!i} onClose={close} wide={wide} label="Message">{i ? <VStack gap={4}><Heading level={2}>{i.who ? `To ${i.who}` : 'A message'}</Heading><TextArea label="Message" isLabelHidden value={text} onChange={setText} rows={9} />
    <HStack gap={2} wrap="wrap">
      {inClaude && c.set.google ? <Button label="Save to Gmail drafts" variant="primary" isLoading={busy} onClick={async () => { setBusy(true); try { await host.draft(subject, text); sent('Saved in Gmail drafts. Add the address there.'); } catch (e: any) { say(e.say); } setBusy(false); }} /> : inClaude ? null : <Button label="Open in mail" variant="primary" href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`} onClick={() => setTimeout(() => sent('Opened in your mail.'), 300)} />}
      {typeof navigator.share === 'function' && !inClaude ? <Button label="Text it" onClick={() => navigator.share({ text }).then(() => sent('Shared.')).catch(() => {})} /> : null}
      <Button label="Copy" onClick={async () => { if (await copy(text)) sent('Copied.'); else say('Copying is blocked here. Select the text instead.'); }} /></HStack><Quiet>You send it. Paul only writes the draft.</Quiet></VStack> : null}</Sheet>;
}
