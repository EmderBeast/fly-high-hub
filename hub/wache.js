/* Fly High Hub – „Zurück“ (Handy-Taste, Wischen, Browser) im CC-Simulator und in Peak (24.12.2026): schließt zuerst das offene Fenster und fragt im Match nach,
   statt die Seite zu verlassen. Dafür hat ein offenes Fenster einen eigenen Eintrag im Verlauf des Rahmens ({hfhWin: Nummer}). Geht das Fenster mit seinem Knopf
   zu, geht auch der Eintrag, solange nichts darüber liegt (im Hub legt jeder Seitenwechsel oben einen eigenen an). Liegt er schon tiefer, überspringt „Zurück“ ihn später.
   Vorher hatte jede der beiden Seiten eine eigene Fassung: In CC fragte das zweite Match nach einem Ausflug auf eine andere Seite nicht mehr nach, in Peak fragte keins.
   Alle übrigen Fenster des Hubs macht hub/handy.js. Test: node tools/hub/zurueck-test.cjs, mit der echten Taste

   HFHWache(offen, zurueck): offen() = das oberste offene Fenster oder null, zurueck(Fenster) = was „Zurück“ damit tut (ein Fenster kann seine eigene Antwort
   mitbringen: #play.zurueck). Die Wache sieht nach jedem Tippen nach. Antwort: schau(), aufzurufen, wenn ein Fenster ohne Tippen auf- oder zugeht */
window.HFHWache = function (offen, zurueck) {
  "use strict";
  const oben = (() => { try { return window.top.location.origin === location.origin ? window.top : window; } catch (e) { return window; } })();
  const nr = () => (history.state || {}).hfhWin || 0;
  // mein: Eintrag des Fensters, das gerade offen ist, ort und adresse: wo Hub und Rahmen dabei standen. steht: Eintrag, auf dem der Rahmen gerade steht. selbst: wir gehen gerade selbst zurück.
  // Es gilt, bis der Browser geantwortet hat, höchstens 1,5 s. Gezählt wird in kleinen Schritten: Auf einem langsamen Handy kommt die Antwort erst nach der Rechnung, die gerade läuft. Mit der
  // Uhr waren die 1,5 s dann schon um, und nach „Dieses Team nehmen“ ging es noch eine Seite weiter zurück. weiter: dabei räumen wir Einträge von Fenstern weg, die längst zu sind. Wer mit offenem Match mehrmals wegging und wiederkam, hat mehrere davon, ein „Zurück“ überspringt alle
  let mein = 0, ort = "", adresse = location.href, steht = nr(), selbst = 0, weiter = false, uhr = 0;
  const merken = () => { history.scrollRestoration = "auto"; };   // der Browser merkt sich die Stelle wieder selbst, für Neuladen und den Weg zurück von einer anderen Seite
  let frist = 0; const noch = n => { clearTimeout(frist); frist = setTimeout(() => { if (n) noch(n - 1); else selbst = 0; }, 100); };
  const geh = raeumt => { selbst = 1; weiter = raeumt; noch(15); history.back(); };
  function pruefe() {
    const w = offen();
    // replaceState zuerst: War man schon einmal auf der Seite, ging zurück und kam wieder, kennt der jetzige Eintrag des Browsers diesen Rahmen noch nicht. Ohne das käme
    // hier kein popstate an: Der erste Druck auf „Zurück“ tat dann nichts und der zweite verließ das Match ohne Nachfrage
    // scrollRestoration: Geht der Eintrag wieder weg, stellte der Browser sonst die Stelle von vor dem Öffnen her. Wer in einem Fenster „Als dein Team laden“ oder einen Gegner antippte,
    // landete deshalb mitten in der neuen Seite statt oben oder bei der Karte
    if (w && !mein) try { ort = oben.location.href; adresse = location.href; mein = steht = Date.now(); history.scrollRestoration = "manual"; history.replaceState(history.state, ""); history.pushState({ hfhWin: mein }, ""); } catch (e) { mein = 0; }
    else if (!w && mein) { const obenauf = nr() === mein && oben.location.href === ort; mein = 0; if (obenauf) geh(false); else merken(); }
  }
  const gleich = () => { clearTimeout(uhr); uhr = setTimeout(pruefe, 90); };   // gleich: oft geht ein Fenster zu und sofort das nächste auf
  addEventListener("popstate", () => {
    const vorher = steht, wir = !weiter && !!selbst, link = location.href !== adresse;   // link: ein Seitenwechsel im Rahmen, kein „Zurück“
    steht = nr(); selbst = 0; weiter = false; adresse = location.href; setTimeout(merken, 100);
    if (link || wir || !vorher || steht === vorher) return;
    mein = 0; const w = offen(); if (!w) return geh(true);   // der Eintrag eines Fensters, das längst zu ist
    if (w.zurueck) w.zurueck(); else zurueck(w);
    gleich();
  });
  // Der Hub ging woanders hin: darüber liegen neuere Einträge. Ist das Fenster danach noch offen, bekommt es beim nächsten Tippen einen neuen
  if (oben !== window) oben.addEventListener("hashchange", () => { mein = selbst = 0; });
  addEventListener("pagehide", merken);
  document.addEventListener("click", gleich, true);
  document.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") gleich(); }, true);
  return () => { if (!mein && offen()) pruefe(); else gleich(); };
};
