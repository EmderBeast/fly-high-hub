// Lebenszeichen des Discord-Bots (23.12.2026): alle 5 Minuten und einmal nach dem Start. Daraus macht /api/status den Zustand von Bot
// und Test-Servern. Nur der Bot (wie /api/bot: Authorization: Bot <Discord-Bot-Token> oder Bearer <HFH_BOT_KEY>).
//   POST /api/bot/alive {v, sim?, start?, jobs?, servers?} → {ok:true}
//        v        Stand des Bots, Pflicht
//        sim      Version des Simulator-Kerns, z. B. "4.63.322"
//        start    seit wann er läuft (ms)
//        jobs     {"<Name>": <Zeit des letzten geglückten Laufs in ms>}, höchstens 20; 0 oder null = noch nie
//        servers  [{id: "gl"|"jp", up: true|false}]   up = nimmt Verbindungen an
// Alles andere wird ignoriert und nicht gespeichert, vor allem keine Adressen.
import { isBot } from "../../../chat-api/bot.js";
import { json, err } from "../../../chat-api/people.js";
import { readBeat, saveBeat } from "../../../chat-api/status.js";

const MAX = 20000;   // Zeichen

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    if (!(await isBot(req, env))) return err("bot_only", 401);
    if (req.method !== "POST") return err("method", 405);
    if (Number(req.headers.get("content-length")) > MAX) return err("too_big", 413);
    const t = await req.text(); if (t.length > MAX) return err("too_big", 413);
    let b = null; try { b = JSON.parse(t); } catch (e) { /* unten abgelehnt */ }
    if (!b || typeof b !== "object" || Array.isArray(b)) return err("bad_json");
    const s = readBeat(b); if (!s) return err("bad_v");
    await saveBeat(db, s);
    return json({ ok: true });
  } catch (e) {
    console.log("[alive] " + (e && e.message));
    return err("server", 500);
  }
}
