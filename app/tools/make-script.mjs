// Joins the shared rules and the Google side into one file to paste into Apps Script.
import fs from 'fs';
const root = new URL('..', import.meta.url).pathname;
const engine = fs.readFileSync(root + 'src/engine.js', 'utf8').replace(/\nexport default Paul;\s*$/, '\n');
const google = fs.readFileSync(root + 'google/paul.gs', 'utf8');
export const code = google + '\n/* ---------- Paul\'s rules, the same file the website runs ---------- */\n' + engine;
if (process.argv[1].endsWith('make-script.mjs')) { fs.mkdirSync(root + 'build', { recursive: true }); fs.writeFileSync(root + 'build/Code.gs', code); console.log('Code.gs', code.length); }
