// Geprüfte Regeln des Spiels (fest/funde.json) als Einträge der Suche, als Kurzfassung für den Prompt und als Testfragen (23.12.2026).
// Anlass: Im Discord fragte jemand, wen der Libero bei zwei Mittelblockern auf 5 und 6 ersetzt. Die Regel war gefunden und im Simulator, stand
// aber nur im Änderungsprotokoll und in einem Video. Der Bot antwortete „My notes don't say“.
//
// NEUER FUND = EIN NEUER EINTRAG in fest/funde.json, danach node tools/wissen/build.cjs && node tools/wissen/test.mjs. Bot und Web-Chat kennen ihn dann
// ohne Upload. Felder:
//   id      kurzer Name mit Bindestrichen, date = Tag der Prüfung
//   title   die Frage, so wie Spieler sie stellen (englisch)
//   answer  die Antwort in ein bis vier kurzen Sätzen, höchstens 420 Zeichen (steht auch im Prompt)
//   sure    proven = in Mitschnitten gesehen oder im Spiel abgelesen, strong = gut gestützt, aber nicht bewiesen, table = nur Spieltabelle,
//           sim = im Simulator gemessen (Vergleiche und Empfehlungen, keine Spielregel), data = Preise, Mengen und Abläufe aus Tabellen und Hilfetexten des
//           Spiels: Die stehen dort so fest, dass die Antwort nichts dazu sagen muss
//   prompt  false = nur in der Suche, nicht in der Kurzfassung im Prompt (der Web-Chat hat dort nur 120.000 Zeichen). Das gilt für Funde zu einzelnen Karten: Sie stehen
//           vorn nur, wenn die Frage eine davon nennt. Mit card: false ist es ein allgemeiner Eintrag, zum Beispiel zu einem Laden oder Spielmodus
//   proof   worauf es sich stützt, mit Zahlen
//   more    Einzelheiten, ein Satz je Punkt
//   keys    weitere Suchwörter, auch deutsche. Die Testfragen NICHT hierher kopieren, sonst prüft der Test nichts.
//   weak    Wörter aus keys, die für sich allein nicht nach der Regel fragen ("200 pulls": "How many diamonds are 200 pulls?")
//   phrases Ausdrücke, die für sich allein schon genau diese Regel meinen ("quick win", "memory level"): Stehen sie in der Frage, steht die Regel vorn
//   need    Muster (Regex, klein geschrieben), die alle in der Frage stehen müssen, sonst kommt die Regel gar nicht: für Regeln zu einem einzelnen Bond oder Coach, deren Wörter
//           (Moral, Bond, Runde) auch in vielen anderen Fragen stehen
//   ask     mindestens vier echte Fragen, die den Eintrag finden müssen, eine davon auf Deutsch
//   must    Regex, das in der Antwort des Bots auf ask[0] stehen muss, never = Regex, das nicht darin stehen darf (Test im Bot mit dem Modell)
// Die Datei ist öffentlich: keine Namen von Spielern oder Konten, keine Schwachstellen.
"use strict";
const fs = require("fs"), path = require("path");
const SURE = {
  proven: ["Proven.", ""],
  strong: ["Well supported by recorded matches, but not proven. Say so in the answer.", " (well supported, not proven)"],
  table: ["From the game tables, not seen in a recorded match yet. Say so in the answer.", " (from the game tables, not seen in a match yet)"],
  sim: ["Measured in the simulator, not in recorded matches. Say so in the answer.", " (measured in the simulator)"],
  data: ["From the tables and help texts of the game itself.", ""],
};
const MONTH = "January February March April May June July August September October November December".split(" ");
const day = (d) => `${+d.slice(8)} ${MONTH[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;

module.exports = (dir) => {
  const list = JSON.parse(fs.readFileSync(path.join(dir, "tools/wissen/fest/funde.json"), "utf8")).funde, ids = new Set();
  for (const f of list) {
    const bad = (m) => { throw new Error(`funde.json, ${f.id || JSON.stringify(f).slice(0, 60)}: ${m}`); };
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.id || "") || ids.has(f.id)) bad("id fehlt, doppelt oder falsch geschrieben"); ids.add(f.id);
    if (!/^\d{4}-\d\d-\d\d$/.test(f.date || "")) bad("date fehlt (JJJJ-MM-TT)");
    if (!/\?$/.test(f.title || "")) bad("title muss eine Frage sein");
    if (!f.answer || f.answer.length > 420) bad(`answer fehlt oder ist zu lang (${(f.answer || "").length} von 420 Zeichen)`);
    if (!SURE[f.sure]) bad("sure muss proven, strong, table, sim oder data sein");
    if (!f.proof || !Array.isArray(f.more) || !f.keys) bad("proof, more oder keys fehlt");
    if (!Array.isArray(f.ask) || f.ask.length < 4 || new Set(f.ask).size !== f.ask.length) bad("mindestens vier verschiedene Testfragen (ask)");
    if (!f.must) bad("must fehlt");
    if (f.phrases && (!Array.isArray(f.phrases) || f.phrases.some((x) => x.length < 7 || !/^[a-zäöüß0-9]+( [a-zäöüß0-9]+)*$/.test(x)))) bad("phrases: klein geschriebene Ausdrücke ohne Satzzeichen, mindestens 7 Zeichen");
    for (const x of f.need || []) if (x !== x.toLowerCase()) bad("need: klein schreiben, die Frage ist es auch");
    for (const x of [f.must, f.never, ...(f.need || [])]) if (x) new RegExp(x, "i");
  }
  return {
    chunks: list.map((f) => ({
      kind: "finding", id: f.id, ...(f.prompt === false && f.card !== false ? { card: true } : {}), title: `Checked rule: ${f.title}`, keys: `rule ${f.title} ${f.keys}`.toLowerCase(), ...(f.weak ? { weak: `rule ${f.weak}` } : {}), ...(f.phrases ? { phrases: f.phrases } : {}), ...(f.need ? { need: f.need } : {}),
      text: [`Short answer: ${f.answer}`, `How sure: ${SURE[f.sure][0]} ${f.proof}`, f.more.length ? `Details:\n${f.more.map((x) => `- ${x}`).join("\n")}` : "", `Checked on ${day(f.date)}.`].filter(Boolean).join("\n"),
    })),
    short: ["# Geprüfte Regeln des Spiels, Kurzfassung", "",
      "Aus echten Matches, den Spieltabellen und dem Simulator. Diese Antworten gelten, auch wenn ein älterer Text etwas anderes sagt. Einzelheiten und Belege: search_wiki mit den Stichwörtern der Frage (Einträge \"Checked rule: …\").", "",
      ...list.filter((f) => f.prompt !== false).map((f) => `- ${f.title} ${f.answer}${SURE[f.sure][1]}`)].join("\n"),
    tests: list.map(({ id, ask, must, never }) => ({ id, ask, must, ...(never ? { never } : {}) })),
  };
};
