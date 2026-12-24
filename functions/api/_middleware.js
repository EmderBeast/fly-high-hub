// Liegt vor jedem Dienst unter /api/ (23.12.2026). Wirft ein Dienst einen Fehler, kommt trotzdem JSON zurück statt Cloudflares
// HTML-Fehlerseite, und der Fehler steht im Cloudflare-Protokoll. Nötig, weil "return handler(…)" ohne await an einem try/catch
// im Dienst selbst vorbeigeht. Jede Antwort sagt dem Browser außerdem, dass sie nur das ist, was in content-type steht (_headers gilt hier nicht).
import { addError, isPreview } from "../../chat-api/status.js";

export async function onRequest({ request, env, next, waitUntil, data }) {
  let r;
  try { r = await next(); }
  catch (e) {
    console.log(`[api] ${request.method} ${new URL(request.url).pathname}: ${(e && e.stack) || e}`);
    r = Response.json({ error: "server" }, { status: 500, headers: { "cache-control": "no-store" } });
  }
  countError({ request, env, waitUntil }, data && data.failed ? 500 : r.status);
  try { r.headers.set("x-content-type-options", "nosniff"); }
  catch (e) { r = new Response(r.body, r); r.headers.set("x-content-type-options", "nosniff"); }   // Weiterleitungen haben feste Kopfzeilen: Kopie
  return r;
}

/** Fehler zählen für /status/ (chat-api/status.js), je Stunde und Dienst. Läuft nebenher: niemand wartet darauf, und die Antwort bleibt, wie
 *  sie ist. 503 (abgeschaltet, gerade viel los), 504 (Discord antwortet nicht) und 507 (Speicher voll) sind gewollte Antworten und zählen nicht.
 *  Antwortet ein Dienst trotz eines Fehlers mit etwas anderem (Anmelden: zurück in den Hub), sagt er es mit data.failed = true. */
function countError({ request, env, waitUntil }, status) {
  try {
    if (status < 500 || [503, 504, 507].includes(status) || !env.ACCOUNTS_DB || isPreview(request.url)) return;
    waitUntil(addError(env.ACCOUNTS_DB, request));
  } catch (e) { /* zählen darf nie stören */ }
}
