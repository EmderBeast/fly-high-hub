// Bestenlisten aus HFH-Client-Daten (15.12.2026, Seite #me/leaderboard). Eigene Datei neben [[path]].js (Pages nimmt die
// genauere Route zuerst), damit der Client-Dienst selbst unberührt bleibt. Nutzt dieselbe D1 (ACCOUNTS_DB) und dieselben
// Tabellen für Token (client_tokens) und Spieler-Profile (client_profiles, Name + Kosmetik) wie /api/client.
//   GET /api/client/board?kind=cc|peak|mg&region=gl|jp|pgl|pjp  → {kind, region, at, rows:[{name, cos, value, extra, at}]} (Top 100, öffentlich)
//   PUT /api/client/board {kind, region, game_uid, value, extra}  (Header Authorization: Bearer <Client-Token>)
// cc = bester Club-Contest-Score (bleibt, bis ein höherer kommt), peak = aktuelle Peak-Punkte, mg = Match-Guess-Trefferquote in %.
// Nur für Spieler-IDs, die das Hub-Konto über PUT /api/client/profile eingetragen hat.
const REGIONS = new Set(["gl", "jp", "pgl", "pjp"]);
const BOARD = { cc: { max: 1e11, keep: "max" }, peak: { max: 1e7, keep: "last" }, mg: { max: 100, keep: "last" } };
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS client_board (kind TEXT NOT NULL, region TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, value REAL, extra TEXT, at INTEGER, PRIMARY KEY (kind, region, game_uid))`,
  `CREATE INDEX IF NOT EXISTS client_board_rank ON client_board(kind, region, value DESC)`,
  `CREATE TABLE IF NOT EXISTS client_profiles (region TEXT NOT NULL, game_uid TEXT NOT NULL, uid TEXT NOT NULL, name TEXT, cos TEXT, updated INTEGER, seen INTEGER, PRIMARY KEY (region, game_uid))`
];
let schemaOk = null;
const ensure = db => schemaOk || (schemaOk = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { schemaOk = null; throw e; }));
const json = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, h) });
const err = (m, s = 400) => json({ error: m }, s);
async function sha256(s) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join(""); }
async function tokenUser(req, env) {
  const m = /^Bearer\s+([\w-]{20,100})$/.exec(req.headers.get("authorization") || ""); if (!m) return null;
  try { return await env.ACCOUNTS_DB.prepare(`SELECT uid AS id FROM client_tokens WHERE th = ?`).bind(await sha256(m[1])).first(); } catch (e) { return null; }
}
async function put(req, env) {
  const user = await tokenUser(req, env); if (!user) return err("token", 401);
  let body; try { const t = await req.text(); if (t.length > 2000) return err("too_big", 413); body = JSON.parse(t); } catch (e) { return err("bad_json"); }
  const kind = String(body.kind || ""), region = String(body.region || ""), game_uid = String(body.game_uid ?? ""), value = +body.value, B = BOARD[kind];
  if (!B) return err("bad_kind");
  if (!REGIONS.has(region)) return err("bad_region");
  if (!/^\d{1,20}$/.test(game_uid)) return err("bad_game_uid");
  if (!Number.isFinite(value) || value < 0 || value > B.max) return err("bad_value");
  const extra = String(body.extra || "").slice(0, 80), db = env.ACCOUNTS_DB;
  const prof = await db.prepare(`SELECT uid FROM client_profiles WHERE region = ? AND game_uid = ?`).bind(region, game_uid).first();
  if (!prof || prof.uid !== user.id) return err("no_profile", 409);
  const better = `excluded.value >= client_board.value`;
  const v = B.keep === "max" ? `CASE WHEN ${better} THEN excluded.value ELSE client_board.value END` : `excluded.value`;
  const x = B.keep === "max" ? `CASE WHEN ${better} THEN excluded.extra ELSE client_board.extra END` : `excluded.extra`;
  await db.prepare(`INSERT INTO client_board (kind, region, game_uid, uid, value, extra, at) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(kind, region, game_uid) DO UPDATE SET value = ${v}, extra = ${x}, at = excluded.at`).bind(kind, region, game_uid, user.id, value, extra, Date.now()).run();
  return json({ ok: true });
}
async function get(env, url) {
  const kind = url.searchParams.get("kind") || "cc", region = url.searchParams.get("region") || "gl";
  if (!BOARD[kind] || !REGIONS.has(region)) return err("bad_board");
  const rs = await env.ACCOUNTS_DB.prepare(`SELECT b.value, b.extra, b.at, p.name, p.cos FROM client_board b JOIN client_profiles p ON p.region = b.region AND p.game_uid = b.game_uid
    WHERE b.kind = ? AND b.region = ? ORDER BY b.value DESC, b.at ASC LIMIT 100`).bind(kind, region).all();
  const rows = (rs.results || []).map(r => ({ name: r.name, cos: JSON.parse(r.cos || "{}"), value: r.value, extra: r.extra || "", at: r.at }));
  return json({ kind, region, at: Date.now(), rows }, 200, { "cache-control": "public, max-age=60" });
}
export async function onRequest(ctx) {
  const { request: req, env } = ctx, url = new URL(req.url);
  if (!env.ACCOUNTS_DB) return err("off", 503);
  try {
    await ensure(env.ACCOUNTS_DB);
    if (req.method === "GET") return get(env, url);
    if (req.method === "PUT") return put(req, env);
    return err("method", 405);
  } catch (e) { return err("server", 500); }
}
