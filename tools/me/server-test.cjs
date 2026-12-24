#!/usr/bin/env node
/* Für welchen Server jemand „Für dich“, „Worauf sparen?“ und die Spielerseiten sieht (24.12.2026). node tools/me/server-test.cjs [hub-root]   (ohne Browser, unter 1 s)
   Anlass: Nach einem Login aus Japan stand der Diamanten-Rechner auf Japan, „Worauf sparen?“ aber weiter auf Global. Zweimal steht die Regel im Hub:
   server() in me/sparen.js (Seiten unter „Ich“) und region() in wiki/lib/besitz.js (alle anderen, die laden me/sparen.js nicht). Beide müssen dasselbe sagen.
   Im Browser prüft das tools/dia/japan-test.cjs mit „Worauf sparen?“. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), S = require(path.join(ROOT, 'me/sparen.js'));
const CODE = fs.readFileSync(path.join(ROOT, 'wiki/lib/besitz.js'), 'utf8'), pref = (p, k) => { const M = { 'hfhme:prefs': p, 'hfh:konto:res': k }, w = { localStorage: { getItem: x => (M[x] ? JSON.stringify(M[x]) : null) }, addEventListener() {} }; w.window = w; vm.runInNewContext(CODE, w); return w.HFHBesitz.region(); };
const T = 1.8e12; let bad = 0;
const L = (acc, t = T) => ({ t, acc, res: { diamonds: 1 } });
for (const [was, p, k, soll] of [
  ['nichts gewählt, kein Login', null, null, 'gl'], ['„gl“ war nur die Vorgabe, Login aus Japan', { reg: 'gl', nr: true }, L('jp:1'), 'jp'], ['noch nichts gespeichert, Login aus Japan', null, L('jp:1'), 'jp'],
  ['früher Japan gewählt, Login aus Global', { reg: 'jp' }, L('gl:1'), 'jp'], ['Japan gewählt, danach ein Login aus Global', { reg: 'jp', regT: T - 1 }, L('gl:1'), 'gl'], ['Login aus Global, danach Japan gewählt', { reg: 'jp', regT: T + 1 }, L('gl:1'), 'jp'],
  ['Login aus Japan, danach Global gewählt', { reg: 'gl', regT: T + 1 }, L('jp:1'), 'gl'], ['derselbe Login noch einmal', { reg: 'gl', regT: T }, L('jp:1'), 'gl'], ['Nordamerika hat Globals Karten', { reg: 'jp', regT: 5 }, L('na:1'), 'gl'],
  ['Login ohne Server (Datei)', { reg: 'jp', regT: 5 }, L('@abc'), 'jp'], ['alter Login ohne Angabe', { reg: 'gl' }, { t: T, res: {} }, 'gl'], ['kaputte Zeit', { reg: 'gl' }, L('jp:1', 'x'), 'gl'],
]) {
  const cp = o => JSON.parse(JSON.stringify(o)), P = cp(p || {}), a = S.server(P, cp(k)), b = pref(cp(p), cp(k)), noch = S.server(P, cp(k)), gut = a === soll && b === soll && noch === soll && (P.reg === 'jp' ? 'jp' : 'gl') === soll;
  if (!gut) bad++; console.log((gut ? 'ok     ' : 'FEHLER ') + `${was}: ${soll === 'jp' ? 'Japan' : 'Global'}` + (gut ? '' : `  ${JSON.stringify([a, b, noch, P])}`));
}
// Sichert die Seite danach etwas anderes (saveP), muss der nächste Login trotzdem wieder gelten
{ const P = { reg: 'gl' }; S.server(P, L('jp:1')); const g = JSON.parse(JSON.stringify(P)), gut = S.server(g, L('gl:2', T + 9)) === 'gl' && pref(JSON.parse(JSON.stringify(P)), L('gl:2', T + 9)) === 'gl'; if (!gut) bad++; console.log((gut ? 'ok     ' : 'FEHLER ') + 'nach dem Speichern gilt der nächste Login wieder'); }
console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
