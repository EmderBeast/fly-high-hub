#!/usr/bin/env node
/* Welche Karten hast du? (wiki/lib/besitz.js, 24.12.2026)   node tools/me/besitz-test.cjs [hub-root]   (ohne Browser, unter 1 s)
   Geprüft wird die eine Antwort, die alle Seiten des Hubs benutzen:
   - markiert zählt, abgewählt zählt nicht, auch wenn der CC-Simulator die Karte noch hat. Die spätere Wahl gilt
   - ein Fehltipp (antippen und gleich wieder weg) und „Rückgängig“ lassen alles, wie es davor war: Bis dahin war die Karte danach auch im Simulator weg
   - ist im Simulator das geteilte Konto von jemand anderem offen, zählen trotzdem deine Karten
   - mehrere Accounts: Die Seite nennt den, dessen Karten zählen
   - Global oder Japan: die eigene Wahl vor der des Simulators
   Im Browser, mit dem Simulator zusammen: tools/cc/eine-liste-test.cjs */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), CODE = fs.readFileSync(path.join(ROOT, 'wiki', 'lib', 'besitz.js'), 'utf8');
let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); }, l = s => [...s].sort((a, b) => a - b).join();
const P = 'hfh-cc-sim-v1:profiles', K = 'hfh-cc-sim-v1:accounts', profil = (roster, chars, off) => ({ roster: Object.fromEntries(roster.map(id => [id, { id }])), teams: [], own: { chars, mems: {}, off } });
// Eine Seite mit diesem Speicher: die Datei selbst, dazu lies/schreib und das Ereignis aus einem anderen Fenster
function seite(sp) {
  const M = new Map(Object.entries(sp).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])), hoert = [], w = {};
  const localStorage = { getItem: k => M.has(k) ? M.get(k) : null, setItem: (k, v) => { M.set(k, String(v)); }, removeItem: k => { M.delete(k); } };
  new Function('window', 'localStorage', 'addEventListener', CODE)(w, localStorage, (t, f) => { if (t === 'storage') hoert.push(f); });
  return { B: w.HFHBesitz, own: () => JSON.parse(M.get('hfh:own') || 'null'), setz: (k, v) => M.set(k, JSON.stringify(v)), fremd: (k, v) => { M.set(k, JSON.stringify(v)); hoert.forEach(f => f({ key: k })); } };
}

// 1) Was zählt
{ const { B } = seite({ 'hfh:own': { v: 1, t: 1, chars: [1, 2], off: [3] }, [P]: { mine: profil([3, 4, 5], [2, 6], [5]) } }), L = B.liste();
  ok(l(L.alle) === '1,2,4,6' && l(L.mine) === '1,2' && l(L.cc) === '2,4,6' && l(L.off) === '3', 'es zählt, was markiert ist oder im Simulator steht, aber nichts, was hier (3) oder dort (5) abgewählt ist: ' + l(L.alle)); }
{ const spiel = rar => { const p = profil([3, 4], [1], []); p.own.game = 5; p.own.gameRar = rar; return l(seite({ [P]: { mine: p } }).B.liste().alle); }, ganz = spiel(['SP', 'UR', 'SSR', 'SR', 'R', 'N']), teil = spiel(['SP', 'UR']);
  ok(ganz === '1' && teil === '1,3,4', `ein ganzes Konto aus dem Spiel: Nur eingestellt zählt nicht (${ganz}); nach einem Scan von nur SP und UR schon (${teil})`); }
{ const { B } = seite({}); ok(!B.liste().alle.size && B.region() === 'gl' && B.wessen() === null, 'ganz neuer Besucher: keine Karte, Global, kein Account'); }
{ let gut = 1; for (const x of ['', 'null', '[]', '"x"', '{"chars":5,"off":7}', '{"chars":["7","x",null,7]}', '{kaputt']) for (const y of ['', 'null', '{"mine":null}', '{"mine":{"roster":null,"own":{"chars":"a","off":3}}}', '{"mine":{"roster":{"9":{}}}}']) try { const { B } = seite({ 'hfh:own': x, [P]: y, [K]: x }); const n = B.liste().alle.size; if (n !== (/7,/.test(x) || /"7"/.test(x) ? 1 : 0) + (/"9"/.test(y) ? 1 : 0)) { gut = 0; console.log('       ', JSON.stringify([x, y]), n); } B.setze([4], true); if (!B.liste().alle.has(4)) gut = 0; } catch (e) { gut = 0; console.log('       ', JSON.stringify([x, y]), e.message); }
  ok(gut, 'ein kaputter Speicher hält keine Seite an, und danach lässt sich wieder markieren'); }

// 2) Markieren und abwählen, die spätere Wahl gilt
{ const s = seite({ 'hfh:own': { v: 1, t: 1, chars: [1], off: [3], acc: 'a7', neu: 'bleibt' }, [P]: { mine: profil([3, 4], [4], []) } }), { B } = s;
  B.setze([3], true); ok(l(B.liste().alle) === '1,3,4' && !s.own().off.length, 'eine abgewählte Karte zählt wieder, sobald sie jemand antippt'); ok(s.own().acc === 'a7' && s.own().neu === 'bleibt' && s.own().v === 1 && s.own().t > 1, 'was sonst noch in der Liste steht, bleibt stehen');
  B.setze([1], false); B.setze([4], false); ok(l(B.liste().alle) === '3' && l(s.own().off) === '1,4', 'abwählen geht auch bei einer Karte, die nur der Simulator kennt (4)');
  B.setze([8, 9], true); B.setze([8, 9, 3], false); ok(l(B.liste().alle) === '' && l(s.own().chars) === '', 'mehrere auf einmal'); }

// 3) Ein Fehltipp kostet nichts
{ const start = { 'hfh:own': { v: 1, t: 1, chars: [1], off: [3] }, [P]: { mine: profil([3, 4], [], []) } }, s = seite(start), { B } = s, vor = [l(B.liste().alle), l(B.liste().off)];
  for (const id of [2, 3, 4]) { B.setze([id], true); B.setze([id], false); } const nach = [l(B.liste().alle), l(B.liste().off)]; ok(nach.join('|') === vor.join('|'), `angetippt und gleich wieder weg: alles wie davor, auch die Karte, die nur der Simulator kennt (${nach.join('|')})`);
  B.setze([1], false); ok(l(s.own().off) === '1,3', 'eine Karte, die schon markiert war, ist nach dem Abwählen wirklich weg');
  B.setze([2], true); s.setz(P, { mine: profil([3, 4], [2], []) }); B.setze([2], false); ok(!B.liste().alle.has(2), 'hat der Simulator die neue Karte inzwischen übernommen, zählt sie nach dem Abwählen auch dort nicht mehr');
  const z = seite(start); z.B.setze([7], true); z.fremd('hfh:own', { v: 1, t: 5, chars: [1, 7], off: [] }); z.B.setze([7], false); ok(l(z.own().off) === '7', 'was ein anderes Fenster gespeichert hat, ist kein Fehltipp von hier'); }

// 4) Rückgängig
{ const s = seite({ 'hfh:own': { v: 1, t: 1, chars: [1, 2], off: [3] }, [P]: { mine: profil([3, 4], [], []) } }), { B } = s, vor = B.merke(); B.setze([1, 2], false); ok(l(B.liste().alle) === '4', 'alles abgewählt'); B.zurueck(vor); ok(l(B.liste().alle) === '1,2,4' && l(s.own().off) === '3', '„Rückgängig“ holt jede Karte zurück, und keine bleibt als abgewählt stehen');
  const v2 = B.merke(); B.setze([5, 6], true); s.setz(P, { mine: profil([3, 4, 5, 6], [5, 6], []) }); B.zurueck(v2); ok(l(B.liste().alle) === '1,2,4', 'auch dann, wenn der Simulator die Karten inzwischen übernommen hat'); }

// 5) Accounts im Simulator
{ const ich = profil([], [1, 2], []), zwei = profil([], [5], []), wer = profil([], [100, 101, 102], []), acc = (cur, data, com) => ({ cur, list: [{ id: 'a1', name: '' }, { id: 'a2', name: 'Zweitkonto' }].concat(com ? [{ id: 'c9', name: '🤝 Jemand', com: { post: 9, prev: com } }] : []), data });
  let s = seite({ [P]: { mine: wer }, [K]: acc('c9', { a1: ich, a2: zwei }, 'a1') }); ok(l(s.B.liste().alle) === '1,2', 'ist das geteilte Konto von jemand anderem offen, zählen deine Karten, nicht seine: ' + l(s.B.liste().alle)); ok(s.B.konto().own.chars.join() === '1,2', 'auch Level und Memorys kommen dann aus deinem Account');
  s.B.setze([3], true); ok(s.own().acc === 'a1' && s.B.wessen().name === '', 'eine neue Liste gehört zu deinem Account, nicht zu dem geteilten');
  s = seite({ [P]: { mine: wer }, [K]: acc('c9', { a1: ich, a2: zwei }, 'weg') }); ok(l(s.B.liste().alle) === '1,2', 'gibt es den Account nicht mehr, von dem aus es geöffnet wurde, zählt der erste eigene');
  s = seite({ [P]: { mine: zwei }, [K]: acc('a2', { a1: ich }) }); ok(l(s.B.liste().alle) === '5' && s.B.wessen().name === 'Zweitkonto', 'zwei Accounts: es zählt der offene, und die Seite nennt ihn'); s.B.setze([6], true); ok(s.own().acc === 'a2', 'eine neue Liste merkt sich, zu wem sie gehört');
  s = seite({ 'hfh:own': { v: 1, t: 1, chars: [1] }, [P]: { mine: zwei }, [K]: acc('a2', { a1: ich }) }); ok(s.B.wessen() === null, 'eine alte Liste ohne Account: keine falsche Angabe');
  s = seite({ [P]: { mine: ich }, [K]: { cur: 'a1', list: [{ id: 'a1', name: 'Haupt' }], data: {} } }); ok(s.B.wessen() === null, 'ein einziger Account braucht keinen Namen'); }

// 6) Global oder Japan
for (const [sp, soll, was] of [[{}, 'gl', 'ohne Angabe Global'], [{ 'hfh-cc-sim-v1:gameVer': 'jp' }, 'jp', 'wie im Simulator'], [{ 'hfh-cc-sim-v1:gameVer': 'jp', 'hfhme:prefs': { reg: 'gl', nr: true } }, 'jp', 'ein altes „Global“, das nur nebenbei gespeichert wurde, zählt nicht'],
  [{ 'hfh-cc-sim-v1:gameVer': 'jp', 'hfhme:prefs': { reg: 'gl', regOk: 1 } }, 'gl', 'ein gewähltes „Global“ schon'], [{ 'hfh-cc-sim-v1:gameVer': 'gl', 'hfhme:prefs': { reg: 'jp' } }, 'jp', 'Japan hat immer jemand selbst gewählt']]) { const x = seite(Object.assign({}, sp, sp['hfh-cc-sim-v1:gameVer'] ? { 'hfh-cc-sim-v1:gameVer': JSON.stringify(sp['hfh-cc-sim-v1:gameVer']) } : {})); ok(x.B.region() === soll, `${was}: ${x.B.region()}`); }

// 7) Alle Seiten laden dieselbe Fassung der gemeinsamen Dateien: sonst rechnet eine mit alten Zahlen aus dem Zwischenspeicher
{ const lies = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), wo = ['me/index.html', 'scan/index.html', 'wiki/index.html', 'wiki/lib/start.js', 'scan/app.js', 'index.html'], fund = {};
  for (const f of wo) for (const m of lies(f).matchAll(/(?:\.\.\/|\/)?((?:me|wiki\/lib|lib)\/(?:besitz|sparen|data)\.js|(?:data|sparen)\.js)\?v=(\d+)/g)) { const n = path.posix.normalize(m[1].startsWith('me/') || m[1].startsWith('wiki/') ? m[1] : path.posix.join(path.posix.dirname(f), m[1])); (fund[n] = fund[n] || {})[m[2]] = [...((fund[n] || {})[m[2]] || []), f]; }
  for (const n of ['me/data.js', 'me/sparen.js', 'wiki/lib/besitz.js']) ok(fund[n] && Object.keys(fund[n]).length === 1, `${n}: überall ?v=${Object.keys(fund[n] || {}).join(' und ?v=')} (${Object.values(fund[n] || {}).flat().join(', ')})`); }

console.log(bad ? `${bad} Fehler` : 'Alles ok'); process.exit(bad ? 1 : 0);
