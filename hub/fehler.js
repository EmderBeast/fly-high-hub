/* Fehler im Hub melden (24.12.2026). Geht etwas kaputt, erfährt Emder es auf /stats/: welcher Fehler, Datei mit Zeile und Spalte, Seite, Art des Browsers.
   Nie dabei: was jemand eingegeben hat, Namen, Adressen, eine Kennung. Vom Text des Browsers geht nur mit, welcher der festen Sätze unten darin vorkommt. Der Dienst
   (functions/api/stats) nimmt auch nur diese an und speichert nur, wie oft es am Tag vorkam.

   Im Kopf jeder App steht als erstes Skript eine Zeile, die Fehler in window.hfhF des Hubs sammelt, auch die aus den Rahmen und bevor sonst etwas geladen ist.
   hub/stats.js holt diese Datei erst, wenn dort etwas liegt. Test: tools/hub/fehler-test.cjs (dort steht auch die Zeile) */
(function () {
  "use strict";
  const S = window.HFHStat, L = window.hfhF; if (!S || !L || S.off()) return;
  // Der Rest des Textes könnte enthalten, was jemand eingegeben hat, auch ohne Anführungszeichen: „Iterator value Sarah is not an entry object“. Dieselbe Liste steht im Dienst
  const SATZ = ["Cannot read properties of undefined", "Cannot read properties of null", "Cannot set properties of undefined", "Cannot set properties of null", "can't access property", "undefined or null to object", "Cannot destructure",
    "is not a function", "is not a constructor", "is not iterable", "is not an object", "is not defined", "Can't find variable", "before initialization", "constant variable", "readonly property", "read only property",
    "Maximum call stack", "too much recursion", "array length", "string length", "Invalid time value", "Invalid count value", "JSON", "egular expression", "Unexpected token", "Unexpected identifier", "Unexpected end", "missing )",
    "Failed to execute", "Failed to construct", "is undefined", "is null"];
  // Schwaches Netz: So fangen die Meldungen von Chrome, Firefox und Safari dazu an. Nur am Anfang, sonst fiele auch „… (reading 'cancel')“ darunter, ein echter Fehler
  const NETZ = /^(Failed to fetch|network error|NetworkError when|error loading dynamically|Load failed|The (network|Internet) connection|The request timed out|cancell?ed|A server with|Could not connect|Importing a module)/i;
  const LAUT = /^ResizeObserver loop|^Script error\.?$/;                                                    // harmlose Hinweise, fremde Skripte
  // Eigene Datei ohne Adresse und ohne alles nach dem „?“. Fremde Dateien (Erweiterungen im Browser) geben ""
  const datei = (u, w) => { try { const a = new URL(u, w.location.href); return a.origin === location.origin ? a.pathname.slice(1).replace(/(^|\/)$/, "$1index.html") : ""; } catch (e) { return ""; } };
  const u = navigator.userAgent, art = [["samsung", /SamsungBrowser/], ["edge", /Edg/], ["opera", /OPR|Opera/], ["firefox", /Firefox|FxiOS/], ["webview", /; wv\)/], ["chrome", /Chrome|CriOS/], ["safari", /Safari/]].find(x => x[1].test(u));
  const browser = (art ? art[0] : "other") + (/Mobi|Android|iPhone|iPad/.test(u) ? "-m" : "") + ([].toSorted ? "" : "-old");   // old: älter als etwa Anfang 2023

  let n = 0, netz = false;   // netz: Eine Datei fehlte nur, weil das Netz weg war. Kommt die App deshalb nicht hoch, liegt es nicht am Hub
  function melde(k, f, t) {
    let war = []; try { war = (sessionStorage.getItem("st:x") || "").split("\n").filter(Boolean); } catch (e) {}
    const das = [k, f, t || ""].join("|"); if (n > 2 || war.length > 4 || war.includes(das)) return;      // höchstens drei je Laden und fünf je Besuch, denselben nur einmal
    n++; try { sessionStorage.setItem("st:x", war.concat(das).join("\n")); } catch (e) {}
    S.send({ x: 1, p: S.seite() || location.hash.slice(1).split("?")[0] || location.pathname, k, f, t: t || "", b: browser });
  }
  function nimm(e, w) {
    // Von der Hülle selbst: eine App kam nicht hoch. Antwortet der Hub gerade gar nicht, lag es am Netz
    if (e.hub) { if (!netz) fetch("/" + e.f, { method: "HEAD", cache: "no-store" }).then(r => { melde(r.ok ? e.hub : "File" + r.status, e.f); }, () => {}); return; }
    const z = e.target;
    // Eine eigene Datei kam nicht an. Ein schwaches Netz ist kein Fehler des Hubs, eine Datei, die es nicht gibt, schon: noch einmal fragen
    if (z && /^(SCRIPT|LINK)$/.test(z.nodeName)) {
      const url = z.src || z.href, f = datei(url, w); if (!f) return;
      fetch(url, { method: "HEAD", cache: "no-store" }).then(r => { if (r.status >= 400) melde("File" + r.status, f); else netz = true; }, () => { netz = true; }); return;
    }
    const x = e.type === "unhandledrejection" ? e.reason : e.error, text = String(x && x.message || e.message || "").replace(/^Uncaught (\(in promise\) )?(\w*Error: )?/, "");
    // Die Art nur von echten Fehlern: Ein geworfenes Team hat auch ein „name“
    const echt = /^\[object (Error|DOMException)\]$/.test(Object.prototype.toString.call(x)), name = String(echt && x.name || (/^(?:Uncaught )?(\w*Error)\b/.exec(e.message || "") || [])[1] || "").replace(/[^A-Za-z]/g, "").slice(0, 30);
    if (!name || /^(Abort|Network|Timeout)Error$/.test(name) || LAUT.test(text) || name === "TypeError" && NETZ.test(text)) return;
    // Wo: das Ereignis sagt es selbst, bei einem Versprechen (Promise) die oberste Zeile im Stapel, die eine Datei nennt. Ist das eine fremde (Erweiterung), war es nicht der Hub.
    // Die Teile des CC-Simulators nennen sich ohne Adresse (data/ui.….js), datei() rechnet sie von der Seite aus, in der sie laufen
    let ort = e.filename ? [e.filename, e.lineno, e.colno] : null;
    if (!ort) for (const l of String(x && x.stack || "").split("\n")) { const m = /([^\s()@]+):(\d+):(\d+)\)?$/.exec(l.trim()); if (m && /^https?:|\.js$/.test(m[1])) { ort = m.slice(1); break; } }
    const f = ort && datei(ort[0], w); if (f) melde(name, [f, ort[1], ort[2]].join(":"), SATZ.find(s => text.indexOf(s) >= 0));
  }
  const annehmen = p => { try { nimm(p[0], p[1]); } catch (e) {} };
  const bisher = L.splice(0); L.push = annehmen; bisher.forEach(annehmen);
})();
