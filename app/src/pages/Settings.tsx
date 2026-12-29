import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import qrcode from 'qrcode-generator';
import { VStack, HStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TimeInput } from '@astryxdesign/core/TimeInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Switch } from '@astryxdesign/core/Switch';
import { Grid } from '@astryxdesign/core/Grid';
import { FileInput } from '@astryxdesign/core/FileInput';
import Paul from '../engine.js';
import { S, act, connect, disconnect, sync, backup, restore, begin, disk, bump, link, showSample, pending } from '../store.js';
import { U, say, copy, go, standalone, iphone, set } from '../ui';
import { Block, Quiet, Two } from '../parts';
import { script, permissions, handoff, pack, unpack, leave, site, saveFile } from '../device';
import { notesPrompt } from '../AskClaude';
import { version } from '../../package.json';
import { SHEET } from '../sheet';
import { mailWords, skillWords } from '../words';

const s = stylex.create({ qr: { width: '180px', height: '180px', backgroundColor: 'white', padding: 'var(--spacing-2)' }, body: { paddingBlock: 'var(--spacing-4)' } });
const inClaude = () => !!(window as any).claude;
export function settingsLine() {
  const on = S.net.state === 'on' || S.net.state === 'busy', n = pending();
  return { title: 'Settings', line: S.mode === 'sample' ? 'This is a made-up day. Start your own list first, then connect Google.' : inClaude() ? S.net.error ? S.net.error : (S.set as any).google ? 'Saved in your Claude account. Gmail and Calendar are connected.' : 'Saved in your Claude account. Connect Google to bring in mail and the calendar.' : !S.host ? 'Kept on this device only. Connect Google to have reminders, reports, mail and the calendar on every device.' : (S.net as any).why === 'key' ? 'This device was locked out. The list on it is kept.' : S.net.error ? S.net.error : on ? `Connected to Google.${n ? ` ${Paul.many(n, 'change')} going up.` : ' Everything is saved.'}` : n ? `${Paul.many(n, 'change')} saved on this device and waiting for a connection.` : 'Connecting.' };
}
const Copy = ({ label, text, done }: { label: string; text: () => string; done?: string }) => <Button label={label} onClick={async () => say((await copy(text())) ? done || 'Copied.' : 'Copying is blocked here.')} />;
const Steps = ({ children }: { children: ReactNode }) => <List edge="flush" listStyle="decimal" hasDividers>{children}</List>;
const Step = ({ text, children }: { text: ReactNode; children?: ReactNode }) => <ListItem align="first-line" label={<Text as="p">{text}</Text>} description={children ? <HStack gap={2} wrap="wrap" paddingBlockStart={2}>{children}</HStack> : undefined} />;

export function Settings({ c }: { c: any }) {
  const o = Paul.opts(c) as any, put = (x: any) => act.set(x), [areas, setAreas] = useState((o.areas as string[]).join(', ')), host = S.host as any, ready = host && host.kind === 'script' && (S.net as any).why !== 'key', D = Paul.DAYS as string[];
  const [busy, setBusy] = useState(''), run = (k: string, f: () => Promise<any>, ok: string) => async () => { setBusy(k); try { await f(); say(ok); } catch (e: any) { say(e.say || 'That did not work. Try again.'); } setBusy(''); };
  if (S.mode === 'sample') return <VStack gap={8}><Start /><Connect /></VStack>;
  return <Two><VStack gap={8}>
    {inClaude() ? <Block title="Google"><VStack gap={3} xstyle={s.body}><Text as="p">Paul reads your calendars and the mail you send him, through your own Claude account.</Text>{(S.set as any).google ? <><Text as="p">Send or forward mail to <b>{S.net.mail || 'your address with +paul before the @'}</b> and it becomes a task the next time Paul is open.</Text><HStack gap={2}><Button label="Look now" isLoading={busy === 'l'} onClick={run('l', () => sync({ fresh: true }), 'Mail and calendar are up to date.')} /><Button label="Stop" onClick={() => { put({ google: 0 }); S.events = []; S.cals = []; bump(); }} /></HStack></> : <HStack><Button label="Connect Google" variant="primary" isLoading={busy === 'g'} onClick={run('g', async () => { await host.google(); put({ google: 1 }); await sync({ fresh: true }); }, 'Google is connected.')} /></HStack>}</VStack></Block>
      : <Connect />}
    {ready ? <Phone c={c} /> : null}
    <Claude c={c} ready={ready} />
    {ready ? <Siri /> : null}
  </VStack><VStack gap={8}>
    <Block title="You"><VStack gap={4} xstyle={s.body}>
      <TextInput label="Name Paul uses" value={o.name} onChange={v => put({ name: v })} /><VStack gap={2}><Text type="label">Working days</Text><HStack gap={1.5} wrap="wrap">{[1, 2, 3, 4, 5, 6, 0].map(n => <Button key={n} size="sm" label={D[n].slice(0, 3)} aria-pressed={o.work.includes(n)} variant={o.work.includes(n) ? 'primary' : 'secondary'} onClick={() => put({ work: o.work.includes(n) ? o.work.filter((x: number) => x !== n) : [...o.work, n] })} />)}</HStack></VStack>
      <Grid columns={2} gap={3}><TimeInput label="Day starts" value={o.from} onChange={v => v && put({ from: String(v).slice(0, 5) })} /><TimeInput label="Day ends" value={o.to} onChange={v => v && put({ to: String(v).slice(0, 5) })} /></Grid>
      <TextInput label="Areas" description="Separate with commas." value={areas} onChange={v => { setAreas(v); const a = v.split(',').map(x => x.trim()).filter(Boolean); if (a.length) put({ areas: a }); }} /><Selector label="Questions a day" options={['1', '2', '3', '4', '5']} value={String(o.ask)} onChange={v => put({ ask: +(v as string) })} presentation="adaptive" /></VStack></Block>
    <Block title="What Paul sends you"><VStack gap={4} xstyle={s.body}><Text as="p">{ready ? `To ${(S.net.mail || '').replace('+paul', '') || 'your own inbox'}${S.net.phones ? ' and as an alert on your phone' : ''}. Never to anyone else.` : inClaude() ? 'Morning notes and alerts need the website, which can work while it is closed. Here, everything is ready when you open Paul.' : 'Starts once Google is connected.'}</Text>
      {inClaude() ? null : <Grid columns={2} gap={3}><TimeInput label="Morning note" value={o.morning} onChange={v => v && put({ morning: String(v).slice(0, 5) })} /><VStack /><Selector label="Weekly report" options={D.map((l, n) => ({ value: String(n), label: l }))} value={String(o.reportDay)} onChange={v => put({ reportDay: +(v as string) })} presentation="adaptive" /><TimeInput label="At" value={o.report} onChange={v => v && put({ report: String(v).slice(0, 5) })} /></Grid>}
      {ready ? <HStack gap={2} wrap="wrap"><Button label="Send me today’s note now" isLoading={busy === 'm'} onClick={run('m', () => host.morning(), 'Sent to your own inbox.')} /></HStack> : null}</VStack></Block>
    <Block title="Your data"><VStack gap={4} xstyle={s.body}><Text as="p">{ready ? 'The list lives in your own Google Sheet, in plain rows you can edit by hand.' : inClaude() ? 'The list lives in your Claude account. Only you can open it.' : 'The list lives in this browser. Save a copy now and then.'}</Text><Switch label="Hold mail that looks like student records" description="Such a message gets one line, with none of its text." value={o.hold !== false} onChange={v => put({ hold: v })} />
      <HStack gap={2} wrap="wrap"><Button label="Save a copy" onClick={() => saveFile(`paul-${c.date}.json`, backup(), 'application/json', host && host.files)} /><Button label="See the made-up day" onClick={() => { showSample(); go('today'); }} /></HStack><FileInput label="Bring a copy back" accept="application/json,.json" value={null} onChange={async f => { const x = Array.isArray(f) ? f[0] : f; if (!x) return; try { say(`${restore(await x.text())} entries are back.`); } catch { say('That file is not a copy made by Paul.'); } }} /><Quiet>{`Paul ${version}`}</Quiet></VStack></Block>
  </VStack></Two>;
}
/* Two ways Claude helps: reading a long page for Paul, and carrying a spoken line to him. */
function Claude({ c, ready }: { c: any; ready: boolean }) {
  const here = inClaude(), talk = here || (ready && S.net.mail);
  return <Block title="Claude"><VStack gap={4} xstyle={s.body}><VStack gap={3}><Text as="p">Paul hands the long reading to Claude and files what comes back. It uses your own Claude plan.</Text><HStack gap={2} wrap="wrap"><Button label="Sort a page of notes" onClick={() => set({ claude: notesPrompt(c) })} /></HStack></VStack>
    {talk ? <VStack gap={3}><Text as="p">{here ? 'You can also tell Claude, in any chat: “Tell Paul to call the plumber tomorrow at one.” Copy these words and paste them to Claude once.' : 'In the car, say it to Claude: “Tell Paul to call the plumber tomorrow at one.” Copy these words and paste them to Claude once. Claude then mails each line to Paul, so Gmail has to be connected in Claude.'}</Text><HStack gap={2} wrap="wrap"><Copy label="Copy the words for Claude" text={() => (here ? skillWords() : mailWords(S.net.mail))} done="Copied. Paste them to Claude and send." /></HStack></VStack> : null}</VStack></Block>;
}
function Start() { return <Block title="Start"><VStack gap={3} xstyle={s.body}><Text as="p">{(S as any).own ? 'Your own list is set aside, just as it was.' : 'Begin with an empty list. Say one thing that is on your mind and Paul takes it from there.'}</Text><HStack gap={2} wrap="wrap"><Button label={(S as any).own ? 'Back to my list' : 'Start my own'} variant="primary" onClick={() => { begin(); go('today'); }} />{iphone() && !inClaude() ? <Paste /> : null}</HStack></VStack></Block>; }
function Paste() { const [busy, setBusy] = useState(false); return <Button label="Paste a connection" isLoading={busy} onClick={async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch { t = prompt('Paste the connection here') || ''; } const l = unpack(t); if (!l) { say('No connection was copied. On the computer, open Settings and use the code there.'); return; } setBusy(true); try { await join(l); } catch (e: any) { say(e.say || 'It did not connect.'); } setBusy(false); }} />; }
export async function join(l: { url: string; key: string }) { if (S.mode !== 'own') begin(); await connect(l.url, l.key, true); go('today'); say(S.net.state === 'on' ? 'Connected. Your list is here.' : 'The connection is saved. Paul keeps trying until Google answers.'); }

/* Google, connected through a script in the owner's own account. No company in between. */
function MailLink() {
  const [text, setText] = useState(''), [bad, setBad] = useState(''), [busy, setBusy] = useState(false);
  const use = async () => {
    const l = unpack(text); if (!l) { setBad(/\/exec\s*$/.test(text) ? 'That is the web app link. Open it once in a browser tab. Paul then mails you the link that belongs here.' : 'That is not the link from Paul\u2019s mail. The right one has #connect in it.'); return; }
    setBusy(true); setBad(''); try { if (S.mode !== 'own') begin(); await connect(l.url, l.key); say('Google is connected.'); } catch (e: any) { setBad(e.say || 'It did not connect. Try again in a minute.'); } setBusy(false);
  };
  return <VStack gap={2} width="100%"><TextInput label="Link from Paul’s mail" isLabelHidden value={text} onChange={setText} onEnter={use} placeholder={`${site()}#connect/…`} width="100%" status={bad ? { type: 'error', message: bad } : undefined} /><HStack><Button label="Connect" variant="primary" isLoading={busy} isDisabled={!text.trim()} onClick={use} /></HStack></VStack>;
}
function Connect() {
  const host = S.host as any, on = host && host.kind === 'script', out = on && (S.net as any).why === 'key', [hand, setHand] = useState(!SHEET);
  if (out) return <Block title="Google"><VStack gap={3} xstyle={s.body}><Text as="p">Open the newest mail from Paul on this device, or paste the link from that mail here. What you wrote meanwhile goes up then.</Text><MailLink /></VStack></Block>;
  if (on) return <Block title="Google"><VStack gap={3} xstyle={s.body}><Text as="p">Connected. Send or forward mail to <b>{S.net.mail || 'your address with +paul before the @'}</b> and it becomes a task within five minutes. Write what to do on the first line.</Text><HStack gap={2} wrap="wrap"><Button label="Look now" onClick={async () => { try { await host.mail(); } catch { /* sync says why */ } await sync({ fresh: true }); say(S.net.error || 'Mail and calendar are up to date.'); }} /><Copy label="Copy the address" text={() => S.net.mail} /><Button label="Disconnect this device" onClick={() => { disconnect(); say('Disconnected. The Sheet and this device both keep the list.'); }} /></HStack><Quiet>Lost a phone? In the Sheet choose Paul, then Lock every device out. Every phone and computer is cut off at once, and Paul mails you a new link for the ones you still have.</Quiet><Quiet>To give Paul a newer script later, <Link onClick={async () => say((await copy(script())) ? 'Copied. Paste it over the old one in Apps Script.' : 'Copying is blocked here.')} hasUnderline type="inherit" color="inherit">copy it</Link>, paste it over the old one, then choose Deploy, Manage deployments, Edit, New version.</Quiet></VStack></Block>;
  return <Block title="Connect Google"><VStack gap={3} xstyle={s.body}><Text as="p">Ten minutes, once, on a computer. It gives you reminders, the morning note, the weekly report, mail to task, every calendar, and one list on every device. Paul runs in your own Google account, with no other company in between.</Text>
    {hand ? <Steps>
      <Step text="Open a new Google Sheet and name it Paul."><Button label="New Sheet" href="https://sheets.new" target="_blank" rel="noopener" /></Step>
      <Step text="In that Sheet choose Extensions, then Apps Script. Delete what is there, paste Paul’s script and press Save."><Copy label="Copy the script" text={script} done="Copied. Paste it into Apps Script." /></Step>
      <Step text="Choose setUp at the top and press Run. Google asks for permission: tick every box. Because the script is your own, it warns that it is not verified: choose Advanced, then Go to Paul." />
      <Step text="Press Deploy, New deployment, Web app. Set Execute as to Me and Who has access to Anyone, and press Deploy. Then open the link it shows." />
      <Step text="Paul mails you a link. Open that mail on this computer and on your phone, and each is connected. You can also paste the link here."><MailLink /></Step>
    </Steps> : <Steps>
      <Step text="Make your own copy of Paul’s Sheet. The copy is yours, and nobody else can open it."><Button label="Copy the Sheet" href={`https://docs.google.com/spreadsheets/d/${SHEET}/copy`} target="_blank" rel="noopener" /></Step>
      <Step text="In your copy choose Paul, to the right of Help, then Set up. Google asks for permission: tick every box. Because the script is your own, it warns that it is not verified: choose Advanced, then Go to Paul. Then choose Set up once more." />
      <Step text="Choose Extensions, then Apps Script. Press Deploy, New deployment, Deploy. Then open the link it shows." />
      <Step text="Paul mails you a link. Open that mail on this computer and on your phone, and each is connected. You can also paste the link here."><MailLink /></Step>
    </Steps>}
    {hand ? <Quiet>To let Paul read mail without being able to change it, before step 3 open Project Settings, tick “Show appsscript.json”, and replace that file with <Link onClick={async () => say((await copy(permissions())) ? 'Copied. Paste it over appsscript.json.' : 'Copying is blocked here.')} hasUnderline type="inherit" color="inherit">this one</Link>.</Quiet> : null}
    {SHEET ? <Quiet><Link onClick={() => setHand(!hand)} hasUnderline type="inherit" color="inherit">{hand ? 'Use the ready-made Sheet instead' : 'Or paste the script by hand'}</Link></Quiet> : null}</VStack></Block>;
}
function Phone({ c }: { c: any }) {
  const [busy, setBusy] = useState(false), host = S.host as any, on = typeof Notification !== 'undefined' && Notification.permission === 'granted' && disk.get('paul.alerts') === '1', phone = iphone(), can = 'PushManager' in window;
  const alerts = async () => { setBusy(true); try { const r = await host.alerts(S.net.push); disk.set('paul.alerts', '1'); say(r.sent ? 'Alerts are on. One is on its way.' : 'Alerts are on.'); } catch (e: any) { say(e.say || 'Alerts could not be turned on.'); } setBusy(false); };
  let pic = ''; if (!phone) try { const q = qrcode(0, 'M'); q.addData(handoff()); q.make(); pic = 'data:image/svg+xml;utf8,' + encodeURIComponent(q.createSvgTag({ cellSize: 4, margin: 2, scalable: true })); } catch { /* too long for a code */ }
  return <Block title="On your iPhone"><VStack gap={4} xstyle={s.body}>
    {phone ? null : <HStack gap={5} wrap="wrap" align="start">{pic ? <img {...stylex.props(s.qr)} src={pic} alt="Code that opens Paul on your phone, already connected" /> : null}<VStack gap={2} maxWidth={320}><Text as="p">Point the iPhone camera at this code. It opens Paul already connected. Then tap Share, Add to Home Screen.</Text><Quiet>The code opens your list. Keep it to yourself.</Quiet><HStack><Copy label="Copy it as a link" text={handoff} /></HStack></VStack></HStack>}
    {can || !phone || standalone() ? <HStack gap={2} wrap="wrap" align="center">{on ? <><Text>Alerts are on for this device.</Text><Button label="Turn them off" onClick={async () => { await host.silence().catch(() => {}); disk.del('paul.alerts'); bump(); say('Alerts are off on this device.'); }} /></> : <Button label="Turn on alerts on this device" variant="primary" isLoading={busy} onClick={alerts} />}</HStack> : <Text as="p">Open Paul from the Home Screen to turn on alerts. Safari does not allow them.</Text>}</VStack></Block>;
}
function Siri() {
  const l = link() || {};
  return <Block title="Hey Siri, tell Paul"><VStack gap={3} xstyle={s.body}><Text as="p">Say a task without touching the phone, also in the car. Made once in the Shortcuts app on the iPhone.</Text><Steps>
    <Step text="Make a new shortcut and name it Tell Paul. Add the action Ask for Input, and type What should Paul know as the question." /><Step text="Add Get Contents of URL and paste this link. Set Method to POST and Request Body to JSON."><Copy label="Copy the link" text={() => l.url} /></Step>
    <Step text="Add four text fields. For “do” type add. For “as” type text. For “k” paste this code. For “text” pick the answer to the question, shown above the keyboard."><Copy label="Copy the code" text={() => l.key} /></Step><Step text="Add Show Result. Then say “Hey Siri, Tell Paul”. Siri asks, listens, and reads Paul’s answer back." /></Steps><Quiet>Say “and also” between two things. “What’s on tomorrow” and “I called the plumber” work too. A second shortcut with “do” set to brief reads the day aloud.</Quiet></VStack></Block>;
}
/* Opened by the code on the computer. */
export function ConnectPage() {
  const l = unpack(U.arg), [busy, setBusy] = useState(false), phone = iphone() && !standalone(), use = async () => { setBusy(true); try { await join(l!); } catch (e: any) { say(e.say || 'It did not connect.'); } setBusy(false); };
  useEffect(() => { if (l && phone) leave(pack(l)); }, []); // eslint-disable-line
  if (!l) return <HStack><Button label="Go to today" onClick={() => go('today')} /></HStack>;
  if (!phone) return <VStack gap={3}><HStack gap={2}><Button label="Connect this device" variant="primary" isLoading={busy} onClick={use} /></HStack><Quiet>Use only a link that Paul mailed to you.</Quiet></VStack>;
  return <VStack gap={4} maxWidth={620}><Steps><Step text="Tap the Share button, then Add to Home Screen, then Add." /><Step text="Open Paul from the Home Screen. He finds the connection by himself." /><Step text="If he does not, copy it here first, then use Paste a connection in his Settings."><Copy label="Copy the connection" text={() => `${site()}#connect/${pack(l)}`} /></Step></Steps><HStack><Button label="Use it here in the browser instead" isLoading={busy} onClick={use} /></HStack></VStack>;
}
export const connectLine = () => unpack(U.arg) ? { title: 'Your list is ready', line: iphone() && !standalone() ? 'Two taps put it on this phone.' : 'One tap connects this device.' } : { title: 'That link is not complete', line: 'Open Settings on the computer and use the code again.' };
