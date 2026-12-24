// Zwischenspeicher der Dienste (chat-api/memo.js). Aufruf: node tools/client/memo-test.mjs
import { memo, forget } from "../../chat-api/memo.js";
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const real = Date.now, log = console.log; let now = 1e12; Date.now = () => now;
const db = {}, db2 = {}, wait = ms => new Promise(r => setTimeout(r, ms)), req = (tag, h = "if-none-match") => new Request("https://x/", { headers: tag ? { [h]: tag } : {} });
let runs = 0; const M = memo(20e3, 3), make = async () => ({ n: ++runs });

ok((await M.get(db, "a", make)).n === 1 && (now += 19e3, (await M.get(db, "a", make)).n === 1), "innerhalb der Zeit wird nicht neu gerechnet");
now += 1e3; ok((await M.get(db, "a", make)).n === 2, "danach schon");
ok((await M.get(db, "b", make)).n === 3 && (await M.get(db, "a", make)).n === 2, "jeder Abruf für sich");
ok((await M.get(db2, "a", make)).n === 4, "eine andere Datenbank bekommt nie den Stand der ersten");
M.drop("a"); ok((await M.get(db, "a", make)).n === 5, "drop: nach einer eigenen Änderung gleich neu");
for (const k of ["c", "d"]) await M.get(db, k, make); const vor = runs; await M.get(db, "b", make); ok(runs === vor + 1, "höchstens drei Einträge, der älteste ist raus");
forget(); const n0 = runs; await M.get(db, "d", make); ok(runs === n0 + 1, "forget leert alle");

// abgelaufen: einer rechnet, die anderen warten nicht
{ let gate; const slow = () => new Promise(r => { gate = () => r({ n: "neu" }); });
  forget(); await M.get(db, "x", async () => ({ n: "alt" })); now += 25e3;
  const first = M.get(db, "x", slow); await wait(1);
  const others = await Promise.all([1, 2, 3].map(() => Promise.race([M.get(db, "x", slow), wait(50).then(() => "hängt")])));
  ok(others.every(o => o.n === "alt"), "abgelaufen: während einer rechnet, bekommen die anderen den letzten Stand");
  // der erste wird nie fertig (Anfrage abgebrochen): nach fünf Sekunden rechnet der nächste
  now += 6e3; const again = await Promise.race([M.get(db, "x", async () => ({ n: "vom nächsten" })), wait(50).then(() => "hängt")]);
  ok(again.n === "vom nächsten", "wird der erste nie fertig, rechnet nach fünf Sekunden der nächste"); gate(); await first; }
{ let gate; forget(); const slow = M.get(db, "w", () => new Promise(r => { gate = () => r({ n: "vorher gelesen" }); })); await wait(1); M.drop("w"); gate();
  ok((await slow).n === "vorher gelesen" && (await M.get(db, "w", async () => ({ n: "nachher" }))).n === "nachher", "während des Rechnens geändert: das alte Ergebnis wird nicht gemerkt"); }
// Ausfall
{ console.log = () => {}; const bad = async () => { throw new Error("weg"); };
  forget(); const kalt = await M.get(db, "y", bad).then(() => "", e => e.message); await M.get(db, "y", async () => ({ n: 7 })); now += 60e3; const warm = await M.get(db, "y", bad); now += 600e3; const spaet = await M.get(db, "y", bad).then(() => "", e => e.message);
  console.log = log; ok(kalt === "weg" && warm.n === 7 && spaet === "weg", "Datenbank weg: der letzte Stand gilt bis zu zehn Minuten weiter, danach und ohne Stand kommt der Fehler"); }
// ETag
{ forget(); const a = await M.reply(req(), db, "z", async () => ({ x: "ä" })), tag = a.headers.get("etag"); ok(a.status === 200 && (await a.json()).x === "ä" && /charset=utf-8/.test(a.headers.get("content-type")) && /^"[0-9a-f]{20}"$/.test(tag), "Antwort mit ETag");
  const b = await M.reply(req(tag), db, "z", make), c = await M.reply(req("W/" + tag), db, "z", make); ok(b.status === 304 && c.status === 304 && (await b.text()) === "" && b.headers.get("etag") === tag, "unverändert: 304 ohne Inhalt, auch mit schwachem ETag");
  now += 30e3; ok((await M.reply(req(tag), db, "z", async () => ({ x: "ä" }))).status === 304 && (now += 30e3, (await M.reply(req(tag), db, "z", async () => ({ x: "ö" }))).status === 200), "neu gerechnet: gleicher Inhalt bleibt 304, anderer kommt ganz");
  ok((await M.reply(req(), db, "z", make, "public, max-age=60")).headers.get("cache-control") === "public, max-age=60", "eigene Angabe für den Browser"); }
Date.now = real; console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
