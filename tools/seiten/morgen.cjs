// Die Daten von morgen (24.12.2026). Ein neues Banner ohne Karte, zehn Codes oder ein leerer Release-Plan dürfen den Neubau der festen Seiten nicht anhalten, sonst bleiben
// alle Seiten alt. seiten-test.cjs baut sie deshalb noch zweimal mit diesen Zusätzen und prüft dabei alles wie sonst. Hier steht nur Erfundenes, nichts davon kommt auf eine Seite.
"use strict";
const banner = (id, name, c, mehr = {}) => ({ id, t: 13, kind: "SP", name, s: "2027-03-05T12:00", e: "2027-03-19T23:59", c, ...mehr });
const dazu = (js) => `\n;(() => { ${js} })();\n`, push = (ziel, a) => a.map((x) => `${ziel}.push(${JSON.stringify(x)});`).join(" ");
const NEU = 5999, FEHLT = 5998;   // 5999 steht neu in den Spieldaten, 5998 kennt nur der Release-Plan

module.exports = {
  // viel: alles, was neu dazukommt, bevor jemand es vollständig einträgt
  viel: {
    heute: "2027-02-20",
    bilder: [`wiki/img/head/${NEU}.webp`, "wiki/img/mem/299999.webp"],   // eine neue Karte und Memory bringen ihr Bild mit
    dateien: {
      "wiki/lib/release.js": dazu(push("window.HFH_REL.jp", [
        banner(9001, { ja: "新しい祭り" }, [FEHLT]),                                      // Karte noch nicht in den Spieldaten
        banner(9002, { ja: "名前だけ" }, []),                                            // noch gar keine Karte bekannt
        banner(9003, { ja: "二人の祭り" }, [5501, 5502]),                                // zwei Karten, kein englischer Name
        banner(9004, { en: "UNDISPUTED ACE!" }, [1601], { kind: "UR", t: 9 }),          // gibt es schon, nur anders geschrieben
        banner(9005, { en: "The Unbelievably Long Name of a Banner That Nobody Would Ever Be Able to Read in One Go Without Taking a Breath" }, [5501, 5502, NEU], { e: null }),
        banner(9006, { en: "The Big Select" }, [5501, 5502, 5903, 5601, NEU, FEHLT], { kind: "SP-Auswahl" }),
        banner(9007, { en: "Something New" }, [NEU], { kind: "SSP", s: "2027-03-05", e: "2027-03-19" }),   // unbekannte Art, Termin ohne Uhrzeit
      ]) + ` window.HFH_REL.gl.push(${JSON.stringify(banner(9008, { en: "The Big Select" }, [FEHLT], { kind: "SP-Auswahl", s: "2027-06-05T06:00", e: "2027-06-19T05:59" }))});`
        + ` window.HFH_REL.chars.push(${JSON.stringify({ id: NEU, r: "SP", n: { en: "SOMEBODY NEWCOMER (Very Long Winter Training Camp)" }, gl: null, jp: "2027-03-05", inGl: false })}, ${JSON.stringify({ id: FEHLT, r: "SP", n: { en: "NOBODY YET" }, gl: null, jp: "2027-03-05", inGl: false })});`),
      "wiki/lib/hfh-data.js": dazu(push("window.HFH_RAW.characters", [{ id: NEU, name: "SOMEBODY NEWCOMER (Very Long Winter Training Camp)", pos: "OP", rarity: "SP", school: "Brand New High School", specialty: [], bonds: [1999], skills: { S1: { id: 59991, name: "FIRST STEP", desc: "SOMEBODY NEWCOMER (Very Long Winter Training Camp) performs a Receive with {1}% of his Receive stat.", params: ["1/2/3", "140/160/180"], tags: ["Receive"], cd: null } } }])
        + push("window.HFH_RAW.memories", [{ id: 299999, name: "Attack Boost, Receive Boost, Block Boost and Serve Boost in One: SOMEBODY NEWCOMER (Very Long Winter Training Camp)", pos: "OP", rarity: "SP", baseRarity: "SP", order: "", params: ["10/13/17/20/24"], desc: "Increases equipper's Power Attack stat by {0}%." }])
        + push("window.HFH_RAW.bonds", [{ id: 1999, name: "The Newcomers of the Very Long Winter Training Camp", chars: [NEU, FEHLT, 5501, 5502], params: ["8"], desc: "Everything gets better by {0}%." }, { id: 1998, name: "Nobody Yet", chars: [FEHLT], params: ["8"], desc: "Everything gets better by {0}%." }])),
      "wiki/lib/codes.js": dazu(`window.HFH_CODES.new.unshift(${Array.from({ length: 8 }, (_, i) => JSON.stringify([`VERYLONGCODE202${i}`, ["mem", "dia", "sp"][i % 3], 5000, "2027-02-1" + i])).join(", ")}, ["SECRETCODE", null, null, "2027-02-19"], ["STRANGECODE", "xyz", 3, "2027-02-19"]);`),
    },
  },
  // leer: kein Code gilt mehr, und niemand weiß, was als Nächstes kommt
  leer: { heute: "2031-01-01", bilder: [], dateien: { "wiki/lib/codes.js": dazu("const C = window.HFH_CODES; C.old.unshift(...C.new); C.new = [];") } },
};
