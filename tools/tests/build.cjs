// Testliste "Was ist im Simulator noch nicht durch echte Matches belegt?" (17.12.2026, Emders Auftrag).
// Erzeugt client/tests/list.json aus wiki/lib/hfh-data.js (Karten, Bonds, Memories), wiki/lib/herkunft.js (was Emders eigene
// Mitschnitte schon zeigen, je Global/JP) und wiki/lib/release.js (welche Karte es auf welchem Server schon gibt).
// Aufruf: node tools/tests/build.cjs   (nach jedem neuen herkunft.js / hfh-data.js / release.js)
//
// Regeln (Emder 17.12.2026): N-, R- und SR-Karten stehen nicht in der Liste und zählen nicht für Belohnungen.
// Ein Eintrag gilt als bestätigt, wenn NEED verschiedene Matches ihn zeigen (eigene Mitschnitte in "base" + Uploads der Spieler).
// Die Liste lesen: Hub-Seite /client/tests/, der HFH Client (Seite "Help improve the sim"), der Discord-Bot (#help-the-sim)
// und functions/api/client/tests.js (Punkte je Eintrag).
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");
const load = (f) => { const raw = fs.readFileSync(path.join(ROOT, f), "utf8"); return JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)); };

const NEED = 3;                      // so viele Matches, bis ein Eintrag als bestätigt gilt
const KEEP = new Set(["SSR", "UR", "SP"]);
// Punkte: erster Beleg auf einem Server = volle Punkte, jeder weitere bis NEED = die Hälfte. "wanted" (Simulator folgt bisher
// nur dem Text oder einer Beobachtung) gibt WANTED Punkte extra.
const PTS = { s: 10, r2: 15, r4: 20, n: 40, u: 40, b: 15, m: 10, stay: 15, lib: 10 }, WANTED = 10;
// Server. pool = welche Karten es dort gibt (gl = wie Garena Global, jp = wie Japan, all = unbekannt: alle zeigen).
// cap = kann der HFH Client dort heute mitschneiden? yes | untested | no
const SERVERS = [
  { id: "gl", name: "Global", flag: "🌍", pool: "gl", base: "gl", cap: "yes" },
  { id: "na", name: "North America", flag: "🌎", pool: "gl", cap: "untested" },
  { id: "sea", name: "SEA", flag: "🌏", pool: "gl", cap: "untested" },
  { id: "jp", name: "Japan", flag: "🇯🇵", pool: "jp", base: "jp", cap: "untested" },
  { id: "tw", name: "Taiwan / HK / Macau", flag: "🇹🇼", pool: "all", cap: "no" },
  { id: "kr", name: "Korea", flag: "🇰🇷", pool: "all", cap: "no" },
  { id: "cn", name: "China", flag: "🇨🇳", pool: "all", cap: "no" },
];
// Rollen-Stufen (Punkte insgesamt). Der Bot legt die Rollen an und vergibt sie.
const TIERS = [
  { key: "helper", name: "Sim Helper", pts: 10, color: 0x94a3b8 },
  { key: "tester", name: "Sim Tester", pts: 100, color: 0x22c55e },
  { key: "analyst", name: "Sim Analyst", pts: 300, color: 0x3b82f6 },
  { key: "expert", name: "Sim Expert", pts: 750, color: 0xa855f7 },
  { key: "legend", name: "Sim Legend", pts: 2000, color: 0xffc83d },
];

const D = load("wiki/lib/hfh-data.js"), H = load("wiki/lib/herkunft.js"), R = load("wiki/lib/release.js");
const nice = (s) => String(s || "").replace(/[A-ZÀ-Ý][A-ZÀ-Ý'’.-]+/g, (w) => (/^(SP|UR|SSR|II|III|IV)$/.test(w) ? w : w[0] + w.slice(1).toLowerCase()));

// seit wann gibt es die Karte auf dem Server? "" = schon immer (kein Banner), Datum = Start des ersten Banners, null = (noch) nicht
const first = { gl: {}, jp: {} };
for (const reg of ["gl", "jp"]) for (const b of R[reg] || []) for (const c of b.c || []) { const s = String(b.s).slice(0, 10); if (!first[reg][c] || s < first[reg][c]) first[reg][c] = s; }
const limited = new Set([...Object.keys(first.gl), ...Object.keys(first.jp)].map(Number));
const since = (card, reg) => (first[reg][card] ? first[reg][card] : limited.has(card) ? null : "");
// späteste Verfügbarkeit mehrerer Karten (Bond): null schlägt alles
const latest = (cards, reg) => cards.reduce((a, c) => { const s = since(c, reg); return a === null || s === null ? null : s > a ? s : a; }, "");

const CH = new Map(D.characters.map((c) => [c.id, c]));
const items = [];
// Grundstock: in wie vielen von Emders eigenen Matches kam der Schlüssel vor, je Server [Global, Japan]. Gezählt mit demselben
// Prüfer wie beim Bot (client/tests/scan.cjs) über alle Mitschnitte auf dem PC. Die Zahlen in herkunft.js taugen dafür nicht:
// sie kennen keine Bank-Belege und zählen 18 von 20 "hfa_"-Dateien als Japan, obwohl es Emders Global-Konto ist (17.12.2026).
const BASE = JSON.parse(fs.readFileSync(path.join(__dirname, "base.json"), "utf8"));
const baseOf = (key) => { const r = BASE.k[key], o = {}; if (r && r[1]) o.jp = r[1]; if (r && r[0]) o.gl = r[0]; return o; };
const WANT = new Set(["txt", "obs", "tabx"]);   // Herkunft-Stufen ohne Beleg aus Match oder abgeglichener Tabelle
// "Erst Feld, dann Bank" (22.12.2026, Emders Auftrag, für CC am wichtigsten): Teile, die nach dem Auswechseln weiterwirken oder
// beim Verlassen des Feldes auslösen. Liste aus den Spieltabellen + Wiki-Seite Substitutions (tools/tests/subout.json).
const SUBOUT = JSON.parse(fs.readFileSync(path.join(__dirname, "subout.json"), "utf8")).k;
// "Bleibt der Effekt nach dem Wechsel?" (22.12.2026, Emders Auftrag: "ob Bonds noch bleiben nach den Subs"): für jeden dauerhaften
// Effekt an andere (Karten-Teil oder Bond, tools/tests/lasting.json) je ein Test für Auswechslung ":out" und Libero-Wechsel ":lib".
// Belegt ist er, wenn das Spiel den Effekt beim Wechsel wegnimmt oder trotz Weiterspielen nicht wegnimmt (scan.cjs changes()).
const LASTING = JSON.parse(fs.readFileSync(path.join(__dirname, "lasting.json"), "utf8")).buffs;
const BOTH = "It counts whether the effect stays or disappears; the checker reads that from your recording.";
const HOW = {
  out: `Start this card. Let its skill reach a teammate while the card is on the court, then swap it out for a bench player (not the libero) and play at least one more rally. ${BOTH}`,
  lib: `Start this card and a libero, with Sub Back Row on for this card's position. The skill has to reach a teammate while the card is on the court; then play on until the libero takes its place, and one rally more. A swap before the skill has triggered does not count. ${BOTH}`,
  bondOut: `Start all partners of this bond. Play a rally, then swap one partner out for a bench player (not the libero) and play at least one more rally. ${BOTH}`,
  bondLib: `Start all partners of this bond and a libero, with Sub Back Row on for one partner's position. Play on until the libero takes that partner's place, and one rally more. ${BOTH}`,
};
const BENCH_TEXT = /\bbench\b|not on the court|from the bench/i, BENCH_NOTE = /\bBank\b|Feld-Prüfung/;

for (const c of D.characters) {
  if (!KEEP.has(c.rarity)) continue;
  const src = (H.c || {})[c.id] || {}, name = nice(c.name);
  const av = { g: since(c.id, "gl"), j: since(c.id, "jp") };
  for (const p of ["S1", "S2", "S3", "S4", "R2", "R4"]) {
    const s = c.skills[p]; if (!s) continue;
    const b = baseOf(`c${c.id}:${p}`), seen = Object.keys(b).length > 0;
    // "wanted" = der Simulator folgt nur Text/Beobachtung UND es gibt noch keinen einzigen Beleg aus einem echten Match
    const rec = src[p], cls = rec ? rec[0] : "txt", want = WANT.has(cls) && !seen ? 1 : 0;
    const t = p[0] === "S" ? "s" : "r";
    const it = { k: `c${c.id}:${p}`, t, c: c.id, p, nm: name, ti: s.name ? nice(s.name) : p === "R2" ? "Resonance 2" : "Resonance 4", r: c.rarity,
      pts: (t === "s" ? PTS.s : p === "R2" ? PTS.r2 : PTS.r4) + want * WANTED, src: cls, ...av };
    if (seen) it.base = b;
    if (want) it.w = 1;
    items.push(it);
    // "wirkt es von der Bank?": Skilltext nennt die Bank oder die Herkunft-Notiz nennt den Unterschied Text/Tabelle
    // Der Grundstock zählt auch hier (Bank-Belege gibt es nur aus ausgespielten Matches, siehe scan.cjs).
    const bb = baseOf(`c${c.id}:${p}:bench`), bseen = Object.keys(bb).length > 0;
    if (BENCH_TEXT.test(s.desc || "") || BENCH_NOTE.test((rec && rec[5]) || "")) {
      const bi = { k: `c${c.id}:${p}:bench`, t: "n", c: c.id, p, nm: name, ti: (s.name ? nice(s.name) : it.ti) + " from the bench", r: c.rarity, pts: PTS.n, src: bseen ? "cap" : cls, ...av };
      if (bseen) bi.base = bb; else bi.w = 1;
      items.push(bi);
    }
    // "erst Feld, dann Bank": Karte spielt, wird ausgewechselt, der Effekt muss danach noch zu sehen sein
    // Ein Libero lässt sich nicht auswechseln, er kommt und geht nur über „Switch Libero“ (31.12.2026: in keinem Mitschnitt anders).
    const li = c.pos === "Li";
    const so = !li && SUBOUT[`c${c.id}:${p}`];
    if (so) {
      const ub = baseOf(`c${c.id}:${p}:out`), useen = Object.keys(ub).length > 0;
      const ui = { k: `c${c.id}:${p}:out`, t: "u", c: c.id, p, nm: name, ti: (s.name ? nice(s.name) : it.ti) + " after the sub-out", r: c.rarity, pts: PTS.u, src: useen ? "cap" : so.src, ...av };
      if (useen) ui.base = ub; else ui.w = 1;
      items.push(ui);
    }
    if (LASTING[`c${c.id}:${p}`]) {
      const name2 = s.name ? nice(s.name) : it.ti;
      for (const [suf, t, ti, pts, how] of [["out", "u", " after the sub-out", PTS.stay, HOW.out], ["lib", "l", " after a libero swap", PTS.lib, HOW.lib]]) {
        if (li && suf === "out") continue;
        const k = `c${c.id}:${p}:${suf}`;
        const old = items.find((x) => x.k === k);       // schon als "erst Feld, dann Bank"-Test da: nur die neue Anleitung dazu
        if (old) { old.how = how; continue; }
        const xb = baseOf(k), xseen = Object.keys(xb).length > 0;
        const x = { k, t, c: c.id, p, nm: name, ti: name2 + ti, r: c.rarity, pts, src: xseen ? "cap" : "tab", how, ...av };
        if (xseen) x.base = xb; else x.w = 1;
        items.push(x);
      }
    }
  }
}
// Nicht nachweisbar (24.12.2026): diese Bonds haben laut Spieltabellen weder Skill noch Buff, sie geben nur feste Werte.
// Kein Mitschnitt kann sie je zeigen (b1177: in 23 Spielen mit beiden Karten auf dem Feld keine einzige Nummer).
const NO_PROOF = new Set([1177, 1264, 1265]);
for (const b of D.bonds) {
  if (NO_PROOF.has(b.id)) continue;
  const cards = (b.chars || []).filter((id) => CH.has(id));
  if (!cards.some((id) => KEEP.has(CH.get(id).rarity))) continue;   // nur Bonds mit mindestens einer SSR/UR/SP-Karte
  const rec = (H.b || {})[b.id], it = { k: "b" + b.id, t: "b", c: cards[0] || 0, cs: cards, nm: cards.map((id) => nice(CH.get(id).name)).join(" + "), ti: nice(b.name).replace(/"/g, ""),
    r: cards.map((id) => CH.get(id).rarity).sort((x, y) => "SP UR SSR SR R N".indexOf(x) - "SP UR SSR SR R N".indexOf(y))[0], pts: PTS.b, src: rec ? rec[0] : "txt", g: latest(cards, "gl"), j: latest(cards, "jp") };
  const base = baseOf("b" + b.id); if (Object.keys(base).length) it.base = base;
  items.push(it);
  if (LASTING["b" + b.id]) {
    for (const [suf, t, ti, pts, how] of [["out", "u", " after the sub-out", PTS.stay, HOW.bondOut], ["lib", "l", " after a libero swap", PTS.lib, HOW.bondLib]]) {
      const k = `b${b.id}:${suf}`, xb = baseOf(k), xseen = Object.keys(xb).length > 0;
      const x = { k, t, c: cards.find((id) => KEEP.has(CH.get(id).rarity)), cs: cards, nm: it.nm, ti: it.ti + ti, r: it.r, pts, src: xseen ? "cap" : "tab", how, g: it.g, j: it.j };
      if (xseen) x.base = xb; else x.w = 1;
      items.push(x);
    }
  }
}
for (const m of D.memories) {
  if (!KEEP.has(m.rarity)) continue;
  const card = m.id % 10000, own = CH.has(card) ? card : 0, rec = (H.m || {})[m.id];
  const it = { k: "m" + m.id, t: "m", c: own, nm: nice(m.name), ti: "Memory", r: m.rarity, pts: PTS.m, src: rec ? rec[0] : "txt", g: own ? since(own, "gl") : "", j: own ? since(own, "jp") : "" };
  const base = baseOf("m" + m.id); if (Object.keys(base).length) it.base = base;
  items.push(it);
}

// Wo spielt man den Test (CC, Freunde, beides; mit Grund)? Aus echten Mitschnitten: tools/tests/where.json
// (node tools/tests/where_stats.cjs <mitschnitte>) und den Skilltexten. Felder wh/why/wn, siehe where_stats.cjs.
const { annotate } = require("./where_stats.cjs");
const WHERE = JSON.parse(fs.readFileSync(path.join(__dirname, "where.json"), "utf8"));
annotate(items, WHERE.k, (k) => (k[0] === "b" ? (D.bonds.find((b) => "b" + b.id === k) || {}).desc
  : (((CH.get(+k.slice(1).split(":")[0]) || {}).skills || {})[k.split(":")[1]] || {}).desc));

// Die wichtigsten Tests zuerst (24.12.2026, Emders Auftrag): wichtig.json (node tools/tests/wichtig.cjs) sagt, wie viel das
// beste Team verliert, wenn ein noch nicht belegter Effekt fehlt. Die 30 größten, die es auf Global gibt (oder angekündigt
// sind), bekommen mehr Punkte, "wanted", das Feld imp und den Verlust vor den Namen. So stehen sie auch in alten Clients
// oben (sie sortieren nach wanted und Punkten). Schon gezählte Punkte ändern sich nicht, der Hub merkt sie je Beleg.
const IMP_PTS = [[5, 100], [15, 80], [30, 60]], IMP_MIN = 1;   // [bis Rang, Punkte]; unter IMP_MIN % zählt nichts
let WEIGHT = {}; try { WEIGHT = JSON.parse(fs.readFileSync(path.join(__dirname, "wichtig.json"), "utf8")).items; } catch (e) { /* noch nicht gemessen */ }
const seenN = (it) => ((it.base || {}).gl || 0) + ((it.base || {}).jp || 0);
const ranked = items.map((it) => { const w = WEIGHT[it.k]; if (!w || it.g === null || seenN(it) >= NEED) return null;
  const cc = w.cc || 0, peak = w.peak || 0, loss = Math.max(cc, peak);
  // schon 1-2 Mal gesehen: halb so dringend wie nie gesehen
  return loss < IMP_MIN ? null : { it, cc, peak, loss, team: cc >= peak ? w.ccTeam : w.peakTeam, score: loss * (seenN(it) ? 0.5 : 1) };
}).filter(Boolean).sort((a, b) => b.score - a.score || a.it.k.localeCompare(b.it.k));
ranked.forEach((r, i) => {
  const tier = IMP_PTS.find(([to]) => i < to); if (!tier) return;
  const { it } = r;
  it.imp = { n: i + 1, loss: Math.round(r.loss), team: r.team };
  it.pts = Math.max(it.pts, tier[1]); it.w = 1;
  it.ti = `TOP −${it.imp.loss}%: ${it.ti}`;
});

// Japan (24.12.2026, Emders Auftrag nach der Prüfung des hohen Japan-Scores): was das beste Japan-Team im Simulator trägt
// und noch kein Mitschnitt zeigt. Verluste aus /japan-score-pruefung (600 Matches je Zeile, gleiche Seeds): Schnitt ohne den
// Teil. Diese Einträge stehen ganz oben (imp.n = 0); die Karten gibt es nur in Japan, Global sieht davon nichts.
const jpImp = (it, loss) => { if (!it || it.g !== null || seenN(it) >= NEED) return; it.imp = { n: 0, loss, team: "cc:jp:receive", jp: true };
  it.pts = Math.max(it.pts, loss >= 10 ? 80 : 60); it.w = 1; it.ti = `TOP −${loss}%: ${it.ti}`; };
for (const [k, loss] of [["c5704:S1", 12], ["c5704:S3", 14], ["c5704:S4", 10], ["c5704:R2", 13], ["c5704:R4", 8], ["c5507:R4", 9]]) jpImp(items.find((x) => x.k === k), loss);
const JP_HOW = " To record it, choose “Japan (official)” in the HFH Client (new, not tried with a real Japan login yet). No recording possible: post a video with your line-up and the result screen in #help-the-sim on Discord (points only come from a recording).";
// Zwei Fragen, die die Grundtests nicht beantworten (sie gelten als belegt). Den Schlüssel erkennt client/tests/scan.cjs.
for (const [k, base, ti, loss, how, more] of [
  ["c5505:R4:long", "c5505:R4", "Resonance 4 beyond 6 attacks", 12, "Play one whole Club Contest match in which this card attacks at least 7 times with Resonance 4: so far no match shows more than 6.",
    { p: "R4", pts: 80, cc: true, wh: "cc", why: "long" }],
  ["c5505:M215201", "c5505:R4", "Memory of Bokuto (Blazing Beach) in the Awakening: does the +20 % come?", 5,
    "Give this card the memory of Kotaro Bokuto (Blazing Beach) and let it attack while your side is in the [Team Morale Awakening].", { pts: 60, mem: 215201 }],
]) {
  const b = items.find((x) => x.k === base);
  const it = { k, t: "s", c: b.c, nm: b.nm, ti, r: b.r, src: "tab", how: how + JP_HOW, g: null, j: b.j, ...more };
  if (baseOf(k).jp) it.base = baseOf(k);
  items.push(it);
  jpImp(it, loss);
}

const out = { v: new Date().toISOString().slice(0, 10), data: D.version, sim: H.sim, need: NEED, half: 0.5, own: BASE.matches, servers: SERVERS, tiers: TIERS,
  kinds: { s: "Skill", r: "Resonance", n: "From the bench", u: "Court, then bench", l: "Libero swap", b: "Bond", m: "Memory" },
  // Hinweis je Art, den Seite, Bot und Client an jedem Eintrag dieser Art zeigen
  hints: { n: "Keep this card on the bench for the whole match. Do not sub it in." },
    // Neues Feld: Clients bis 1.2.49 hängen an jeden Eintrag aus "hints" den festen Bank-Text, für "u" wäre das falsch
    // Einträge mit eigenem Feld "how" (Effekt nach einem Wechsel) zeigen dieses statt des Art-Hinweises
    hints2: { u: "Start this card on the court, let it play, then sub it out and keep it on the bench until the end. Its effect has to show after it left the court.",
      l: "Let the libero take this player's place while the effect is running." }, items };
const file = path.join(ROOT, "client", "tests", "list.json");
fs.mkdirSync(path.dirname(file), { recursive: true });
// Datum nur ändern, wenn sich der Inhalt geändert hat (sonst entsteht bei jedem Lauf ein Diff)
let old = null; try { old = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { /* neu */ }
if (old && JSON.stringify({ ...old, v: "" }) === JSON.stringify({ ...out, v: "" })) out.v = old.v;
fs.writeFileSync(file, JSON.stringify(out) + "\n");
// Texte, Karten und Bedingungen dazu für die Hilfe der Handy-App (guide.cjs)
fs.writeFileSync(path.join(path.dirname(file), "guide.json"), JSON.stringify(require("./guide.cjs").guide(D, items, nice)) + "\n");
const cnt = {}; for (const it of items) cnt[it.t] = (cnt[it.t] || 0) + 1;
const open = (srv) => { const s = SERVERS.find((x) => x.id === srv), today = new Date().toISOString().slice(0, 10); let n = 0, done = 0;
  for (const it of items) { const a = s.pool === "all" ? "" : it[s.pool === "gl" ? "g" : "j"]; if (a === null || a > today) continue; n++; if (((it.base || {})[s.base] || 0) >= NEED) done++; } return `${done}/${n}`; };
console.log(`list.json: ${items.length} Einträge`, cnt, "| bestätigt Global", open("gl"), "| Japan", open("jp"), "| China", open("cn"));
