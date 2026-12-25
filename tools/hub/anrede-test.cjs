// Texte der Seiten CC und Peak liest jeder Besucher. Sie dürfen darum nicht einen einzelnen ansprechen
// („Im Video deines Freundes“, „Werte aus meinem Video“): Das stand dort bis zum 25.12.2026 aus der Zeit, als nur einer die Seite benutzte.
// Aufruf: node tools/hub/anrede-test.cjs
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
const DATEN = 'cc/data/';
const files = ['cc/index.html', 'cc/i18n/pt.js', 'peak/index.html', ...fs.readdirSync(path.join(ROOT, 'peak')).filter(f => f.endsWith('.js')).map(f => 'peak/' + f),
  // „Was ist neu“ bleibt, wie es war: Dort steht, was damals galt
  ...fs.readdirSync(path.join(ROOT, DATEN)).filter(f => f.endsWith('.js') && !f.startsWith('changelog')).map(f => DATEN + f)];
const PRIVAT = new RegExp('(?<![\\p{L}])(?:' + [
  'dein(?:e[sm]?)? Freund(?:es)?', '(?:dein|mein)(?:em)? (?:CC-)?Video', 'du vermutet hast', 'deinen Ganzkörperbildern',
  'your friend', '(?:your|my) (?:CC )?video', 'you suspected', 'your full-body',
  'ton ami', '(?:ta|ma) vidéo', 'tu amigo', '(?:tu|mi) vídeo', 'seu amigo', '(?:seu|meu) vídeo',
  '(?:dein|mein|your|my|ta|tu|seu)(?:em)? Video2',
].join('|') + ')(?![\\p{L}])', 'giu');
let bad = 0;
for (const f of files) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const m of s.matchAll(PRIVAT)) {
    // Kommentare im Code sieht niemand auf der Seite, und die im Rechenkern gehören dem Simulator-Repo
    if (/(?:^|\s)\/\/ /.test(s.slice(s.lastIndexOf('\n', m.index) + 1, m.index))) continue;
    bad++;
    console.log('FEHLER ' + f + ': …' + s.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\s+/g, ' ') + '…');
  }
}
console.log(bad ? bad + ' Texte sprechen einen Einzelnen an.' : 'ok     ' + files.length + ' Dateien: kein Text spricht einen Einzelnen an.');
process.exit(bad ? 1 : 0);
