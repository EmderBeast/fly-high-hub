// Web-Chat des Fly High Hub: dieselbe KI und dasselbe Wissen wie Emders Discord-Bot (hfh-discord-bot/src/claude.js).
// Läuft als Cloudflare Pages Function unter /api/chat. Der API-Schlüssel liegt NUR als geheime Variable in Cloudflare
// (ANTHROPIC_API_KEY), nie im Repo. Kosten-Bremse: Limit pro Besucher und Tag, Limit für alle zusammen pro Tag,
// höchstens 3 Fragen pro Minute je Besucher. Gezählt wird vor der ersten Anfrage an die KI in D1 (chat-api/limit.js). Ohne die
// Datenbank ACCOUNTS_DB antwortet der Chat nicht: lieber keine Antwort als Kosten ohne Grenze.
//
// Einstellungen (Cloudflare → Pages → fly-high-hub → Settings → Variables and Secrets), alle optional außer dem Schlüssel:
//   ANTHROPIC_API_KEY   geheim, Pflicht
//   CHAT_MODEL          Standard claude-haiku-5-5 (wie der Bot)
//   CHAT_EFFORT         Standard high (wie der Bot)
//   CHAT_PER_VISITOR    Fragen pro Besucher und Tag, Standard 15
//   CHAT_PER_DAY        Fragen aller Besucher zusammen pro Tag, Standard 300
//   CHAT_OFF            "1" schaltet den Chat ab
import { SYSTEM } from "../../chat-api/prompt.js";
import DATA from "../../chat-api/daten.js";
import { searchWiki, bannerOverview, prepare } from "../../chat-api/hub.js";
import { languageOf } from "../../chat-api/sprache.js";
import { withExtras } from "../../chat-api/zusatz.js";
import { diamonds, gacha, PASS } from "../../chat-api/calc.js";
import { readText } from "../../chat-api/body.js";
import { take, spend, anon } from "../../chat-api/limit.js";
import { claude } from "../../chat-api/claude.js";
import { TOOL, toolOf, clientOf, about, accountOf, chosen } from "../../chat-api/clienttun.js";

// Suchverzeichnis gleich beim Start der Instanz bauen, nicht in der ersten Anfrage
prepare(DATA);

const QUESTION_MAX = 300;
const MAX_SEARCHES = 3;
const MAX_TOKENS = 4000;
const PER_MIN = 3, MAX_BODY = 2_000_000;
const ALLOWED_ORIGIN = /^https:\/\/([a-z0-9-]+\.)?(fly-high-hub\.pages\.dev|fly-high-hub\.emder\.workers\.dev)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

// Werkzeuge wie im Bot, aber nur die, die ohne Simulator laufen (Beschreibungen gleich wie dort)
const TOOLS = [
  {
    name: "search_wiki",
    description:
      "Search the Fly High Hub: the CC tier list test of each character (why he is ranked like that, per slot), the Peak tier list per character with the reason, the Peak potential guide, each character's role and key skills in the Peak meta teams, what coming JP characters bring Global Peak, CC resonance target and best memory, players (skills with values, stats, specialty, bonds, release dates, banners), memories, coaches, bonds, collections, schools, Exercising questions/routes, gift codes. Returns the best matching entries.",
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "Short keywords, e.g. a player name and variant, \"<name> CC tier test\", a skill, memory, coach or bond name." } },
      required: ["query"],
    },
  },
  {
    name: "calc_diamonds",
    description: "The site's Diamond calculator and pull planner. Diamonds, tickets and pulls on a date, or on the first and last day of a player's next banner with the chance to get him (Global by default; estimated date for JP-only players), and/or the date a diamond goal is reached. Uses the site's example income of an active player and the free rewards of running and coming events unless the user gives his own sources.",
    input_schema: {
      type: "object",
      properties: {
        current: { type: "number", description: "Diamonds the user has now." },
        sp_tickets: { type: "number", description: "Supreme Recruit Tickets he has now." },
        ur_tickets: { type: "number", description: "Ultra Recruit Tickets he has now." },
        memory_tickets: { type: "number", description: "Memory Recruit Tickets he has now." },
        pity: { type: "number", description: "Pulls since the last hit on this banner type (with player)." },
        copies: { type: "number", description: "Copies wanted of the player (default 1)." },
        player: { type: "string", description: "Player whose next banner is the target date, e.g. \"Oikawa School Festival\"." },
        region: { type: "string", enum: ["gl", "jp"], description: "The user's server, default gl. jp = he plays on the Japan server: its own banners, income, prices (300 diamonds a pull, 200 on memory banners) and odds." },
        date: { type: "string", description: "Target date YYYY-MM-DD (instead of player)." },
        goal: { type: "number", description: "Diamond goal: returns the date it is reached." },
        today_done: { type: "boolean", description: "Today's rewards already collected (default true)." },
        everything: { type: "boolean", description: "Default false = careful: only income without wins, ranks, codes and mini games, like the Diamond calculator. true = the user says he takes everything (all stars, ranks, codes, mini games)." },
        extra_daily: { type: "number", description: "Extra diamonds per day on top (e.g. the user's own estimate)." },
        use_defaults: { type: "boolean", description: "false = only the given sources." },
        monthly_pass: { type: "number", description: `Paid Monthly Pass: diamonds per day (${PASS.month}; 0 or missing = no pass).` },
        premium_pass: { type: "number", description: `Paid Premium Monthly Pass: diamonds per day (${PASS.premium}; 0 or missing = no pass).` },
        dailies: { type: "string", enum: ["all", "none"], description: "none = does not do the dailies (Daily Mission, Training Program, Peak Daily Challenge, Daily Comfort Pack, Quiz)." },
        ranks: { type: "string", enum: ["good", "none"], description: "Rank rewards (Peak, Triple Clash, Match Streaks, Specialty Trial): good = example values, none = gets none. For other values pass them in sources." },
        extras: { type: "string", enum: ["all", "none"], description: "none = no club and no events (Club Bonus, Instagram, Character Event, Casual Games, Triple Clash, Garden Order Goals, all event rewards). If only one is missing use off." },
        shops: { type: "string", enum: ["all", "none"], description: "none = does not buy the tickets in the Triple Clash, Match Streak and Bonus Training shops." },
        off: { type: "array", items: { type: "string" }, description: "Single sources the user does not get, by name." },
        sources: { type: "array", description: "The user's own income sources; same name replaces an example source.", items: { type: "object", properties: { name: { type: "string" }, amount: { type: "number" }, freq: { type: "string", enum: ["daily", "weekly", "biweekly", "monthly", "once"] }, date: { type: "string" } }, required: ["amount", "freq"] } },
      },
      required: ["current"],
    },
  },
  {
    name: "gacha_odds",
    description: "The site's Gacha calculator: pulls and diamonds needed for a player or a memory (average, 50 %, 90 %, guarantee) with pity, tickets and copies, and the chance with a given number of diamonds. Counts the tickets a banner gives back and its free copy at pull 200. 1 pull = 150 diamonds, on memory banners 100 (Japan server: 300 and 200, use region jp).",
    input_schema: {
      type: "object",
      properties: {
        player: { type: "string", description: "Player (sets the rarity and shows the next banner)." },
        rarity: { type: "string", enum: ["SP", "UR", "SSR", "MEMORY"], description: "If no player is given. MEMORY = memory banner (Supreme Memory)." },
        copies: { type: "number", description: "Copies wanted (default 1)." },
        pity: { type: "number", description: "Pulls already done on this banner type without a hit." },
        tickets: { type: "number", description: "Recruit tickets for this banner type." },
        pulls: { type: "number", description: "A fixed number of pulls (\"chance in 100 pulls\"): returns the chance and what they cost. Never turn pulls into diamonds yourself." },
        diamonds: { type: "number", description: "Diamonds the user has or will have: returns the chance." },
        lost_5050: { type: "boolean", description: "SSR wish banner: the last 50/50 was lost." },
        region: { type: "string", enum: ["gl", "jp"], description: "The user's server, default gl. jp = Japan server with its own prices and odds." },
      },
    },
  },
];

function runTool(name, input, now) {
  if (name === "search_wiki") { const q = String(input.query || ""); return withExtras(DATA, q, searchWiki(DATA, q)); }
  if (name === "calc_diamonds") return diamonds(DATA, input, now);
  if (name === "gacha_odds") return gacha(DATA, input, now);
  return "This tool does not exist in the web chat.";
}

// Kopfzeile "Bot reply for Emder" weg, falls Claude sie trotzdem schreibt
const HEAD = /^\s*\*?\s*(bot[- ]?(reply|antwort))\b[^\n]*$/i;
function stripHeader(text) {
  const lines = String(text || "").split("\n");
  let i = 0;
  while (i < lines.length && i < 4 && (HEAD.test(lines[i]) || !lines[i].trim())) i++;
  return lines.slice(i).join("\n").trim();
}

// ---------- Anfrage ----------
function cors(request) {
  const o = request.headers.get("Origin") || "";
  return ALLOWED_ORIGIN.test(o) ? { "Access-Control-Allow-Origin": o, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" } : {};
}
function reply(request, status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors(request) } });
}

export const onRequestOptions = ({ request }) => new Response(null, { status: 204, headers: cors(request) });

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  if (origin && !ALLOWED_ORIGIN.test(origin)) return reply(request, 403, { error: "forbidden" });
  if (env.CHAT_OFF === "1") return reply(request, 503, { error: "off" });
  if (!env.ANTHROPIC_API_KEY) return reply(request, 503, { error: "not_configured" });

  if (!env.ACCOUNTS_DB) return reply(request, 503, { error: "not_configured" });

  let question, history, image = null, client = null;
  try {
    const body = JSON.parse(await readText(request, MAX_BODY)), pic = body.image;
    question = String(body.question || "").trim();
    client = clientOf(body.client);   // die Helferfigur im HFH Client, siehe chat-api/clienttun.js
    if (pic && typeof pic.data === "string") {
      if (!/^image\/(jpeg|png|webp)$/.test(pic.media_type) || pic.data.length > 1_500_000) return reply(request, 400, { error: "bad_image" });
      image = { media_type: String(pic.media_type), data: pic.data };
    }
    history = (Array.isArray(body.history) ? body.history : []).slice(-8)
      .map((m) => `${m && m.role === "assistant" ? "Assistant" : "Visitor"}: ${String((m && m.text) || "").slice(0, 1200)}`).join("\n");
  } catch (e) { return e.message === "too_big" ? reply(request, 413, { error: "bad_image" }) : reply(request, 400, { error: "bad_request" }); }
  if (!question) return reply(request, 400, { error: "empty" });
  if (question.length > QUESTION_MAX) return reply(request, 400, { error: "too_long", max: QUESTION_MAX });

  // Erst zählen, dann die KI fragen: so kommen auch viele Anfragen zur selben Zeit nicht über die Grenzen
  const perVisitor = Number(env.CHAT_PER_VISITOR) || 15, perDay = Number(env.CHAT_PER_DAY) || 300, db = env.ACCOUNTS_DB;
  let r;
  const out = {};
  try {
    const vis = await anon(request, db, "chat");
    if (!(await take(db, vis, "chat-min", PER_MIN, 60e3))) return reply(request, 429, { error: "slow_down" });
    r = await spend(db, vis, "chat", perVisitor, perDay, (cost) => ask(env, { question, history, image, client, out, now: new Date(), cost }));
  } catch (e) {
    console.log("[chat] Zähler: " + (e && e.message));
    return reply(request, 503, { error: "busy" });
  }
  if (r.full) return reply(request, 429, r.full === "all" ? { error: "day_full" } : { error: "visitor_full", max: perVisitor });
  if (r.error) { console.log("[chat] " + r.error.message); return reply(request, 502, { error: "ai_error" }); }
  return reply(request, 200, { answer: r.answer, left: r.left, ...(out.do ? { do: out.do } : {}) });
}

async function ask(env, { question, history, image, client, out, now, cost }) {
  const model = env.CHAT_MODEL || "claude-haiku-5-5";
  const effort = env.CHAT_EFFORT || "high";
  const userText = `Earlier messages in this chat (oldest first, for context only):\n${history || "(none)"}${accountOf(client)}\n\nThe message to answer:\n${question}${image ? "\n(The message has 1 attached image, shown above.)" : ""}\n\n(Reply in ${languageOf(question) || "the language of the message to answer"}. Only its first question. Short.)`;
  const messages = [{ role: "user", content: [...(image ? [{ type: "image", source: { type: "base64", ...image } }] : []), { type: "text", text: userText }] }];
  const base = {
    model,
    max_tokens: MAX_TOKENS,
    output_config: { effort },
    tools: client ? [...TOOLS, toolOf(client)] : TOOLS,
    // System-Prompt ist immer gleich -> gecacht; der <today>-Block danach ändert sich täglich
    system: [
      { type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } },
      { type: "text", text: `<today>\n${bannerOverview(DATA, now)}\n</today>` },
      ...(client ? [{ type: "text", text: about(client) }] : []),
    ],
  };
  const call = (params) => claude(env, params, { cost });
  const textOf = (r) => r.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();

  let response;
  for (let round = 0; ; round++) {
    response = await call({ ...base, messages, ...(round >= MAX_SEARCHES ? { tool_choice: { type: "none" } } : {}) });
    if (response.stop_reason !== "tool_use") break;
    const act = client && response.content.find((b) => b.type === "tool_use" && b.name === TOOL.name), done = act && chosen(act.input, client);
    if (done) {   // eine Handlung beendet die Antwort: kein zweiter Aufruf der KI nötig
      out.do = { action: done.do, target: done.target };
      return done.say || textOf(response) || "OK!";
    }
    messages.push({ role: "assistant", content: response.content });
    const results = [];
    for (const b of response.content.filter((x) => x.type === "tool_use")) {
      let out;
      try { out = runTool(b.name, b.input || {}, now); } catch (err) { out = "Tool error: " + ((err && err.message) || err); }
      results.push({ type: "tool_result", tool_use_id: b.id, content: String(out) });
    }
    messages.push({ role: "user", content: results });
  }
  // leer oder abgelehnt: zweiter Versuch ohne Werkzeuge (wie im Bot)
  if (response.stop_reason === "refusal" || !textOf(response)) {
    const nudge = { type: "text", text: "Answer the message now in its language, as well as you can with what you know (look at the image if there is one). Do not say that someone else will reply." };
    const last = messages[messages.length - 1];
    if (last.role === "user") last.content = [...last.content, nudge];
    else messages.push({ role: "user", content: [nudge] });
    response = await call({ ...base, max_tokens: 2 * MAX_TOKENS, output_config: { effort: "low" }, messages, tool_choice: { type: "none" } });
  }
  if (response.stop_reason === "refusal") return "Sorry, I can't answer that one.";
  return stripHeader(textOf(response)) || "Sorry, I have no answer for that right now.";
}
