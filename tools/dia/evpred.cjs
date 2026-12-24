// Schreibt wiki/lib/evpred.js: die Prognosen der Events-Seite für Global (wiki/lib/evlist.js), soweit sie Diamanten oder Tickets
// gratis bringen. Der Diamanten- und Pull-Rechner im Hub und im HFH Client rechnen damit, ohne die ganze Event-Liste zu laden.
//   node tools/dia/evpred.cjs          schreiben (läuft nach jedem Push auf main in .github/workflows/discord.yml)
// Rechnet wie die Events-Seite mit allen vergangenen Terminen (events-old.js): der Takt eines Events braucht mindestens drei davon.
// Prüfung: tools/dia/evpred-test.cjs (Datei passt noch zu events.js und release.js, Gutschriften wie aus dem ganzen Event).
"use strict";
const fs = require("fs"), path = require("path");
const HUB = path.join(__dirname, "..", ".."), LIB = path.join(HUB, "wiki", "lib"), OUT = path.join(LIB, "evpred.js");
global.window = global;
const D = require(path.join(LIB, "diacore.js")), E = require(path.join(LIB, "evlist.js"));
for (const f of ["hfh-data.js", "release.js", "events.js", "events-old.js"]) require(path.join(LIB, f));

const lists = () => E.make({ ev: global.HFH_EVENTS, old: global.HFH_EVENTS_OLD, rel: global.HFH_REL, chars: global.HFH_RAW.characters });
const FREE = new Set(["signFree", "signFest", "stars", "stages", "rank", "chain"]);
// Nur was gezählt wird: Gratis-Teile, darin Diamanten und die drei Tickets. Leere Zeilen bleiben, wo Platz oder Reihenfolge zählen.
const trim = (e) => {
  const sec = (e.sec || []).filter((x) => FREE.has(x.t)).map((x) => {
    const rows = (x.rows || []).map(([l, it]) => [l, (it || []).filter(([id]) => D.ITEM[id])]);
    return { t: x.t, rows: x.t === "stars" || x.t === "rank" || x.t === "chain" ? rows : rows.filter(([, it]) => it.length) };
  }).filter((x) => x.rows.some(([, it]) => it.length));
  const o = { k: e.k }; if (e.sub) o.sub = e.sub; o.s = e.s; o.e = e.e;
  o.n = e.n ? { en: e.n.en || e.n.ja || "", de: e.n.de || e.n.en || e.n.ja || "" } : null; if (e.char) o.char = e.char;
  return Object.assign(o, { sec, pred: true });
};
const full = () => lists().list("gl", true).filter((e) => e.pred && e.sec && D.credits(e).length);
function build() {
  const gl = full().map(trim), made = global.HFH_EVENTS.made;
  return `/* Prognosen für Events in Global, die Diamanten oder Tickets gratis bringen, in Tabellenzeit (UTC). Erzeugt mit node tools/dia/evpred.cjs
   aus events.js, events-old.js und release.js, nicht von Hand ändern. Gleiche Form wie HFH_EVENTS.gl, nur die Teile, die der Rechner zählt. */
(function (root) {
  const D = ${JSON.stringify({ made }).slice(0, -1)},"gl":[\n${gl.map((e) => JSON.stringify(e)).join(",\n")}\n]};
  if (typeof module !== "undefined" && module.exports) module.exports = D;
  root.HFH_EVPRED = D;
})(typeof window !== "undefined" ? window : globalThis);
`;
}
module.exports = { build, full, trim, lists, OUT };
if (require.main === module) { const js = build(); fs.writeFileSync(OUT, js); console.log(`evpred.js: ${js.split('"pred":true').length - 1} Prognosen, ${Math.round(Buffer.byteLength(js) / 1024)} KB`); }
