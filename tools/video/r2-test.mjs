// Test für die Videos aus Cloudflare R2: functions/wiki/vid/[[path]].js mit nachgebautem R2 und danach tools/video/r2.cjs dagegen.
//   node tools/video/r2-test.mjs     (läuft im Smoke-Workflow, ohne echte Videos und ohne Netz)
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import http from "node:http"; import crypto from "node:crypto";
import { spawn } from "node:child_process"; import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "../.."), T = fs.mkdtempSync(path.join(os.tmpdir(), "r2test-"));
let bad = 0; const ok = (n, c, x = "") => { console.log((c ? "ok   " : "FEHLT ") + n + (c ? "" : " " + x)); if (!c) bad++; };
const md5 = (b) => crypto.createHash("md5").update(b).digest("hex");
fs.mkdirSync(path.join(T, "fn")); fs.copyFileSync(path.join(ROOT, "functions/wiki/vid/[[path]].js"), path.join(T, "fn/vid.mjs"));
const { onRequest } = await import(pathToFileURL(path.join(T, "fn/vid.mjs")));

// nachgebaute Seite (veröffentlichter Stand) und nachgebautes R2
const site = new Map(), store = new Map(); let puts = 0;
const ASSETS = { fetch: async (r) => { const u = new URL(typeof r === "string" ? r : r.url), b = site.get(decodeURIComponent(u.pathname));
  return b ? new Response(r.method === "HEAD" ? null : b, { headers: { "content-type": u.pathname.endsWith(".jpg") ? "image/jpeg" : "video/mp4", "content-length": String(b.length), etag: `"s${md5(b)}"`, "x-frame-options": "SAMEORIGIN", "cache-control": "public" } }) : new Response("<html>404", { status: 404, headers: { "content-type": "text/html" } }); } };
const meta = (o) => o && { size: o.b.length, httpEtag: `"${md5(o.b)}"`, customMetadata: o.c };
const VIDEOS = { head: async (k) => meta(store.get(k)) || null,
  get: async (k, o) => { const x = store.get(k); if (!x) return null; const r = o && o.range; return { ...meta(x), body: r ? x.b.subarray(r.offset, r.offset + r.length) : x.b }; },
  put: async (k, v, o) => { puts++; store.set(k, { b: Buffer.from(v), c: o.customMetadata }); return meta(store.get(k)); } };
let env = { ASSETS, VIDEOS };
const call = async (p, o = {}) => { const r = await onRequest({ request: new Request("https://hub.test" + p, o), env }); return { s: r.status, h: r.headers, b: Buffer.from(await r.arrayBuffer()) }; };
const A = crypto.randomBytes(5000), V = "/wiki/vid/a-f.mp4"; site.set(V, A); site.set("/wiki/vid/a.jpg", Buffer.from("bild"));

for (const from of ["repo", "r2"]) {
  if (from === "r2") { const s = await call(V + "?sync=1", { method: "HEAD" }); ok("sync kopiert nach R2, md5 stimmt", s.s === 200 && s.h.get("etag") === `"${md5(A)}"` && puts === 1); await call(V + "?sync=1", { method: "HEAD" }); ok("sync kopiert nicht doppelt", puts === 1); }
  let r = await call(V); ok(from + ": ganze Datei", r.s === 200 && r.b.equals(A) && r.h.get("x-vid") === from, r.h.get("x-vid"));
  for (const [q, a, b] of [["bytes=100-199", 100, 199], ["bytes=4000-", 4000, 4999], ["bytes=-10", 4990, 4999], ["bytes=4990-9999", 4990, 4999]]) {
    r = await call(V, { headers: { Range: q } }); ok(`${from}: ${q}`, r.s === 206 && r.b.equals(A.subarray(a, b + 1)) && r.h.get("content-range") === `bytes ${a}-${b}/5000`, r.s + " " + r.h.get("content-range")); }
  r = await call(V, { headers: { Range: "bytes=5000-" } }); ok(from + ": außerhalb = 416", r.s === 416);
  // die Schutz-Regeln aus _headers sind für Seiten, ein Video darf X in seinem Player zeigen
  r = await call(V, { method: "HEAD" }); const g = await call(V), names = (h) => [...h.keys()].sort().join();
  ok(from + ": HEAD sagt dasselbe wie GET, ohne die Kopfzeilen für Seiten", r.s === 200 && !r.b.length && r.h.get("content-length") === "5000" && names(r.h) === names(g.h) && !g.h.has("x-frame-options"), names(r.h) + " / " + names(g.h));
}
ok("unverändert = 304", (await call(V, { headers: { "If-None-Match": `"${md5(A)}"` } })).s === 304);
ok("Vorschaubild kommt aus dem Repo", (await call("/wiki/vid/a.jpg")).b.toString() === "bild");
ok("schreiben geht nicht", (await call(V, { method: "DELETE" })).s === 405 && store.size === 1);
ok("unbekannt = 404, auch mit sync", (await call("/wiki/vid/x-f.mp4")).s === 404 && (await call("/wiki/vid/x-f.mp4?sync=1")).s === 404 && store.size === 1);
site.delete(V); ok("ohne Datei im Repo weiter aus R2", (await call(V)).b.equals(A) && (await call(V + "?sync=1")).s === 200);
const A2 = crypto.randomBytes(300); site.set(V, A2); await call(V + "?sync=1"); ok("geänderte Datei ersetzt die alte", (await call(V)).b.equals(A2));

// r2.cjs gegen diese Seite: kopieren, aufräumen, zurückholen
const W = path.join(T, "hub"), VID = path.join(W, "wiki/vid"); fs.mkdirSync(path.join(W, "tools/video"), { recursive: true }); fs.mkdirSync(path.join(VID, "lang"), { recursive: true });
for (const f of ["r2.cjs", "vidfiles.cjs"]) fs.copyFileSync(path.join(HERE, f), path.join(W, "tools/video", f));
const put = (f, b) => { fs.writeFileSync(path.join(VID, f), b); site.set("/wiki/vid/" + f, b); };
put("b-f.mp4", crypto.randomBytes(900)); put("lang/f.m3u8", Buffer.from("#EXTM3U")); put("lang/f_0.ts", crypto.randomBytes(700)); put("b.jpg", Buffer.from("bild"));
const srv = http.createServer(async (q, a) => { const r = await call(q.url, { method: q.method, headers: q.headers.range ? { Range: q.headers.range } : {} }); a.writeHead(r.s, Object.fromEntries(r.h)); a.end(q.method === "HEAD" ? undefined : r.b); });
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const run = (args, e = {}) => new Promise((done) => { const p = spawn(process.execPath, ["tools/video/r2.cjs", ...args], { cwd: W, env: { ...process.env, HUB_SITE: "http://127.0.0.1:" + srv.address().port, R2_PAUSE_MS: "50", ...e } }); let o = ""; p.stdout.on("data", (d) => o += d); p.stderr.on("data", (d) => o += d); p.on("close", (c) => done({ c, o })); });
const L = path.join(T, "ok.json"), man = () => JSON.parse(fs.readFileSync(path.join(W, "tools/video/r2.json"), "utf8")).files, here = (f) => fs.existsSync(path.join(VID, f));
env = { ASSETS }; let r = await run(["copy", L]); ok("ohne R2: Hinweis, nichts wird entfernt", r.c === 0 && /nicht angeschlossen/.test(r.o) && fs.readFileSync(L, "utf8") === "{}", r.o);
await run(["apply", L]); ok("ohne R2: Videos bleiben", here("b-f.mp4") && here("lang/f_0.ts"));
env = { ASSETS, VIDEOS }; fs.writeFileSync(path.join(VID, "neu-f.mp4"), "noch nicht online");
r = await run(["copy", L], { R2_WAIT_MIN: "0.005" }); ok("nicht angekommenes Video wird gemeldet", r.c === 1 && /neu-f\.mp4/.test(r.o), r.o);
await run(["apply", L]); ok("nur geprüfte Videos verlassen das Repo", !here("b-f.mp4") && !here("lang") && here("neu-f.mp4") && here("b.jpg") && Object.keys(man()).join() === "b-f.mp4,lang/f.m3u8,lang/f_0.ts", Object.keys(man()).join());
for (const f of ["b-f.mp4", "lang/f.m3u8", "lang/f_0.ts"]) site.delete("/wiki/vid/" + f);
r = await run(["pull", "lang/"]); ok("Video zurückholen", r.c === 0 && here("lang/f_0.ts") && md5(fs.readFileSync(path.join(VID, "lang/f_0.ts"))) === man()["lang/f_0.ts"][1], r.o);
srv.close(); fs.rmSync(T, { recursive: true, force: true });
console.log(bad ? bad + " Fehler" : "alles ok"); process.exit(bad ? 1 : 0);
