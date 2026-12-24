/* Fly High Hub – „Hat dir das geholfen?“ (24.12.2026). Die Hülle lädt diese Datei erst, wenn jemand auf diesem Gerät zum ersten Mal ein eigenes Ergebnis vor sich hat
   (HFHWin in hub/shell.js). Die Frage steht direkt am Ergebnis, nicht als Fenster davor, und kommt höchstens bei zwei Besuchen. Wer antwortet oder sie schließt, sieht sie nie wieder.
     Ja    Dank, Link teilen, und wo es geht der Hub als App: vorher bittet der Hub um nichts (hub/pwa.js)
     Nein  „Schreib es uns“ öffnet das Fenster von „Stimmt nicht?“ (hub/wrong.js)
   In der Ergebnis-Zeile eines Simulators ist am Handy kaum Platz: Dort steht die kurze Fassung (Hilfreich? 👍 👎) in der Reihe, die es schon gibt, damit nichts verrutscht.
   Der Merker "hfh3in1:win" = {t: erstes Ergebnis, n: so oft gefragt, a: 1 ja, 2 nein, 3 geschlossen} bleibt auf diesem Gerät. Gezählt werden help_yes und help_no (data-stat).
   Aussehen: hub/theme.css (.hub-hilf). Test: node tools/hub/erfolg-test.cjs */
(function () {
  "use strict";
  const WIN = "hfh3in1:win", TX = {
    de: { q: "Hat dir das geholfen?", kq: "Hilfreich?", ja: "Ja", nein: "Nein", zu: "Schließen", dank: "Danke! Zeig es einem Mitspieler:", kdank: "Danke!", link: "Link teilen", klink: "Teilen", app: "Als App", weh: "Danke für die Antwort. Was hat gefehlt?", kweh: "Was hat gefehlt?", sag: "Schreib es uns" },
    en: { q: "Did this help you?", kq: "Helpful?", ja: "Yes", nein: "No", zu: "Close", dank: "Thanks! Show it to a teammate:", kdank: "Thanks!", link: "Share link", klink: "Share", app: "Get the app", weh: "Thanks for the answer. What was missing?", kweh: "What was missing?", sag: "Tell us" },
    es: { q: "¿Te ha servido?", kq: "¿Útil?", ja: "Sí", nein: "No", zu: "Cerrar", dank: "¡Gracias! Enséñaselo a un compañero:", kdank: "¡Gracias!", link: "Compartir enlace", klink: "Compartir", app: "Como app", weh: "Gracias por la respuesta. ¿Qué te ha faltado?", kweh: "¿Qué ha faltado?", sag: "Cuéntanoslo" },
    fr: { q: "Est-ce que ça t’a aidé ?", kq: "Utile ?", ja: "Oui", nein: "Non", zu: "Fermer", dank: "Merci ! Montre-le à un coéquipier :", kdank: "Merci !", link: "Partager le lien", klink: "Partager", app: "En appli", weh: "Merci pour ta réponse. Qu’est-ce qui manquait ?", kweh: "Que manquait-il ?", sag: "Dis-le-nous" },
    pt: { q: "Isso te ajudou?", kq: "Útil?", ja: "Sim", nein: "Não", zu: "Fechar", dank: "Valeu! Mostre a um companheiro de time:", kdank: "Valeu!", link: "Compartilhar link", klink: "Compartilhar", app: "Como app", weh: "Obrigado pela resposta. O que faltou?", kweh: "O que faltou?", sag: "Conte para nós" }
  };
  const T = () => TX[window.hfhHubLang ? hfhHubLang() : "en"] || TX.en;
  const merk = o => { try { localStorage.setItem(WIN, JSON.stringify(Object.assign(JSON.parse(localStorage.getItem(WIN) || "{}") || {}, o))); } catch (e) {} };
  const alt = () => { try { return JSON.parse(localStorage.getItem(WIN) || "{}") || {}; } catch (e) { return {}; } };
  let ort = null, box = null, wache = null, blick = null, stand = "q", antwort = 0, kurz = false;

  // Zeichnet die Zeile: Satz, Knöpfe [Zeichen, Text (leer: nur das Zeichen), was dann, Zählername, Vorlesetext] und das ✕. Der Text steht in einem eigenen <span>: Dort sagt
  // hub/wrong-knopf.js „Keine Verbindung“, wenn das Fenster nicht lädt
  function mal(satz, knoepfe) {
    const d = box.ownerDocument, drin = box.contains(d.activeElement), knopf = ([z, text, tu, stat, lies]) => {
      const b = d.createElement("button"); b.type = "button"; b.append(text ? z + " " : z); if (text) { const w = d.createElement("span"); w.textContent = text; b.append(w); } if (stat) b.dataset.stat = stat; if (lies) { b.title = lies; b.setAttribute("aria-label", lies); } b.addEventListener("click", () => tu(b)); return b;
    }, s = d.createElement("span"); s.textContent = satz;
    box.replaceChildren(...(satz ? [s] : []), ...knoepfe.map(knopf)); if (!kurz) { const x = knopf(["✕", "", zu, "", T().zu]); x.className = "x"; box.append(x); }
    if (drin) box.querySelector("button").focus({ preventScroll: true });
  }
  function zeig() {
    const t = T(), P = window.HFHPwa, frei = ort.wo && ort.innen && ort.doc.querySelector(ort.wo); kurz = !!frei && frei.clientWidth < 700;
    if (stand === "ja") mal(kurz ? t.kdank : t.dank, [["🔗", kurz ? t.klink : t.link, () => HFHShell.teilen(), "help_share"], ...(P && P.kann() ? [["📲", kurz ? "App" : t.app, () => P.los(), "app_install"]] : [])]);
    else if (stand === "nein") mal(kurz ? "" : t.weh, [["✍️", kurz ? t.kweh : t.sag, b => HFHWrong.open(b)]]);
    else mal(kurz ? t.kq : t.q, [["👍", kurz ? "" : t.ja, () => sag("ja"), "help_yes", kurz && t.ja], ["👎", kurz ? "" : t.nein, () => sag("nein"), "help_no", kurz && t.nein]]);
  }
  function sag(s) { stand = s; antwort = s === "ja" ? 1 : 2; merk({ a: antwort }); zeig(); }
  function zu() { if (!antwort) merk({ a: antwort = 3 }); los(); box.remove(); box = ort = null; }
  function los() { if (wache) wache.disconnect(); if (blick) blick.disconnect(); wache = blick = null; }

  // Die Apps zeichnen ihr Ergebnis oft neu, dann hängt die Zeile sich wieder an. Solange gerechnet wird, ist der Platz leer und bleibt es
  function setz() {
    const z = ort && ort.doc.querySelector(ort.wo); if (!z || !(z.childElementCount - (z.lastElementChild === box))) return;
    if (ort.innen) { if (box.parentElement !== z) z.append(box); } else if (z.nextElementSibling !== box) z.after(box);
  }
  function hier(doc, wo, innen) {
    if (antwort || ort && ort.doc === doc && ort.wo === wo) return; los(); if (box) box.remove();
    ort = { doc, wo, innen }; box = doc.createElement("div"); box.className = "hub-hilf" + (innen ? "" : " frei"); box.setAttribute("role", "group"); box.setAttribute("aria-label", T().q); box.setAttribute("data-noi18n", "");
    zeig(); setz();
    // sofort, noch vor dem nächsten Bild: Ein Bild später wäre die Zeile kurz weg, und die Seite spränge
    wache = new doc.defaultView.MutationObserver(() => { if (box) setz(); }); wache.observe(doc.body, { childList: true, subtree: true });
    // Als gefragt gilt, wer die ganze Zeile auf dem Bildschirm hatte
    blick = new IntersectionObserver(l => { if (l.some(e => e.intersectionRatio > .95)) { blick.disconnect(); if (HFHShell.neuBeim("?")) merk({ n: (alt().n || 0) + 1 }); } }, { threshold: 1 }); blick.observe(box);
  }
  document.addEventListener("change", e => { if (e.target && e.target.classList && e.target.classList.contains("langSel")) setTimeout(() => { if (box) zeig(); }, 0); });
  addEventListener("resize", () => { if (box) zeig(); });
  window.HFHFrage = { hier, TX, gleich: () => { if (box) setz(); } };   // gleich: eine Seite hat neu gezeichnet und misst selbst weiter (me/pick.js)
})();
