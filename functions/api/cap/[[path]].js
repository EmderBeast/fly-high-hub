// Match-Mitschnitte von App-Nutzern für Emder (13.12.2026, Emders Wunsch: "Leute, die die App benutzen, sollen für mich
// Mitschnitte machen können", z. B. um zu sehen, was beim Skill oder beim Auswechseln passiert).
// Die App "Fly High Hub" schneidet nach ausdrücklicher Zustimmung nur Match-Pakete (0x03xx, Match-Start 0x0302 bis Ende 0x0305)
// mit, keine Login-, Konto- oder Zugangsdaten, und lädt sie hierher hoch. Ansehen und herunterladen kann nur Emder.
//
// Speicher: D1 (gleiche Datenbank wie die Hub-Konten, Binding ACCOUNTS_DB), Datei als gzip in Stücken zu 1,5 MB (BLOB).
// Datei = Zeilen wie captures/garena_relay/*.jsonl am PC ({t, d "G"/"C", mid, flags, body b64}), erste Zeile {hfhmatch: 1, ...}.
// Kein Konto nötig, keine IP gespeichert. Begrenzung: 15 Uploads je Tag und Anschluss (chat-api/limit.js).
//
//   POST   /api/cap/upload            Körper = gzip, Kopfzeilen X-HFH-Note (encodeURIComponent), X-HFH-Matches, X-HFH-App
//   GET    /api/cap/me                → {admin}
//   GET    /api/cap/list              → [{id, t, note, app, size, matches}]           (nur Emder)
//   GET    /api/cap/file?id=N         → .jsonl (Browser entpackt selbst)               (nur Emder)
//   POST   /api/cap/delete {id}                                                         (nur Emder)
// Wer Emder ist: Discord-Login des Hubs (Sitzung aus /api/acct), sha256 der Konto-ID in ADMIN_H oder Variable CAP_ADMINS.

import { cookie } from "../../../chat-api/cookie.js";
import { take, anon } from "../../../chat-api/limit.js";
import { hasRoom } from "../../../chat-api/room.js";
const ADMIN_H = ["7f9e6da2a01dbb2eb6e7eca5e51286cf4d4e91d56a447221302d1d2f04c0d720"];
const MAX_UP = 6_000_000, PART = 1_500_000, MAX_TOTAL = 300_000_000, PER_DAY = 15;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS caps (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, note TEXT, app TEXT, size INTEGER, matches INTEGER, parts INTEGER)`,
  `CREATE TABLE IF NOT EXISTS cap_parts (id INTEGER NOT NULL, n INTEGER NOT NULL, data BLOB, PRIMARY KEY (id, n))`
];
let schemaOk = null;
const ensure = db => schemaOk || (schemaOk = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { schemaOk = null; throw e; }));
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const err = (m, s = 400) => json({ error: m }, s);
async function sha256(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function isAdmin(req, env) {
  const tok = cookie(req, "hfh_s"); if (!tok || tok.length > 100) return false;
  const row = await env.ACCOUNTS_DB.prepare(`SELECT uid, expires FROM sessions WHERE th = ?`).bind(await sha256(tok)).first().catch(() => null);
  if (!row || row.expires < Date.now()) return false;
  const extra = String(env.CAP_ADMINS || "").split(",").map(s => s.trim()).filter(Boolean);
  return extra.includes(row.uid) || ADMIN_H.includes(await sha256(row.uid));
}

async function upload(req, env) {
  const len = +(req.headers.get("content-length") || 0);
  if (!len || len > MAX_UP) return err("size", 413);
  const buf = new Uint8Array(await req.arrayBuffer());
  if (buf.length > MAX_UP || buf.length < 20 || buf[0] !== 0x1f || buf[1] !== 0x8b) return err("format");
  const db = env.ACCOUNTS_DB, t = await take(db, await anon(req, db, "cap"), "cap", PER_DAY); if (!t) return err("limit", 429);
  let note = ""; try { note = decodeURIComponent(req.headers.get("x-hfh-note") || ""); } catch (e) {}
  note = note.replace(/[\u0000-\u001f]/g, " ").slice(0, 500);
  const app = String(req.headers.get("x-hfh-app") || "").replace(/[^\w.\- ]/g, "").slice(0, 40);
  const matches = Math.max(0, Math.min(99, parseInt(req.headers.get("x-hfh-matches") || "0", 10) || 0));
  const parts = Math.ceil(buf.length / PART);
  return t.run(async () => {
    if (!await hasRoom(db, env, buf.length)) { await t.back(); return err("full", 507); }
    const now = Date.now(), [ins] = await db.batch([   // Eintrag und Stücke in einem Zug, alles oder nichts
      db.prepare(`INSERT INTO caps (t, note, app, size, matches, parts) SELECT ?, ?, ?, ?, ?, ? WHERE (SELECT COALESCE(SUM(size), 0) FROM caps) + ? <= ?`)
        .bind(now, note, app, buf.length, matches, parts, buf.length, MAX_TOTAL),
      ...Array.from({ length: parts }, (_, n) => db.prepare(`INSERT INTO cap_parts (id, n, data) SELECT id, ?, ? FROM caps WHERE t = ? AND size = ? ORDER BY id DESC LIMIT 1`).bind(n, buf.slice(n * PART, (n + 1) * PART), now, buf.length))
    ]);
    if (!ins.meta.changes) { await t.back(); return err("full", 507); }
    return json({ ok: true, id: ins.meta.last_row_id });
  });
}
const drop = (db, id) => db.batch([db.prepare(`DELETE FROM cap_parts WHERE id = ?`).bind(id), db.prepare(`DELETE FROM caps WHERE id = ?`).bind(id)]);

async function file(env, url) {
  const id = +url.searchParams.get("id");
  const c = await env.ACCOUNTS_DB.prepare(`SELECT id, t, parts FROM caps WHERE id = ?`).bind(id).first();
  if (!c) return err("not_found", 404);
  const rs = await env.ACCOUNTS_DB.prepare(`SELECT data FROM cap_parts WHERE id = ? ORDER BY n`).bind(id).all();
  const chunks = rs.results.map(x => new Uint8Array(x.data));
  const out = new Uint8Array(chunks.reduce((a, b) => a + b.length, 0));
  let p = 0; for (const ch of chunks) { out.set(ch, p); p += ch.length; }
  const name = `hfh-match-${id}-${new Date(c.t).toISOString().slice(0, 16).replace(/[:T]/g, "-")}.jsonl`;
  // schon gzip: der Browser entpackt (Content-Encoding) und speichert die .jsonl
  return new Response(out, { encodeBody: "manual", headers: { "content-type": "application/x-ndjson", "content-encoding": "gzip", "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" } });
}

export async function onRequest(ctx) {
  const { request: req, env } = ctx, url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/cap\/?/, "").replace(/\/+$/, ""), m = req.method;
  if (!env.ACCOUNTS_DB || env.CAP_OFF === "1") return err("off", 503);
  try {
    await ensure(env.ACCOUNTS_DB);
    if (path === "upload" && m === "POST") return upload(req, env);
    const admin = await isAdmin(req, env);
    if (path === "me" && m === "GET") return json({ admin });
    if (!admin) return err("forbidden", 403);
    if (path === "list" && m === "GET") {
      const rs = await env.ACCOUNTS_DB.prepare(`SELECT id, t, note, app, size, matches FROM caps ORDER BY id DESC LIMIT 500`).all();
      return json(rs.results);
    }
    if (path === "file" && m === "GET") return file(env, url);
    if (path === "delete" && m === "POST") {
      if (req.headers.get("origin") !== url.origin) return err("origin", 403);
      const { id } = await req.json();
      await drop(env.ACCOUNTS_DB, +id);
      return json({ ok: true });
    }
    return err("not_found", 404);
  } catch (e) {
    return err("server", 500);
  }
}
