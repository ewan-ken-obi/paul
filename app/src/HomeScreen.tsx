/* Shown once in Safari on an iPhone, before anything is typed there, because a list started in Safari stays in Safari. */
import { VStack, HStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { disk, bump } from './store.js';
import { iphone, standalone, U } from './ui';

/* iPhone asks for a start picture per screen size. This draws the one for this phone, so opening Paul never flashes white. */
export function startPicture() {
  try { const w = screen.width, h = screen.height, k = devicePixelRatio, v = document.createElement('canvas'); v.width = w * k; v.height = h * k; const x = v.getContext('2d')!; x.fillStyle = '#0d3b2a'; x.fillRect(0, 0, v.width, v.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 ${44 * k}px "Besley Variable", Georgia, serif`; x.fillText('Paul', v.width / 2, v.height * 0.46);
    const l = document.createElement('link'); l.rel = 'apple-touch-startup-image'; l.media = `screen and (device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${k}) and (orientation: portrait)`; l.href = v.toDataURL('image/png'); document.head.append(l); } catch { /* only a picture */ }
}
export const inSafari = () => iphone() && !standalone() && !(window as any).claude && !disk.get('paul.nohome') && U.page !== 'connect';
export function HomeScreen() {
  return <VStack gap={2}><Text type="supporting" color="inherit" as="p" textWrap="pretty">To keep Paul on this iPhone, tap Share, then Add to Home Screen, and open him from there. A list started in Safari stays in Safari.</Text><HStack gap={2}><Button label="Use it here" size="sm" onClick={() => { disk.set('paul.nohome', '1'); bump(); }} /></HStack></VStack>;
}
