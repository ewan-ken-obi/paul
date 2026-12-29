import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import { createRoot } from 'react-dom/client';
import { Theme } from '@astryxdesign/core/theme';
import { themes, defaultThemeSlug } from './astryx-themes.js';
import { start, link, S } from './store.js';
import { useClaudeMic, useBrowserMic } from './voice';
import { standalone, iphone, say } from './ui';
import { join } from './pages/Settings';
import { startPicture } from './HomeScreen';
import { collect, unpack } from './device';
import { App } from './App';

createRoot(document.getElementById('root')!).render(<Theme theme={themes[defaultThemeSlug]}><App /></Theme>);
start().then(() => { const h = S.host as any; if (h && h.mic) h.mic.then(useClaudeMic); else useBrowserMic(); });
if (iphone() && !standalone() && !(window as any).claude) document.fonts.load('800 44px "Besley Variable"').then(startPicture, startPicture);
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1') && !(window as any).claude) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
  /* opened from the Home Screen for the first time: pick up the connection that Safari left */
  if (standalone() && !link()) collect().then(t => { const l = unpack(t); if (l) join(l).catch(e => say(e.say || 'The connection did not answer yet.')); });
}
