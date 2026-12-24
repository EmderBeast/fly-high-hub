// "Wie benutze ich Seite X?" für Bot und Web-Chat (23.12.2026): die Texte aus dem Kasten "Kurz erklärt" (guide/guide.js), je Seite ein
// Eintrag mit Link. Die Kurzbeschreibung aller Seiten steht schon im Prompt (seiten.cjs), hier stehen die Schritte und häufigen Fragen.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
module.exports = (ROOT) => {
  const src = fs.readFileSync(path.join(ROOT, "guide", "guide.js"), "utf8"), i = src.indexOf("const G = {"), j = src.indexOf("const UI = ", i);
  if (i < 0 || j < 0) throw new Error("guide/guide.js: Texte nicht gefunden");
  const c = {}; vm.createContext(c); vm.runInContext(src.slice(i, j) + "this.G = G;", c);
  // andere Wörter, mit denen Spieler nach einer Seite fragen
  const ALSO = { "wiki/release-plan": "schedule calendar roadmap when global release date dates termine kalender" };
  const pages = require("./seiten.cjs").rows(ROOT), chunks = [];
  for (const [key, t] of Object.entries(c.G)) {
    const r = pages.find((x) => x[0] === key); if (!r) continue;
    const [intro, steps, faq] = t.en;
    chunks.push({ kind: "help", title: `How to use the page "${r[4]}" (#${key})`,
      keys: `how to use page hub site help guide steps wie benutzen seite anleitung schritte ${r[3]} ${r[4]} ${r[5]} ${ALSO[key] || ""}`.trim().toLowerCase(),
      text: [`${intro} Link: https://fly-high-hub.pages.dev/#${key}`, ...steps.map((s, k) => `${k + 1}. ${s}`), ...faq.map(([q, a]) => `Question: ${q} Answer: ${a}`)].join("\n") });
  }
  if (chunks.length < 15) throw new Error("zu wenige Seiten-Anleitungen gefunden");
  return { chunks };
};
