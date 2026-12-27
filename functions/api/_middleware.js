import { deny } from "../../chat-api/access.js";
// Liegt vor jedem Dienst unter /api/ (23.12.2026). Wirft ein Dienst einen Fehler, kommt trotzdem JSON zurück statt Cloudflares
// HTML-Fehlerseite, und der Fehler steht im Cloudflare-Protokoll. Nötig, weil "return handler(…)" ohne await an einem try/catch
// im Dienst selbst vorbeigeht. Jede Antwort sagt dem Browser außerdem, dass sie nur das ist, was in content-type steht (_headers gilt hier nicht).
// Seit 24.12.2026 zählt diese Datei auch mit, was die Datenbank verbraucht, und sagt es, wenn ihr Tageslimit erreicht ist (chat-api/quota.js).
import { addError, isPreview } from "../../chat-api/status.js";
import { watch, isFull, fullSince, midnight, due } from "../../chat-api/quota.js";

export async function onRequest({ request, env, next, waitUntil, data }) {
  const start = Date.now(); let r, until;
  try { watch(env); } catch (e) { /* zählen darf nie stören */ }
  try { r = await deny(request, env) || await next(); }
  catch (e) {
    console.log(`[api] ${request.method} ${new URL(request.url).pathname}: ${(e && e.stack) || e}`);
    r = Response.json({ error: "server" }, { status: 500, headers: { "cache-control": "no-store" } }); until = isFull(e) ? midnight() : 0;
  }
  // Hat der Dienst den Fehler selbst zu einer Antwort gemacht, verrät er den Grund nicht. Dann gilt, was die Datenbank seitdem gemeldet hat
  if ([500, 503].includes(r.status) && (until ??= fullSince(start))) r = await limited(r, until);
  after({ request, env, waitUntil }, data && data.failed ? 500 : r.status);
  try { r.headers.set("x-content-type-options", "nosniff"); }
  catch (e) { r = new Response(r.body, r); r.headers.set("x-content-type-options", "nosniff"); }   // Weiterleitungen haben feste Kopfzeilen: Kopie
  return r;
}

/** Die Datenbank lehnt heute alles ab: 503 {error, limit: "db", until}, until = ab wann es wieder geht. Nennt der Dienst dafür schon ein eigenes Wort
 *  (503), bleibt es stehen, denn danach richten sich veröffentlichte Fassungen von Client, App und Bot. Sonst heißt es "db_limit". */
async function limited(r, until) {
  const old = r.status === 503 ? await r.json().catch(() => null) : null, h = new Headers(r.headers);
  h.delete("content-length"); h.set("content-type", "application/json; charset=utf-8"); h.set("cache-control", "no-store");
  return new Response(JSON.stringify({ error: "db_limit", ...old, limit: "db", until }), { status: 503, headers: h });
}

/** Zählen für /status/: Fehler je Stunde und Dienst (chat-api/status.js) und den Verbrauch der Datenbank (quota.js). Läuft nebenher: niemand wartet darauf,
 *  und die Antwort bleibt, wie sie ist. 503 (abgeschaltet, gerade viel los, Tageslimit), 504 (Discord antwortet nicht) und 507 (Speicher voll) sind
 *  gewollte Antworten und zählen nicht. Antwortet ein Dienst trotz eines Fehlers mit etwas anderem (Anmelden: zurück in den Hub), sagt er es mit
 *  data.failed = true. */
function after({ request, env, waitUntil }, status) {
  try {
    if (!env.ACCOUNTS_DB || isPreview(request.url)) return;
    if (status >= 500 && ![503, 504, 507].includes(status)) waitUntil(addError(env.ACCOUNTS_DB, request));
    const job = due(env.ACCOUNTS_DB); if (job) waitUntil(job);
  } catch (e) { /* zählen darf nie stören */ }
}
