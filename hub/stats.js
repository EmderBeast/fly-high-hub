// Besucherzählung des Hubs (15.12.2026, Emders Wunsch: "Marketing lernen, wie viele Leute kommen auf meine Seite").
// Ohne Cookies und ohne persönliche Daten: Es werden nur Tageszahlen hochgezählt (Seitenaufrufe, Besuche, Herkunft, Knöpfe).
// Keine IP, keine Konto-ID, keine Kennung pro Person. Das Gerät merkt sich nur:
//   st:day  Datum des letzten Besuchs (für "Besucher heute" einmal am Tag zählen)
//   st:seen schon einmal hier gewesen (für "neue Besucher")
//   st:off  "1" = dieses Gerät nicht zählen (Schalter auf /stats/, z. B. für Emders eigene Besuche)
// und bis zum Schließen des Tabs: st:v (wie viele Seiten dieser Besuch hat, mit welcher er anfing und welche die letzte war), st:x (schon gemeldete Fehler), st:w (welche Ergebnisse schon gezählt sind)
// Absichtlich ohne "hfh"-Präfix, damit nichts davon über das Hub-Konto synchronisiert wird.
// Wer "Do Not Track" oder "Global Privacy Control" an hat, wird gar nicht gezählt.
// Zwei weitere Merker auf dem Gerät gehören nicht hierher: hfh3in1:win (erstes eigenes Ergebnis, schon gefragt, ob es geholfen hat) und pwa:first (erster Besuch, für den Hinweis auf die App)
//
// Herkunft: ?ref=discord (oder utm_source=…) in der Adresse, sonst die Seite, von der man kam (document.referrer), sonst "direct".
// Server-Teil: functions/api/stats/[[path]].js, Übersicht: /stats/
//
// Von außen: HFHStat.page("wiki/events")  (shell.js bei jedem Seitenwechsel)
//            HFHStat.watch(doc, "cc")      (shell.js, Klicks in den App-Rahmen zählen)
//            HFHStat.event("name")         (beliebiger Knopf)
//            HFHStat.send({…})             (hub/fehler.js: Meldung über einen Fehler), HFHStat.seite() = die gezählte Seite
(function () {
  "use strict";
  const ls = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const ss = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const ssSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
  const off = () => ls("st:off") === "1" || navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl === true
    || (/^(localhost|127\.|192\.168\.)/.test(location.hostname) && ls("st:test") !== "1")   // lokal nur mit st:test=1 (Tests) || /HeadlessChrome|bot|crawl|spider|Lighthouse/i.test(navigator.userAgent);
  // workers.dev hat keine Functions: dann an die Hauptadresse schicken (einfache text/plain-Anfrage, kein CORS-Vorabcheck nötig)
  const API = /\.workers\.dev$/.test(location.hostname) ? "https://fly-high-hub.pages.dev/api/stats/hit" : "/api/stats/hit";
  const clean = (s, n) => String(s || "").toLowerCase().replace(/[^a-z0-9._\-]/g, "").slice(0, n);

  function send(o) {
    if (off()) return;
    const body = JSON.stringify(o);
    try { if (navigator.sendBeacon && navigator.sendBeacon(API, new Blob([body], { type: "text/plain" }))) return; } catch (e) {}
    try { fetch(API, { method: "POST", body, keepalive: true, headers: { "content-type": "text/plain" }, credentials: "omit" }).catch(() => {}); } catch (e) {}
  }

  // Herkunft einmal beim Laden lesen und ?ref aus der Adresse nehmen (Links sehen beim Teilen wieder sauber aus)
  let source = "";
  (function readSource() {
    let u; try { u = new URL(location.href); } catch (e) { return; }
    const q = u.searchParams;
    source = clean(q.get("ref") || q.get("utm_source") || q.get("src"), 32);
    const camp = clean(q.get("utm_campaign") || q.get("c"), 32);
    if (camp && source) source = (source + "-" + camp).slice(0, 40);
    if (q.has("ref") || q.has("utm_source") || q.has("utm_medium") || q.has("utm_campaign") || q.has("src")) {
      ["ref", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "src", "c"].forEach(k => q.delete(k));   // c = Aktion aus dem Link-Baukasten
      try { history.replaceState(history.state, "", u.pathname + (q.toString() ? "?" + q : "") + u.hash); } catch (e) {}
    }
    if (!source && document.referrer) {
      try {
        const r = new URL(document.referrer);
        if (r.hostname !== location.hostname && !/fly-high-hub\.(pages|emder\.workers)\.dev$/.test(r.hostname))
          source = clean(r.hostname.replace(/^(www|m|l|lm|out)\./, ""), 32);
      } catch (e) {}
    }
    source = source.replace(/^(www|m|l|lm|out)\./, "");
    // bekannte Seiten zusammenfassen
    const map = [[/^(google\.|bing\.|duckduckgo|yandex|search\.)/, "search"], [/discord(app)?\.(com|gg)$/, "discord"], [/^(youtube\.com|youtu\.be)$/, "youtube"],
      [/^(t\.co|x\.com|twitter\.com)$/, "x"], [/reddit\.com$/, "reddit"], [/tiktok\.com$/, "tiktok"], [/instagram\.com$/, "instagram"], [/facebook\.com$/, "facebook"]];
    for (const [re, name] of map) if (re.test(source)) { source = name; break; }
    if (!source) source = "direct";
  })();

  const today = () => new Date().toISOString().slice(0, 10);
  const mobile = () => matchMedia("(max-width: 899px)").matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  const installed = () => matchMedia("(display-mode: standalone)").matches;

  let lastPage = "", timer = 0;
  function page(p) {
    p = String(p || "").replace(/^#/, "").split("?")[0].replace(/[^\w\/\-.]/g, "").slice(0, 80) || "wiki/home";
    if (p === lastPage) return;
    if (/^(wiki|cc|peak|scan|pot|reso|com)$/.test(p)) return;   // App ohne Unterseite = Zwischenstand beim Laden, die echte Seite folgt. „me“ allein ist die Übersicht „Ich“
    clearTimeout(timer);
    // kurz warten: beim Laden setzt die Hülle die Adresse oft zweimal (Startseite -> gewünschte Seite)
    timer = setTimeout(() => {
      if (p === lastPage) return;
      lastPage = p;
      const o = { p }, v = (ss("st:v") || "").split("|");   // Seiten | Einstieg | letzte Seite
      // Wo hören Leute auf? Gezählt wird, dass ein Besuch die zweite, dritte und fünfte Seite erreicht, bei der zweiten auch, wo er anfing. Neu laden zählt nicht als Seite
      const n = (+v[0] || 0) + (p !== v[2]); ssSet("st:v", [n, v[1] || p, p].join("|"));
      if (p !== v[2] && (n === 2 || n === 3 || n === 5)) { o.c = n; if (n === 2) o.b = v[1] || p; }
      if (!v[0]) {   // neuer Besuch (neuer Tab/Fenster): Herkunft, Gerät, Sprache nur einmal je Besuch
        o.v = 1; o.s = source; o.m = mobile() ? 1 : 0; o.a = installed() ? 1 : 0;
        o.l = clean(ls("hfh:lang") || "en", 2);
        if (ls("st:day") !== today()) { o.d = 1; lsSet("st:day", today()); }
        if (!ls("st:seen")) { o.n = 1; lsSet("st:seen", "1"); }
      }
      send(o);
    }, 700);
  }
  function event(name) {
    name = clean(name, 40); if (!name) return;
    send({ e: name, p: lastPage });
  }

  // Welche Klicks gezählt werden (Auswahl -> Name). Erste passende Regel gewinnt.
  const RULES = [
    ["#aiGo", "cc_team_search"],
    ["#aiAll", "cc_team_search_all4"],
    [".tshot-q", "quick_share"],
    [".tshot-b", "team_image"],
    ["a[href$='.apk']", "app_download"],
    ["a[href*='discord.gg'], a[href*='discord.com/invite']", "discord_join"],
    ["a[href*='youtube.com'], a[href*='youtu.be']", "youtube_click"],
    [".chatbtn", "chat_open"],
    ["a[href*='/api/acct/login']", "login"],
    ["#pwaBtn, #pwaBar .go", "app_install"],
    ["a[href^='/t/'], [data-share], .share-link", "share_link"],
    ["[data-stat]", null]   // eigener Name im Attribut: <button data-stat="name">
  ];
  function onClick(e, app) {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    for (const [sel, name] of RULES) {
      let el; try { el = t.closest(sel); } catch (x) { continue; }
      if (!el || el.disabled) continue;
      event(name || el.getAttribute("data-stat"));
      return;
    }
    // sonstige Links nach außen: nur die Zielseite (Host), nie die ganze Adresse
    const a = t.closest("a[href^='http']");
    if (a) { try { const h = new URL(a.href).hostname; if (h && h !== location.hostname) event("out_" + h.replace(/^www\./, "")); } catch (x) {} }
  }
  function watch(doc, app) {
    if (!doc || doc.__hfhStat) return;
    doc.__hfhStat = true;
    doc.addEventListener("click", e => onClick(e, app), true);   // Erfassungsphase: auch Knöpfe mit stopPropagation (Quick share)
  }

  // Geht im Hub etwas kaputt, landet es in hfhF (die Zeile im Kopf jeder App). Erst dann kommt hub/fehler.js und meldet es. Wer nicht gezählt wird, meldet auch nichts
  const F = window.hfhF; let da = false;
  const hol = () => { if (da || off()) return; da = true; const s = document.createElement("script"); s.src = "/hub/fehler.js"; document.head.append(s); };
  if (F) { if (F.length) hol(); F.push = (...x) => { hol(); return Array.prototype.push.apply(F, x); }; }

  addEventListener("appinstalled", () => event("app_installed"));   // Hub wirklich als App installiert (Chrome/Edge/Android)

  window.HFHStat = { page, event, watch, send, seite: () => lastPage, source: () => source, off: () => off() };
  watch(document, "hub");
})();
