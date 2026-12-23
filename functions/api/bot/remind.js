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
import { ensure, json, err, nowS, DAY_MAX, MSG_ITEMS, LATE_S, FAIL_PAUSE_S } from "../client/remind.js";

const validDiscord = s => typeof s === "string" && /^\d{15,21}$/.test(s);
const discordOf = uid => (/^d\d{15,21}$/.test(uid || "") ? uid.slice(1) : null);

async function claim(db, limit) {
  const now = nowS();
  // zu alt: verwerfen (sent = -1 heißt "nicht geschickt, erledigt")
  await db.prepare(`UPDATE client_remind SET sent = -1 WHERE sent = 0 AND at < ?`).bind(now - LATE_S).run();
  const rs = await db.prepare(
    `SELECT r.rowid AS id, r.uid, r.k, r.at, r.title, r.text, u.lang, u.seen, u.fail,
            EXISTS (SELECT 1 FROM client_tokens t WHERE t.uid = r.uid) AS linked FROM client_remind r
     LEFT JOIN client_remind_user u ON u.uid = r.uid WHERE r.sent = 0 AND r.at <= ? ORDER BY r.at LIMIT ?`).bind(now, limit).all();
  // Alles, was für eine Person gleichzeitig fällig ist, wird EINE Nachricht (der Bot fasst die Einträge je discord zusammen).
  const items = [], drop = [], count = new Map(), inMsg = new Map();
  for (const r of rs.results || []) {
    const discord = discordOf(r.uid);
    // kein verbundener Client mehr (Hub-Konto im Client getrennt, ohne vorher auszuschalten): nichts mehr schicken
    if (!discord || !r.linked || (r.fail && now - r.fail < FAIL_PAUSE_S)) { drop.push(r.id); continue; }
    if (!count.has(r.uid)) {
      const c = await db.prepare(`SELECT COUNT(DISTINCT sent) AS n FROM client_remind WHERE uid = ? AND sent > ?`).bind(r.uid, now - 86400).first();
      count.set(r.uid, c ? c.n : 0);
    }
    const n = inMsg.get(r.uid) || 0;
    if (count.get(r.uid) >= DAY_MAX || n >= MSG_ITEMS) { drop.push(r.id); continue; }
    inMsg.set(r.uid, n + 1);
    items.push({ id: r.id, discord, lang: r.lang || "en", title: r.title || "", text: r.text, at: r.at, seen: r.seen || 0, was_fail: !!r.fail });
  }
  const todo = items.map(i => db.prepare(`UPDATE client_remind SET sent = ? WHERE rowid = ? AND sent = 0`).bind(now, i.id))
    .concat(drop.map(id => db.prepare(`UPDATE client_remind SET sent = -1 WHERE rowid = ? AND sent = 0`).bind(id)));
  if (todo.length) await db.batch(todo);
  return json({ items });
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    if (!(await isBot(req, env))) return err("bot_only", 401);
    await ensure(db);
    if (req.method !== "POST") return err("method", 405);
    let b; try { b = JSON.parse((await req.text()) || "{}"); } catch (e) { return err("bad_json"); }
    if (b.op === "claim") return claim(db, Math.max(1, Math.min(100, Math.floor(Number(b.limit)) || 50)));
    if (b.op === "fail" || b.op === "ok") {
      if (!validDiscord(b.discord)) return err("bad_discord");
      await db.prepare(`UPDATE client_remind_user SET fail = ? WHERE uid = ?`).bind(b.op === "fail" ? nowS() : 0, "d" + b.discord).run();
      return json({ ok: true });
    }
    return err("bad_op");
  } catch (e) {
    return err("server", 500);
  }
}
