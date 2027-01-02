// Test für mitschnitte-sichern.mjs an einem nachgebauten Hub auf diesem Rechner. Braucht kein Netz und keinen echten Token.
//   node mitschnitte-sichern-test.mjs
import http from "node:http";
import { gzipSync } from "node:zlib";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TOOL = path.join(path.dirname(fileURLToPath(import.meta.url)), "mitschnitte-sichern.mjs"), TOKEN = "t".repeat(40);
let fails = 0; const ok = (c, text) => { console.log((c ? "ok   " : "FEHL ") + text); if (!c) fails++; };
const make = (id, kind, lines) => gzipSync(Buffer.from([JSON.stringify({ hfhsim: 1, kind, n: lines }), ...Array.from({ length: lines }, (_, i) => JSON.stringify({ mid: 0x0301, i, pad: "x".repeat(50 + id) }))].join("\n")));
const db = new Map();   // id -> {it, data}
for (let id = 1; id <= 612; id++) { if (id % 50 === 7) continue; const kind = ["cc", "peak", "fr", "pm", "tc"][id % 5], lines = 3 + id % 9, data = make(id, kind, lines); db.set(id, { it: { id, t: Date.UTC(2026, 11, 14) + id * 3600e3, kind, ver: "1.2.99", size: data.length, lines, srv: id % 3 ? "gl" : "", ls: "garena:3019" }, data }); }
let mode = {}, asked = [], seenAuth = new Set();
const srv = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"), q = u.searchParams; asked.push(req.method + " " + u.search); seenAuth.add(req.headers.authorization || "");
  if (req.method !== "GET") { res.writeHead(599); return res.end(); }   // das Werkzeug darf nie etwas anderes als GET schicken
  if (req.headers.authorization !== "Bearer " + TOKEN) { res.writeHead(403, { "content-type": "application/json" }); return res.end('{"error":"forbidden"}'); }
  if (q.get("id")) {
    const id = +q.get("id"), e = db.get(id); if (!e) { res.writeHead(404); return res.end("{}"); }
    if (mode.flaky && mode.flaky[id] > 0) { mode.flaky[id]--; res.writeHead(503); return res.end(); }
    let d = e.data;
    if (mode.cut === id) d = d.subarray(0, d.length - 5);
    if (mode.flip === id) { d = Buffer.from(d); d[Math.floor(d.length / 2)] ^= 0xff; }
    res.writeHead(200, { "content-type": "application/gzip" }); return res.end(d);
  }
  const since = +q.get("since") || 0, limit = Math.min(500, +q.get("limit") || 500);
  let items = [...db.values()].map(e => e.it).filter(it => it.id > since && (q.get("all") === "1" || ["cc", "peak", "tc"].includes(it.kind))).slice(0, limit);
  if (mode.lines) items = items.map(it => it.id === mode.lines ? { ...it, lines: it.lines + 1 } : it);
  res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ items }));
});
await new Promise(r => srv.listen(0, "127.0.0.1", r));
const HUB = "http://127.0.0.1:" + srv.address().port, tmp = fs.mkdtempSync(path.join(os.tmpdir(), "archiv-")), A = path.join(tmp, "a"), B = path.join(tmp, "b");
const run = (args, env = {}) => new Promise(r => { const p = spawn(process.execPath, [TOOL, ...args], { env: { ...process.env, HFH_HUB_URL: HUB, HFH_HUB_TOKEN: TOKEN, ...env } }); let out = ""; p.stdout.on("data", d => out += d); p.stderr.on("data", d => out += d); p.on("close", code => r({ code, out })); });
const files = dir => fs.readdirSync(dir, { recursive: true }).filter(f => String(f).endsWith(".jsonl.gz"));
const index = dir => fs.readFileSync(path.join(dir, "archiv-index.ndjson"), "utf8").trim().split("\n").map(x => JSON.parse(x));
const sha = b => createHash("sha256").update(b).digest("hex");

let r = await run(["--ziel", A, "--kopie", B, "--pause", "0", "--max", "100"]);
ok(r.code === 0 && /Neu gesichert: 100 /.test(r.out) && /NICHT VOLLSTÄNDIG/.test(r.out) && files(A).length === 100 && files(B).length === 100, "--max 100 holt genau 100 und sagt, dass noch etwas offen ist");
mode = { flaky: { 150: 2 } }; r = await run(["--ziel", A, "--kopie", B, "--pause", "0"]);
ok(r.code === 0 && /VOLLSTÄNDIG: alles/.test(r.out) && files(A).length === db.size && files(B).length === db.size, `zweiter Lauf holt den Rest über zwei Listen-Seiten (${db.size} Dateien), trotz zweimal 503`);
ok(index(A).every(x => sha(fs.readFileSync(path.join(A, x.datei))) === x.sha256 && sha(db.get(x.id).data) === x.sha256) && index(A).length === db.size, "jede Datei ist Byte für Byte die des Hubs, SHA-256 steht im Index");
ok(index(A).some(x => x.kind === "fr") && index(A).some(x => x.kind === "pm"), "auch Test-Mitschnitte (fr, pm) sind dabei");
asked = []; mode = {}; r = await run(["--ziel", A, "--kopie", B, "--pause", "0"]);
ok(r.code === 0 && /Neu gesichert: 0 /.test(r.out) && !asked.some(a => /[?&]id=/.test(a)), "dritter Lauf holt nichts doppelt");
r = await run(["--ziel", A, "--kopie", B, "--pruefen"]); ok(r.code === 0 && /ALLES IN ORDNUNG/.test(r.out), "--pruefen: alles in Ordnung");
r = await run(["--ziel", A, "--gegenprobe", "15", "--pause", "0"]); ok(r.code === 0 && /15 zufällige noch einmal geholt, 15 gleich/.test(r.out), "--gegenprobe: online und gesichert sind gleich");

// beschädigte Kopie wird bemerkt und aus der guten ersten Kopie ersetzt
const victim = index(B)[42], vf = path.join(B, victim.datei), vb = fs.readFileSync(vf); vb[10] ^= 1; fs.writeFileSync(vf, vb);
r = await run(["--ziel", A, "--kopie", B, "--pruefen"]); ok(r.code === 1 && /Kopie, Nr\. \d+: SHA-256 weicht ab/.test(r.out) && /FEHLER GEFUNDEN/.test(r.out), "--pruefen bemerkt ein gekipptes Bit in der zweiten Kopie");
r = await run(["--ziel", A, "--kopie", B, "--pause", "0"]); ok(r.code === 0 && /nachgezogen: 1\./.test(r.out) && sha(fs.readFileSync(vf)) === victim.sha256, "der nächste Lauf ersetzt die beschädigte Kopie aus der geprüften ersten");
fs.rmSync(path.join(A, index(A)[7].datei)); r = await run(["--ziel", A, "--pruefen"]); ok(r.code === 1 && /fehlt/.test(r.out), "--pruefen bemerkt eine fehlende Datei");
r = await run(["--ziel", A, "--kopie", B, "--pause", "0"]); ok(r.code === 0 && /Neu gesichert: 1 /.test(r.out), "eine fehlende Datei wird neu geholt");
ok(files(A).every(f => /^hub-\d+\.jsonl\.gz$/.test(String(f))), "Ablage flach als hub-<Nummer>.jsonl.gz");

// Dateien, die schon da liegen (von simdata_eval.py): gute werden übernommen, abweichende nie überschrieben
const E = path.join(tmp, "e"); fs.mkdirSync(E); for (const id of [1, 2, 3, 4]) fs.writeFileSync(path.join(E, `hub-${id}.jsonl.gz`), db.get(id).data);
fs.writeFileSync(path.join(E, "hub-5.jsonl.gz"), "kaputt"); fs.writeFileSync(path.join(E, "results.jsonl"), "{}\n");
r = await run(["--ziel", E, "--kopie", path.join(tmp, "e2"), "--pause", "0", "--max", "2"]);
ok(r.code === 1 && /übernommen: 4\./.test(r.out) && /Nr\. 5: vorhandene Datei nicht überschrieben/.test(r.out) && fs.readFileSync(path.join(E, "hub-5.jsonl.gz"), "utf8") === "kaputt" && /Neu gesichert: 2 /.test(r.out), "vorhandene gute Dateien übernommen, eine abweichende gemeldet und nicht überschrieben");
ok(index(E).filter(x => x.geholt === "vorhanden").length === 4 && files(path.join(tmp, "e2")).length === 6 && fs.readFileSync(path.join(E, "results.jsonl"), "utf8") === "{}\n", "übernommene stehen im Index und in der zweiten Kopie, fremde Dateien im Ordner bleiben unberührt");

// neue Mitschnitte, davon drei fehlerhaft übertragen: die werden NICHT gesichert
for (let id = 700; id <= 705; id++) { const data = make(id, "cc", 5); db.set(id, { it: { id, t: Date.UTC(2027, 0, 2), kind: "cc", ver: "1.2.107", size: data.length, lines: 5, srv: "gl", ls: "garena:3019" }, data }); }
mode = { cut: 701, flip: 702, lines: 703 }; r = await run(["--ziel", A, "--kopie", B, "--pause", "0"]);
ok(r.code === 1 && /NICHT gesichert: 3/.test(r.out) && /Nr\. 701: Größe/.test(r.out) && /Nr\. 702: (gzip beschädigt|Kopfzeile|Zeilen)/.test(r.out) && /Nr\. 703: Zeilen 5 statt 6/.test(r.out) && /Neu gesichert: 3 /.test(r.out), "abgeschnitten, gekippt, falsche Zeilenzahl: nicht gesichert und gemeldet, die guten schon");
ok(!index(A).some(x => [701, 702, 703].includes(x.id)) && !files(A).some(f => /-70[123]\./.test(String(f))) && !fs.readdirSync(A, { recursive: true }).some(f => String(f).endsWith(".neu")), "von den fehlerhaften liegt nichts auf der Platte");
mode = {}; r = await run(["--ziel", A, "--kopie", B, "--pause", "0"]); ok(r.code === 0 && /Neu gesichert: 3 /.test(r.out) && /VOLLSTÄNDIG: alles/.test(r.out), "beim nächsten Lauf kommen sie heil an");

// online gelöscht: die Sicherung bleibt, die Gegenprobe wertet das nicht als Fehler
db.delete(700); r = await run(["--ziel", A, "--kopie", B, "--pause", "0"]); ok(r.code === 0 && index(A).some(x => x.id === 700) && fs.existsSync(path.join(A, index(A).find(x => x.id === 700).datei)), "was online verschwindet, bleibt in der Sicherung");
r = await run(["--ziel", A, "--pruefen", "--kopie", B]); ok(r.code === 0, "--pruefen danach in Ordnung");

// Anmeldung
r = await run(["--ziel", path.join(tmp, "c")], { HFH_HUB_TOKEN: "f".repeat(40) }); ok(r.code === 3 && /lehnt die Anmeldung ab/.test(r.out) && !fs.existsSync(path.join(tmp, "c", "archiv-index.ndjson")), "falscher Token: klare Meldung, nichts angelegt");
r = await run(["--ziel", path.join(tmp, "c"), "--token-datei", path.join(tmp, "keine")], { HFH_HUB_TOKEN: "" }); ok(r.code === 3 && /Kein Hub-Token/.test(r.out), "kein Token: klare Meldung");
fs.writeFileSync(path.join(tmp, "tok"), TOKEN + "\r\n"); r = await run(["--ziel", path.join(tmp, "d"), "--token-datei", path.join(tmp, "tok"), "--pause", "0", "--max", "3"], { HFH_HUB_TOKEN: "" }); ok(r.code === 0 && /Neu gesichert: 3 /.test(r.out), "Token aus der Datei des Clients (mit Zeilenende)");
r = await run(["--ziel", A, "--kopie", A]); ok(r.code === 2, "gleicher Ordner als zweite Kopie wird abgelehnt");
const everything = fs.readdirSync(tmp, { recursive: true }).filter(f => fs.statSync(path.join(tmp, String(f))).isFile() && !String(f).endsWith(".gz") && path.basename(String(f)) !== "tok").map(f => fs.readFileSync(path.join(tmp, String(f)), "utf8")).join("");
ok(!everything.includes(TOKEN), "der Token steht in keiner geschriebenen Datei");
ok(![...asked].some(a => !a.startsWith("GET ")), "das Werkzeug schickt nur GET, nie etwas, das ändert oder löscht");
ok(!/POST|delete|DELETE/.test(fs.readFileSync(TOOL, "utf8").replace(/\/\/.*$/gm, "")), "im Werkzeug steht kein Befehl zum Löschen oder Ändern");

srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
console.log(fails ? `${fails} FEHLER` : "ALLE TESTS BESTANDEN"); process.exit(fails ? 1 : 0);
