// Test für functions/api/client/simdata.js ohne wrangler (node:sqlite statt D1). Aufruf: node tools/client/simdata-test.mjs
import { DatabaseSync } from "node:sqlite";
import { gzipSync } from "node:zlib";
import { onRequest } from "../../functions/api/client/simdata.js";
const raw = new DatabaseSync(":memory:");
const stmt = (sql, args = []) => ({
  bind: (...a) => stmt(sql, a),
  first: async () => raw.prepare(sql).get(...args) ?? null,
  all: async () => ({ results: raw.prepare(sql).all(...args) }),
  run: async () => { const r = raw.prepare(sql).run(...args); return { meta: { changes: r.changes, last_row_id: Number(r.lastInsertRowid) } }; }
});
const db = { prepare: (sql) => stmt(sql), batch: async (list) => { const out = []; for (const s of list) out.push(await s.run()); return out; } };
raw.exec(`CREATE TABLE client_tokens (id INTEGER PRIMARY KEY, th TEXT, uid TEXT, seen INTEGER); CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, expires INTEGER)`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const TOK = { boss: "b".repeat(30), u: "u".repeat(30) };
for (const [k, id] of [["boss", "dBOSS"], ["u", "dUSER"]]) raw.prepare(`INSERT INTO client_tokens (th, uid, seen) VALUES (?, ?, 0)`).run(await sha(TOK[k]), id);
raw.prepare(`INSERT INTO sessions VALUES (?, 'dBOSS', ?)`).run(await sha("s".repeat(40)), Date.now() + 1e6);
const env = { ACCOUNTS_DB: db, CLIENT_ADMINS: "dBOSS" };
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const U = "https://x/api/client/simdata";
const match = (kind, n = 3, mid = 0x0303) => gzipSync([JSON.stringify({ hfhsim: 1, kind, ver: "1.3.0", n }), ...Array.from({ length: n }, (_, i) => JSON.stringify({ t: i, d: "G", mid, body: "AAEC" }))].join("\n"));
const up = async (kind, body, mh, ip = "1.2.3.4") => {
  const r = await onRequest({ env, request: new Request(U, { method: "POST", headers: { "content-type": "application/gzip", "x-hfh-kind": kind, "x-hfh-match": mh, "x-hfh-version": "1.3.0", "cf-connecting-ip": ip }, body }) });
  return { s: r.status, j: await r.json() };
};
const get = async (who, q = "") => {
  const headers = {}; if (who === "cookie") headers.cookie = "hfh_s=" + "s".repeat(40); else if (who) headers.authorization = "Bearer " + TOK[who];
  const r = await onRequest({ env, request: new Request(U + q, { headers }) });
  return r;
};
const H = c => c.repeat(64);
ok((await up("cc", match("cc"), H("a"))).j.ok, "CC-Match ohne Anmeldung angenommen");
ok((await up("peak", match("peak"), H("b"))).j.ok, "Peak-Match angenommen");
ok((await up("tc", match("tc"), H("7"))).j.ok, "Triple-Clash-Match angenommen");
ok((await up("cc", match("cc"), H("a"))).j.dup === true, "gleiches Match nur einmal");
ok((await up("cc", match("cc", 2, 0x0101), H("c"))).s === 400, "Login-Paket (0x0101) abgelehnt");
ok((await up("cc", gzipSync('{"x":1}\n'), H("d"))).s === 400, "ohne Kopfzeile abgelehnt");
ok((await up("peak", match("cc"), H("e"))).s === 400, "falsche Art abgelehnt");
ok((await up("cc", Buffer.from("nicht gzip ".repeat(5)), H("f"))).s === 400, "kein gzip abgelehnt");
ok((await up("cc", match("cc"), "123")).s === 400, "falscher Match-Prüfwert abgelehnt");
let last; for (let i = 0; i < 41; i++) last = await up("cc", match("cc"), (i + 1000).toString(16).padStart(64, "0"), "9.9.9.9");
ok(last.s === 429, "Tageslimit je Anschluss (40)");
const st = await (await get(null, "?stats=1")).json();
ok(st.cc === 41 && st.peak === 1 && st.tc === 1 && st.total === 43, "öffentliche Zahlen " + JSON.stringify(st));
ok((await get(null)).status === 403 && (await get("u")).status === 403, "Liste nur für Emder");
ok((await (await get("u", "?who=1")).json()).admin === false && (await (await get("boss", "?who=1")).json()).admin === true, "who");
const L = await (await get("boss", "?kind=peak")).json();
ok(L.items.length === 1 && L.items[0].lines === 3 && !("mh" in L.items[0]), "Liste (Peak), ohne Prüfwert");
ok((await (await get("cookie", "?since=2&limit=5")).json()).items.length === 5, "since/limit über Hub-Sitzung");
const f = await get("boss", "?id=1");
ok(f.status === 200 && f.headers.get("content-type") === "application/gzip" && (await f.arrayBuffer()).byteLength > 20, "Datei herunterladen");
const del = await onRequest({ env, request: new Request(U, { method: "POST", headers: { authorization: "Bearer " + TOK.boss, "content-type": "application/json" }, body: JSON.stringify({ op: "delete", id: 1 }) }) });
ok(del.status === 200 && (await get("boss", "?id=1")).status === 404, "löschen");
// Spielserver (17.12.2026): Kürzel aus dem Rohwert, unbekannte Server bleiben leer und werden später nachgezogen
const upS = async (mh, h) => { const r = await onRequest({ env, request: new Request(U, { method: "POST", headers: { "content-type": "application/gzip", "x-hfh-kind": "peak", "x-hfh-match": mh, "cf-connecting-ip": "7.7.7.7", ...h }, body: match("peak") }) }); return r.json(); };
ok((await upS(H("1"), { "x-hfh-ls": "garena:3019", "x-hfh-server": "na" })).srv === "gl", "bekannter Server: der Hub bestimmt das Kürzel (gl), nicht der Client");
ok((await upS(H("2"), { "x-hfh-ls": "garena:4001", "x-hfh-server": "na" })).srv === "", "unbekannter Rohwert: kein Kürzel");
ok((await upS(H("3"), { "x-hfh-ls": "garena:4001; DROP", "x-hfh-server": "jp" })).srv === "jp" && (await upS(H("4"), { "x-hfh-server": "xx" })).srv === "", "ohne gültigen Rohwert zählt nur ein gültiges Kürzel");
raw.exec(`CREATE TABLE IF NOT EXISTS client_seen_srv (ls TEXT PRIMARY KEY, code TEXT NOT NULL, t INTEGER, auto INTEGER DEFAULT 0); INSERT INTO client_seen_srv VALUES ('garena:4001', 'na', 0, 0)`);
ok((await upS(H("5"), { "x-hfh-ls": "garena:4001" })).srv === "na", "von Emder benannter Server");
const LS2 = await (await get("boss", "?srv=gl")).json(), LU = await (await get("boss", "?srv=?&kind=peak")).json();
ok(LS2.items.length === 1 && LS2.items[0].ls === "garena:3019" && LS2.items[0].srv === "gl", "Liste nach Server");
ok(LU.items.some(x => x.ls === "garena:4001" && x.srv === "") && LU.items.every(x => x.srv === ""), "Liste: unbekannte Server (?srv=?)");
const st2 = await (await get(null, "?stats=1")).json();
ok(st2.srv.gl.peak === 1 && st2.srv.na.peak === 1 && st2.srv.jp.peak === 1 && st2.srv["?"].total === st2.total - 3, "öffentliche Zahlen je Server " + JSON.stringify(st2.srv));
// 19.12.2026: Practice Match (pm) und Friend Challenge (fr) nur für die Testliste: angenommen, aber nicht im Sim-Abgleich
const T = c => c.repeat(32);
ok((await up("pm", match("pm"), T("0a"))).s === 200 && (await up("fr", match("fr"), T("0b"))).s === 200, "Test-Matches pm/fr angenommen");
ok((await up("xx", match("xx"), T("0c"))).s === 400, "unbekannte Art abgelehnt");
// eigenes Tageslimit für Test-Matches: der Anschluss 9.9.9.9 hat sein Sim-Limit (40) erreicht, Freundschaftsspiele gehen weiter
let lt; for (let i = 0; i < 3; i++) lt = await up("fr", match("fr"), (i + 5000).toString(16).padStart(64, "0"), "9.9.9.9");
ok(lt.s === 200, "Test-Matches haben ein eigenes Tageslimit (200)");
const st3 = await (await get(null, "?stats=1")).json();
ok(st3.pm === 1 && st3.fr === 4 && st3.total === st2.total, "pm/fr zählen nicht als für den Sim gespendet " + JSON.stringify(st3));
const LA = await (await get("boss", "?limit=500")).json(), LP = await (await get("boss", "?kind=fr")).json(), LX = await (await get("boss", "?all=1&limit=500")).json();
ok(LA.items.every(x => ["cc", "peak", "tc"].includes(x.kind)) && LP.items.length === 4 && LX.items.length === LA.items.length + 5, "Liste ohne kind nur Sim-Arten, kind=fr bzw. all=1 mit Test-Matches");
env.SIMDATA_OFF = "1"; ok((await up("cc", match("cc"), H("9"))).s === 503, "SIMDATA_OFF schaltet ab");
console.log(fails ? `${fails} FEHLER` : "alles ok"); process.exit(fails ? 1 : 0);
