// Liegt vor jedem Dienst unter /api/ (23.12.2026). Wirft ein Dienst einen Fehler, kommt trotzdem JSON zurück statt Cloudflares
// HTML-Fehlerseite, und der Fehler steht im Cloudflare-Protokoll. Nötig, weil "return handler(…)" ohne await an einem try/catch
// im Dienst selbst vorbeigeht.
export async function onRequest({ request, next }) {
  try { return await next(); }
  catch (e) {
    console.log(`[api] ${request.method} ${new URL(request.url).pathname}: ${(e && e.stack) || e}`);
    return Response.json({ error: "server" }, { status: 500, headers: { "cache-control": "no-store" } });
  }
}
