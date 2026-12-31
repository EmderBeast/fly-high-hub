// Teilen-Links je Hub-Tab: /p/<app>/<seite>, z. B. /p/cc/lineup (16.12.2026).
// Discord & Co. sehen den Teil nach "#" nicht: https://fly-high-hub.pages.dev/#cc/lineup zeigte nur die Startseiten-Vorschau.
// Diese Seite liefert eigene Vorschau-Tags für genau diesen Tab (Titel, Kurztext, Screenshot) und, wenn es das Erklärvideo
// des Tabs schon gibt, og:video (Discord spielt es direkt im Chat ab). Menschen werden sofort auf /#<app>/<seite> weitergeleitet.
// Daten: discord/tabs.json (tools/video/tab/tabs-json.cjs: Name, Text, Video-id, Länge d, Größe b, Bild).
import { buildPage, parseBuild } from "../../tools/pot/mem/link.js";
import { page } from "../../chat-api/page.js";
import { watch, hubOpen } from "../../chat-api/video-watch.js";
const refQuery = (req, url) => {
  let r = (url.searchParams.get("ref") || url.searchParams.get("utm_source") || "").toLowerCase().replace(/[^a-z0-9._\-]/g, "").slice(0, 32);
  if (!r) { try { const h = new URL(req.headers.get("referer") || "").hostname; if (h && !/fly-high-hub/.test(h)) r = h.replace(/[^a-z0-9._\-]/g, "").slice(0, 32); } catch (e) {} }
  return r ? "?ref=" + r : "";
};
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const json = async (env, origin, p) => { try { const r = await env.ASSETS.fetch(new URL(p, origin)); return r.ok ? await r.json() : null; } catch (e) { return null; } };

export async function onRequest({ request, env, params }) {
  const url = new URL(request.url), parts = [].concat(params.path || []).map(x => String(x).toLowerCase().replace(/[^a-z0-9\-]/g, "")).filter(Boolean);
  const tab = parts.slice(0, 2).join("/"), rest = parts.slice(2).join("/");   // /p/wiki/players/… → Rest wird an den Hash gehängt
  const hash = "#" + (tab || "") + (rest ? "/" + rest : ""), go = `${url.origin}/${refQuery(request, url)}${tab ? hash : ""}`;
  // 20.12.2026: eine Karte in den Potentials (/p/peak/potentials/5303 …) zeigt das Bild ihres Builds statt des Tab-Videos
  const bp = rest ? parseBuild(parts) : null, br = bp ? await buildPage(request, env, bp[0], bp[1]) : null;
  if (br) return br;
  const tabs = (await json(env, url.origin, "/discord/tabs.json")) || {}, t = tabs.tabs && tabs.tabs[tab];
  if (!t) return Response.redirect(go, 302);
  // Tab-Videos sind klein genug (< 24 MiB) für Discords Vorschaufenster: direkt die Fassung mit Frauenstimme (Standard auf der Seite)
  const v = t.vid ? { d: t.d || 0, full: { u: `wiki/vid/${t.vid}-f.mp4`, b: t.b || 0, w: 1920, h: 1080 } } : null;
  const title = `${t.en} – Fly High Hub`, img = `${url.origin}/${t.img || "img/share/wiki-home.jpg?v=873d61"}`;
  const mins = v && v.d ? ` · ${Math.floor(v.d / 60)}:${String(v.d % 60).padStart(2, "0")} min video` : "";
  const desc = `${t.den}${v ? " Tap play to see how this page works" + mins + "." : ""}`;
  const video = v ? `${url.origin}/${v.full.u}?v=${v.full.b}` : "", w = v ? v.full.w || 1280 : 0, h = v ? v.full.h || 720 : 0;
  const vt = v ? `<meta property="og:type" content="video.other">
<meta property="og:video" content="${esc(video)}"><meta property="og:video:url" content="${esc(video)}"><meta property="og:video:secure_url" content="${esc(video)}">
<meta property="og:video:type" content="video/mp4"><meta property="og:video:width" content="${w}"><meta property="og:video:height" content="${h}">
<meta name="twitter:card" content="player"><meta name="twitter:player" content="${esc(video)}"><meta name="twitter:player:stream" content="${esc(video)}">
<meta name="twitter:player:stream:content_type" content="video/mp4"><meta name="twitter:player:width" content="${w}"><meta name="twitter:player:height" content="${h}">`
    : `<meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">`;
  // Tab-Videos sind frei (chat-api/video-free.js): Wer den Tab noch nicht öffnen darf, sieht das Video gleich hier
  const app = parts[0] || "", feature = "hub." + (["cc", "peak", "wiki", "me", "pot", "reso", "scan", "com"].includes(app) ? app : "home");
  const free = ["wiki/team-builder", "wiki/exercising-questions", "client/download", "client/tests"].includes(tab);   // ohne Sim Access offen (hub/free.js)
  const here = !!v && !free && !(await hubOpen(request, env, feature) && await hubOpen(request, env));
  return page(n => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<meta property="og:site_name" content="Fly High Hub"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url.origin + "/p/" + tab)}"><meta property="og:image" content="${esc(img)}">
<meta property="og:image:width" content="1280"><meta property="og:image:height" content="720"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:image" content="${esc(img)}">
${vt}
<meta name="theme-color" content="#f5a524">${here ? "" : `<meta http-equiv="refresh" content="0;url=${esc(go)}">`}<link rel="canonical" href="${esc(url.origin + "/" + hash)}"><link rel="icon" href="/favicon.ico">
</head><body style="background:#0c0c10;color:#cdcdd9;font:16px system-ui,sans-serif;padding:32px">
${here ? watch({ title, video, img }) : `<p>Opening <a style="color:#f5a524" href="${esc(go)}">${esc(t.en)}</a> on the Fly High Hub …</p>
<script nonce="${n}">location.replace(${JSON.stringify(go)});</script>`}</body></html>`, { embed: true, watch: here });
}
