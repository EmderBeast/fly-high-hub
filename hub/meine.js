/* „Nur meine Karten“ (25.12.2026): derselbe Schalter in den Tierlisten (CC und Peak), bei „Bestes Team je Spieler“, Potentials und Resonanz.
   Welche Karten jemand hat, weiß nur wiki/lib/besitz.js. Die Wahl gilt für alle diese Listen auf diesem Gerät.
     HFHMeine.neu = zeichnen    ruft diese Seite auf, wenn sich etwas ändert (Schalter, Karten in einem anderen Fenster des Hubs eingetragen)
     HFHMeine.selten = id => "SP"   sagt die Seltenheit einer Karte
     HFHMeine.zeigt(id)         gehört die Karte in die Liste?
     HFHMeine.aus()             bis zum nächsten Laden alles zeigen
     HFHMeine.html(ids, art)    der Schalter. ids = alle Karten der Liste (für die Zahl am Knopf), art = "chip" für Seiten, deren Knöpfe .chip/.on heißen
   Prüfung: tools/hub/meine-test.cjs */
(() => {
  "use strict";
  const KEY = "hfh3in1:meine", FILE = "/wiki/lib/besitz.js?v=1";   // hfh3in1: nur auf diesem Gerät (hub/account.js)
  const TXT = {
    de: ["Alle Karten", "Nur meine", "Du hast noch keine Karten eingetragen.", "Karten eintragen", "Meine Karten"],
    en: ["All cards", "Only mine", "You have not added any cards yet.", "Add your cards", "My cards"],
    es: ["Todas las cartas", "Solo las mías", "Aún no has añadido cartas.", "Añadir mis cartas", "Mis cartas"],
    fr: ["Toutes les cartes", "Seulement les miennes", "Tu n’as pas encore ajouté de cartes.", "Ajouter mes cartes", "Mes cartes"],
    pt: ["Todas as cartas", "Só as minhas", "Você ainda não adicionou cartas.", "Adicionar minhas cartas", "Minhas cartas"],
  };
  const t = i => { let l = ""; try { l = localStorage.getItem("hfh:lang") || ""; } catch (e) {} return (TXT[(window.HFH && HFH.LANG) || l] || TXT[l] || TXT.en)[i]; };
  let wahl = false, leer = false, da = null, fertig = !!window.HFHBesitz; try { wahl = localStorage.getItem(KEY) === "1"; } catch (e) {}
  // Einmal je Zeichnen frisch gelesen: Im selben Fenster kann jemand gerade eine Karte angetippt oder das Konto gewechselt haben. da = null: noch keine eigene Karte eingetragen
  // N und R zählen wie auf „Für dich“: alle, außer den abgewählten, wenn das dort so eingestellt ist
  let gelesen = false, stand = ""; const lies = () => { if (gelesen) return; gelesen = true; queueMicrotask(() => { gelesen = false; });
    const L = window.HFHBesitz ? HFHBesitz.liste() : null; let nr = true; try { nr = (JSON.parse(localStorage.getItem("hfhme:prefs") || "{}") || {}).nr !== false; } catch (e) {}
    stand = L ? [nr, ...L.alle].sort().join() + "|" + (nr ? [...L.off].sort().join() : "") : ""; da = L && L.alle.size ? id => L.alle.has(+id) || nr && /^[NR]$/.test(M.selten(+id) || "") && !L.off.has(+id) : null; };
  const an = () => { lies(); return wahl && !!da; }, neu = () => { if (M.neu) M.neu(); };
  const M = window.HFHMeine = {
    neu: null, selten: () => "", an, zeigt: id => !an() || da(id),
    aus() { wahl = false; },   // ein Link auf eine bestimmte Karte zeigt sie auch, wenn man sie nicht hat. Gemerkt bleibt die Wahl
    html(ids, art) {
      if (!fertig) return "";
      lies(); const n = da ? ids.filter(da).length : 0, k = (v, on, text) => `<button type="button"${art ? ` class="${art}${on ? " on" : ""}"` : ""} data-meine="${v}" aria-pressed="${on}">${text}</button>`;
      return `<div class="chips" role="group" aria-label="${t(4)}" data-noi18n>${k(0, !an(), t(0))}${k(1, an(), t(1) + (n ? ` (${n})` : ""))}</div>`
        + (leer ? `<p class="hint small" role="status" data-noi18n>${t(2)} <a href="/#scan/account" target="_top">${t(3)}</a></p>` : "");
    },
  };
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-meine]"); if (!b) return;
    gelesen = false; lies(); const v = b.dataset.meine === "1"; leer = v && !da; wahl = v && !leer;
    try { if (wahl) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch (x) {}
    neu(); const w = document.querySelector(`[data-meine="${v ? 1 : 0}"]`); if (w) w.focus({ preventScroll: true });
  });
  addEventListener("storage", e => { if (e.key === KEY) wahl = e.newValue === "1"; else if (!/^hfh:own$|^hfhme:prefs$|^hfh-cc-sim-v1:/.test(e.key || "")) return; else { const vor = stand; lies(); if (stand === vor) return; }   // der Simulator speichert oft, die Karten ändern sich selten
    leer = false; neu(); });
  if (!window.HFHBesitz) { const s = document.createElement("script"); s.src = FILE; s.onload = () => { fertig = true; neu(); }; document.head.appendChild(s); }
})();
