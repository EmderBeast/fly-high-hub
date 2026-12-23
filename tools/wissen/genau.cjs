// "Wie genau ist der Simulator?" als Eintrag der Suche. Alle Zahlen aus wiki/lib/sim-vs-spiel.json (Ergebnis des Vergleichslaufs mit echten Matches,
// Wiki-Seite "Sim vs. echtes Spiel"): Ein neuer Lauf tauscht nur diese Datei aus, der Eintrag kommt beim nächsten Bau mit.
"use strict";
const fs = require("fs"), path = require("path");
module.exports = (HUB) => {
  const read = (f) => fs.readFileSync(path.join(HUB, "wiki/lib", f), "utf8"), w = {};
  new Function("window", read("simacc.js"))(w);
  const D = JSON.parse(read("sim-vs-spiel.json")), { near, strong } = w.HFH_SIMACC, E = D.summe.eroeffnung, F = D.summe.frei;
  const pc = (x) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x)} %`, day = (d) => `${+d.slice(8)} ${"January February March April May June July August September October November December".split(" ")[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;
  const rows = D.zeilen.filter((r) => r.gewertet), gaps = (top) => rows.filter((r) => (D.teams[r.team].klasse === strong) === top).map((r) => r.eroeffnung.luecke);
  const close = (g) => g.filter((x) => Math.abs(x) <= near).length, S = gaps(true), W = gaps(false), mid = rows.map((r) => (r.eroeffnung.hi - r.eroeffnung.lo) / 2 / r.eroeffnung.sim * 100).sort((a, b) => a - b);
  if (rows.length !== E.matches || !S.length || !W.length) throw new Error("sim-vs-spiel.json passt nicht zur Zusammenfassung");
  return { chunks: [{
    kind: "accuracy", title: "How accurate is the CC simulator? Compared with real matches",
    keys: "how accurate accuracy exact simulator simulation sim real game real matches compare compared difference gap trust correct wrong too high too low score genau genauigkeit stimmt echt echte matches abweichung",
    text: [
      `Short answer: over ${E.matches} recorded Club Contest matches of ${E.teams} teams the simulator is ${pc(E.gesamt)} off in total. For a single match the typical gap is ${E.median} % (median), and ${E.drin} of ${E.matches} real scores lie inside the middle 80 % of the simulated matches.`,
      `How it was compared: same lineup, builds, subs, coach and specialty counter, ${D.laeufe} simulated matches for every real one, with the same start (first rally given away or not, first three attacks to the same cards). When the simulator also plays the start by itself: ${pc(F.gesamt)} in total, ${F.median} % median, ${F.drin} of ${F.matches} inside.`,
      `Strong teams (over 100 million) fit well: ${close(S)} of ${S.length} matches within ±${near} %. For weaker teams it is less exact: ${close(W)} of ${W.length} within ±${near} %, and it mostly shows too much (up to ${pc(Math.max(...W))}).`,
      `Two matches with the same team are never equal: the middle 80 % of the simulated scores is about ±${Math.round(mid[Math.floor(mid.length / 2)])} % wide. So one real match above or below the average proves nothing.`,
      `Rallies per match: ${E.bwEcht} real, ${E.bwSim} simulated.`,
      `As of ${day(D.stand)}, ${D.kern}. All matches one by one: https://fly-high-hub.pages.dev/#wiki/sim-accuracy`,
    ].join("\n"),
  }] };
};
