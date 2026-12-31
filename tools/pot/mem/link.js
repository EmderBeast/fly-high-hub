// Build-Link je Karte (20.12.2026, Emder: „einen extra Link nur für die Potentials von dem Charakter, und wenn ich den auf Discord
// schicke, erscheint darunter wie bei den Videos ein Bild vom Build“). Gemeinsam für functions/b/[[path]].js (/b/<cc|peak>/<id>) und
// functions/p/[[path]].js (/p/cc/potentials/<id>, /p/peak/potentials/<id>, /p/pot/perfect[-peak]/<id>).
// Discord & Co. bekommen Titel, Kurztext und das Bild img/build/<cc|peak>/<id>.jpg (tools/pot/mem/shots.cjs, Liste img/build/index.json);
// Menschen werden sofort auf die Karte im Hub weitergeleitet (#cc/potentials/<id> bzw. #peak/potentials/<id>).
import { page } from "../../../chat-api/page.js";
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// Kurztext mit Zeilen (Sets / Main stats / Substats / Memory): Discord zeigt die Zeilenumbrüche aus og:description
const escN = (s) => esc(s).replace(/\n/g, "&#10;");
const refQuery = (req, url) => {
  let r = (url.searchParams.get("ref") || url.searchParams.get("utm_source") || "").toLowerCase().replace(/[^a-z0-9._\-]/g, "").slice(0, 32);
  if (!r) { try { const h = new URL(req.headers.get("referer") || "").hostname; if (h && !/fly-high-hub/.test(h)) r = h.replace(/[^a-z0-9._\-]/g, "").slice(0, 32); } catch (e) {} }
  return r ? "?ref=" + r : "";
};
// mode "cc" | "peak", id = card id (number). Returns a Response, or null when the card has no build picture.
export async function buildPage(request, env, mode, id) {
  const url = new URL(request.url);
  let list = null;
  try { const r = await env.ASSETS.fetch(new URL("/img/build/index.json", url.origin)); list = r.ok ? await r.json() : null; } catch (e) { list = null; }
  const e = list && list[mode] && list[mode][id];
  const hash = `#${mode === "peak" ? "peak" : "cc"}/potentials/${id}`, go = `${url.origin}/${refQuery(request, url)}${hash}`;
  if (!e) return null;
  const what = mode === "peak" ? "Peak build" : "Club Contest build";
  const title = `${e.t} – ${what} | Fly High Hub`, img = `${url.origin}/img/build/${mode}/${id}.jpg?v=${e.h || e.b || 0}`;   // neuer Inhalt = neue Adresse, sonst zeigt Discord das alte Bild aus seinem Speicher
  return page(n => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${escN(e.d)}">
<meta property="og:site_name" content="Fly High Hub"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${escN(e.d)}">
<meta property="og:url" content="${esc(url.origin + "/b/" + mode + "/" + id)}"><meta property="og:image" content="${esc(img)}"><meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(e.t + " – " + what)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${escN(e.d)}"><meta name="twitter:image" content="${esc(img)}">
<meta name="theme-color" content="${mode === "peak" ? "#f5c542" : "#63d4e2"}"><meta http-equiv="refresh" content="0;url=${esc(go)}"><link rel="canonical" href="${esc(url.origin + "/" + hash)}"><link rel="icon" href="/favicon.ico">
</head><body style="background:#0d0d12;color:#c9c9d6;font:16px system-ui,sans-serif;padding:32px">
<p>Opening the ${esc(what)} of <a style="color:#63d4e2" href="${esc(go)}">${esc(e.t)}</a> on the Fly High Hub …</p>
<p><img src="${esc(img)}" alt="" width="600" height="315" style="max-width:100%;height:auto;border-radius:12px"></p>
<script nonce="${n}">location.replace(${JSON.stringify(go)});</script></body></html>`);
}
// "/b/peak/5303", "/b/peak/5303-morisuke-yaku" -> ["peak", 5303]; also "cc/potentials/5303", "pot/perfect-peak/5303" (for /p/)
export function parseBuild(parts) {
  const p = parts.map((x) => String(x).toLowerCase());
  let mode = null, rest = null;
  if (p[0] === "cc" || p[0] === "peak") { if (p[1] === "potentials") { mode = p[0]; rest = p[2]; } else { mode = p[0]; rest = p[1]; } }
  else if (p[0] === "pot" && (p[1] === "perfect" || p[1] === "perfect-peak")) { mode = p[1] === "perfect" ? "cc" : "peak"; rest = p[2]; }
  const m = /^(\d{4})(?:-[a-z0-9-]*)?$/.exec(rest || "");
  return mode && m ? [mode, +m[1]] : null;
}
