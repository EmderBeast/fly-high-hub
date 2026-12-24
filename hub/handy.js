/* Fly High Hub – am Handy bedienen wie gewohnt (24.12.2026). Emders Video „Jakob's Law“: Leute verbringen ihre Zeit in anderen Apps und erwarten,
   dass sich deine genauso bedient.
   1. „Zurück“ (Taste oder Wischen vom Rand) schließt zuerst das offene Fenster: Menü, Suche, Anpassen, Konto, Kalender, „Stimmt nicht?“, Chat, Video
      und die Fenster in den Apps. Vorher wechselte dahinter die Seite, und das Fenster blieb stehen.
   2. Runterziehen ganz oben lädt die offene Seite neu. Die Hülle scrollt nicht selbst, darum tat der Browser das hier nie. Nur auf Seiten zum Lesen:
      in Simulatoren, Rechnern und Scanner gäbe es nichts Neues zu laden, aber ein Ergebnis zu verlieren.
   Am PC tut diese Datei nichts. Eingebunden in index.html nach shell.js, die Hülle meldet jede geladene App mit HFHHandy.app(). Dass eine Seite selbst nur
   einen Eintrag im Verlauf anlegt, regelt press() in shell.js. Test: node tools/hub/handy-test.cjs */
(function () {
  "use strict";
  if (!matchMedia("(pointer: coarse)").matches) return;

  // ---------- 1. „Zurück“ schließt das Fenster ----------
  // Solange ein Fenster offen ist, liegt dafür ein eigener Eintrag im Verlauf (state.fenster). „Zurück“ verbraucht ihn, und das Fenster geht zu.
  // Schließt man es selbst, geht der Eintrag wieder weg. Führt ein Link aus dem Fenster weiter, bleibt er liegen und wird auf dem Rückweg übersprungen
  const offen = win => [...win.document.querySelectorAll('dialog[open], [role="dialog"]')].filter(e => e.getClientRects().length).pop()
    || (win.document.body.classList.contains("drawer") ? win.document.getElementById("side") : null);
  function zu(win, w) {
    const d = win.document;
    if (w.id === "side") return d.getElementById("shade").click();
    if (w.close && w.tagName === "DIALOG") return w.close();
    if (w.closest(".hfhs") && win.HFHSearch) return win.HFHSearch.close();
    const a = d.activeElement;
    (a && w.contains(a) ? a : w.querySelector("button, input, a") || w).dispatchEvent(new win.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    if (offen(win) === w) { const x = w.querySelector(".x, .pclose, [data-evclose], [data-mgclose], .tsd-x") || [...w.querySelectorAll("button")].find(b => /^[✕×]$/.test(b.textContent.trim())); if (x) x.click(); }
  }
  function wache(win) {
    const h = win.history, da = () => !!(h.state && h.state.fenster); let mein = "";   // Adresse, zu der gerade so ein Eintrag gehört
    const pruefe = () => {
      const w = offen(win);
      if (w && !da()) try { h.pushState(Object.assign({}, h.state, { fenster: 1 }), ""); mein = win.location.href; } catch (e) {}
      if (!w && da()) { mein = ""; h.back(); }
    };
    const bald = () => setTimeout(pruefe, 120);
    for (const t of ["click", "keyup", "close"]) win.document.addEventListener(t, bald, true);   // close: <dialog>, das jemand mit Esc schließt
    win.addEventListener("popstate", () => {
      const w = offen(win), hier = mein === win.location.href;
      if (da()) { if (!w) h.back(); return; }
      if (w && mein) { zu(win, w); bald(); } else if (!w && hier) h.back();   // das Fenster hat sich von selbst geschlossen: der Schritt gilt der Seite
      mein = "";
    });
  }

  // ---------- 2. Runterziehen lädt neu ----------
  const LESEN = /^(wiki|me|com|pot|reso)(\/|$)/, NICHT = /^wiki\/(team-builder|diamond-calculator|gacha-calculator|exercising)/, WEIT = 64;
  const darf = () => { const s = window.HFHShell && HFHShell.where(); return !!s && (!s.app || LESEN.test(s.id) && !NICHT.test(s.id)); };
  let rad = null, laeuft = false;
  function zeige(y) {   // y = Weg des Zeichens unter der Kopfleiste
    if (!rad) {
      if (!y) return;
      const css = document.createElement("style");
      css.textContent = `#ziehen{position:fixed;left:50%;top:calc(var(--top,50px) - 48px);z-index:29;width:40px;height:40px;margin-left:-20px;border-radius:50%;display:grid;place-items:center;pointer-events:none;background:var(--h-card-hi,#143140);color:var(--h-dim,#93adb8);border:1px solid var(--h-line-hi,#2c5568);box-shadow:0 4px 16px rgba(0,0,0,.4)}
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
      if (Date.now() - t0 < 600 || l.classList.contains("on") && Date.now() - t0 < 15000) return;
      clearInterval(t); laeuft = false; rad.classList.remove("dreht"); zeige(0);
    }, 100);
  }
  function ziehen(win) {
    const d = win.document; let an = false, x0 = 0, y0 = 0, y = 0;
    d.addEventListener("touchstart", e => {
      an = false; if (e.touches.length !== 1 || laeuft || !darf() || offen(window) || offen(win) || d.documentElement.hasAttribute("data-rechnet")) return;
      if ((d.scrollingElement || d.documentElement).scrollTop > 0) return;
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

  const EIGEN = /^\/(cc|peak)\//;   // CC und Peak haben ihre eigene Wache, sie fragt im Match auch nach
  function app(win) {   // eine frisch geladene App im Rahmen
    try { if (win.__handy) return; win.__handy = true; if (!EIGEN.test(win.location.pathname)) wache(win); ziehen(win); } catch (e) {}
  }
  window.HFHHandy = { app };
  wache(window); ziehen(window);
})();
