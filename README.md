# Paul: source

The website that people open is on the branch `main`. This branch holds what it is made from.

## Where things are

1. `app/src/engine.js` holds every rule: reading a sentence, the day, the questions, the report. The website and the Google script run the same file.
2. `app/google/paul.gs` is the Google side: the Sheet, mail, calendars, notes, alerts and the connection.
3. `app/src/pages` are the pages, `app/src/hosts` the two places a list can live (a Google script, or a Claude account), `app/src/themes/baize` the look.
4. `app/test` checks the rules and the Google side against stand-ins. `checks` drives a browser. Its paths are at the top of `checks/shot.py`.

## Build

```
cd app
npm ci
node test/engine.test.mjs
npx vite build
node tools/make-script.mjs
node test/google.test.mjs
node tools/pack.mjs
```

The website is then in `out/site`, one level above `app`. Upload those files to the branch `main`.

`VITE_SHEET=<id of a ready-made Sheet>` before `npx vite build` makes the site offer that Sheet to copy, in place of pasting the script.

Raise `version` in `app/package.json` with every change, and add a line under Versions in `app/public/README.md`.
