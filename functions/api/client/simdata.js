// "Help improve the simulator" (15.12.2026, Emders Wunsch, Schalter im HFH Client standardmäßig AN; 16.12. auch Peak Challenge):
// Der Client liest auf Garena nur mit und schickt nach Club Contest (pvp_type 9), Peak Challenge/Arena (2) oder Triple Clash (15) die Match-Pakete
// anonymisiert hierher. Sie fließen in den Abgleich Simulator gegen echtes Spiel (#wiki/sim-accuracy).
//
// Was ankommt (der Client anonymisiert VOR dem Senden): nur Match-Pakete 0x03xx (Aufstellungen, Karten, Level, Skills,
// Ballwechsel, Ergebnis) im Format von captures/garena_relay/*.jsonl, Spielernamen entfernt, Spieler-IDs durch einen
// zufälligen Wert je Match ersetzt, kein Chat, keine Login-/Konto-Pakete. Erste Zeile {hfhsim:1, kind, ver, n}.
// Hier wird nichts zugeordnet: kein Konto, keine IP. Das Tageslimit je Anschluss zählt chat-api/limit.js.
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
import { cookie } from "../../../chat-api/cookie.js";
import { take, anon } from "../../../chat-api/limit.js";
import { tokenUid } from "../../../chat-api/token.js";
import { hasRoom } from "../../../chat-api/room.js";
import { once, addColumns } from "../../../chat-api/once.js";
import { memo } from "../../../chat-api/memo.js";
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
  // Zwischensumme über alle Matches bis zur Nummer upto, siehe totals
  `CREATE TABLE IF NOT EXISTS client_simdata_sum (id INTEGER PRIMARY KEY, upto INTEGER NOT NULL, data TEXT NOT NULL, v INTEGER NOT NULL, t INTEGER NOT NULL)`
];
export const ensure = once(async db => {
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  await addColumns(db, { client_simdata: { srv: "TEXT DEFAULT ''", ls: "TEXT DEFAULT ''" } });   // Spielserver (seit 17.12.2026)
});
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

// Zahlen über alle Matches: [[Art, Server, Anzahl, Bytes], …]. Bis zur Nummer upto stehen sie in client_simdata_sum, gezählt wird nur, was
// danach kam. Von vorn gezählt wird nach recount (Server benannt, Match gelöscht) und einmal am Tag (falls jemand die Tabelle von Hand ändert).
// v = Fassung: ein Stand, der vor einer solchen Änderung gelesen wurde, wird nicht mehr gemerkt
const DAY = 864e5, CARRY = 100, STATS = memo(60e3);
export const recount = db => db.prepare(`INSERT INTO client_simdata_sum (id, upto, data, v, t) VALUES (1, 0, '[]', 1, 0) ON CONFLICT(id) DO UPDATE SET upto = 0, data = '[]', v = v + 1, t = 0`);
async function totals(db) {
  const now = Date.now(), [old, top, more] = (await db.batch([
    db.prepare(`SELECT upto, data, v, t FROM client_simdata_sum WHERE id = 1`),
    db.prepare(`SELECT MAX(id) AS id FROM client_simdata`),
    db.prepare(`SELECT kind, COALESCE(srv, '') AS srv, COUNT(*) AS n, SUM(size) AS size FROM client_simdata
      WHERE id > COALESCE((SELECT upto FROM client_simdata_sum WHERE id = 1 AND t > ?), 0) GROUP BY kind, COALESCE(srv, '')`).bind(now - DAY)])).map(r => r.results || []);
  const m = old[0], kept = !!m && m.t > now - DAY, sum = new Map();
  for (const [kind, srv, n, size] of [...(kept ? JSON.parse(m.data) : []), ...more.map(r => [r.kind, r.srv, r.n, r.size || 0])]) {
    const s = sum.get(kind + "|" + srv) || [kind, srv, 0, 0]; s[2] += n; s[3] += size; sum.set(kind + "|" + srv, s);
  }
  const list = [...sum.values()];
  if (!kept || more.reduce((n, r) => n + r.n, 0) >= CARRY) await db.prepare(`INSERT INTO client_simdata_sum (id, upto, data, v, t) VALUES (1, ?1, ?2, ?3 + 1, ?4)
    ON CONFLICT(id) DO UPDATE SET upto = excluded.upto, data = excluded.data, v = excluded.v, t = excluded.t WHERE v = ?3`).bind(top[0].id || 0, JSON.stringify(list), m ? m.v : 0, kept ? m.t : now).run()
    .catch(e => console.log("simdata: Zwischensumme " + (e && e.message)));   // ohne sie zählt der nächste Aufruf nur mehr
  return list;
}
async function stats(db) {
  const o = { total: 0, cc: 0, peak: 0, tc: 0, pm: 0, fr: 0, srv: {} };
  for (const [kind, srv, n] of await totals(db)) {
    if (!KINDS.has(kind)) continue;
    const sim = SIM_KINDS.includes(kind);   // total = gespendet für den Sim; pm/fr nur für die Testliste
    o[kind] += n; if (sim) o.total += n;
    const s = o.srv[srv || "?"] ||= { total: 0, cc: 0, peak: 0, tc: 0, pm: 0, fr: 0 }; s[kind] += n; if (sim) s.total += n;   // "?" = Server unbekannt
  }
  return o;
}

// gzip entpacken und Zeile für Zeile prüfen: Kopfzeile, danach nur Match-Pakete. Beim ersten Fehler ist Schluss, der Rest wird gar nicht erst entpackt
async function inspect(buf) {
  const rd = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip")).getReader(), dec = new TextDecoder();
  let bytes = 0, open = [], head = null, lines = 0;
  const check = s => {
    if (!s) return "";
    let o; try { o = JSON.parse(s); } catch (e) { return head ? "line" : "head"; }
    if (!head) { head = o; return o && o.hfhsim === 1 ? "" : "head"; }
    const mid = o && (typeof o.mid === "number" ? o.mid : parseInt(o.mid, 16));
    lines++; return mid >= 0x0300 && mid <= 0x03ff ? "" : "not_match_packet";
  };
  for (;;) {
    const { done, value } = await rd.read(); if (value) bytes += value.length;
    let bad = bytes > MAX_RAW ? "too_big" : "";
    const part = (done ? dec.decode() : dec.decode(value, { stream: true })).split("\n");
    for (let i = 0; i < part.length && !bad; i++) {
      open.push(part[i]);   // eine Zeile kann über viele Stücke gehen
      if (i < part.length - 1 || done) { bad = check(open.join("")); open = []; }
    }
    if (bad) { rd.cancel().catch(() => null); return { error: bad }; }
    if (done) return head ? { head, lines } : { error: "head" };
  }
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
  if ((await totals(db)).reduce((n, s) => n + s[3], buf.length) > MAX_TOTAL || !await hasRoom(db, env, buf.length)) return err("full", 507);
  // erst zählen, dann entpacken. Eine Datei, die kein Match ist, zählt mit
  const test = TEST_KINDS.includes(kind), t = await take(db, await anon(req, db, "simdata"), test ? "simdata-test" : "simdata", test ? PER_DAY_TEST : PER_DAY);
  if (!t) return err("limit", 429);
  let chk; try { chk = await inspect(buf); } catch (e) { return err("format"); }
  if (chk.error) return err(chk.error);
  if (chk.head.kind !== kind || chk.lines < 1) return err("kind");
  const ver = String(req.headers.get("x-hfh-version") || "").replace(/[^\w.\-]/g, "").slice(0, 20);
  const parts = Math.ceil(buf.length / PART), sv = await server(req, db);
  // Eintrag und Daten in einem Zug, alles oder nichts: ein Eintrag ohne Daten gälte als hochgeladen und der Client schickte das Match nie wieder.
  // Die Stücke hängen sich nur an den eigenen Eintrag (Zeitpunkt und Größe dieser Anfrage), nie an den einer anderen, die gleichzeitig dasselbe Match schickt
  return t.run(async () => {
    const now = Date.now(), [ins] = await db.batch([
      db.prepare(`INSERT OR IGNORE INTO client_simdata (t, kind, mh, ver, size, lines, parts, srv, ls) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(now, kind, mh, ver, buf.length, chk.lines, parts, sv.srv, sv.ls),
      ...Array.from({ length: parts }, (_, n) => db.prepare(`INSERT OR IGNORE INTO client_simdata_parts (id, n, data) SELECT id, ?, ? FROM client_simdata WHERE mh = ? AND t = ? AND size = ?`).bind(n, buf.slice(n * PART, (n + 1) * PART), mh, now, buf.length))
    ]);
    if (ins.meta.changes) { STATS.clear(); return json({ ok: true, id: ins.meta.last_row_id, srv: sv.srv }); }
    await t.back(); return json({ ok: true, dup: true });   // dasselbe Match kam gerade gleichzeitig an
  });
}
async function drop(db, id) {
  await db.batch([db.prepare(`DELETE FROM client_simdata_parts WHERE id = ?`).bind(id), db.prepare(`DELETE FROM client_simdata WHERE id = ?`).bind(id), recount(db)]);
  STATS.clear();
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
    if (req.method === "POST" && /gzip/.test(req.headers.get("content-type") || "") ) return await upload(req, env, db);
    if (req.method === "GET" && q.get("stats")) return await STATS.reply(req, db, "stats", () => stats(db));
    const admin = (await adminUid(await tokenUid(req, db), env)) || (await adminUid(await sessionUid(req, db), env));
    if (req.method === "GET" && q.get("who")) return json({ admin: !!admin });
    if (!admin) return err("forbidden", 403);
    if (req.method === "GET") {
      if (q.get("id")) return await file(db, +q.get("id"));
      const since = Math.max(0, +q.get("since") || 0), limit = Math.max(1, Math.min(LIST_MAX, Math.floor(+q.get("limit")) || LIST_MAX));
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
        await drop(db, +b.id);
        return json({ ok: true });
      }
      return err("op");
    }
    return err("method", 405);
  } catch (e) {
    console.log("simdata:", String(e && e.message || e).slice(0, 200)); return err("server", 500);
  }
}
