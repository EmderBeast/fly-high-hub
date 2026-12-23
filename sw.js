// Service Worker für den Fly High Hub als installierbare Web-App (13.12.2026).
// Regeln:
// - Online immer zuerst das Netz für Seiten, JS, CSS und Daten (sie haben keinen Hash im Namen, Updates sollen sofort ankommen).
//   Der Cache ist nur der Ersatz, wenn das Netz weg ist.
// - Bilder und 3D-Modelle (/3d/models/, .json): erst Cache, sonst Netz (sie ändern sich unter ihrer Adresse praktisch nie, siehe
//   _headers; ein geändertes Modell kommt mit ?r=…). Halle und Bewegungen (/3d/hall/, /3d/anim/) haben keine Nummer: Netz zuerst.
// - NIE angefasst (gehen direkt ans Netz, ohne Service Worker): /api/* (Discord-Login, Konto-Sync, Chat), /chat-api/*, /tools/*,
//   /wiki/vid/* (Videos, Range-Anfragen), alles außer GET, fremde Seiten (Schriften, Discord), Anfragen mit Range-Kopf.
// - Vorab geladen wird nur die kleine Hülle. Wiki/CC/Peak landen erst nach dem ersten Besuch im Cache (CC ist mehrere MB groß).
// Neue Fassung: VERSION hochzählen, dann räumt "activate" die alten Caches weg.
const VERSION = "2026-12-23a";
const SHELL = "hub-shell-" + VERSION, PAGES = "hub-pages-" + VERSION, IMG = "hub-img-" + VERSION;
const IMG_MAX = 1500;            // so viele Bilder/Modelle höchstens, die ältesten fliegen raus
const BIG = 12 * 1024 * 1024;    // größere Antworten nicht speichern
const NAV_WAIT = 8000;           // so lange auf das Netz warten, wenn eine gespeicherte Seite da ist

const PRECACHE = [
  "/", "/hub/theme.css", "/hub/shell.css", "/hub/shell.js", "/hub/account.css", "/hub/account.js", "/hub/pwa.js",
  "/chat/chat.css", "/search/search.css", "/favicon.ico", "/favicon-32.png", "/apple-touch-icon.png",
  "/manifest.webmanifest", "/img/app/icon-192.png"
];
const SKIP = /^\/(api|chat-api|tools|wiki\/vid)(\/|$)|\.apk$/;   // .apk = App-Download, nie aus dem Cache
const IS_IMG = /\.(png|jpe?g|webp|gif|svg|ico|avif|glb|gltf|bin|ktx2|woff2?)$|^\/3d\/models\//i;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(PRECACHE.map(u =>
    fetch(u, { cache: "no-cache" }).then(r => r.ok && c.put(u, r)).catch(() => {})   // eine fehlende Datei bricht die Installation nicht ab
  ))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("hub-") && ![SHELL, PAGES, IMG].includes(k)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("message", e => { if (e.data === "hub-sw-clear") e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("hub-")).map(k => caches.delete(k))))); });

function storable(r) {
  if (!r || !r.ok || r.status !== 200 || r.type !== "basic") return false;
  if (/no-store/i.test(r.headers.get("cache-control") || "")) return false;
  const n = +r.headers.get("content-length"); return !(n > BIG);
}
function put(name, req, res) { return caches.open(name).then(c => c.put(req, res)).catch(() => {}); }
let trimming = false;
function trim() {
  if (trimming) return; trimming = true;
  caches.open(IMG).then(c => c.keys().then(ks => Promise.all(ks.slice(0, Math.max(0, ks.length - IMG_MAX)).map(k => c.delete(k))))).finally(() => { trimming = false; });
}
function offlinePage() {
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fly High Hub – offline</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1c27;color:#e8f1f6;font:16px system-ui,sans-serif;text-align:center">
<div style="padding:24px;max-width:420px"><div style="font-size:42px">📡</div><h1 style="font-size:20px">Offline</h1>
<p>Diese Seite war noch nicht gespeichert. Seiten, die du schon einmal geöffnet hast, gehen auch ohne Internet.</p>
<p style="opacity:.7">This page isn't saved yet. Pages you have opened before also work without internet.</p>
<button onclick="location.reload()" style="margin-top:8px;padding:10px 18px;border:0;border-radius:10px;background:#ffb02e;color:#111;font-weight:700">↻ Neu laden / Retry</button></div>`,
    { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
// Gespeicherte Antwort suchen: erst genau, dann ohne ?… (z. B. "/?app=1" findet "/")
async function cached(req) {
  return (await caches.match(req)) || (await caches.match(req, { ignoreSearch: true }));
}

// Netz zuerst, Cache als Ersatz
async function networkFirst(e, req, nav) {
  const net = fetch(req).then(r => { if (storable(r)) e.waitUntil(put(PAGES, req, r.clone())); return r; });
  try {
    const old = nav && await cached(req);
    if (old) {
      // Kein oder langsames Netz: die gespeicherte Seite zeigen; das Netz lädt im Hintergrund weiter in den Cache
      const r = await Promise.race([net.catch(() => null), new Promise(ok => setTimeout(() => ok(null), NAV_WAIT))]);
      if (r) return r;
      e.waitUntil(net.catch(() => {}));
      return old;
    }
    return await net;
  } catch (x) {
    const c = await cached(req);
    if (c) return c;
    if (nav) return offlinePage();
    throw x;
  }
}
// Cache zuerst (Bilder, Modelle)
async function cacheFirst(e, req) {
  const c = await caches.match(req);
  if (c) return c;
  const r = await fetch(req);
  if (storable(r)) e.waitUntil(put(IMG, req, r.clone()).then(trim));
  return r;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || SKIP.test(url.pathname) || url.pathname === "/sw.js") return;
  if (req.cache === "no-store") return;
  const nav = req.mode === "navigate";
  if (!nav && IS_IMG.test(url.pathname)) e.respondWith(cacheFirst(e, req));
  else e.respondWith(networkFirst(e, req, nav));
});
