// Test für das Konto-Fenster (hub/account.js) im Browser: „Meine Daten herunterladen“ ist ein Knopf und eine vollständige Datei, und
// „Konto löschen“ sagt ehrlich, was passiert ist. Die Dienste laufen echt (functions/api auf node:sqlite), die Seite ist eine leere Hülle
// mit hub/account.js. Aufruf: node --no-warnings tools/acct/export-seite-test.mjs   (braucht playwright; SHOTS=Ordner für Bilder)
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { createRequire } from "node:module";
import { gzipSync, gunzipSync } from "node:zlib";
import { welt, plain, ruhig } from "./konto-daten.mjs";
const { chromium } = createRequire(import.meta.url)("playwright"), ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
globalThis.setTimeout = (uhr => (f, ms, ...a) => ms >= 20e3 ? 0 : uhr(f, ms, ...a))(globalThis.setTimeout);   // der zweite Durchgang nach dem Löschen gehört zu loeschen-test.mjs
const W = await welt(), { raw, n } = W; await W.leben(); const { A, B, Z, C } = W;
const item = raw.prepare(`INSERT INTO items (uid, k, v, rev, t) VALUES (?, ?, ?, 1, 1)`); for (let i = 0; i < 12; i++) item.run(A.uid, "hfh:groß" + i, i + "ü".repeat(99_000));   // so passt es nicht in eine Antwort
raw.prepare(`UPDATE com_posts SET snap = ? WHERE uid = ?`).run(gzipSync(Buffer.from(Array.from({ length: 700_000 }, (_, i) => i * 7919 % 251))), A.uid);

const SEITE = `<!doctype html><html lang="de"><meta charset="utf-8"><link rel="stylesheet" href="/hub/theme.css"><link rel="stylesheet" href="/hub/shell.css"><link rel="stylesheet" href="/hub/account.css"><body><header id="top"></header>
  <script>window.hfhHubLang = () => new URLSearchParams(location.search).get("l") || "de"</script><script src="/hub/android-sync.js"></script><script src="/hub/account.js"></script></body></html>`;
let stoer = null, log = [];   // stoer(Adresse, danach) = "aus" (503), "voll" (Tageslimit der Datenbank), "weg" (Verbindung bricht ab, danach: erst nach der Arbeit) oder nichts
const server = http.createServer(async (q, r) => {
  if (!q.url.startsWith("/api/")) { const p = q.url.split("?")[0]; if (p === "/") { r.writeHead(200, { "content-type": "text/html" }); return r.end(SEITE); }
    const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": { ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream" }); return fs.createReadStream(f).pipe(r); }
  const teile = []; for await (const c of q) teile.push(c);
  const wie = d => { const x = stoer?.(q.url, d); if (x === "weg") q.socket.destroy(); if (x === "aus") { r.writeHead(503); r.end("<h1>gerade nicht</h1>"); } if (x === "voll") { r.writeHead(503, { "content-type": "application/json" }); r.end('{"error":"db_limit","limit":"db"}'); } return x; };
  log.push(q.url); if (wie(false)) return;
  const x = await W.call(q.url, { who: [A, B, Z, C].find(p => (q.headers.cookie || "").includes(p.ses)), method: q.method, body: teile.length ? Buffer.concat(teile) : undefined }); if (wie(true)) return;
  r.writeHead(x.s, Object.fromEntries(x.h)); r.end(x.b);
});
await new Promise(k => server.listen(0, "127.0.0.1", k)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch(), errs = [];
async function fenster(who, l = "de", mehr = {}) {
  const c = await b.newContext({ viewport: { width: 900, height: 900 }, acceptDownloads: true, timezoneId: "Europe/Berlin", ...mehr }); await c.route(u => u.origin !== BASE, r => r.abort()); await c.addCookies([{ name: "hfh_s", value: who.ses, url: BASE }]);
  const p = await c.newPage(); p.on("pageerror", e => errs.push(e.message)); p.dateien = []; p.on("download", d => p.dateien.push(d));
  await p.goto(BASE + "/?l=" + l); await p.waitForSelector("#acctBtn:not(.login)"); await p.waitForFunction(() => JSON.parse(localStorage.getItem("hfh:acct") || "{}").t); await p.click("#acctBtn"); await p.waitForSelector("#acct .who"); return p;
}
const text = p => p.textContent("#acct .pbox"), sagt = (p, re) => p.waitForFunction(([s, f]) => new RegExp(s, f).test(document.querySelector("#acct .pbox").textContent), [re.source, re.flags], { timeout: 20000 }).then(() => true, async () => (console.log("       im Fenster: " + (await text(p)).slice(0, 300)), false));
const bild = (p, name) => process.env.SHOTS && p.screenshot({ path: path.join(process.env.SHOTS, name + ".png") });

// ---------- herunterladen ----------
const p = await fenster(A), knopf = '#acct [data-a="export"]'; await bild(p, "konto");
ok(/herunterladen/.test(await p.textContent(knopf, { timeout: 3000 }).catch(() => "")), "Knopf zum Herunterladen");
const wackelt = ["aus", "weg", "weg", "aus"]; stoer = u => /[?&](t=data|f=client_caps)/.test(u) && wackelt.pop();   // vier Aussetzer, dann geht es
log = []; await p.click(knopf); await p.click(knopf, { force: true, timeout: 500 }).catch(() => {});   // ungeduldig zweimal gedrückt
ok(await sagt(p, /\d+ von \d+/), "Fortschritt ist zu sehen"); ok(await sagt(p, /Fertig/), "fertig gemeldet"); await bild(p, "fertig"); stoer = null; await p.waitForTimeout(300);
const name = p.dateien[0]?.suggestedFilename(), datei = p.dateien[0] && await p.dateien[0].path(), roh = datei ? fs.readFileSync(datei, "utf8") : "{}"; let D = {}; try { D = JSON.parse(roh); } catch (e) { ok(false, "die Datei ist gültiges JSON: " + e.message); }
ok(p.dateien.length === 1 && /^fly-high-hub-account-\d{4}-\d\d-\d\d\.json$/.test(name), `eine Datei: ${name}, ${(roh.length / 1e6).toFixed(1)} MB aus ${log.filter(u => u.includes("export")).length} Anfragen, vier davon gestört`);
const alle = (await W.call("/api/acct/export", { who: A })).j;   // dieselben Tabellen in einer Antwort
ok(plain(ruhig(D.tables)) === plain(ruhig(alle.tables)) && plain(D.data) === plain(alle.data) && Object.keys(D.data).length === 14 && D.user.id === A.uid && D.format === alle.format && !("pages" in D), "alle Tabellen und Hub-Daten sind drin");
const F = Object.fromEntries((D.files || []).map(f => [f.name.split("/")[0], f])), bin = f => Buffer.from(String(f?.data).split(",")[1] || "", "base64"), bytes = q => Buffer.from(Object.values(W.one(q, A.uid))[0]);
ok(D.files?.length === 4 && F.client_caps?.data.hfhcap === 1 && F.backups.data.a === "alter Stand " + A.name, "Mitschnitt und Sicherung stehen als JSON drin");
ok(/^data:image\/png;base64,/.test(F.client_media?.data) && bin(F.client_media).equals(bytes(`SELECT p.data FROM client_media m JOIN client_media_parts p ON p.id = m.id WHERE m.uid = ?`)) && gunzipSync(bin(F.com_posts)).length === 700_000, "Bild und mitgeschicktes Konto Byte für Byte gleich");
await p.evaluate(() => localStorage.setItem("hfh:own", '{"chars":[]}')); await p.setInputFiles('#acct [data-a="import"]', datei || []); ok(await sagt(p, /14 Einträge aus der Datei/) && await p.evaluate(() => localStorage.getItem("hfh:own")) === '{"chars":[1]}', "„Aus Datei laden“ nimmt die Datei wieder an");

// ---------- ein Stück fehlt ----------
const zuvor = p.dateien.length; stoer = u => /[?&]f=client_media/.test(u) ? "aus" : ""; await p.click(knopf);
ok(await sagt(p, /keine Datei gespeichert/) && p.dateien.length === zuvor, "ein Stück lässt sich nicht laden: gemeldet, keine halbe Datei"); stoer = null;
stoer = u => /[?&]t=data/.test(u) ? "voll" : ""; log = []; await p.click(knopf);
ok(await sagt(p, /keine Datei gespeichert.*Tageslimit.*Ab 0?1:00/) && log.filter(u => /[?&]t=data/.test(u)).length === 1 && p.dateien.length === zuvor, "Tageslimit der Datenbank mittendrin: das Fenster sagt, ab wann es wieder geht, und fragt nicht weiter"); stoer = null;
stoer = (u, danach) => { if (!danach && /[?&]f=client_media/.test(u)) raw.exec(`DELETE FROM client_media WHERE uid = '${A.uid}'`); return ""; }; await p.click(knopf);
ok(await sagt(p, /Fertig/), "ein Bild wird gerade jetzt gelöscht: der Rest kommt trotzdem"); await p.waitForTimeout(300); stoer = null;
{ const f = p.dateien.at(-1), d = f && JSON.parse(fs.readFileSync(await f.path(), "utf8")), m = d?.files.find(x => /media/.test(x.name)); ok(p.dateien.length === zuvor + 1 && m?.gone === true && !m.data && d.files.filter(x => !x.data).length === 1, "und die Datei sagt, was fehlt"); }

W.raw.prepare(`INSERT INTO rate_limits (who, k, slot, n, ends) VALUES (?, 'export', ?, 200000, ?) ON CONFLICT DO UPDATE SET n = 200000`).run(A.uid, Math.floor(Date.now() / 864e5), Date.now() + 864e5); log = []; await p.click(knopf);
ok(await sagt(p, /keine Datei gespeichert.*ein paar Mal am Tag.*Ab 0?1:00/) && log.length === 1, "zu oft an einem Tag: das Fenster sagt, ab wann es wieder geht, und fragt nicht weiter"); raw.exec(`DELETE FROM rate_limits WHERE k LIKE 'export%'`);

// ---------- in der Android-App ----------
{ const q = await fenster(B, "de", { userAgent: "Mozilla/5.0 (Linux; Android 14; wv) Chrome/130 Mobile FlyHighHubApp/2.6.3" }); log = []; await q.click(knopf);
  ok(await sagt(q, /In der App .*Browser/) && !/Fertig/.test(await text(q)) && !log.some(u => u.includes("export")), "die App kann keine Dateien speichern: das Fenster sagt es und schickt in den Browser"); await bild(q, "app"); await q.context().close(); }

// ---------- löschen ----------
const loeschen = async p => { await p.click('#acct [data-a="del"]'); await bild(p, "frage"); await p.click('#acct [data-a="del2"]'); }, da = x => n("users", "id = ?", x.uid) === 1 && n("items", "uid = ?", x.uid) > 0;
raw.exec(`CREATE TRIGGER kaputt BEFORE DELETE ON com_posts BEGIN SELECT RAISE(ABORT, 'kaputt'); END`); await loeschen(p);
ok(await sagt(p, /noch alles da/) && da(A) && (await text(p)).includes(A.name) && await p.isVisible('#acct [data-a="del"]'), "Löschen scheitert: „noch alles da“, weiter angemeldet, der Knopf ist noch da"); await bild(p, "nicht-geloescht"); raw.exec(`DROP TRIGGER kaputt`);
stoer = u => /acct\/delete/.test(u) ? "voll" : ""; log = []; await loeschen(p); ok(await sagt(p, /noch alles da.*Tageslimit.*Ab 0?1:00/) && da(A) && log.length === 1, "Tageslimit beim Löschen: nichts ist weg, und da steht, ab wann es wieder geht"); stoer = null;
stoer = () => "weg"; await loeschen(p); ok(await sagt(p, /nicht geantwortet/) && da(A), "Server nicht erreichbar: das Fenster behauptet nichts"); stoer = null;
W.env.ACCT_OFF = "1"; await loeschen(p); ok(await sagt(p, /noch alles da/) && da(A), "Konten gerade abgeschaltet: Das ist eine klare Antwort, nichts ist weg"); delete W.env.ACCT_OFF;
stoer = (u, danach) => danach && /acct\/delete/.test(u) ? "weg" : ""; await loeschen(p);
ok(await sagt(p, /Bestätigung kam nicht an.*wahrscheinlich gelöscht/) && !da(A) && await p.isVisible("#acctBtn.login"), "gelöscht, nur die Antwort kam nicht an: das Fenster sieht nach und sagt, was es weiß"); await bild(p, "geloescht"); stoer = null;
ok(await p.evaluate(() => localStorage.getItem("hfh:own")) === '{"chars":[1]}', "in diesem Browser bleibt alles");
// Dauert es, darf ein zweiter Druck nicht dazu führen, dass am Ende dasteht: „nichts gelöscht“
{ const z = await fenster(Z); let los; const halt = new Promise(k => { los = k; }); await z.route("**/api/acct/delete", async r => { await halt; await r.continue(); }); log = []; await loeschen(z); ok(await sagt(z, /wird gelöscht/) && !await z.$('#acct [data-a^="del"]'), "während das Konto gelöscht wird, gibt es den Knopf nicht");
  los(); ok(await sagt(z, /Konto gelöscht/) && !da(Z) && log.filter(u => /delete/.test(u)).length === 1, "danach steht da, dass es gelöscht ist"); await z.context().close(); }
{ const c = await fenster(C); stoer = (u, danach) => danach && /acct\/delete/.test(u) ? "weg" : /acct\/me/.test(u) ? "aus" : ""; await loeschen(c); const erst = await sagt(c, /nicht geantwortet/) && !da(C); stoer = null; W.env.ACCT_OFF = "1"; await loeschen(c); const zu = await sagt(c, /nicht geantwortet/); delete W.env.ACCT_OFF; await loeschen(c);
  ok(zu, "Konten gerade abgeschaltet, und auf den Versuch davor kam keine Antwort: Das Fenster sagt nicht, es sei noch alles da");
  ok(erst && await sagt(c, /wahrscheinlich gelöscht/) && !/nichts gelöscht/.test(await text(c)) && await c.isVisible("#acctBtn.login"), "gelöscht, aber zweimal keine Antwort: Beim nächsten Versuch steht da nicht, es sei nichts gelöscht worden"); await c.context().close(); }
// Umgekehrt: Beim ersten Versuch kam nichts an, und danach hat man sich woanders abgemeldet. Dann ist noch alles da
{ const v = await fenster(B); stoer = () => "weg"; await loeschen(v); const erst = await sagt(v, /nicht geantwortet/); stoer = null; const ses = raw.prepare(`SELECT * FROM sessions WHERE uid = ?`).all(B.uid); raw.prepare(`DELETE FROM sessions WHERE uid = ?`).run(B.uid); await loeschen(v);
  ok(erst && await sagt(v, /nicht mehr angemeldet.*melde dich noch einmal an/) && !/Konto gelöscht/.test(await text(v)) && da(B), "nicht gelöscht und abgemeldet: Das Fenster behauptet nicht, das Konto sei weg"); await v.context().close();
  for (const s of ses) raw.prepare(`INSERT INTO sessions (${Object.keys(s).join(", ")}) VALUES (${Object.keys(s).map(() => "?").join(", ")})`).run(...Object.values(s)); }
const q = await fenster(B, "en"); ok(/Download my data/.test(await q.textContent(knopf)), "englisch");
raw.prepare(`DELETE FROM sessions WHERE uid = ?`).run(B.uid); await loeschen(q); ok(await sagt(q, /no longer logged in/) && da(B) && await q.isVisible("#acctBtn.login"), "Anmeldung abgelaufen: das Fenster sagt es und bietet die Anmeldung an");
ok(!errs.length, "keine Fehler in der Seite " + errs.slice(0, 3).join(" | "));
await b.close(); server.close(); console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
