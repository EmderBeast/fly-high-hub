#!/usr/bin/env node
/* Kopien und Resonanz (23.12.2026). node tools/me/kopien-test.cjs   (ohne Browser, rund 3 s)
   Regel im Spiel: jede weitere Kopie = +1 Skill-Stufe, erst zwei weitere Kopien = eine Resonanz-Stufe. Insgesamt also
   R1 = 1, R2 = 3, R3 = 5, R4 = 7, R5 = 9, R6 (alle Skills max) = 11 Kopien. Eine Kaffee- oder Bananenmilch zählt wie eine Kopie.
   Bis heute stand im Pull-Planer, im Wissen von Bot und Web-Chat und in einem Kommentar "1 Milch = +1 Resonanz-Stufe".
   Geprüft wird:
   - kein Text und kein Kommentar im Repo behauptet das noch (fertige Videos ausgenommen, ihr Ton lässt sich nicht ändern)
   - der Pull-Planer sagt es in allen fünf Sprachen richtig und nennt die Kopien je Stufe, auch in der fertigen Anzeige
   - die Resonanz-Seite nennt die Kopien je Stufe, der Sparplan rechnet mit denselben Grenzen
   - Bot und Web-Chat finden die Regel im Wissen */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };

// ---------------------------------------------------------------- 1. Nirgends mehr "+1 Resonanz-Stufe" für eine Kopie
const WRONG = [/\+\s?1\s+(Resonanz|resonance|ressonância|(nivel|niveau|nível) de (resonancia|résonance|ressonância))/i, /every (extra|further|additional) copy (of a card )?raises (its|the|one) resonance/i,
  /jede weitere Kopie (hebt|erhöht) (die|ihre|seine) Resonanz/i, /(eine|jede) (weitere )?Kopie\s*=\s*(\+1 |eine )?Resonanz/i];
const files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')
  // tools/wissen/build.cjs nennt den alten Satz nur, um ihn im Wissen aus den Videos zu ersetzen
  .filter(f => /\.(js|cjs|mjs|html|json|md)$/.test(f) && !/^(tools\/video\/videos\/|wiki\/vid\/|cc\/(hall|models|anim)\/|tools\/wissen\/build\.cjs$|tools\/me\/kopien-test\.cjs$)/.test(f) && fs.existsSync(path.join(ROOT, f)));
const hits = [];
for (const f of files) { const s = rd(f); for (const re of WRONG) { const m = re.exec(s); if (m) hits.push(`${f}: …${s.slice(Math.max(0, m.index - 60), m.index + 50).replace(/\s+/g, ' ')}…`); } }
ok(files.length > 300, `${files.length} Dateien durchsucht`);
ok(!hits.length, 'keine Stelle setzt eine Kopie mit einer Resonanz-Stufe gleich' + hits.slice(0, 12).map(h => '\n         ' + h).join(''));

// ---------------------------------------------------------------- 2. Pull-Planer: Texte und fertige Anzeige, Uhr auf dem 23.12.2026
function planner(lang) {
  const box = { innerHTML: '' }, mem = {}, NOW = Date.parse('2026-12-23T12:00:00Z');
  class D extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } }
  const w = { Date: D, Intl, console, Math, JSON, setTimeout, clearTimeout, addEventListener() {}, HFHDia: { balanceOn: () => 90000, state: () => ({}) }, // leerer Stand im Diamanten-Rechner = Global
    localStorage: { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } },
    document: { documentElement: { lang }, activeElement: null, head: { appendChild() {} }, addEventListener() {}, querySelector: () => null, getElementById: id => (id === 'ppPanel' ? box : null), createElement: () => ({}) } };
  w.window = w; vm.createContext(w); vm.runInContext(rd('wiki/lib/release.js'), w); vm.runInContext(rd('wiki/lib/diacore.js'), w); vm.runInContext(rd('wiki/lib/stand.js'), w); vm.runInContext(rd('wiki/lib/diastate.js'), w); // der Planer rechnet mit dem gemeinsamen Kern
  // ein laufendes SP-Banner und (als Muster) ein UR-Banner, je bis zur letzten Belohnung gewünscht
  const sp = w.HFH_REL.gl.filter(b => b.kind === 'SP' && Date.parse(b.e + 'Z') > NOW)[0];
  w.HFH_REL.gl.push({ id: 'test-ur', t: 9, kind: 'UR', s: '2026-12-30T06:00', e: '2027-01-13T05:59', name: { de: 'Test', en: 'Test' }, c: [1601] });
  mem['hfh-pullplan-v1'] = JSON.stringify({ want: { [sp.id + '-' + sp.c[0]]: '360', 'test-ur-1601': '400' }, tix: 0, pity: 0 });
  vm.runInContext(rd('wiki/lib/pullplan.js'), w);
  return box.innerHTML;
}
// je Sprache: das Wort für die Skill-Stufe, der Satz "zwei davon sind eine Resonanz-Stufe" und die Kopien in der Anzeige
const LANG = { de: [/\+1 Skill-Stufe/g, /[Zz]wei [^.;]{0,30}sind eine Resonanz-Stufe/, /Kopien/], en: [/\+1 skill level/g, /[Tt]wo [^.;]{0,30}are one resonance step/, /copies/],
  es: [/\+1 nivel de skill/g, /[Dd]os [^.;]{0,30}son un nivel de resonancia/, /copias/], fr: [/\+1 niveau de skill/g, /[Dd]eux [^.;]{0,30}font un niveau de résonance/, /copies/], pt: [/\+1 nível de skill/g, /[Dd]u?as? [^.;]{0,30}são um nível de ressonância|[Dd]ois [^.;]{0,30}são um nível de ressonância/, /cópias/] };
for (const [l, [lvl, two, cop]] of Object.entries(LANG)) {
  const h = planner(l);
  ok((h.match(lvl) || []).length >= 2, `Pull-Planer ${l}: Kaffeemilch und Bananenmilch = +1 Skill-Stufe`);
  ok(two.test(h), `Pull-Planer ${l}: zwei Kopien = eine Resonanz-Stufe`);
  ok(/R1 = 1\b/.test(h) && /R2 = 3\b/.test(h) && /R3 = 5\b/.test(h) && /R4 = 7\b/.test(h) && /R5 = 9\b/.test(h) && new RegExp('R6[^.]{0,60}= 11 ' + cop.source).test(h), `Pull-Planer ${l}: nennt die Kopien je Stufe`);
  ok(!/undefined|NaN|\[object/.test(h), `Pull-Planer ${l}: keine kaputten Werte`);
}

// ---------------------------------------------------------------- 3. Resonanz-Seite und Sparplan
{
  const s = rd('reso/app.js');
  ok(/const copies = [^;]*2 \* [rR] - 1/.test(s), 'Resonanz-Seite: Kopien je Stufe aus der Formel 2 × R − 1');
  ok(/Kopien insgesamt/.test(s) && /copies in total/.test(s), 'Resonanz-Seite: sagt auf Deutsch und Englisch, wie viele Kopien eine Stufe braucht');
  const S = require(path.join(ROOT, 'me', 'sparen.js'));
  ok(!/RNEED = (?!\[4, 6, 8, 10, 12, 14\])/.test(rd('me/sparen.js')), 'Sparplan: R1 bis R6 bei Skill-Summe 4, 6, 8, 10, 12, 14');
  ok(typeof S.plan === 'function' && typeof S.text === 'function', 'Sparplan lädt ohne Browser');
}

// ---------------------------------------------------------------- 4. Wissen von Bot und Web-Chat
{
  const F = JSON.parse(rd('tools/wissen/fest/funde.json')), list = Array.isArray(F) ? F : F.funde || F.entries || Object.values(F).find(Array.isArray), e = list.find(x => x.id === 'copies-per-resonance');
  ok(e && /R4[^.]{0,20}7/.test(e.answer) && /\b11\b/.test(e.answer) && /skill level/i.test(e.answer), 'Wissen: Eintrag "copies-per-resonance" nennt 7 Kopien für R4 und 11 für alles max');
  ok(/copies in total/i.test(rd('chat-api/prompt.js')) && /20 vouchers = 1 coffee milk/i.test(rd('chat-api/prompt.js')), 'Web-Chat: Prompt nennt die Kopien je Stufe und den Milch-Gutschein richtig');
  ok(rd('discord/wissen.json').includes(e ? e.title.replace(/"/g, '\\"') : '\0'), 'Discord-Bot: Eintrag steht in discord/wissen.json');
}
console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
