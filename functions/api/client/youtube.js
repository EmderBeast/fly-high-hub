// Neueste Videos der Haikyu-Fly-High-YouTuber und wer gerade live ist, für die Startseite des HFH Client (22.12.2026).
// Der Discord-Bot fragt YouTube ohnehin für das Forum #youtube ab (Kanäle: tools/discord/youtube.json) und meldet den Stand hierher.
// So braucht der Hub selbst keine Anfragen an YouTube und der Client nur eine an den Hub.
//   GET /api/client/youtube   öffentlich → {t, videos:[{id, title, ch, lang, t}], live:[{id, title, ch, lang, t}]}
//                             neueste zuerst; t = Zeit in ms (Video: veröffentlicht, live: Beginn)
//   PUT /api/client/youtube   nur der Bot (wie /api/bot) {videos:[…], live:[…]}   ersetzt den ganzen Stand
// Der Bot meldet alle paar Minuten, auch wenn sich nichts ändert. Bleibt er länger als LIVE_TTL stumm, zeigt der Hub
// niemanden mehr als live an, statt einen beendeten Stream stehen zu lassen. Die Videos bleiben.
import { isBot } from "../../../chat-api/bot.js";

const LIVE_TTL = 15 * 60e3, MAX_VIDEOS = 40, MAX_LIVE = 20, MAX_BODY = 60_000;
const SCHEMA = `CREATE TABLE IF NOT EXISTS client_youtube (id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL, t INTEGER NOT NULL)`;
let schemaOk = null;
const ensure = db => schemaOk || (schemaOk = db.prepare(SCHEMA).run().catch(e => { schemaOk = null; throw e; }));
const json = (d, s = 200, cache = "no-store") => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": cache } });
const err = (m, s = 400) => json({ error: m }, s);
const str = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n) : "";

// Nur Einträge mit gültiger YouTube-ID, jede ID einmal, neueste zuerst. Der Client baut Link und Vorschaubild aus der ID.
function clean(list, max, now) {
  const seen = new Set(), out = [];
  for (const v of list) {
    if (!v || typeof v.id !== "string" || !/^[\w-]{11}$/.test(v.id) || seen.has(v.id)) continue;
    const title = str(v.title, 160), ch = str(v.ch, 60), t = Math.floor(+v.t);
    if (!title || !ch || !(t > 0)) continue;
    seen.add(v.id);
    out.push({ id: v.id, title, ch, lang: /^[a-z]{2}$/.test(v.lang) ? v.lang : "en", t: Math.min(t, now) });
  }
  return out.sort((a, b) => b.t - a.t).slice(0, max);
}

export async function onRequest({ request: req, env }) {
  const db = env.ACCOUNTS_DB; if (!db) return err("off", 503);
  try {
    const now = Date.now();
    if (req.method === "GET") {
      await ensure(db);
      const row = await db.prepare(`SELECT data, t FROM client_youtube WHERE id = 1`).first();
      if (!row) return json({ t: 0, videos: [], live: [] });
      const d = JSON.parse(row.data);
      return json({ t: row.t, videos: d.videos, live: now - row.t < LIVE_TTL ? d.live : [] }, 200, "public, max-age=60");
    }
    if (req.method !== "PUT") return err("method", 405);
    if (!(await isBot(req, env))) return err("bot_only", 401);
    const text = await req.text(); if (text.length > MAX_BODY) return err("too_big", 413);
    let b; try { b = JSON.parse(text); } catch (e) { return err("bad_json"); }
    if (!b || !Array.isArray(b.videos) || !Array.isArray(b.live)) return err("bad_body");
    const d = { videos: clean(b.videos, MAX_VIDEOS, now), live: clean(b.live, MAX_LIVE, now) };
    await ensure(db);
    await db.prepare(`INSERT INTO client_youtube (id, data, t) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, t = excluded.t`)
      .bind(JSON.stringify(d), now).run();
    return json({ ok: true, videos: d.videos.length, live: d.live.length });
  } catch (e) { console.error("youtube", e); return err("server", 500); }
}
