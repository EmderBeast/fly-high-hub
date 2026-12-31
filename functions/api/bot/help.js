// KI-Hilfe für Client-Probleme, Teil für den Discord-Bot (19.12.2026). Erklärung: ../client/help.js.
// Nur der Bot (wie /api/bot: Authorization: Bot <Discord-Bot-Token> oder Bearer <HFH_BOT_KEY>), nur für Leute mit /link:
//   GET  /api/bot/help?discord=ID              → {has, age_min, version, question, findings, answer, summary}  letzter Bericht aus dem Client
//   POST /api/bot/help {discord, question}     → {answer, findings, age_min, version, left}  dieselbe KI mit der Frage aus Discord
//        auf den letzten Bericht (zählt zum Tageslimit des Hub-Kontos, wie der Knopf im Client)
// Fehler: not_linked (403), no_report (404: noch nie "What's wrong?" im Client gedrückt oder älter als 30 Tage), limit (429).
import { isBot } from "../../../chat-api/bot.js";
import { ensure, json, err, askHelp, stableVersion, store, limits } from "../client/help.js";
import { checkReport, scrubText, startCrash, summarize } from "../../../chat-api/clienthelp.js";
import { spend } from "../../../chat-api/limit.js";
import { readJson, badBody } from "../../../chat-api/body.js";
import { noTable } from "../../../chat-api/token.js";

const validDiscord = s => typeof s === "string" && /^\d{15,21}$/.test(s);

async function linked(db, uid) {
  const r = await db.prepare(`SELECT linked FROM bot_links WHERE uid = ?`).bind(uid).first().catch(noTable());
  return !!(r && r.linked);
}
async function latest(db, uid) {
  // nur Berichte aus dem Client (die Antworten des Bots hängen am selben Bericht)
  return db.prepare(`SELECT * FROM client_help WHERE uid = ? AND via = 'client' ORDER BY at DESC, id DESC LIMIT 1`).bind(uid).first();
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    if (!(await isBot(req, env))) return err("bot_only", 401);
    await ensure(db);
    const url = new URL(req.url), now = Date.now();
    let did, question = "";
    if (req.method === "GET") did = url.searchParams.get("discord") || "";
    else if (req.method === "POST") {
      let b; try { b = await readJson(req, 4000, 12000); } catch (e) { return badBody(e); }
      did = String(b.discord || ""); question = scrubText(String(b.question || "").slice(0, 500), "question").trim();
    } else return err("method", 405);
    if (!validDiscord(did)) return err("bad_discord");
    const uid = "d" + did;
    const row = await linked(db, uid) ? await latest(db, uid) : undefined, known = startCrash(question, row && row.version);
    if (known) return json({ answer: known, findings: [], age_min: 0, version: "" });
    if (row === undefined) return err("not_linked", 403);
    if (!row) return err("no_report", 404);
    let report = {}; try { report = JSON.parse(row.report || "{}"); } catch (e) { return err("broken", 500); }
    const age_min = Math.round((now - row.at) / 60e3);
    if (req.method === "GET") {
      let findings = []; try { findings = JSON.parse(row.findings || "[]"); } catch (e) { /* leer */ }
      return json({ has: true, age_min, version: row.version, question: row.question || "", findings, answer: row.answer || "", summary: summarize(report) });
    }
    if (env.HELP_OFF === "1") return err("off", 503);
    if (!env.ANTHROPIC_API_KEY) return err("not_configured", 503);
    const L = limits(env), stable = await stableVersion(env, req);
    const asked = Object.assign({}, report, { question: question || report.question || "" });
    const findings = checkReport(asked, { stable });
    const r = await spend(db, uid, "help", L.user, L.day, cost => askHelp(env, { report: asked, findings, history: [], stable, via: "bot", cost }));
    if (r.full) return r.full === "all" ? err("day_full", 429, { findings }) : err("limit", 429, { findings, max: L.user });
    if (r.error) console.log("[bot/help] " + r.error.message);
    const answer = r.answer || "";
    // die Antwort ist da und bezahlt: klappt das Speichern nicht, fehlt sie nur im Verlauf
    if (answer) await store(db, { uid, src: "u:" + uid, via: "bot", report: asked, findings, answer, now }).catch(e => console.log("[bot/help] nicht gespeichert: " + (e && e.message)));
    if (!answer) return err("ai_error", 502, { findings });
    return json({ answer, findings, age_min, version: row.version, left: r.left });
  } catch (e) {
    console.log("[bot/help] server " + (e && e.message));
    return err("server", 500);
  }
}
