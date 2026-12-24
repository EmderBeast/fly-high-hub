/* Fehler im Hub melden (24.12.2026). Geht etwas kaputt, erfährt Emder es auf /stats/: welcher Fehler, Datei mit Zeile und Spalte, Seite, Art des Browsers.
   Nie dabei: was jemand eingegeben hat, Namen, Adressen, eine Kennung. Von der Meldung bleibt nur der feste Text des Browsers, ohne alles in Anführungszeichen und
   ohne Zahlen, und auch das nur bei Fehlern im Programm selbst. Der Dienst (functions/api/stats) prüft es noch einmal und speichert nur, wie oft es am Tag vorkam.

   Im Kopf jeder App steht als erstes Skript eine Zeile, die Fehler in window.hfhF des Hubs sammelt, auch die aus den Rahmen und bevor sonst etwas geladen ist.
   hub/stats.js holt diese Datei erst, wenn dort etwas liegt. Test: tools/hub/fehler-test.cjs (dort steht auch die Zeile) */
(function () {
  "use strict";
  const S = window.HFHStat, L = window.hfhF; if (!S || !L || S.off()) return;
  const EIGEN = /^(Type|Reference|Syntax|Range)Error$/;                                                   // Meldungen des Browsers; eigene Texte (new Error("…")) könnten Eingaben enthalten
  const NETZ = /fetch|network|load failed|connection|cancel|timed? ?out/i, LAUT = /^ResizeObserver loop|^Script error\.?$/;   // schwaches Netz, harmlose Hinweise, fremde Skripte
  const STRICH = "[\"'`\\u2018-\\u201f\\u00ab\\u00bb]", ZITAT = new RegExp(STRICH + ".*" + STRICH, "g");
  const rein = t => t.replace(/^Uncaught (\(in promise\) )?/, "").replace(/^\w*Error: /, "").replace(/\w+:\/\/\S+/g, "").replace(ZITAT, "").replace(/[^A-Za-z .,:;()_$<>=\/-]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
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
    if (e.hub) { if (!netz && navigator.onLine !== false) melde(e.hub, e.f); return; }                        // von der Hülle selbst: eine App kam nicht hoch
    const z = e.target;
    // Eine eigene Datei kam nicht an. Ein schwaches Netz ist kein Fehler des Hubs, eine Datei, die es nicht gibt, schon: noch einmal fragen
    if (z && /^(SCRIPT|LINK)$/.test(z.nodeName)) {
      const url = z.src || z.href, f = datei(url, w); if (!f) return;
      fetch(url, { method: "HEAD", cache: "no-store" }).then(r => { if (r.status >= 400) melde("File" + r.status, f); else netz = true; }, () => { netz = true; }); return;
    }
    const x = e.type === "unhandledrejection" ? e.reason : e.error, text = String(x && x.message || e.message || "");
    const name = String(x && x.name || (/^(?:Uncaught )?(\w*Error)\b/.exec(text) || [])[1] || "").replace(/[^A-Za-z]/g, "").slice(0, 30);
    if (!name || name === "AbortError" || LAUT.test(text) || name === "TypeError" && NETZ.test(text)) return;
    // Wo: das Ereignis sagt es selbst, bei einem Versprechen (Promise) die erste eigene Zeile im Stapel
    let ort = e.filename ? [e.filename, e.lineno, e.colno] : null;
    if (!ort) for (const l of String(x && x.stack || "").split("\n")) { const m = /(https?:\/\/[^\s()]+?):(\d+):(\d+)\)?$/.exec(l.trim()); if (m && datei(m[1], w)) { ort = m.slice(1); break; } }
    const f = ort && datei(ort[0], w); if (f) melde(name, [f, ort[1], ort[2]].join(":"), EIGEN.test(name) ? rein(text) : "");
  }
  const annehmen = p => { try { nimm(p[0], p[1]); } catch (e) {} };
  const bisher = L.splice(0); L.push = annehmen; bisher.forEach(annehmen);
})();
