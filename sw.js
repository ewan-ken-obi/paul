/* Keeps Paul open without a signal, and shows his alerts when he is closed. */
const V = 'paul-098b3320c9', SHELL = ['./', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('paul-') && x !== V && x !== 'paul-link').map(x => caches.delete(x)))).then(() => self.clients.claim())));
/* The saved copy opens at once. A newer one is fetched behind it and is there the next time. The host lets browsers keep pages for
   ten minutes, so the page itself is always asked for afresh. */
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  /* the hand-over from Safari to the Home Screen, answered here and never sent anywhere */
  if (u.pathname.endsWith('/connection-only')) { e.respondWith(new Response('<script>parent.postMessage({paul:(document.cookie.match(/(?:^|; )paul=([\\w-]+)/)||[])[1]||""},location.origin)</' + 'script>', { headers: { 'Content-Type': 'text/html' } })); return; }
  /* only the page itself is kept as the page: any other file opened by its address goes straight to the network */
  const top = e.request.mode === 'navigate', home = new URL('./', self.registration.scope).pathname; if (top && u.pathname !== home && u.pathname !== home + 'index.html') return;
  const key = top ? './' : e.request;
  e.respondWith(caches.open(V).then(async c => { const hit = await c.match(key), net = (top ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request)).then(r => { if (r.ok) c.put(key, r.clone()); return r; }); if (hit) { e.waitUntil(net.catch(() => {})); return hit; } return net; }));
});
/* The alert itself carries nothing. The words are fetched from your own script, so they pass through no one else. */
const box = async () => { const r = await (await caches.open('paul-link')).match('/link'); if (!r) return null; const l = await r.json(), stop = new AbortController(), t = setTimeout(() => stop.abort(), 9000); try { const a = await fetch(l.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ k: l.key, do: 'box' }), signal: stop.signal }); return await a.json(); } finally { clearTimeout(t); } };
self.addEventListener('push', e => e.waitUntil(box().catch(() => null).then(async d => {
  const b = d && d.box; if (d && self.navigator.setAppBadge) await self.navigator.setAppBadge(d.badge || 0).catch(() => {});
  return self.registration.showNotification(b ? b.title : 'Paul has something for you', { body: b ? b.body : 'Open him to see it.', icon: './icon-192.png', tag: b ? 'p' + b.at : 'paul', data: { url: './' + ((b && b.url) || '') } });
})));
self.addEventListener('notificationclick', e => { e.notification.close(); const to = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href; e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { for (const c of l) if ('focus' in c) { if (c.url !== to && 'navigate' in c) c.navigate(to).catch(() => {}); return c.focus(); } return self.clients.openWindow(to); })); });
