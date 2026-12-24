/* „Ehrliche Zahlen“ (23.12.2026): aus wie vielen Matches eine Zahl kommt und wie sicher sie ist. Eine Stelle für den CC-Simulator, Peak und die
   Potential-Seiten, damit überall dasselbe steht und gerechnet wird.
   ci(list)        Mittel einer Liste von Scores: {n, mean, pm} – pm = halbe Breite des 95-%-Bereichs, in derselben Einheit
   diff(neu, alt)  Unterschied derselben Matches (gleiche Startwerte, gleich viele): {n, d, pm, sure} – sure: 1 sicher besser, -1 sicher schlechter, 0 zu knapp
   rate(w, n)      Siegquote: {n, p, pm} in Punkten (Wilson, auch bei 0 % und 100 % richtig)
   avgTxt, diffTxt, rateTxt   dasselbe als kurzer Satz in der Sprache der Seite; html: mit Farbe und Erklärung beim Zeigen
      html.pm         nur „±1,2 %“ neben einer Zahl, gelb mit „zu knapp“, wenn der Unterschied Zufall sein kann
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
  };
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
  // Antippen oder Enter klappt die Erklärung darunter auf (am Handy gibt es keinen Hinweis beim Zeigen)
  var box = function (cls, txt, tip) { return tip ? '<button type="button" class="hz ' + cls + '" data-noi18n data-hz="' + esc(tip) + '" aria-expanded="false">' + esc(txt) + "</button>" : '<span class="hz ' + cls + '" data-noi18n>' + esc(txt) + "</span>"; };
  var html = {
    avg: function (o) { return box("", avgTxt(o), isFinite(o.pct) ? t("why", { x: pctX(o.pct) }) : ""); },
    rate: function (o) { return box("", rateTxt(o), isFinite(o.pm) ? t("why", { x: ptsX(o.pm) }) : ""); },
    // kurz, neben einem Prozentwert: „±1,2 %“, gelb und mit „zu knapp“, wenn es Zufall sein kann
    pm: function (o) { var s = sure(o.d, o.pct != null ? o.pct : o.pm), x = o.pct != null ? pctX(o.pct) : ptsX(o.pm); return box(s > 0 ? "up" : s < 0 ? "dn" : "eq", "±" + x + (s ? "" : " · " + t("near", {})), t("whyD", { x: x })); },
    diff: function (o) { var s = o.sure != null ? o.sure : sure(o.d, o.pct != null ? o.pct : o.pm); return box(s > 0 ? "up" : s < 0 ? "dn" : "eq", diffTxt(o), t("whyD", { x: o.pct != null ? pctX(o.pct) : ptsX(o.pm) })); },
  };
  var api = { ci: ci, diff: diff, rate: rate, sure: sure, avgTxt: avgTxt, rateTxt: rateTxt, diffTxt: diffTxt, fromTxt: fromTxt, html: html, t: function (k) { return t(k, {}); }, T: T, LANGS: LANGS };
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
