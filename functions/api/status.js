// Zustand des Hubs für die Seite /status/ und den Alarm auf GitHub (23.12.2026). Was ein Teil ist und wie er beurteilt wird: chat-api/status.js.
//   GET /api/status → {at, state, parts:[{id, state, code, at, since, …}], log:[{part, state, code, from, to}]|null, first}
//        state   ok | warn | down | unknown, oben der schlechteste von allen; code = kurzes Wort für den Text auf der Seite
//        log     letzte Ausfälle und Hinweise, to = null: dauert noch an; null = Verlauf gerade nicht lesbar
//        until   nur bei der Datenbank, wenn ihr Tageslimit erreicht oder nah ist: dann beginnt es neu. Wie viel verbraucht ist, steht nur unter more
//        more    nur für Emder (angemeldet, wie /api/client/review): Stand und Läufe des Bots, Größe und Verbrauch der Datenbank, Fehler je Dienst.
//                Nur dann stehen auch seine Server unter parts und log
//        own     für alle anderen: [{state, since, log}] je Teil, den nur Emder sieht, ohne zu sagen, was es ist. Braucht der Alarm auf GitHub
//        who     "unknown", wenn jemand angemeldet sein könnte, die Datenbank aber nicht sagen konnte, wer es ist. Sonst fehlt es
// Antwortet auch dann mit 200, wenn die Datenbank ausfällt: Der Ausfall steht im Inhalt.
import { check, forAll, late } from "../../chat-api/status.js";
import { cookie } from "../../chat-api/cookie.js";
import { userOf } from "../../chat-api/people.js";
import { isAdmin } from "./client/review.js";
import { SECOND } from "./client/feedback.js";

const KEEP_MS = 20e3, OLD_MS = 60e3;
// Gemerkt wird nur ein fertiges Ergebnis, nie ein laufendes: niemand wartet auf einen fremden, abgebrochenen Aufruf. Rechnet gerade
// jemand neu (busy), bekommen die anderen solange den letzten Stand, wenn er noch keine Minute alt ist.
export const mem = { out: null, busy: 0 };

const json = (d, status, cache) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": cache } });

export async function onRequest(ctx) {
  const r = await answer(ctx);
  if (ctx.request.headers.get("origin") === SECOND) { r.headers.set("access-control-allow-origin", SECOND); r.headers.set("vary", "origin"); }   // dieselbe Seite, aber ohne Dienste
  return r;
}
async function answer({ request: req, env }) {
  if (req.method !== "GET" && req.method !== "HEAD") return json({ error: "method" }, 405, "no-store");
  const now = Date.now(), age = mem.out ? now - mem.out.at : Infinity;
  if (age < 0 || age >= (now - mem.busy < 10e3 ? OLD_MS : KEEP_MS)) {
    mem.busy = now;
    try { const out = await check(env, new URL(req.url).origin); if (!mem.out || out.at >= mem.out.at) mem.out = out; }   // wer lange brauchte, überschreibt nichts Neueres
    finally { if (mem.busy === now) mem.busy = 0; }
  }
  const open = forAll(mem.out), broken = open.parts.some(p => p.id === "db" && ["no_answer", "limit"].includes(p.code));   // geht nur Speichern nicht, lässt sich trotzdem nachsehen, wer fragt
  let me = null;
  if (cookie(req, "hfh_s")) try { if (broken) throw new Error("no_db"); me = await late(userOf(req, env), 3000); } catch (e) { return json({ ...open, who: "unknown" }, 200, "private, no-store"); }
  if (await isAdmin(me && me.id, env)) return json(mem.out, 200, "private, no-store");
  return json(open, 200, "public, max-age=15");
}
