// Web-Chat des Fly High Hub: dieselbe KI und dasselbe Wissen wie Emders Discord-Bot (hfh-discord-bot/src/claude.js).
// Läuft als Cloudflare Pages Function unter /api/chat. Der API-Schlüssel liegt NUR als geheime Variable in Cloudflare
// (ANTHROPIC_API_KEY), nie im Repo. Kosten-Bremse: Limit pro Besucher und Tag, Limit für alle zusammen pro Tag,
// höchstens 3 Fragen pro Minute je Besucher. Die Zähler liegen im KV-Speicher CHAT_KV (ohne ihn nur im Arbeitsspeicher).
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
import { diamonds, gacha } from "../../chat-api/calc.js";

// Suchverzeichnis gleich beim Start der Instanz bauen, nicht in der ersten Anfrage
prepare(DATA);

const QUESTION_MAX = 300;
const MAX_SEARCHES = 3;
const MAX_TOKENS = 4000;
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
    description: "The site's Diamond calculator. Diamonds on a date or when a player's next banner starts (Global by default; estimated date for JP-only players), and/or the date a diamond goal is reached. Uses the site's example income of an active player unless the user gives his own sources.",
    input_schema: {
      type: "object",
      properties: {
        current: { type: "number", description: "Diamonds the user has now." },
        player: { type: "string", description: "Player whose next banner is the target date, e.g. \"Oikawa School Festival\"." },
        region: { type: "string", enum: ["gl", "jp"], description: "Banner region for player, default gl." },
        date: { type: "string", description: "Target date YYYY-MM-DD (instead of player)." },
        goal: { type: "number", description: "Diamond goal: returns the date it is reached." },
        today_done: { type: "boolean", description: "Today's rewards already collected (default true)." },
        extra_daily: { type: "number", description: "Extra diamonds per day on top (e.g. the user's own estimate)." },
        use_defaults: { type: "boolean", description: "false = only the given sources." },
        monthly_pass: { type: "number", description: "Paid Monthly Pass: diamonds per day (0 or missing = no pass)." },
        premium_pass: { type: "number", description: "Paid Premium Monthly Pass: diamonds per day (0 or missing = no pass)." },
        dailies: { type: "string", enum: ["all", "none"], description: "none = does not do the dailies (Daily Mission, Training Program, Peak Daily Challenge, Daily Comfort Pack, Quiz)." },
        ranks: { type: "string", enum: ["good", "none"], description: "Rank rewards (Peak, Triple Clash, Match Streaks, Specialty Trial): good = example values, none = gets none. For other values pass them in sources." },
        extras: { type: "string", enum: ["all", "none"], description: "Club Bonus, Instagram, Character Event, Casual Games, Triple Clash, Garden Order Goals." },
        off: { type: "array", items: { type: "string" }, description: "Single sources the user does not get, by name." },
        sources: { type: "array", description: "The user's own income sources; same name replaces an example source.", items: { type: "object", properties: { name: { type: "string" }, amount: { type: "number" }, freq: { type: "string", enum: ["daily", "weekly", "biweekly", "monthly", "once"] }, date: { type: "string" } }, required: ["amount", "freq"] } },
      },
      required: ["current"],
    },
  },
  {
    name: "gacha_odds",
    description: "The site's Gacha calculator: pulls and diamonds needed for a player (average, 50 %, 90 %, guarantee) with pity, tickets and copies, and the chance with a given number of diamonds. 1 pull = 150 diamonds.",
    input_schema: {
      type: "object",
      properties: {
        player: { type: "string", description: "Player (sets the rarity and shows the next banner)." },
        rarity: { type: "string", enum: ["SP", "UR", "SSR"], description: "If no player is given." },
        copies: { type: "number", description: "Copies wanted (default 1)." },
        pity: { type: "number", description: "Pulls already done on this banner type without a hit." },
        tickets: { type: "number", description: "Recruit tickets for this banner type." },
        diamonds: { type: "number", description: "Diamonds the user has or will have: returns the chance." },
        lost_5050: { type: "boolean", description: "SSR wish banner: the last 50/50 was lost." },
        region: { type: "string", enum: ["gl", "jp"] },
      },
    },
  },
];

function runTool(name, input, now) {
  if (name === "search_wiki") return searchWiki(DATA, String(input.query || ""));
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

// ---------- Limits ----------
const mem = new Map(); // Ersatz ohne KV und Minuten-Bremse (nur pro Cloudflare-Instanz)
async function visitorId(request, day) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + "|" + day + "|fly-high-hub"));
  return [...new Uint8Array(buf)].slice(0, 12).map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function getCount(env, key) {
  if (env.CHAT_KV) return Number(await env.CHAT_KV.get(key)) || 0;
  return mem.get(key) || 0;
}
async function setCount(env, key, n) {
  if (env.CHAT_KV) await env.CHAT_KV.put(key, String(n), { expirationTtl: 2 * 86400 });
  else mem.set(key, n);
}
function burstOk(vis) {
  const now = Date.now(), k = "m:" + vis, list = (mem.get(k) || []).filter((t) => now - t < 60000);
  if (list.length >= 3) return false;
  list.push(now); mem.set(k, list);
  if (mem.size > 5000) mem.clear();
  return true;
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

  let body;
  try { body = await request.json(); } catch { return reply(request, 400, { error: "bad_request" }); }
  const question = String(body.question || "").trim();
  if (!question) return reply(request, 400, { error: "empty" });
  if (question.length > QUESTION_MAX) return reply(request, 400, { error: "too_long", max: QUESTION_MAX });
  let image = null;
  if (body.image && typeof body.image.data === "string") {
    if (!/^image\/(jpeg|png|webp)$/.test(body.image.media_type) || body.image.data.length > 1_500_000) return reply(request, 400, { error: "bad_image" });
    image = { media_type: body.image.media_type, data: body.image.data };
  }
  const history = (Array.isArray(body.history) ? body.history : []).slice(-8)
    .map((m) => `${m && m.role === "assistant" ? "Assistant" : "Visitor"}: ${String((m && m.text) || "").slice(0, 1200)}`).join("\n");

  // Limits prüfen und gleich zählen (auch parallele Anfragen)
  const now = new Date(), day = now.toISOString().slice(0, 10);
  const vis = await visitorId(request, day);
  if (!burstOk(vis)) return reply(request, 429, { error: "slow_down" });
  const perVisitor = Number(env.CHAT_PER_VISITOR) || 15, perDay = Number(env.CHAT_PER_DAY) || 300;
  const kv = `v:${day}:${vis}`, ka = `all:${day}`;
  const [nv, na] = await Promise.all([getCount(env, kv), getCount(env, ka)]);
  if (na >= perDay) return reply(request, 429, { error: "day_full" });
  if (nv >= perVisitor) return reply(request, 429, { error: "visitor_full", max: perVisitor });
  await Promise.all([setCount(env, kv, nv + 1), setCount(env, ka, na + 1)]);

  try {
    const answer = await ask(env, { question, history, image, now });
    return reply(request, 200, { answer, left: Math.max(0, perVisitor - nv - 1) });
  } catch (e) {
    console.log("[chat] " + (e && e.message));
    // Fehler zählt nicht gegen das Limit
    await Promise.all([setCount(env, kv, nv), setCount(env, ka, na)]).catch(() => {});
    return reply(request, 502, { error: "ai_error" });
  }
}

async function ask(env, { question, history, image, now }) {
  const model = env.CHAT_MODEL || "claude-haiku-5-5";
  const effort = env.CHAT_EFFORT || "high";
  const userText = `Earlier messages in this chat (oldest first, for context only):\n${history || "(none)"}\n\nThe message to answer:\n${question}${image ? "\n(The message has 1 attached image, shown above.)" : ""}\n\n(Reply in the language of the message to answer. Only its first question. Short.)`;
  const messages = [{ role: "user", content: [...(image ? [{ type: "image", source: { type: "base64", ...image } }] : []), { type: "text", text: userText }] }];
  const base = {
    model,
    max_tokens: MAX_TOKENS,
    output_config: { effort },
    tools: TOOLS,
    // System-Prompt ist immer gleich -> gecacht; der <today>-Block danach ändert sich täglich
    system: [
      { type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } },
      { type: "text", text: `<today>\n${bannerOverview(DATA, now)}\n</today>` },
    ],
  };
  const call = async (params) => {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify(params),
    });
    if (!r.ok) throw new Error(`Anthropic ${r.status}: ${(await r.text()).slice(0, 300)}`);
    return r.json();
  };
  const textOf = (r) => r.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();

  let response;
  for (let round = 0; ; round++) {
    response = await call({ ...base, messages, ...(round >= MAX_SEARCHES ? { tool_choice: { type: "none" } } : {}) });
    if (response.stop_reason !== "tool_use") break;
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
