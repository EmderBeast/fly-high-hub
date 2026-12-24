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
  // Diese Seiten heißen wie Themen, nach denen Spieler ständig fragen ("Bonds", "My cards"). Ihre Anleitung kommt nur, wenn es um die Seite geht: ihr Name
  // zusammen mit "Seite", "page" … oder eine Frage, die nur sie beantwortet. Kleinschreibung ohne Umlaute, wie die Suche fragt
  const NEED = {
    "me/for-you": "teams? (from|with|of|out of) my (own )?cards|(best|which|what) teams? .*my (own )?cards|teams? (aus|mit) meinen karten",
    "me/save": "(savings?|saving) plan|sparplan",
    "me/pick": "which sp should i (pick|take|choose)|welche sp soll ich (nehmen|wahlen)",
    "me/banners": "banner ?(worth|wert)|(banner|worth it) for my account|(banner|lohnt) .*fur mein (konto|account)",
    "me/compare": "compar\\w* (two |2 |my )?(cards|players|characters)|(two|2) cards side by side|(karten|spieler) vergleichen|vergleich\\w* (von )?(zwei |2 )?(karten|spielern?)",
    "wiki/banners": "banner (list|plan|timeline|calendar|kalender|liste)|predictions?|prognosen?",
    "scan/account": "(enter|add|import|upload) (all )?my (own )?(cards|account|roster|characters|players)|(karten|konto|account|spieler) (eintrag\\w*|eingeb\\w*|importier\\w*|hinzufug\\w*)|(trage|gebe|fuge) .*karten .*(ein|hinzu)",
    "scan/team": "(team|line-?up)[ -]?(scan\\w*|screenshots?)|scan (my )?(team|line-?up)|(screenshot|photo|picture|bild|foto) .*(team|line-?up|aufstellung)",
    "cc/meta": "copy .*best teams?|best teams? .*copy",
    "wiki/memories": "(all|alle) memor\\w*|(list|liste|filter) .*memor\\w*",
    "wiki/bonds": "(all|alle) bonds|(list|liste) .*bonds",
    "wiki/codes": "codes? (list|liste|page)",
    "cc/potential-calculator": "potentials?[ -]?(calculator|rechner)|(calculat|berechn|ausrechn)\\w* .*potentials?|potentials? .*(calculat|berechn|ausrechn)\\w*",
    "com/feed": "community|share .*teams?|teams? .*(teilen|share)|teile .*team|(ask|asking) (others )?for help|help request|send (a )?suggestion",
    "me/leaderboard": "leader-? ?boards?|bestenlisten?|high-? ?scores? of (other|real) players",
    "cc/save": "(save|back ?up|export|import|transfer|move|speicher\\w*|sicher\\w*|ubertrag\\w*) .*(teams?|line-?ups?|aufstellung\\w*|device|gerat\\w*)|teams? .*(speichern|sichern|ubertragen|exportieren)|reset everything|alles zurucksetzen",
  };
  const plain = (x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const needOf = (key, r) => { if (!NEED[key]) return undefined; const name = [...new Set([r[3], r[4]].map((x) => plain(x).replace(/ /g, "[ -]")))].join("|"), page = "page|site|tool|tab|seite|reiter|website|hub";
    return [`\\b(?:${NEED[key]})\\b|\\b(?:${page})\\b.*\\b(?:${name})\\b|\\b(?:${name})\\b.*\\b(?:${page})\\b`]; };
  const pages = require("./seiten.cjs").rows(ROOT), chunks = [];
  for (const [key, t] of Object.entries(c.G)) {
    const r = pages.find((x) => x[0] === key); if (!r) continue;
    const [intro, steps, faq] = t.en;
    chunks.push({ kind: "help", title: `How to use the page "${r[4]}" (#${key})`, need: needOf(key, r),
      keys: `how to use page hub site help guide steps wie benutzen seite anleitung schritte ${r[3]} ${r[4]} ${r[5]} ${ALSO[key] || ""}`.trim().toLowerCase(),
      text: [`${intro} Link: https://fly-high-hub.pages.dev/#${key}`, ...steps.map((s, k) => `${k + 1}. ${s}`), ...faq.map(([q, a]) => `Question: ${q} Answer: ${a}`)].join("\n") });
  }
  if (chunks.length < 15) throw new Error("zu wenige Seiten-Anleitungen gefunden");
  return { chunks };
};
