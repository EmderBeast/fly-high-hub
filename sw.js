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
const VERSION = "2026-12-24a";
const SHELL = "hub-shell-" + VERSION, PAGES = "hub-pages-" + VERSION, IMG = "hub-img-" + VERSION + "-2";
const IMG_MAX = 1500;            // so viele Bilder/Modelle höchstens, die ältesten fliegen raus
const BIG = 12 * 1024 * 1024;    // größere Antworten nicht speichern
const NAV_WAIT = 8000;           // so lange auf das Netz warten, wenn eine gespeicherte Seite da ist

// Alles, was index.html beim Start lädt, und was hub/login.js auf angemeldeten Geräten nachholt (tools/hub/offline-test.cjs vergleicht es mit der Seite)
const PRECACHE = [
  "/", "/fonts/fonts.css", "/hub/theme.css", "/hub/shell.css", "/hub/account.css", "/chat/chat.css", "/search/search.css",
  "/hub/stats.js", "/hub/login.js", "/hub/android-sync.js", "/hub/account.js", "/hub/wrong-knopf.js", "/hub/wrong.js", "/hub/calendar.js", "/hub/shell.min.js", "/hub/handy.js", "/hub/pwa.js", "/hub/pagehead.js",
  "/chat/chat.js", "/search/search.js", "/status/hint.js", "/hub/helper.js", "/hub/helper.css", "/favicon.ico", "/favicon-32.png", "/apple-touch-icon.png",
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
// Teile von CC und Peak tragen ihren Stand im Namen (/cc/data/ui.<10 Zeichen>.js): Die vorige Fassung fragt danach niemand mehr ab, sie bliebe für immer liegen
const TEIL = /^(.*\/(?:cc|peak)\/data\/[\w-]+\.)[0-9a-f]{10}(\.(?:js|css))$/;
function ohneAlte(url) {
  const m = TEIL.exec(url); if (!m) return;
  return caches.open(PAGES).then(c => c.keys().then(ks => Promise.all(ks.filter(k => { const n = k.url !== url && TEIL.exec(k.url); return n && n[1] === m[1] && n[2] === m[2]; }).map(k => c.delete(k))))).catch(() => {});
}
let trimming = false;
function trim() {
  if (trimming) return; trimming = true;
  caches.open(IMG).then(c => c.keys().then(ks => Promise.all(ks.slice(0, Math.max(0, ks.length - IMG_MAX)).map(k => c.delete(k))))).finally(() => { trimming = false; });
}
// [Überschrift, Text, Knopf, Weg zur Startseite] in den Sprachen des Hubs
const OFFLINE = {
  en: ["You are offline", "This page is not saved on your device yet. Pages you have opened before also work without internet.", "Try again", "Main page"],
  de: ["Du bist offline", "Diese Seite ist auf deinem Gerät noch nicht gespeichert. Seiten, die du schon einmal geöffnet hast, gehen auch ohne Internet.", "Nochmal versuchen", "Startseite"],
  es: ["Estás sin conexión", "Esta página aún no está guardada en tu dispositivo. Las páginas que ya has abierto también funcionan sin internet.", "Intentar de nuevo", "Página principal"],
  fr: ["Tu es hors ligne", "Cette page n’est pas encore enregistrée sur ton appareil. Les pages déjà ouvertes marchent aussi sans internet.", "Réessayer", "Page d’accueil"],
  pt: ["Você está offline", "Esta página ainda não está salva no seu aparelho. As páginas que você já abriu também funcionam sem internet.", "Tentar de novo", "Página inicial"]
};
function offlinePage() {   // data-offline: daran erkennt die Hülle (hub/shell.js) die Seite in einem Rahmen
  const [h, t, r, m] = OFFLINE.en;
  return new Response(`<!doctype html><html lang="en" data-offline><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h} · Fly High Hub</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0d0d12;color:#c9c9d6;font:16px/1.5 system-ui,sans-serif;text-align:center}main{padding:24px;max-width:420px}
.i{font-size:42px}h1{font-size:22px;margin:8px 0;color:#fff}button,a{display:inline-block;margin:8px 4px 0;padding:12px 18px;border-radius:10px;font:700 16px system-ui,sans-serif;cursor:pointer;text-decoration:none}
button{border:0;background:#ff9a2e;color:#14130f}a{border:1px solid #46466a;color:#fff}</style>
<main><div class="i" aria-hidden="true">📡</div><h1>${h}</h1><p>${t}</p><button type="button">${r}</button><a href="/#wiki/home" target="_top">${m}</a></main>
<script>(function () { var T = ${JSON.stringify(OFFLINE)}, l = "en", q = function (s) { return document.querySelector(s); };
  try { l = localStorage.getItem("hfh:lang") === "de" ? "de" : localStorage.getItem("hfhtools:lang") || "en"; } catch (e) {} var t = T[l] || T.en;
  document.documentElement.lang = T[l] ? l : "en"; document.title = t[0] + " · Fly High Hub"; q("h1").textContent = t[0]; q("p").textContent = t[1]; q("button").textContent = t[2]; q("a").textContent = t[3];
  var f = null, o = location; try { f = window.frameElement; if (f) o = top.location; } catch (e) {}
  // Im Rahmen der Hülle lädt nur dieser Rahmen neu: Chat, andere Apps und der Cursor bleiben, wo sie sind (hub/shell.js öffnet danach die gewünschte Seite)
  function neu() { try { if (f) top.HFHShell.nochmal(); } catch (e) {} location.reload(); }
  q("button").addEventListener("click", neu);
  if (o.pathname === "/" && (!f || /^(#wiki(\\/home)?)?$/.test(o.hash))) q("a").remove();   // die Startseite selbst fehlt: der Knopf täte nichts
  // „online“ heißt nur: es gibt ein WLAN. Neu geladen wird, sobald diese Adresse wirklich antwortet (HEAD geht am Service Worker vorbei),
  // nur für die Seite, die der Spieler gerade sieht. Der Abstand wächst von 4 auf 60 Sekunden, online und Zurückkommen fragen gleich nach
  var w = 2500, z = 0, fragt = false;
  function sichtbar() { return !document.hidden && (!f || f.classList.contains("on")); }
  function spaeter() { clearTimeout(z); w = Math.min(w * 1.6, 60000); z = setTimeout(nach, w); }
  function nach() { clearTimeout(z); if (fragt) return; if (!sichtbar()) return spaeter();
    fragt = true; var a = new AbortController(), t = setTimeout(function () { a.abort(); }, 8000);
    fetch(location.href, { method: "HEAD", cache: "no-store", signal: a.signal }).then(function (r) { return r.ok; }, function () { return false; })
      .then(function (da) { clearTimeout(t); fragt = false; if (da && sichtbar()) neu(); else spaeter(); }); }
  function gleich() { w = 1000; nach(); }
  addEventListener("online", gleich); document.addEventListener("visibilitychange", function () { if (!document.hidden) gleich(); }); spaeter(); })();</script>`,
    { status: 503, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
// Gespeicherte Antwort suchen: erst genau, dann ohne ?… (z. B. "/?app=1" findet "/"). PAGES vor SHELL: dort liegt, was zuletzt aus dem Netz kam,
// SHELL ist der Stand vom Einrichten
async function cached(req) {
  for (const ignoreSearch of [false, true]) for (const cacheName of [PAGES, SHELL, IMG]) { const r = await caches.match(req, { cacheName, ignoreSearch }); if (r) return r; }
}

// Netz zuerst, Cache als Ersatz
async function networkFirst(e, req, nav) {
  // Seiten liegen unter ihrer Adresse ohne ?…: sonst fände „/“ den Stand vom Einrichten, obwohl „/?app=1“ längst neuer da ist.
  // Nur /b/, /p/, /t/ und /v/ baut eine Function aus der ganzen Adresse (?t= = Sprung zu einem Kapitel)
  const key = nav && !/^\/[bptv]\//.test(new URL(req.url).pathname) ? req.url.replace(/[?#].*$/, "") : req;
  const net = fetch(req).then(r => { if (storable(r)) e.waitUntil(put(PAGES, key, r.clone()).then(() => ohneAlte(req.url))); return r; });
  try {
    const old = nav && await cached(key);
    if (old) {
      // Kein oder langsames Netz: die gespeicherte Seite zeigen; das Netz lädt im Hintergrund weiter in den Cache
      const r = await Promise.race([net.catch(() => null), new Promise(ok => setTimeout(() => ok(null), NAV_WAIT))]);
      if (r) return r;
      e.waitUntil(net.catch(() => {}));
      return old;
    }
    return await net;
  } catch (x) {
    const c = await cached(key);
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
