// Vorübergehend (31.12.2026): zählt für das einmalige Aufräumen, wie viele Zeilen es beträfe, und tut es dann genau einmal (chat-api/einmal.js).
//   GET  /api/einmal → {at, n, info, read, tables}, nur Zahlen und Namen von Tabellen, ändert nichts. Höchstens zwölfmal am Tag für alle zusammen
//   POST /api/einmal → {at, vorher, getan}. Geht nur ein einziges Mal, danach 410. Welche Zeilen es sind, steht fest im Code, in der Anfrage steht nichts
import { aufraeumen, zaehlen } from "../../chat-api/einmal.js";
import { take } from "../../chat-api/limit.js";
import { isPreview } from "../../chat-api/status.js";

const json = (d, status = 200) => Response.json(d, { status, headers: { "cache-control": "no-store" } });
export async function onRequest({ request: req, env }) {
  if (req.method !== "GET" && req.method !== "POST") return json({ error: "method" }, 405);
  if (!env.ACCOUNTS_DB || isPreview(req.url)) return json({ error: "not_found" }, 404);
  if (req.method === "POST") return einmal(env.ACCOUNTS_DB);
  const t = await take(env.ACCOUNTS_DB, "all", "einmal", 12); if (!t) return json({ error: "limit" }, 429);
  const at = Date.now();
  try { return json({ at, ...await zaehlen(env.ACCOUNTS_DB) }); }
  catch (e) { console.log(`[einmal] ${e && e.message}`); return json({ error: "count", why: String(e && e.message).slice(0, 160) }, 500); }
}
async function einmal(db) {
  const t = await take(db, "all", "einmal-fertig", 1, 3650 * 864e5); if (!t) return json({ error: "done" }, 410);
  const at = Date.now();
  try { const r = await t.run(() => aufraeumen(db)); if (r.zuviel) { await t.back(); return json({ error: "more", at, ...r }, 409); } return json({ at, ...r }); }
  catch (e) { console.log(`[einmal] ${e && e.message}`); return json({ error: "run", why: String(e && e.message).slice(0, 160) }, 500); }
}
