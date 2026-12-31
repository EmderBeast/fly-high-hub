// Was die Suche (hub.js) allein nicht sagt, steht als kurzer Block vor den Treffern: withExtras(DATA, Frage, searchWiki(DATA, Frage))
// - beisammen: In welchen vorhandenen Teams stehen die genannten Spieler zusammen ("best team with Kenma and Lev")? Nur nachgesehen, nichts gerechnet
// - vonDerBank: was eine genannte Karte von der Bank aus tut, Zeile für Zeile aus der Liste
// - gegenstueck: Steht nur der CC- oder nur der Peak-Eintrag einer Karte unter den Treffern, kommt das Ergebnis des anderen dazu
// Anlass (25.12.2026): Auf „Kenma und Lev in einem Team“ kam „no Peak team has both“, dabei stehen beide im besten Angriffsteam. Zuerst im Discord-Bot gebaut und dort
// mit echten Fragen geprüft. Test: tools/wissen/zusatz-test.mjs
import { load, norm, versions, versionNote, bare, realNames, halfNames } from "./hub.js";
import { ALIAS } from "./calc.js";

const RARS = ["sp", "ur", "ssr", "sr", "r", "n"], cut = (t, n) => (t.length > n ? t.slice(0, n) + " …" : t), plain = (s) => norm(s).replace(/-/g, " ").replace(/\s+/g, " ").trim();
const all = (t, re) => [...t.matchAll(re)].map((m) => m[1]);
// Gewöhnliche Wörter, mit denen ein Name anfängt, sind kein Name ("is his sp kita good" fragt nicht nach Hisashi)
const NOTNAME = new Set("his was has too ten hit sun sat saw take rise kind kinda sakura hin mich".split(" "));
const FORMS = Object.assign(Object.create(null), ALIAS, { flag: "school flag" });
// Name in einer Frage: ganzes Wort, ab 4 Buchstaben auch der Anfang
const person = (V, t) => {
  const L = Object.keys(V), full = L.filter((b) => b.split(" ").includes(t));
  return full.length || t.length < 4 || NOTNAME.has(t) ? full : L.filter((b) => b.split(" ").some((p) => p.startsWith(t)));
};
// Die Frage, wie auch die Suche sie versteht: Spitznamen ("noya"), Tippfehler, halbe Fassungen ("Kuroo fireworks"). Ein Komma trennt zwei Spieler wie ein "and"
const clean = (H, query) => halfNames(H, realNames(H, norm(String(query).slice(0, 600).replace(/[,;/&+\n]/g, " and ")).replace(/\s+/g, " ").trim())).split(" ").map((t) => bare(H, t)).join(" ");
// "kita sp", "UR Bokuto": die Seltenheit neben dem Namen. Dahinter geht vor, davor zählt sie nur, wenn sie nicht zum Spieler davor gehört ("sakusa ur bokuto sp")
const rarity = (V, q, base) => {
  const w = plain(q).split(" "), is = (t) => /^(sp|ur|ssr|sr)$/.test(t || ""), mine = (t) => base.split(" ").includes(t), i = w.findIndex(mine); if (i < 0) return "";
  let j = i; while (mine(w[j + 1])) j++;
  return is(w[j + 1]) ? w[j + 1].toUpperCase() : is(w[i - 1]) && !(w[i - 2] && person(V, w[i - 2]).length) ? w[i - 1].toUpperCase() : "";
};
const spoken = (V, query) => norm(query).split(/\s+/).filter((t) => t.length > 2 && !RARS.includes(t)).map((t) => person(V, t)).filter((l) => l.length);

// ---------- CC und Peak nebeneinander ----------
const PAIRS = [["CC resonance steps: ", "Peak resonance steps: "], ["CC memory test: ", "Peak memory test: "], ["CC potentials: ", "Peak potentials: "], ["CC value for Global: ", "Peak value for Global: "]], TIER = ["Peak tier list: ", " CC tier test"];
const RESULT = /^(?:(?:(?:Global |JP )?[Vv]erdict|Answer|Attack|Defense): .*|(?:Gain per step|CC tier list|4-set |- (?:From R\d|Below R\d|Every step)).*|(?:Global|JP) biggest step: .*)$/gm;
function otherTitle(t) {
  for (const [a, b] of PAIRS) { if (t.startsWith(a)) return b + t.slice(a.length); if (t.startsWith(b)) return a + t.slice(b.length); }
  return t.startsWith(TIER[0]) ? t.slice(TIER[0].length) + TIER[1] : t.endsWith(TIER[1]) ? TIER[0] + t.slice(0, -TIER[1].length) : "";
}
function gegenstueck(H, found, names) {
  const here = all(found, /^### (.*)$/gm), L = [...new Set(here.map(otherTitle))].filter((t) => t && !here.includes(t) && names.some((n) => norm(t).includes(n))).map((t) => H.chunks.find((c) => c.title === t)).filter(Boolean).slice(0, 3);
  return L.length ? `ALSO IN THE HUB, measured too (search the title for all of it; never say there are no numbers):\n${L.map((c) => `- ${c.title}: ${cut((c.text.match(RESULT) || [c.text.split("\n")[0]]).map((z) => cut(z.replace(/^- /, ""), 170)).join(" "), 340)}`).join("\n")}` : "";
}

// ---------- Von der Bank ----------
const BENCH = /\b(?:bench(?:ed)?|(?:auf|von) der bank|sub(?:bed|s|stituted)?[ -]?(?:off|out)|(?:off|not on|leaves?) (?:the )?(?:court|field)|(?:aus|ein)gewechselt\w*|auswechs\w*|nicht auf dem (?:feld|platz))\b/i, BENCHLIST = "List: which skills and resonances work from the bench";
function vonDerBank(H, V, query, found, names) {
  const c = BENCH.test(query) && H.chunks.find((x) => x.title === BENCHLIST), first = found.split(/^### /m)[1] || "";
  if (!c || first.startsWith(BENCHLIST)) return ""; // steht die Liste selbst vorn, sagt sie alles
  const q = ` ${plain(query)} `, lines = c.text.split("\n");
  const L = names.slice(0, 3).flatMap((n) => { const l = V[n], r = rarity(V, q, n), g = l.filter((x) => x.r === r || (x.variant && q.includes(plain(x.variant)))); return g.length ? g : l; }).slice(0, 5).flatMap((x) => {
    const z = lines.filter((l) => l.startsWith(`- ${x.title} (${x.r}`));
    return z.length ? [...z.map((l) => cut(l, 300)), `- ${x.title} (${x.r}): nothing else listed. As a rule his other skills and resonances need him on the court; how long a buff he already gave lasts is in his own entry`] : [`- ${x.title} (${x.r}): nothing listed. As a rule a skill needs him on the court; how long a buff he already gave lasts is in his own entry`];
  });
  return L.length ? `ON THE BENCH (from "${BENCHLIST}"):\n${L.join("\n")}` : "";
}

// ---------- Zusammen in einem Team ----------
const MEMO = /\b(mems?|memor(y|ies|ys)|erinnerung(en)?)\b/i, LISTS = ["CC Global", "CC JP", "Peak Global", "Peak JP"], TEAMS = new WeakMap();
// Alle Teams aus den Texten des Wissens: { wo, art: best | own | attack | defense, wer: Set der Karten, vs, wert, karte, nr }
export function teamList(H) {
  let L = TEAMS.get(H.chunks); if (L) return L; TEAMS.set(H.chunks, (L = []));
  // Die Peak-Einträge kürzen den Libero ab ("Komi ScF")
  const liberos = (H._cards || []).filter((c) => c.pos === "Li"), long = (k) => { const [n, ...v] = plain(k).split(" "), w = v.flatMap((x) => (FORMS[x] || x).split(/[\s-]+/)), c = liberos.find((x) => x.who.includes(n) && x.v.length === w.length && w.every((y) => x.v.includes(y))); return c ? c.title : k; };
  for (const { kind, title, text } of H.chunks) {
    let m;
    if (kind === "cc-team" && (m = /^Best CC team (Global|JP) vs (\w+) .*lineup and settings$/.exec(title))) {
      const t = text.split(/^Match settings/m)[0];
      L.push({ wo: `CC ${m[1]}`, art: "best", vs: m[2], wer: new Set([...all(t, /^(?:Pos \d · )?([^·\n]+?) \((?:WS|MB|S|OP|Li)\)(?: ·.*)?$/gm), ...all(t, /^Libero · (.+?)(?:: memory|$)/gm), ...all(t, /^• (.+?): bench only/gm)]) });
    } else if (kind === "tiertest" && title.endsWith(TIER[1])) {
      for (const [, reg, vs, wert, team] of text.matchAll(/^(Global|JP) own best team \(vs (\w+), ([\d.]+ %)\): (.*)$/gm)) {
        L.push({ wo: `CC ${reg}`, art: "own", vs, wert, karte: title.slice(0, -TIER[1].length), wer: new Set(team.replace(/\.$/, "").split("; ").flatMap((x) => x.replace(/^(libero .+) for \w+$/, "$1").replace(/^(?:start|after the subs|libero|bench|main scorer) /, "").split(", "))) });
      }
    } else if (kind === "peak-team") {
      const t = (/^Lineup at kick-off: .*$/m.exec(text) || [""])[0], subs = (/^Substitutions: .*$/m.exec(text) || [""])[0];
      const wer = new Set([...all(t, /pos \d (.+?)(?: \(memory |;|\. )/g), ...all(t, /\. Libero (.+?)(?: \(memory |, libero |\.)/g).map(long), ...all(subs, /(?:Substitutions: |; )(.+?) for /g)]);
      for (const [, reg, art, nr] of title.matchAll(/(Global|JP) (attack|defense) team #(\d+)/g)) L.push({ wo: `Peak ${reg}`, art, nr: +nr, wer });
    }
  }
  return L;
}
function beisammen(H, V, query, asWord, meant, now) {
  if (MEMO.test(query)) return "";
  // "atsumu miya" ist einer: Ein Wort, das mehrere meinen kann, zählt nur, wenn keiner davon schon genannt ist
  const per = spoken(V, query).filter((l) => l.length < 4), one = [...new Set(per.filter((l) => l.length === 1).flat())];
  const N = [...one.map((n) => [n]), ...per.filter((l) => l.length > 1 && !l.some((n) => one.includes(n))).filter((l, i, a) => a.findIndex((x) => x.join() === l.join()) === i)];
  if (N.length < 2 || N.length > 4) return ""; // mehr Namen: meist seine ganze Aufstellung
  const q = ` ${plain(query)} `, short = (v) => Object.keys(FORMS).some((k) => FORMS[k] === plain(v) && (k === "as" ? asWord : q.includes(` ${k} `)));
  const G = N.map((l) => { const c = l.flatMap((n) => V[n].map((x) => ({ ...x, asked: x.r === rarity(V, q, n) }))), g = c.filter((x) => x.asked || meant.has(x.title) || (x.variant && (q.includes(plain(x.variant)) || short(x.variant)))); return (g.length ? g : c).map((x) => x.title); });
  const line = (wo) => {
    // die meisten der Genannten zusammen; je Zusammenstellung der Karten eine Zeile, bei zwei Genannten höchstens zwei
    const T = teamList(H).filter((t) => t.wo === wo && (t.art !== "own" || G.some((g) => g.includes(t.karte)))).map((t) => ({ t, da: G.map((g) => g.find((x) => t.wer.has(x))).filter(Boolean) })), n = Math.max(0, ...T.map((x) => x.da.length));
    if (n < 2) return "";
    const P = new Map(); for (const x of T) if (x.da.length === n) { const k = x.da.join(" + "); P.set(k, [...(P.get(k) || []), x.t]); }
    const rank = (L) => Math.min(...L.map((t) => (t.art === "best" ? 0 : t.art === "own" ? 100 - parseFloat(t.wert) : t.nr)));
    return [...P].sort((a, b) => rank(a[1]) - rank(b[1])).slice(0, G.length > 2 ? 1 : 2).map(([k, L]) => {
      const best = L.filter((t) => t.art === "best"), own = L.filter((t) => t.art === "own");
      const nr = (art) => { const Z = L.filter((t) => t.art === art).map((t) => t.nr).sort((a, b) => a - b); return Z.length ? `${art} team #${Z.slice(0, 4).join(", #")}${Z.length > 4 ? ` and ${Z.length - 4} more` : ""}` : ""; };
      return `- ${wo}, ${k}${n < G.length ? ` (only ${n} of the ${G.length} asked)` : ""}: ${[best.length && `the site's best team vs ${best.map((t) => t.vs).join(", ")}`, ...own.slice(0, 2).map((t) => `own best team of ${t.karte} vs ${t.vs} (${t.wert} of the best team)`), nr("attack"), nr("defense")].filter(Boolean).join("; ")}`;
    }).join("\n");
  };
  // Fehlen die Teams eines Modus ganz (anders geschrieben), steht dazu nichts, statt "none" zu behaupten
  const known = LISTS.filter((wo) => teamList(H).some((t) => t.wo === wo)).map((wo) => [wo, line(wo)]); if (!known.length) return "";
  const today = now.toISOString().slice(0, 10), out = (t) => { const c = H.release.find((x) => x.name === t); return !c || (c.gl && c.gl <= today); }, later = G.filter((g) => !g.some(out)).flat().slice(0, 4);
  const why = (l) => (later.length && l.some((wo) => / Global$/.test(wo)) ? ` (not in Global yet: ${later.join(", ")})` : "");
  const parts = ["CC", "Peak"].map((mode) => {
    const X = known.filter(([wo]) => wo.startsWith(mode)), no = X.filter(([, z]) => !z).map(([wo]) => wo); if (!X.length) return "";
    return no.length === X.length ? `${mode}: none, ${X.length > 1 ? "neither in Global nor in JP" : no[0].slice(mode.length + 1)}${why(no)}` : `${mode}:\n${X.map(([wo, z]) => z || `- ${wo}: none${why([wo])}`).join("\n")}`;
  }).filter(Boolean);
  return `TEAMS WITH THESE PLAYERS TOGETHER (looked up in the site's best CC teams, in each card's own best CC team and in all Peak meta teams, nothing newly calculated. "none" = not together in any of these, no proof that they play badly). If the question names no mode, give both parts, "CC:" and "Peak:", also a "none":\n${parts.join("\n")}`;
}

// found = Text der Suche mit "### Titel" je Eintrag. Der Zusatz steht vor dem ersten Eintrag
export function withExtras(DATA, query, found, now = new Date()) {
  const H = load(DATA), V = versions(H), q = clean(H, query), names = [...new Set(spoken(V, q).flat())]; if (!names.length) return found;
  const note = versionNote(H, q), meant = new Set(((note && note.pick) || []).map((x) => x.title));
  const extra = [vonDerBank(H, V, q, found, names), beisammen(H, V, q, /\bAS\b/.test(query), meant, now), gegenstueck(H, found, names)].filter(Boolean).join("\n\n"), i = found.search(/^### /m);
  return !extra ? found : i < 0 ? `${found}\n\n${extra}` : `${found.slice(0, i)}${extra}\n\n${found.slice(i)}`;
}
