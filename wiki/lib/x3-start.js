/* Fly High Hub (08.12.2026): erster Besuch -> Startseite, danach immer Team Builder.
   Der Knopf "Startseite" in der Leiste ist ausgeblendet; zur Startseite kommt man über das HFH-Wiki-Logo. */
(function () {
  var K = "hfhhub:wikiSeen";
  function get() { try { return localStorage.getItem(K) === "1"; } catch (e) { return false; } }
  function set() { try { localStorage.setItem(K, "1"); } catch (e) {} }
  var st = document.createElement("style");
  st.textContent = "#tabWiki{display:none!important}.snav .logo{cursor:pointer}";
  document.head.appendChild(st);
  function init() {
    var home = document.getElementById("tabWiki"), tb = document.getElementById("tabTB");
    var logo = document.querySelector(".snav .logo") || document.querySelector(".logo");
    if (logo && home) {
      logo.setAttribute("role", "link");
      logo.setAttribute("tabindex", "0");
      logo.title = /^de/i.test(document.documentElement.lang || navigator.language || "") ? "Startseite" : "Main page";
      logo.addEventListener("click", function () { home.click(); });
      logo.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); home.click(); } });
    }
    if (get()) { if (tb) tb.click(); }
    else { set(); if (home) home.click(); }
  }
  if (document.readyState === "complete") init(); else window.addEventListener("load", init);
})();
