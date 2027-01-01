/* „Ehrliche Zahlen“ (23.12.2026): aus wie vielen Matches eine Zahl kommt und wie sicher sie ist. Eine Stelle für den CC-Simulator, Peak und die
   Potential-Seiten, damit überall dasselbe steht und gerechnet wird.
   ci(list)        Mittel einer Liste von Scores: {n, mean, pm} – pm = halbe Breite des 95-%-Bereichs, in derselben Einheit
   diff(neu, alt)  Unterschied derselben Matches (gleiche Startwerte, gleich viele): {n, d, pm, sure} – sure: 1 sicher besser, -1 sicher schlechter, 0 zu knapp
   rate(w, n)      Siegquote: {n, p, pm} in Punkten (Wilson, auch bei 0 % und 100 % richtig)
   avgTxt, diffTxt, rateTxt   dasselbe als kurzer Satz in der Sprache der Seite; html: mit Farbe und Erklärung beim Zeigen
      html.pm         nur „±1,2 %“ neben einer Zahl, gelb mit „zu knapp“, wenn der Unterschied Zufall sein kann
   old(ver, wo)    ist die Zahl mit einer Fassung vor den letzten neuen Regeln gemessen? oldTxt(ver, Sprache, wo), html.old(ver, wo) sagen es, sonst "".
      wo: "peak" fragt nach den Regeln für Peak (RULES_PK), alles andere nach denen für Club Contest (RULES). Seit 4.63.336 sind das nicht mehr dieselben.
      html.old nennt mit "cc" und "peak" auch, was die Regeln ausmachen. "pk" ist Peak ohne diesen Satz, ohne wo ist es Club Contest ohne ihn.
      ver kann auch eine Liste sein (eine Seite mit Zahlen aus mehreren Messungen): Der Satz nennt dann alle alten davon, olds(ver) gibt sie zurück.
      Jede gespeicherte Zahl nennt so ihren Stand (25.12.2026). Nach einer neuen Messung steht ihre neue Fassung daneben, und der Hinweis ist von selbst weg.
   Läuft auch in Node (tools/hub/genau-test.cjs). */
(function (root) {
  "use strict";
  var LANGS = ["de", "en", "fr", "es", "pt"];
  var LOC = { de: "de-DE", en: "en-US", fr: "fr-FR", es: "es-ES", pt: "pt-BR" };
  var T = {
    from: ["aus {n} Matches", "from {n} matches", "sur {n} matchs", "de {n} partidos", "de {n} partidas"],
    pm: ["auf ±{x} genau", "accurate to ±{x}", "précis à ±{x}", "con ±{x} de margen", "com margem de ±{x}"],
    up: ["sicher besser", "clearly better", "vraiment mieux", "seguro mejor", "com certeza melhor"],
    dn: ["sicher schlechter", "clearly worse", "vraiment moins bien", "seguro peor", "com certeza pior"],
    eq: ["zu knapp, kann Zufall sein", "too close, may be luck", "trop serré, peut être le hasard", "muy justo, puede ser azar", "apertado demais, pode ser sorte"],
    near: ["zu knapp", "too close", "trop serré", "muy justo", "apertado demais"],
    pts: ["{x} Punkte", "{x} points", "{x} points", "{x} puntos", "{x} pontos"],
    why: ["Jedes Match läuft anders. In 95 von 100 Fällen liegt der wahre Schnitt höchstens {x} daneben. Das misst nur den Zufall, nicht, wie nah der Simulator am echten Spiel ist.",
      "Every match goes differently. In 95 out of 100 cases the true average is at most {x} away. This only measures luck, not how close the simulator is to the real game.",
      "Chaque match est différent. Dans 95 cas sur 100, la vraie moyenne s’en écarte d’au plus {x}. Cela mesure seulement le hasard, pas la fidélité du simulateur au vrai jeu.",
      "Cada partido sale distinto. En 95 de 100 casos la media real se aleja como mucho {x}. Esto solo mide el azar, no lo cerca que está el simulador del juego real.",
      "Cada partida é diferente. Em 95 de 100 casos a média verdadeira fica a no máximo {x}. Isso só mede a sorte, não o quanto o simulador se parece com o jogo real."],
    whyD: ["Beide Seiten spielen dieselben Matches. „Sicher“ heißt: Der Unterschied ist größer als das, was der Zufall bei so vielen Matches ausmacht (±{x}).",
      "Both sides play the same matches. “Clearly” means the difference is bigger than what luck does with this many matches (±{x}).",
      "Les deux côtés jouent les mêmes matchs. « Vraiment » : l’écart est plus grand que l’effet du hasard sur autant de matchs (±{x}).",
      "Ambos lados juegan los mismos partidos. «Seguro»: la diferencia es mayor que el efecto del azar con tantos partidos (±{x}).",
      "Os dois lados jogam as mesmas partidas. “Com certeza”: a diferença é maior que o efeito da sorte com tantas partidas (±{x})."],
    old: ["Gemessen mit Simulator {v}, vor den neuen Regeln", "Measured with simulator {v}, before the new rules", "Mesuré avec le simulateur {v}, avant les nouvelles règles",
      "Medido con el simulador {v}, antes de las nuevas reglas", "Medido com o simulador {v}, antes das novas regras"],
    // die Erklärung dazu in drei Teilen: was sich geändert hat, was das ausmacht (Club Contest oder Peak, sonst nichts) und wie es weitergeht
    oldWhy: ["Seit Simulator {r} gelten neue Regeln aus echten Matches, diese Zahlen sind davor gemessen.",
      "Since simulator {r} new rules from real matches apply, these numbers were measured before that.",
      "Depuis le simulateur {r}, de nouvelles règles tirées de vrais matchs s’appliquent, ces chiffres ont été mesurés avant.",
      "Desde el simulador {r} rigen reglas nuevas sacadas de partidos reales, estos números se midieron antes.",
      "Desde o simulador {r} valem novas regras tiradas de partidas reais, estes números foram medidos antes."],
    // Wirkung: dieselben Matches mit und ohne die Regeln, 1.000 je Bestteam im Club Contest (01.01.2027), die ganze Meta-Rangliste in Peak (24.12.2026)
    oldCc: ["Rechnest du heute nach, kommt etwas anderes heraus: bei den vier besten Global-Teams zwischen 4 % weniger und 7 % mehr, bei den vier japanischen zwischen 1 % weniger und 3 % mehr.",
      "If you simulate today you get something else: between 4 % less and 7 % more for the four best Global teams, between 1 % less and 3 % more for the four Japanese ones.",
      "Si tu simules aujourd’hui, le résultat change : entre 4 % de moins et 7 % de plus pour les quatre meilleures équipes de Global, entre 1 % de moins et 3 % de plus pour les quatre japonaises.",
      "Si simulas hoy, sale otra cosa: entre un 4 % menos y un 7 % más en los cuatro mejores equipos de Global, y entre un 1 % menos y un 3 % más en los cuatro japoneses.",
      "Se você simular hoje, o resultado muda: entre 4 % a menos e 7 % a mais nos quatro melhores times do Global, entre 1 % a menos e 3 % a mais nos quatro japoneses."],
    oldPeak: ["Rechnest du heute nach, gewinnen oder halten die besten Teams meist 4 bis 11 Punkte weniger. In einer Probe blieben in Global dieselben Teams vorne, in Japan tauschen einzelne den Platz.",
      "If you simulate today, the best teams mostly win or hold 4 to 11 points less. In a test run the same teams stayed in front in Global, in Japan a few swap places.",
      "Si tu simules aujourd’hui, les meilleures équipes gagnent ou tiennent le plus souvent 4 à 11 points de moins. Lors d’un essai, les mêmes équipes sont restées devant sur Global, au Japon quelques-unes échangent leur place.",
      "Si simulas hoy, los mejores equipos ganan o resisten casi siempre entre 4 y 11 puntos menos. En una prueba siguieron delante los mismos equipos en Global, en Japón algunos cambian de puesto.",
      "Se você simular hoje, os melhores times vencem ou seguram na maioria das vezes de 4 a 11 pontos a menos. Em um teste, os mesmos times ficaram na frente no Global, no Japão alguns trocam de lugar."],
    oldEnd: ["Neu gemessen wird später.", "They will be measured again later.", "Une nouvelle mesure viendra plus tard.", "Se volverán a medir más adelante.", "Eles serão medidos de novo mais tarde."],
  };
  // Die letzte Fassung, deren Regeln gespeicherte Zahlen spürbar ändern (nicht bei jeder kleinen Fassung erhöhen). Wer sie erhöht, misst auch HFH.BEST_AVG.now in
  // cc/index.html neu und passt oldCc und oldPeak an: tools/sim/LIESMICH.md, geprüft von tools/hub/altstand-test.cjs
  // RULES_PK: dasselbe für Peak. Regeln, die Peak auslässt (HFH.PEAK_RULES_OFF in peak/index.html), erhöhen nur RULES
  var RULES = "4.63.338", RULES_PK = "4.63.328";
  var rules = function (wo) { return wo === "peak" || wo === "pk" ? RULES_PK : RULES; };
  var lang = function () { var l = (root.HFH && root.HFH.LANG) || (root.document && root.document.documentElement.lang) || "en"; l = String(l).slice(0, 2); return LANGS.indexOf(l) < 0 ? "en" : l; };
  var t = function (k, v) { return T[k][LANGS.indexOf(lang())].replace(/\{(\w)\}/g, function (_, q) { return v[q]; }); };
  var num = function (v, d) { return Number(v).toLocaleString(LOC[lang()], { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var perc = function (v, d) { return num(v, d) + (lang() === "en" ? "%" : " %"); };
  // eine Stelle nach dem Komma; unter 0,1 zwei, damit nie „±0,0“ dasteht
  var dig = function (x) { return x < 0.095 ? 2 : 1; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]; }); };

  var mean = function (l) { var s = 0; for (var i = 0; i < l.length; i++) s += l[i]; return l.length ? s / l.length : 0; };
  var half = function (l, m) { var n = l.length, s = 0; if (n < 2) return Infinity; for (var i = 0; i < n; i++) s += (l[i] - m) * (l[i] - m); return 1.96 * Math.sqrt(s / (n - 1) / n); };
  function ci(l) { var m = mean(l); return { n: l.length, mean: m, pm: half(l, m) }; }
  function diff(a, b) {
    var n = Math.min(a.length, b.length), l = []; for (var i = 0; i < n; i++) l.push(a[i] - b[i]);
    var m = mean(l), p = half(l, m); return { n: n, d: m, pm: p, sure: sure(m, p) };
  }
  function sure(d, pm) { return !isFinite(pm) || Math.abs(d) <= pm || !d ? 0 : d > 0 ? 1 : -1; }
  function rate(w, n) {
    if (!n) return { n: 0, p: 0, pm: Infinity };
    var z = 1.96, p = w / n, den = 1 + z * z / n; return { n: n, p: 100 * p, pm: 100 * z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den };
  }
  // Sätze. pct: ± in Prozent des Mittels (0,012 = 1,2 %); pm: ± in Punkten Siegquote
  var fromTxt = function (n) { return t("from", { n: Number(n).toLocaleString(LOC[lang()]) }); };
  var pctX = function (rel) { var x = Math.abs(rel) * 100; return perc(x, dig(x)); };
  var ptsX = function (pm) { return t("pts", { x: num(pm, pm < 9.95 ? 1 : 0) }); };
  function avgTxt(o) { return fromTxt(o.n) + (isFinite(o.pct) ? ", " + t("pm", { x: pctX(o.pct) }) : ""); }
  function rateTxt(o) { return fromTxt(o.n) + (isFinite(o.pm) ? ", " + t("pm", { x: ptsX(o.pm) }) : ""); }
  function diffTxt(o) { var s = o.sure != null ? o.sure : sure(o.d, o.pct != null ? o.pct : o.pm); return (o.n ? fromTxt(o.n) + ", " : "") + t(s > 0 ? "up" : s < 0 ? "dn" : "eq", {}); }
  var cmp = function (x, y) { var a = String(x || "").split("."), b = String(y).split("."); if (a.length !== 3) return 0; for (var i = 0; i < 3; i++) if (+a[i] !== +b[i]) return +a[i] - +b[i]; return 0; };
  function olds(ver, wo) { return [].concat(ver).filter(function (v, i, l) { return cmp(v, rules(wo)) < 0 && l.indexOf(v) === i; }).sort(cmp); }
  function old(ver, wo) { return olds(ver, wo).length > 0; }
  function oldTxt(ver, l, wo) { return old(ver, wo) ? T.old[LANGS.indexOf(l || lang())].replace("{v}", olds(ver, wo).join(" / ")) : ""; }
  // Antippen oder Enter klappt die Erklärung darunter auf (am Handy gibt es keinen Hinweis beim Zeigen)
  var box = function (cls, txt, tip) { return tip ? '<button type="button" class="hz ' + cls + '" data-noi18n data-hz="' + esc(tip) + '" aria-expanded="false">' + esc(txt) + "</button>" : '<span class="hz ' + cls + '" data-noi18n>' + esc(txt) + "</span>"; };
  var html = {
    avg: function (o) { return box("", avgTxt(o), isFinite(o.pct) ? t("why", { x: pctX(o.pct) }) : ""); },
    rate: function (o) { return box("", rateTxt(o), isFinite(o.pm) ? t("why", { x: ptsX(o.pm) }) : ""); },
    // kurz, neben einem Prozentwert: „±1,2 %“, gelb und mit „zu knapp“, wenn es Zufall sein kann
    pm: function (o) { var s = sure(o.d, o.pct != null ? o.pct : o.pm), x = o.pct != null ? pctX(o.pct) : ptsX(o.pm); return box(s > 0 ? "up" : s < 0 ? "dn" : "eq", "±" + x + (s ? "" : " · " + t("near", {})), t("whyD", { x: x })); },
    diff: function (o) { var s = o.sure != null ? o.sure : sure(o.d, o.pct != null ? o.pct : o.pm); return box(s > 0 ? "up" : s < 0 ? "dn" : "eq", diffTxt(o), t("whyD", { x: o.pct != null ? pctX(o.pct) : ptsX(o.pm) })); },
    // was: "cc" oder "peak" nennt dazu, was die Regeln bei den besten Teams ausmachen; ohne was nur, dass die Zahl älter ist
    old: function (ver, was) { return old(ver, was) ? box("eq hz-old", oldTxt(ver, null, was), [t("oldWhy", { r: rules(was) }), was && was !== "pk" ? t(was === "peak" ? "oldPeak" : "oldCc", {}) : "", t("oldEnd", {})].filter(Boolean).join(" ")) : ""; },
  };
  var api = { ci: ci, diff: diff, rate: rate, sure: sure, avgTxt: avgTxt, rateTxt: rateTxt, diffTxt: diffTxt, fromTxt: fromTxt, old: old, olds: olds, oldTxt: oldTxt, RULES: RULES, RULES_PK: RULES_PK, html: html, t: function (k) { return t(k, {}); }, T: T, LANGS: LANGS };
  root.HFHGenau = api;
  if (root.document && root.document.head) {
    var css = root.document.createElement("style");
    css.textContent = ".hz{display:inline;appearance:none;background:none;border:0;padding:0;margin:0;min-height:0;font:inherit;font-size:max(12px,.86em);font-weight:500;line-height:1.4;letter-spacing:0;text-transform:none;text-align:inherit;white-space:normal;color:var(--ink-3,#a0a0b2)}"
      + "button.hz{cursor:help;text-decoration:underline dotted;text-decoration-thickness:1px;text-underline-offset:3px}button.hz:focus-visible{outline:2px solid var(--accent,#46e0dc);outline-offset:3px;border-radius:3px}"
      + ".hz.up{color:var(--good,#4bd37b)}.hz.dn{color:var(--bad,#ff6b7a)}.hz.eq{color:var(--warn,#f3b33d)}.hz-tip{display:block;margin:4px 0 0;font-size:12px;font-weight:400;line-height:1.45;color:var(--ink-2,#c9c9d6);white-space:normal;text-align:left}";
    root.document.head.appendChild(css);
    root.document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest && e.target.closest("button.hz[data-hz]"); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      var n = b.nextElementSibling, open = n && n.classList.contains("hz-tip"); if (open) n.remove(); else { n = root.document.createElement("span"); n.className = "hz-tip"; n.setAttribute("role", "status"); n.setAttribute("data-noi18n", ""); n.textContent = b.getAttribute("data-hz"); b.after(n); }
      b.setAttribute("aria-expanded", String(!open));
    }, true);
  }
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
