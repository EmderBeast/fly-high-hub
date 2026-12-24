// Die Daten von morgen (24.12.2026). Ein neues Banner ohne Karte, zehn Codes oder ein leerer Release-Plan dürfen den Neubau der festen Seiten nicht anhalten, sonst bleiben
// alle Seiten alt. seiten-test.cjs baut sie deshalb noch zweimal mit diesen Zusätzen und prüft dabei alles wie sonst. Hier steht nur Erfundenes, nichts davon kommt auf eine Seite.
"use strict";
const banner = (id, name, c, mehr = {}) => ({ id, t: 13, kind: "SP", name, s: "2027-03-05T12:00", e: "2027-03-19T23:59", c, ...mehr });
const dazu = (js) => `\n;(() => { ${js} })();\n`, push = (ziel, a) => a.map((x) => `${ziel}.push(${JSON.stringify(x)});`).join(" ");
const NEU = 5999, FEHLT = 5998, AUCH = 5997;   // 5999 steht neu in den Spieldaten, 5998 und 5997 kennt nur der Release-Plan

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
        banner(9009, { ja: "三人の祭り" }, [5501, 5903]),                                // fängt mit derselben Karte an wie 9003 und ist ein anderes Banner
        banner(9010, { ja: "誰かの祭り" }, [AUCH]),                                      // am selben Tag wie 9001, andere unbekannte Karte
        banner(9011, { ja: "二人の祭り" }, [5502, 5903], { s: "2027-03-19T12:00", e: "2027-04-02T23:59" }),   // derselbe japanische Name wie 9003: dasselbe Banner, zweiter Termin
        banner(9013, {}, [5501, 5601]), banner(9014, undefined, [5601, 5501], { s: "2027-09-05T12:00", e: "2027-09-19T23:59" }),   // ganz ohne Namen, kommt ein halbes Jahr später wieder
        banner(9007, { en: "Something New" }, [NEU], { kind: "SSP", s: "2027-03-05", e: "2027-03-19" }),   // unbekannte Art, Termin ohne Uhrzeit
      ]) + ` window.HFH_REL.gl.push(${JSON.stringify(banner(9008, { en: "The Big Select" }, [FEHLT], { kind: "SP-Auswahl", s: "2027-06-05T06:00", e: "2027-06-19T05:59" }))});`
        + ` window.HFH_REL.chars.push(${JSON.stringify({ id: NEU, r: "SP", n: { en: "SOMEBODY NEWCOMER (Very Long Winter Training Camp)" }, gl: null, jp: "2027-03-05", inGl: false })}, ${JSON.stringify({ id: FEHLT, r: "SP", n: { en: "NOBODY YET" }, gl: null, jp: "2027-03-05", inGl: false })});`),
      "wiki/lib/hfh-data.js": dazu(push("window.HFH_RAW.characters", [{ id: NEU, name: "SOMEBODY NEWCOMER (Very Long Winter Training Camp)", pos: "OP", rarity: "SP", school: "Brand New High School", specialty: [], bonds: [1999], skills: { S1: { id: 59991, name: "FIRST STEP", desc: "SOMEBODY NEWCOMER (Very Long Winter Training Camp) performs a Receive with {1}% of his Receive stat.", params: ["1/2/3", "140/160/180"], tags: ["Receive"], cd: null } } }])
        + push("window.HFH_RAW.memories", [{ id: 299999, name: "Attack Boost, Receive Boost, Block Boost and Serve Boost in One: SOMEBODY NEWCOMER (Very Long Winter Training Camp)", pos: "OP", rarity: "SP", baseRarity: "SP", order: "", params: ["10/13/17/20/24"], desc: "Increases equipper's Power Attack stat by {0}%." }])
        + push("window.HFH_RAW.bonds", [{ id: 1999, name: "The Newcomers of the Very Long Winter Training Camp", chars: [NEU, FEHLT, 5501, 5502], params: ["8"], desc: "Everything gets better by {0}%." }, { id: 1998, name: "Nobody Yet", chars: [FEHLT], params: ["8"], desc: "Everything gets better by {0}%." }, { id: 1997, name: "Two and a Stranger", chars: [FEHLT, 5501, 5502], params: ["8"], desc: "Everything gets better by {0}%." }, { id: 1996, name: "One and a Stranger", chars: [FEHLT, 5501], params: ["8"], desc: "Everything gets better by {0}%." }])),
      "wiki/lib/codes.js": dazu(`window.HFH_CODES.new.unshift(${Array.from({ length: 8 }, (_, i) => JSON.stringify([`VERYLONGCODE202${i}`, ["mem", "dia", "sp"][i % 3], 5000, "2027-02-1" + i])).join(", ")}, ["SECRETCODE", null, null, "2027-02-19"], ["STRANGECODE", "xyz", 3, "2027-02-19"]);`),
      // Seiten, die es früher gab: eine Karte und ein Banner ohne Namen, das inzwischen in einem anderen aufgegangen ist (jp26 läuft unter „Undisputed Ace“)
      "tools/seiten/slugs.json": (t) => { const s = JSON.parse(t); s.player[4999] = "somebody-gone"; s.banner.jp9012 = "sp-banner-of-old"; s.banner.jp9004 = "ur-banner-with-wakatoshi-ushijima"; return JSON.stringify(s); },
    },
    pruef({ X, out, url }, ok, CF) {
      const seite = (o) => out.get(url(o).slice(1) + "index.html"), text = (h) => X.plain(h.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " "), ban = (id) => X.banners.find((b) => b.runs.jp.some((r) => r.id === id)), P = (id) => X.P.get(id).name;
      const u = [9001, 9002, 9003, 9009, 9010, 9013].map((id) => url(ban(id)));
      ok(new Set(u).size === u.length, "Banner ohne Namen bekommen je eine eigene Seite, auch mit derselben ersten Karte oder am selben Tag", u);
      ok(ban(9003) === ban(9011) && ban(9003).cards.length === 3 && ban(9013) === ban(9014), "zwei Termine mit demselben japanischen Namen oder denselben Karten sind ein Banner");
      const zeile = (h, tag) => text((h.split("<tr ").find((z) => z.includes(tag)) || "").split("</tr>")[0]), n5903 = zeile(seite(X.P.get(5903)), "2027-03-19T12:00"), liste = zeile(out.get("banners/index.html"), "2027-03-19T12:00");
      ok(/Iwaizumi/.test(n5903) && /Iwaizumi/.test(liste) && !/Oikawa/.test(n5903 + liste) && /and 2 more/.test(ban(9003).name), "jeder Termin nennt seine eigenen Karten, die gemeinsame Seite alle", [n5903, liste, ban(9003).name]); ok(ban(9004).name === "Undisputed Ace", "„UNDISPUTED ACE!“ gehört zu „Undisputed Ace“", ban(9004).name);
      const b = X.bonds.find((x) => x.id === 1997), hb = text(seite(b)); ok(!/It works on Global from/.test(hb) && /not in the game data yet/.test(hb), "ein Bond mit einer unbekannten Karte nennt kein Datum für Global", hb.match(/When can you use it.{160}/));
      const p = text(seite(X.P.get(5501))); ok(p.includes(`with a card that is not in the game data yet`) && p.includes(`with ${P(5502)} and a card that is not in the game data yet`), "auf der Spielerseite fehlt sie im Bond nicht still", p.match(/One and a Stranger.{80}/));
      const weg = [["/players/somebody-gone", "/players/"], ["/banners/sp-banner-of-old", "/banners/"], ["/banners/ur-banner-with-wakatoshi-ushijima", url(ban(9004))]].flatMap(([a, z]) => [a, a + "/"].filter((x) => (CF.ziel(x) || [])[0] !== z)); ok(!weg.length, "Seiten, die es nicht mehr gibt, leiten weiter, ein aufgegangenes Banner auf das neue", weg);
    },
  },
  // leer: kein Code gilt mehr, und niemand weiß, was als Nächstes kommt
  leer: { heute: "2031-01-01", bilder: [], dateien: { "wiki/lib/codes.js": dazu("const C = window.HFH_CODES; C.old.unshift(...C.new); C.new = [];") } },
};
