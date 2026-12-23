// Teams teilen per Kurzlink (15.12.2026). Der CC-Simulator schickt Team + Bild (aus "Team herunterladen"), bekommt eine
// kurze ID und den Link https://fly-high-hub.pages.dev/t/<id>. Discord & Co. zeigen das Bild als Vorschau
// (functions/t/[id].js), ein Klick öffnet den Hub und das Team landet als neuer Tab im CC-Simulator (cc/sharetake.js).
//
//   POST /api/share {name, app:"cc", team:{…}, img:"data:image/jpeg;base64,…"}  → {id, url}   (nur von dieser Seite)
//   GET  /api/share/<id>                                                           → {id, name, app, team, created}
//   GET  /api/share/<id>.jpg                                                       → Bild (lange im Cache)
// Speicher: D1 ACCOUNTS_DB (Tabellen legt die Datei selbst an). Ohne ACCOUNTS_DB: 503 {error:"off"}.
// Grenzen: Bild 1,5 MB, Team 200 KB, 40 neue Links je Tag und Anschluss (chat-api/limit.js, keine IP gespeichert).
import { take, anon } from "../../../chat-api/limit.js";
import { hasRoom } from "../../../chat-api/room.js";
import { tables } from "../../../chat-api/once.js";

const MAX_IMG = 1.5 * 1024 * 1024, MAX_TEAM = 200 * 1024, PER_DAY = 40;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS shares (id TEXT PRIMARY KEY, created INTEGER, name TEXT, app TEXT, team TEXT, mime TEXT, img BLOB, views INTEGER DEFAULT 0)`
];
const ensure = tables(SCHEMA);
const json = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, h) });
const err = (m, s = 400) => json({ error: m }, s);
function newId() { const A = "abcdefghijkmnpqrstuvwxyz23456789", b = crypto.getRandomValues(new Uint8Array(7)); return [...b].map(x => A[x % A.length]).join(""); }
const ID = /^[a-z2-9]{7}$/;

async function create(req, env, url) {
  if (req.headers.get("origin") !== url.origin) return err("origin", 403);
  const len = +(req.headers.get("content-length") || 0); if (len > MAX_IMG * 1.4 + MAX_TEAM + 4096) return err("too_big", 413);
  let body; try { const t = await req.text(); if (t.length > MAX_IMG * 1.4 + MAX_TEAM + 4096) return err("too_big", 413); body = JSON.parse(t); } catch (e) { return err("bad_json"); }
  const app = body.app === "peak" ? "peak" : "cc";
  const team = JSON.stringify(body.team || null); if (!body.team || typeof body.team !== "object" || !body.team.slots || typeof body.team.slots !== "object" || team.length > MAX_TEAM) return err("bad_team");
  const name = String(body.name || "Team").replace(/[\u0000-\u001f]/g, "").slice(0, 60) || "Team";
  let mime = null, img = null;
  if (body.img) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(body.img)); if (!m) return err("bad_img");
    const bin = atob(m[2]); if (bin.length > MAX_IMG) return err("img_too_big", 413);
    img = Uint8Array.from(bin, c => c.charCodeAt(0)); mime = m[1];
  }
  const db = env.ACCOUNTS_DB;
  const t = await take(db, await anon(req, db, "share"), "share", PER_DAY); if (!t) return err("limit", 429);
  if (img && !await hasRoom(db, env, img.length)) mime = img = null;   // der Link geht auch ohne Vorschaubild
  return t.run(async () => {
    for (let i = 0; i < 5; i++) {
      const id = newId();
      const res = await db.prepare(`INSERT OR IGNORE INTO shares (id, created, name, app, team, mime, img) VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(id, Date.now(), name, app, team, mime, img).run();
      if (res.meta && res.meta.changes === 1) return json({ id, url: url.origin + "/t/" + id });
    }
    await t.back(); return err("busy", 503);
  });
}
async function get(env, id) {
  const r = await env.ACCOUNTS_DB.prepare(`SELECT id, name, app, team, created FROM shares WHERE id = ?`).bind(id).first();
  if (!r) return err("not_found", 404);
  await env.ACCOUNTS_DB.prepare(`UPDATE shares SET views = views + 1 WHERE id = ?`).bind(id).run();
  return json({ id: r.id, name: r.name, app: r.app, team: JSON.parse(r.team), created: r.created }, 200, { "cache-control": "public, max-age=300" });
}
async function image(env, id) {
  const r = await env.ACCOUNTS_DB.prepare(`SELECT mime, img FROM shares WHERE id = ?`).bind(id).first();
  if (!r || !r.img) return new Response("not found", { status: 404 });
  return new Response(new Uint8Array(r.img), { headers: { "content-type": r.mime || "image/jpeg", "x-content-type-options": "nosniff", "cache-control": "public, max-age=31536000, immutable" } });
}

export async function onRequest(ctx) {
  const { request: req, env } = ctx, url = new URL(req.url);
  if (!env.ACCOUNTS_DB) return err("off", 503);
  const p = url.pathname.replace(/^\/api\/share\/?/, "").replace(/\/+$/, "");
  try {
    await ensure(env.ACCOUNTS_DB);
    if (!p && req.method === "POST") return await create(req, env, url);
    const m = /^([a-z2-9]{7})(\.(?:jpg|png))?$/.exec(p);
    if (m && req.method === "GET") return m[2] ? await image(env, m[1]) : await get(env, m[1]);
    return err("not_found", 404);
  } catch (e) { console.log("share:", String(e && e.message || e).slice(0, 200)); return err("server", 500); }
}

