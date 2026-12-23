// Liegt vor jedem Dienst unter /api/ (23.12.2026). Wirft ein Dienst einen Fehler, kommt trotzdem JSON zurück statt Cloudflares
// HTML-Fehlerseite, und der Fehler steht im Cloudflare-Protokoll. Nötig, weil "return handler(…)" ohne await an einem try/catch
// im Dienst selbst vorbeigeht. Jede Antwort sagt dem Browser außerdem, dass sie nur das ist, was in content-type steht (_headers gilt hier nicht).
import { addError } from "../../chat-api/status.js";

export async function onRequest(ctx) {
  const { request, next } = ctx; let r;
  try { r = await next(); }
  catch (e) {
    console.log(`[api] ${request.method} ${new URL(request.url).pathname}: ${(e && e.stack) || e}`);
    r = Response.json({ error: "server" }, { status: 500, headers: { "cache-control": "no-store" } });
  }
  countError(ctx, r);
  try { r.headers.set("x-content-type-options", "nosniff"); }
  catch (e) { r = new Response(r.body, r); r.headers.set("x-content-type-options", "nosniff"); }   // Weiterleitungen haben feste Kopfzeilen: Kopie
  return r;
}

/** Fehler zählen für /status/ (chat-api/status.js), je Stunde und Dienst. Läuft nebenher: niemand wartet darauf, und die Antwort bleibt, wie
 *  sie ist. 503 (abgeschaltet, gerade viel los) und 507 (Speicher voll) sind gewollte Antworten und zählen nicht. */
function countError(ctx, { status }) {
  try {
    if (status >= 500 && status !== 503 && status !== 507 && ctx.env.ACCOUNTS_DB) ctx.waitUntil(addError(ctx.env.ACCOUNTS_DB, new URL(ctx.request.url).pathname));
  } catch (e) { /* zählen darf nie stören */ }
}
