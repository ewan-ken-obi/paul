// Turns the build into the few files that go on the web, and one page that opens inside Claude.
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { transform } from 'lightningcss';
const R = new URL('..', import.meta.url).pathname, D = R + 'dist/', O = R + '../out/', A = D + 'assets/', files = fs.readdirSync(A), js = files.filter(f => f.endsWith('.js')), css = files.filter(f => f.endsWith('.css'));
if (js.length !== 1) throw new Error('expected one script, found ' + js.join());
let code = fs.readFileSync(A + js[0], 'utf8'), style = css.map(f => fs.readFileSync(A + f, 'utf8')).join('\n');
// leave out style rules whose class is never used by the code
const atom = /^x[0-9a-z]{5,8}$/, used = new Set(code.match(/x[0-9a-z]{5,8}/g)), keep = s => s.every(p => (p.type === 'class' ? !atom.test(p.name) || used.has(p.name) || code.includes(p.name) : p.selectors ? p.kind === 'not' || p.selectors.some(keep) : true));
let gone = 0, all = 0; const before = style.length;
style = transform({ filename: 'a.css', code: Buffer.from(style), minify: true, visitor: { Rule: { style(r) { all++; if (!r.value.selectors.some(keep)) { gone++; return []; } } } } }).code.toString();
code = code.replace(/\uFFFD/g, '\\uFFFD').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const html = fs.readFileSync(D + 'index.html', 'utf8').replace(/<script type="module"[^>]*><\/script>/, '').replace(/<link rel="stylesheet"[^>]*>/, '');
const page = head => html.replace('</head>', () => head + '<style>' + style + '</style>\n</head>').replace('</body>', () => '<script type="module">' + code + '</script>\n</body>');
const web = `<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Paul">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="robots" content="noindex">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'unsafe-inline' 'self'; style-src 'unsafe-inline'; img-src 'self' data: blob:; font-src data:; connect-src 'self' https://script.google.com https://script.googleusercontent.com; form-action 'none'; base-uri 'none'">
`;
const clear = d => { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); };
clear(O + 'site'); clear(O + 'claude'); const one = page(web), stamp = crypto.createHash('sha256').update(one).digest('hex').slice(0, 10);
fs.writeFileSync(O + 'site/index.html', one); fs.writeFileSync(O + 'claude/index.html', page('<meta name="claude:search" content="Paul, a personal secretary in one page: a to-do list, project tracker, calendar and weekly report. A person types tasks in plain words, Paul files them by day, deadline, project and person, brings every one back on its date, asks at most three questions a day, reads forwarded Gmail and Google Calendar, and writes a morning note and a Friday report. Deep green and white look with a slab serif.">\n'));
for (const f of fs.readdirSync(R + 'public')) { const b = fs.readFileSync(R + 'public/' + f); fs.writeFileSync(O + 'site/' + f, f === 'sw.js' ? b.toString().replace('__STAMP__', stamp) : b); }
console.log(`styles ${Math.round(before / 1024)} to ${Math.round(style.length / 1024)} KB (${gone} of ${all} rules unused), script ${Math.round(code.length / 1024)} KB, page ${Math.round(one.length / 1024)} KB, stamp ${stamp}`);
for (const f of fs.readdirSync(O + 'site')) console.log(path.join('site', f), fs.statSync(O + 'site/' + f).size);
