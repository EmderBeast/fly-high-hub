// Match Guess für den Discord-Server "Fly High Hub" (13.12.2026): je Tag ein Beitrag mit Paarung + Prognose, sobald der Tag
// in wiki/lib/matchguess.js steht, und ein Ergebnis-Beitrag, sobald dort "res" steht. Erzeugt discord/mg.json.
// Der Bot (src/mgpost.js) holt die Datei alle 30 Min von der live Seite und postet Einträge, deren key er noch nicht kennt,
// in #match-guess. Englisch, nie Emders echten Namen.
const fs = require("fs"), path = require("path"), vm = require("vm");
const HUB = path.resolve(__dirname, "../.."), SITE = "https://fly-high-hub.pages.dev";
const load = (f) => { const c = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(HUB, f), "utf8"), c); return c.window; };
const MG = load("wiki/lib/matchguess.js").HFH_MG, RAW = load("wiki/lib/hfh-data.js").HFH_RAW;
const CH = {}; RAW.characters.forEach((c) => { CH[c.id] = c; });
const tc = (s) => s.toLowerCase().replace(/(^|[\s\-'(])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const nm = (id) => (CH[id] ? tc(CH[id].name) : "#" + id), rar = (id) => (CH[id] ? CH[id].rarity : "");
const SCH = { 1: "Karasuno", 2: "Aoba Johsai", 3: "Nekoma", 4: "Date Kogyo", 5: "Shiratorizawa", 6: "Fukurodani", 7: "Johzenji", 8: "Inarizaki" };
// Konter wie engine.js HFH.COUNTERS: Schlüssel kontert Wert
const COUNTERS = { Receive: "Quick", Quick: "Block", Block: "Power", Power: "Receive" };
// Tipp-Schluss: Countdown im Spiel lief am 13.12. 10:10 UTC noch 9:49 h -> 20:00 UTC
const CLOSE_UTC = "T20:00:00Z";
const day = (s) => new Date(s + "T12:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const MOODN = { "-1": "bad", 0: "normal", 1: "good" };
const pct = (n) => (Math.round(n * 100) / 100).toLocaleString("en-US");

function side(t, s) {
  const ids = t.lu, m = t.mood || [];
  const slot = (i) => `${i === 6 ? "L" : i + 1}. ${nm(ids[i])} (${rar(ids[i])})${m[i] ? (m[i] > 0 ? " 😄" : " 😞") : ""}`;
  const good = m.filter((x) => x > 0).length, bad = m.filter((x) => x < 0).length;
  const ur = ids.filter((id) => rar(id) === "UR").map(nm), ssr = ids.filter((id) => rar(id) === "SSR").length;
  return { name: SCH[s], spec: t.spec, good, bad, ur, ssr, lines: ids.map((_, i) => slot(i)).join("\n"), buff: MG.buffs[t.buff] ? MG.buffs[t.buff].en : "" };
}
function reasons(A, B, ta, tb, p) {
  const out = [], fav = p >= 50 ? A : B, und = p >= 50 ? B : A;
  const cA = COUNTERS[A.spec] === B.spec, cB = COUNTERS[B.spec] === A.spec;
  if (cA || cB) {
    const w = cA ? A : B, l = cA ? B : A, wb = cA ? ta.buff : tb.buff;
    out.push(`**${w.spec} counters ${l.spec}:** ${w.name} gets the specialty bonus in every rally (+20 % in the simulator).` +
      (/counters the opponent/i.test(MG.buffs[wb]?.en || "") ? ` Its buff only works when it counters, so today it is active${wb >= 200 ? " in the 1.5× tier" : ""}.` : ""));
    const lb = cA ? tb.buff : ta.buff;
    if (/is countered by the opponent/i.test(MG.buffs[lb]?.en || "")) out.push(`${l.name}'s buff triggers because it is countered, which softens the gap a bit.`);
  }
  if (fav.ur.length) out.push(`**Card power:** ${fav.name} plays ${fav.ur.length} UR card${fav.ur.length > 1 ? "s" : ""} (${fav.ur.join(", ")})${und.ur.length ? `, ${und.name} ${und.ur.length}` : `, ${und.name} none`}.`);
  const md = (X) => `${X.good} good / ${X.bad} bad`;
  if (A.good + A.bad + B.good + B.bad) out.push(`**Mood:** ${A.name} ${md(A)}, ${B.name} ${md(B)}. Good mood = +15 to 25 % stats, bad = −15 to 25 %.` +
    ((und.good - und.bad) > (fav.good - fav.bad) ? ` That helps ${und.name}, but not enough to flip it.` : ""));
  return out;
}

// ein kurzer Grund: Konter, sonst UR-Karten, sonst Laune
function short(A, B, ta, tb, p) {
  const fav = p >= 50 ? A : B, und = p >= 50 ? B : A;
  if (COUNTERS[A.spec] === B.spec) return `${A.spec} counters ${B.spec} (bonus for ${A.name}).`;
  if (COUNTERS[B.spec] === A.spec) return `${B.spec} counters ${A.spec} (bonus for ${B.name}).`;
  if (fav.ur.length > und.ur.length) return `${fav.name} has ${fav.ur.length} UR card${fav.ur.length > 1 ? "s" : ""} (${fav.ur.join(", ")}), ${und.name} ${und.ur.length || "none"}.`;
  const ms = (X) => X.good - X.bad;
  if (ms(fav) > ms(und)) return `Better mood on ${fav.name}'s side.`;
  return `Stronger lineup overall.`;
}
const out = [];
// Global (Garena) und NA (North America) getrennt: eigene keys (mg-na-…) und Titel
const SRV = [["", "Global", MG.days || {}], ["na-", "NA", (MG.na && MG.na.days) || {}]];
for (const [kp, sn, DAYS] of SRV)
for (const [d, x] of Object.entries(DAYS).sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const [a, b] = MG.pairs[x.pair - 1], p = x.p;
  if (p == null) continue;
  // Meldet ein Server zum ersten Mal, stehen auf einen Schlag alle Tage der Runde da: alte Tage nicht nachträglich posten
  if (kp && x.auto && Date.parse(d + "T00:00Z") < Date.now() - 3 * 864e5) continue;
  const fav = p >= 50 ? a : b, fp = p >= 50 ? p : 100 - p;
  if (x.a && x.b) {
    const A = side(x.a, a), B = side(x.b, b), close = Math.floor(new Date(x.close || d + CLOSE_UTC) / 1000);
    // Emder 18.12.: kurz halten (Handy, Weiterleiten) – wer gewinnt, Prozente, Tipp-Schluss, ein kurzer Grund; Rest im Wiki
    const sup = x.sup ? `\n👥 Players: ${SCH[a]} ${Math.round(x.sup[0])} % · ${SCH[b]} ${Math.round(x.sup[1])} %` : "";
    out.push({ key: "mg-" + kp + "open-" + d, date: d, embeds: [{
      title: `🏐 Match Guess ${sn} ${day(d)}: ${SCH[a]} vs ${SCH[b]}`, url: `${SITE}/wiki/events/`, color: 0x8b5cf6,
      description: `**Tip: ${SCH[fav]} (${fp} %)**\n📊 ${SCH[a]} ${p} % · ${SCH[b]} ${100 - p} %${sup}\n` +
        `⏰ Closes <t:${close}:t> (<t:${close}:R>)\n💡 ${x.why || short(A, B, x.a, x.b, p)}\n\n[Lineups & details](${SITE}/wiki/events/)`,
      footer: { text: `Fly High Hub · Match Guess ${sn}${sn === "NA" ? " (North America server)" : " round 6"}` } }] });
  }
  // NA: das Ergebnis eines alten Tages ebenso nicht, auch wenn der Tag von Hand eingetragen ist
  if (x.res && !(kp && Date.parse(d + "T00:00Z") < Date.now() - 3 * 864e5)) {
    const wa = x.res[0] > x.res[1], right = (p >= 50) === wa;
    out.push({ key: "mg-" + kp + "res-" + d, date: d, embeds: [{
      title: `🏁 Match Guess ${sn} result ${day(d)}: ${SCH[a]} ${x.res[0]} : ${x.res[1]} ${SCH[b]}`, url: `${SITE}/wiki/events/`, color: right ? 0x22c55e : 0xef4444,
      description: `**${wa ? SCH[a] : SCH[b]}** won.\nHub prediction was ${SCH[fav]} ${fp} % → ${right ? "✅ the favourite won." : "❌ upset, the underdog won."}\n\nAll results: ${SITE}/wiki/events/`,
      footer: { text: `Fly High Hub · Match Guess ${sn}${sn === "NA" ? " (North America server)" : " round 6"}` } }] });
  }
}
fs.mkdirSync(path.join(HUB, "discord"), { recursive: true });
fs.writeFileSync(path.join(HUB, "discord/mg.json"), JSON.stringify(require("./ref.cjs").tag({ made: new Date().toISOString(), posts: out }, "discord"), null, 1));
console.log(`mg.json: ${out.length} Beiträge`);
