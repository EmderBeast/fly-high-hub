// Wortverzeichnis der Suche (chat-api/hub.js): In welchen Einträgen steht ein Wort? (25.12.2026)
// Es liegt fertig in daten.js. Beim Start aus 5 MB Text gebaut, brauchte es ein gutes Drittel der Rechenzeit, die alle Dienste zusammen dafür haben dürfen:
// Bei Cloudflare sind sie ein einziges Programm. Rechnet sein Start länger als 1 Sekunde, geht ein neuer Stand nicht live, und so lange wartet auch jeder, der
// nach einer Pause als Erster einen Dienst aufruft. In die Anfrage verschieben hilft nicht, dort sind es im kostenlosen Tarif 10 Millisekunden.
//   { n, z, text: { w, l }, key: { w, l } }   n, z = Zahl der Einträge und ihrer Zeichen (passt es noch zu den Texten?), w = die Wörter, l = zu jedem Wort eine Liste
// Eine Liste sind die Nummern der Einträge, aufsteigend, je ein Zeichen für den Abstand zur vorigen: "#" = 1, "$" = 2 und so weiter. Ein "!" davor heißt 90 mehr.
// Ohne " und \, damit im Quelltext von daten.js nichts doppelt steht.
// CommonJS wie wiki/lib/diacore.js: Auch der Bau (tools/wissen/build.cjs) lädt diese Datei. So säubern beide die Texte mit derselben Regel.
const norm = (s) => String(s || "").toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9぀-鿿%+\s-]/g, " ");

const letters = (chunks) => chunks.reduce((n, c) => n + String(c.text || "").length + String(c.keys || "").length, 0);
const list = (a) => a.map((x, j) => { const d = x - (j ? a[j - 1] : -1) - 1, k = 35 + (d % 90); return "!".repeat(Math.floor(d / 90)) + String.fromCharCode(k < 92 ? k : k + 1); }).join("");
function lists(texts) {
  const m = new Map();
  texts.forEach((t, i) => { for (const w of new Set(norm(t).split(/\s+/))) if (w) { const a = m.get(w); if (a) a.push(i); else m.set(w, [i]); } });
  return { w: [...m.keys()].join(" "), l: [...m.values()].map(list).join(" ") };
}
/** Baut das Verzeichnis zu den Einträgen. */
const pack = (chunks) => ({ n: chunks.length, z: letters(chunks), text: lists(chunks.map((c) => c.text)), key: lists(chunks.map((c) => c.keys)) });

const open = ({ w, l }) => { const a = l.split(" "); return new Map(w.split(" ").map((x, i) => [x, a[i]])); };
/** → { text, key }, je eine Map Wort → Liste. Gehört das fertige Verzeichnis nicht zu diesen Einträgen, entsteht es neu: Dann dauert der Start länger, aber die Suche stimmt. */
function index(DATA) {
  const { chunks, woerter: x } = DATA, p = x && x.n === chunks.length && x.z === letters(chunks) ? x : pack(chunks);
  return { text: open(p.text), key: open(p.key) };
}
/** Ruft f mit der Nummer jedes Eintrags einer Liste auf. */
function each(l, f) {
  for (let j = 0, i = -1, d = 1; j < l.length; j++) { const k = l.charCodeAt(j); if (k === 33) d += 90; else { i += d + k - (k < 92 ? 35 : 36); f(i); d = 1; } }
}

module.exports = { norm, pack, index, each };
