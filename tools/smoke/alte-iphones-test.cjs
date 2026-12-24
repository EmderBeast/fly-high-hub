// iPhone 6s, 7 und SE bleiben bei iOS 15. Steht in einem Skript etwas, was Safari dort nicht kennt, startet das ganze Skript nicht: Bis 24.12.2026 blieb
// der CC-Simulator wegen eines einzigen Musters leer. Aufruf:
//   node tools/smoke/alte-iphones-test.cjs [Hub-Ordner]      (ohne npm-Pakete, ohne Browser, rund 2 Sekunden)
// Geprüft wird, was der Browser bekommt: alle .js und die Skripte in den .html. tools/, functions/ und chat-api/ laufen bei uns, nicht beim Spieler
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), NICHT = new Set(['tools', 'functions', 'chat-api', 'node_modules', '.git', '.github', '.wrangler']);
const ZU_NEU = [
  [/\(\?<[=!]/, 'schaut im Muster zurück, (?<=…) oder (?<!…), erst ab iOS 16.4. Besser das Zeichen davor mitnehmen: (^|[^…])'],
  [/\bstatic\s*\{/, 'static { … } in einer Klasse, erst ab iOS 16.4'],
  [/\.(?:toSorted|toReversed|toSpliced)\(|\bAbortSignal\.timeout\(/, 'erst ab iOS 16'],
  [/\b(?:Object|Map)\.groupBy\(|\bPromise\.withResolvers\(|\bAbortSignal\.any\(|\bURL\.canParse\(|\bArray\.fromAsync\(/, 'erst ab iOS 17']];
const files = [];
(function lauf(d) { for (const x of fs.readdirSync(path.join(ROOT, d), {withFileTypes: true})) { if (!d && NICHT.has(x.name)) continue; const f = path.posix.join(d, x.name); if (x.isDirectory()) lauf(f); else if (/\.(js|html)$/.test(f)) files.push(f); } })('');
const leer = x => x.replace(/[^\n]/g, ''), funde = [];
for (const f of files) {
  let t = fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (/\.html$/.test(f)) t = t.replace(/^[^]*?<script\b[^>]*>|<\/script>[^]*?(?:<script\b[^>]*>|$)/gi, leer);   // nur die Skripte, die Zeilen bleiben gezählt
  t = t.replace(/(^|[\s;{}])\/\/[^\n]*/g, '$1');
  for (const [re, was] of ZU_NEU) for (const m of t.matchAll(new RegExp(re, 'g'))) funde.push(`${f}:${t.slice(0, m.index).split('\n').length}  ${m[0]}  ${was}`);
}
const ok = files.length > 100 && !funde.length;
console.log((ok ? 'ok     ' : 'FEHLER ') + `${files.length} Dateien laufen auch auf älteren iPhones (iOS 15)`); funde.slice(0, 20).forEach(x => console.log('         ' + x)); if (!ok) process.exit(1);
