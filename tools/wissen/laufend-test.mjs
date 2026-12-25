#!/usr/bin/env node
// Was gerade läuft: Banner ohne Ende, mehrere Fassungen desselben Events und „lohnt sich das Chain Pack?“
//   node tools/wissen/laufend-test.mjs
// Anlässe (24.12.2026): Japans Auswahl-Banner hat kein Ende und fehlte bei den laufenden Bannern, der Bot sagte „none known“. Auf „Lohnt sich das Chain Pack?“ kam zuerst die Fassung,
// die schon drei Wochen vorbei war. Alles mit erfundenen Daten, damit der Test nicht rot wird, wenn im Spiel andere Events laufen.
import assert from "node:assert/strict";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url), HUB = path.join(import.meta.dirname, "..", ".."), events = require("./events.cjs"), C = require("../../wiki/lib/diacore.js");
const release = [[1, "Karte Eins", "UR"], [2, "Karte Zwei", "UR"], [3, "Karte Drei", "SP"]].map(([id, name, r]) => ({ id, name, r, jp: "2026-01-01", gl: "2026-06-01" }));
const base = (x) => ({ chunks: [], release, relMade: "2026-12-23", lag: 180, ccOrder: ["Karasuno", "Nekoma"], ccSpec: {}, ccCounter: {}, banners: { gl: [], jp: [] }, events: { gl: [], jp: [] }, ...x });
// Das Modul merkt sich den ersten Datensatz, darum je Datensatz eine eigene Fassung
let nr = 0; const hub = () => import(`../../chat-api/hub.js?laufend${++nr}`);

// 1) Banner ohne Ende laufen ab ihrem ersten Tag. „you choose 1 of these“ steht nur da, wenn es etwas zu wählen gibt
{
  const { bannerOverview } = await hub(), D = base({ banners: { gl: [{ s: "2026-12-01T06:00", e: "2026-12-15T05:59", kind: "SP", name: "Vorbei", c: [3] }], jp: [
    { s: "2026-11-20T12:00", e: "", kind: "UR-Auswahl", name: "Offen", c: [1, 2] }, { s: "2026-12-20T12:00", e: "2027-01-07T23:59", kind: "SP", name: "Mit Ende", c: [3] }, { s: "2027-02-01T12:00", e: "", kind: "UR-Auswahl", name: "Später", c: [2] }] } });
  const part = (t, a, b) => bannerOverview(D, new Date(t)).split(`${a}:\n`)[1].split(`\n${b}`)[0];
  assert.equal(part("2026-12-24T12:00Z", "JP running now", "JP coming next"), '- since 2026-11-20, no end date: Karte Eins, Karte Zwei (UR select banner "Offen", you choose 1 of these 2)\n- 2026-12-20 – 2027-01-07: Karte Drei (SP banner "Mit Ende")');
  assert.equal(part("2026-12-24T12:00Z", "JP coming next (from the game files, can still change)", "Global events"), '- from 2027-02-01, no end date: Karte Zwei (UR select banner "Später")');
  assert.equal(part("2026-11-20T02:59Z", "JP running now", "JP coming next"), "- none known", "vor seinem ersten Tag (12:00 japanischer Zeit) läuft es nicht");
  assert.equal(part("2026-12-24T12:00Z", "Global running now", "Global coming next"), "- none known");
  // Das Banner für neue Konten bekommt kaum einer, der fragt: Es steht zuletzt und sagt es dazu
  const N = await hub(), neu = base({ banners: { gl: [], jp: [{ s: "2026-01-23T00:00", e: "", kind: "UR-Auswahl", name: "Beginner Recruit (ビギナーガチャ)", c: [1, 2] }, { s: "2026-12-20T12:00", e: "2027-01-07T23:59", kind: "SP", name: "Mit Ende", c: [3] }] } });
  assert.match(N.bannerOverview(neu, new Date("2026-12-24T12:00Z")), /JP running now:\n- 2026-12-20 – 2027-01-07: Karte Drei \(SP banner "Mit Ende"\)\n- since 2026-01-23, no end date: Karte Eins, Karte Zwei \(UR select banner "Beginner Recruit \(ビギナーガチャ\)", only for new accounts, you choose 1 of these 2\)/);
  // Vor ihrem ersten Tag in Japan gibt es eine Karte auf keinem Server. Ohne den Hinweis nannte der Bot sie „nur in Japan“ (24.12.2026)
  const W = await hub(), W1 = base({ release: [{ id: 1, name: "Karte Neu", r: "SP", jp: "2026-12-25", glEst: "2027-06-23" }] }), plan = (t) => W.bannerOverview(W1, new Date(t)).match(/^- Karte Neu: .*$/m)[0];
  assert.equal(plan("2026-12-24T14:59Z"), "- Karte Neu: not out yet, JP from 2026-12-25, Global estimated ≈ 2027-06-23");
  assert.equal(plan("2026-12-24T15:00Z"), "- Karte Neu: JP 2026-12-25, Global estimated ≈ 2027-06-23");
}

// 2) Kommt dasselbe Event mit anderen Paketen wieder, steht die laufende Fassung vorn, dann die nächste, das Vergangene zuletzt
{
  const { searchWiki } = await hub(), ev = (a, b, reg = "Global") => ({ kind: "event", title: `${reg} event: Chain Pack`, keys: "event chain pack rewards dates", text: `Chain Pack – Chain Pack in ${reg}, ${a} 06:00 – ${b} 05:59 (UTC).\nChain Pack: unlock packs in order.` });
  const D = base({ chunks: [ev("2026-11-18", "2026-12-02"), ev("2027-01-20", "2027-02-03"), ev("2026-12-23", "2027-01-06")] });
  const when = (t) => [...searchWiki(D, "is the chain pack worth it", 5, new Date(t)).matchAll(/ in Global, (\S+)/g)].map((m) => m[1]);
  assert.deepEqual(when("2026-12-24T12:00Z"), ["2026-12-23", "2027-01-20", "2026-11-18"]);
  assert.deepEqual(when("2026-11-20T12:00Z")[0], "2026-11-18");
}

// 3) Chain Pack: Bezahlt gegen das, was in Tickets und Diamanten zurückkommt, je Kaufstufe. Pakete für Yen oder Dollar lassen sich nicht vergleichen, dort steht nichts
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "laufend-")), lib = path.join(dir, "wiki", "lib"); fs.mkdirSync(lib, { recursive: true });
  try {
    for (const f of ["hfh-data.js", "wiki.js"]) fs.copyFileSync(path.join(HUB, "wiki", "lib", f), path.join(lib, f));
    const pack = (cur) => ({ k: "chain", s: "2026-12-23T06:00", e: "2027-01-06T05:59", n: { en: "Chain Pack" }, sec: [{ t: "chain", rows: [
      [["chain", null, 0], [[318, 1]]], [["chain", cur, 300], [[318, 2], [108, 40]]], [["chain", null, 0], [[9901, 1]]], [["chain", cur, 5000], [[204000005, 5]]], [["chain", null, 0], [[318, 1]]]] }] });
    const items = { 318: { n: { en: "Supreme Recruit Ticket" } }, 9901: { n: { en: "Memory Recruit Ticket" } }, 108: { n: { en: "Diamond" } }, 204000005: { n: { en: "Healthy Coffee Milk Voucher" } } };
    const build = (gl, jp) => { fs.writeFileSync(path.join(lib, "events.js"), `window.HFH_EVENTS = ${JSON.stringify({ made: "2026-12-23", items, gl, jp })};`); return events(dir).chunks; };
    const text = (c) => c.text.split("\n").find((l) => l.startsWith("Is it worth it?")) || "", [gl, jp] = build([pack(108)], [pack(108)]).map(text), jpCost = C.of("jp").COST;
    // Das Gratis-Paket davor zählt nicht mit: Das bekommt jeder
    const row = (K) => `300 -> ${(2 * K.sp + 40 + K.mem).toLocaleString("en-US")}; 5,300 -> ${(3 * K.sp + 40 + K.mem).toLocaleString("en-US")} plus 5× Healthy Coffee Milk Voucher (20 make +1 skill level for an SP you own).`;
    assert.ok(gl.includes("(only the first is free for everyone)") && gl.includes("Diamonds paid so far") && gl.includes(row(C.COST)) && gl.includes("Up to 300 the packs pay for themselves, after that"), gl);
    assert.ok(jp.includes(row(jpCost)) && jp.includes(`SP ticket ${jpCost.sp}`), jp);
    assert.deepEqual(build([pack("USD")], [pack("JPY")]).map(text), ["", ""]);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
console.log("ok: Banner ohne Ende, laufende Fassung eines Events vorn, Chain Pack mit Rechnung");
