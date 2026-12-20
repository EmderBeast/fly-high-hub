// "Help improve the simulator" (15.12.2026, Emders Wunsch, Schalter im HFH Client standardmäßig AN; 16.12. auch Peak Challenge):
// Der Client liest auf Garena nur mit und schickt nach Club Contest (pvp_type 9), Peak Challenge/Arena (2) oder Triple Clash (15) die Match-Pakete
// anonymisiert hierher. Sie fließen in den Abgleich Simulator gegen echtes Spiel (#wiki/sim-accuracy).
//
// Was ankommt (der Client anonymisiert VOR dem Senden): nur Match-Pakete 0x03xx (Aufstellungen, Karten, Level, Skills,
// Ballwechsel, Ergebnis) im Format von captures/garena_relay/*.jsonl, Spielernamen entfernt, Spieler-IDs durch einen
// zufälligen Wert je Match ersetzt, kein Chat, keine Login-/Konto-Pakete. Erste Zeile {hfhsim:1, kind, ver, n}.
// Hier wird nichts zugeordnet: kein Konto, keine IP. Nur ein Tageshash der IP für das Limit.
//
//   POST /api/client/simdata             Körper = gzip(.jsonl), Kopfzeilen X-HFH-Kind (cc|peak|tc, nur Testliste: pm|fr), X-HFH-Match (64 hex,
//                                        Prüfwert des Matches gegen doppelte Uploads), X-HFH-Version,
//                                        X-HFH-LS (Spielserver roh, "<operator>:<Logik-Server>", z. B. garena:3019) und
//                                        X-HFH-Server (Kürzel gl|na|jp|tw|sea|kr|cn, darf leer sein)
//   GET  /api/client/simdata?stats=1     {total, cc, peak, tc, srv:{gl:{…}}} – öffentlich (für "x Matches gespendet" im Client)
//   GET  /api/client/simdata?who=1       {admin}
//   GET  /api/client/simdata[?since=ID&kind=cc|peak|tc|pm|fr&srv=gl&limit=N&all=1]   Liste mit srv und ls (nur Emder: Client-Token oder
//                                        Hub-Sitzung); ohne kind nur cc/peak/tc, mit all=1 alles
//   GET  /api/client/simdata?id=N        die .jsonl (nur Emder)
//   POST /api/client/simdata {op:"delete", id}                  (nur Emder)
// Emder = sha256 der Hub-Konto-ID wie /api/cap und /api/client/feedback, oder Variable CLIENT_ADMINS / CAP_ADMINS.
// Spielserver (17.12.2026): Spalte srv = Kürzel (leer = unbekannt oder alter Client), Spalte ls = Rohwert. Das Kürzel bestimmt der Hub
// aus dem Rohwert (KNOWN oder client_seen_srv, siehe seen.js); wird ein Server später benannt, zieht seen.js die alten Zeilen nach.
// Private Server kommen nie an: der Client liest nur den Garena-Mitschnitt.
// SIMDATA_OFF=1 schaltet das Annehmen ab (Client zeigt dann nichts an, er versucht es beim nächsten Match wieder).
const ADMIN_H = ["7f9e6da2a01dbb2eb6e7eca5e51286cf4d4e91d56a447221302d1d2f04c0d720"];
const MAX_UP = 3_000_000, MAX_RAW = 40_000_000, PART = 1_500_000, MAX_TOTAL = 2_000_000_000, PER_DAY = 40, LIST_MAX = 500;
// Test-Matches aus "My list" (pm/fr) spielt der Bot die ganze Nacht: eigenes, höheres Tageslimit je Anschluss (20.12.2026,
// 132 Freundschaftsspiele in einer Nacht blieben sonst nach 40 tagelang im Client liegen)
const PER_DAY_TEST = 200;
const CODES = ["gl", "na", "jp", "tw", "sea", "kr", "cn"], KNOWN = { "garena:3019": "gl" }, LS = /^[a-z0-9]{1,16}:\d{1,9}$/; // wie seen.js
const SIM_KINDS = ["cc", "peak", "tc"]; // Club Contest (pvp_type 9), Peak Challenge/Arena (2), Triple Clash (15)
// 19.12.2026 (Emder: Tests aus "My list" sollen Punkte geben): Practice Match (FIGHT_SOURCE 3) und Friend Challenge (pvp_type 21)
// kommen nur für die Testliste ("Help improve the sim", Punkte) an. Sie fließen NICHT in den Sim-Abgleich: die Liste ohne
// ?kind= und die öffentliche Gesamtzahl lassen sie weg.
const TEST_KINDS = ["pm", "fr"];
const KINDS = new Set([...SIM_KINDS, ...TEST_KINDS]);
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_simdata (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER NOT NULL, kind TEXT NOT NULL,
     mh TEXT NOT NULL UNIQUE, ver TEXT, size INTEGER, lines INTEGER, parts INTEGER)`,
  `CREATE TABLE IF NOT EXISTS client_simdata_parts (id INTEGER NOT NULL, n INTEGER NOT NULL, data BLOB, PRIMARY KEY (id, n))`,
  `CREATE TABLE IF NOT EXISTS client_simdata_rate (k TEXT PRIMARY KEY, n INTEGER, day TEXT)`
];
let schemaOk = null;
const ensure = db => schemaOk || (schemaOk = (async () => {
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  // Spalten für den Spielserver nachrüsten (Tabellen von vor dem 17.12.2026)
  const has = await db.prepare(`SELECT srv, ls FROM client_simdata LIMIT 1`).all().then(() => true, () => false);
  if (!has) for (const c of ["srv", "ls"]) await db.prepare(`ALTER TABLE client_simdata ADD COLUMN ${c} TEXT DEFAULT ''`).run().catch(() => null);
})().catch(e => { schemaOk = null; throw e; }));
async function server(req, db) {
  const ls = String(req.headers.get("x-hfh-ls") || "").toLowerCase(), code = String(req.headers.get("x-hfh-server") || "").toLowerCase();
  if (!LS.test(ls)) return { ls: "", srv: CODES.includes(code) ? code : "" };
  if (KNOWN[ls]) return { ls, srv: KNOWN[ls] };
  const r = await db.prepare(`SELECT code FROM client_seen_srv WHERE ls = ?`).bind(ls).first().catch(() => null);
  return { ls, srv: r && CODES.includes(r.code) ? r.code : "" };
}
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const err = (m, s = 400) => json({ error: m }, s);
async function sha256(s) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join(""); }

async function tokenUid(req, db) {
  const m = /^Bearer\s+([\w-]{20,100})$/.exec(req.headers.get("authorization") || ""); if (!m) return null;
  const r = await db.prepare(`SELECT uid FROM client_tokens WHERE th = ?`).bind(await sha256(m[1])).first().catch(() => null);
  return r ? r.uid : null;
}
function cookie(req, name) {
  for (const p of (req.headers.get("cookie") || "").split(/;\s*/)) { const i = p.indexOf("="); if (i > 0 && p.slice(0, i) === name) return decodeURIComponent(p.slice(i + 1)); }
  return "";
}
async function sessionUid(req, db) {
  const tok = cookie(req, "hfh_s"); if (!tok || tok.length > 100) return null;
  const row = await db.prepare(`SELECT uid, expires FROM sessions WHERE th = ?`).bind(await sha256(tok)).first().catch(() => null);
  return row && row.expires >= Date.now() ? row.uid : null;
}
async function adminUid(uid, env) {
  if (!uid) return false;
  const extra = String(env.CLIENT_ADMINS || env.CAP_ADMINS || "").split(",").map(x => x.trim()).filter(Boolean);
  return extra.includes(uid) || ADMIN_H.includes(await sha256(uid));
}

// gzip entpacken (mit Obergrenze) und grob prüfen: Kopfzeile, nur Match-Pakete, keine Klartext-Namensfelder
async function inspect(buf) {
  const rd = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
  const chunks = []; let n = 0;
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    n += value.length; if (n > MAX_RAW) { rd.cancel(); return { error: "too_big" }; }
    chunks.push(value);
  }
  const text = new TextDecoder().decode(chunks.length === 1 ? chunks[0] : await new Blob(chunks).arrayBuffer());
  const lines = text.split("\n").filter(Boolean);
  let head; try { head = JSON.parse(lines[0]); } catch (e) { return { error: "head" }; }
  if (!head || head.hfhsim !== 1) return { error: "head" };
  for (let i = 1; i < lines.length; i++) {
    let o; try { o = JSON.parse(lines[i]); } catch (e) { return { error: "line" }; }
    const mid = typeof o.mid === "number" ? o.mid : parseInt(o.mid, 16);
    if (!(mid >= 0x0300 && mid <= 0x03ff)) return { error: "not_match_packet" };
  }
  return { head, lines: lines.length - 1 };
}

async function upload(req, env, db) {
  if (env.SIMDATA_OFF === "1") return err("off", 503);
  const kind = String(req.headers.get("x-hfh-kind") || "");
  if (!KINDS.has(kind)) return err("kind");
  const mh = String(req.headers.get("x-hfh-match") || "").toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(mh)) return err("match");
  const len = +(req.headers.get("content-length") || 0);
  if (len > MAX_UP) return err("size", 413);
  const buf = new Uint8Array(await req.arrayBuffer());
  if (buf.length > MAX_UP || buf.length < 20 || buf[0] !== 0x1f || buf[1] !== 0x8b) return err("format");
  const dup = await db.prepare(`SELECT id FROM client_simdata WHERE mh = ?`).bind(mh).first();
  if (dup) return json({ ok: true, dup: true });
  let chk; try { chk = await inspect(buf); } catch (e) { return err("format"); }
  if (chk.error) return err(chk.error);
  if (chk.head.kind !== kind || chk.lines < 1) return err("kind");
  const day = new Date().toISOString().slice(0, 10);
  const test = TEST_KINDS.includes(kind);
  const k = await sha256((req.headers.get("cf-connecting-ip") || "?") + "|" + day + "|" + (env.SIMDATA_SALT || "hfh-sim") + (test ? "|test" : ""));
  const r = await db.prepare(`SELECT n, day FROM client_simdata_rate WHERE k = ?`).bind(k).first();
  if (r && r.day === day && r.n >= (test ? PER_DAY_TEST : PER_DAY)) return err("limit", 429);
  const tot = await db.prepare(`SELECT COALESCE(SUM(size), 0) AS s FROM client_simdata`).first();
  if (tot.s + buf.length > MAX_TOTAL) return err("full", 507);
  const ver = String(req.headers.get("x-hfh-version") || "").replace(/[^\w.\-]/g, "").slice(0, 20);
  const parts = Math.ceil(buf.length / PART), sv = await server(req, db);
  let ins;
  try {
    ins = await db.prepare(`INSERT INTO client_simdata (t, kind, mh, ver, size, lines, parts, srv, ls) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(Date.now(), kind, mh, ver, buf.length, chk.lines, parts, sv.srv, sv.ls).run();
  } catch (e) { return json({ ok: true, dup: true }); } // gleichzeitiger Upload desselben Matches
  const id = ins.meta.last_row_id;
  for (let n = 0; n < parts; n++) await db.prepare(`INSERT INTO client_simdata_parts (id, n, data) VALUES (?, ?, ?)`).bind(id, n, buf.subarray(n * PART, (n + 1) * PART)).run();
  await db.prepare(`INSERT INTO client_simdata_rate (k, n, day) VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN day = excluded.day THEN n + 1 ELSE 1 END, day = excluded.day`).bind(k, day).run();
  return json({ ok: true, id, srv: sv.srv });
}

async function file(db, id) {
  const c = await db.prepare(`SELECT id, t, kind FROM client_simdata WHERE id = ?`).bind(id).first();
  if (!c) return err("not_found", 404);
  const rs = await db.prepare(`SELECT data FROM client_simdata_parts WHERE id = ? ORDER BY n`).bind(id).all();
  const chunks = rs.results.map(x => new Uint8Array(x.data));
  const out = new Uint8Array(chunks.reduce((a, b) => a + b.length, 0));
  let p = 0; for (const ch of chunks) { out.set(ch, p); p += ch.length; }
  const name = `hfh-sim-${c.kind}-${id}-${new Date(c.t).toISOString().slice(0, 16).replace(/[:T]/g, "-")}.jsonl.gz`;
  return new Response(out, { headers: { "content-type": "application/gzip", "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" } });
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    await ensure(db);
    const url = new URL(req.url), q = url.searchParams;
    if (req.method === "POST" && /gzip/.test(req.headers.get("content-type") || "") ) return upload(req, env, db);
    if (req.method === "GET" && q.get("stats")) {
      const r = await db.prepare(`SELECT kind, COALESCE(srv, '') AS srv, COUNT(*) AS n FROM client_simdata GROUP BY kind, COALESCE(srv, '')`).all();
      const o = { total: 0, cc: 0, peak: 0, tc: 0, pm: 0, fr: 0, srv: {} };
      (r.results || []).forEach(x => {
        if (!KINDS.has(x.kind)) return;
        const sim = SIM_KINDS.includes(x.kind);   // total = gespendet für den Sim; pm/fr nur für die Testliste
        o[x.kind] += x.n; if (sim) o.total += x.n;
        const s = o.srv[x.srv || "?"] = o.srv[x.srv || "?"] || { total: 0, cc: 0, peak: 0, tc: 0, pm: 0, fr: 0 }; s[x.kind] += x.n; if (sim) s.total += x.n; // "?" = Server unbekannt
      });
      return json(o);
    }
    const admin = (await adminUid(await tokenUid(req, db), env)) || (await adminUid(await sessionUid(req, db), env));
    if (req.method === "GET" && q.get("who")) return json({ admin: !!admin });
    if (!admin) return err("forbidden", 403);
    if (req.method === "GET") {
      if (q.get("id")) return file(db, +q.get("id"));
      const since = Math.max(0, +q.get("since") || 0), limit = Math.max(1, Math.min(LIST_MAX, +q.get("limit") || LIST_MAX));
      const kind = KINDS.has(q.get("kind")) ? q.get("kind") : null, srv = CODES.includes(q.get("srv")) ? q.get("srv") : q.get("srv") === "?" ? "" : null;
      const wh = ["id > ?"], bind = [since];
      if (kind) { wh.push("kind = ?"); bind.push(kind); }
      else if (q.get("all") !== "1") { wh.push(`kind IN (${SIM_KINDS.map(() => "?").join(",")})`); bind.push(...SIM_KINDS); }
      if (srv !== null) { wh.push("COALESCE(srv, '') = ?"); bind.push(srv); }
      const rs = await db.prepare(`SELECT id, t, kind, ver, size, lines, COALESCE(srv, '') AS srv, COALESCE(ls, '') AS ls FROM client_simdata WHERE ${wh.join(" AND ")} ORDER BY id LIMIT ?`).bind(...bind, limit).all();
      return json({ items: rs.results || [] });
    }
    if (req.method === "POST") {
      if (req.headers.get("authorization") == null && req.headers.get("origin") !== url.origin) return err("origin", 403);
      let b; try { b = await req.json(); } catch (e) { return err("JSON"); }
      if (b && b.op === "delete" && Number.isInteger(+b.id)) {
        await db.batch([db.prepare(`DELETE FROM client_simdata_parts WHERE id = ?`).bind(+b.id), db.prepare(`DELETE FROM client_simdata WHERE id = ?`).bind(+b.id)]);
        return json({ ok: true });
      }
      return err("op");
    }
    return err("method", 405);
  } catch (e) {
    return err("server", 500);
  }
}
