#!/usr/bin/env node
/* Welche Karten hast du? (wiki/lib/besitz.js, 24.12.2026)   node tools/me/besitz-test.cjs [hub-root]   (ohne Browser, unter 1 s)
   Geprüft wird die eine Antwort, die alle Seiten des Hubs und der CC-Simulator benutzen:
   - was markiert ist, zählt, was abgewählt ist, nicht, auch wenn der Simulator die Karte noch hat. Die spätere Wahl gilt
   - ein Fehltipp (antippen und gleich wieder weg) und „Rückgängig“ lassen alles, wie es davor war, und kosten keine Karte, die jemand inzwischen im Simulator eingestellt hat
   - mehrere Accounts mischen sich nie: weder beim Wechseln und Löschen noch, wenn das geteilte Konto von jemand anderem offen ist. Ist unklar, wem eine alte Liste gehört, fragt die Seite
   - viele zufällige Folgen von Schritten auf den Seiten und im Simulator: Danach sagen beide dasselbe, nämlich die letzte Wahl je Karte
   - Global oder Japan: die eigene Wahl vor der des Simulators
   Im Browser, mit dem echten Simulator zusammen: tools/cc/eine-liste-test.cjs */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), CODE = fs.readFileSync(path.join(ROOT, 'wiki', 'lib', 'besitz.js'), 'utf8');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); }, l = s => [...s].sort((a, b) => a - b).join();
const O = 'hfh:own', P = 'hfh-cc-sim-v1:profiles', K = 'hfh-cc-sim-v1:accounts', profil = (roster, chars, off) => ({ roster: Object.fromEntries(roster.map(id => [id, { id }])), teams: [], own: { chars, mems: {}, off } });
// Eine Seite mit diesem Speicher: die Datei selbst, dazu das Ereignis aus einem anderen Fenster. voll = der Browser speichert nichts (privates Fenster, kein Platz)
function seite(sp, voll) {
  const M = sp instanceof Map ? sp : new Map(Object.entries(sp).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])), hoert = [], w = {};
  const localStorage = { getItem: k => M.has(k) ? M.get(k) : null, setItem: (k, v) => { if (voll) throw new Error('voll'); M.set(k, String(v)); }, removeItem: k => { M.delete(k); } };
  new Function('window', 'localStorage', 'addEventListener', CODE)(w, localStorage, (t, f) => { if (t === 'storage') hoert.push(f); });
  return { M, hoert, B: w.HFHBesitz, own: () => JSON.parse(M.get(O) || 'null'), alle: () => l(w.HFHBesitz.liste().alle), setz: (k, v) => M.set(k, JSON.stringify(v)), fremd: (k, v) => { M.set(k, JSON.stringify(v)); hoert.forEach(f => f({ key: k })); } };
}

// 1) Was zählt
{ const s = seite({ [O]: { v: 1, t: 1, chars: [1, 2], off: [3] }, [P]: { mine: profil([3, 4, 5], [2, 6], [5]) } });
  ok(s.alle() === '1,2,4,6' && l(s.B.liste().off) === '3,5', 'es zählt, was markiert ist oder im Simulator steht, aber nichts, was hier (3) oder dort (5) abgewählt ist: ' + s.alle()); }
{ const spiel = rar => { const p = profil([3, 4], [1], []); p.own.game = 5; p.own.gameRar = rar; return seite({ [P]: { mine: p } }).alle(); }, ganz = spiel(['SP', 'UR', 'SSR', 'SR', 'R', 'N']), teil = spiel(['SP', 'UR']);
  ok(ganz === '1' && teil === '1,3,4', `ein ganzes Konto aus dem Spiel: Nur eingestellt zählt nicht (${ganz}); nach einem Scan von nur SP und UR schon (${teil})`); }
{ const { B } = seite({}); ok(!B.liste().alle.size && B.region() === 'gl' && B.wessen() === null, 'ganz neuer Besucher: keine Karte, Global, kein Account'); }
{ let gut = 1; for (const x of ['', 'null', '[]', '"x"', '{"chars":5,"off":7}', '{"chars":["7","x",null,7]}', '{kaputt']) for (const y of ['', 'null', '{"mine":null}', '{"mine":{"roster":null,"own":{"chars":"a","off":3}}}', '{"mine":{"roster":{"9":{}}}}']) for (const z of [x, '{"cur":"a1","list":[null,{"id":"a1"}],"data":null}']) try { const s = seite({ [O]: x, [P]: y, [K]: z }), n = s.B.liste().alle.size;
    if (n !== (/"7"/.test(x) ? 1 : 0) + (/"9"/.test(y) ? 1 : 0)) { gut = 0; console.log('       ', JSON.stringify([x, y, z]), n); } s.B.setze([4], true); s.B.wessen(); if (!s.B.liste().alle.has(4)) gut = 0; } catch (e) { gut = 0; console.log('       ', JSON.stringify([x, y, z]), e.message); }
  ok(gut, 'ein kaputter Speicher hält keine Seite an, und danach lässt sich wieder markieren'); }
{ const s = seite({ [O]: { v: 1, t: 1, chars: [1] } }, true); s.B.setze([2], true); s.B.setze([1], false); ok(s.alle() === '2', 'speichert der Browser nichts, gilt die Wahl wenigstens auf dieser Seite: ' + s.alle()); }
{ const std = { id: 9, lv: 80, skill: { S1: 3, S2: 3, S3: 3, S4: 5 }, memory: null, pot: null }, S = require(path.join(ROOT, 'me', 'sparen.js')), n = (q, own) => { const R = { 9: Object.assign({}, std, q) }; return [seite({ [P]: { mine: { teams: [], roster: R, own } } }).B.stufen(9), S.rosterSk(R, null, !!(own || {}).game).get(9) || 0].join(); };
  const leer = [{}, { pot: {} }, { pot: { set4: null, set2: null, buff: { a: 0 }, slots: [null, null] } }, { pot: { set4: null, set2: null, buff: {} } }, { lv: undefined }].map(q => n(q)), voll = [{ lv: 79 }, { memory: { id: 5, lv: 5 } }, { pot: { set4: 3 } }, { pot: { buff: { a: 1 } } }].map(q => n(q)), zehn = n({ skill: { S1: 2, S2: 3, S3: 3, S4: 5 } }), spiel = n({}, { chars: [9], game: 5 });
  ok(leer.every(x => x === '0,0') && voll.every(x => x === '14,14') && zehn === '13,13' && spiel === '14,14' && seite({}).B.stufen(9) === 0, `Kopien: Hat an der Karte niemand etwas eingestellt, sind sie unbekannt, auch nach dem Laden im Simulator (${leer.join(' ')}); eingestellt oder aus dem Spiel stimmen sie (${voll.join(' ')} · ${zehn} · ${spiel})`); }

// 2) Markieren und abwählen, die spätere Wahl gilt
{ const s = seite({ [O]: { v: 1, t: 1, chars: [1], off: [3], acc: 'a7', neu: 'bleibt' }, [P]: { mine: profil([3, 4], [4], []) } }), { B } = s;
  B.setze([3], true); ok(s.alle() === '1,3,4' && !s.own().off.length, 'eine abgewählte Karte zählt wieder, sobald sie jemand antippt'); ok(s.own().acc === 'a7' && s.own().neu === 'bleibt' && s.own().v === 1 && s.own().t > 1, 'was sonst noch in der Liste steht, bleibt stehen');
  B.setze([1], false); B.setze([4], false); ok(s.alle() === '3' && l(s.own().off) === '1,4', 'abwählen geht auch bei einer Karte, die nur der Simulator kennt (4)');
  B.setze([8, 9], true); B.setze([8, 9, 3], false); ok(s.alle() === '' && l(s.own().chars) === '', 'mehrere auf einmal');
  B.setze([50], false); ok(!s.own().off.includes(50), 'was nie zählte, steht nach „Alle abwählen“ nicht als abgewählt da'); }

// 3) Ein Fehltipp kostet nichts
{ const start = { [O]: { v: 1, t: 1, chars: [1], off: [3] }, [P]: { mine: profil([3, 4], [], []) } }, s = seite(start), { B } = s, stand = () => [s.alle(), l(s.own().off)].join('|'), vor = stand();
  for (const id of [2, 3]) { B.setze([id], true); B.setze([id], false); } ok(stand() === vor, `angetippt und gleich wieder weg: alles wie davor (${stand()})`);
  B.setze([4], false); B.setze([4], true); ok(s.alle() === '1,4', 'weg und gleich wieder da: Die Karte aus dem Simulator zählt weiter');
  B.setze([1], false); ok(l(s.own().off) === '1,3', 'eine Karte, die schon markiert war, ist nach dem Abwählen wirklich weg');
  B.setze([2], true); s.setz(P, { mine: profil([3, 4], [2], []) }); B.setze([2], false); ok(!B.liste().alle.has(2), 'hat jemand die neue Karte inzwischen auch im Simulator markiert, zählt sie nach dem Abwählen nirgends mehr');
  const z = seite(start); z.B.setze([7], true); z.fremd(O, { v: 1, t: 5, chars: [1, 7], off: [] }); z.B.setze([7], false); ok(l(z.own().off) === '7', 'was ein anderes Fenster gespeichert hat, ist kein Fehltipp von hier'); }

// 4) Rückgängig
{ const s = seite({ [O]: { v: 1, t: 1, chars: [1, 2], off: [3] }, [P]: { mine: profil([3, 4], [], []) } }), { B } = s, vor = B.merke(); B.setze([...B.liste().alle], false); ok(s.alle() === '', 'alles abgewählt'); B.zurueck(vor); ok(s.alle() === '1,2,4' && l(s.own().off) === '3', '„Rückgängig“ holt jede Karte zurück, und keine bleibt als abgewählt stehen');
  const v2 = B.merke(); B.setze([5, 6], true); s.setz(P, { mine: profil([3, 4, 5], [], []) }); s.setz(O, Object.assign(s.own(), { chars: [1, 2, 5, 6, 7] })); B.zurueck(v2); ok(s.alle() === '1,2,4,5,7', `… und nimmt nur zurück, was hier angetippt wurde. Wen jemand inzwischen im Simulator eingestellt (5) oder in einem anderen Fenster markiert hat (7), der bleibt: ${s.alle()}`); }

// 5) Accounts im Simulator
{ const ich = profil([], [1, 2], []), zwei = profil([], [5], []), wer = profil([], [100, 101, 102], []), acc = (cur, data, com) => ({ cur, list: [{ id: 'a1', name: '' }, { id: 'a2', name: 'Zweitkonto' }].concat(com ? [{ id: 'c9', name: '🤝 Jemand', com: { post: 9, prev: com } }] : []), data });
  let s = seite({ [P]: { mine: wer }, [K]: acc('c9', { a1: ich, a2: zwei }, 'a1') }); ok(s.alle() === '1,2', 'ist das geteilte Konto von jemand anderem offen, zählen deine Karten, nicht seine: ' + s.alle()); ok(s.B.konto().own.chars.join() === '1,2', 'auch Level und Memorys kommen dann aus deinem Account');
  s.B.setze([3], true); ok(s.own().acc === 'a1' && s.B.wessen().name === '', 'eine neue Liste gehört zu deinem Account, nicht zu dem geteilten');
  s = seite({ [P]: { mine: wer }, [K]: acc('c9', { a1: ich, a2: zwei }, 'weg') }); ok(s.alle() === '1,2', 'gibt es den Account nicht mehr, von dem aus es geöffnet wurde, zählt der erste eigene');
  s = seite({ [P]: { mine: zwei }, [K]: acc('a2', { a1: ich }) }); ok(s.alle() === '5' && s.B.wessen().name === 'Zweitkonto', 'zwei Accounts: es zählt der offene, und die Seite nennt ihn'); s.B.setze([6], true); ok(s.own().acc === 'a2', 'eine neue Liste merkt sich, zu wem sie gehört');
  s = seite({ [O]: { v: 1, t: 1, chars: [1, 3], acc: 'a1' }, [P]: { mine: zwei }, [K]: acc('a2', { a1: ich }) }); ok(s.alle() === '1,2,3' && s.B.wessen().name === '', 'gehört die Liste zu einem anderen als dem offenen, stehen dessen Karten da, nicht beide gemischt: ' + s.alle());
  s = seite({ [P]: { mine: ich }, [K]: { cur: 'a1', list: [{ id: 'a1', name: 'Haupt' }], data: {} } }); ok(s.B.wessen() === null, 'ein einziger Account braucht keinen Namen');
  // Eine Liste von vor dem 24.12.2026 sagt nicht, zu wem sie gehört
  const alt = (chars, cur = 'a2', mehr = {}) => seite(Object.assign({ [O]: Object.assign({ v: 1, t: 1, chars }, mehr), [P]: { mine: cur === 'a2' ? zwei : ich }, [K]: acc(cur, cur === 'a2' ? { a1: ich } : { a2: zwei }) }));
  s = alt([1, 2]); ok(s.B.wessen().name === '' && s.alle() === '1,2', 'alte Liste: Sie gehört zu dem Account, der ihre Karten schon hat, auch wenn gerade ein anderer offen ist'); s = alt([5]); ok(s.B.wessen().name === 'Zweitkonto' && s.alle() === '5', '… und zum offenen, wenn der sie hat');
  for (const [x, was] of [[alt([1, 5, 8, 9]), 'passt sie zu keinem'], [alt([1, 2, 5], 'a2', { acc: 'weg' }), 'gibt es ihren Account nicht mehr']]) { const f = x.B.wessen().frage; ok(f && f.map(a => a.id).join() === 'a1,a2' && x.alle() === l(x.own().chars) && !Object.keys(x.B.konto()).length, `${was}, fragt „Meine Karten“ nach, und bis dahin zählt genau die Liste: ${x.alle()}`);
    const acc0 = x.own().acc; x.B.setze([40], true); ok(x.own().acc === acc0 && x.B.wessen().frage, 'weiter antippen beantwortet die Frage nicht heimlich'); x.B.setze([40], false);
    const vor = x.M.get(O), z1 = x.B.gehoert('a1'); ok(x.own().acc === 'a1' && x.B.wessen().name === '' && x.B.liste().alle.has(2), 'die Antwort „gehört zu a1“ nimmt dessen Karten dazu: ' + x.alle()); x.B.setze([60], true); ok(z1.geht(), 'solange sie ihm gehört, lässt sich die Antwort ändern'); z1.zurueck(); ok(!!x.B.wessen().frage && l(x.own().chars) === l([...JSON.parse(vor).chars, 60]), '„Antwort ändern“ stellt die Frage wieder, und was inzwischen angetippt wurde (60), bleibt'); x.B.setze([60], false);
    const z2 = x.B.gehoert(''); ok(x.alle() === '5' && x.B.wessen().name === 'Zweitkonto', '„Zu keinem davon“: Ab jetzt zählen die Karten des offenen: ' + x.alle()); z2.zurueck(); ok(!!x.B.wessen().frage && x.B.liste().alle.has(1), '… und auch das geht zurück, keine Karte ist weg');
    x.B.gehoert('a1'); const z3 = x.B.gehoert('a2'), da = x.alle(); x.setz(O, Object.assign(x.own(), { acc: 'a1' })); z3.zurueck(); ok(!z3.geht() && x.own().acc === 'a1', 'gehört sie inzwischen einem anderen, ändert „Antwort ändern“ nichts mehr'); void da; }
  // Zwei Spielkonten haben viele Karten gemeinsam: Es zählt die beste Übereinstimmung, nicht der offene Account
  const viele = Array.from({ length: 20 }, (_, i) => i + 1), fast = profil([], viele.slice(0, 19).concat(90), []), ganz = profil([], viele, []), gleich = (a1, a2) => seite({ [O]: { v: 1, t: 1, chars: viele }, [P]: { mine: a2 }, [K]: acc('a2', { a1 }) }).B.wessen();
  ok(gleich(ganz, fast).name === '' && gleich(fast, ganz).name === 'Zweitkonto', 'der offene hat 19 von 20 Karten, der andere alle: Sie gehört dem anderen'); ok(!!gleich(fast, fast).frage, 'haben beide gleich viele, fragt die Seite'); }
// 5b) Voller Speicher, ein älterer Login, ein zweites Gerät
{ const A = { cur: 'a2', list: [{ id: 'a1', name: '' }, { id: 'a2', name: '' }], data: { a1: profil([], [1], []) } }, S = { mine: profil([], [5], []) }, pr = a => a.id === A.cur ? S.mine : A.data[a.id], neu = o => seite({ [O]: o });
  let s = neu({ v: 1, t: 1, chars: [1, 2, 3], off: [4], acc: 'a1' }), f = s.B.wechsel(A, pr, { id: 'a1' }); ok(s.own().acc === 'a1' && l(s.own().chars) === '1,2,3' && l(A.data.a1.own.chars) === '1,2,3', 'Account gewechselt: Solange der Simulator nichts sichern konnte, bleibt die Liste, wo sie ist'); f(); ok(s.own().acc === 'a2' && l(s.own().chars) === '5' && s.own().accT > 1, '… und danach zeigt sie den offenen');
  s = neu({ v: 1, t: 100, chars: [1, 2], off: [3], acc: 'a1' }); s.B.ausSpiel([3, 9], 'a1', 50); ok(l(s.own().chars) === '1,2,9' && l(s.own().off) === '3' && s.own().t === 100, 'ein Login von vor der letzten Wahl nimmt keine angetippte Karte weg: ' + l(s.own().chars));
  s = neu({ v: 1, t: 100, chars: [1, 2], off: [3], acc: 'a1' }); s.B.ausSpiel([3, 9], 'a1', 200); ok(l(s.own().chars) === '3,9' && !s.own().off.length && s.own().t === 200, 'ein neuerer kennt alle Karten und ersetzt die Liste'); s = neu({ v: 1, t: 100, chars: [1, 2], off: [], acc: 'a2' }); s.B.ausSpiel([3], 'a1', 50); ok(l(s.own().chars) === '3', 'die Liste eines anderen Accounts zählt dabei nicht mit');
  // Je Karte zählt, wann sie angetippt wurde: Ein Tipp nach dem Login hält die älteren nicht fest, und ein Wechsel des Accounts macht alte nicht neu
  { const tipp = (z, ...x) => { const j = Date.now; Date.now = () => z; try { return s.B.setze(...x); } finally { Date.now = j; } };
    s = neu({ v: 1, t: 90, chars: [1, 2], off: [3], acc: 'a1', seit: { 1: 90, 2: 90, 3: 90 } }); tipp(300, [7], true); s.B.ausSpiel([3, 9], 'a1', 200);
    ok(l(s.own().chars) === '3,7,9' && !s.own().off.length && s.own().t === 300, 'Login um 200, danach eine Karte angetippt: Nur die bleibt, ältere Fehltipps nicht: ' + l(s.own().chars) + ' ohne ' + l(s.own().off));
    A.cur = 'a1'; A.data = { a2: S.mine }; const a1 = profil([], [1, 2], []); let da = a1; const pr2 = a => a.id === A.cur ? da : A.data[a.id];
    s = neu({ v: 1, t: 90, chars: [1, 2], off: [3], acc: 'a1', seit: { 1: 90, 2: 95, 3: 90 } }); A.cur = 'a2'; A.data = { a1 }; da = S.mine; s.B.wechsel(A, pr2, { id: 'a1' })(); A.cur = 'a1'; A.data = { a2: S.mine }; da = a1; s.B.wechsel(A, pr2, { id: 'a2' })();
    ok(s.own().acc === 'a1' && l(s.own().chars) === '1,2' && s.own().seit[2] === 95, 'zum zweiten Account und zurück: Wann angetippt wurde, bleibt'); s.B.ausSpiel([3, 9], 'a1', 200); ok(l(s.own().chars) === '3,9' && !s.own().off.length, '… und ein Login von vor dem Wechsel ersetzt sie trotzdem: ' + l(s.own().chars) + ' ohne ' + l(s.own().off));
    s = neu({ v: 1, t: 90, chars: [1], off: [], acc: 'a1', seit: { 1: 90 } }); const m = s.B.merke(); tipp(300, [1], false); s.B.zurueck(m); ok(s.own().seit[1] === 90, '„Rückgängig“ stellt auch die Zeit zurück');
    A.cur = 'a2'; A.data = { a1: profil([], [1], []) }; }
  // rest: was der Abgleich von einem Gerät mitbringt, auf dem ein anderer Account offen war
  const R = { v: 1, t: 1, chars: [5], off: [], acc: 'a2', rest: { a1: { chars: [7], off: [1] }, zz: { chars: [8], off: [] } } }; A.data.a1 = profil([], [1], []); s = neu(R); f = s.B.wechsel(A, pr, { id: 'a2' }); ok(l(A.data.a1.own.chars) === '7' && l(A.data.a1.own.off) === '1' && !!s.own().rest.a1, 'Karten vom anderen Gerät kommen zu ihrem Account, und gestrichen werden sie erst danach'); f(); ok(!s.own().rest.a1 && !!s.own().rest.zz && l(s.own().chars) === '5' && s.own().t === 1, 'wen es hier nicht gibt, der wartet weiter');
  s.B.stempel('a2', A.list); ok(!s.own().rest && l(s.own().chars) === '5', 'bekommt ein neuer Account seine Nummer, findet er dort keine fremden Karten'); s = seite({ [O]: R, [P]: { mine: profil([], [], []) }, [K]: { cur: 'a1', list: A.list, data: { a2: S.mine } } }); s.B.setze([5], true); s.B.gib([5], [], 'a1'); ok(l(s.own().chars) === '5,7' && l(s.own().off) === '1' && !s.own().rest.a1, 'wechselt die Liste selbst dorthin, sind sie auch dabei'); }

// 6) Seiten und Simulator zusammen, viele zufällige Schritte. Der Simulator hier hat Accounts und Profile im Speicher wie ui.js und benutzt dieselben Funktionen (ownIds, aiMark, switchAccount, deleteAccount)
{ let seed = 7; const zuf = n => { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 | 0; return (seed >>> 0) % n; }; const falsch = []; let schritte = 0;
  for (let lauf = 0; lauf < 400 && !falsch.length; lauf++) {
    const M = new Map(), A = { cur: 'a1', list: [{ id: 'a1', name: '' }], data: {} }, S = { mine: profil([], [], []) }, sim = seite(M), hub = seite(M), soll = { a1: new Map() }, da = { a1: new Set() }, log = [], tipp = new Map(); let n = 1, w, stand = '';   // tipp: eben erst auf der Seite angetippt, was galt davor? Gleich wieder weg heißt „doch nicht“, nicht „habe ich nicht“
    const pr = a => a.id === A.cur ? S.mine : A.data[a.id], sichere = () => { M.set(P, JSON.stringify(S)); M.set(K, JSON.stringify(A)); }, cur = () => A.list.find(a => a.id === A.cur), eigen = () => { const e = A.list.filter(a => !a.com); return cur().com ? (e.find(a => a.id === cur().com.prev) || e[0]).id : A.cur; };
    const zaehlt = id => l([...new Set([...soll[id].keys(), ...da[id]])].filter(c => soll[id].has(c) ? soll[id].get(c) : true)), wechsle = id => { const h = sim.B.wem(A, pr), z = A.list.find(a => a.id === id); if (z.com) z.com.prev = eigen(); sichere(); A.data[A.cur] = S.mine; S.mine = A.data[id]; delete A.data[id]; A.cur = id; const f = sim.B.wechsel(A, pr, h); sichere(); if (f) f(); };
    if (zuf(3)) sichere();   // sonst war der Simulator noch nie offen
    const einige = () => Array.from({ length: 1 + zuf(3) }, () => 1 + zuf(9));
    for (let i = 0; i < 25; i++) { const was = zuf(9), ids = einige(), an = !!zuf(2); schritte++;
      if (was < 3) { const h = eigen(), vor = zuf(4) ? null : hub.B.merke(), kennt = sim.B.zaehlt(pr(A.list.find(a => a.id === h)), null), gilt = c => soll[h].has(c) ? soll[h].get(c) : da[h].has(c); log.push(`Seite ${an ? '+' : '-'}${ids}${vor ? ' zurück' : ''}`); hub.B.setze(ids, an); if (vor) hub.B.zurueck(vor); else { const neu = new Map(ids.map(c => [c, gilt(c)])); for (const [c, g] of neu) if (an) { if (!g) tipp.set(c, soll[h].has(c)); soll[h].set(c, true); } else if (g) { if (tipp.get(c) === false && !kennt.has(c)) soll[h].delete(c); else soll[h].set(c, false); tipp.delete(c); } } stand = M.get(O); }
      else if (was < 5) { log.push(`Simulator ${an ? '+' : '-'}${ids}`); const L = sim.B.fuer(A, pr), o = S.mine.own, c = new Set(o.chars), f = new Set(o.off); ids.forEach(x => { (an ? c : f).add(x); (an ? f : c).delete(x); }); o.chars = [...c]; o.off = [...f]; if (L) sim.B.sage(an ? ids : [], an ? [] : ids); sichere(); if (!cur().com) ids.forEach(x => soll[A.cur].set(x, an)); }
      else if (was === 5) { log.push('eingestellt ' + ids[0]); S.mine.roster[ids[0]] = { id: ids[0] }; sichere(); if (!cur().com) da[A.cur].add(ids[0]); }
      else if (was === 6 && A.list.length < 4) { const com = !zuf(3), id = (com ? 'c' : 'a') + ++n; log.push(com ? 'fremdes Konto offen' : 'neuer Account ' + id); const h = sim.B.wem(A, pr); if (h) sim.B.stempel(h.id, A.list); A.data[id] = profil([], com ? [70, 71] : [], []); A.list.push(com ? { id, com: { prev: eigen() } } : { id, name: id }); if (!com) { soll[id] = new Map(); da[id] = new Set(); } wechsle(id); }
      else if (was === 7) { const z = A.list.filter(a => a.id !== A.cur); if (z.length) { const id = z[zuf(z.length)].id; log.push('wechseln ' + id); wechsle(id); } }
      else if (was === 8) { const z = A.list.filter(a => a.id !== A.cur && (a.com || A.list.filter(x => !x.com).length > 1)); if (z.length) { const id = z[zuf(z.length)].id; log.push('löschen ' + id); const h = sim.B.wem(A, pr); A.list = A.list.filter(a => a.id !== id); delete A.data[id]; if (h && h.id === id) sim.B.nimm(A, pr); sichere(); } }
      if (M.get(O) !== stand) { stand = M.get(O); hub.hoert.forEach(f => f({ key: O })); tipp.clear(); }
      const auf = eigen(), s1 = hub.alle(), z1 = zaehlt(auf), s2 = cur().com ? z1 : l(sim.B.zaehlt(S.mine, sim.B.fuer(A, pr))); w = hub.B.wessen();
      if (s1 !== z1 || s2 !== z1 || (w && w.frage)) { falsch.push(`Lauf ${lauf}: Seite ${s1} · Simulator ${s2} · soll ${z1}${w && w.frage ? ' · fragt' : ''}\n         ${log.join(' → ')}`); break; } } }
  ok(!falsch.length, `${schritte} zufällige Schritte in 400 Läufen: Seite und Simulator sagen immer dasselbe, nämlich die letzte Wahl${falsch.length ? '\n         ' + falsch[0] : ''}`); }

// 7) Beim Teilen gehen die Karten aus „Meine Karten“ mit, und wer etwas abgewählt hat, bei dem fehlt es auch dort
{ const { B } = seite({}), p = profil([3, 4], [2, 4], []); delete p.own.mems; B.backe(p, { chars: [1], off: [4] }); ok(p.own.chars.join() === '1,2' && p.own.off.join() === '4' && !('mems' in p.own), 'die Liste steht danach im Profil, und fehlende Memorys gelten nicht als „keine“'); const q = { roster: {} }; B.backe(q, { chars: [1], off: [] }); ok(q.own.chars.join() === '1', 'auch ohne Angaben im Profil'); }

// 8) Global oder Japan
for (const [sp, soll, was] of [[{}, 'gl', 'ohne Angabe Global'], [{ 'hfh-cc-sim-v1:gameVer': 'jp' }, 'jp', 'wie im Simulator'], [{ 'hfh-cc-sim-v1:gameVer': 'jp', 'hfhme:prefs': { reg: 'gl', nr: true } }, 'jp', 'ein altes „Global“, das nur nebenbei gespeichert wurde, zählt nicht'],
  [{ 'hfh-cc-sim-v1:gameVer': 'jp', 'hfhme:prefs': { reg: 'gl', regT: 5 } }, 'gl', 'ein gewähltes „Global“ schon'], [{ 'hfh-cc-sim-v1:gameVer': 'jp', 'hfh:konto:res': { t: 9, acc: 'gl:1' } }, 'gl', 'ein Login weiß es besser als der Simulator'], [{ 'hfh-cc-sim-v1:gameVer': 'jp', 'hfh:konto:res': { t: 9, acc: '@datei' } }, 'jp', 'ein Login ohne Server nicht'], [{ 'hfh-cc-sim-v1:gameVer': 'gl', 'hfhme:prefs': { reg: 'jp' } }, 'jp', 'Japan hat immer jemand selbst gewählt']]) { const x = seite(Object.assign({}, sp, sp['hfh-cc-sim-v1:gameVer'] ? { 'hfh-cc-sim-v1:gameVer': JSON.stringify(sp['hfh-cc-sim-v1:gameVer']) } : {})); ok(x.B.region() === soll, `${was}: ${x.B.region()}`); }

{ const zwei = (g1, own, mehr) => seite(Object.assign({ [O]: own, [P]: { mine: profil([], [1], []) }, [K]: { cur: 'a1', list: [{ id: 'a1', game: g1 }, { id: 'a2', game: { key: 'jp:7', capT: 900 } }], data: { a2: profil([], [2], []) } }, 'hfh:konto:res': { t: 900, acc: 'jp:7' } }, mehr)).B.region(), G = { key: 'gl:1', capT: 100 };
  ok(zwei(G, { chars: [1], acc: 'a1' }) === 'gl' && zwei(G, { chars: [2], acc: 'a2' }) === 'jp', 'zwei Spielkonten: Es zählt der Server von dem, dessen Karten hier stehen, nicht der letzte Login'); ok(zwei(undefined, { chars: [1], acc: 'a1' }) === 'jp', 'kennt niemand sein Spielkonto, der letzte Login');
  const p = (t, own) => zwei(G, own, { 'hfhme:prefs': { reg: 'jp', regT: t } }); ok(p(500, { chars: [1], acc: 'a1' }) === 'jp' && p(500, { chars: [1], acc: 'a1', accT: 600 }) === 'gl' && p(50, { chars: [1], acc: 'a1' }) === 'gl', 'der selbst gewählte Server gilt, bis man danach den Account wechselt oder sich einloggt'); }

// 9) Alle Seiten laden dieselbe Fassung der gemeinsamen Dateien: sonst rechnet eine mit alten Zahlen aus dem Zwischenspeicher
{ const lies = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), wo = ['me/index.html', 'scan/index.html', 'wiki/index.html', 'wiki/lib/start.js', 'scan/app.js', 'index.html', 'cc/index.html', 'cc/scantake.js'], fund = {};
  for (const f of wo) for (const m of lies(f).matchAll(/(?:\.\.\/|\/)?((?:me|wiki\/lib|lib)\/(?:besitz|sparen|data)\.js|(?:data|sparen)\.js)\?v=(\d+)/g)) { const n = path.posix.normalize(m[1].startsWith('me/') || m[1].startsWith('wiki/') ? m[1] : path.posix.join(path.posix.dirname(f), m[1])); (fund[n] = fund[n] || {})[m[2]] = [...((fund[n] || {})[m[2]] || []), f]; }
  for (const n of ['me/data.js', 'me/sparen.js', 'wiki/lib/besitz.js']) ok(fund[n] && Object.keys(fund[n]).length === 1, `${n}: überall ?v=${Object.keys(fund[n] || {}).join(' und ?v=')} (${Object.values(fund[n] || {}).flat().join(', ')})`); }

console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
