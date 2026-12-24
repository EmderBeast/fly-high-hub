/* Fly High Hub – Seitenkopf (23.12.2026): jede Seite im Rahmen beginnt gleich: Name mit den drei Schrägstrichen, ein Satz, rechts „So geht's“.
   Vorher war oben in CC und Peak ein fast leeres Band, im Wiki stand auf jeder Seite derselbe Satz, und die Kurzhilfe war immer aufgeklappt
   (im CC-Simulator begann die Aufstellung dadurch erst bei 600 von 720 Pixeln).
   Wiki, CC, Peak: Kopfzeile .hbar der App. Für dich, Potentials, Resonanz, Scanner, Community: ihr eigener Kopf .hero, dort kommt nur der Knopf dazu.
   Braucht window.HFHShell.page() aus hub/shell.js und window.hfhGuide aus guide/guide.js. Aussehen: hub/theme.css, Abschnitt „Seitenkopf“. */
(function () {
  "use strict";
  const HOW = { de: "So geht's", en: "How it works", es: "Cómo funciona", fr: "Comment ça marche", pt: "Como funciona" };
  const lang = () => { const l = window.hfhHubLang ? window.hfhHubLang() : "en"; return HOW[l] ? l : "en"; };
  const guide = () => window.hfhGuide || { has: () => false, intro: () => "", isOpen: () => false, toggle() {} };
  const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  function make(doc, tag, cls) { const e = doc.createElement(tag); e.className = cls; return e; }

  // Titel + Satz in die Kopfzeile der App. Die vorhandene h1 wird benutzt, damit es bei einer Überschrift je Seite bleibt
  function heading(doc, bar, p) {
    const h1 = bar.querySelector("h1"); if (!h1) return;
    let w = bar.querySelector(".hub-pt");
    if (!w) {
      if (h1.parentElement === bar) { w = make(doc, "div", "hub-pt"); h1.before(w); w.append(h1); } else { w = h1.parentElement; w.classList.add("hub-pt"); }
      w.setAttribute("data-noi18n", ""); w.append(make(doc, "p", "hub-sub"));
    }
    if (p.app !== "wiki") set(h1, p.name);   // das Wiki setzt seine Überschrift selbst (Seite oder Artikel)
    // Startseite und Artikel tragen ihre große Überschrift selbst: oben bleiben nur Suche und Knopf
    const home = p.id === "wiki/home" || !!p.art; bar.classList.toggle("home", home);
    const own1 = home && [...doc.querySelectorAll("h1.wk-h1, .sta > h1")].some(e => e.offsetParent !== null); h1.style.display = own1 ? "none" : "";   // eine Hauptüberschrift je Seite
    h1.classList.toggle("long", h1.textContent.trim().length > 11);   // am Handy dann ohne Schrägstriche, sonst bricht der Name um
    // Viele Wiki-Seiten beginnen selbst mit einem erklärenden Satz: dann keinen zweiten darüber
    const own = p.app === "wiki" && [...doc.querySelectorAll(".wk-intro, .oldtool .intro")].some(e => e.offsetParent !== null);
    const s = w.querySelector(".hub-sub"), l = lang(), t = p.art || own ? "" : (l !== "de" && l !== "en" && guide().intro(p.id)) || p.desc || "";
    set(s, t); s.hidden = !t;
  }
  function tools(doc, host, p) {
    const help = guide().has(p.id) ? "guide" : p.video ? "video" : "";
    let box = host.querySelector(":scope > .hub-tools");
    if (!box) {
      box = make(doc, "div", "hub-tools"); box.setAttribute("data-noi18n", "");
      const r = host.querySelector(":scope > .hbar-r"); if (r) r.before(box); else host.append(box);
    }
    const wrong = !!window.HFHWrong && HFHWrong.place(doc, box, p.id);   // „Stimmt nicht?“ steht auf jeder Seite, auch ohne Hilfe (hub/wrong-knopf.js)
    if (box.hidden !== (!help && !wrong)) box.hidden = !help && !wrong;
    let b = box.querySelector(".hub-how");
    if (!help) { if (b) b.remove(); return ""; }
    if (!b) {
      b = make(doc, "button", "hub-how"); b.type = "button"; b.innerHTML = '<i aria-hidden="true"></i><span></span>'; box.append(b);
      const how = b; b.addEventListener("click", () => { if (how.dataset.help === "guide") { guide().toggle(how.dataset.key); draw(); } else window.HFHShell.video(); });
    }
    const open = help === "guide" && guide().isOpen(p.id);
    b.dataset.help = help; b.dataset.key = p.id;
    set(b.firstElementChild, help === "video" ? "▶" : "?"); set(b.lastElementChild, HOW[lang()]);
    if (help === "guide") b.setAttribute("aria-expanded", String(open)); else b.removeAttribute("aria-expanded");
    return help;
  }
  let raf = 0;
  const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
  function draw() {
    const S = window.HFHShell, p = S && S.page && S.page();
    if (p && p.id !== "wiki/home" && window.hfhHilfe) hfhHilfe();   // auf der Startseite begonnen: die Kurzhilfe ist noch nicht da (index.html)
    let doc = null; try { doc = p && p.frame && p.frame.contentDocument; } catch (e) {}
    let help = "";
    if (doc && doc.body) {
      const bar = doc.querySelector("header.hbar"), host = bar || [...doc.querySelectorAll(".hero")].find(h => h.offsetParent !== null);
      if (bar) heading(doc, bar, p);
      if (host) help = tools(doc, host, p); else if (window.HFHWrong) HFHWrong.place(doc, null, p.id);
      if (help === "guide" && guide().isOpen(p.id) && guide().place) guide().place();   // offene Anleitung: nach dem Neuzeichnen der Seite gleich wieder da
      // Diese Apps bauen ihren Kopf beim Zeichnen neu auf: sofort wieder einsetzen statt erst beim nächsten Takt
      if (!bar && !doc.__hubHead) { doc.__hubHead = 1; new MutationObserver(soon).observe(doc.body, { childList: true, subtree: true }); }
    }
    // Steht der Knopf im Seitenkopf, braucht die Kopfleiste kein zweites ▶ (gibt den Brotkrumen Platz)
    const on = !!help; if (document.body.classList.contains("has-how") !== on) { document.body.classList.toggle("has-how", on); if (S && S.fit) S.fit(); }
  }
  window.HFHHead = { draw };
  setInterval(draw, 700);   // Sprache gewechselt, App neu geladen, Seitenliste nachgeladen
  addEventListener("hashchange", () => setTimeout(draw, 30));
  draw();
})();
