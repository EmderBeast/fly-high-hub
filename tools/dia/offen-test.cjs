#!/usr/bin/env node
/* Was gilt, solange niemand etwas eingetragen hat (wiki/lib/diastate.js)?   node tools/dia/offen-test.cjs   (ohne Browser, unter 1 s)
   Bis zum 23.12.2026 speicherte der Diamanten-Rechner schon beim Öffnen: 1.000 Diamanten als Vorgabe, und bei jedem Besuch an einem späteren Tag rechnete er
   sie weiter. Am 24.12.2026 zeigten der Rechner und „Worauf sparen?“ das als eingetragene Zahl. ALT = so gewachsene Stände, gemessen mit der Fassung vom
   23.12.2026: erster Besuch, dann [Tag des nächsten Besuchs, Diamanten]. Getipptes und Logins müssen dagegen unverändert gelten. */
'use strict';
const assert = require('assert'), path = require('path'), L = path.join(__dirname, '..', '..', 'wiki', 'lib');
const mem = {}; global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
const Uhr = Date; let jetzt = Uhr.parse('2026-12-24T12:00:00'); global.Date = class extends Uhr { constructor(...a) { a.length ? super(...a) : super(jetzt); } static now() { return jetzt; } };
const Q = require(path.join(L, 'diastate.js')); let n = 0;
const ok = (t, f) => { for (const k in mem) delete mem[k]; jetzt = Uhr.parse('2026-12-24T12:00:00'); f(); n++; console.log('ok     ' + t); }, put = (k, o) => { mem[k] = JSON.stringify(o); };
const KEINE = { sp: [0, '2026-12-25'], ur: [0, '2026-12-25'], mem: [0, '2026-12-25'] }, auf = S => { Q.heal(S); Q.heute(S, () => Q.input(S, [])); return S; }, zahlen = S => [S.cur, S.startDate, S.rolled ? S.rolled.from : null];

// Die Vorgabe der alten Fassung, angelegt am Tag von
const plus = (d, x) => { const t = new Uhr(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + x); return t.toISOString().slice(0, 10); };
function vorgabe(von) {
  const R = (freq, date, list) => list.map(([name, amount]) => ({ name, amount, freq, day: 1, date, on: true, v: false })), mi = plus(von, (3 - new Uhr(von + 'T12:00:00Z').getUTCDay() + 7) % 7);
  return { cur: 1000, startDate: von, todayDone: true, mode: 'goal', goal: 5000, pull: '', target: plus(von, 30), cp: { id: null, goal: 'p90', date: '' }, ev: { on: true, pred: false, reg: 'gl', rank: '', off: {} }, sources: [].concat(
    R('daily', von, [['Daily Mission', 60], ['Training Program', 85], ['Peak Daily Rankings', 30], ['Peak Daily Challenge', 15], ['Daily Comfort Pack', 10], ['Quiz', 10]]),
    R('weekly', von, [['Specialty Trial', 520], ['Casual Games', 150], ['Weekend Bonus', 120], ['Weekly Mission', 100], ['Instagram', 88], ['Triple Clash', 60], ['Club Bonus', 50], ['Garden Order Goals', 50]]),
    R('biweekly', mi, [['Match Streak 2v2', 960], ['Match Streak 3v3', 720], ['Character Event', 775], ['Check-in Bonus', 50]]),
    R('monthly', von, [['Peak Season Rank', 350], ['Maintenance', 300], ['Triple Clash Rank Up', 280], ['Triple Clash Final Rank', 100]])) };
}
const ALT = { '2026-11-20': [['2026-11-23', 1420], ['2026-11-29', 6323], ['2026-12-05', 9751], ['2026-12-14', 15284], ['2026-12-23', 19450]], '2026-11-28': [['2026-11-30', 1210], ['2026-12-03', 6513], ['2026-12-07', 7353], ['2026-12-12', 9541], ['2026-12-18', 14444], ['2026-12-23', 16632]],
  '2026-12-05': [['2026-12-06', 1000], ['2026-12-08', 2558], ['2026-12-11', 5693], ['2026-12-16', 7881], ['2026-12-23', 10489]], '2026-12-10': [['2026-12-12', 1210], ['2026-12-14', 1630], ['2026-12-18', 6113], ['2026-12-23', 8301]],
  '2026-12-14': [['2026-12-15', 1000], ['2026-12-16', 1210], ['2026-12-19', 4345], ['2026-12-23', 6323]], '2026-12-17': [['2026-12-19', 1210], ['2026-12-20', 1420], ['2026-12-23', 3188]] };
const stand = (von, i, um) => { const S = vorgabe(von), b = ALT[von][i], a = i ? ALT[von][i - 1] : [von, 1000]; return Object.assign(S, { cur: b[1], startDate: b[0], todayDone: false, rolled: { from: a[0], old: a[1] } }, um); };

ok('nur angesehen: 0 ab heute, nichts hochgerechnet, keine Tickets', () => {
  for (const S of [vorgabe('2026-11-24'), vorgabe('2026-12-24'), Q.defaults()]) { auf(S); assert.deepStrictEqual(zahlen(S), [0, '2026-12-24', null]); assert.deepStrictEqual(S.tix, KEINE); assert.ok(Q.leer(S)); }
});
let staende = 0;
ok('bei jedem Besuch weitergerechnet: auch dann hat niemand etwas eingetragen', () => {
  for (const von in ALT) ALT[von].forEach((b, i) => { for (const um of [{}, { rolled: null }]) { const S = auf(stand(von, i, um)); assert.deepStrictEqual(zahlen(S), [0, '2026-12-24', null], `${von} -> ${b}`); assert.ok(Q.leer(S)); staende++; } });
});
ok('eine getippte Zahl gilt weiter und wird hochgerechnet, auch knapp neben der gewachsenen', () => {
  const S = auf(Object.assign(vorgabe('2026-12-10'), { cur: '12000', startDate: '2026-12-20' })); assert.ok(S.cur > 12000 && S.own === 1 && !Q.leer(S)); assert.deepStrictEqual(S.rolled, { from: '2026-12-20', old: 12000 });
  for (const d of [1, -1, 210, 5000]) { const T = auf(stand('2026-11-20', 4, { rolled: { from: '2026-12-14', old: 15284 + d } })); assert.ok(T.cur > 19450 && !Q.leer(T), String(d)); }
  assert.strictEqual(auf(Object.assign(vorgabe('2026-12-24'), { cur: '1000' })).own, 1, 'auch wenn es zufällig 1.000 sind'); assert.strictEqual(auf(Object.assign(vorgabe('2026-12-24'), { cur: 0 })).own, 1);
});
ok('eigene Einnahmen: Zeilen bleiben, Diamanten hat trotzdem niemand eingetragen', () => {
  const S = Q.defaults(); S.sources = S.sources.filter(s => s.name !== 'Instagram'); auf(S); put(Q.KEY, S); jetzt += 30 * 864e5; const T = auf(JSON.parse(mem[Q.KEY]));
  assert.deepStrictEqual(zahlen(T), [0, '2027-01-23', null]); assert.ok(Q.KINDS.every(k => T.tix[k][0] === 0 && T.tix[k][1] === '2027-01-24')); assert.ok(!T.sources.some(s => s.name === 'Instagram'));
});
ok('Zahlen, die nur „Worauf sparen?“ kannte, gelten auch im Rechner und im Pull-Planer, bis jemand etwas einträgt', () => {
  put('hfhme:prefs', { reg: 'gl', dia: '12000', tix: '30', pity: '55' }); const S = auf(stand('2026-11-20', 4)), P = { v: 2 }; Q.pity(P);
  assert.deepStrictEqual([S.cur, S.startDate, S.tix.sp[0], P.pity], [12000, '2026-12-24', 30, 55]); const T = auf(Object.assign(vorgabe('2026-12-20'), { cur: '700' })), P2 = { v: 2, pity: 3 }; Q.pity(P2); assert.ok(T.cur >= 700 && T.cur < 5000 && T.tix.sp[0] < 30); assert.strictEqual(P2.pity, 3);
});
ok('Tickets aus dem alten Pull-Planer bleiben, ohne erfundene Diamanten', () => {
  put(Q.PKEY, { want: {}, tix: 20, pity: 30, tixU: 3 }); const S = auf(stand('2026-12-05', 3)); assert.deepStrictEqual([S.cur, S.tix.sp[0], S.tix.ur[0]], [0, 20, 3]); jetzt += 864e5; assert.strictEqual(auf(stand('2026-12-05', 3)).tix.sp[0], 20);
});
const T1 = Uhr.parse('2026-12-24T08:00:00'), T0 = T1 - 3 * 864e5;
ok('ein Login geht vor, und fehlt ihm eine Zahl, gilt die aus dem Login davor mit ihrem Tag', () => {
  put('hfh:konto:res', { t: T1, res: { diamonds: 9000, spTickets: 40 } }); assert.deepStrictEqual(zahlen(auf(stand('2026-11-28', 5))), [9000, '2026-12-24', null]);
  put('hfh:konto:res', { t: T1, res: { spTickets: 41, memoryTickets: 5, pity: 12 }, vor: { diamonds: [9000, T0], ultraPity: [77, T0] } }); let S = auf(Object.assign(vorgabe('2026-12-01'), { cur: '1500' }));
  assert.ok(S.cur > 9000 && S.kontoT === T1); assert.deepStrictEqual(S.rolled, { from: '2026-12-21', old: 9000 }); assert.deepStrictEqual([S.tix.sp, S.tix.mem[0]], [[41, '2026-12-24'], 5]); const P = { v: 2 }; Q.pity(P); assert.deepStrictEqual([P.pity, P.pityU], [12, 77]);
  S = auf(Object.assign(Q.defaults(), { cur: 1500, own: 1, startDate: '2026-12-24', tix: KEINE, kontoT: T0 })); assert.strictEqual(S.cur, 1500, 'nach dem ersten Login eingetragen: bleibt');
  put('hfh:konto:res', { t: T1, res: { diamonds: 9100 }, vor: { spTickets: [50, T0], ultraTickets: [3, T0 - 864e5] } }); S = Q.defaults(); Q.heal(S); // der Rechner war noch nie offen
  assert.deepStrictEqual([S.cur, S.tix.sp, S.tix.ur, S.tix.mem[0]], [9100, [50, '2026-12-21'], [3, '2026-12-20'], 0]);
  put('hfh:konto:res', { t: T1, res: { spTickets: 41 }, vor: { diamonds: ['x'], pity: 'x' } }); assert.strictEqual(auf(Q.defaults()).cur, 0, 'kaputte Angaben schaden nicht');
});
// cc/kontotake.js schreibt den Login: Was ihm fehlt, bleibt aus dem davor stehen, aber nur, wenn es hier ein einziges Spielkonto gibt
(async () => {
  const w = { document: { documentElement: { lang: 'de' }, currentScript: null, addEventListener() {}, getElementById: () => null }, location: { href: 'http://x/cc/' }, localStorage: global.localStorage, URL, Promise, JSON, Date, Set, Map, Object, Number, String, Array, Math, console: { warn() {} },
    setTimeout: () => 0, setInterval: () => 0, clearInterval() {}, addEventListener() {}, fetch: async () => ({ ok: true, json: async () => ({}) }) }; w.window = w; let res, konten = [], ich;
  w.HFHKonto = { toScan: () => ({ scan: { players: [], coaches: [], res }, info: { skipped: {} } }) }; w.HFH = { LANG: 'de', ccApi: () => ({ accountImport() {}, D: { coaches: [] }, ch: () => null, toast() {}, S: { prof: 'mine', accounts: { list: konten } }, accCur: () => ich, locked: () => false }) };
  require('vm').runInNewContext(require('fs').readFileSync(path.join(L, '..', '..', 'cc', 'kontotake.js'), 'utf8'), w); const login = async (t, r, wer) => { res = r; await w.HFHKontoTake.take(Object.assign({ hfhcap: 1, t, msgs: {} }, wer), 'datei'); return JSON.parse(mem['hfh:konto:res']); };
  for (const k in mem) delete mem[k];
  assert.deepStrictEqual(await login(T0, { diamonds: 9000, spTickets: 40, pity: 61 }), { t: T0, res: { diamonds: 9000, spTickets: 40, pity: 61 } });
  assert.deepStrictEqual(await login(T0 + 5, { spTickets: 41 }), { t: T0 + 5, res: { spTickets: 41 }, vor: { diamonds: [9000, T0], pity: [61, T0] } });
  assert.deepStrictEqual(await login(T0 + 9, { pity: 3 }), { t: T0 + 9, res: { pity: 3 }, vor: { spTickets: [41, T0 + 5], diamonds: [9000, T0] } }, 'auch zweimal hintereinander, jede Zahl mit ihrer eigenen Zeit');
  assert.deepStrictEqual(await login(T1, { diamonds: 5, spTickets: 0, pity: 0 }), { t: T1, res: { diamonds: 5, spTickets: 0, pity: 0 } }, 'alles da: nichts Altes mehr');
  konten = [{ game: { key: 'gl:1' } }, { game: { key: 'gl:2' } }]; assert.deepStrictEqual(await login(T1 + 5, { spTickets: 2 }), { t: T1 + 5, res: { spTickets: 2 } });
  // In der App zählt das zweite Spielkonto beim Übernehmen noch nicht als eins: Es bekam die Diamanten des ersten
  const a = { id: 'a', game: { key: 'gl:1' } }, b2 = { id: 'b' }; konten = [a]; ich = a; await login(T1 + 10, { diamonds: 9495, spTickets: 7 }); konten = [a, b2]; ich = b2;
  assert.deepStrictEqual(await login(T1 + 20, { spTickets: 2 }), { t: T1 + 20, res: { spTickets: 2 }, acc: '@b' }, 'das zweite Spielkonto bekommt nichts vom ersten');
  assert.deepStrictEqual(await login(T1 + 30, { pity: 4 }), { t: T1 + 30, res: { pity: 4 }, acc: '@b', vor: { spTickets: [2, T1 + 20] } }, 'aber seine eigenen Zahlen bleiben, auch bei zwei Konten');
  mem['hfh:konto:res'] = JSON.stringify({ t: T1 + 40, res: { diamonds: 9495 } }); assert.deepStrictEqual(await login(T1 + 50, { spTickets: 2 }), { t: T1 + 50, res: { spTickets: 2 }, acc: '@b' }, 'ein älterer Stand sagt nicht, von wem er ist: bei zwei Konten nichts übernehmen');
  // Zwei Spielkonten in demselben Account: Die Spieler-ID entscheidet, egal ob der Login aus der App oder vom Hub kommt
  konten = [a]; ich = a; await login(T1 + 60, { diamonds: 9000 }, { game_uid: '1', region: 'gl' }); assert.deepStrictEqual(await login(T1 + 70, { pity: 5 }, { meta: { game_uid: '2', region: 'gl' } }), { t: T1 + 70, res: { pity: 5 }, acc: 'gl:2' });
  await login(T1 + 80, { diamonds: 9000 }, { game_uid: '1', region: 'gl' }); assert.deepStrictEqual(await login(T1 + 90, { pity: 6 }, { meta: { game_uid: 1, region: 'gl' } }), { t: T1 + 90, res: { pity: 6 }, acc: 'gl:1', vor: { diamonds: [9000, T1 + 80] } });
  // Eine Datei ohne Spieler-ID, danach ein Login mit: Bei einem einzigen Konto gelten die Zahlen weiter, bei zweien weiß es niemand
  await login(T1 + 100, { diamonds: 8000 }); assert.deepStrictEqual(await login(T1 + 110, { pity: 7 }, { game_uid: '1', region: 'gl' }), { t: T1 + 110, res: { pity: 7 }, acc: 'gl:1', vor: { diamonds: [8000, T1 + 100] } });
  konten = [a, { id: 'c', game: { key: 'gl:2' } }]; await login(T1 + 120, { diamonds: 8000 }); assert.deepStrictEqual(await login(T1 + 130, { pity: 7 }, { game_uid: '1', region: 'gl' }), { t: T1 + 130, res: { pity: 7 }, acc: 'gl:1' });
  n++; console.log('ok     ein Login ohne Diamanten löscht die aus dem Login davor nicht, bei zwei Spielkonten wird nichts vermischt');
  console.log(`\nOhne Eintrag: ${n} Prüfungen grün, ${staende} gewachsene Stände erkannt`);
})().catch(e => { console.error(e); process.exit(1); });
