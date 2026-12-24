/* Fly High Hub – der Knopf „Stimmt nicht?“ / „Wrong?“ auf jeder Seite (23.12.2026). Das Fenster dazu steht in hub/wrong.js und lädt erst beim Antippen:
   es ist groß, und die meisten Besucher brauchen es nie (24.12.2026, leichterer Start).

   Wo der Knopf steht. Regel: nichts verdecken und möglichst nur einer je Bildschirm.
     PC     ruhig im Seitenkopf links neben „So geht's“ (hub/pagehead.js ruft place()), auf Übersichten oben rechts (renderArea in hub/shell.js).
            Auf langen Seiten dazu eine Zeile ganz am Ende, weil der Kopf dort weit weg ist.
     Handy  diese Zeile am Ende jeder Seite und ein Eintrag im Menü ☰. Oben füllen Name, „So geht's“ und Suche schon die ganze Breite.
   In der Hülle öffnet alles mit dem Attribut data-wrong das Fenster. Von außen: HFHWrong.open().
   Aussehen: hub/theme.css (gilt auch in den Apps). Test: node tools/hub/stimmt-nicht-test.cjs */
(function () {
  "use strict";
  const GONE = 20000;   // so lange gilt eine Markierung noch, die beim Antippen des Menüs verschwunden ist (ms)
  const TX = {
    de: { btn: "Stimmt nicht?", tip: "Stimmt auf dieser Seite etwas nicht? Sag es uns", end: "Fehler auf dieser Seite gefunden?", side: "Stimmt nicht? Sag es uns", off: "Keine Verbindung" },
    en: { btn: "Wrong?", tip: "Something wrong on this page? Tell us", end: "Found a mistake on this page?", side: "Wrong? Tell us", off: "No connection" },
    es: { btn: "¿Algo mal?", tip: "¿Hay algo mal en esta página? Cuéntanoslo", end: "¿Has visto un error en esta página?", side: "¿Algo mal? Cuéntanoslo", off: "Sin conexión" },
    fr: { btn: "Une erreur ?", tip: "Une erreur sur cette page ? Dis-le-nous", end: "Tu as vu une erreur sur cette page ?", side: "Une erreur ? Dis-le-nous", off: "Pas de connexion" },
    pt: { btn: "Algo errado?", tip: "Algo errado nesta página? Conte para nós", end: "Achou um erro nesta página?", side: "Algo errado? Conte para nós", off: "Sem conexão" }
  };

  // ---------- Knopf und Zeile ----------
  const T = () => TX[window.hfhHubLang ? hfhHubLang() : "en"] || TX.en, esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4.5h12.5l-2.8 4.2 2.8 4.3H6"/></svg>';
  const button = (cls, text) => `<button type="button" class="${cls}" data-wrong title="${esc(T().tip)}">${FLAG}<span>${esc(text)}</span></button>`;
  // Für die Hülle (hub/shell.js): "side" = Eintrag im Menü ☰, "head" = oben rechts auf einer Übersicht, "end" = Zeile am Ende
  const html = where => where === "side" ? button("ibtn wrongOpen", T().side) : where === "head" ? button("hub-wrong", T().btn)
    : `<div class="hub-end"><span>${esc(T().end)}</span>${button("hub-wrong", T().btn)}</div>`;
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-wrong]"); if (b) open(b); });
  let da = null;
  const fenster = () => da || (da = new Promise((ok, fail) => {
    const s = document.createElement("script"); s.src = "hub/wrong.js"; s.onload = ok; s.onerror = () => { da = null; s.remove(); fail(); }; document.head.append(s);
  }));
  const vorab = () => { fenster().catch(() => {}); };   // schon beim Antippen, der Finger liegt noch auf dem Knopf
  async function open(b) {
    const q = quoted(); if (b) b.setAttribute("aria-busy", "true");
    const gut = await fenster().then(() => true, () => false); if (b) b.removeAttribute("aria-busy");
    if (gut) { mark = null; return HFHWrongFenster.open(b, q); }
    if (!b || b.hasAttribute("data-aus")) return;   // steht schon da
    const s = b.lastElementChild, text = s.textContent; b.setAttribute("data-aus", ""); s.textContent = T().off; setTimeout(() => { s.textContent = text; b.removeAttribute("data-aus"); }, 3000);
  }

  // Für die Apps im Rahmen: hub/pagehead.js ruft das bei jedem Durchgang auf. Rückgabe: steht im Kopf gerade ein Knopf?
  const put = (el, text, tip) => { if (el.hasAttribute("data-aus")) return; const s = el.lastElementChild; if (s.textContent !== text) s.textContent = text; if (el.title !== tip) el.title = tip; };
  function make(doc) {
    const b = doc.createElement("button"); b.type = "button"; b.className = "hub-wrong"; b.innerHTML = FLAG + "<span></span>";
    b.addEventListener("pointerdown", () => { remember(doc); vorab(); });   // der Tipp hebt die Markierung auf: vorher merken
    b.addEventListener("click", () => open(b)); return b;
  }
  function place(doc, box, id) {
    const t = T(), home = id === "wiki/home";   // Startseite: oben gehört der Platz der großen Karte
    if (box) {
      let b = box.querySelector(".hub-wrong"); if (!b) box.prepend(b = make(doc));
      put(b, t.btn, t.tip); if (b.hidden !== home) b.hidden = home;
    }
    const col = doc.querySelector(".mainc"); if (!col) return !home;
    let end = col.querySelector(":scope > .hub-end");
    if (!end) { end = doc.createElement("div"); end.className = "hub-end"; end.setAttribute("data-noi18n", ""); end.innerHTML = "<span></span>"; end.append(make(doc)); }
    if (col.lastElementChild !== end) col.append(end);
    if (end.firstElementChild.textContent !== t.end) end.firstElementChild.textContent = t.end;
    put(end.lastElementChild, t.btn, t.tip);
    const s = doc.scrollingElement || doc.documentElement, far = home || s.scrollHeight - end.offsetHeight > s.clientHeight * 1.6;   // lange Seite: der Kopf ist weit weg. Die Startseite hat keinen
    if (end.classList.contains("far") !== far) end.classList.toggle("far", far);
    return !home;
  }

  // ---------- Markierter Text als Zitat ----------
  let mark = null;
  function marked(doc) {
    try { const a = doc.activeElement; return a && /^(INPUT|TEXTAREA)$/.test(a.tagName) ? "" : String(doc.getSelection()).trim(); } catch (e) { return ""; }   // nichts aus Eingabefeldern
  }
  function remember(doc) { const s = marked(doc); if (s.length > 2) mark = { s, doc, t: Date.now() }; }
  const shown = () => { const f = document.querySelector("main iframe.on"); try { return f && f.contentDocument || document; } catch (e) { return document; } };
  document.addEventListener("pointerdown", e => { const t = e.target.closest ? e.target : null; if (!(t && t.closest("#wrong"))) remember(shown()); if (t && t.closest("[data-wrong]")) vorab(); }, true);   // z. B. Handy: Text markieren, dann ☰
  function quoted() {
    const doc = shown(), s = marked(doc); if (s.length > 2) return s;
    return mark && mark.doc === doc && Date.now() - mark.t < GONE ? mark.s : "";
  }

  window.HFHWrong = { open, html, place, TX };
})();
