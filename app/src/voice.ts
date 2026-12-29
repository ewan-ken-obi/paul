/* Say it instead of typing it. Uses Claude's dictation inside Claude and the browser's own elsewhere. */
import { bump } from './store.js';
import { iphone, standalone, say } from './ui';

let start: (() => void) | null = null, stop: () => void = () => {}, on = false, said = '', live: (t: string) => void = () => {}, done: (t: string) => void = () => {};
const end = () => { if (!on) return; on = false; const t = said.trim(); said = ''; bump(); if (t) done(t); };
export const canSpeak = () => !!start, speaking = () => on;
export function speak(l: (t: string) => void, d: (t: string) => void) { if (on) { stop(); return; } live = l; done = d; said = ''; start && start(); }
export function useClaudeMic(d: any) {
  if (!d) return; stop = () => { d.stop(); }; start = () => { d.start().catch((e: any) => { on = false; bump(); if (e && e.code !== 'stopped' && e.code !== 'dismissed') say(e.code === 'not_granted' ? 'The microphone is not allowed for this page.' : 'Voice did not start. Type instead.'); }); };
  d.onPartial(({ text }: any) => live((said + text).trim())); d.onFinal(({ text }: any) => { said = (said + text).trimStart(); live(said.trim()); }); d.onState(({ state, reason }: any) => { if (state === 'idle') { if (reason === 'unavailable') start = null; end(); } else if (!on) { on = true; bump(); } }); bump();
}
export function useBrowserMic() {
  const R = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition; if (!R || (window as any).claude || (iphone() && standalone())) return;
  let r: any = null; stop = () => { r && r.stop(); };
  start = () => { r = new R(); r.lang = navigator.language || 'en-US'; r.interimResults = true; r.continuous = false; r.onresult = (e: any) => { let f = '', p = ''; for (const x of e.results) if (x.isFinal) f += x[0].transcript; else p += x[0].transcript; said = f || p; live(said.trim()); }; r.onerror = (e: any) => { if (e.error === 'not-allowed') say('The microphone is not allowed for this page.'); }; r.onend = end; on = true; bump(); try { r.start(); } catch { on = false; bump(); } };
}
