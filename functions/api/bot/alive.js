// Lebenszeichen des Discord-Bots (23.12.2026): alle 5 Minuten und einmal nach dem Start. Daraus macht /api/status den Zustand von Bot
// und Test-Servern. Nur der Bot (wie /api/bot: Authorization: Bot <Discord-Bot-Token> oder Bearer <HFH_BOT_KEY>).
//   POST /api/bot/alive {v, sim?, start?, jobs?, servers?, lost?} → {ok:true}
//        v        Stand des Bots, Pflicht
//        sim      Version des Simulator-Kerns, z. B. "4.63.322"
//        start    seit wann er läuft (ms)
//        jobs     {"<Name>": <Zeit des letzten geglückten Laufs in ms>}, höchstens 20; 0 oder null = noch nie
//        servers  [{id: "gl"|"jp", up: true|false}]   up = nimmt Verbindungen an
//        lost     vergebliche Versuche seit dem letzten, der ankam: [[<Zeit in ms>, <HTTP-Status, 0 = keine Verbindung>], …], höchstens 2000,
//                 [] = keiner. Daran sieht der Hub, dass der Bot lief, und bei 503, dass so lange die Datenbank weg war. Die Liste muss einen
//                 Neustart des Bots überstehen. Kann er das nicht versprechen, lässt er lost weg: dann bleibt die Zeit davor ohne Eintrag
// 503 "db" = die Datenbank geht gerade nicht. 504 "discord" = Discord hat den Token gerade nicht bestätigt. 500 = Fehler im Dienst selbst.
// In allen drei Fällen beim nächsten Mal wieder versuchen. Nur 401 heißt, dass der Token nicht stimmt.
// Alles andere wird ignoriert und nicht gespeichert, vor allem keine Adressen.
import { askBot } from "../../../chat-api/bot.js";
import { json, err, readJson } from "../../../chat-api/people.js";
import { canWrite, late, readBeat, saveBeat } from "../../../chat-api/status.js";

const MAX = 60000;   // Zeichen

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    const bot = await late(askBot(req, env, 5000), 7000); if (!bot) return bot === null ? err("discord", 504) : err("bot_only", 401);
    if (req.method !== "POST") return err("method", 405);
    let b; try { b = await readJson(req, MAX); } catch (e) { const big = e.message === "too_big"; return err(big ? "too_big" : "bad_json", big ? 413 : 400); }
    const s = readBeat(b); if (!s) return err("bad_v");
    await late(saveBeat(db, s), 6000);
    return json({ ok: true });
  } catch (e) {
    console.log("[alive] " + (e && e.message));
    return await canWrite(db) ? err("server", 500) : err("db", 503);
  }
}
