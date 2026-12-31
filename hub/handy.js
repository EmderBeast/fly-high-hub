/* Fly High Hub – am Handy bedienen wie gewohnt (24.12.2026). Emders Video „Jakob's Law“: Leute verbringen ihre Zeit in anderen Apps und erwarten,
   dass sich deine genauso bedient.
   1. „Zurück“ (Taste oder Wischen vom Rand) schließt zuerst das offene Fenster: Menü, Suche, Anpassen, Konto, Kalender, „Stimmt nicht?“, Chat, Video
      und die Fenster in den Apps. Vorher wechselte dahinter die Seite, und das Fenster blieb stehen.
   2. Runterziehen ganz oben lädt die offene Seite neu. Die Hülle scrollt nicht selbst, darum tat der Browser das hier nie. Nur auf Seiten zum Lesen:
      in Simulatoren, Rechnern und Scanner gäbe es nichts Neues zu laden, aber ein Ergebnis zu verlieren.
   Am PC tut diese Datei nichts. Eingebunden in index.html nach shell.js, die Hülle meldet jede geladene App mit HFHHandy.app(). Dass eine Seite selbst nur
   einen Eintrag im Verlauf anlegt und welche Nummer er trägt, regelt shell.js (press, schau, schritt). Test: node tools/hub/handy-test.cjs */
(function () {
  "use strict";
  if (!matchMedia("(pointer: coarse)").matches) return;
  const S = window.HFHShell;

  // ---------- 1. „Zurück“ schließt das oberste Fenster ----------
  // Eine Wache für die Fenster der Hülle und der offenen App. Jedes offene Fenster hat einen eigenen Schritt im Verlauf: state.fenster = { ort: Adresse der
  // Seite darunter, k: das wievielte Fenster }. Geht jemand zurück, schließen sich die obersten Fenster, bis so viele offen sind, wie der Eintrag sagt. Schließt
  // man eins selbst, geht pruefe() den Schritt zurück. Blieb einer liegen, weil es aus dem Fenster heraus weiterging, wird er übersprungen
  const FENSTER = 'dialog[open], [role="dialog"]', EIGEN = /^\/(cc|peak)\//;   // CC und Peak haben ihre eigene Wache (hub/wache.js), sie fragt im Match auch nach
  const rahmen = () => { const f = document.querySelector("#main iframe.on"); return f && f.contentWindow; };
  let reihe = [];   // offene Fenster, zuletzt geöffnetes hinten
  function offene() {
    const da = [];
    for (const win of [window, rahmen()]) try {
      if (win && !EIGEN.test(win.location.pathname)) da.push(...[...win.document.querySelectorAll(FENSTER)].filter(e => e.getClientRects().length));
    } catch (e) {}
    if (document.body.classList.contains("drawer")) da.push(document.getElementById("side"));
    return reihe = reihe.filter(w => da.includes(w)).concat(da.filter(w => !reihe.includes(w)));
  }
  function zu(w) {
    const d = w.ownerDocument, win = d.defaultView;
    if (w.id === "side") return d.getElementById("shade").click();
    if (w.close && w.tagName === "DIALOG") return w.close();
    if (w.closest(".hfhs") && win.HFHSearch) return win.HFHSearch.close();
    const x = w.querySelector(".x, .pclose, [data-close], [data-evclose], [data-mgclose], .tsd-x") || [...w.querySelectorAll("button")].find(b => /^[✕×]$/.test(b.textContent.trim()));
    if (x) return x.click();   // Esc träfe auch andere Fenster, die gerade offen sind
    const a = d.activeElement;
    (a && w.contains(a) ? a : w.querySelector("button, input, a") || w).dispatchEvent(new win.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  }

  const hier = () => location.hash.split("?")[0], seite = ort => ort.split("/").slice(0, 2).join("/"), schild = () => (history.state || {}).fenster;
  const soll = () => { const f = schild(); return f && f.ort === hier() ? f.k : 0; };   // so viele Fenster gehören zu diesem Eintrag
  const fremd = () => { try { const s = rahmen().history.state; return !!(s && s.hfhWin); } catch (e) { return false; } };   // obenauf liegt der Schritt eines Fensters von CC oder Peak
  // getippt: hat jemand die Seite seit dem letzten „Zurück“ oder „Vor“ berührt? Ohne Berührung legt pruefe() keinen Schritt an: die Zurück-Taste von Chrome
  // überspringt dann alle Einträge der Seite und führt aus dem Hub hinaus (chromium/docs/history_manipulation_intervention.md, nachgemessen am 24.12.2026).
  // Geht die Seite selbst zurück (geh, das ✕ in Peak), gilt die Berührung davor weiter. taste: das letzte „Zurück“ oder „Vor“ kam vom Browser, so sagt es
  // window.navigation in Chrome. Safari und Firefox sagen dort auch bei der eigenen Taste „nein“: für sie zählt, ob wir gerade auf einen eigenen Schritt warten
  // wartet: Fenster zu und sofort die nächste Seite gewählt, während geh() noch unterwegs ist. Der Browser landet danach trotzdem auf der alten Seite. Darum hält
  // halte() die neue an, bis der Schritt angekommen ist (Browser ohne window.navigation können das nicht)
  let getippt = false, taste = false, lauf = 0, uhr = 0, ruhe = 0, ziel = 0, mit = "", wartet = null;
  // neuer: in der App kam nach dem Schritt eines Fensters schon der nächste (Fenster zu und sofort weitergetippt, pruefe() lief noch nicht). Dann geht geh()
  // nicht mehr zurück, es nähme sonst den Tipp zurück. Der Schritt bleibt liegen und wird später übersprungen
  let neuer = false;
  const nummer = () => (history.state || {}).hub;
  const bald = () => { if (!uhr) uhr = setTimeout(() => { uhr = 0; pruefe(); }, 80); };
  const geh = n => { ruhe = Date.now() + 3000; ziel = nummer() + n; history.go(n); };   // bis der Browser dort ist, sieht pruefe() noch den alten Eintrag
  const da = () => { ruhe = ziel = 0; neuer = false; bald(); };
  const halte = seite => { if (ziel) wartet = seite; return !!ziel; };
  const weiter = ja => { const seite = wartet; wartet = null; if (seite && ja) seite(); };
  function pruefe() {
    if (Date.now() < ruhe) return bald();
    if (ziel) { ziel = 0; const s = Object.assign({}, history.state); delete s.fenster; history.replaceState(s, ""); if (wartet) { weiter(true); return bald(); } }   // dorthin geht es nicht: nicht immer wieder versuchen
    const f = schild(), k = soll(), w = offene().length, vor = lauf > 0; lauf = 0;   // die Richtung gilt nur für die Prüfung direkt nach dem Schritt
    if (w > k && getippt) try {
      S.schritt(); history.replaceState(Object.assign({ fenster: { ort: hier(), k: k + 1, n: history.length, innen: fremd() } }, history.state), ""); neuer = false;
      if (w > k + 1) bald();   // noch ein Fenster ohne Schritt
    } catch (e) {}
    if (w >= k && w || !f || fremd() && !f.innen) return;
    const ende = S.lauf().vorn && history.length <= f.n;   // danach kommt nichts mehr
    if (neuer) return;
    if (k) geh(vor && !ende ? 1 : w - k);
    else if (ende && history.length === f.n && seite(f.ort) === seite(hier())) { mit = location.hash; geh(-f.k); }   // im Fenster gewählt, dieselbe Seite: neue Adresse mitnehmen
  }
  addEventListener("popstate", () => {
    const selbst = !taste && nummer() === ziel; lauf = S.lauf().richtung;   // selbst: geh() räumt nur auf, inzwischen kann schon das nächste Fenster offen sein, das bleibt
    if (lauf && !ziel) getippt = false;   // kommt die Taste unserem eigenen Schritt zuvor, weiß es nur „navigate“
    if (selbst && mit) history.replaceState(history.state, "", mit);
    mit = "";
    if (lauf < 0 && !selbst) offene().slice(soll()).reverse().forEach(zu);
    da(); weiter(selbst);
  });
  addEventListener("pageshow", e => { if (e.persisted) getippt = false; da(); });   // persisted: von einer anderen Seite zurück, der Hub war nur angehalten
  // Ein Link im Fenster ersetzt dessen Schritt: ein „Zurück“ führt zur Seite davor, ein „Vor“ wieder her. Räumt geh() ihn schon weg, wartet der Link so lange
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("a[href]"), f = schild();
    if (!a || !f || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target && a.target !== "_self" || a.hasAttribute("download") || !a.closest(FENSTER + ", #side")) return;
    if (a.origin !== location.origin || a.href === location.href || f.ort !== hier() || f.n !== history.length) return;
    e.preventDefault(); const auf = wie => { if (a.pathname !== location.pathname) ruhe = Date.now() + 5000; location[wie](a.href); };
    if (!halte(() => auf("assign"))) auf("replace");
  });
  function hoere(win) {
    const d = win.document, eigen = EIGEN.test(win.location.pathname), nav = win.navigation;
    for (const t of ["pointerup", "keydown", "click"]) d.addEventListener(t, e => { if (e.isTrusted && e.key !== "Escape") getippt = true; }, true);   // die Sprachausgabe schickt nur „click“
    for (const t of ["click", "keyup", "close"]) d.addEventListener(t, bald, true);   // close: <dialog>, das jemand mit Esc schließt
    if (nav) nav.addEventListener("navigate", e => {   // kommt vor „popstate“
      if (win !== window && e.navigationType === "push") neuer = true;
      if (e.navigationType === "traverse") { taste = e.userInitiated; if (taste) getippt = false; }
      else if (e.navigationType === "push" && e.hashChange && halte(() => { S.neu(); win.location.hash = new URL(e.destination.url).hash; })) e.preventDefault();
    });
    // Ein Schritt, der nur im Rahmen liegt, meldet sich nur dort. Das Wiki schickt „hashchange“ auch selbst (nachgeladen), das ist kein Schritt
    if (win !== window && nav) nav.addEventListener("currententrychange", e => { if (e.navigationType !== "traverse") return bald(); if (!eigen && !ziel) getippt = false; da(); });   // eigen: das ✕ geht dort selbst zurück
    else if (win !== window) for (const t of ["hashchange", "popstate"]) win.addEventListener(t, e => e.isTrusted ? da() : bald());
    if (eigen) return;
    const M = new win.MutationObserver(bald);   // Fenster, die ohne Tippen auf- oder zugehen
    if (win === window) M.observe(d.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "open", "hidden", "style"] });
    else { M.observe(d.body, { childList: true }); M.observe(d.documentElement, { subtree: true, attributes: true, attributeFilter: ["open"] }); }
  }

  // ---------- 2. Runterziehen lädt neu ----------
  const LESEN = /^(wiki|me|com|pot|reso)(\/|$)/, NICHT = /^wiki\/(team-builder|diamond-calculator|gacha-calculator|exercising)/, WEIT = 64;
  const darf = () => { const s = S.where(); return !s.app || LESEN.test(s.id) && !NICHT.test(s.id); };
  const TEXT = 'textarea, input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="hidden"]):not([type="file"])';
  // Etwas zu verlieren: gerade läuft eine Rechnung, ein Beitrag ist aufgeklappt, oder in einem Feld steht etwas Getipptes
  const belegt = d => d.documentElement.hasAttribute("data-rechnet") || !!d.querySelector(".back[data-back]") || [...d.querySelectorAll(TEXT)].some(e => (e.tagName === "TEXTAREA" ? e.value.trim() && !e.readOnly : e.value !== e.defaultValue) && e.getClientRects().length);
  let rad = null, laeuft = false;
  function zeige(y) {   // y = Weg des Zeichens unter der Kopfleiste
    if (!rad) {
      if (!y) return;
      const css = document.createElement("style");
      css.textContent = `#ziehen{position:fixed;left:50%;top:calc(var(--top,50px) - 48px);z-index:29;width:40px;height:40px;margin-left:-20px;border-radius:50%;display:grid;place-items:center;pointer-events:none;background:var(--h-card-hi,#23233a);color:var(--h-dim,#a7a7b8);border:1px solid var(--h-line-hi,#373754);box-shadow:0 4px 16px rgba(0,0,0,.4)}
#ziehen svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}#ziehen.los{transition:transform .18s ease-out}#ziehen.gut{color:var(--h-main,#ff9a2e)}#ziehen.dreht svg{animation:ziehen .8s linear infinite}@keyframes ziehen{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){#ziehen.los{transition:none}#ziehen.dreht svg{animation-duration:2.4s}}`;
      rad = document.createElement("div"); rad.id = "ziehen"; rad.setAttribute("aria-hidden", "true");
      rad.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 3v4.5h-4.5"/></svg>';
      document.head.append(css); document.body.append(rad);
    }
    rad.style.transform = `translateY(${y}px)`; rad.firstElementChild.style.transform = laeuft ? "" : `rotate(${y * 3}deg)`; rad.classList.toggle("gut", y >= WEIT);
  }
  function los() {
    laeuft = true; rad.classList.add("los", "dreht"); zeige(WEIT);
    document.getElementById("reload").click();   // derselbe Weg wie der Knopf: nur die offene App, auf Übersichten die ganze Seite
    const t0 = Date.now(), l = document.getElementById("load"), t = setInterval(() => {   // bis die Seite wieder da ist
      if (Date.now() - t0 < 600 || l.classList.contains("on") && !l.dataset.aus && Date.now() - t0 < 15000) return;
      clearInterval(t); laeuft = false; rad.classList.remove("dreht"); zeige(0);
    }, 100);
  }
  function ziehen(win) {
    const d = win.document; let an = false, x0 = 0, y0 = 0, y = 0;
    d.addEventListener("touchstart", e => {
      an = false; if (e.touches.length !== 1 || laeuft || window.visualViewport && visualViewport.scale > 1.01) return;
      if (win === window && !(e.target.closest && e.target.closest("#area"))) return;   // Kopfleiste und Leiste unten bewegen sich nicht mit der Seite
      if ((d.scrollingElement || d.documentElement).scrollTop > 0 || !darf() || offene().length || belegt(d)) return;
      for (let n = e.target; n && n.nodeType === 1; n = n.parentElement)   // in einer Liste, die selbst scrollt, auf einem Regler oder einem Griff gehört der Finger dorthin
        if (n.scrollTop > 0 || /^(INPUT|SELECT|TEXTAREA|CANVAS|VIDEO|IFRAME)$/.test(n.tagName) || /^(none|pan-x)/.test(win.getComputedStyle(n).touchAction)) return;
      an = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; y = 0;
    }, { passive: true });
    d.addEventListener("touchmove", e => {
      if (!an) return;
      const dx = Math.abs(e.touches[0].clientX - x0), dy = e.touches[0].clientY - y0;
      if (e.touches.length > 1 || !y && (dy < -6 || dx > 14 && dx > dy)) { an = false; if (y) ende(false); return; }   // hoch, quer oder mit zwei Fingern: etwas anderes
      y = Math.max(0, Math.min(WEIT + 24, (dy - 14) * .5)); if (rad) rad.classList.remove("los"); zeige(y);
    }, { passive: true });
    const ende = ja => { const gut = an && ja && y >= WEIT; an = false; if (!rad || laeuft || !y) return; if (gut) los(); else { rad.classList.add("los"); zeige(0); } y = 0; };
    d.addEventListener("touchend", () => ende(true), { passive: true }); d.addEventListener("touchcancel", () => ende(false), { passive: true });
  }

  function app(win) {   // eine frisch geladene App im Rahmen
    try { if (win.__handy) return; win.__handy = true; hoere(win); ziehen(win); bald(); } catch (e) {}
  }
  window.HFHHandy = { app, halte };
  hoere(window); ziehen(window); bald();
})();
