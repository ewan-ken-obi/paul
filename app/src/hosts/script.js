/* The website's cloud: a Google Apps Script in the owner's account. The link and the code stay on the device. */
const WORDS = { key: 'This device was locked out. Open the newest mail from Paul on it, or paste the link from that mail in Settings.', busy: 'Google is busy. Trying again shortly.', failed: 'Google could not finish that.' };
/* the oldest script this page can work with */
const NEED = 1;
export function scriptHost(url, key) {
  const call = async body => {
    if (!/^https:\/\/script\.google\.com\/(a\/macros\/[^/]+|macros)\/s\/[\w-]+\/exec$/.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1):\d+\//.test(url)) throw { code: 'link', say: 'That link does not lead to Paul\u2019s script. Open the newest mail from Paul and use the link there.' };
    let r, d; try { r = await fetch(url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ k: key, ...body }) }); } catch { throw { code: 'net', say: navigator.onLine === false ? 'No connection. Changes are safe on this device and go up later.' : 'Google did not answer. If this is new, check that access is set to Anyone.' }; }
    try { d = await r.json(); } catch { throw { code: 'page', say: 'Google sent a sign-in page. In the deployment, set access to Anyone.' }; }
    if (d.error) throw { code: d.error, say: (WORDS[d.error] || WORDS.failed) + (d.message ? ' ' + d.message : '') }; return d;
  };
  return {
    kind: 'script', url, key, call, sync: ({ ctx, seen, make, ...o }) => call({ do: 'sync', zone: Intl.DateTimeFormat().resolvedOptions().timeZone, ...o }).then(r => (r.version < NEED ? { ...r, notice: 'This page is newer than Paul\u2019s script. Copy the script again in Settings and paste it over the old one.' } : r)), hello: () => call({ do: 'sync', since: 1e15 }),
    hold: o => call({ do: 'hold', ...o }).then(r => r.event), report: () => call({ do: 'report' }), morning: () => call({ do: 'morning' }), mail: () => call({ do: 'mail' }),
    /* the phone alert worker has no access to page storage, so the link is left where it can read it */
    remember: () => { try { caches.open('paul-link').then(c => c.put('/link', new Response(JSON.stringify({ url, key })))); } catch { /* no worker here */ } },
    async alerts(pub) {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw { say: 'This browser cannot show alerts. On iPhone, add Paul to the Home Screen and open it from there.' };
      if (await Notification.requestPermission() !== 'granted') throw { say: 'Alerts are turned off for Paul. Turn them on in Settings, Notifications.' };
      const w = await navigator.serviceWorker.ready, raw = Uint8Array.from(atob(pub.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0)); let s = await w.pushManager.getSubscription();
      if (s) await s.unsubscribe(); s = await w.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw }); await call({ do: 'sub', sub: s.toJSON(), name: /iPhone/.test(navigator.userAgent) ? 'iPhone' : 'Computer' }); return call({ do: 'test' });
    },
    async silence() { const w = await navigator.serviceWorker.ready, s = await w.pushManager.getSubscription(); if (s) { await call({ do: 'unsub', endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); } }
  };
}
