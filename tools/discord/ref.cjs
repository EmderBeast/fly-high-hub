// Herkunfts-Kennzeichen für Links in Discord-Posts (15.12.2026, Besucherzählung hub/stats.js + /stats/).
// Hängt an jeden Seiten-Link auf fly-high-hub.pages.dev "?ref=<quelle>" an, damit die Übersicht zeigt,
// wie viele Besuche aus Discord kommen. Bilder, Videos und andere Dateien bleiben unverändert (Discord lädt die direkt).
//   tag(obj, "discord") -> Kopie mit markierten Links (Strings in beliebiger Tiefe)
//   node tools/discord/ref.cjs discord/content.json discord/mg.json …   -> Dateien direkt umschreiben
const FILE = /\.(png|jpe?g|webp|gif|mp4|webm|m4a|mp3|json|js|css|apk|zip|exe|ico|svg|txt)$/i;
const URL_RE = /https:\/\/fly-high-hub\.pages\.dev(\/[^\s)\]>"'<|*]*)?/g;
// Tab-Links (16.12.2026, gleiche Regel wie src/reflink.js im Bot): /#<app>/<seite>[/…] und alte Teilen-Seiten /<app>/<seite>/
// werden zu /p/<app>/<seite>[/…], dort zeigt Discord Titel, Bild und das Erklärvideo genau dieses Tabs (functions/p/[[path]].js).
const APPS = /^(wiki|cc|peak|scan|pot|me)$/;
function tabUrl(x) {
  const h = /^#([a-z]+)\/([a-z0-9-]+)((?:\/[a-z0-9.-]+)*)$/i.exec(x.hash || "");
  if ((x.pathname === "/" || x.pathname === "") && h && APPS.test(h[1])) { x.pathname = `/p/${h[1]}/${h[2]}${h[3] || ""}`; x.hash = ""; return true; }
  const p = /^\/([a-z]+)\/([a-z0-9-]+)\/?$/i.exec(x.pathname);
  if (p && APPS.test(p[1]) && !x.hash) { x.pathname = `/p/${p[1]}/${p[2]}`; return true; }
  return false;
}
function tagUrl(u, ref) {
  let x; try { x = new URL(u); } catch (e) { return u; }
  if (x.hostname === "fly-high-hub.pages.dev" && !FILE.test(x.pathname)) tabUrl(x);
  if (x.searchParams.has("ref")) return x.toString();
  const short = /^\/[vt]\//.test(x.pathname);   // /v/<id> und /t/<id>: Ids dürfen Punkte haben
  if (!short && FILE.test(x.pathname)) return u;
  x.searchParams.set("ref", ref);
  return x.toString();
}
function tagStr(s, ref) {
  return s.replace(URL_RE, (m) => {
    const tail = /[.,;:!?]+$/.exec(m), core = tail ? m.slice(0, -tail[0].length) : m;   // Satzzeichen am Ende nicht mitnehmen
    return tagUrl(core, ref) + (tail ? tail[0] : "");
  });
}
function tag(v, ref = "discord", key = "") {
  if (typeof v === "string") return /^(url|proxy_url|icon_url)$/.test(key) && FILE.test(v.split("?")[0]) ? v : tagStr(v, ref);
  if (Array.isArray(v)) return v.map((x) => tag(x, ref));
  if (v && typeof v === "object") { const o = {}; for (const k of Object.keys(v)) o[k] = tag(v[k], ref, k); return o; }
  return v;
}
module.exports = { tag, tagStr, tagUrl, tabUrl };
if (require.main === module) {
  const fs = require("fs");
  for (const f of process.argv.slice(2)) {
    const raw = fs.readFileSync(f, "utf8"), j = JSON.parse(raw), out = tag(j, "discord");
    const txt = JSON.stringify(out, null, 1) + (raw.endsWith("\n") ? "\n" : "");
    if (txt !== raw) { fs.writeFileSync(f, txt); console.log("markiert:", f); } else console.log("unverändert:", f);
  }
}
