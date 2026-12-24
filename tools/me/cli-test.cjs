#!/usr/bin/env node
/* „Worauf sparen?“ ohne Browser (tools/me/sparen-cli.cjs), so wie der HFH Client es aufruft. node tools/me/cli-test.cjs   (ohne Browser, unter 5 s)
   Geprüft mit einem erfundenen Konto-Mitschnitt: Das Guthaben zählt vom Login an weiter, ein Pass endet an seinem Tag, der Tagesstand des Clients („stock“)
   geht vor, die feste Zahl --perday bleibt möglich, und alles läuft auch mit den Rechten, die der Client dem Programm gibt (nur der eigene Ordner). */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process'), ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const S = require(path.join(ROOT, 'me/sparen.js')), w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'me/data.js'), 'utf8'), w); const D = w.HFHME;
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t + (c || x === undefined ? '' : '  ' + JSON.stringify(x).slice(0, 500))); };

// ---------------------------------------------------------------- ein Konto als Mitschnitt: alle Karten, die es in Global gibt (dann bringt die nächste etwas), 5.000 Diamanten, 12 SP-Tickets, Pity 30
const vi = n => { const o = []; n = BigInt(n); do { const b = Number(n & 127n); n >>= 7n; o.push(n ? b | 128 : b); } while (n); return o; };
const z = (f, n) => [...vi(f * 8), ...vi(n)], sub = (f, b) => [...vi(f * 8 + 2), ...vi(b.length), ...b], b64 = b => Buffer.from([0, ...b]).toString('base64');
const TAG = 864e5, JETZT = Date.now(), LOGIN = JETZT - 3 * TAG, da = new Map(D.rel.chars.map(x => [x[0], x[1]])), ids = Object.keys(D.cards).map(Number).filter(id => !da.has(id) || da.get(id) && da.get(id) <= new Date(JETZT).toISOString()), PASS = { 104011: 90, 104021: 100 };
if (!ids.length) throw new Error('keine Karten in me/data.js');
const pass = (g, von, tage) => sub(3, [...z(1, g), ...z(3, Math.floor(von / 1000)), ...z(4, tage)]);
const konto = (passes, mehr) => Object.assign({ hfhcap: 1, src: 'client', t: LOGIN, msgs: Object.assign({
  '0901': b64(ids.flatMap((id, i) => sub(1, sub(1, [...z(1, i + 1), ...z(3, id), ...z(4, 100)])))),
  '0407': b64(sub(1, [...z(1, 108), ...z(2, 5000)])), '0801': b64(sub(1, [...z(1, 1), ...z(2, 318), ...z(3, 12)])), '0F01': b64(sub(2, [...z(1, 90), ...z(7, 30)])),
}, passes ? { 2001: b64(passes.flatMap(p => pass(...p))) } : {}) }, mehr);
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'hfh-cli-')), CLI = path.join(ROOT, 'tools/me/sparen-cli.cjs'); let nr = 0;
const lauf = (k, args = [], node = [], reg = ['--reg', 'gl']) => { const f = path.join(DIR, `konto${nr++}.json`); fs.writeFileSync(f, JSON.stringify(k)); const r = spawnSync(process.execPath, [...node.map(x => x.replace('KONTO', f)), CLI, f, '--json', '--lang', 'en', ...reg, ...args], { encoding: 'utf8' });
  if (r.status) throw new Error(String(r.stderr).slice(-600)); return JSON.parse(r.stdout); };
const heute = S.day(new Date(JETZT).toISOString().slice(0, 19), 'gl'), geld = r => r.plan.money;

// ---------------------------------------------------------------- 1. Ohne Angaben: vom Login an, wie auf der Seite
const O = new Set(ids), leer = lauf(konto()), soll = S.purse(D, { reg: 'gl', res: { diamonds: 5000, spTickets: 12, pity: 30 }, at: LOGIN });
ok(geld(leer).dia === soll.dia && geld(leer).tix === soll.tix && geld(leer).dia > 5000 && geld(leer).pity === 30 && !!geld(leer).since, `Login vor drei Tagen mit 5.000 Diamanten: heute etwa ${geld(leer).dia}, wie auf der Seite`, [geld(leer), soll]);
ok(geld(leer).perDay === soll.perDay && geld(leer).tixDay === soll.tixDay && geld(leer).tixDay > 0, `Einnahmen eines aktiven Spielers samt SP-Tickets (${geld(leer).perDay} Diamanten, ${geld(leer).tixDay} Tickets am Tag)`, [geld(leer), soll]);
ok(leer.text.length <= 1900 && /\bCC\b/.test(leer.text) && /Peak/.test(leer.text), 'der Text passt in eine Nachricht und nennt CC und Peak', leer.text.length);

// ---------------------------------------------------------------- 2. Ein Pass endet an seinem Tag (vorher zählte er für immer)
const kurz = lauf(konto([[104011, JETZT - 25 * TAG, 30]])), lang = lauf(konto([[104011, JETZT - TAG, 200]])), aus = lauf(konto([[104011, JETZT - 40 * TAG, 30]]));
ok(geld(kurz).perDay - geld(leer).perDay < 10 && geld(kurz).dia > geld(leer).dia, 'Monthly Pass mit fünf Resttagen: zählt bis dahin, nicht für die nächsten zwölf Wochen', [geld(kurz), geld(leer)]);
ok(Math.abs(geld(lang).perDay - geld(leer).perDay - 90) <= 1 && geld(aus).perDay === geld(leer).perDay, 'ein langer Pass bringt 90 am Tag, ein abgelaufener nichts', [geld(lang).perDay, geld(aus).perDay, geld(leer).perDay]);

// ---------------------------------------------------------------- 3. Der Tagesstand des Clients geht vor
const stock = { start: heute - 3, dia: [], sp: [] }; for (let i = 0; i <= 400; i++) { stock.dia.push(5000 + 400 * i); stock.sp.push(12 + Math.floor(i / 10)); }
const mit = lauf(konto(null, { stock }), ['--perday', '700']);
ok(geld(mit).dia === 5800 && geld(mit).tix === 12 && geld(mit).perDay === 400, 'Diamanten und Tickets aus dem Tagesstand, --perday zählt daneben nicht', geld(mit));
const direkt = S.plan(D, { reg: 'gl', O, sk: new Map(), res: { diamonds: 5000, spTickets: 12, pity: 30 }, at: LOGIN, stock });
const ganz = p => JSON.stringify(Object.assign({}, p, { now: 0 }));
ok(ganz(mit.plan) === ganz(direkt), 'derselbe Plan wie auf der Seite mit diesem Tagesstand', [mit.plan.cc, direkt.cc]);
for (const kaputt of [{ start: 'x', dia: 1 }, { start: heute, dia: [] }, [], 'nein', { start: heute, dia: ['a'], sp: [null] }]) { const r = lauf(konto(null, { stock: kaputt })); ok(geld(r).dia === geld(leer).dia && geld(r).perDay === geld(leer).perDay, `unbrauchbarer Tagesstand ${JSON.stringify(kaputt).slice(0, 40)}: es gelten die Einnahmen eines aktiven Spielers`, geld(r)); }

// ---------------------------------------------------------------- 4. Feste Zahl am Tag. Clients bis 1.2.66 holen me/sparen.js vom Hub und nennen eine Zahl, in der die SP-Tickets schon stecken (150 je Ticket)
const fest = lauf(konto(), ['--perday', '700']), fest0 = lauf(konto(), ['--perday', '0']);
ok(geld(fest).perDay === 700 && geld(fest).tixDay === 0 && geld(fest0).perDay === 0 && geld(fest0).tixDay === 0, '--perday 700 und 0: genau diese Zahl, keine Tickets obendrauf', [geld(fest), geld(fest0)]);

// ---------------------------------------------------------------- 5. Mit den Rechten des Clients: lesen nur im Ordner des Rechners und die Kontodatei
if (+process.versions.node.split('.')[0] >= 22) {
  const eng = lauf(konto(), [], ['--permission', '--allow-fs-read=' + ROOT, '--allow-fs-read=KONTO']);
  ok(eng.text === leer.text, 'läuft auch, wenn das Programm nur seinen Ordner und die Kontodatei lesen darf');
}

// ---------------------------------------------------------------- 6. Japan: Pity, Ultra-Tickets und gekaufte Diamanten stehen dort unter anderen Nummern, ein Zug kostet 300 und jeder Pass bringt 160 am Tag
{ const geben = (nr, n) => sub(1, [...z(1, nr), ...z(2, n)]), ding = (inst, nr, n) => sub(1, [...z(1, inst), ...z(2, nr), ...z(3, n)]), zaehler = (g, n) => sub(2, [...z(1, g), ...z(7, n)]);
  const jp = (passes, mehr) => { const k = konto(passes, Object.assign({ meta: { region: 'jp' } }, mehr)); Object.assign(k.msgs, { '0407': b64([...geben(108, 5000), ...geben(109, 1000)]), '0801': b64([...ding(1, 318, 12), ...ding(2, 327, 7), ...ding(3, 240, 99)]), '0F01': b64([...zaehler(90, 88), ...zaehler(95, 30), ...zaehler(26, 77), ...zaehler(42, 17)]) }); return k; };
  const K = require(path.join(ROOT, 'scan/konto.js')), map = JSON.parse(fs.readFileSync(path.join(ROOT, 'scan/data/capmap.json'), 'utf8')), res = c => K.toScan(c, map).scan.res, a = res(jp()), b = res(Object.assign(jp(), { meta: { region: 'gl' } })), c = res(Object.assign(jp(), { meta: undefined, region: 'jp' }));
  ok(a.diamonds === 6000 && !('starGems' in a) && a.spTickets === 12 && a.ultraTickets === 7 && a.pity === 30 && a.ultraPity === 17 && JSON.stringify(c) === JSON.stringify(a), 'Login aus Japan: gratis und gekaufte Diamanten zusammen, eigene Nummern für Ultra-Tickets und Pity', [a, c]);
  ok(b.diamonds === 5000 && b.starGems === 1000 && b.ultraTickets === 99 && b.pity === 88 && b.ultraPity === 77, 'derselbe Login in Global: wie bisher', b);
  const r = lauf(jp(), [], [], []), p = lauf(jp([[104011, JETZT - TAG, 200], [104021, JETZT - TAG, 200]]), [], [], []), alt = lauf(jp(), ['--perday', '700'], [], []), m = S.purse(D, { reg: 'jp', res: { diamonds: 6000, spTickets: 12, pity: 30 }, at: LOGIN });
  ok(geld(r).srv === 'jp' && geld(r).pull === 300 && geld(r).dia === m.dia && geld(r).perDay === m.perDay && r.plan.pullsNow === S.most(m.dia, m.tix, 'jp') && r.text.includes('have not been checked on a Japanese account'), `ohne --reg zählt die Region des Logins: ein Zug kostet 300, am Tag kommen etwa ${geld(r).perDay} Diamanten dazu`, geld(r));
  ok(Math.abs(geld(p).perDay - geld(r).perDay - 320) <= 1, 'beide Monatspässe bringen in Japan zusammen 320 am Tag', [geld(p).perDay, geld(r).perDay]);
  ok(geld(alt).pull === 150 && geld(alt).perDay === 700, 'alte Clients mit --perday rechnen wie bisher', geld(alt)); }
console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
