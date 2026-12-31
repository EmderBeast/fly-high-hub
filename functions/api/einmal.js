// Vorübergehend (31.12.2026): zählt für das einmalige Aufräumen, wie viele Zeilen es beträfe (chat-api/einmal.js). Ändert nichts.
//   GET /api/einmal → {at, n, info, read, tables}, nur Zahlen und Namen von Tabellen. Höchstens zwölfmal am Tag für alle zusammen
import { zaehlen } from "../../chat-api/einmal.js";
import { take } from "../../chat-api/limit.js";
import { isPreview } from "../../chat-api/status.js";

const json = (d, status = 200) => Response.json(d, { status, headers: { "cache-control": "no-store" } });
export async function onRequest({ request: req, env }) {
  if (req.method !== "GET") return json({ error: "method" }, 405);
  if (!env.ACCOUNTS_DB || isPreview(req.url)) return json({ error: "not_found" }, 404);
  const t = await take(env.ACCOUNTS_DB, "all", "einmal", 12); if (!t) return json({ error: "limit" }, 429);
  const at = Date.now();
  try { return json({ at, ...await zaehlen(env.ACCOUNTS_DB) }); }
  catch (e) { console.log(`[einmal] ${e && e.message}`); return json({ error: "count", why: String(e && e.message).slice(0, 160) }, 500); }
}
