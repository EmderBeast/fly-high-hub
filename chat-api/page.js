// Kleine Seiten, die ein Dienst selbst baut (/b, /t, /v, /p): Discord, X & Co. lesen daraus die Vorschau, Menschen landen gleich im Hub.
// _headers gilt nur für Dateien, deshalb bekommen sie ihre Schutz-Regeln hier. (23.12.2026)
//   return page(n => `<!DOCTYPE html>… <script nonce="${n}">…</script>`);   nur dieses Skript läuft, geladen wird nur vom Hub
//   return page(n => …, { embed: true });      Seiten mit Video dürfen auch andere einbetten (X zeigt darin den Player)
//   return page(n => …, { watch: true });      die Seite spielt das Video selbst ab, der Inhalt hängt vom Besucher ab
export function page(build, { embed = false, watch = false } = {}) {
  const n = crypto.randomUUID().replace(/-/g, "");
  return new Response(build(n), { headers: {
    "content-type": "text/html; charset=utf-8", "cache-control": watch ? "private, no-store" : "public, max-age=300",
    "content-security-policy": `default-src 'none'; script-src 'nonce-${n}'; style-src 'unsafe-inline'; img-src 'self'${watch ? "; media-src 'self'" : ""}; base-uri 'none'; form-action 'none'${embed ? "" : "; frame-ancestors 'self'"}`,
    "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin" } });
}
