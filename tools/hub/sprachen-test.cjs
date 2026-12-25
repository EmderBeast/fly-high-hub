// Jede Textsammlung mit eigenen Sprachen ist in allen fünf Sprachen vollständig: gleiche Schlüssel, gleiche Art, gleich viele Angaben
// je Satz, und kein Satz liefert „undefined“. Bis zum 25.12.2026 kannten die Potentials-Seite von Peak und „Bald in Global“ (CC und Peak)
// nur Deutsch und Englisch: Wer Französisch, Spanisch oder Portugiesisch eingestellt hatte, las dort Englisch.
// Außerdem: „Was ist neu“ im CC-Simulator zeigt jede Fassung zugeklappt, nur die neueste ist offen.
// Aufruf: node tools/hub/sprachen-test.cjs
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '../..'), LANGS = ['de', 'en', 'fr', 'es', 'pt'];
const soon = fs.readdirSync(path.join(ROOT, 'cc/data')).find(f => /^soon\.\w+\.js$/.test(f));
const SETS = [['peak/peak-pot.js', 'T'], ['peak/peak-up-v3.js', 'WT'], ['cc/data/' + soon, 'WT'], ['cc/data/' + soon, 'T']];
let bad = 0;
const ok = (is, text) => { if (!is) bad++; console.log((is ? 'ok     ' : 'FEHLER ') + text); };

const tables = (file, name) => {
  const s = fs.readFileSync(path.join(ROOT, file), 'utf8'), m = s.match(new RegExp('^const ' + name + ' = (\\{\\n  de: [\\s\\S]*?^\\});', 'm'));
  return m && vm.runInNewContext('(' + m[1] + ')', {esc: String, day: String, META: {date: '2026-12-24'}});
};
// [Name, Wert] für jeden Text, auch in Untergruppen wie pos oder how
const flat = (o, pre = '') => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' ? flat(v, pre + k + '.') : [[pre + k, v]]);
const kind = v => typeof v === 'function' ? 'Satz mit ' + v.length + ' Angaben' : typeof v;
for (const [file, name] of SETS) {
  const t = tables(file, name);
  if (!t) { ok(false, `${file}: Textsammlung ${name} nicht gefunden`); continue; }
  const want = new Map(flat(t.de));
  for (const l of LANGS) {
    const have = new Map(flat(t[l] || {})), out = [];
    for (const [k, v] of want) if (kind(have.get(k)) !== kind(v)) out.push(k);
    for (const [k, v] of have) if (!want.has(k)) out.push(k + ' (zu viel)'); else if (/undefined|\[object/.test(typeof v === 'function' ? String(v(...Array(v.length).fill('7'))) : v)) out.push(k + ' (leer)');
    ok(!out.length, `${file} ${name} ${l}: ${have.size} Texte${out.length ? ', nicht in Ordnung: ' + out.slice(0, 8).join(', ') : ''}`);
  }
}

const page = require('../cc-seite.cjs')();
const news = (page.match(/^function newsHtml\(\)[\s\S]*?^}/m) || [''])[0];
ok(/<details class="scard news-e"/.test(news) && /class="news-old"/.test(news), 'Was ist neu: jede Fassung zugeklappt, ältere in einer eigenen Klappe');
process.exit(bad ? 1 : 0);
