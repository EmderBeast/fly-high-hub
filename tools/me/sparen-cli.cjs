#!/usr/bin/env node
// Sparplan ohne Browser (HFH Client, Discord-Bot, 15.12.2026): rechnet "Worauf sparen?" direkt aus einem Konto-Mitschnitt.
// Aufruf: node sparen-cli.cjs <konto.json> [--data me/data.js] [--capmap scan/data/capmap.json] [--reg gl|jp] [--lang de|en]
//                            [--perday N] [--goal mean|p90|cap] [--peak-early id,id] [--opp-meta p=3,q=5,b=1,r=2] [--json]
//   konto.json  = Login-Mitschnitt {hfhcap:1, t, msgs:{"0901":b64,...}} (Client-Upload, App, konto_export.py) – braucht 0901, für
//                 Aufstellungen 0B01, für Geld 0407/0801/0F01, für Pässe 2001 (Monthly 90/Tag, Premium 100/Tag, in Japan beide 160/Tag, bis zu ihrem Ende)
//                 t = Zeit des Logins in Millisekunden: Was seitdem dazukam, zählt mit
//                 stock = {start, dia:[…], sp:[…]}: Diamanten und SP-Tickets an jedem Spieltag ab start (Tage seit 1970), wenn der Aufrufer sie schon
//                 kennt (HFH Client: Rechner und Pull-Planer). Geht vor, die Pässe sind darin enthalten
//   --perday     = feste Zahl Diamanten am Tag, SP-Tickets mit 150 je Ticket eingerechnet (damit rechnet auch Japan zum Preis von Global). Ohne sie und ohne stock: die Einnahmen eines aktiven
//                 Spielers mit Events und Tickets (D.inc in me/data.js)
//   --opp-meta   = Gegner-Specialties aus den Peak-Lobby-/Match-Mitschnitten des Clients (Anzahl je Power/Quick/Block/Receive);
//                  ohne: Verteilung der Peak-Meta-Teams
//   --peak-early = Peak-Starter, die der Client in gespielten Peak-Matches früh auswechseln sah (Starter-Trick, statt Vermutung)
// Ausgabe: Text (Sprache --lang) oder mit --json {text, plan} – plan = Ergebnis von HFHSave.plan (siehe me/sparen.js).
// Dateien me/data.js, me/sparen.js, scan/konto.js, scan/data/capmap.json neben diesem Skript im Hub-Repo oder per Pfad.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const a = process.argv.slice(2), opt = k => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : null; };
const VAL = new Set(['--data', '--capmap', '--reg', '--lang', '--perday', '--goal', '--peak-early', '--opp-meta']);
const file = a.find((x, i) => !x.startsWith('--') && !(i > 0 && VAL.has(a[i - 1])));
if (!file) { console.error('Aufruf: node sparen-cli.cjs <konto.json> [--lang de] [--json]'); process.exit(2); }
const rd = p => fs.readFileSync(p, 'utf8');
const pick = (o, d) => opt(o) || path.join(ROOT, d);
const win = {}; win.window = win; vm.runInNewContext(rd(pick('data', 'me/data.js')), win);
const D = win.HFHME;
const S = require(path.join(ROOT, 'me', 'sparen.js'));
const K = require(path.join(ROOT, 'scan', 'konto.js'));
const map = JSON.parse(rd(pick('capmap', 'scan/data/capmap.json')));
const cap = JSON.parse(rd(file));
const { scan } = K.toScan(cap, map);
const acc = { players: scan.players, formations: K.formations(cap), res: scan.res || {} };
const inp = S.fromAccount(acc);
const reg = opt('reg') || (cap.meta && /jp/i.test(cap.meta.region || '') ? 'jp' : 'gl');
// Pässe (0x2001): Monthly Pass 90, Premium Monthly Pass 100 Diamanten pro Tag bis zu ihrem letzten Tag (wie der Discord-Bot), in Japan beide 160 (PASS in wiki/lib/diacore.js)
const passes = [];
try {
  const msgs = {}; for (const [k, v] of Object.entries(cap.msgs || {})) msgs[k.replace(/^0x/i, '').toUpperCase().padStart(4, '0')] = v;
  if (msgs['2001']) {
    const P = K.parse, b = Buffer.from(msgs['2001'], 'base64'), body = b.length && b[0] === 0 ? b.subarray(1) : b;
    const sub = (f, n) => f.filter(y => y[0] === n && y[1] === 2).map(y => P(y[2])), num = (f, n) => { const x = f.find(y => y[0] === n && y[1] === 0); return x ? Number(x[2]) : 0; };
    const G = reg === 'jp' ? { 104011: 160, 104021: 160 } : { 104011: 90, 104021: 100 }, tag = s => S.day(new Date(s * 1000).toISOString().slice(0, 19), reg);
    for (const lim of sub(P(body), 3)) { const g = num(lim, 1), days = num(lim, 4), st = num(lim, 3); if (G[g] && days > 0) passes.push({ per: G[g], to: tag(st + days * 86400 - 1) }); }
  }
} catch (e) { /* ohne Pässe */ }
const early = opt('peak-early');
if (early && inp.peakF) inp.peakF = Object.assign({}, inp.peakF, { startOnly: early.split(',').map(Number).filter(Boolean) });
const om = opt('opp-meta');
if (om) { inp.oppMeta = { p: 0, q: 0, b: 0, r: 0 }; om.split(',').forEach(x => { const [k, v] = x.split('='); const kk = String(k).trim().toLowerCase()[0]; if (kk in inp.oppMeta) inp.oppMeta[kk] = +v || 0; }); }
const reihe = a => Array.isArray(a) && a.length && a.every(x => typeof x === 'number' && isFinite(x)) ? a : null, st = cap.stock || {}, stock = Number.isInteger(st.start) && reihe(st.dia) ? { start: st.start, dia: st.dia, sp: reihe(st.sp) } : undefined;
const R = S.plan(D, Object.assign({ reg, goal: opt('goal') || 'p90', at: +cap.t || undefined, stock, passes: stock ? [] : passes, perDay: stock || opt('perday') == null ? undefined : +opt('perday') }, inp));
const text = S.text(D, R, opt('lang') === 'de' ? 'de' : 'en');
if (a.includes('--json')) process.stdout.write(JSON.stringify({ text, plan: R, link: 'https://fly-high-hub.pages.dev/me/save/' }));
else console.log(text);
