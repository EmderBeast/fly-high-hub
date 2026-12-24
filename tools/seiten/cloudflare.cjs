// Liest _redirects so, wie Cloudflare Pages es tut, damit die Tests dasselbe sehen wie die echte Seite. Nachgelesen am 24.12.2026 in wrangler 4.177
// (parseRedirects, constructRedirects, generateHandler): Feste Regeln stehen in einer Liste und werden Zeichen für Zeichen verglichen, also auch mit dem Schrägstrich am Ende.
// Nach der ersten Regel mit * oder :name zählt jede weitere zu den beweglichen. Von den festen gelten 2.000, von den beweglichen 100, was danach kommt, fällt ohne Fehler weg.
"use strict";
module.exports = (text) => {
  const fest = new Map(), beweglich = [], weg = [], gesehen = new Set(); let n = 0, m = 0, nurFest = true;
  for (const z of text.split("\n").map((x) => x.trim())) {
    if (!z || z.startsWith("#")) continue;
    const t = z.replace(/\s+#.*$/, "").split(/\s+/), [von, nach, st = "302"] = t, wild = /\*|:[A-Za-z]/.test(von);
    if (t.length < 2 || t.length > 3 || z.length > 2000 || !von.startsWith("/") || !/^(200|30[12378])$/.test(st) || gesehen.has(von)) { weg.push(z); continue; }
    if (wild) nurFest = false;
    if (nurFest ? ++n > 2000 : ++m > 100) { weg.push(z); continue; }
    gesehen.add(von);
    if (nurFest) fest.set(von, [nach, +st]);
    else beweglich.push([new RegExp(`^${von.split("*").map((s) => s.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")).join("(?<splat>.*)").replace(/:([A-Za-z]\w*)/g, "(?<$1>[^/]+)")}$`), nach, +st, von]);
  }
  const ziel = (pfad) => {   // [Adresse, Status] oder null
    if (fest.has(pfad)) return fest.get(pfad);
    for (const [re, nach, st] of beweglich) { const g = pfad.match(re); if (g) return [nach.replace(/:([A-Za-z]\w*)/g, (x, k) => (g.groups && g.groups[k] != null ? g.groups[k] : x)), st]; }
    return null;
  };
  return { fest, beweglich, weg, ziel };
};
