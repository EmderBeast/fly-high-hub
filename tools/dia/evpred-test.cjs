/* Event-Liste in Tabellenzeit (wiki/lib/evlist.js) und die Prognosen für die Rechner (wiki/lib/evpred.js), ohne Browser und ohne Netz.
   node tools/dia/evpred-test.cjs
   - evpred.js passt noch zu events.js, events-old.js, release.js und den Regeln in evlist.js
   - die gekürzten Events bringen genau die Gutschriften der ganzen Events
   - die Liste hängt nicht an der Zeitzone, und Prognosen stehen zu den Uhrzeiten der Tabellen (06:00 bis 05:59) */
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert"), { execFileSync } = require("child_process");
const P = require("./evpred.cjs"), D = require("../../wiki/lib/diacore.js"), R = global.HFH_REL;
const hash = (x) => require("crypto").createHash("sha1").update(JSON.stringify(x)).digest("hex");
if (process.argv[2] === "hash") { const L = P.lists(); process.stdout.write(hash([L.list("gl", true), L.list("jp", false), P.build()])); process.exit(0); }
// Liegt an neuen Daten, nicht am Code: gemeldet, aber kein Fehler (in GitHub als gelber Hinweis am Pull Request)
const hint = (t) => console.log((process.env.GITHUB_ACTIONS ? "::warning::" : "HINWEIS ") + t);
let n = 0; const ok = (t) => { n++; console.log("ok   " + t); };

const all = P.lists(), gl = all.list("gl", true), full = P.full(), day = (s, k) => s.slice(0, 10) + "T" + k;
for (const reg of ["gl", "jp"]) for (const e of all.list(reg, true)) assert(/^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(e.s) && /^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(e.e) && e.s <= e.e, `${reg} ${e.k} ${e.s} bis ${e.e}`);
for (const e of gl.filter((x) => x.pred && !x.upd)) { assert.strictEqual(e.s, day(e.s, "06:00"), e.k); assert(e.e === e.s || e.e === day(e.e, "05:59") || e.e >= "2040", `${e.k} ${e.e}`); if (e.draw) assert(e.draw > e.s && e.draw < e.e, `Ziehung ${e.draw}`); }
ok(`${gl.length} Events für Global, ${gl.filter((e) => e.pred).length} davon Prognosen, Zeiten wie in den Tabellen`);

for (const tz of ["America/Los_Angeles", "Asia/Tokyo", "Pacific/Auckland"]) assert.strictEqual(execFileSync(process.execPath, [__filename, "hash"], { env: Object.assign({}, process.env, { TZ: tz }) }).toString(), hash([gl, all.list("jp", false), P.build()]), tz);
ok("gleiche Liste in jeder Zeitzone");

for (const e of full) { const t = P.trim(e); assert.strictEqual(D.evKey(t), D.evKey(e));
  for (const o of [{}, { rank: 1 }, { rank: 30 }, { rank: 250 }, { rank: 5000 }, { noShop: 1 }]) assert.deepStrictEqual(D.credits(t, o), D.credits(e, o), D.evKey(e)); }
ok(`${full.length} Prognosen mit Diamanten oder Tickets, gekürzt gleich viel wert`);

// Eine Prognose verspricht nie mehr als Global bisher gegeben hat (31.12.: Japans Belohnungen standen drin, der Rechner zeigte zu viel)
const dia = (e) => D.credits(e).reduce((a, c) => a + c.dia, 0), echt = gl.filter((e) => e.k === "sp" && !e.pred && D.credits(e).length).pop();
for (const e of full.filter((x) => x.k === "sp")) assert.strictEqual(dia(e), dia(echt), `SP-Event ${e.s}`);
assert(!full.some((e) => e.k === "fest" && dia(e)), "Fest-Prognose mit Diamanten, das gab es in Global noch nie");
ok(`SP-Prognosen wie das letzte Global-SP-Event (${dia(echt)} Diamanten), Feste ohne Diamanten`);

// Jede SP-Karte, die Global noch fehlt, hat ihr SP-Event am Tag ihres erwarteten Banners (Abstand Japan -> Global)
const est = R.chars.filter((c) => c.r === "SP" && !c.gl && c.jp), sp = new Map(full.filter((e) => e.k === "sp").map((e) => [e.char, e.s.slice(0, 10)]));
assert.strictEqual(all.LAG, D.lag(R.chars), "Abstand anders als im Rechenkern");
const known = est.filter((c) => sp.has(c.id)), off = known.filter((c) => sp.get(c.id) !== D.iso(D.dn(c.jp) + all.LAG)).map((c) => c.id);
assert(off.length * 4 <= known.length, "SP-Events nicht am Tag des erwarteten Banners: " + off); if (off.length) hint("SP-Event und erwartetes Banner an verschiedenen Tagen: " + off);
ok(`SP-Events von ${known.length} erwarteten Karten, ${all.LAG} Tage nach Japan`);

// Auf main baut .github/workflows/discord.yml die Datei nach jedem Push neu. Darum ist eine alte Fassung nur auf dem eigenen Rechner ein Fehler
const now = fs.readFileSync(P.OUT, "utf8").replace(/\r/g, ""), same = now === P.build(), old = "wiki/lib/evpred.js passt nicht mehr zu den Daten: node tools/dia/evpred.cjs";
if (same) ok("evpred.js ist aktuell"); else { assert(process.env.GITHUB_ACTIONS, old); hint(old); }
assert(Buffer.byteLength(now) < 100 * 1024, "evpred.js ist über 100 KB");
console.log(`Prognosen: ${n} Prüfungen grün`);
