/* Fly High Hub (08.12.2026): erster Besuch -> Startseite, danach immer Team Builder.
   13.12.2026: Knopf "Startseite" wieder sichtbar (Startseite = Überblick "Was willst du tun?"); das HFH-Wiki-Logo führt weiter auch dorthin. */
(function () {
  var K = "hfhhub:wikiSeen";
  function get() { try { return localStorage.getItem(K) === "1"; } catch (e) { return false; } }
  function set() { try { localStorage.setItem(K, "1"); } catch (e) {} }
  var st = document.createElement("style");
  st.textContent = ".snav .logo{cursor:pointer}";
  document.head.appendChild(st);
  var ART = /^(player|memory|coach|school|bond|collection)-[a-z0-9-]+$/;
  var ALIAS = { "home": "wiki", "startseite": "wiki", "team-builder": "teambuilder", "spieler": "players", "schulen": "schools", "banner": "banners", "release-plan": "releases",
    "kommende-events": "events", "club-contest": "clubcontest", "formel": "formula", "herkunft": "sources", "auswechslung": "substitutions", "sim-accuracy": "simacc", "sim-genauigkeit": "simacc", "tier-list": "tierlist", "diamond-calculator": "diamanten", "diamanten-rechner": "diamanten",
    "gacha-calculator": "gacha", "gacha-rechner": "gacha", "exercising-questions": "exercising", "exercising-fragen": "exercising", "exercising-cards": "exercising-karten" };
  function init() {
    var home = document.getElementById("tabWiki"), tb = document.getElementById("tabTB");
    var logo = document.querySelector(".snav .logo") || document.querySelector(".logo");
    if (logo && home) {
      logo.setAttribute("role", "link");
      logo.setAttribute("tabindex", "0");
      logo.title = { de: "Startseite", fr: "Accueil", es: "Portada", pt: "Página inicial" }[String(document.documentElement.lang || navigator.language || "").slice(0, 2).toLowerCase()] || "Main page";
      logo.addEventListener("click", function () { home.click(); });
      logo.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); home.click(); } });
    }
    // Wiki direkt mit Adresse geöffnet (wiki/#coaches, wiki/#player-1502): diese Seite zeigen statt Startseite/Team Builder.
    // Im Hub hat der Rahmen keine eigene #-Adresse, dort bleibt alles wie bisher. Die Hub-Namen (players, diamond-calculator …) gehen auch.
    var h = ""; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
    if (ALIAS[h]) { h = ALIAS[h]; location.replace("#" + h); }
    if (h && (ART.test(h) || document.querySelector('.tab[data-tab="' + h.replace(/[^a-z0-9-]/gi, "") + '"]'))) return;
    // 13.12.2026 (Hub soll übersichtlicher sein): immer zuerst die Startseite mit "Was willst du tun?", nicht mehr direkt der Team Builder
    set(); if (home) home.click();
  }
  if (document.readyState === "complete") init(); else window.addEventListener("load", init);
})();
