// Kurzlink für geteilte Teams: /t/<id> (15.12.2026). Liefert eine kleine Seite mit Vorschau-Daten (Titel + Teambild) für
// Discord, X & Co. und leitet Menschen gleich in den Hub weiter (#t/<id>, die Hülle holt das Team und öffnet den CC-Simulator).
// Herkunft für die Besucherzählung (hub/stats.js) mitgeben: ?ref=… aus dem Link, sonst die Seite, von der man kam
const refQuery = (req, url) => {
  let r = (url.searchParams.get("ref") || url.searchParams.get("utm_source") || "").toLowerCase().replace(/[^a-z0-9._\-]/g, "").slice(0, 32);
  if (!r) { try { const h = new URL(req.headers.get("referer") || "").hostname; if (h && !/fly-high-hub/.test(h)) r = h.replace(/[^a-z0-9._\-]/g, "").slice(0, 32); } catch (e) {} }
  return r ? "?ref=" + r : "";
};
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export async function onRequest(ctx) {
  const { request: req, env, params } = ctx, url = new URL(req.url), id = String(params.id || "");
  if (!/^[a-z2-9]{7}$/.test(id)) return Response.redirect(url.origin + "/", 302);
  let row = null;
  try { if (env.ACCOUNTS_DB) row = await env.ACCOUNTS_DB.prepare(`SELECT name, app, mime, img IS NOT NULL AS has FROM shares WHERE id = ?`).bind(id).first(); } catch (e) { row = null; }
  const target = url.origin + "/" + refQuery(req, url) + "#t/" + id;
  if (!row) return Response.redirect(url.origin + "/", 302);
  const what = row.app === "peak" ? "Peak team" : "Club Contest team";
  const title = `${row.name} – ${what} | Fly High Hub`, desc = `Open this ${what} in the Fly High Hub simulator for Haikyu!! FLY HIGH: simulate it, improve it, compare it with your own cards.`;
  const img = row.has ? `${url.origin}/api/share/${id}.jpg` : `${url.origin}/img/share/wiki-home.jpg`;
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">
<meta property="og:url" content="${esc(url.origin + "/t/" + id)}"><meta property="og:site_name" content="Fly High Hub"><meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#36b3c6"><meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0;url=${esc(target)}"><link rel="icon" href="/favicon.ico"></head>
<body style="background:#07141c;color:#fff;font:16px Arial,sans-serif;text-align:center;padding:40px">
<p>Opening <b>${esc(row.name)}</b> in the Fly High Hub …</p><p><a style="color:#63d4e2" href="${esc(target)}">Continue</a></p>
<script>location.replace(${JSON.stringify(target)});</script></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" } });
}
