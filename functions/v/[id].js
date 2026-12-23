// Teil-Links für Videos: /v/<id> (14.12.2026).
// Discord, WhatsApp & Co. sehen den Teil nach "#" nicht und zeigten bei #video/<id> nur die Startseite.
// Diese Seite liefert eigene Vorschau-Tags mit og:video (mp4, Discord spielt es direkt im Chat ab) und
// schickt Menschen per Weiterleitung auf die Videoseite im Hub (#video/<id>).
// Daten: discord/videos.json (tools/discord/dcvid.cjs): Titel, Länge, full = eine mp4 <= 24 MiB.
// Herkunft für die Besucherzählung (hub/stats.js) mitgeben: ?ref=… aus dem Link, sonst die Seite, von der man kam
const refQuery = (req, url) => {
  let r = (url.searchParams.get("ref") || url.searchParams.get("utm_source") || "").toLowerCase().replace(/[^a-z0-9._\-]/g, "").slice(0, 32);
  if (!r) { try { const h = new URL(req.headers.get("referer") || "").hostname; if (h && !/fly-high-hub/.test(h)) r = h.replace(/[^a-z0-9._\-]/g, "").slice(0, 32); } catch (e) {} }
  return r ? "?ref=" + r : "";
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Ersetzte Videos: schon geteilte /v/-Links zeigen die neue Fassung (wie VIDALIAS in wiki/lib/wiki.js)
const ALIAS = { "peak-team-nekoma-2026-12-23-v3": "peak-team-nekoma-2026-12-23-v4", "sp-6101-2026-12-13": "sp-6101-2026-12-23", "sp-long-2026-12-13": "sp-long-2026-12-23", "peak-team-nekoma-2026-12-14": "peak-team-nekoma-2026-12-23-v4", "peak-team-nekoma-2026-12-16": "peak-team-nekoma-2026-12-23-v4", "peak-team-nekoma-2026-12-22": "peak-team-nekoma-2026-12-23-v4", "peak-team-nekoma-2026-12-23": "peak-team-nekoma-2026-12-23-v4", "peak-team-nekoma-2026-12-23-v2": "peak-team-nekoma-2026-12-23-v4" };

export async function onRequest({ request, env, params }) {
  const url = new URL(request.url);
  let id = String(params.id || "").replace(/[^\w.\-]/g, "");
  let v = null;
  try {
    const r = await env.ASSETS.fetch(new URL("/discord/videos.json", url.origin));
    if (r.ok) { const all = (await r.json()).videos || {};
      if (all[ALIAS[id]]) id = ALIAS[id];   // erst wenn die neue Discord-Fassung gebaut ist
      v = all[id] || null; }
  } catch (e) {}
  const t = /^\d+$/.test(url.searchParams.get("t") || "") ? url.searchParams.get("t") : "";   // ?t=98: Kapitel, springt auf der Seite an die Stelle
  const target = `${url.origin}/#video/${encodeURIComponent(id)}${t ? "/" + t : ""}`, go = `${url.origin}/${refQuery(request, url)}#video/${encodeURIComponent(id)}${t ? "/" + t : ""}`;
  if (!v || !v.full) return Response.redirect(go, 302);
  const title = v.t || id, video = `${url.origin}/${v.full.u}?v=${v.full.b}`, img = `${url.origin}/wiki/vid/${id}.jpg`;
  const mins = v.d ? `${Math.floor(v.d / 60)}:${String(v.d % 60).padStart(2, "0")} min · ` : "";
  const desc = `${mins}Fly High Hub video by Emder. Tap play to watch it right here, or open it on the Hub.`;
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>${esc(title)} · Fly High Hub</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:site_name" content="Fly High Hub">
<meta property="og:type" content="video.other">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url.origin + url.pathname)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:width" content="1920"><meta property="og:image:height" content="1080">
<meta property="og:video" content="${esc(video)}">
<meta property="og:video:url" content="${esc(video)}">
<meta property="og:video:secure_url" content="${esc(video)}">
<meta property="og:video:type" content="video/mp4">
<meta property="og:video:width" content="${v.full.w || 1280}"><meta property="og:video:height" content="${v.full.h || 720}">
<meta name="twitter:card" content="player">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:image" content="${esc(img)}">
<meta name="twitter:player" content="${esc(video)}">
<meta name="twitter:player:stream" content="${esc(video)}">
<meta name="twitter:player:stream:content_type" content="video/mp4">
<meta name="twitter:player:width" content="${v.full.w || 1280}"><meta name="twitter:player:height" content="${v.full.h || 720}">
<meta name="theme-color" content="#a855f7">
<meta http-equiv="refresh" content="0;url=${esc(go)}">
<link rel="canonical" href="${esc(target)}">
</head><body style="font-family:system-ui;background:#111;color:#eee;padding:24px">
<p><a href="${esc(go)}" style="color:#c4b5fd">${esc(title)}</a> – opening the video on the Fly High Hub …</p>
<script>location.replace(${JSON.stringify(go)});</script>
</body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300" } });
}
