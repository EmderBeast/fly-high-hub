// Club Wars für den Discord-Bot (22.12.2026), nur mit Bot-Schlüssel. Erklärung und Wertung: ../client/wars.js.
//   GET /api/bot/wars → {month, discord:[IDs]}   wer die Sieger-Rolle haben soll (neuester fertiger Monat); alle anderen verlieren sie
import { isBot } from "../../../chat-api/bot.js";
import { json, err, ensurePeople } from "../../../chat-api/people.js";
import { ensureWars, settle, champions } from "../client/wars.js";
export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    if (!(await isBot(req, env))) return err("bot_only", 401);
    if (req.method !== "GET") return err("method", 405);
    await ensurePeople(db); await ensureWars(db); await settle(db); return json(await champions(db));
  }
  catch (e) { console.log("bot wars:", String(e && e.message || e).slice(0, 200)); return err("server", 500); }
}
