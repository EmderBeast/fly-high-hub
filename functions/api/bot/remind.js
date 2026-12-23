// Erinnerungen bei geschlossenem HFH Client, Teil für den Discord-Bot (17.12.2026). Erklärung und Tabellen: ../client/remind.js.
// Der Bot fragt etwa einmal in der Minute nach fälligen Einträgen und schreibt der Person eine Direktnachricht.
// Nur der Bot (wie /api/bot: Authorization: Bot <Discord-Bot-Token> oder Bearer <HFH_BOT_KEY>):
//   POST /api/bot/remind {op:"claim"[, limit]}   → {items:[{id, discord, lang, title, text, at, seen, was_fail}]}
//        Fällige Einträge; sie gelten damit als verschickt (kommen kein zweites Mal). Alle Einträge einer Person aus einem
//        Abruf gehören in EINE Nachricht (höchstens 10 Zeilen). Zu alte (Bot war länger aus) und solche über der
//        Tagesgrenze je Person (12 Nachrichten in 24 Stunden) werden still verworfen, ebenso Einträge von Leuten, die
//        keinen verbundenen Client mehr haben (Hub-Konto im Client getrennt). Wer Direktnachrichten zu hat, wird 6 Stunden ausgelassen.
//   POST /api/bot/remind {op:"fail", discord}    Direktnachricht ging nicht (DMs zu / kein gemeinsamer Server); der Client zeigt das an
//   POST /api/bot/remind {op:"ok", discord}      Direktnachricht ging wieder: Fehlermerker löschen
import { isBot } from "../../../chat-api/bot.js";
import { readJson, badBody } from "../../../chat-api/body.js";
import { ensure, json, err, nowS, DAY_MAX, MSG_ITEMS, LATE_S, FAIL_PAUSE_S } from "../client/remind.js";

const validDiscord = s => typeof s === "string" && /^\d{15,21}$/.test(s);
const discordOf = uid => (/^d\d{15,21}$/.test(uid || "") ? uid.slice(1) : null);

async function claim(db, limit) {
  const now = nowS();
  // Auswählen und als verschickt eintragen in einem Zug: fragt der Bot zweimal zur selben Zeit (oder läuft er doppelt), kommt trotzdem
  // nichts zweimal. Verschickt wird nur an Leute mit verbundenem Client, bei denen Direktnachrichten zuletzt gingen, höchstens MSG_ITEMS
  // Zeilen je Person und DAY_MAX Nachrichten in 24 Stunden. Alles andere, was fällig ist, verfällt (sent = -1: erledigt, nicht geschickt).
  const [, got, us] = await db.batch([
    db.prepare(`UPDATE client_remind SET sent = -1 WHERE sent = 0 AND at < ?`).bind(now - LATE_S),
    db.prepare(`UPDATE client_remind SET sent = CASE WHEN d.fine AND d.nr <= ?3 AND d.today < ?4 THEN ?1 ELSE -1 END FROM (
        SELECT q.id, q.fine, ROW_NUMBER() OVER (PARTITION BY q.uid ORDER BY q.at, q.id) AS nr,
          (SELECT COUNT(DISTINCT s.sent) FROM client_remind s WHERE s.uid = q.uid AND s.sent > ?1 - 86400) AS today FROM (
          SELECT r.rowid AS id, r.uid, r.at, EXISTS (SELECT 1 FROM client_tokens t WHERE t.uid = r.uid)
            AND NOT EXISTS (SELECT 1 FROM client_remind_user u WHERE u.uid = r.uid AND u.fail > ?1 - ?5) AS fine
          FROM client_remind r WHERE r.sent = 0 AND r.at <= ?1 ORDER BY r.at LIMIT ?2) q) d
      WHERE client_remind.rowid = d.id RETURNING client_remind.rowid AS id, uid, title, text, at, sent`).bind(now, limit, MSG_ITEMS, DAY_MAX, FAIL_PAUSE_S),
    db.prepare(`SELECT uid, lang, seen, fail FROM client_remind_user WHERE uid IN (SELECT uid FROM client_remind WHERE sent = ?)`).bind(now)]);
  // Alles, was für eine Person gleichzeitig fällig ist, wird EINE Nachricht (der Bot fasst die Einträge je discord zusammen).
  const of = new Map((us.results || []).map(u => [u.uid, u]));
  const items = (got.results || []).filter(r => r.sent === now && discordOf(r.uid)).sort((a, b) => a.at - b.at || a.id - b.id)
    .map(r => { const u = of.get(r.uid) || {}; return { id: r.id, discord: discordOf(r.uid), lang: u.lang || "en", title: r.title || "", text: r.text, at: r.at, seen: u.seen || 0, was_fail: !!u.fail }; });
  return json({ items });
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    if (!(await isBot(req, env))) return err("bot_only", 401);
    await ensure(db);
    if (req.method !== "POST") return err("method", 405);
    let b; try { b = await readJson(req, 2000); } catch (e) { return badBody(e); }
    if (b.op === "claim") return await claim(db, Math.max(1, Math.min(100, Math.floor(Number(b.limit)) || 50)));
    if (b.op === "fail" || b.op === "ok") {
      if (!validDiscord(b.discord)) return err("bad_discord");
      await db.prepare(`UPDATE client_remind_user SET fail = ? WHERE uid = ?`).bind(b.op === "fail" ? nowS() : 0, "d" + b.discord).run();
      return json({ ok: true });
    }
    return err("bad_op");
  } catch (e) {
    console.log("bot/remind:", String(e && e.message || e).slice(0, 200)); return err("server", 500);
  }
}
