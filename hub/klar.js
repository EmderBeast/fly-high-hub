/* Fehlertexte, die man versteht (24.12.2026). HFHKlar(e) sagt in einem Satz, was los ist und was hilft, statt „Failed to fetch“ oder „Unexpected token '<'“.
   HFHKlar(e, {datei: "…"}) nimmt für diesen Fall den eigenen Satz (Namen siehe TX). Eigene Meldungen in ganzen Sätzen (throw new Error("Keine Scan-Datei …")) bleiben, wie sie sind. Was niemand erwartet hat, ist ein Fehler im Hub: Es geht an
   /stats/ (hub/fehler.js), denn abgefangen erfährt sonst niemand davon.
   HFHKlar.lies(text) statt JSON.parse, wenn jemand die Datei oder den Text selbst gewählt hat: Nur dann ist „Diese Datei lässt sich nicht lesen“ richtig. Sonst war es eine Antwort des Hubs, die keine war.
   Geladen in scan/, cc/ und peak/. Test: node tools/hub/klar-test.cjs */
(function (w) {
  "use strict";
  const TX = {
    de: { netz: "Keine Verbindung zum Hub. Schau nach deinem Internet und versuch es noch einmal.",
      hub: "Der Hub antwortet gerade nicht. Versuch es in einer Minute noch einmal.",
      login: "Du bist nicht mehr angemeldet. Melde dich neu an und versuch es noch einmal.",
      voll: "Der Speicher deines Browsers für den Hub ist voll. Lösche im CC-Simulator ein Team oder einen Account, den du nicht mehr brauchst, und versuch es noch einmal.",
      bild: "Dieses Bild lässt sich nicht öffnen. Nimm einen normalen Screenshot als PNG oder JPG.",
      datei: "Diese Datei lässt sich nicht lesen. Es muss die Datei aus dem HFH Client, aus der App oder vom Bot sein.",
      halb: "Der Mitschnitt ist nicht vollständig. Schließ das Spiel ganz und starte es neu, während die App oder der Client mitliest.",
      sonst: "Das hat nicht geklappt. Lade die Seite neu und versuch es noch einmal. Passiert es wieder, sag es uns über „Stimmt nicht?“." },
    en: { netz: "No connection to the Hub. Check your internet and try again.",
      hub: "The Hub is not answering right now. Try again in a minute.",
      login: "You are signed out. Sign in again and retry.",
      voll: "Your browser has no space left for the Hub. In the CC simulator, delete a team or account you no longer need, then try again.",
      bild: "This picture cannot be opened. Use a normal screenshot, PNG or JPG.",
      datei: "This file cannot be read. It has to be the file from the HFH Client, the app or the bot.",
      halb: "The capture is not complete. Close the game completely and start it again while the app or the client is listening.",
      sonst: "That did not work. Reload the page and try again. If it happens again, tell us with “Wrong?”." }
  };
  const de = () => { try { return localStorage.getItem("hfh:lang") === "de"; } catch (e) { return false; } };
  // So melden Chrome, Firefox und Safari ein fehlendes Netz; dazu eigene Kurzmeldungen, wenn eine Datei der Seite nicht kam
  const NETZ = /^(Failed to fetch|NetworkError when|network error|Load failed|The (network|Internet) connection|The request timed out|Could not connect|error loading dynamically|Importing a module)|^(scan\/konto\.js|Tesseract|Worker|html-to-image)( fehlt)?$|^(load|language) \w+$|capmap\.json/i;
  function art(e) {
    const n = String(e && e.name || ""), m = String(e && e.message || (typeof e === "string" || typeof e === "number" ? e : "")).trim();
    if (/quota/i.test(n + m)) return "voll";
    if (/^Bild (blob|data):|attempting to read image/.test(m) || n === "EncodingError") return "bild";
    if (/^Bild /.test(m)) return "netz";                                                                                  // ein Bild des Hubs, etwa die Vorlagen des Scanners
    if (e && e.type === "error" && e.target || NETZ.test(m) || /^(Network|Timeout|Abort)Error$/.test(n)) return "netz";   // onerror eines <script> gibt ein Ereignis, keinen Fehler
    const s = /^(\d{3})$|\((\d{3})\)$/.exec(m); if (s) return /^40[13]$/.test(s[1] || s[2]) ? "login" : "hub";
    if (e && e.gewaehlt || /^Kein Mitschnitt/.test(m)) return "datei";
    if (n === "SyntaxError") return "hub";                                                                                // statt der Daten kam eine Fehlerseite oder die Anmeldung eines WLANs; Schreibfehler im Hub meldet der Browser schon beim Laden
    if (/Spieler-Paket|^Paket |^Kein Protobuf/.test(m)) return "halb";
    return n === "Error" && /\S+ \S+ \S/.test(m) && !/https?:|undefined|null|[{}<>]/.test(m) ? "" : "sonst";              // "" = eigener ganzer Satz
  }
  w.HFHKlar = function (e, eigen) {
    const a = art(e); if (!a) return e.message;
    if (a === "sonst") {
      console.warn("HFHKlar", e);
      let l = w.hfhF; try { l = w.parent.hfhF || l; } catch (x) {}
      if (l && e instanceof Error) l.push([{ type: "unhandledrejection", reason: e }, w]);
    }
    return eigen && eigen[a] || TX[de() ? "de" : "en"][a];
  };
  w.HFHKlar.lies = function (text) { try { return JSON.parse(text); } catch (e) { e.gewaehlt = true; throw e; } };
})(window);
