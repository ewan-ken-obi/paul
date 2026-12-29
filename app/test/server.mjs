// The website and Paul's real script on one local address, for trying them together. /ctl drives the stand-in Google.
import http from 'http'; import fs from 'fs'; import path from 'path'; import { google } from './standin.mjs';
const PORT = +process.argv[2] || 4171, ROOT = new URL('../../out/site/', import.meta.url).pathname; const make = t => { const x = google(t); x.web.url = x.web.real = `http://127.0.0.1:${PORT}/exec`; x.G.setUp(); return x; }; let g = make('2026-12-29T13:45:00Z'); let down = false, calls = 0;
const TYPE = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' };
http.createServer((q, r) => {
  let b = ''; q.on('data', d => { b += d; }); q.on('end', () => {
    const p = q.url.split('?')[0];
    if (p === '/exec' && q.method === 'GET') { g.vm.runInContext('SS_ = null', g.G); r.writeHead(200, { 'Content-Type': 'text/plain' }); return r.end(g.G.doGet().t); }
    if (p === '/exec') { calls++; if (down) { r.writeHead(500); return r.end('no'); } g.vm.runInContext('SS_ = null', g.G); const o = g.G.doPost({ postData: { contents: b } }); r.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); return r.end(o.t); }
    if (p === '/ctl') { const c = JSON.parse(b || '{}'); if (c.reset) { g = make(c.reset); down = false; } if (c.run) { g.ui.answers = c.answers || []; g.vm.runInContext('SS_ = null', g.G); g.G[c.run](); } if (c.fail) g.G.GmailApp.search = () => { throw new Error(c.fail); }; if (c.now) g.now = c.now; if (c.inbox) g.setInbox(c.inbox.map(m => g.msg(...m))); if (c.tick) g.tick(); if (c.down !== undefined) down = c.down; if (c.post) { r.end(JSON.stringify(g.post(c.post))); return; } r.writeHead(200, { 'Content-Type': 'application/json' }); return r.end(JSON.stringify({ calls, list: g.sheets.find(s => s.n === 'List').d, projects: g.sheets.find(s => s.n === 'Projects').d, log: g.sheets.find(s => s.n === 'Log').d, mail: g.sentMail.map(m => ({ to: m.to, subject: m.subject, body: m.body })), pushed: g.pushed.length, box: g.props.BOX, subs: g.props.SUBS, made: g.made.length })); }
    const f = path.join(ROOT, p === '/' ? 'index.html' : path.normalize(p)); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPE[f.split('.').pop()] || 'text/plain', 'Cache-Control': 'no-store' }); r.end(fs.readFileSync(f));
  });
}).listen(PORT, '127.0.0.1', () => console.log('ready'));
