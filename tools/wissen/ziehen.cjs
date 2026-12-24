// "Wie viele Züge bis zur sicheren SP?", "Was gibt es bei Zug 200?", "Wie viele Punkte bringt ein Sieg im Peak?" für Bot und Web-Chat (23.12.2026).
// Gelesen aus dem Gacha-Rechner (wiki/lib/rechner.js), dem Rechenkern der Diamanten- und Pull-Rechner (wiki/lib/diacore.js) und der Regelseite des
// Peak-Tabs (peak/index.html, peak/peak-points.js), damit Bot, Seite und HFH Client dieselben Zahlen nennen. Vorher standen Pity und Peak-Regeln nur in Videos, die Zug-Belohnungen nirgends.
// Japan hat seit 24.12.2026 einen eigenen Eintrag (Preis, Chancen und Belohnungen sind andere). Er kommt nur, wenn die Frage Japan nennt (need).
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
module.exports = (ROOT) => {
  const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
  const page = (f) => {
    const c = { console, localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, document: { addEventListener() {}, getElementById: () => ({}), querySelector: () => null, querySelectorAll: () => [], createElement: () => ({}), head: { appendChild() {}, append() {} } } };
    c.window = c; c.globalThis = c; vm.createContext(c); vm.runInContext(read(f), c, { filename: f }); return c;
  };
  const n = (v) => Math.round(v).toLocaleString("en-US");

  // Züge bis zur n-ten Kopie, genau gerechnet: Verteilung bis zum ersten Treffer, für weitere Kopien gefaltet
  const M = vm.runInNewContext(`(${read("wiki/lib/rechner.js").match(/const MODELS = (\{[\s\S]*?\n  \});/)[1]})`), COST = +read("wiki/lib/rechner.js").match(/const PULL_COST = (\d+);/)[1];
  const C = require(path.join(ROOT, "wiki/lib/diacore.js")), JP = C.of("jp"), REW = (K) => ({ SP: K.REW.sp, UR: K.REW.ur }), kurve = (k, K = C) => ({ base: K.CURVE[k].base, start: K.CURVE[k].from, add: K.CURVE[k].add, cap: K.CURVE[k].cap });
  const first = (m) => { const out = [0]; let left = 1; for (let k = 1; k <= m.cap; k++) { const h = k >= m.cap ? 1 : Math.min(1, m.base + (k > m.start ? m.add * (k - m.start) : 0)); out.push(left * h); left *= 1 - h; } return out; };
  const fold = (a, b) => { const r = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => x && b.forEach((y, j) => { r[i + j] += x * y; })); return r; };
  const mix = (parts) => { const r = new Array(Math.max(...parts.map(([, d]) => d.length))).fill(0); for (const [w, d] of parts) d.forEach((v, i) => { r[i] += w * v; }); return r; };
  const at = (d, q) => { let s = 0; for (let i = 0; i < d.length; i++) { s += d[i]; if (s >= q - 1e-9) return i; } return d.length - 1; };
  const copies = (one) => { const l = [one]; while (l.length < 5) l.push(fold(l[l.length - 1], one)); return l; };
  const mem = kurve("mem"), feat = first(M.feat), s = first(M.ssr), s2 = fold(s, s), ssr = mix([[0.5, s], [0.25, s2], [0.25, fold(s2, s)]]);
  if (["sp", "ur"].some((k) => C.COST[k] !== COST || Object.entries(kurve(k)).some(([f, v]) => M.feat[f] !== v))) throw new Error("Gacha-Rechner und Pull-Planer rechnen mit verschiedenen Chancen");
  // Kopien auf EINEM Banner: Treffer plus die Gratis-Kopien der Zug-Belohnungen (SP Zug 200, UR Zug 200 und 400), so zählt auch der Pull-Planer.
  // Ergebnis wie oben: Verteilung der Zugzahl, bei der die n-te Kopie da ist
  const sums = (d) => { let s = 0; return d.map((x) => (s += x)); };
  const onBanner = (kind, K = C) => { const free = REW(K)[kind].filter(([, it]) => it === "copy"), hit = copies(K === C ? feat : first(kurve("sp", K))).map(sums);
    return hit.map((h, i) => { const out = [0]; let was = 0; for (let k = 1; was < 1; k++) { const need = i + 1 - free.reduce((x, [z, , q]) => x + (z <= k ? q : 0), 0), p = need <= 0 ? 1 : hit[need - 1][k] ?? 1, now = p > 1 - 1e-9 ? 1 : p; out.push(now - was); was = now; } return out; }); };
  const row = (d, i, cost = COST) => `${i + 1} ${i ? "copies" : "copy"}: ${at(d, 0.5)} pulls for half of all players, ${at(d, 0.9)} to be 90 % sure (${n(at(d, 0.9) * cost)} diamonds), ${d.length - 1} at the very worst (${n((d.length - 1) * cost)})`;
  const IT = { t: "tickets of this banner", copy: "a free copy of the banner player", mem: "Memory Tickets", ssr: "SSR selection pack", cv: "coffee milk vouchers", vb: "banana milk vouchers", mb: "memory boost selection pack", pb: "player boost selection pack", ct: "Limited Cheer Recruit Tickets", ml: "Legendary Memory Selection Premium Box" };
  for (const l of [C, JP].flatMap((K) => Object.values(REW(K)))) for (const [, it] of l) if (!IT[it]) throw new Error(`ziehen.cjs kennt die Banner-Belohnung „${it}“ nicht`);
  const ladder = (k, K = C) => REW(K)[k].map(([z, it, q]) => `pull ${z}: ${it === "copy" ? IT.copy : `${q}× ${IT[it]}`}`).join(", ");
  const pct = (v) => `${+(v * 100).toFixed(2)} %`;

  // Peak Challenge: Regeln und Ränge von der Regelseite, auf Englisch so, wie die Seite sie übersetzt; dazu die Punkte je Sieg
  const pk = read("peak/index.html"), TR = [read("peak/peak-points.js"), read("peak/peak-i18n-ui.js"), pk], esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const en = (t) => { for (const f of TR) { const m = f.match(new RegExp(`'${esc(t)}'\\s*:\\s*\\[?\\s*'((?:[^'\\\\]|\\\\.)*)'`)); if (m) return m[1].replace(/\\'/g, "'").replace(/’/g, "'"); } throw new Error(`peak/index.html: keine englische Fassung von „${t}“`); };
  const rules = [...pk.slice(pk.indexOf("<h2>Regeln der Peak Challenge</h2>")).match(/<ol class="pk-ol">([\s\S]*?)<\/ol>/)[1].matchAll(/<li>(.*?)<\/li>/g)].map((m) => en(m[1]));
  const ranks = vm.runInNewContext(pk.match(/\$\{(\[\['Bronze', \d+\][^\]]*\](?:, \[[^\]]*\])*\])\.map/)[1]);
  const P = page("peak/peak-points.js").HFH.peakPoints, bands = [];
  for (let x = 0; x <= 9999; x++) if (!bands.length || bands[bands.length - 1][1] !== P.k1(x)) bands.push([x, P.k1(x)]);
  const mine = bands.map(([x]) => x || 1000), tab = (d) => mine.map((x) => `+${P.winPts(x, x + d)} at ${n(x)}`).join(", ");

  const KEYS = "pity guarantee guaranteed chance rate rates odds probability percent pull pulls summon summons gacha copies dupes cost how many diamonds needed free copy spark milestone milestones cumulative reward rewards after 10 20 50 80 120 160 200 240 280 320 360 400 480 600 ticket tickets supreme ultra recruit coffee banana milk voucher vouchers carry over transfer next banner reset " +
        "züge zug ziehen ziehungen garantiert sicher wahrscheinlichkeit prozent kopie kopien gratis belohnung belohnungen kaffeemilch bananenmilch gutschein gutscheine übertragen mitnehmen nächstes diamanten wie viele brauche ich bekomme";
  const WEAK = "carry over transfer next reset übertragen mitnehmen nächstes after sicher bekomme", jc = kurve("sp", JP), jcost = JP.COST.sp;
  if (JSON.stringify(jc) !== JSON.stringify(kurve("ur", JP)) || JSON.stringify(mem) !== JSON.stringify(kurve("mem", JP))) throw new Error("Japan: UR oder Memorys haben andere Chancen als im Text von ziehen.cjs");
  // Eine Zeile für SP und UR, wenn beide gleich viele Züge brauchen
  const rows = (K) => { const ur = onBanner("UR", K); return onBanner("SP", K).map((d, i) => { const c = K.COST.sp, same = row(ur[i], i, c) === row(d, i, c); return `- ${same ? "" : "SP, "}${row(d, i, c)}${same ? "" : `\n- UR, ${row(ur[i], i, c)}`}`; }); };

  // Japans UR-Auswahlbanner: dieselbe Runde immer wieder (diacore.js), im Text steht sie einmal
  const jpUr = JP.REW.ur, first1 = jpUr.filter(([p]) => p <= 200), round1 = ladder("UR", JP).split(", ").slice(0, first1.length).join(", ");
  if (JSON.stringify(jpUr.slice(first1.length, 2 * first1.length).map(([p, it, k]) => [p - 200, it, k])) !== JSON.stringify(first1)) throw new Error("Japan: Die UR-Belohnungen wiederholen sich nicht mehr alle 200 Züge, Text in ziehen.cjs anpassen");

  return { chunks: [
    { kind: "gacha", title: "Banner odds, pity, cost and milestone rewards (SP, UR and SSR wish banner)", max: 5000, weak: WEAK, keys: KEYS,
      text: [`Rules from the game files (Global), the same as in the calculators on #wiki/gacha-calculator and #wiki/diamond-calculator. One pull costs ${COST} diamonds or one ticket of that banner: Supreme Recruit Ticket for SP banners, Ultra Recruit Ticket for UR banners, Recruit Ticket for the SSR wish banner.`,
        `SP and UR banners: ${pct(M.feat.base)} per pull, from pull ${M.feat.start + 1} on ${pct(M.feat.add)} more with every pull, pull ${M.feat.cap} is guaranteed and is always the banner player. Pity stays when the banner changes: it carries over to the next banner of the same type (SP and UR count separately) and starts at 0 after a hit.`,
        `Pulls on ONE banner until you have that many copies, starting without pity, the free copies of the reward list below included (the diamonds are ${COST} per pull; the tickets you get back pay for a few of them):`,
        ...rows(C),
        `Rewards for the number of pulls on one banner (counted anew on every banner, so copies spread over two banners miss the free one; the free copy does not reset pity):`,
        `- SP banner: ${ladder("SP")}.`, `- UR banner: ${ladder("UR")}.`,
        `20 coffee milk vouchers = 1 Healthy Coffee Milk = +1 skill level for an SP player you already have, as good as one more copy of him, and two skill levels are one resonance step. It does not get you a new player. 20 banana milk vouchers = 1 Healthy Banana Milk = the same for a UR player.`,
        `Memory banner (Supreme Memory): ${pct(mem.base)} per pull, from pull ${mem.start + 1} on ${pct(mem.add)} more with every pull, pull ${mem.cap} is guaranteed. One pull costs ${C.COST.mem} diamonds or one Memory Recruit Ticket. Pity is shared by all Supreme Memory banners; there are no rewards for the number of pulls.`,
        ...copies(first(mem)).slice(0, 2).map((d, i) => `- Memory, ${row(d, i, C.COST.mem)}`),
        // recallgachaconf 27 in den Spieltabellen, der Hub hat dafür keinen Rechner
        "Permanent memory banner (Memory Recruit, no end date, same price): SSR, SR and R memories only. An SSR memory has 0.6 % per pull, from pull 56 on 4 % more with every pull, and comes for sure at pull 70, about 51 pulls on average.",
        `SSR wish banner: ${pct(M.ssr.base)} per pull, from pull ${M.ssr.start + 1} on ${pct(M.ssr.add)} more with every pull, an SSR for sure at pull ${M.ssr.cap}. Half of the SSR are the player you wished for; after two others in a row the next one is.`,
        ...copies(ssr).slice(0, 2).map((d, i) => `- ${row(d, i)}`)].join("\n") },
    { kind: "gacha-jp", title: "Banner odds, pity, cost and milestone rewards in Japan (SP, UR and SSR wish banner)", max: 5000, weak: WEAK, keys: `${KEYS} japan jp japanese server japanisch japanischer`, need: ["\\b(jp|japan\\w*)\\b"],
      text: [`Japan has its own numbers, from its game tables of 12 December 2026 (not checked on a Japan account yet). One pull costs ${jcost} diamonds or one ticket of that banner, in Global it is ${COST}. A pull on a Memory banner costs ${JP.COST.mem} diamonds or one Memory Recruit Ticket (Global ${C.COST.mem}).`,
        `SP and UR banners: ${pct(jc.base)} per pull, from pull ${jc.start + 1} on ${pct(jc.add)} more with every pull (Global: from pull ${M.feat.start + 1} on ${pct(M.feat.add)}), pull ${jc.cap} is guaranteed and is always the banner player. That is one player in about ${n(JP.need("sp", JP.pityDist("sp", 0), 1).avg)} pulls on average. Pity carries over to the next banner of the same type, SP and UR count separately.`,
        `Pulls on ONE banner until you have that many copies, starting without pity, the free copies of the reward list below included (the diamonds are ${jcost} per pull):`,
        ...rows(JP),
        `Rewards for the number of pulls on one banner (counted anew on every banner; the free copy does not reset pity):`,
        `- SP banner: ${ladder("SP", JP)}.`, `- UR banner: ${round1}. Then the same seven rewards start again, every 200 pulls, on the UR select banner that runs without an end date since 20 November 2026.`,
        `Memory banner: the same odds as in Global, ${pct(mem.base)} per pull, from pull ${mem.start + 1} on ${pct(mem.add)} more with every pull, pull ${mem.cap} is guaranteed; no rewards for the number of pulls.`,
        ...copies(first(mem)).slice(0, 1).map((d, i) => `- Memory, ${row(d, i, JP.COST.mem)}`),
        `SSR wish banner: the same odds as in Global (${pct(M.ssr.base)} per pull, an SSR for sure at pull ${M.ssr.cap}, half of the SSR are the player you wished for), ${jcost} diamonds per pull.`].join("\n") },
    { kind: "peak-rules", title: "Peak Challenge rules: points for a win or loss, season ranks, attempts, resets", max: 4000, solo: "rule rules regel regeln",
      keys: "peak challenge arena rules point points win wins winning lose loss lost losing defeat defense attack season ranking rank ranks ladder elo climb how many much gain get opponent stronger weaker per day daily free attempts tries quick win reset end start rewards bronze silver gold platinum diamond master ace " +
        "regeln punkte sieg gewinnen niederlage verlieren verloren verteidigung rang ränge rangliste bringt bekomme verliere braucht wie viele gegner stärker schwächer versuche pro tag täglich saison endet wann belohnung belohnungen silber platin diamant meister schneller",
      text: [`From the game files and the game code (Peak tab, page #peak/rules; its points calculator uses the same formula, which gave all 16 wins in 30 fight records of Global exactly). Times are server time, on Global that is UTC.`,
        ...rules.map((r) => `- ${r}`),
        `Season ranks: ${ranks.map(([r, p]) => `${r === "Ace" || r === "Bronze" ? r : en(r)} from ${n(p)}`).join(", ")} points.`,
        `Points for a win, by your own points: against an opponent with as many points as you ${tab(0)}; with 200 more than you ${tab(200)}; with 200 fewer ${tab(-200)}. At least ${P.winPts(9999, 0)}, at most ${bands.map(([x, k], i) => `${k} ${i ? `from ${n(x)}` : `up to ${n(bands[1][0] - 1)}`}`).join(", ")}.`,
        `A lost defense cost 4 points in 8 of 8 fight records (all around 4,700 to 5,000 points); a defense that holds and a lost challenge change nothing. So always use the free attempts and take the opponent with the most points you can still beat.`,
        `Formula: points = factor × (1 − 1 / (1 + 10^((opponent − you) / 400))), rounded down; the factor is the "at most" above.`].join("\n") },
  ] };
};
