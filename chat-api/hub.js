// Kopie von hfh-discord-bot/src/hub.js für den Web-Chat. Wissen aus dem Fly High Hub (wissen-hub/hub.json, erzeugt mit tools/hub-wissen.cjs):
// - searchWiki(query): Tierlisten-Test je Charakter (warum so gerankt), Spieler, Skills, Memories, Coaches, Bonds, Kollektionen, Schulen, Exercising, Codes (für das Tool search_wiki)
// - bannerOverview(now): laufende und kommende Banner und Events Global + JP, bald in Global, CC-Gegner der Woche (kommt in jeden Prompt)

// hub.json (Wiki, aus dem Hub) + tiertest.json (Tierlisten-Test des CC-Simulators, tools/tiertest-wissen.cjs)
// + extra.json (Peak-Tierliste/-Potentials/-Rollen, Bald in Global, CC-Resonanz/Memory; tools/hub-extra.cjs)
// Web-Fassung (Cloudflare): die Daten kommen fertig zusammengeführt aus ../chat-api/daten.js (tools/wissen/build.cjs).
import { norm, index, each } from "./woerter.js";
export { norm };

let HUB = null;
export function load(DATA) {
  if (!HUB) {
    HUB = DATA;
    for (const c of HUB.chunks) { c._k = " " + norm(c.keys); c._t = norm(c.text); c._tt = new Set(words(c.title).filter((w) => !STOP.has(w))); c._tn = [...c._tt].filter((w) => !/^\d+$/.test(w)).length; c._need = (c.need || []).map((x) => new RegExp(x)); if (c.weak) c._weak = words(c.weak); if (c.solo) c._solo = words(c.solo); if (c.weak || c.solo) c._hard = words(c.keys).filter((w) => !(c._weak || []).includes(w) && !(c._solo || []).includes(w)); if (c.kind === "list") { c._kw = words(c.keys); c._tw = words(c.title); c._t1 = c.title.toLowerCase(); } if (c.kind === "finding") { c._kw = words(c.keys); c._ph = (c.phrases || []).map((x) => ` ${words(x).join(" ")} `); } if (c.kind === "bond") c._of = ((c.title.match(/\(bond: (.*)\)$/) || [])[1] || "").split(" + "); }
    HUB._df = new Map();
    // Web-Fassung: Wortverzeichnis, damit eine Suche nicht alle 5 MB Text durchgehen muss (Cloudflare rechnet CPU-Zeit knapp). Es kommt fertig aus daten.js (woerter.js).
    // Ein Suchwort hat keine Leerzeichen, also gilt: txt.includes(t) <=> ein Wort des Textes enthält t,
    // key.includes(" " + t) <=> ein Wort des Schlüssels beginnt mit t. Ergebnis wie im Bot.
    const W = index(HUB); HUB._tv = W.text; HUB._kv = W.key; HUB._hit = new Map(); HUB._pair = new Map();
    HUB._names = new Set(HUB.chunks.filter((c) => c.kind === "player" || c.kind === "coach").flatMap((c) => norm(c.title.replace(/\(.*$/, "")).split(/\s+/)).filter((w) => w.length > 2));
    HUB._schools = HUB.chunks.filter((c) => c.kind === "school" && / \(school\)$/.test(c.title)).map((c) => c.title.replace(/ \(school\)$/, ""));
    // jede Karte mit Namen, Variante ("winter sports") und Seltenheit
    HUB._cards = HUB.chunks.filter((c) => c.kind === "player").map((c) => { const [, n, v = ""] = c.title.match(/^([^(]*)(?:\((.*)\))?/); return { title: c.title, who: words(n), v: words(v), r: ((c.text.match(/^[^–\n]*– (SP|UR|SSR|SR|R|N) /) || [])[1] || "").toLowerCase(), pos: (c.text.match(/^[^–\n]*– (?:SP|UR|SSR|SR|R|N) (WS|MB|OP|S|Li)\b/) || [])[1] || "" }; });
    HUB._vars = new Set(HUB._cards.flatMap((p) => p.v)); // "sakura", "winter", "festival": die Wörter der Fassungen
    // Wie ein Bond oder eine Kollektion heißt ("Perfect Chemistry"), ohne Artikel. Nicht dabei: ein einzelnes Wort, der Name einer Fassung ("Blazing Beach") und "KARASUNO's Setter", das fragt eher nach dem Spieler
    for (const c of HUB.chunks) if (c.kind === "bond" || c.kind === "collection") { const n = words(c.title.replace(/ \((bond|collection):.*$/, "")).filter((w, i) => i || w !== "the"); if (n.length > 1 && !HUB._cards.some((p) => p.v.join(" ") === n.join(" ")) && !HUB._schools.some((x) => n.includes(words(x)[0]))) c._name = ` ${n.join(" ")} `; }
    HUB._states = new Set(HUB.chunks.filter((c) => c.kind === "player").flatMap((c) => [...c.text.matchAll(/\[([A-Z][a-z]+(?: [A-Z][a-z]+)*|[A-Z]{5,})\]/g)].flatMap((m) => words(m[1]))).filter((w) => w.length > 2)); // [Maintain], [Inspired], [Scoring Ace], nicht [SP card]
    for (const c of HUB.chunks) if (c.kind === "memory") c._for = words(c.title).filter((w) => HUB._names.has(w));
    // wen ein Eintrag im Titel nennt: für Funde und für die Themen einer Karte (TOPIC). Bei Funden auch, welche Karten es genau sind: "Tanaka (SSR)"
    for (const c of HUB.chunks) if (/^(finding|player|subplan)$/.test(c.kind) || TOPIC.some((x) => x.kind.test(c.kind))) c._who = words(c.title).filter((w) => HUB._names.has(w));
    for (const c of HUB.chunks) if (/^(finding|overview|list|ranking|help|gacha|income|packs|rating|peak-rules|mechanic-subs)$/.test(c.kind)) c._own = norm(c.title.replace(/^(Checked rule|List): /, "")).replace(/\s+/g, " ").trim();
    for (const c of HUB.chunks) if (c.kind === "finding") {
      c._of = new Map(); c._t0 = c.title.toLowerCase(); c._tw = words(c.title);
      for (const [, n, v] of c.title.matchAll(/([^\s(]+) \(([^)]+)\)/g)) { const w = norm(n).trim(), l = words(v).join(" "); c._of.set(w, [...(c._of.get(w) || []), ...HUB._cards.filter((p) => p.who.includes(w) && (p.r === l || p.v.join(" ") === l)).map((p) => p.title)]); }
    }
    const vnum = (t) => { const m = String(t).match(/update (\d+)\.(\d+)(?:\.(\d+))?/); return m ? +m[1] * 1e6 + +m[2] * 1e3 + +(m[3] || 0) : -1; };
    // Ranglisten je Position: Die Position ist, was nicht in allen Schlüsseln steht ("setter", "zuspieler", "ws")
    const rk = HUB.chunks.filter((c) => c.kind === "ranking"); for (const c of rk) c._kw = words(c.keys);
    for (const c of rk) c._pw = /all positions$/.test(c.title) ? null : c._kw.filter((w) => rk.some((x) => x !== c && !/all positions$/.test(x.title) && !x._kw.includes(w)));
    HUB.chunks.filter((c) => c.kind === "changelog").sort((a, b) => vnum(b.title) - vnum(a.title)).forEach((c, i) => { c._new = i; });
  }
  return HUB;
}

const words = (s) => norm(s).split(/[\s-]+/).filter(Boolean);
// "Kitas Memory", "Korais Ult": der Name ohne das s am Ende
// Welche Karten eines Spielers (l) die Wörter der Frage meinen: Alle Wörter der Fassung müssen dastehen ("winter sports")
const ofVersion = (l, w) => l.filter((p) => p.v.length && p.v.every((x) => w.includes(x)));
export const bare = (H, t) => (/s$/.test(t) && !H._names.has(t) && H._names.has(t.slice(0, -1)) ? t.slice(0, -1) : t);
const LATEST = /\b(latest|newest|recent|recently|lately|last|neueste|neuesten|letzte|letzten|zuletzt)\b|\bwhat s new\b|\bwhats new\b|\b(was|gibt) .*\bneue?s?\b|\bneuerungen\b/;
// Das Änderungsprotokoll des Simulators: "last" zählt nur vor Update, Version und Ähnlichem. "How long does cc morale last", "for the last set" und "the last SP banner" meinen es nicht
const NEWLOG = /\b(latest|newest|recent|recently|lately|neueste|neuesten|zuletzt)\b|\b(last|letzte[nrs]?) (\w+ ){0,2}(updates?|patch(es)?|versions?|chang\w+|aenderung\w*|neuerung\w*|news|weeks?|wochen?|days|tagen?)\b|\bwhat s new\b|\bwhats new\b|\b(was|gibt) .*\bneue?s?\b|\bneuerungen\b/;
const NEWC = /\b(new|neue[nrs]?) ((sp |ur |ssr )?(cards?|characters?|banners?|karten?|charaktere?|memor(y|ies|ys))|sp|ur|ssr)\b|\b(cards?|characters?|karten|charaktere) (are|sind) (new|neu)\b/;
const GAMEW = /\b(game|spiel|patch|global|japan|jp|characters?|charaktere?|cards?|karten?|banners?)\b/;
const VIDEO = /\b(videos?|clips?)\b/;
// Fragen nach einer Liste ("Welche Karten …", "Who …", "all …"), aber keine nach dem Besten (dafür sind Tierlisten und Bestteams da)
const LISTQ = /\b(which|who|whose|how many|all|every|list|cards|players|characters|memories|welche[rsnm]?|wer|wen|wie viele|alle|liste|karten|spieler|charaktere)\b/;
const RATEQ = /\b(best|better|strongest|worth|beste[nrsm]?|besser|staerkste[nrs]?|starkste[nrs]?|lohnt)\b/;
const BESTQ = /\b(best|strongest|beste[nrsm]?|staerkste[nrs]?|starkste[nrs]?)\b/; // ohne "worth": "Is the next SP worth it?" will keine Rangliste
const RANKQ = /\b(ranks?|ranking|rangliste|tiers?|tierlist|tierliste|top)\b/;
// "Who besides Bokuto cleanses debuffs?", "Wer außer Kita heilt?": Gesucht sind die anderen, der Name würde nur seine eigenen Einträge holen. Weg fallen das
// Wort und die Karten dahinter; steht dort keine Karte, der Rest der Frage ("Who can heal besides the libero?"), wenn davor schon steht, worum es geht
const BESIDES = /^(besides|except|excluding|ausser)$/, BETWEEN = /^(the|my|for|from|der|die|das|den|dem|mein\w*|and|or|und|oder)$/;
// "Ich habe alle außer Korai": Gefragt ist gerade nach dem, der fehlt (lacks)
// Spitznamen und andere Schreibweisen ("Noya", "Tsukki", "Tendou"). Tippfehler ("Hinatta", "Nishonoya"): Kommt ein Wort im ganzen Wissen nicht vor und ist es fast ein Name, ist dieser gemeint
const NICKS = { __proto__: null, noya: "nishinoya", suga: "sugawara", tsukki: "tsukishima", tsuki: "tsukishima", yams: "yamaguchi", kags: "kageyama", kuro: "kuroo", ushi: "ushijima", ushiwaka: "ushijima", iwa: "iwaizumi", iwachan: "iwaizumi", oiks: "oikawa", tsumu: "atsumu", samu: "osamu",
  teru: "terushima", hoshi: "hoshiumi", hiru: "hirugami", goshi: "goshiki", goushiki: "goshiki", makki: "hanamaki", mattsun: "matsukawa", tendou: "tendo", akashi: "akaashi", kyoutani: "kyotani", shoyou: "shoyo", shouyou: "shoyo", kotarou: "kotaro", koutarou: "kotaro", tetsurou: "tetsuro", kourai: "korai", tooru: "toru", koushi: "koshi", ryuunosuke: "ryunosuke", rintarou: "rintaro" };
// Wie viele Buchstaben zwei Wörter unterscheiden, zwei vertauschte Nachbarn zählen als einer
function apart(a, b) {
  const d = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    d[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}
// (nur Namen aus SP- und UR-Karten, gleicher Anfangsbuchstabe, bei fünf Buchstaben nur vertauschte oder ein fehlender: "daran" ist nicht Aran, "tends" nicht Tendo)
export const realNames = (H, q) => q.split(" ").map((w) => {
  const nick = NICKS[w] || NICKS[w.replace(/s$/, "")]; if (nick) return nick;
  if (!/^[a-z]{5,14}$/.test(w) || STOP.has(w) || H._names.has(w)) return w;
  const h = hits(H, w); if (h.key.size || h.txt.size) return w;
  if (!H._stars) H._stars = [...new Set(H._cards.filter((p) => /^(sp|ur)$/.test(p.r)).flatMap((p) => p.who))].filter((n) => n.length > 3);
  const max = w.length > 7 ? 2 : 1, sorted = (x) => [...x].sort().join(""), like = H._stars.filter((n) => Math.abs(n.length - w.length) <= max && n[0] === w[0] && (w.length > 5 || n.length > w.length || sorted(n) === sorted(w)));
  const near = like.map((n) => [apart(w, n), n]).filter(([d]) => d <= max).sort((a, b) => a[0] - b[0]);
  return near.length && (near.length < 2 || near[0][0] < near[1][0]) ? near[0][1] : w;
}).join(" ");
const ALLOF = "(?:every(?:one|body|thing)?|all|alles?|jede\\w*) (?:\\S+ ){0,3}?", ALLBUT = `(?:(?:^|(?:i|we|ich|wir) (?:\\S+ ){0,2}?)(?:have|got|own|pulled|hab\\w*|besitz\\w*)|(?:have|own|hab\\w*|besitz\\w*) (?:i|we|ich|wir)) (?:\\S+ ){0,2}?${ALLOF}(?:except|besides|ausser|bis auf)`, HAVEALL = new RegExp(`\\b${ALLBUT}\\b`);
// Nur ein Wort der Fassung, direkt neben dem Namen: "Kuroo fireworks", "winter Korai", "Lev term". Meint es bei ihm genau eine Karte, steht ab hier die ganze Fassung in der Frage, und alles
// danach kennt sie (auch versionNote). "Kenma long term", "long term Kenma" und "Korai this winter" nicht. "school", "after" oder "end" stehen auch sonst neben einem Namen: Sie zählen nur, wenn die Frage zwei
// seiner Karten vergleicht ("Bokuto beach or school", aber nicht "Aone beach and after that Lev")
const HALFV = /^(fireworks|winter|beach|blazing|term)$/, HALFC = /^(school|after|festival|break|sports|end)$/, VSWORD = /^(or|oder|vs|versus|than|als|gegen)$/;
const NOHALF = /(^| )(long|short|mid|this|next|last|in|in the|diesen|nachsten|im)$/, NOTCARD = /^(\d+ )?(that|this|the|an?|his|her|it|he|she|i|you|we|rall(y|ies)|rounds?|sets?|match(es)?|updates?|events?|schedule|weeks?|opponents?|boss|bonus|of)\b/, ARTW = /^(the|his|der|die|das|den|seine\w*)$/;
export function halfNames(H, q) {
  const w = q.split(" "), out = [...w], flat = ` ${q.replace(/-/g, " ")} `, said = new Set(), his = (t) => { const n = t && bare(H, t); return n && H._names.has(n) ? H._cards.filter((p) => p.v.length && p.who.includes(n)) : []; };
  const put = (j, l) => { if (l.length === 1 && !said.has(l[0])) { out[j] = norm(l[0].title.replace(/^[^(]*\(|\).*$/g, "")).replace(/\s+/g, " ").trim(); said.add(l[0]); } };
  for (const t of w) for (const p of his(t)) if (flat.includes(` ${p.v.join(" ")} `)) said.add(p);
  // "compare Bokuto beach and school": Neben "and" zählt es nur beim Vergleichen oder wenn es um einen einzigen Spieler geht
  const and = /\b(compar\w*|differen\w*|unterschied\w*|vergleich\w*|better|besser)\b/.test(q) || new Set(w.filter((t) => his(t).length).map((t) => bare(H, t))).size === 1, isVs = (t) => VSWORD.test(t) || (and && /^(and|und)$/.test(t));
  const vsAt = (j) => isVs(w[j - 1]) || isVs(w[j + 1]) || (ARTW.test(w[j - 1]) && isVs(w[j - 2]));
  // Zum Namen davor, sonst zu dem dahinter, sonst (neben "or" und "vs", "which Kuroo is better, fireworks vs flag") zu allen genannten Spielern
  const near = (j, ok) => { for (const l of [[w[j - 1]], [w[j + 1]], vsAt(j) ? w : []]) { const c = [...new Set(l.flatMap(his))].filter(ok); if (c.length) return c; } return []; };
  w.forEach((t, j) => { if (HALFV.test(t) && !NOHALF.test(w.slice(Math.max(0, j - 2), j).join(" "))) put(j, near(j, (p) => p.v.includes(t))); });
  if (said.size && w.some(isVs)) w.forEach((t, j) => { if (HALFC.test(t) && out[j] === t && !NOTCARD.test(w.slice(j + 1, j + 3).join(" "))) put(j, near(j, (p) => p.v.includes(t) && !said.has(p) && [...said].some((o) => o.who.join() === p.who.join()))); });
  return out.join(" ");
}
function without(H, q) {
  const w = q.split(/\s+/).filter(Boolean), two = (k) => /^(other|apart|aside)$/.test(w[k]) && /^(than|from)$/.test(w[k + 1] || "");
  const i = w.findIndex((t, k) => BESIDES.test(t) || two(k)); if (i < 0 || HAVEALL.test(q)) return q;
  const from = i + (two(i) ? 2 : 1), says = (l) => l.some((t) => !STOP.has(t) && !LISTW.has(t));
  let j = from, named = false;
  for (; j < w.length; j++) { const t = bare(H, w[j]); if (H._names.has(t) || RARW.has(t)) named = true; else if (!BETWEEN.test(t) && !ALIASES[t] && !H._cards.some((p) => p.v.includes(t))) break; }
  const rest = named ? [...w.slice(0, i), ...w.slice(j)] : LISTQ.test(q) && says(w.slice(0, i)) ? w.slice(0, i) : [...w.slice(0, i), ...w.slice(from)];
  return says(rest) ? rest.join(" ") : q;
}
// Fragen nach einem ganzen Team ("Which team against Power?", "Bestes Peak-Team Japan"): gemeint sind die Bestteams, keine Liste und keine Regel.
// Nicht: Team Morale, Team-Wertung, Seiten wie Team Builder
const TEAMQ = /\b(which|what|best|good|strongest|meta|beste[srn]?|gute[srn]?|starkste[srn]?|welche[snr]?|was fur ein)[ -]((cc|club contest|peak|pvp|best|beste|good|gute|meta|global|jp|japan|attack|defen[sc]e|angriffs?|abwehr|power|quick|receive|block)[ -])*(teams?|line-?ups?|aufstellung(en)?)\b(?![ -]*(moral|buff|stamina|rating|wertung|power|specialt|spezial|builder|coach|scanner))/;
// "best power team", "bestes Quick-Team": die eigene Specialty des Teams, nicht die des Gegners
const OWNSPEC = /\b(power|quick|receive|block)[ -]+((cc|club contest|peak|pvp|meta|global|jp|japan|attack|defen[sc]e)[ -]+)*(teams?|line-?ups?|aufstellung)/;
const OWNSPEC2 = /\b(?:teams?|line-?ups?|aufstellung) (?:(?:mit|with) (?=power|quick|receive|block)|(?=power|quick))(\w+)\b|\b(?:cc|club contest|peak|best|beste\w*|which|welche\w*) (?:cc |club contest |peak )?(?:teams?|line-?ups?|aufstellung) (receive|block)\b/; // "Team Power", "team mit Block", "best cc team block" (nur "team block" kann auch den Buff meinen)
// "Quick gegen Receive", "does Block beat Power": gefragt ist, was der Konter bringt
const SPECVS = /\b(power|quick|receive|block)\b.*\b(against|vs|versus|gegen|counters?|kontert|beats?|schlagt)\b.*\b(power|quick|receive|block)\b/;
const AGAINST = /\b(against|vs|versus|gegen|counters?|kontert|beats?|schlagt)\b/, TEAMW = /\b(teams?|line-?ups?|aufstellung(en)?)\b(?![ -]*(moral|buff|stamina|rating|wertung|specialt|spezial|builder|coach|scanner))/;
// "who gives the team attack", "how many players in a team", "team block": kein Bestteam gefragt, auch wenn sonst nur Teamwörter dastehen
const GIVEQ = /\b(who|wer|gives?|gibt|geben|has|have|had|hat|haben|skills?|how many|wie viele|positions?|positionen)\b|\bteam (block|receive|attack|set|serve)\b/;
const NOTEAM = /\b(raise|raises|buffs?)\b|\b(makes?|making|macht|machen)\b.*\bteam (stronger|better|starker|besser)\b/, WEEK = /\b(week|woche|boss|opponent|gegner|school|schule)\b/, NEXTW = /\b(next|nae?chste[nrs]?|kommende[nrs]?) (week|boss|opponent|school|woche|gegner|schule)/;
// Wörter, die in fast jeder Listenfrage stehen und nichts darüber sagen, welche Liste gemeint ist
const LISTW = new Set("whole entire everyone everybody ganze ganzen ganzes gesamte gesamten card cards player players character characters list lists all every any skill skills have has having there give gives game karte karten spieler charakter charaktere liste listen alle gibt geben haben hat es sind dem den der spiel many viele cause causes des exist exists existing existieren existiert available verfugbar konnen kann insgesamt total currently aktuell am man machen macht better worth beste bester besten bestes besser lohnt right now moment momentan gerade derzeit overall position positions positionen".split(" "));
// ---------- Fragen ohne Kartennamen ----------
// "best memories for peak", "peak potentials", "which coach for cc": Zu jeder Karte gibt es einen eigenen Eintrag, ohne Namen kam irgendeiner davon. Dafür gibt es Überblicke (tools/wissen/ueberblick.cjs).
// word = darum geht es, rest = was sonst noch dastehen darf (dazu Füllwörter, Modus, "alle"). Steht noch etwas anderes da ("memory for setters"), zählt die normale Suche
const OVER = [
  { title: "Best memories", word: /^(memor(y|ies|ys)|erinnerung(en)?)$/, rest: /^(tiers?|equip\w*|setups?|guide|tipps?|tips?)$/ },
  { title: "Best potentials", word: /^(potentials?|potentiale?n?|potis?|pots|substats?|nebenwerte)$/, rest: /^(sets?|main|stats?|pieces?|slots?|builds?|guide|tipps?|tips?|middle|wing|opposite|(setter|libero|spiker|hitter|blocker)s?|mb|ws|op|li|zuspieler|mittelblocker|aussenangreifer|diagonal\w*)$/ },
  { title: "Best coaches", word: /^(coach(es)?|trainer)$/, rest: /^(setups?|bonus|guide|tipps?|tips?)$/ },
  { title: "How bonds work", word: /^(bonds?|bindung(en)?)$/, rest: /^(guide|tipps?|tips?|bonus|system)$/ },
  // "what stays after a sub", "who can I sub out", "substitution timing", "can I sub in cc"
  { title: "Substitutions: which skill", word: /^(subs?|subbed|subbing|substitut\w*|auswechs\w*|ausgewechselt|wechseln|wechsel)$/, rest: /^(stays?|remains?|keeps?|after|nach|out|off|in|timing|bench|bank|bleibt|bleiben|raus|danach|guide|tipps?|tips?|lost|weg|bonus|buffs?)$/, not: /\b(how many|wie viele|limit|max\w*)\b/ },
  // "how do I get diamonds", "SP tickets for free", "diamonds per month": alle Gratis-Quellen (tools/wissen/einnahmen.cjs). Was etwas kostet und wie viele man braucht, steht woanders
  { title: "Free diamonds and tickets", word: /^(diamonds?|diamanten|dias?|(star-?)?gems?|tickets?|income|einnahmen|einkommen)$/, rest: /^(free|gratis|kostenlos\w*|umsonst|f2p|earn\w*|farm\w*|sources?|quellen?|ways?|per|pro|days?|tage?|daily|taglich\w*|weeks?|weekly|wochen?|wochentlich\w*|months?|monthly|monate?|monatlich\w*|sps?|urs?|supreme|ultra|memor(y|ies)|recruit|fast|faster|quick\w*|schnell\w*|events?|rewards?|belohnung\w*|collect\w*|sammel\w*|sammle|verdien\w*|bekomm\w*|krieg\w*|make|average|durchschnitt\w*|active|aktiv\w*|\d+|guide|tipps?|tips?|woher|star)$/, not: /\b(need\w*|brauch\w*|costs?|kostet|kosten|buy\w*|kauf\w*|spend\w*|ausgeb\w*|us(e|ed|ing)|benutz\w*|verwend\w*|nutz\w*|worth|lohn\w*|for \d+|fur \d+)\b/ },
  // "what are the main stats for a libero"
  { title: "Best potentials", word: /^stats?$/, rest: /^(main|sets?|pieces?|slots?|builds?|good|right|middle|wing|opposite|(setter|libero|spiker|hitter|blocker)s?|mb|ws|op|li|zuspieler|mittelblocker|aussenangreifer|diagonal\w*)$/, also: /\bmain ?stats?\b/ },
  // "best set for a libero", "which 4 piece set for setters": das Potential-Set, nicht das Zuspiel
  { title: "Best potentials", word: /^sets?$/, rest: /^(4|2|four|two|pieces?|pcs?|middle|wing|opposite|(setter|libero|spiker|hitter|blocker)s?|mb|ws|op|li|zuspieler|mittelblocker|aussenangreifer|diagonal\w*)$/, also: /\b(best|which|what|good|right|beste\w*|welche\w*|gute\w*|4|four)\b.*\bsets?\b.*\b(for|on|fur|auf)\b/ },
  { title: "Gift codes (Global)", word: /^(codes?|gift-?codes?|geschenkcodes?|redeem|einlosen|promo-?codes?|gutscheincodes?)$/, rest: /^(gift|new|neue\w*|latest|aktuelle\w*|current|active|working|enter|eingeben|gebe|gib|gibt|tippe|lose|ein|where|wo|how|free|gratis|today|heute|december|dezember|rewards?|belohnung(en)?|global|jp|japan|promo|expired?|abgelaufen|valid|gultig\w*)$/ },
];
// Fragen von Einsteigern, deren Wörter nicht zum richtigen Eintrag führen ("why do I lose in peak", "how do I get to master"). ask = so fragt man, not = dann ist etwas anderes
// gemeint, say = was sonst noch dastehen darf (dazu Füllwörter und Modus; ohne say zählt nur ask), want = Titelanfang und Punkte. Ohne Kartennamen, Schule und Team; team = auch, wenn ein Team gefragt ist, any = immer
const CARDW = "(?:sps?|urs?|ssrs?|srs?|cards?|karten?|characters?|charakter\\w*|players?|spieler\\w*|units?)", MOVEW = "(?:swap\\w*|tausch\\w*|transfer\\w*|ubertrag\\w*|exchang\\w*|mov(?:e|es|ing)|switch\\w*)", LEVELW = "(?:resonan[cz]\\w*|skill ?(?:levels?|stufen?)|dupes?)", CARD1 = new RegExp(`^${CARDW}$`);
// "what is an SP", "what does SSR mean", "was ist eine UR Karte": nach dem Begriff gefragt. "what SP is new" und "what is the SSR I should pick" suchen eine Karte
const RAR1 = "(?:sps?|urs?|ssrs?|srs?)", DEFQ = new RegExp(`\\b(?:what|whats|was)(?: (?:s|is|are|does|do|ist|sind|bedeutet|bedeuten|heisst))* (?:(?:an?|eine?) )?${RAR1}(?: (?:cards?|karten?|players?|spieler\\w*|characters?|charakter\\w*|rarity|seltenheit))?(?: (?:and|or|und|oder) (?:(?:an?|eine?) )?${RAR1})*(?: (?:means?|meaning|stands?(?: for)?|bedeut\\w*|heisst|steht))?(?: (?:in|for|fur|im) .*)?$`);
const RANKW = "(?:cards?|karten?|players?|spieler\\w*|characters?|charakter\\w*|skills?|memor\\w*|coach\\w*|sps?|urs?|ssrs?|srs?)";
const BUILDV = "(?:upgrad\\w*|level\\w*|resonat\\w*|resonanz|resonance|improv\\w*|verbesser\\w*|aufwert\\w*|aufzuwerten|hoch(?:zieh|level)\\w*|build\\w*|invest\\w*|train\\w*|ausbau\\w*|focus|focus on|fokus\\w*|max|raise|steiger\\w*)";
const BUILDN = "(?:potentials?|potis?|pots|memor(?:y|ies|ys)|erinnerung\\w*|skills?|skill levels?|cop(?:y|ies)|kopien)";
const UPNOT = /\b(ssrs?|srs?|urs?|sps?|sub(s|bed)?|substitut\w*|serv(e|es|ing)|spik\w*|set(s|ting)?|block\w*|receiv\w*|rall(y|ies)|buffs?|start\w*|(which|what|welche\w*) (skills?|ults?))\b/;
const SCHOOLB = /\bschool[ -]?(bonus\w*|bonds?|buffs?)\b|\bschul(bonus|boni|bond\w*)\b|\b(school|schule)\b.*\b(best|beste\w*|strongest) (school )?(bonus|bonds?|buffs?)\b|\b(mono|only one|just one|one|single|same|eine|einer|gleiche\w*) (school|schule)\b/;
// Namen der Potential-Sets. „Setter Dump“ ist auch ein Spielzug. „Forceful Guard“ heißt auch ein Skill (Ohira): Mit „skill“ in der Frage geht er vor, sonst steht er an zweiter Stelle
const SETN = /\b(status enh\w*|morale surge|power vibe|power rise|precise (serve|set|block)|rapid quick( attack)?|sharp sense|awareness enh\w*|block movement|assist receive|supreme receive|forceful guard(?! skill))\b|\bsetter dump (sets?|potentials?|potis?)\b|\b(sets?|potentials?|potis?)\b.*\bsetter dump\b/;
const SETSAY = new RegExp("^(?:power|vibe|rise|status|enh\\w*|surge|precise|serve|sets?|block|rapid|quick|attack|sharp|sense|awareness|movement|assist|receive|supreme|forceful|guard|setter|dump|morale|potentials?|potentiale?n?|potis?|pots|pieces?|pcs?|pc|teile?r?|[24]|effects?|effekte?|bonus\\w*|boni|do|does|bring\\w*|explain\\w*|erklar\\w*|there|exist\\w*|names?|means?|meaning|bedeut\\w*|wear|tragen|equip\\w*|slots?|middle|blockers?|spikers?|setters?|liberos?|wing|opposite|attackers?|hitters?|vs|versus|or|oder|and|und|plus|both|good|gut\\w*|strong\\w*|stark\\w*|main|stats?|different|verschieden\\w*|team|who|wer|buffs?|rais\\w*|increas\\w*|help\\w*|erhoh\\w*|hilft|helfen|strength|spirit|reflex|technique|kraft)$");
const TEAMN = "(?:teams?|line-?ups?|squads?|aufstellung(?:en)?)";
const ATTACKER = "(?:attackers?|carry|carries|dps|scorers?|angreifer|hauptangreifer|punktemacher|spikers?|hitters?)";
const ATTSAY = /^(attackers?|carry|carries|dps|scorers?|angreifer|hauptangreifer|punktemacher|spikers?|hitters?|main|power|quick|strong\w*|stark\w*|good|gut\w*|who|wer|be|sein|first|zuerst|build|bauen|invest\w*|focus|team|one|einen?|need|brauche?|right|richtige\w*|global|jp|japan|damage|schaden|most|meisten?|scor\w*|points?|punkte?|makes?|macht)$/;
// "I need an attacker against block", "best attackers vs quick teams". "why does my attacker lose against block" fragt nach etwas anderem
const ATTVS = (o) => new RegExp(`${ATTSAY.source}|^(?:against|vs|versus|gegen|${o}|wing|outside|schools?|schulen?|boss|opponents?|gegner\\w*|defen[cs]e|abwehr|attacks?|teams?|week|woche|current|aktuell\\w*|sps?|urs?|ssrs?|srs?|f2p|single|top|want|give|gib|gebt|suche|choose|empfiehl\\w*|get|do|does|this|diese\\w*)$`);
// Wörter, die das Wörterbuch erklärt (tools/wissen/glossar.cjs)
const TERMS = "ws|mbs?|ops?|li|ult(?:s|is?|imates?)?|cooldowns?|cd|abklingzeit\\w*|buffs?|debuffs?|stacks?|stapel|passives?|active|s[1-4]|scf|wb|te|ff|spf|as|bb|hw|jazz|sakura|practice|cleanup|versions?|fassung\\w*|rarit(?:y|ies)|seltenheit\\w*|carry|meta|f2p|reruns?|front row|back row|tags?";
// "best teams" als Frage nach einer Übersicht: ohne Gegner, ohne Zweck, nur mit diesen Wörtern
const TEAMS_NOT = /\b(vs|versus|against|gegen|power|quick|receive|block|without|ohne|except|for|fur|mit|with|around|um|my|mein\w*|beginners?|f2p|free|budget|cheap\w*|[5-9]\d+|# ?\d+)\b/;
const TEAMS_SAY = new RegExp(`^(?:best|top|strongest|most|meta|beste\\w*|starkste\\w*|teams|list|liste|all|alle|current\\w*|right|now|today|aktuell\\w*|gerade|jetzt|game|spiel|global|jp|japan|cc|peak|club|contest|challenge|attack|angriff\\w*|defen[cs]e|abwehr\\w*|verteidigung\\w*|player|players|cards?|karten?|used|play|[1-9]|10|five|three|ten|funf|drei|zehn|show|zeig\\w*|overview|ubersicht|there|season)$`);
// "rank up a card", "Rang meiner Karten erhöhen": die Karte, nicht der Rang im Peak. "how do players rank up", "increase my rank with better cards" meinen den Rang
const RANKP = "(?:my|mein\\w*|sps?|urs?|ssrs?|srs?) (?:(?:sp|ur|ssr|sr) )?(?:players?|spieler\\w*)(?! (?:accounts?|konto|profile?)\\b)", RANKC = RANKW.replace("players?|spieler\\w*|", ""), RAISEV = "(?:rais\\w*|increas\\w*|improv\\w*|max\\w*|high\\w*|hoch\\w*|hoh\\w*|erhoh\\w*|steiger\\w*|verbesser\\w*)";
const RANKCARD = new RegExp(`^(?!.*\\bpeak\\b).*(?:\\branks? up (?:(?:an?|my|the|your|some|all|one) )?(?:(?!with|using|by|through|mit|durch|in|on|from)\\S+ )?${RANKW}\\b(?! (?:accounts?|konto)\\b)|\\b${RANKW} (?:to|i should|should i) rank up\\b|\\b${RAISEV}\\b.*\\b(?:ranks?|rang) (?:of|for|von|fur|der|einer|meiner|eines|meines) (?:(?:(?:an?|my|the|all|allen?|mein\\w*) )?(?:\\S+ )?${RANKC}|${RANKP})\\b|\\b${RAISEV}\\b.*\\b${RANKC} (?:s )?(?:ranks?|rang)\\b|\\b(?:rang|ranks?) (?:meiner|einer|von) (?:\\S+ )?${RANKC} ${RAISEV}\\b)`);
// Wechsel im Match: SUBDO = jemand geht vom Feld oder kommt, SUBSAY = was in so einer Frage sonst stehen darf, SUBKEEP = was danach bleibt, SUBFULL = "nach vollen Stacks"
const SUBDO = /\b(subs?|subbed|subbing|substitut\w*|(aus|ein)(ge)?wechs\w*|raus\w*|rein\w*|bench\w*|leaves?|enters?|entering|betritt|betreten|ballwechsel\w*|starters?|startelf)\b|\brall(y|ies)\b.*\b(stays?|plays?|off|out|(on|in)(?! (the |a |one |each |every |this |my )?(games?|match\w*|cc|club|peak|hfh|haikyu\w*)\b))\b|\b(when|wann)\b.*\b(swap\w*|switch\w*|tausch\w*)\b|\bwechs(el[nt]?|le)\b.*\b(aus|ein)\b|\b(wann|wen|wer|welche\w*)\b.*\bwechseln\b|\b(swap\w*|switch\w*|take|taken|taking|pull|pulled|bring|put|rotate)\b.*\b(out|off|in)\b|\b(comes?|coming|goes|go|going|get|gets) (\S+ )?(in|off|out(?! of (?!(the )?(match|game|court|field|set)\b)))\b|\b(comes?|goes|go|out|on|in|stays?|bleib\w*|kommt?|geht?)\b.*\b(court|field|rall(y|ies)|bench|feld|bank)\b|\b(plays?|spielt?|spielen|stays?|bleibt?)\b.*\b(whole|entire|ganze\w*)\b|\b(starts?|startet|starten|starting)\b.*\b(bank|court|field|match|game|spiel|feld|or|oder|cc|peak)\b|\b(does|should|soll\w*|must|muss)\b.*\b(start|starten)\b|\b(from|on|von|auf|off) (the |der |die )?(bench|bank)\b|\b(replac\w*|ersetz\w*)\b.*\b(in|im|during|mid|wahrend)\b.*\bmatch\b|\b(when|wann)\b.*\b(replac\w*|ersetz\w*)\b.*\b(in|im|during|mid|wahrend)\b.*\b(game|spiel)\b|\b(replac\w*|ersetz\w*|ersatz|swap\w*|switch\w*|tausch\w*)\b.*\b(when|once|after|if|wenn|sobald|nach)\b.*\bstacks?\b/;
// "wann kommt Aran raus", "when does he come out" fragen nach dem Erscheinen (OUTNOW), außer es geht klar ums Match (INMATCH) oder es steht dabei, wer dafür kommt oder ob er soll (INTURN,
// nicht zusammen mit einem Termin oder Server, OUTDATE). "who can I pull in japan" und "how do I get him in the game" meinen einen Ort, nicht "pull in" und "get in"
const OUTNOW = /\b(comes?|coming|came) out\b|\bkomm(t|en|e)\b.*\braus\b|\brauskomm\w*/, INMATCH = /\b(rall(y|ies)|ballwechsel\w*|match\w*|court|feld|field|sub\w*|\w*wechs\w*|bench|bank|stacks?)\b/;
const INTURN = /\b(stays?|bleib\w*|(comes?|coming) in|rein|first|zuerst|(out|raus) (for|fur|when|wenn|after|nach)|(for|fur) \S+ (out|raus)|(should|soll\w*|must|muss) (?!(i|ich|we|wir|you|du)\b))\b/;
const OUTDATE = /\b(did|was|came|kam|kamen|erschien\w*|releas\w*|dates?|datum|banners?|next|new|again|soon|yet|already|nachste\w*|neue\w*|wieder|bald|schon)\b|\b(in|on|for|auf|fur) (the )?(global|japan\w*|jp|na)\b/;
const ATPLACE = /\bin (the |this |my )?(japan\w*|jp|global|na|eu|america|peak|cc|club|pvp|arena|future|shop|store|banners?|events?|teams?|line-?ups?|january|february|march|april|may|june|july|august|september|october|november|december|20\d\d|\d+ (days?|weeks?|months?|pulls?|tage\w*|wochen?|monat\w*|zuge\w*))\b/g, GETIN = /\b(get|got|pull\w*|have)\b(.*?)\bin (?:the |this )?game\b/g;
// Kein Wechsel im Match: "when can I swap my club" (der eigene Club, nicht "in club" = im Club Contest) und "was ist ein Ballwechsel" (das Wort)
const CLUBX = "(?! (?:contest|cc|team|line|setup|score|match|boss|opponent|member|store|shop|point|wish|name|level|card|player|roster|formation|coach|memor|potential|sub|spieler|karte|aufstell|mannschaft))";
const MYCLUB = new RegExp(`\\b(?:chang\\w*|switch\\w*|swap\\w*|leav\\w*|left|quit) (?:to )?(?:(?:my|the|a|an|our|another|other|new|different) ){0,2}clubs?\\b${CLUBX}`
  + `|(?<!\\b(?:im|in|beim|cc) )\\b(?:clubs?|vereine?) (?:wechs\\w*|verlass\\w*)|\\b(?:wechs\\w*|verlass\\w*) (?:(?:ich|wir|man|den|meinen?|einen?|unseren?) ){0,2}(?:clubs?|vereine?)\\b${CLUBX}`);
const NOSUB = { test: (q) => MYCLUB.test(q) || /^(what|was)\b(?! (happens|passiert)\b).{0,16}\b(rall(y|ies)|ballwechsel\w*)( mean\w*| bedeut\w*)?$/.test(q) };
const SUBASK = { test: (q) => { const s = q.replace(ATPLACE, " ").replace(GETIN, "$1$2"); return SUBDO.test(s) && !NOSUB.test(s) && (!OUTNOW.test(s) || INMATCH.test(s) || (INTURN.test(s) && !OUTDATE.test(q))); } };
const SUBSAY = /^(subs?|subbed|subbing|substitut\w*|(aus|ein)(ge)?wechs\w*|wechs(el[nt]?|le)|raus\w*|rein\w*|aus|ein|out|off|in|on|swap\w*|switch\w*|take|taken|taking|pull|pulled|bring|put|rotate|leave|leaves|left|comes?|coming|kommt?|kommen|goes|go|going|geht?|gehen|gets?|got|back|zuruck|enters?|entering|betritt|betreten|many|vielen?|tausch\w*|bench\w*|bank|court|field|feld|platz|starts?|starters?|startet|starten|starting|startelf|plays?|playing|spielt?|spielen|when|wann|how|wie|long|lange|after|nach|nachdem|before|vor|bevor|once|sobald|until|till|bis|if|wenn|falls|then|dann|while|wahrend|during|mid|or|oder|and|und|but|aber|should|soll\w*|can|kann|could|konnte|does|do|did|is|are|will|would|must|muss|mussen|may|darf|need\w*|brauch\w*|have|has|had|hat|haben|which|what|welche\w*|was|happens?|passiert|who|whom|wer|wen|wem|him|his|he|they|them|their|ihn|ihm|er|seine\w*|sein|plan\w*|rall(y|ies)|ballwechsel\w*|rounds?|runden?|turns?|satz\w*|first|second|third|fourth|erste\w*|zweite\w*|dritte\w*|vierte\w*|zuerst|\d+(st|nd|rd|th)?|max|maxed|maximal\w*|full\w*|voll\w*|all|alle|stacks?|stacked|stacking|stapel\w*|stay\w*|keep\w*|kept|los(e|es|t|ing)|remain\w*|gone|disappear\w*|vanish\w*|expires?|still|bleib\w*|behalt\w*|verlier\w*|weg|verschwind\w*|verfall\w*|buffs?|debuffs?|effects?|effekte?n?|bonus|boni|boosts?|skills?|tags?|specialty|spezialitat|s|given|gave|gives?|gegeben|early|earlier|late|later|fruh\w*|spat\w*|immediately|directly|sofort|direkt|gleich|right|away|better|best|good|besser|gut|time|timing|zeitpunkt|worth|lohnt|whole|entire|ganze\w*|match\w*|spiel\w*|game|already|schon|noch|just|only|nur|again|wieder|work\w*|wirk\w*|funktionier\w*|trigger\w*|activ\w*|aktiv\w*|count\w*|zahl\w*|auf|den|dem|die|der|das|sit|sits|sitting|sitz\w*|belong\w*|gehor\w*|[sr][1-6]|always|immer|ever|never|nie|necessary|really|wirklich|am|there|it|its|es|that|dass|with|mit|for|fur|to|zu|of|von|vom|im|the|a|an|replac\w*|ersetz\w*|ersatz)$/;
const SUBKEEP = /^(?=.*\b(stay\w*|keep\w*|kept|los(e|es|t|ing)|remain\w*|gone|disappear\w*|vanish\w*|expires?|still|bleib\w*|behalt\w*|verlier\w*|weg|verschwind\w*|verfall\w*)\b)(?=.*\b(stacks?|stapel\w*|buffs?|debuffs?|effects?|effekte?n?|bonus|boni|boosts?|skills?|tags?|specialty|spezialitat)\b)|\b(what happens|was passiert)\b/, SUBFULL = /\bstack\w*|\bstapel\w*|\bbuffs?\b/;
const COACHN = "ukai|irihata|nekomata|oiwake|washijo|yamiji|kurosu|takeda";
// "best memory for a middle blocker", "best SSR memories": was in so einer Frage neben Position und Seltenheit stehen darf
const MEMSAY = /^(mems?|memor(y|ies|ys)|erinnerung\w*|wing|outside|middles?|opposites?|spikers?|hitters?|blockers?|setters?|zuspieler|liberos?|aussenangreifer|mittelblocker|diagonal\w*|ws|mbs?|ops?|li|sps?|urs?|ssrs?|srs?|legendary|legendare?\w*|epic|f2p|free|good|gut\w*|strong\w*|stark\w*|equip\w*|wear|tragen|trage|work\w*|fits?|passt|passen|position|main|quick|attackers?|carry|carries|angreifer|hauptangreifer)$/;
const MEMPOS = "(?:wing spikers?|outside hitters?|(?<!(?:wing|quick|outside|opposite) )(?:spikers?|hitters?|attackers?)|(?:haupt|aussen)?angreifer|ws|middles?|middle blockers?|(?<!middle )blockers?|mittelblocker|mbs?|setters?|zuspieler|opposites?|diagonal\\w*|ops?|liberos?|li)";
// "who counters Bokuto in peak", "wie schlage ich Korai", "best defense against the Hinata team": ein Eintrag für alle Paarungen (tools/wissen/konter.cjs). Eine einzelne Specialty, ein Gegner im
// Club Contest oder ein Vergleich ("Lev or Yaku against Korai") ist etwas anderes: Diese Wörter stehen nicht in COUNTERSAY. "who is better, Bokuto vs Korai" und "which Kuroo is better,
// Fireworks vs School Flag" vergleichen auch zwei Karten: Sie stehen direkt vor und direkt hinter dem "vs". "best Yaku defense vs Bokuto", "best defense with Yaku against Bokuto" und
// "best ws against Korai" ("ws" ist hier die Position) fragen nach dem Konter
const BETTERW = /\b(better|stronger|best|besser\w*|beste\w*|starker\w*)\b/, nameW = (t) => HUB._names.has(bare(HUB, t)), cardW = (t) => !!t && (nameW(t) || HUB._vars.has(t) || !!ALIASES[t] || RARW.has(t));
const sides = (q, by) => { const [a, b] = q.split(by).map((s) => s.split(/[\s-]+/)); return b && cardW(a[a.length - 1]) && cardW(b[0]) ? [a, b] : null; };
const CARDVS = (q) => {
  const known = (l) => l.some((t) => nameW(t) || (HUB._vars.has(t) && !HALFC.test(t)) || (ALIASES[t] && !/^(ws|as)$/.test(t))), two = BETTERW.test(q) && sides(q, / (?:s )?(?:vs|versus|gegen|against) /), mate = two && two[0].findIndex((t) => /^(with|mit)$/.test(t));
  return !!two && (mate < 0 || two[0].slice(mate).filter(nameW).length > 1) && known(two[0]) && (known(two[1]) || two[0].some(nameW));
};
// "who is better for my team, Korai or Bokuto": Gefragt sind die zwei Karten, kein Team
const forTeam = (q) => (BETTERW.test(q) && !NOVS.test(q) && sides(q, / (?:or|oder|vs|versus|gegen|against) /) ? q.replace(/ (?:for|in|on|fur|im)(?: (?:my|our|the|an?|new|mein\w*|unser\w*|ein\w*|dem|das|neue\w*)){1,3} team\b/, "") : q);
const COUNTERQ = { test: (q) => !CARDVS(q) && (/\b(counter\w*|match-?ups?|konter\w*)\b/.test(q) || (/\b(beats?|beating|stop(s|ping)?|defend\w*|handle|schlag\w*|besieg\w*|stopp\w*|aufhalt\w*|abwehren|verteidig\w*|against|vs|versus|gegen)\b|\bhalte?n?\b.*\bauf\b/.test(q) && /^(who|what|which|how|best|good|strong\w*|wer|was|welche\w*|wie|beste\w*|gute\w*|stark\w*)\b|\b(defen[cs]e|abwehr|verteidigung)\b/.test(q))) };
const COUNTERSAY = /^(counter\w*|match-?ups?|konter\w*|beats?|beating|stop(s|ping)?|holds?|defend\w*|handle|schlag\w*|besieg\w*|stopp\w*|aufhalt\w*|halte?n?|abwehren|verteidig\w*|against|vs|versus|gegen|defen[cs]es?|abwehr\w*|verteidigung\w*|attack\w*|angriff\w*|angreifer|teams?|line-?ups?|trio|main|carry|meta|strong\w*|stark\w*|weak\w*|schwach\w*|good|gut\w*|better|besser|enemy|enemies|opponents?|gegner\w*|other|andere\w*|players?|spieler\w*|win|wins|winning|gewinn\w*|jp|japan|global|sps?|urs?|ssrs?|v[12]|sakura|jazz|winter|sports?|school|festival|break|term|end|blazing|beach|fireworks|after|flag|ws|wb|scf|spf|ff|te|bb|as|hw)$/;
// "what is a good score", "is 150m good in cc", "why is my score different every match". "my score is too low" und "how do I raise my score" haben eigene Zeilen
const SCOREQ = { test: (q) => (/\bscor(e|es|ed|ing)\b/.test(q) && (/\b(good|gut\w*|great|decent|solid|normal\w*|average|avg|durchschnitt\w*|typical|usual|high|hoch|hohe\w*|highest|hochste\w*|max\w*|records?|rekord\w*|top|best|beste\w*|expect\w*|enough|reicht)\b/.test(q)
  || /\b(different|differs?|vari\w*|chang\w*|fluctuat\w*|random\w*|inconsistent|schwank\w*|anders|unterschied\w*|luck\w*|gluck\w*|servers?|(jedes|every|each) (mal|time|match|game|run))\b/.test(q) || /^(what|which|how much|wie viel|welche\w*) scores?\b/.test(q)))
  || /\b\d{2,3} ?(m|mio|mill?|millions?|millionen)\b.*\b(good|gut|ok|okay|enough|bad|schlecht|reicht|solid|decent|normal|viel|a lot)\b|\b(good|gut|ok|okay|enough|bad|schlecht)\b.*\b\d{2,3} ?(m|mio|mill?|millions?|millionen)\b/.test(q) };
const SCORESAY = /^(scor\w*|points?|punkte?n?|good|gut\w*|great|decent|solid|normal\w*|average|avg|durchschnitt\w*|typical|usual|high|hoch|hohe\w*|highest|hochste\w*|max\w*|records?|rekord\w*|top|expect\w*|enough|reicht|bad|schlecht|okay?|different|differs?|vari\w*|chang\w*|fluctuat\w*|random\w*|inconsistent|schwank\w*|anders|unterschied\w*|luck\w*|gluck\w*|servers?|jedes|every|each|mal|times?|match(es)?|games?|runs?|why|warum|so|much|very|sehr|stark|lot|possible|moglich\w*|ever|people|others?|andere\w*|whales?|reach\w*|erreich\w*|hit|make|makes|matters?|fully|built|maxed|voll|ausgebaut\w*|\d+(m|mio)?|m|mio|mill?|millions?|millionen)$/;
// "how hard does Korai hit", "damage per spike", "wie viel Schaden macht Bokuto pro Schlag". Gemessen sind nur die Hauptangreifer der Bestteams (die Kurzantwort des Eintrags nennt ihre Karten).
// Bei jedem anderen Namen und bei einer anderen Fassung ("Bokuto Blazing Beach", "the UR Korai") bleibt die Karte vorn, nach der gefragt ist
const HITQ = /\bhow (hard|high|strong|much (damage|dmg|points?|power))\b.*\b(hits?|spikes?|attacks?|smash\w*)\b|\bhow (much|many)\b.*\b(per|each|every|a|one) (spike|hit|attack)\b|\b(damage|dmg|schaden)\b|\b(hardest|highest|strongest|biggest|max\w*|hochste\w*|starkste\w*|harteste\w*) (single )?(spike|hit|attack|schlag|angriff)\b|\bwie (hart|hoch|stark|fest)\b.*\b(schlagt|schlagen|angreif\w*|spiked?|trifft)\b/;
const HITS = { test: (q) => {
  if (!HITQ.test(q)) return false;
  const c = HUB.chunks.find((x) => x.title.startsWith("How hard does the main attacker hit")), t = q.split(/[\s-]+/).flatMap((w) => (ALIASES[w] ? ALIASES[w].split(/[\s-]+/) : [bare(HUB, w)]));
  return t.filter((w) => HUB._names.has(w)).every((a) => {
    const his = HUB._cards.filter((p) => p.who.includes(a)), v = ofVersion(his, t), l = v.length ? v : his.filter((p) => t.includes(p.r));
    return (l.length ? l : his).some((p) => c && c.text.includes(`, ${p.title}: `));
  });
} };
// Coach-Fragen: COACHB = die ausgewürfelten Boni ("Positional Advantage"), eindeutig gesagt; "mythic" und "legendary" nur ohne den Namen eines Coaches ("is Ukai legendary" fragt nach ihm).
// COACHT kann die Boni meinen oder das, was ein Coach selbst kann. COACHNO und COACHGET fragen nach etwas anderem (was ein Coach tut, was ein Level bringt, wie man ihn oder den Bonus bekommt)
const COACHN1 = new RegExp(`\\b(?:${COACHN})\\b`), COACHW = "(?:coach(?:es)?|trainer)", COACHT = "(?:skills?|abilit\\w*|passives?|traits?|stats?)", COACHGET = /\b(get|bekomm\w*|how many|wie viele?|cost\w*|kost\w*|chances?|chancen?|odds|box(es)?|choose|wahlen|aussuchen)\b/, COACHNO = /\b(do|does|macht|effects?|sav(e|ing)|debuffs?|levels?|lvl)\b/;
const COACHB = { test: (q) => /\bpositional advantages?\b/.test(q) || ((new RegExp(`\\b${COACHW}\\b`).test(q) || COACHN1.test(q)) && (/\b(bonus\w*|boni|sub stats?|substats?|nebenwerte|perks?|advantages?|vorteile?|pas?|rolls?|reroll\w*)\b/.test(q) || (/\b(mythic|legendary|epic)\b/.test(q) && !COACHN1.test(q)))) };
const COACHSAY = /^(coach(es)?|trainer|positional|advantages?|vorteile?|bonus\w*|boni|sub|stats?|substats?|nebenwerte|perks?|traits?|passives?|skills?|abilit\w*|pas?|rolls?|reroll\w*|lock\w*|keep\w*|behalten|dismantle|zerlegen|mythic|legendary|epic|rare|levels?|leveln|lvl|leveling|max\w*|upgrad\w*|rais\w*|up|without|ohne|no|kein\w*|matters?|important|wichtig\w*|worth|lohn\w*|gives?|gibt|has|have|hat|use|need|goes|teams?|fit\w*|pass\w*|around|run|play|spielen|better|besser\w*|strong\w*|stark\w*|good|gut\w*|right|richtige\w*|want|look|aim|bad|schlecht\w*|or|oder|vs|15|ws|mbs?|s|ops?|li|setters?|zuspieler|liberos?|wing|middle|opposite|spikers?|blockers?|main|attackers?|angreifer|carry)$/;
const BONDSAY = /^(deployment|bonds?|bindung\w*|levels?|leveln|lvl|stars?|stufen?|sterne?|[1-5]|matters?|important|wichtig|worth|lohn\w*|mach\w*|rais\w*|up|upgrad\w*|increas\w*|erhoh\w*|get|bekomm\w*|high|higher|max\w*|mean\w*|bedeut\w*|work\w*|difference|unterschied|bring\w*|gives?|gibt|vs|or|oder|than|statt|instead|enough|genug|really|etwas|calculat\w*|berechn\w*|determin\w*|low|lowest|only|nur|why|warum|deployment)$/;
const START = [
  { ask: COUNTERQ, not: /\b(cc|club|contest|boss|practice|or|oder|than|als|don t|dont|not|nicht|kein\w*|without|ohne|missing|lack\w*|instead|statt|replac\w*|ersetz\w*|ersatz)\b/, any: true, names: /\b(peak|pvp|arena|(attack|defen[cs]e) teams?|angriffsteams?|abwehrteams?)\b/, say: COUNTERSAY, want: [["Who counters whom in Peak", 300]] },
  { ask: SCOREQ, not: /\b(peak|pvp|arena|ratings?|tiers?|testers?|tests?|calculat\w*|berechn\w*|counted|counts?|zahlt|works?|improv\w*|verbesser\w*|increas\w*|rais\w*|higher|hoher\w*|low|niedrig\w*|more|mehr|steiger\w*|erhoh\w*|get|bekomm\w*|simulator|sim)\b/, say: SCORESAY, want: [["What is a good Club Contest score", 130], ["Club Contest: how it works", 60]] },
  // "what score do the best clubs get", "how many points a week do top players make": echte Scores aus einem der besten Clubs
  { ask: /^(?=.*\b(scor(e|es|ed|ing)|points?|punkte?n?)\b)(?=.*\b(top|best|beste\w*|strong\w*|starkste\w*|biggest|highest|real|echte\w*|pro) (\d+ )?(\S+ )?(players|spieler\w*|clubs?|whales?|people)\b)/, not: /\b(for|fur|to get|who|wer|which|welche\w*|card|peak|pvp|arena|ratings?|tiers?|rank\w*|rang\w*|against|vs|gegen|rewards?|belohnung\w*|join|find|simulator|sim)\b/,
    say: /^(scor\w*|points?|punkte?n?|top|best|beste\w*|strong\w*|starkste\w*|biggest|highest|real|echte\w*|pros?|players?|spieler\w*|clubs?|whales?|people|get|gets|bekomm\w*|make|makes|mach\w*|reach\w*|erreich\w*|hit|hol\w*|have|haben|has|hat|per|pro|weeks?|weekly|woche\w*|day|days|daily|tag|much|many|viele?|contest|game|servers?|global|\d+|normally|usually|average|durchschnitt\w*)$/, want: [["What is a good Club Contest score", 150]] },
  { ask: HITS, not: /\b(power|quick) (attack|atk)\b|\b(peak|pvp|arena|stats?|werte?|formula|formel|calculat\w*|berechn\w*|bonus|memor\w*|potentials?|block\w*|receiv\w*|serve\w*|sets?|lower\w*|reduc\w*|rais\w*|increas\w*|boost\w*|who|which|wer|welche\w*|skills?|r[1-6]|resonan\w*|coach\w*)\b/, any: true, names: /./,
    say: /^(hard|hardest|high|highest|strong|strongest|big\w*|max\w*|hits?|hitting|spikes?|spiking|spiked?|attack\w*|smash\w*|damage|dmg|schaden|points?|punkte?n?|power|per|pro|je|each|every|one|single|schlag\w*|angriff\w*|angreif\w*|trifft|hart\w*|hoch\w*|fest|stark\w*|make\w*|deal\w*|average|avg|durchschnitt\w*|millions?|m|numbers?|zahl\w*|fully|built|maxed|sps?|urs?|ssrs?|v[12]|ws|winter|sports?|school|festival|scf|spf|main|attackers?|hauptangreifer|possible|moglich\w*|ever|times?|oft|often|match(es)?)$/, want: [["How hard does the main attacker hit", 300]] },
  // "does Oikawa's debuff make Tanaka's memory work", "does lower block count as a debuff"
  { ask: /^(?=.*\bdebuffs?\b)(?=.*(\b(count\w*|zahl\w*|gilt|gelten)\b|\b(memor\w*|erinnerung\w*|condition|bedingung|passive|resonan\w*|bonds?)\b.*\b(work\w*|trigger\w*|activat\w*|funktionier\w*|aktivier\w*)\b|\b(trigger\w*|activat\w*|aktivier\w*)\b.*\b(memor\w*|erinnerung\w*|passive|resonan\w*|bonds?)\b))/, not: /\b(who|which|wer|welche\w*|how (long|many)|wie (lange|viele)|remov\w*|cleans\w*|entfern\w*|kurosu)\b/, any: true, names: /./, want: [["Checked rule: What counts as a debuff", 300]] },
  { ask: /^(?=.*\b(stamina|ausdauer)\b)(?=.*\b(limited|unlimited|infinite|endless|begrenzt|unbegrenzt|unendlich)\b)/, say: /^(stamina|ausdauer|limited|unlimited|infinite|endless|begrenzt|unbegrenzt|unendlich)$/, want: [["Checked rule: How does stamina work in a match", 90], ["Checked rule: How does the stamina for stages", 60]] },
  // "what comes after Christmas", "is it worth saving for new year": was als Nächstes erscheint
  { ask: /^(?=.*\b(christmas|xmas|weihnacht\w*|new year\w*|neujahr\w*|silvester|january|januar)\b)(?=.*\b(comes?|coming|kommt|kommen|next|nachste\w*|banners?|sav(e|ing)|spar\w*|wait\w*|wart\w*|pull\w*|zieh\w*)\b)/, not: /\b(jp|japan|events?|codes?|rewards?|belohnung\w*|missions?|login|free|gratis)\b/, say: /^(after|nach|christmas|xmas|weihnacht\w*|new|years?|neujahr\w*|silvester|january|januar|comes?|coming|kommt|kommen|next|nachste\w*|banners?|sav\w*|spar\w*|wait\w*|wart\w*|pull\w*|zieh\w*|worth|until|bis|sps?|urs?|before|vor|in)$/, want: [["Upcoming SP cards in Global", 100]] },
  // Echte Fragen aus dem Chat, bei denen die Suche danebenlag (24.12.2026). "what should I do today", "daily routine": die Liste für jeden Tag und jede Woche
  { ask: /^(?=.*\b(today|daily|dailies|every ?day|each day|heute|taglich\w*|jeden tag|weekly|every week|jede woche|wochentlich\w*)\b)(?=.*\b(do|doing|to-?do|tasks?|routines?|checklist|mach\w*|tun|erledig\w*|aufgaben?|forget|vergess\w*)\b)/,
    say: /^(today|daily|dailies|everyday|days?|each|heute|taglich\w*|jeden?|tage?|weekly|weeks?|woche|wochentlich\w*|do|doing|to-?do|tasks?|routines?|checklist|mach\w*|tun|erledig\w*|aufgaben?|forget|vergess\w*|first|zuerst|always|immer|account)$/, want: [["Checked rule: What should I do every day", 120]] },
  // "which coach for Korai", "best coach for a Bokuto team": Die Übersicht nennt ihn je Bestteam und auf wen er wirkt
  { ask: new RegExp(`^(?=.*\\b${COACHW}\\b)(?=.*\\b(?:which|what|best|who|welche\\w*|beste\\w*|wer|good|gut\\w*|right|richtige\\w*|strongest|stark\\w*)\\b)`), any: true, names: /./, not: { test: (q) => COACHNO.test(q) || COACHB.test(q) }, say: COACHSAY, want: [["Best coaches in Club Contest", 60]] },
  // "which coach has the best skill", "which coach should I keep": die Übersicht, dahinter die Boni. "which coach skills should I lock", "coach skill for setter" und (mit einer Karte) "which coach
  // skill is best for Bokuto": umgekehrt
  { ask: new RegExp(`^(?=.*\\b${COACHW}\\b)(?=.*\\b(?:${COACHT}|keep|behalten|dismantle|zerlegen)\\b)`), any: true, names: /./, not: { test: (q) => COACHNO.test(q) || COACHB.test(q) || COACHN1.test(q) || COACHGET.test(q) }, say: COACHSAY, want: [["Best coaches in Club Contest", 130], ["Which coach bonus is best", 110]] },
  ...[[/./, "(?=.*\\b(?:lock\\w*|keep\\w*|behalten|ws|mbs?|ops?|li|setters?|zuspieler|liberos?|wing|middle|opposite|spikers?|blockers?|attackers?|angreifer)\\b)"], [/^$/, ""]].map(([names, more]) => ({ ask: new RegExp(`^(?=.*\\b${COACHW}\\b)(?=.*\\b${COACHT}\\b)${more}`), any: true, names,
    not: { test: (q) => COACHNO.test(q) || COACHB.test(q) || COACHN1.test(q) || COACHGET.test(q) || /\b(coach(es)?|trainer) (has|have|hat|haben)\b/.test(q) }, say: COACHSAY, want: [["Which coach bonus is best", 130], ["Best coaches in Club Contest", 110]] })),
  // "when should I switch my coach": welcher Coach zu welchem Team gehört
  { ask: /^(?=.*\b(coach(es)?|trainer)\b)(?=.*\b(switch\w*|chang\w*|swap\w*|replac\w*|wechs\w*|tausch\w*)\b)/, say: /^(coach(es)?|trainer|switch\w*|chang\w*|swap\w*|replac\w*|wechs\w*|tausch\w*|when|wann|another|other|andere\w*|new|neue\w*|always|immer|often|oft|different)$/, want: [["Best coaches in Club Contest", 110]] },
  // "which coach bonus is best", "what positional advantage should I keep", "is coach level 15 worth it", "can I play without a coach": gemessen (tools/wissen/coachboni.cjs). Womit er steigt und was das kostet, steht im Fund zu den Coaches
  { ask: COACHB, any: true, names: /./, say: COACHSAY,
    // "what does the bonus of Coach Ukai do" meint das, was er selbst kann
    not: { test: (q) => COACHGET.test(q) || (COACHN1.test(q) && /\b(do|does|macht|bewirk\w*|effects?|effekte?|work\w*|shorten\w*|debuffs?|skills?)\b/.test(q)) },
    want: [["Which coach bonus is best", 130], ["Checked rule: How do I get and level coaches", 60], ["Best coaches in Club Contest", 40]] },
  { ask: /^(?=.*\b(coach(es)?|trainer)\b)(?=.*\b(levels?|leveln|lvl|leveling|max\w*|upgrad\w*|rais\w*|without|ohne|no|kein\w*)\b)(?=.*\b(matters?|important|wichtig\w*|worth|lohn\w*|should|soll\w*|bring\w*|gives?|gibt|do|does|play|spielen|without|ohne|no|kein\w*|15|much|viel)\b)/, not: /\b(get|bekomm\w*|how (do|can|to)|cost\w*|kost\w*|exp|records?|box(es)?|which|welche\w*|unlock\w*)\b/, say: COACHSAY, want: [["Which coach bonus is best", 120], ["Checked rule: How do I get and level coaches", 110]] },
  // "how do I raise my bond stars"
  { ask: /^(?=.*\b(deployment )?(bonds?|bindung\w*)\b)(?=.*\b(levels?|leveln|lvl|stars?|stufen?|sterne?)\b)/, not: /\b(collection\w*|sammel\w*|memor\w*|which|welche\w*)\b/, say: BONDSAY, want: [["Checked rule: How do I raise the level of a deployment bond", 185], ["How bonds work", 180], ["What do bond stars bring", 140]] },
  // "do bond stars matter", "bond level 3 vs 5": gemessen. Steht nach der Zeile darüber, die letzte passende gilt
  { ask: /^(?=.*\b(deployment )?(bonds?|bindung\w*)\b)(?=.*\b(levels?|lvl|stars?|stufen?|sterne?)\b)(?=.*\b(matters?|important|wichtig|worth|lohn\w*|bring\w*|gives?|gibt|do|does|much|viel|difference|unterschied|vs|or|oder|than|statt|instead|enough|genug|[1-5])\b)/, not: /\b(collection\w*|sammel\w*|memor\w*|which|welche\w*|rais\w*|how (do|can|to)|wie|get|bekomm\w*|unlock\w*)\b/, say: BONDSAY, want: [["What do bond stars bring", 170], ["How bonds work", 150], ["Checked rule: How do I raise the level of a deployment bond", 100]] },
  // "which bond should I level first": Die Stufen bringen sehr wenig, das ist die Antwort
  { ask: /^(?=.*\b(bonds?|bindung\w*)\b)(?=.*\b(level\w*|lvl|upgrad\w*|stars?|stufen?|sterne?|hochzieh\w*)\b)(?=.*\b(which|welche\w*|first|zuerst|priorit\w*)\b)/, not: /\b(collection\w*|sammel\w*|memor\w*)\b/, want: [["What do bond stars bring", 200], ["Checked rule: How do I raise the level of a deployment bond", 150], ["How bonds work", 140]] },
  // "why is my bond only level 1", "how is the bond level calculated", "what level do bonds have": woher die Stufe kommt
  { ask: /^(?=.*\b(deployment )?(bonds?|bindung\w*)\b)(?=.*\b(levels?|lvl|stars?|stufen?|sterne?)\b)(?=.*\b(why|warum|wieso|only|nur|low|lowest|calculat\w*|berechn\w*|determin\w*|what level|welche stufe|depends?)\b)/, not: /\b(collection\w*|sammel\w*|memor\w*|matters?|important|wichtig|worth|lohn\w*)\b/, say: BONDSAY, want: [["Checked rule: How do I raise the level of a deployment bond", 190]] },
  // "I have 20 SP tickets, should I pull now or wait": was kommt und was sich lohnt
  { ask: /^(?=.*\btickets?\b)(?=.*\b(pull\w*|summon\w*|zieh\w*|use|spend|benutz\w*|nutz\w*)\b)(?=.*\b(wait|warten?|sav(e|ing)|keep|spar\w*|aufheben|behalten)\b)/, not: /\b(memor\w*|expir\w*|verfall\w*|how many|wie viele)\b/, say: { test: (t) => BUYW.test(t) || /^(\d+|sps?|urs?|tickets?|use|spend|benutz\w*|nutz\w*|keep|aufheben|behalten|or|oder|have|got|habe?|if|better|besser|should|soll\w*)$/.test(t) }, want: [["Upcoming SP cards in Global", 110], ["Checked rule: Which ticket is for which banner", 60]] },
  // "best libero for beginners", "welcher Zuspieler für Anfänger": die Rangliste der Position, sie nennt jede Seltenheit
  ...[["liberos?", "liberos"], ["setters?|zuspieler", "setters"], ["middle blockers?|middles?|mittelblocker", "middle blockers"], ["wing spikers?|outside hitters?|aussenangreifer", "wing spikers"], ["opposite hitters?|opposites?|diagonal\\w*", "opposite hitters"]].map(([w, t]) => (
    { ask: new RegExp(`^(?=.*\\b(?:${w})\\b)(?=.*\\b(?:beginners?|new (?:players?|accounts?)|f2p|free to play|anfanger\\w*|einsteiger\\w*)\\b)`), not: /\b(memor\w*|potentials?|does|do|macht|how many|wie viele)\b/, say: new RegExp(`^(?:${w}|wing|outside|opposite|middle|hitters?|spikers?|blockers?|beginners?|new|accounts?|f2p|free|anfanger\\w*|einsteiger\\w*|good|gut\\w*|get|use|early|start\\w*)$`), want: [[`CC ranking: best ${t}`, 110], [`Peak ranking: best ${t}`, 108], ["CC ranking by rarity", 60]] })),
  // "how do I get into the top 100 in peak", "why did I lose points after a win"
  { ask: /^(?=.*\b(peak|pvp|arena)\b)(?=.*\btop ?\d{2,}\b)/, not: /\b(teams?|cards?|karten?|players? used|meta)\b/, say: /^(top|\d+|get\w*|reach\w*|into|climb\w*|komm\w*|schaff\w*|erreich\w*|ranks?|ranked|ranking|rang\w*|season|saison|rewards?|belohnung\w*|leaderboards?|unter|die|be|points?|punkte?n?)$/, want: [["Peak Challenge rules", 110], ["Checked rule: What rewards does the Peak Challenge", 60]] },
  { ask: /^(?=.*\b(los(e|es|ing|t)|verlier\w*|verlor\w*|minus)\b)(?=.*\b(ratings?|points?|punkte?n?)\b)(?=.*\b(wins?|won|winning|sieg\w*|gewinn\w*|gewonnen|why|warum|wieso)\b)/, not: /\b(cc|club|contest)\b/, say: /^(why|warum|wieso|los(e|es|ing|t)|verlier\w*|verlor\w*|minus|ratings?|points?|punkte?n?|wins?|won|winning|sieg\w*|gewinn\w*|gewonnen|after|nach|even|though|obwohl|trotz|match(es)?|games?|less|weniger|peak)$/, want: [["Peak Challenge rules", 110]] },
  { ask: /^(?=.*\bpeak\b)(?=.*\b(points?|punkte?n?)\b)/, say: /^(points?|punkte?n?|systems?|season|saison)$/, want: [["Peak Challenge rules", 60], ["Checked rule: What does the team rating do in a Peak match", 45], ["Checked rule: What rewards does the Peak Challenge give", 44]] },
  // "can I play with friends", "gegen Freunde spielen"
  { ask: /^(?=.*\b(friends?|freunde?n?)\b)(?=.*\b(play\w*|spiel\w*|fight\w*|battle\w*|duel\w*|match(es)?|games?|challeng\w*|together|zusammen)\b)/, say: /^(friends?|freunde?n?|play\w*|spiel\w*|fight\w*|battle\w*|duel\w*|match(es)?|games?|challeng\w*|together|zusammen|with|against|vs|versus|mit|gegen|online|friendly|irl|each|other|multiplayer|co-?op)$/, want: [["Checked rule: What do friends give", 120]] },
  // "what stats for a setter", "welche Werte für einen Libero": Sets und Hauptwerte je Position, danach was die Werte tun
  { ask: new RegExp(`^(?=.*\\b(?:stats?|substats?|main ?stats?|werte?n?|nebenwerte)\\b).*\\b${MEMPOS}\\b`), not: /\b(memor\w*|highest|hochste\w*|most|meiste\w*|buff\w*|rais\w*|boost\w*|team|teammates?|who|wer)\b/, say: new RegExp(`^(?:stats?|substats?|main|mainstats?|werte?n?|nebenwerte|${MEMPOS}|wing|outside|quick|middle|opposite|spikers?|hitters?|blockers?|important|wichtig\\w*|focus|good|gut\\w*|build\\w*|potentials?|get|look)$`), want: [["Best potentials in Club Contest and Peak", 110], ["Checked rule: What do Strength", 90]] },
  // "which skills work from the bench", "wer kann von der Bank buffen"
  { ask: /\b(from|von|off) (the |der )?(bench|bank)\b/, not: /\b(comes?|coming|kommt|kommen|sub\w*|\w*wechs\w*|bring\w*|start\w*|rall(y|ies))\b/, say: /^(from|von|off|bench|bank|skills?|resonan\w*|work\w*|wirk\w*|funktionier\w*|buff\w*|boost\w*|help\w*|helfen|hilft|support\w*|effects?|effekte?|some|nenn\w*|names?|tell|sag|zeig|show|character|active|aktiv|trigger\w*|still|noch|while|sitting|teams?)$/, team: true, want: [["List: which skills and resonances work from the bench", 160]] },
  // "where do I get the boost memories": so heißen die SSR-Memories im Laden des Match Streak
  { ask: /^(?=.*\bboost (?:memor(?:y|ies|ys)|erinnerung\w*)\b)(?=.*\b(where|how|get|buy|obtain|farm|wo|woher|wie|bekomm\w*|krieg\w*|kauf\w*)\b)/, say: /^(boost|memor(y|ies|ys)|erinnerung\w*|where|how|get|buy|obtain|farm|wo|woher|wie|bekomm\w*|krieg\w*|kauf\w*|all|alle|more|mehr|ssrs?|legendary|free)$/, want: [["Checked rule: Are SSR memories limited", 160], ["Checked rule: How does Match Streak", 60]] },
  // "good SSR supporters for CC", "beste Unterstützer": die gemessenen Helfer der Bestteams, dann die Rangliste je Seltenheit
  { ask: /\b(support(er|ers|s|ing|ive)?|unterstutz\w*|helfer|helpers?|buffers?)\b/, not: /\b(memor\w*|potentials?|coach\w*|discord|codes?|bench|bank|main attackers?|kofi|donat\w*|spend\w*|spons\w*)\b/, say: /^(support\w*|unterstutz\w*|helfer|helpers?|buffers?|sps?|urs?|ssrs?|srs?|f2p|budget|good|gut\w*|strong\w*|stark\w*|top|why|warum|teams?|use|get|play|build\w*|raise|level\w*|upgrad\w*|global|jp|japan)$/, team: true, want: [["Which cards of the best teams can I replace", 110], ["CC ranking by rarity", 80], ["List: team buffs: who raises Basic Stats", 40]] },
  // Zwei Positionen ("can a setter wear a libero memory"): die Regel dazu
  { ask: new RegExp(`^(?=.*\\b(?:mems?|memor(?:y|ies|ys)|erinnerung\\w*)\\b)(?=.*\\b(?:can|could|kann|konnen|darf|use|wear|put|works?|tragen|nutzen)\\b).*\\b${MEMPOS}\\b.*(?<!\\bor |\\boder |\\band |\\bund )\\b${MEMPOS}\\b`), say: MEMSAY, want: [["Checked rule: Can I put a memory on a player of another position", 300]] },
  ...[["(?<!quick |opposite )(?:attackers?|spikers?|hitters?|angreifer)|hauptangreifer|carry|carries|aussenangreifer|ws", "wing spikers"], ["middles?(?: blockers?)?|mittelblocker|mbs?|quick (?:attackers?|spikers?|hitters?|angreifer)", "middle blockers"], ["setters?|zuspieler", "setters"], ["opposites?|diagonal\\w*|ops?", "opposite"], ["liberos?|li", "liberos"]].flatMap(([w, name]) => {
    // Nach der besten gefragt: der Überblick zuerst. "all memories for setters", "which memories can a libero wear", "memories for middle blockers": die Liste zuerst
    const ask = new RegExp(`^(?=.*\\b(?:mems?|memor(?:y|ies|ys)|erinnerung\\w*)\\b).*\\b(?:${w})\\b`), list = `List: all memories for ${name}`, best = (q) => /\b(best|beste\w*|top|good|gute\w*|strong\w*|stark\w*|which|welche\w*|what|should|soll\w*)\b/.test(q) && !/\b(all|alle\w*|lists?|liste\w*|can|kann|konnen)\b/.test(q);
    return [{ ask, not: { test: (q) => !best(q) }, say: MEMSAY, want: [["Best memories in Club Contest", 160], [list, 60]] }, { ask, not: { test: best }, say: MEMSAY, want: [[list, 160], ["Best memories in Club Contest", 60]] }];
  }),
  { ask: /^(?=.*\b(mems?|memor(y|ies|ys)|erinnerung\w*)\b)(?=.*\b(first|zuerst)\b).*\b(level\w*|upgrad\w*|invest\w*|raise|aufwert\w*|hochzieh\w*)\b/, not: /\b(or|oder|before|vor)\b/, say: /^(mems?|memor(y|ies|ys)|erinnerung\w*|first|zuerst|level\w*|upgrad\w*|invest\w*|raise|aufwert\w*|hochzieh\w*|sps?|urs?|ssrs?|srs?|legendary)$/, want: [["Best memories in Club Contest", 90], ["What should I upgrade first", 80]] },
  { ask: /^(?=.*\b(mems?|memor(y|ies|ys)|erinnerung\w*)\b)(?=.*\b(best|beste\w*|top|good|gute\w*|strongest|starkste\w*|which|welche\w*)\b).*\b(sps?|urs?|ssrs?|srs?|legendary|legendare?\w*|epic|f2p)\b/, not: /\b(all|alle\w*|lists?|liste\w*|can|kann|konnen)\b/, say: MEMSAY, want: [["Best memories in Club Contest", 160]] },
  { ask: /^(?=.*\b(get|bekomm\w*|krieg\w*|rewards?|belohnung\w*|gifts?|geschenke?|free|gratis)\b)(?=.*\b(new|neu\w*|starter|beginner\w*|anfanger\w*) (players?|accounts?|konto|spieler\w*)\b)/, not: /\b(which|welche\w*|best|beste\w*|codes?|should|soll\w*|peak|cc|club|contest|servers?)\b|\b(get(ting)?|unlock\w*|obtain\w*|recruit\w*|bekomm\w*|krieg\w*) (\S+ )?(new|neu\w*) (players?|spieler\w*)\b(?! (rewards?|gifts?|bonus\w*|packs?|login|starter|belohnung\w*|geschenke?)\b)/, say: /^(get|bekomm\w*|krieg\w*|rewards?|belohnung\w*|gifts?|geschenke?|free|gratis|new|neu\w*|starter|beginners?|anfanger\w*|accounts?|konto|spieler\w*|players?|packs?|login|days?|tage?|start\w*|bonus\w*|items?|tickets?|diamonds?|diamanten|sps?|urs?|ssrs?|stuff|things|sachen|alles|everything|events?|zum|beim|als|m)$/, want: [["Checked rule: What does a new account", 90]] },
  // "best cards for beginners", "which SSR should I pick as a new player", "SSR selection pack": die besten je Seltenheit
  { ask: /^(?=.*\b(cards?|karten?|characters?|charakter\w*|units?|ssrs?|srs?|urs?|(should|soll\w*)\b.*\b(get|pick|use|buy|build|nehmen|holen))\b)(?=.*\b(new players?|beginners?|starters?|anfanger\w*|einsteiger\w*|neue\w* spieler)\b)|\bssrs?\b.*\bselect(ion|or)\b/, not: { test: (q) => DEFQ.test(q) || /^(?!.*\b(should|soll\w*)\b).*\bget\b|\b(rewards?|teams?|lineup\w*|memor\w*|potentials?|court|feld|position\w*|level\w*|how|wie|when|wann|coach\w*|bonds?|tickets?|codes?|diamonds?|diamanten|mean\w*|stands? for|bedeut\w*|heisst)\b/.test(q) }, say: /^(sps?|urs?|ssrs?|srs?|units?|get|buy|build|nehmen|holen|invest\w*|raise|train\w*|focus|new|neu\w*|beginners?|starters?|anfanger\w*|einsteiger\w*|select(ion|or)?|packs?|pakete?|box|good|gut\w*|strong\w*|stark\w*|top|here|hier|early|start\w*|f2p|who|wer|m|one|eine[nrs]?|fur|als|as|stands?|out|save|auswahl\w*|among|under|unter|global|jp)$/, want: [["CC ranking by rarity", 90], ["Peak ranking by rarity", 88], ["Checked rule: How do I start as a new player", 40]] },
  // "when does the club contest reset", "wann wechselt der Gegner im Club Contest": der Wochentag und die Uhrzeit
  { ask: /^(?=.*\b(when|wann|what time|um wie viel uhr|how long until|how long till|wie lange noch)\b)(?=.*\b(cc|club contest)\b)(?=.*\b(start\w*|begin\w*|reset\w*|chang\w*|end\w*|switch\w*|wechsel\w*|week|woche|new|neue\w*)\b)/, say: /^(time|uhr|start\w*|begin\w*|reset\w*|chang\w*|end\w*|switch\w*|wechsel\w*|week\w*|woche\w*|new|neue\w*|boss|opponents?|gegner\w*|schools?|schule|season|next|nachste\w*|server|europe|eu|berlin|german\w*|deutsch\w*|days?|tage?|club|contest|this|diese\w*|until|till|bis|long|lange|noch)$/, not: /\b(players?|cards?|characters?|spieler\w*|karten?|charakter\w*|teams?|line-?ups?)\b/, want: [["Club Contest opponent school of the week", 60], ["Checked rule: How often can I play each mode", 50]] },
  // "how to start", "where do I begin", "wie fange ich an", "I am new to this game": die ersten Schritte, nicht der Start des Clients oder eines Matches
  { ask: /\b(start(ed|ing|en)?|begin(ning)?|beginnen|fange?|anfang(en)?|anfange)\b|\b(i m|im|i am|ich bin|bin) (\S+ )?(new|neu\w*|beginner|anfanger\w*)\b|\bnew to\b|\b(as|als) (a |an |ein )?(new|neu\w*|beginner|anfanger\w*)\b/, not: /^(who|wer|which players?|welche spieler) (should|soll\w*|has to|have to|muss|mussen) (start|beginn\w*|anfang\w*)$|\b(when|wann|cc|club|contest|peak|get|bekomm\w*|krieg\w*|rewards?|belohnung\w*|happens?|passiert)\b|\bwas anfangen\b|\b(hiermit|damit)\b.*\banfangen\b/, say: /^(start(ed|ing|en)?|begin(ning)?|beginnen|fange?|an|anfang(en)?|anfange|new|neu\w*|beginners?|anfanger\w*|play\w*|spiel\w*|game|first|zuerst|steps?|just|gerade|installed|installiert|haikyuu?|haikyu|fly|high|hfh|need|help|hilfe|tips?|tipps?|m|womit|where|wo|best|way|am besten|besten)$/, want: [["Checked rule: How do I start as a new player", 90], ["Hub video: Beginner start guide", 50]] },
  // "best attacker", "who should be my main attacker", "wer ist der beste Angreifer": Hauptangreifer je Modus. Quick-Angreifer sind Mittelblocker
  { ask: /\bquick (attackers?|spikers?|hitters?|angreifer)\b/, not: /\b(against|vs|versus|gegen|counter\w*|kontern?|sets?|potentials?|memor\w*|coach\w*)\b/, say: ATTSAY, want: [["CC ranking: best middle blockers", 60], ["Peak ranking: best middle blockers", 58], ["Best main attackers", 50]] },
  { ask: new RegExp(`\\b${ATTACKER}\\b|\\b(?:who|wer)\\b.*\\b(?:most|highest|meisten?) (?:points?|scor\\w*|punkte?)\\b`), not: /\b(against|vs|versus|gegen|counter\w*|kontern?|sets?|potentials?|memor\w*|coach\w*|quick|opposite|wing|outside|middle)\b/, say: ATTSAY, want: [["Best main attackers", 60], ["CC ranking: best wing spikers", 50], ["Peak ranking: best wing spikers", 48]] },
  // "best SSR attacker": die Rangliste nennt jede Seltenheit dazu. "best attacker against block": dazu das Bestteam gegen diese Specialty. "attacker potentials against block" und "which setter for my spikers against block" fragen nach etwas anderem
  { ask: new RegExp(`^(?=.*\\b${ATTACKER}\\b)(?=.*\\b(?:urs?|ssrs?|srs?)\\b)`), not: /\b(against|vs|versus|gegen|quick|opposite|wing|outside|middle|memor\w*|potentials?|next|nachste\w*|comes?|coming|upcoming|banners?|when|wann|how|wie|r[2-6]|resonan[cz]\w*|skills?|ult\w*)\b/, say: new RegExp(`${ATTSAY.source}|^(?:sps?|urs?|ssrs?|srs?|f2p|budget|cheap|top|beginners?|level\\w*|upgrad\\w*|raise|train\\w*|get)$`), want: [["CC ranking: best wing spikers", 60], ["Peak ranking: best wing spikers", 58], ["CC ranking by rarity", 50]] },
  ...["Receive", "Power", "Quick", "Block"].map((o) => ({ ask: new RegExp(`^(?!.*\\bteams?\\b.*\\b${ATTACKER}\\b).*\\b${ATTACKER}\\b.*\\b(?:against|vs|versus|gegen) (?:(?:the|an?|this|current|den|die|das|einen?|aktuelle\\w*) ){0,2}${o.toLowerCase()}\\b`), not: /\bhow (much|many)\b|\bwie ?viele?\b|\b(why|warum|wieso|weshalb)\b|\bquick (attackers?|spikers?|hitters?|angreifer)\b/, say: ATTVS(o.toLowerCase()), team: true, want: [["Best main attackers", 60], [`Best CC team Global vs ${o}`, 50]] })),
  // "what is crit chance", "crit damage": was der Wert bedeutet. Wer ihn dem Team erhöht, steht in den Listen
  { ask: /\bcrit(ical)? (rate|chance|damage|dmg)\b/, not: /\b(who|which|wer|welche\w*|teams?|teammates?|raise\w*|increas\w*|boost\w*|erhoh\w*|cap\w*|max\w*|limit\w*|80|100)\b/, say: /^(crit(ical)?|krit\w*|rate|chance|damage|dmg|schaden|differen\w*|unterschied\w*|between|zwischen|means?|meaning|bedeut\w*|stats?|value|wert|or|oder|vs|and|und|high|low|hit|hits|perfect)$/, want: [["Checked rule: What do Strength, Awareness", 60]] },
  // "what does Status EnH. do", "power vibe or power rise", "which potential sets are there": alle Sets nebeneinander
  { ask: SETN, say: SETSAY, want: [["Potential sets: what each set", 60]] },
  { ask: /^(?=.*\b(potentials?|potentiale?n?|potis?|pots|[24][ -]?(pc|pieces?|teile?r?))\b)(?=.*\b(sets?|effects?|effekte?|bonus\w*|boni)\b)(?=.*\b(effects?|effekte?|bonus\w*|boni|do|does|macht|machen|bring\w*|gives?|geben|gibt|lists?|liste|all|alle|explain\w*|erklar\w*|there|exist\w*|names?)\b)/, not: /\b(best|beste\w*|better|besser|main|substats?|nebenwerte|2 ?\+ ?2|three|drei)\b/, say: SETSAY, want: [["Potential sets: what each set", 60]] },
  // "soll ich Diamanten kaufen": Echtgeld, nicht die Läden im Spiel. "what should I buy with diamonds" fragt nach den Läden
  { ask: /\b(buy(ing)?|purchas(e|ing)|top ?up|recharg\w*)\b (\S+ ){0,2}(diamonds?|dias?)\b|\bdiamant(en)? (\S+ ){0,1}(kaufen|kauf|aufladen)\b|\b(kaufe?|kaufen) (\S+ ){0,2}diamanten\b/, not: /\b(with|using|for|mit|fur|von)\b (\S+ ){0,2}(diamonds?|diamanten)\b|\b(stamina|ausdauer|energy|energie|exp|gold|tickets?|packs?|pakete?)\b/, want: [["Real-money packs", 40]] },
  // "what should I buy first": Läden und Pakete, kein Banner. Ein "pass" ist im Volleyball auch die Annahme ("who has the best pass"). "which SP should I buy" bleibt eine Frage nach der Karte
  { ask: /\b(packs?|pakete?|bundles?|pass(es)?)\b.*\b(buy\w*|kauf\w*|first|zuerst|worth|lohn\w*|best\w*)\b|\b(buy\w*|kauf\w*|worth|lohn\w*|best\w*)\b.*\b(packs?|pakete?|bundles?|pass(es)?)\b/, not: /\b(who|whom|whose|wer|wen|wem|players?|spieler\w*|cards?|karten?|characters?|charakter\w*|setters?|liberos?|teams?|receiv\w*|(?<!\b(?:buy|get|kaufen) )first pass(?! or\b)|volleyball(?! (?:pass(?:es)?|packs?|pakete?|bundles?)\b))\b/,
    say: /^(packs?|pakete?|bundles?|pass(es)?|battle|monthly|premium|season|weekly|volleyball|themed|buy\w*|kauf\w*|first|zuerst|worth|lohn\w*|money|geld|real|echt\w*|shops?)$/, want: [["Real-money packs", 96], ["Checked rule: Which shops are there", 60]] },
  { ask: /\b(buy\w*|purchas\w*|kauf\w*)\b/, not: /\b(who|whom|wen|wer|packs?|pakete?|bundles?|pass(es)?)\b/, say: /^(buy\w*|purchas\w*|kauf\w*|first|zuerst|worth|lohn\w*|money|geld|shops?|stores?|laden|items?|sachen|dinge)$/, want: [["Checked rule: Which shops are there", 120], ["Real-money packs", 92]] },
  // Der Battle Pass heißt im Spiel Volleyball Pass: was drin ist und ob er sich lohnt. "when does the battle pass end": das Event mit seinen Terminen
  { ask: /\b(battle|volleyball) ?pass(es)?\b|\bpremium pass\b/, not: /\bmonthly\b|\b(which|welche\w*) (\S+ )?pass|\b(events?|themed)\b/, want: [["Checked rule: What is in the Volleyball Pass", 110], ["Real-money packs", 90]] },
  { ask: /^(?=.*\b(when|wann|how long|wie lange|until|bis|ends?|endet|starts?|startet|next|nachste\w*|events?|themed)\b)(?=.*\b(battle|volleyball|season) ?pass(es)?\b)/, not: /\b(worth|lohn\w*|buy|kauf\w*|cost|kost\w*|rewards?|belohnung\w*|contents?|inhalt\w*|includ\w*|contain\w*|enthalt\w*|drin|(what|was) (s |is |ist )?(in|im)|gives?|gibt|levels?|stufen?)\b/, want: [["Global event: Themed Season", 200]] },
  // "max level of an SP", "Ab welchem Level bekommt man 6 Sterne": „max“ und „level“ stehen in vielen Einträgen
  { ask: /\b(max\w*|highest|hochst\w*|caps?|limits?)\b.*\b(levels?|stufen?|stars?|sterne?n?)\b|\b(levels?|stars?|sterne?n?) (caps?|limits?|grenzen?)\b|\bhow (high|far)\b.*\blevel\b|\bwie (hoch|weit)\b.*\b(leveln?|level|hochzieh\w*|aufwert\w*)\b|\blevels?\b.*\b(6|six|sechs) (stars?|sterne?n?)\b/, not: /\b(skills?|coach\w*|clubs?(?! contest)|cheers?|exp|cost\w*|kost\w*|gold|much|viele?|many)\b/,
    say: /^(max\w*|highest|hochst\w*|high|far|hoch|weit|levels?|leveln|stufen?|caps?|limits?|grenzen?|stars?|sterne?n?|cards?|karten?|players?|spieler\w*|characters?|charakter\w*|potentials?|memor\w*|account|konto|reach|erreich\w*|raise|sps?|urs?|ssrs?|srs?|\d|six|sechs|ab|welche\w*|bekomm\w*)$/, want: [["Checked rule: How high can I level", 60]] },
  // "how much does it cost to upgrade my memory tier", "how many copies for memory tier 5"
  { ask: /^(?=.*\bmemor\w*\b)(?=.*\b(tiers?|stufen? [1-5](?! (?:auf|bis|zu) (?:stufe )?(?:[6-9]|\d\d)))\b)(?=.*\b(costs?|kost\w*|gold|cop(y|ies)|kopien?|dupes?|duplicates?|need\w*|brauch\w*|upgrad\w*|rais\w*|increas\w*|up|erhoh\w*|aufwert\w*)\b)/, not: /\b([sbcdef] tiers?|a tiers? (?:mems?|memor\w*)|best|beste\w*|better|besser|which|welche\w*|lists?|vs|versus|or|oder|worth|lohn\w*|first|zuerst|sets?)\b/, want: [["Checked rule: How do I raise the tier of a memory", 60]] },
  // "memory level cost", "how much gold to level memories": was das Hochziehen kostet, nicht welche Werte zwischen zwei Durchbrüchen zählen
  ...[["memor\\w*|erinnerung\\w*", "Checked rule: What does it cost to level a memory", "|stufen? [1-5](?! (?:auf|bis|zu) (?:stufe )?(?:[6-9]|\\d\\d))"], ["potentials?|potentiale?|potis?", "Checked rule: What does it cost to level a potential", ""]].map(([w, t, tier]) => (
    { ask: new RegExp(`^(?=.*\\b(?:${w})\\b)(?=.*\\b(?:level\\w*|upgrad\\w*|stufen?|aufwert\\w*|hochzieh\\w*|max\\w*)\\b)(?=.*\\b(?:costs?|kost\\w*|expensive|teuer|price|preis|(?:how much|wie ?viel) (?:gold|exp|essen[cz]e?)|(?:gold|exp|essen[cz]e?) (?:needed|required|cost))\\b)`),
      not: new RegExp(`\\b(?:tiers?${tier}|dupes?|duplicates?|cop(?:y|ies)|kopien?|diamonds?|diamanten|pulls?|banners?|tickets?|worth|lohn\\w*|first|zuerst)\\b`), want: [[t, 60]] })),
  { ask: new RegExp(`\\bresonan[cz]\\w*[ -]?(?:swap|tausch)|\\b${MOVEW}\\b.*\\b${LEVELW}\\b|\\b${LEVELW}\\b.*\\b${MOVEW}\\b|\\b(?:resonan[cz]\\w*|sp|ur|ssr)[ -]?volleyb`), not: /\b(out|in for|raus|rein|bench|bank|court|feld|rall(y|ies)|sub\w*|liberos?)\b/, any: true, want: [["Resonance Swap event", 90]] },
  { ask: new RegExp(`\\b(?:how many|number of|anzahl|wie viele?)\\b.*\\b(?:${CARDW}|memor\\w*|bonds?|bindung\\w*|coach(?:es)?|trainer|schools?|schulen)\\b`), not: /\b(i|ich|my|mein\w*|we|wir|can|kann\w*|need\w*|brauch\w*|should|soll\w*|us(e|ed)|teams?|line-?ups?|cop(y|ies)|kopien?|per|pro|court|feld|same|gleich\w*|max\w*|levels?|limit\w*|banners?|week|woche)\b/,
    say: /^(sps?|urs?|ssrs?|srs?|units?|memor\w*|erinnerung\w*|bonds?|bindung\w*|coach(es)?|trainer|schools?|schulen|versions?|different|verschieden\w*|unique|released?|erschien\w*|out|so|far|bisher|playable|spielbar\w*|number|anzahl)$/, want: [["How many cards are in the game", 60]] },
  { ask: new RegExp(`^(?=.*\\b(?:latest|newest|most recent|last|neueste\\w*|letzte\\w*|zuletzt)\\b)(?=.*\\b${CARDW}\\b)`), not: /\b(jp|japan|banners?|updates?|patch|version|memor\w*|coach\w*)\b/, say: /^(latest|newest|recent|last|neueste\w*|letzte\w*|zuletzt|most|sps?|urs?|units?|released?|erschien\w*|came|out|added)$/, want: [["Upcoming SP cards in Global", 60], ["List: all SP and UR cards in the order", 40]] },
  { ask: /\b(who|what|wer|was)( s| is| ist| comes| kommt)? (next|nachste\w*|als nachste\w*)\b/, not: /\b(cc|club|peak|boss|opponents?|gegner|week|woche|schools?|schule|jp|japan|events?|updates?|codes?)\b/, say: /^(nachste\w*|sps?|urs?|cards?|banners?)$/, want: [["Upcoming SP cards in Global", 60]] },
  { ask: /\bselect\b|^(?=.*\bbox\b)(?=.*\bsps?\b)/, not: { test: (q) => !/\b(which|what|welche\w*) sps?\b/.test(q) && /\b(which|welche\w*) (\S+ )?tickets?\b|\btickets?\b (\S+ ){0,2}(in|from|inside|out of|aus|im) (\S+ )?box\b|\b(where|wo|woher)\b.*\btickets?\b|\b(get|getting|obtain|earn|farm|bekomm\w*|krieg\w*) ((?!with|for|from|out|mit|fur|von|aus)\S+ ){0,3}tickets?\b/.test(q) }, say: /^(select|supreme|recruit|box|sps?|pulls?|zug|zuge|200|from|aus|der|die|one|tickets?|need\w*|brauch\w*|free|gratis)$/, want: [["Checked rule: Which SP should I pick", 60]] },
  { ask: /^(what|was) (is|s|ist|gibt es|gibt s) (new|neu|neues)\b/, say: /^(new|neu\w*|game|spiel|global|today|heute)$/, want: [["What's new", 60]] },
  { ask: /\b(sims?|simulators?)\b.*\b(game|in-?game|spiel|real\w*|echt\w*|actual\w*)\b|\b(game|in-?game|spiel|real\w*|echt\w*|actual\w*)\b.*\b(sims?|simulators?)\b/, not: /\b(ratings?|wertung|help|test\w*|private|server)\b/, say: /^(sims?|simulators?|in-?game|real\w*|echt\w*|actual\w*|scor\w*|points?|punkte?n?|results?|ergebnis\w*|differ\w*|unterschied\w*|anders|same|gleich\w*|higher|lower|hoher|niedriger|match(es)?|vs|versus|compar\w*|vergleich\w*|accura\w*|genau\w*|close|nah|hub|cc)$/, want: [["How accurate is the CC simulator?", 60]] },
  { ask: /^(?=.*\b(cc|club contest)\b)(?=.*\bpeak\b).*\b(differen\w*|unterschied\w*|unterscheid\w*|compar\w*|vergleich\w*|vs|versus|or|oder|important|wichtiger)\b/, say: /^(differen\w*|unterschied\w*|unterscheid\w*|compar\w*|vergleich\w*|vs|versus|between|zwischen|main|more|mehr|important|wichtiger|focus|mode|modes|modus)$/, want: [["Club Contest: how it works", 60], ["Peak Challenge rules", 58]] },
  { ask: /\b(get|reach|hit|climb|push|erreich\w*|komm\w*|schaff\w*|aufsteig\w*)\b.*\b(silver|platinum|platin|master|ace)( rank| rang)?$/, say: /^(reach|hit|climb|push|erreich\w*|schaff\w*|aufsteig\w*|silver|platinum|platin|master|ace|ranks?|rang|season|saison|fast\w*|schnell\w*)$/, want: [["Peak Challenge rules", 60], ["Hub video: Peak Challenge complete guide", 40]] },
  { ask: /^(?=.*\bpeak\b)(?=.*\b(los(e|es|ing|t)|loosing|verlier\w*|verlor\w*|win|wins|winning|gewinn\w*|improv\w*|verbesser\w*|better|besser|stuck|bad|weak|schlecht|schwach)\b)/, not: { test: (q) => /\b(points?|punkte?n?|cards?|karten?|vs|or|oder|best\w*|strongest|starkste\w*)\b/.test(q) || (/\bteams?\b/.test(q) && !/\b(los(e|es|ing|t)|loosing|verlier\w*|verlor\w*|stuck|bad|weak|schlecht|schwach)\b/.test(q)) }, team: true, say: /^(los(e|es|ing|t)|loosing|verlier\w*|verlor\w*|wins?|winning|gewinn\w*|improv\w*|verbesser\w*|stuck|bad|weak|schlecht|schwach|match(es)?|games?|fights?|so|always|keep|more|often|mehr|ofter|standig|dauernd|my|mein\w*|teams?|do|tun|help|hilfe|tips?|tipps?|attacks?|defen[sc]es?|abwehr|angriff)$/, want: [['How to use the page "Improve Peak team"', 60], ["Hub video: Peak Challenge complete guide", 50], ["Peak Challenge rules", 40]] },
  { ask: /^(?=.*\b(cc|club contest)\b)(?=.*\b(scor\w*|points?|punkte?n?)\b)/, say: /^(scor\w*|points?|punkte?n?|high|highest|max\w*|hochst\w*|count\w*|zahl\w*|berechn\w*|calculat\w*|explain\w*|erklar\w*|systems?)$/, want: [["Club Contest: how it works", 60]] },
  { ask: /^(?=.*\b(scor\w*|points?|punkte?n?)\b)(?=.*\b(low|niedrig\w*|bad|schlecht\w*|improv\w*|verbesser\w*|increas\w*|rais\w*|steiger\w*|erhoh\w*|higher|hoher\w*|more|mehr|better|besser)\b)/, not: /\b(peak|pvp|arena|tester|testers|sim\w*|discord)\b/, say: /^(scor\w*|points?|punkte?n?|low|niedrig\w*|bad|schlecht\w*|improv\w*|verbesser\w*|increas\w*|rais\w*|steiger\w*|erhoh\w*|higher|hoher\w*|more|mehr|so|always|boss|friends?|freunde?|bekomm\w*|krieg\w*)$/, want: [["Club Contest: how it works", 60], ['How to use the page "Team Coach (CC)"', 50]] },
  // Wirkt der Schulbonus, zählt er im Peak, bringt eine reine Schule etwas: erst wie Boni funktionieren. "Which school has the best bonus", "all school bonuses": alle nebeneinander
  { ask: SCHOOLB, not: /\b(ratings?|week|woche|opponent|gegner|boss|against|vs|gegen)\b/, team: true, want: [["All school bonuses at a glance", 80], ["How bonds work", 50]] },
  { ask: { test: (q) => SCHOOLB.test(q) && /\b(do|does|how|why|is|are|works?|matters?|counts?|worth|good|zahl\w*|funktionier\w*|wirk\w*|gilt|wichtig|lohn\w*|bringt)\b/.test(q) && !/\b(which|all|every|welche\w*|alle|best|beste\w*)\b/.test(q) }, not: /\b(ratings?|week|woche|opponent|gegner|boss|against|vs|gegen)\b/, team: true, want: [["How bonds work", 110]] },
  // "should I use UR tickets for SP Bokuto": Mit einer Ticket-Art und einer Karte gehört die Regel dazu, welches Ticket für welches Banner ist
  { ask: /\b(sps?|urs?|ssrs?|supreme|ultra) tickets?\b.*\b(for|on|fur|auf)\b/, not: /\b(how many|how much|wie viele?|where|wo|get|bekomm\w*)\b/, any: true, want: [["Checked rule: Which ticket is for which banner", 26]] },
  // "can I use SP tickets on the UR banner"
  // "do SP tickets expire", "kann ich Tickets für später aufheben", "does mail expire"
  { ask: /^(?=.*\b(tickets?|mails?|mailbox|inbox|postfach)\b)(?=.*\b(expir\w*|run out|verfall\w*|(laufen|lauft)\b.*\bab|ablaufen|forever|fur immer|(keep|save|aufheben|behalten|sparen|aufsparen)\b.*\b(later|spater|next|nachste\w*)|(later|spater|next|nachste\w*)\b.*\b(aufheben|behalten|sparen|aufsparen))\b)/, not: /\b(codes?|radiant|energy|energie|stamina|pass(es)?|friends?|freunde?|which|welche\w*|how many|wie viele?|should|soll\w*)\b/, want: [["Checked rule: Do tickets expire", 90], ["Checked rule: Which ticket is for which banner", 40]] },
  { ask: /\b(use|benutz\w*|nutz\w*|verwend\w*|work|gelten|gehen)\b.*\btickets?\b|\btickets?\b.*\b(use|benutz\w*|nutz\w*|verwend\w*|work|gelten|gehen)\b/, not: /\b(how many|how much|wie viele?|codes?|radiant|events?|skip\w*|gym|challenge|wars?|energy|swap)\b/, want: [["Checked rule: Which ticket is for which banner", 66], ["Banner odds, pity, cost", 60]] },
  { ask: /\b(spend\w*|ausgeb\w*|use|benutz\w*|nutz\w*|verwend\w*)\b.*\b(diamonds?|diamanten|gems)\b|\b(diamonds?|diamanten|gems)\b.*\b(spend\w*|ausgeb\w*)\b/, say: /^(spend\w*|ausgeb\w*|diamonds?|diamanten|gems|on|best|wisely|way|sinnvoll\w*|weise|klug|wofur)$/, want: [["Hub video: Complete F2P guide", 60], ["Upcoming SP cards in Global", 50], ["Checked rule: Which SP should I pick", 40]] },
  { ask: new RegExp(`^(?=.*\\b(?:both|beide\\w*|sowohl)\\b)(?=.*\\b${CARDW}\\b)`), say: /^(both|beide\w*|sowohl|modes?|modi|strong\w*|stark\w*|good|gut\w*|play\w*|spiel\w*)$/, want: [["CC ranking: best cards of all", 60], ["Peak ranking: best cards of all", 58]] },
  { ask: /\b(how many|how much|wie viele?)\b.*\b(pulls?|zuge|ziehungen)\b.*\bmemor\w*/, not: /\b(per|pro|month\w*|monat\w*|get|bekomm\w*)\b/, want: [["Banner odds, pity, cost", 60]] },
  // "what should I upgrade first", "potentials or memories first", "do levels matter", "how do I get stronger": gemessen mit tools/reso/verbessern.cjs
  { ask: new RegExp(`^(?=.*\\b(?:first|zuerst|before|vor|order|reihenfolge|priorit\\w*|(?:more|most) important|wichtiger|wichtigste\\w*|matters? (?:more|most))\\b).*\\b(?:${BUILDV}|${BUILDN})\\b|\\bprioriti[sz]\\w*|\\bpriorisier\\w*`), not: UPNOT,
    say: new RegExp(`^(?:${BUILDV}|${BUILDN}|before|order|reihenfolge|priori\\w*|wichtig\\w*|important|matters?|more|most|measured|up|cards?|karten?|players?|spieler\\w*|characters?|charakter\\w*|teams?|account|vor|than)$`), want: [["What should I upgrade first", 80], ["Resonance steps: is R2", 60]] },
  { ask: new RegExp(`^(?=.*\\b(?:matters?|important|wichtig|worth|lohn\\w*|bring\\w*|(?:should|soll\\w*)\\b.*\\b80)\\b)(?=.*\\b(?:${BUILDN}|level\\w*)\\b)`), not: /\b(ssrs?|srs?|urs?|sps?|sets?|which|welche\w*|best|beste\w*|bonds?|coach\w*|account|how many|wie viele?|rating|bekomm\w*|get|tiers?)\b/,
    say: new RegExp(`^(?:${BUILDN}|level\\w*|matters?|important|wichtig|worth|lohn\\w*|bring\\w*|\\d+|max|much|viel|cards?|karten?|players?|spieler\\w*|really|wirklich|all|alle)$`), want: [["What should I upgrade first", 70]] },
  { ask: /\b(how|wie|ways?|tipps?|tips?)\b.*\b(strong|stronger|starker\w*|stark|improv\w*|verbesser\w*|better|besser|upgrad\w*|aufwert\w*)\b/, say: /^(get|make|become|werd\w*|mach\w*|bekomm\w*|krieg\w*|tipps?|tips?|ways?|strong|stronger|starker\w*|stark|improv\w*|verbesser\w*|upgrad\w*|aufwert\w*|fast\w*|schnell\w*|teams?|account|cards?|karten?|players?|spieler)$/, team: true,
    want: [["What should I upgrade first", 80], ['How to use the page "Team Coach (CC)"', 60], ['How to use the page "Team Coach (Peak)"', 59]] },
  // "auto or manual", "does auto play well", "soll ich CC von Hand spielen": was es kostet, wenn das Spiel entscheidet, gemessen mit tools/reso/auto.cjs. "Auto-Clear" ist der Wochenlohn ohne Match
  { ask: /\bauto[ -]?clear\w*\b/, want: [["Checked rule: Which rewards does the Club Contest", 60]] },
  { ask: /\b(auto(-?play\w*|matic\w*|matisch\w*)?|manual\w*|manuell\w*|(by|von|per) hand|(selbst|selber) spiel\w*)\b/, say: /^(auto(-?play\w*|matic\w*|matisch\w*)?|manual\w*|manuell\w*|hand|per|selbst|selber|myself|play\w*|spiel\w*|by|match(es)?|games?|mode|modus|vs|versus|enough|genug|reicht|well|bad|schlecht\w*|gut|worse|schlechter|just|only|nur|always|leave|lass\w*|if|turn|switch|on|off|an|aus|enable|einschalt\w*|lose|verlier\w*|allowed|erlaubt|fine|ok|okay|let|may|decid\w*|entscheid\w*|measured)$/,
    want: [["Auto or by hand", 60], ["Checked rule: On auto", 50]] },
  { ask: /\b(skip\w*|uberspring\w*)\b.*\b(match(es)?|games?|animations?|spiele?)\b|\b(match(es)?|games?|animations?|spiele?)\b.*\b(skip\w*|uberspring\w*)\b/, not: /\b(ultimates?|ults?|day|tag|week|woche|event\w*)\b/, say: /^(skip\w*|uberspring\w*|match(es)?|games?|animations?|spiele?n?|button|knopf|unlock\w*|enable\w*|freischalt\w*|levels?|exercis\w*|practice|story|cutscenes?|fast\w*|schnell\w*|speed\w*|account|allowed|erlaubt|possible|moglich|if|before|lose|win|rewards?|always|dont|t)$/, want: [["Checked rule: At which account level does each mode open", 60]] },
  // "how do I build a team", "best formation", "what makes a good team", "how many setters do I need", "can I play without a setter", "who should start": wie Bestteams aufgebaut sind
  { ask: new RegExp(`\\b(?:build\\w*|make|making|creat\\w*|set ?up|put together|assembl\\w*|compos\\w*|structur\\w*|bau\\w*|aufbau\\w*|zusammenstell\\w*|stell\\w*|erstell\\w*)\\b.*\\b${TEAMN}\\b|\\b${TEAMN} (?:building|composition|structure|formation|aufbau\\w*|aufbauen|bauen|erstellen|zusammenstell\\w*)\\b|\\bteam(?:aufbau|zusammenstellung)\\w*\\b|\\bmakes? a (?:good|great|strong) ${TEAMN}\\b|\\b(?:should|does|soll\\w*|sieht)\\b.*\\b${TEAMN}\\b.*\\b(?:look|aus|aussehen)\\b`), team: true, not: /\b(stronger|starker\w*|better|besser\w*|improv\w*|verbesser\w*)\b/,
    say: new RegExp(`^(?:build\\w*|make|makes|making|creat\\w*|set|setup|up|put|assembl\\w*|compos\\w*|structur\\w*|formation|bau\\w*|aufbau\\w*|zusammen\\w*|stell\\w*|auf|erstell\\w*|${TEAMN}|teambuilding|teamaufbau|own|eigene\\w*|new|neu\\w*|strong|stark\\w*|great|gute\\w*|perfect|perfekt\\w*|right|richtig\\w*|look|like|aus|aussehen|sieht|guide|tipps?|tips?|help|hilfe|attack|defen[sc]e|angriff\\w*|abwehr\\w*|global|jp|beginners?|anfanger\\w*)$`), want: [["How to build a team", 90]] },
  { ask: /\b(formations?|(team|line-?up|player) (order|positions?)|teamformation)\b/, not: /\b(against|vs|versus|gegen)\b/, team: true, say: /^(formations?|teamformation|teams?|line-?ups?|players?|orders?|positions?|perfect|perfekt\w*|right|richtig\w*|ideal\w*|there|global|jp|change|wechseln|andern)$/, want: [["How to build a team", 90]] },
  { ask: /^(?=.*\b(how many|wie viele?)\b)(?=.*\b(setters?|zuspieler|(wing |outside |quick |power )?(spikers?|hitters?|attackers?)|middle blockers?|middles|blockers?|mittelblocker|opposites?|aussenangreifer|angreifer|ws|mbs?|ops?)\b)(?=.*\b(need|should|have|use|play|run|put|brauch\w*|soll\w*|haben|spielen?|nehmen|team|line-?up|lineup|aufstellung)\b)/, team: true, not: /\b(there|gibt|exist\w*)\b/,
    say: new RegExp(`^(?:setters?|zuspieler|wing|outside|quick|power|spikers?|hitters?|attackers?|middle|middles|blockers?|mittelblocker|opposites?|aussenangreifer|angreifer|ws|mbs?|ops?|need\\w*|should|have|has|use|play\\w*|run|put|brauch\\w*|soll\\w*|haben|spiel\\w*|nehmen|${TEAMN}|good|gute\\w*|strong\\w*|stark\\w*|best|beste\\w*|perfect|court|feld|field|on|same|time|once|gleichzeitig|start\\w*|bench|bank|line|up|at least|mindestens|minimum|global|jp|japan)$`), want: [["How to build a team", 90]] },
  { ask: /^(do|does|can|should|brauche?|braucht|kann|muss|soll\w*|is|ist|geht)\b.*\b(need|brauch\w*|without|ohne|have|haben|necessary|notig|required)\b.*\b(setters?|zuspieler|opposites?|diagonal\w*|middle blockers?|mittelblocker|wing spikers?|aussenangreifer|liberos?)\b/, team: true, say: /^(need|brauch\w*|without|ohne|have|haben|necessary|notig|required|setters?|zuspieler|opposites?|hitters?|diagonal\w*|middle|blockers?|mittelblocker|wing|spikers?|aussenangreifer|liberos?|real|echte\w*|play\w*|spiel\w*|win|gewinnen|teams?|line-?ups?|at|all|uberhaupt|start\w*)$/, want: [["How to build a team", 90]] },
  { ask: /\b(who|wer|which|welche\w*|what|where|wo|wohin)\b.*\b(positions?|spots?|platze?|put|place|stell\w*)\b|\b(who|wer|(which|what|welche\w*) (players?|cards?|characters?|spieler\w*|karten?|six|sechs))\b.*\bstart(s|en|er|ers|ing)?\b/, say: /^(start(s|en|er|ers|ing)?|positions?|spots?|platze?|put|place|stell\w*|players?|spieler\w*|cards?|karten?|characters?|everyone|jeden|six|sechs|sieben|seven|line-?up|play\w*|spiel\w*|go(es)?|hin|bench|bank|strongest|starkste\w*|main|attackers?|spikers?|hitters?|setters?|blockers?|angreifer|zuspieler|on|the|court|feld)$/, want: [["How to build a team", 60], ["Checked rule: How does the rotation work", 50]] },
  // "what if I pull the same character twice", "two copies of the same card": Kopien heben die Skill-Stufe. "can I get the same SP again" fragt nach der Wiederkehr
  { ask: /\b(pulled|got|gezogen|bekommen|(if|when|wenn|falls) (i|we|you|ich|man) (pull|get|draw|zieh\w*|bekomm\w*))\b.*\b(same|gleiche\w*|selbe\w*|denselben|dieselbe)\b.*\b(twice|again|two times|doppelt|zweimal|nochmal)\b|\b(cop(y|ies)|duplicates?|dupes?|doubles|kopien?)\b.*\b(same|gleiche\w*|selbe\w*|desselben)\b/,
    say: /^(pull|pulled|got|get|draw|gezogen|zieh\w*|bekomm\w*|same|gleiche\w*|selbe\w*|denselben|dieselbe|desselben|players?|characters?|sps?|urs?|ssrs?|srs?|units?|spieler\w*|charakter\w*|twice|again|two|2|three|3|zwei|drei|times?|doppelt\w*|zweimal|nochmal|cop(y|ies)|duplicates?|dupes?|doubles|kopien?|happens?|passiert|if|falls|now|jetzt|stack|extra|another|second|zweite\w*|was|what|macht|vom)$/, want: [["Checked rule: How many copies", 90]] },
  // "can I use two cards of the same player", "the same character twice in my team"
  { ask: /^(?=.*\b(teams?|line-?ups?|squads?|aufstell\w*|use|using|play|put|run|field|feld|court|spiel(en)?|nutzen|benutzen|einsetzen|together|zusammen|gleichzeitig)\b)(.*\b(two|2|both|zwei|beide\w*|multiple|several|mehrere)\b.*\b(versions?|cards?|fassung\w*|versionen|karten|of)\b.*\b(same|gleiche\w*|selbe\w*|desselben|one)\b.*\b(players?|characters?|spieler\w*|charakter\w*|units?)\b|.*\b(same|gleiche\w*|selbe\w*|denselben|dieselbe) (players?|characters?|cards?|karten?|spieler\w*|charakter\w*|units?)\b.*\b(twice|two times|doppelt|zweimal|2x)\b)/, team: true,
    say: /^(same|gleiche\w*|selbe\w*|denselben|dieselbe|desselben|vom|two|2|2x|both|zwei|beide\w*|multiple|several|mehrere|one|single|different|verschieden\w*|versions?|fassung\w*|versionen|players?|characters?|units?|spieler\w*|charakter\w*|twice|times?|doppelt|zweimal|teams?|line-?ups?|squads?|aufstell\w*|play|put|place|run|field|feld|court|spielen|nutzen|benutzen|einsetzen|once|gleichzeitig|time|allowed|erlaubt|possible|moglich|geht|match|not|nicht|t)$/, want: [["Checked rule: Can I put two cards of the same character", 90]] },
  { ask: /\b(starting|start) ?(six|6|line-?up|team|five|formation)\b|\bstart(aufstellung|sechs|team)\b/, say: /^(starting|start|six|6|line-?up|teams?|five|formation|startaufstellung|startsechs|startteam|good|gut\w*|strong\w*|perfect|ideal|build|make|look|like|aussehen|sieht|aus)$/, want: [["How to build a team", 90]] },
  { ask: /^(?=.*\bpositions?\b)(?=.*\b(most|important|importance|wichtig\w*|meisten?|matters?|focus|carry|carries)\b)/, say: /^(positions?|most|important|importance|wichtig\w*|meisten?|points?|punkte?n?|scor\w*|macht|makes?|gets?|matters?|focus|carry|carries|damage|schaden|team|win\w*)$/, want: [["How to build a team", 90], ["Best main attackers", 60]] },
  // "how many SP do I need", "wie viele SP brauche ich für ein gutes Team". "how many SP tickets", "how many copies" fragen nach etwas anderem
  { ask: /^(?=.*\b(how many|wie viele?)\b)(?=.*\b(sps?|urs?)\b)(?=.*\b(need|should|have|brauch\w*|soll\w*|haben|teams?|necessary|notig)\b)/, team: true,
    say: new RegExp(`^(?:sps?|urs?|cards?|karten?|players?|spieler\\w*|need\\w*|should|have|has|brauch\\w*|soll\\w*|haben|necessary|notig|required|${TEAMN}|good|gute\\w*|strong\\w*|stark\\w*|great|competitive|win|gewinn\\w*|play\\w*|spiel\\w*|use\\w*|run|full|voll\\w*|bench|bank|at least|least|mindestens|minimum|start\\w*|line|up|build|bauen|clear|beat|boss|high|hoh\\w*|scores?|global|jp|japan)$`), want: [["How to build a team", 90], ["Which cards of the best teams", 50]] },
  // "how does pity work", "does pity carry over", "is there a 50/50" (der Schrägstrich ist hier schon ein Leerzeichen)
  // "was kostet ein Zug", "wie viele Diamanten kostet ein Pull": der Preis, nicht woher es Diamanten gibt
  { ask: /^(?=.*\b(costs?|kostet|kosten|prices?|preis\w*|teuer|expensive|cheap\w*)\b)(?=.*\b(pulls?|zug|zuge|zieh\w*|summons?)\b)/, not: /\b(per|pro) (day|tag|week|woche|month|monat)\b/,
    say: /^(costs?|kostet|kosten|prices?|preis\w*|teuer|expensive|cheap\w*|pulls?|zug|zuge|zieh\w*|summons?|diamonds?|diamanten|dias?|gems?|tickets?|single|einzel\w*|one|1|10|ten|zehn\w*|multi|banners?|sps?|urs?|ssrs?|memor\w*|servers?|game|spiel|ein\w*|now|gerade)$/, want: [["Banner odds, pity, cost", 64]] },
  // "next banner in japan", "wer kommt als nächstes in Japan": die Termine dort
  { ask: /^(?=.*\b(jp|japan\w*)\b)(?=.*\b(banners?|next|upcoming|coming|comes?|nachste\w*|kommt|kommen\w*|kommende\w*|new|neu\w*|running|lauft|current\w*|aktuell\w*)\b)/, not: /\b(pity|odds|rates?|chances?|chancen?|costs?|kostet|kosten|events?|codes?|memor\w*|coach\w*|ssrs?|srs?|updates?|changes?|global|worth|best|beste\w*|free|gratis|rewards?|diamonds?|diamanten|tickets?|pulls?|zug|zuge)\b/,
    say: /^(banners?|next|upcoming|coming|comes?|nachste\w*|als|kommt|kommen\w*|kommende\w*|new|neu\w*|running|run|lauft|laufen|laufend\w*|current\w*|aktuell\w*|now|jetzt|gerade|sps?|urs?|cards?|karten?|players?|spieler\w*|characters?|charakter\w*|servers?|after|nach|schedule|dates?|termine?|list|liste|there|it|out|raus)$/, want: [["Banners in Japan", 80]] },
  { ask: /\bpity\b|\b50[ -]?50\b/, not: /\b(calculat\w*|rechner|simulat\w*|track\w*|page|seite|video)\b/, say: /^(pity|50(-50)?|50\/50|hard|soft|system|carr(y|ies)|over|reset\w*|stay\w*|keeps?|bleibt|behalt\w*|verfall\w*|lose|lost|weg|counts?|zahl\w*|uber\w*|guarante\w*|garant\w*|sps?|urs?|ssrs?|memor\w*|banners?|rates?|between|zwischen|next|nachste\w*|there|until|bis|pulls?|zuge|have|win|won|exist\w*|game|spiel|high|hoch|share[ds]?|geteilt|ends?|endet)$/, want: [["Banner odds, pity, cost", 60], ["Checked rule: Which ticket is for which banner", 50]] },
  // "when is the next SP", "wann kommt der nächste SP", "upcoming SP cards in Global": der Plan für Global mit dem, was sie bringen, dann alle Termine
  { ask: /^(?=.*\b(next|nachste\w*|new|neue\w*|upcoming|coming|future|kommende\w*|zukunftige\w*)\b)(?=.*\b(when|wann|upcoming|coming|future|kommende\w*|zukunftige\w*|global)\b)(?=.*\b(sps?|urs?|cards?|karten?|characters?|charakter\w*|players?|spieler\w*|banners?)\b)/, not: /\b(new|neu) (in|on|auf|fur|for) global\b|\b(jp|japan|cc|club|peak|opponents?|gegner|events?|updates?|codes?|select\w*|memor\w*|coach\w*|start\w*)\b/, say: /^(next|nachste\w*|new|neue\w*|upcoming|coming|future|kommende\w*|zukunftige\w*|sps?|urs?|cards?|karten?|characters?|charakter\w*|players?|spieler\w*|banners?|out|raus|releas\w*|erschein\w*|drop\w*|global|one|soon|bald)$/, want: [["Upcoming SP cards in Global", 60], ["List: all SP and UR cards in the order", 50]] },
  // "how do substitutions work", "how do I sub", "wie oft darf ich wechseln": die Regeln. Was nach dem Wechsel bleibt, steht in „Substitutions: which skill …“ (OVER)
  // "who should sit on the bench", "wer gehört auf die Bank": wer in den Bestteams von dort kommt, und wie ein Team aufgebaut ist
  { ask: /\b(who|which|what|wer|welche\w*|was|best|beste\w*|good)\b.*\b(bench|bank)\b/, not: /\b(from|off|von) (the |der )?(bench|bank)\b|\b(work\w*|wirk\w*|funktionier\w*|trigger\w*|skills?|resonan\w*|effects?|effekte?|how many|wie viele|cheer)\b/, say: SUBSAY, want: [["How to build a team", 90], ["When to substitute: who goes out", 80]] },
  // "who should I sub out first", "when should I substitute", "wer muss zuerst raus": der Wechselplan der Bestteams. Wie das Wechseln geht (nächste Zeile), steht bei "when" davor
  { ask: SUBASK, not: /\b(leav\w*|join\w*|quit\w*|verlass\w*) (\S+ )?clubs?\b|^(subs?|substitutions?|auswechs\w*|wechsel)$|^(?=.*\bstart\w*\b)(?!.*\b(sub\w*|out|raus|bench|bank)\b)|(?<!\b(from|off|von) (the |der )?)\b(bench|bank)\b|\b(liberos?|limits?|how many|wie viele|often|oft|allowed|erlaubt|manual\w*|work\w*|wirk\w*|funktionier\w*|trigger\w*|skills?|resonan\w*|happens?|passiert|stay|stays|bleib\w*|keep\w*|lose|weg|verlier\w*|stacks?|buffs?|effects?|effekte?|bonus|enter\w*|betr[ei]t\w*)\b|\bhow (do|does|to|can)\b|\bwie (geht|wechs\w*|kann)\b/, say: SUBSAY, want: [["When to substitute: who goes out", 85]] },
  { ask: /\b(how|wie|when|wann|can|kann|darf|may)\b.*\b(subs?|subbing|substitut\w*|wechs(eln?|le|el)|auswechs\w*)\b/, not: /\b(happens?|passiert)\b/, say: /^(subs?|subbing|substitut\w*|wechs(eln?|le|el)|auswechs\w*|aus|ein|players?|spieler\w*|someone|somebody|jemanden|match(es)?|spiel|during|wahrend|im|often|oft|times?|mal|allowed|erlaubt|per|pro|sets?|satz|left|ubrig|make|mach\w*|rall(y|ies)|ballwechsel|manual\w*|timing|max\w*|limits?|darf|have|do|plan\w*|there|gibt)$/, want: [["Checked rule: How do substitutions work", 90]] },
  // "current meta", "who is meta right now", "most used cards", "must have cards": die Übersicht über die stärksten Teams und die Karten darin, danach die Ranglisten
  { ask: /\bmeta\b|\b(most|commonly|haufig\w*|meist\w*) ?(used|popular|played|genutzt\w*|benutzt\w*|gespielt\w*)\b|\b(used|played|genutzt|benutzt|gespielt)( the)? (most|am meisten)\b|\bmust[ -]?haves?\b|\b(core|staple|essential|key) (cards?|players?|units?|characters?)\b|\b(everyone|everybody|people|alle|leute|others?|top players?)\b.*\b(play\w*|us(e|es|ing)|run(ning)?|spielen|nutzen|benutzen)\b/,
    not: /\b(tier ?-?list\w*|tiers?|ranking|rangliste|mean\w*|stands?|bedeut\w*|heisst|memor\w*|potentials?|pots?|coach\w*|bonds?|sets?|counter\w*|beats?|against|vs|gegen|report|bericht|history|over time|verlauf|codes?|events?|[1-9]|attack|angriff\w*|defen[cs]e|abwehr\w*|verteidigung\w*)\b|^(?!.*\bmeta\b).*\b(skills?|ults?|ultimates?|effects?|effekte?|positions?|positionen)\b/,
    say: new RegExp(`^(?:meta|most|commonly|haufig\\w*|meist\\w*|used?|popular|played|play\\w*|genutzt\\w*|benutz\\w*|gespielt\\w*|nutzen|must[ -]?haves?|must|core|staple|essential|key|cards?|karten?|players?|spieler\\w*|spielen|units?|characters?|charakter\\w*|everyone|everybody|people|alle|leute|others?|top|using|uses|run(?:ning)?|current\\w*|right|now|today|heute|aktuell\\w*|gerade|momentan\\w*|jetzt|latest|new|neue\\w*|this|season|cc|peak|club|contest|challenge|global|jp|japan|still|is|rate|list|liste|${TEAMN}|haikyuu?|fly|high|game|spiel)$`), want: [["The meta right now", 90], ["CC ranking: best cards of all positions", 50], ["Peak ranking: best cards of all positions", 48]] },
  // "best teams", "top 5 teams", "meta teams": mehrere Teams, also zuerst die Übersicht. "best team" (eins) bleibt beim Team gegen den Gegner dieser Woche
  { ask: /\b(best|top|strongest|meta|beste\w*|starkste\w*)\b.*\bteams\b|\bteams\b.*\b(best|strongest|top|meta|beste\w*|starkste\w*)\b/, team: true, not: TEAMS_NOT,
    say: TEAMS_SAY, want: [["The meta right now", 95]] },
  // … daneben das Video mit diesen Teams: "best cc teams japan" ist auch sein Titel
  { ask: /^(?=.*\b(best|beste\w*|top)\b)(?=.*\bteams\b)(?=.*\b(jp|japan)\b)(?!.*\b(peak|attack|angriff\w*|defen[cs]e|abwehr\w*|verteidigung\w*)\b)/, team: true, not: TEAMS_NOT, say: TEAMS_SAY, want: [["Hub video: Best CC teams Japan", 80]] },
  { ask: /^(?=.*\b(best|beste\w*|top)\b)(?=.*\bteams\b)(?=.*\bglobal\b)(?!.*\b(peak|attack|angriff\w*|defen[cs]e|abwehr\w*|verteidigung\w*)\b)/, team: true, not: TEAMS_NOT, say: TEAMS_SAY, want: [["Hub video: Best CC teams Global", 80]] },
  // "what is an SP", "what are UR cards", "was bedeutet SSR": die Seltenheiten
  { ask: new RegExp(`${DEFQ.source}|\\b(?:difference|unterschied)\\b.*\\b${RAR1}\\b.*\\b${RAR1}\\b`), say: /^(difference|between|unterschied|zwischen|whats|sps?|urs?|ssrs?|srs?|cards?|karten?|players?|spieler\w*|characters?|charakter\w*|rarit(y|ies)|seltenheit\w*|means?|meaning|stands?|bedeut\w*|heisst|steht|game|spiel|new|neu\w*|beginner|anfanger\w*|here|m)$/, want: [["Glossary: what the words", 90]] },
  // "abbreviations", "what does WS mean", "what is an ultimate", "was bedeutet ScF": das Wörterbuch. Wer mehr zu Resonanz, Bonds oder Ausdauer will, findet deren eigene Einträge
  { ask: /\b(glossary|dictionary|abbreviations?|acronyms?|terminology|vocabulary|slang|jargon|lexikon|worterbuch|abkurzung(en)?|begriffe?|fachworter)\b/, want: [["Glossary: what the words", 90]] },
  { ask: new RegExp(`^(?:what|whats|was|how|wie|explain|erklar\\w*)\\b.*\\b(?:${TERMS})(?: (?:skills?|effects?|cards?|karten?|players?))?$|^(?:what|whats|was)\\b.*\\b(?:${TERMS})\\b.*\\b(?:means?|meaning|stands? for|bedeut\\w*|heisst|steht)\\b|^(?:how|wie)\\b.*\\b(?:${TERMS})\\b.*\\b(?:works?|funktionier\\w*)\\b`),
    not: /\b(best|beste\w*|good|gute\w*|strong\w*|which|welche\w*|who|wer|teams?|against|vs|gegen)\b/,
    say: new RegExp(`^(?:whats|${TERMS}|skills?|effects?|cards?|karten?|players?|front|back|row|means?|meaning|stands?|bedeut\\w*|heisst|steht|works?|funktionier\\w*|game|spiel|name\\w*|behind|after|winter|sports?|break|school|festival|term|end|term-end|fireworks|after-school|blazing|beach|halloween|flag)$`), want: [["Glossary: what the words", 70]] },
  // "how do I raise resonance", "wie erhöhe ich die Resonanz": mit Kopien, nicht der Skill, der Resonanz im Namen trägt
  { ask: /\b(rais\w*|increas\w*|erhoh\w*|steiger\w*|upgrad\w*|level\w*|improv\w*|aufwert\w*|hochzieh\w*|bekomm\w*|get)\b.*\bresonan[cz]\w*\b|\bresonan[cz]\w*\b.*\b(rais\w*|increas\w*|erhoh\w*|steiger\w*|upgrad\w*|improv\w*|aufwert\w*|hochzieh\w*|bekomm\w*)\b/, say: /^(rais\w*|increas\w*|erhoh\w*|steiger\w*|upgrad\w*|level\w*|improv\w*|aufwert\w*|hochzieh\w*|bekomm\w*|resonan[cz]\w*|stufen?|cards?|karten?|players?|spieler\w*|characters?|fast\w*|schnell\w*|my|higher|hoher)$/, want: [["Checked rule: How many copies", 60], ["Checked rule: How are R1 to R6 counted", 50]] },
  // "how do I raise my team rating": was wie viel Wertung gibt
  { ask: /^(?=.*\b(ratings?|(be)?wertung(en)?)\b)(?=.*\b(rais\w*|increas\w*|higher|improv\w*|boost\w*|more|up|erhoh\w*|steiger\w*|verbesser\w*|mehr|hoher\w*|get|bekomm\w*)\b)/, team: true, not: /\b(site|seite|hub|page|different|anders|other|andere\w*|wrong|falsch\w*|discord|bot|channel|rate-?my-?team)\b/, say: /^(ratings?|(be)?wertung(en)?|teams?|my|player|spieler\w*|account|rais\w*|increas\w*|higher|improv\w*|boost\w*|more|up|erhoh\w*|steiger\w*|verbesser\w*|mehr|hoher\w*|get|bekomm\w*|make|mach\w*|fast\w*|quick\w*|schnell\w*|high|hohe\w*|\d+k?)$/, want: [["What gives how much rating", 90], ["Checked rule: What does the team r", 40]] },
  // "team rating vs score", "does rating matter": was die Wertung tut, nicht warum die Seite eine andere zeigt
  { ask: /\brating\b/, team: true, not: /\b(most|meisten?|gives?|gibt|site|seite|hub|page|different|anders|other|andere\w*|wrong|falsch\w*|cards?|karten?)\b/, say: /^(rating|teams?|vs|versus|or|oder|score|points?|punkte?n?|matters?|important|wichtig|difference|unterschied|do|does|help\w*|hilft|bring\w*|win|gewinn\w*|high|higher|hoch|hohe\w*|low|damage|stats?|cc|peak|zahlt|count\w*|egal)$/, want: [["Checked rule: What does the team rating do", 60], ["What gives how much rating", 40]] },
  // "how do I get SP", "wie bekomme ich mehr SSR": welcher Banner und welches Ticket
  { ask: /^(?=.*\b(how|where|wie|wo|woher)\b)(?=.*\b(get|obtain|unlock|pull|summon|bekomm\w*|krieg\w*|zieh\w*|her)\b)(?=.*\b(sps?|urs?|ssrs?|(new|more|neue\w*|mehr) (players?|spieler\w*|cards?|karten?|characters?|charakter\w*))\b)/, not: /\b(clubs?|tickets?|many|much|viele?|cop(y|ies)|kopien?|memor\w*|pulls|codes?)\b/, say: /^(get|obtain|unlock|pull|summon|bekomm\w*|krieg\w*|zieh\w*|her|sps?|urs?|ssrs?|cards?|karten?|players?|spieler\w*|characters?|charakter\w*|more|mehr|free|gratis|kostenlos\w*|fast\w*|schnell\w*|easy|new|neue\w*)$/, want: [["Checked rule: Which ticket is for which banner", 60], ["Banner odds, pity, cost", 40]] },
  // "how many players are in a team", "how many bench players", "how many liberos can I use"
  { ask: /\b(how many|wie viele?)\b.*\b(players?|spieler\w*|cards?|karten?|characters?|charakter\w*|starters?|starter|people|bench|bank\w*)\b/, team: true, say: /^(players?|spieler\w*|cards?|karten?|characters?|charakter\w*|starters?|people|bench|bank\w*|teams?|line-?ups?|squads?|aufstellung\w*|court|feld|field|on|bring|start\w*|play\w*|spiel\w*|have|hat|haben|match|gehoren|there)$/, not: /^(?!.*\b(teams?|line-?ups?|squads?|aufstellung|bench|bank\w*|court|feld|field|bring)\b)/, want: [["How to build a team", 90]] },
  { ask: /\b(how many|wie viele?)\b.*\bliberos?\b/, not: /\b(there|gibt|exist\w*|in the game|im spiel)\b/, team: true, say: /^(liberos?|need\w*|brauch\w*|use|have|haben|play\w*|spiel\w*|allowed|erlaubt|darf|teams?|line-?ups?|aufstellung\w*|court|feld|field|on|put|bring|match|same|time|once|gleichzeitig|bench|bank)$/, want: [["Checked rule: What does a libero do", 90]] },
  { ask: /^(how|wie|what|was|where|wo)\b.*\bliberos?\b.*\b(works?|do|does|plays?|spielt|macht|funktionier\w*|allowed|darf)\b/, say: /^(liberos?|works?|do|does|plays?|spielt|macht|funktionier\w*|allowed|darf|position|spot|court|feld|exactly|genau)$/, want: [["Checked rule: What does a libero do", 70]] },
  // "how to play peak", "how do I increase my rank", "how to play club contest"
  // "cc rotation": die Reihenfolge der Gegner, nicht die Drehung auf dem Feld
  { ask: /\b(cc|club contest|boss(es)?|opponents?|schools?|schedule|gegner|schulen?|weekly) rotation\b|\brotation of (the )?(cc|club contest|boss(es)?|opponents?|schools?)\b/, want: [["Club Contest opponent school", 90]] },
  // "cc meta tier list": die Ranglisten
  { ask: /^(?=.*\bpeak\b).*\bmeta\b.*\btier ?-?lists?\b/, say: /^(meta|tiers?|lists?|tier-?lists?|current|best|new|global|jp|japan|sps?|urs?)$/, want: [["Peak ranking: best cards of all positions", 62], ["Hub video: Peak meta tier list", 50]] },
  { ask: /^(?!.*\bpeak\b).*\bmeta\b.*\btier ?-?lists?\b/, say: /^(meta|tiers?|lists?|tier-?lists?|current|best|new|global|jp|japan|sps?|urs?)$/, want: [["CC ranking: best cards of all positions", 60], ["Peak ranking: best cards of all positions", 59]] },
  // "who serves first", "wer schlägt im CC zuerst auf"
  { ask: /^(?=.*\b(serves?|serving|aufschlag\w*)\b)(?=.*\b(first|zuerst|starts?|begins?|beginnt|anfang)\b)|^wer (hat )?aufschlag( im (cc|club contest|peak))?$/, say: /^(serves?|serving|aufschlag\w*|first|zuerst|starts?|begins?|beginnt|anfang|teams?|side|seite|match|spiel|game|sets?|satz|boss|opponent|gegner|player|spieler|always|immer)$/, team: true, want: [["Checked rule: How does the rotation work", 70]] },
  // "how does the serve work": die Suche hielt "serve" für den Server
  { ask: /^(how|wie)\b.*\b(serves?|serving|aufschlag\w*)\b.*\b(work\w*|funktionier\w*)\b/, not: /\bpeak\b/, say: /^(serves?|serving|aufschlag\w*|work\w*|funktionier\w*|skills?|match|game|spiel)$/, want: [["Checked rule: How does the rotation work", 90], ["List: which cards have a serve skill", 80]] },
  // "which positions are the front row": was die Wörter heißen, nicht wer dort heilt oder blockt
  { ask: /\b(front|back) row\b/, say: /^(front|back|rows?|positions?|spots?|mean\w*|numbers?|numbered|in|a|player|players|stand)$/, not: /\b(best|good|who|cards?|skills?)\b/, want: [["Checked rule: How does the rotation work", 70]] },
  // "auf wen geht der Aufschlag im CC", "who does the serve go to"
  { ask: /^(?=.*\b(serves?|aufschlag\w*)\b)(?=.*\b(who|whom|wen|wem)\b)(?=.*\b(go(es)?|geht|gehen|land\w*|aim\w*|target\w*|trifft|treffen|hits?|fliegt|kommt|zielt)\b)/, say: /^(serves?|aufschlag\w*|who|whom|wen|wem|go(es)?|geht|gehen|land\w*|aim\w*|target\w*|trifft|treffen|hits?|fliegt|kommt|zielt|receiv\w*|annehm\w*|opponents?|gegner\w*|weakest|schwachste\w*|random\w*|zufall\w*|auf|always|decid\w*|entscheid\w*|ball|other|team|do|does|liberos?|two|2|both|zwei|beide\w*|there|if|wenn|enem(?:y|ies)|receivers?|annehmer\w*)$/, not: /\bwho (serves?|goes|can|will|hits?|targets?|aims?|lands?)\b/, want: [["Checked rule: Who has to receive the serve in Peak", 90]] },
  { ask: /^(?=.*\b(serves?|aufschlag\w*)\b)(?=.*\bpeak\b)/, say: /^(serves?|aufschlag\w*|work\w*|funktionier\w*|receiv\w*|annahme|against|gegen)$/, want: [["Checked rule: Who has to receive the serve in Peak", 60]] },
  // "how do I rank up a card", "increase the rank of my cards": bis wohin man leveln kann und was es kostet
  { ask: RANKCARD, not: /\b(cc|club|skills?|memor\w*|coach\w*|potentials?|first|zuerst|best|beste\w*|which|welche\w*|worth|lohn\w*|tiers?|tier-?list\w*|ranking)\b/, say: new RegExp(`^(?:ranks?|rang|up|s|own|eigene\\w*|fast\\w*|quick\\w*|schnell\\w*|level\\w*|cost\\w*|kost\\w*|${RAISEV}|${RANKW}|sps?|urs?|ssrs?|srs?|units?|do|does|my|with|mit|other|andere\\w*|more|gold|exp)$`), want: [["Checked rule: How high can I level", 60], ["Checked rule: How much EXP, gold", 58]] },
  { ask: /\b(how|wie|where|wo)\b.*\b(play|spiel\w*|do|start\w*|work\w*|funktionier\w*)\b.*\bpeak\b|\bpeak\b.*\bmatchmak\w*\b|\bpeak\b.*\b(guide|tutorial|basics|grundlagen|explained|erklar\w*|works?|funktioniert)\b|\b(rais\w*|increas\w*|climb\w*|push\w*|improv\w*|higher|erhoh\w*|steiger\w*|verbesser\w*|aufsteig\w*)\b.*\b(rank\w*|rang)\b|\bsteig\w*\b.*\b(rang|rank) auf\b|\branks? up\b/, not: { test: (q) => /\b(cc|club)\b/.test(q) || RANKCARD.test(q) }, say: /^(play\w*|spiel\w*|start\w*|guide|tutorial|basics|grundlagen|erklar\w*|funktionier\w*|rais\w*|increas\w*|climb\w*|push\w*|improv\w*|higher|erhoh\w*|steiger\w*|verbesser\w*|aufsteig\w*|steig\w*|auf|ranks?|ranking|rang|up|fast\w*|schnell\w*|my|get|modus|mode|matchmak\w*|matched|beginners?|anfanger)$/, want: [["Peak Challenge rules", 90], ["Hub video: Peak Challenge complete guide", 50]] },
  { ask: /\b(how|wie|where|wo)\b.*\b(play|spiel\w*|do|start\w*)\b.*\b(cc|club contest)\b|\b(cc|club contest)\b.*\b(guide|tutorial|basics|grundlagen|explained|erklar\w*)\b/, say: /^(play\w*|spiel\w*|start\w*|guide|tutorial|basics|grundlagen|erklar\w*|mode|modus|beginners?|anfanger)$/, want: [["Club Contest: how it works", 60]] },
  // "how do I level up fast", "account exp": das Konto. "how do I level my cards" fragt nach der Karte
  // "what do I need to enter peak", "how do I join peak challenge", "wann kann ich CC spielen": ab welchem Level der Modus offen ist
  { ask: /^(?=.*\b(peak|cc|contest)\b)(?=.*\b(enter\w*|join\w*|access\w*|unlock\w*|betreten|beitreten|mitmachen|teilnehmen|freischalt\w*|((can|kann|darf) (i|ich|you|man|we|wir) (\S+ ){0,3}(play|spielen)))\b)/, not: /\b(who|which|welche\w*|leave)\b/, say: /^(enter\w*|join\w*|access\w*|unlock\w*|play|betreten|beitreten|mitmachen|teilnehmen|freischalt\w*|spielen|peak|cc|matches|when|wann|need|brauche?|requirements?|level|ab|able|allowed|um|zu|an|bei|zum|im|teil|darf|account|new|neu\w*)$/, want: [["Checked rule: At which account level does each mode open", 60]] },
  { ask: /\blevel(n|s|ing)?( up)?\b.*\b(fast\w*|quick\w*|schnell\w*)\b|\b(fast\w*|quick\w*|schnell\w*)\b.*\blevel(n|s|ing)?\b|\b(account|konto|player|manager)[ -]?(levels?|lvl|exp|xp)\b/, not: /\b(max\w*|caps?|limits?|cards?|karten?|skills?|coach\w*|memor\w*|potentials?|clubs?|notebooks?|buchern?)\b/, say: /^(level(n|s|ing)?|lvl|exp|xp|up|fast\w*|quick\w*|schnell\w*|account\w*|konto\w*|player|manager|rais\w*|increas\w*|farm\w*|grind\w*|higher|hoher|gain|earn|bekomm\w*|erhoh\w*|unlock\w*|requirements?)$/, want: [["Checked rule: At which account level does each mode open", 60], ["Checked rule: How do I get gold and EXP fast", 56]] },
  { ask: /\b(pay ?to ?win|p2w|f2p|free to play)\b/, not: /\b(skills?|memor\w*|potentials?|teams?|line-?ups?|cards?|karten?|sps?|urs?|ssrs?|coach\w*|who|which|welche\w*|wen)\b/, say: /^(pay|win|p2w|f2p|free|play\w*|friendly|possible|moglich|game|spiel|guide|tipps?|tips?|good|viable|player|spieler|progress|this|haikyuu?|haikyu|fly|high)$/, want: [["Hub video: Complete F2P guide", 60], ["Free diamonds and tickets", 50]] },
  // "how do I join a club", "how to get more players in my club": der Verein, nicht Club Contest
  { ask: /^(?=.*\b(clubs?|verein\w*)\b)(?!.*\b(contest|cc|wars?)\b)(?=.*\b(join\w*|creat\w*|make|found\w*|leav\w*|quit|invit\w*|members?|mitglied\w*|players?|spieler\w*|beitreten|grund\w*|verlass\w*|einlad\w*|find|good|need|chang\w*|switch\w*|swap\w*|wechs\w*|costs?|kostet|kosten|kick\w*)\b)/, not: { test: (q) => /\b(best|beste\w*|cards?|sps?|urs?|ssrs?)\b|\b(who|whom|wer|wen)\b.*\b(swap\w*|switch\w*|chang\w*|wechs\w*)\b/.test(q) || (/\b(players?|spieler\w*)\b/.test(q) && !/\b(join\w*|creat\w*|leav\w*|quit|invit\w*|members?|mitglied\w*|beitreten|verlass\w*|einlad\w*|find|kick\w*|remove|how many|wie viele?|more|mehr|max\w*|chang\w*|switch\w*|swap\w*|wechs\w*)\b/.test(q)) }, say: /^(clubs?|verein\w*|join\w*|creat\w*|make|found\w*|leav\w*|quit|invit\w*|members?|mitglied\w*|players?|spieler\w*|beitreten|grund\w*|verlass\w*|einlad\w*|find|good|gut\w*|level|costs?|kost\w*|name|friends?|freund\w*|into|request|apply|bewerb\w*|active|aktiv\w*|own|eigene\w*|new|neue\w*|max\w*|allowed|chang\w*|switch\w*|swap\w*|wechs\w*|another|other|andere\w*|ab|welche\w*|required?|requirements?|start\w*|open|get|in|people|leute|mit|with|kick\w*|remove|someone|jemanden|more|mehr)$/, want: [["Checked rule: How do I join or create a club", 90]] },
  // "wann kann ich den Club wechseln": sonst steht die Regel zum Auswechseln vorn. Nur wenn der Club selbst gewechselt wird, "was ändere ich in meinem Club-Team" meint den Club Contest
  { ask: MYCLUB, want: [["Checked rule: How do I join or create a club", 300]] },
  // "how to activate bonds", "how do I unlock bonds"
  { ask: /\b(activat\w*|unlock\w*|trigger\w*|enabl\w*|get|level\w*|upgrad\w*|rais\w*|increas\w*|aktivier\w*|freischalt\w*|bekomm\w*|erhoh\w*)\b.*\b(bonds?|bindung(en)?)\b/, say: /^(activat\w*|unlock\w*|trigger\w*|enabl\w*|level\w*|upgrad\w*|rais\w*|increas\w*|aktivier\w*|freischalt\w*|bekomm\w*|erhoh\w*|bonds?|bindung(en)?|stars?|sterne?|more|mehr|team|match)$/, want: [["How bonds work", 180]] },
  // "how do I link my account", "Konto verknüpfen"
  { ask: /\b(link\w*|bind\w*|bound|connect\w*|verknupf\w*|verbind\w*|sav(e|ing)|secure|sicher\w*|log ?(in|out)|einlogg\w*|anmeld\w*)\b.*\b(accounts?|konto|konten)\b|\b(accounts?|konto|konten)\b.*\b(link\w*|bind\w*|bound|connect\w*|verknupf\w*|verbind\w*|sicher\w*)\b/, say: /^(link\w*|bind\w*|bound|connect\w*|verknupf\w*|verbind\w*|sav(e|ing)|secure|sicher\w*|log|login|in|out|einlogg\w*|anmeld\w*|accounts?|konto|konten|guest|gast\w*|game|spiel|google|apple|facebook|garena|email|mail|phone|handy|new|neue\w*|other|anderes?)$/, want: [["Checked rule: Can I change the server", 60]] },
  // "what is a coach", "how to unlock coaches", "best coach for beginners"
  { ask: /\b(coach(es)?|trainer)\b/, not: { test: (q) => /\b(ai|team coach|which|welche\w*|best|beste\w*|better|besser|who|wer|how many|wie viele)\b|^(cc|peak|club contest)? ?(coach(es)?|trainer)( (cc|peak|club contest))?$/.test(q) || new RegExp(`^${COACHW} ${COACHT}$`).test(q) }, say: /^(coach(es)?|trainer|unlock\w*|freischalt\w*|get|bekomm\w*|krieg\w*|do|does|macht|machen|level\w*|upgrad\w*|aufwert\w*|obtain|new|neue\w*|more|mehr|bonus\w*|boni|fast|schnell\w*|there|exist|cost\w*|kost\w*)$/, want: [["Checked rule: How do I get and level coaches", 70], ["Best coaches", 60]] },
  { ask: /^(?=.*\b(coach(es)?|trainer)\b)(?=.*\b(beginners?|new|anfanger\w*|starter\w*|einsteiger\w*|f2p)\b)/, not: /\bteam coach\b/, say: /^(coach(es)?|trainer|beginners?|new|anfanger\w*|starter\w*|einsteiger\w*|f2p|players?|spieler\w*|accounts?)$/, want: [["Best coaches", 70], ["Checked rule: How do I get and level coaches", 60]] },
  // "how do I get Coach Ukai": Wie man Coaches bekommt, steht für alle zusammen in einer Antwort. Danach kommt sein eigener Eintrag
  { ask: new RegExp(`\\b(get|obtain|unlock\\w*|freischalt\\w*|bekomm\\w*|krieg\\w*|where|woher|wo)\\b.*\\b(${COACHN})\\b`), any: true, say: new RegExp(`^(?:coach|trainer|${COACHN}|keishin|nobuteru|yasufumi|takuro|legendary|legendar\\w*|epic|rare|get|obtain|unlock\\w*|freischalt\\w*|bekomm\\w*|krieg\\w*|from)$`), want: [["Checked rule: How do I get and level coaches", 70]] },
  // "max stamina", "how much stamina can I have": meist die Ausdauer des Kontos für die Stufen, danach die der Spieler im Match
  { ask: /^(?=.*\b(stamina|ausdauer|energy|energie)\b)(?=.*\b(max\w*|cap|limit|how much|wie viel)\b)/, say: /^(stamina|ausdauer|energy|energie|max\w*|cap|limit|much|viel|can|kann|have|haben|hold|store|speicher\w*|account|konto|get|bekomm\w*|day|tag|per|pro)$/, want: [["Checked rule: How does the stamina for stages", 70], ["Checked rule: How does stamina work in a match", 65]] },
  // "what is a memory", "how do I get memories", "how do memories work"
  { ask: /^(what|was)\b.*\b(is|are|s|ist|sind)\b.*\b(memor(y|ies|ys)|erinnerung(en)?)$|\b(how|wie)\b.*\b(memor(y|ies|ys)|erinnerung(en)?)\b.*\b(work\w*|funktionier\w*)\b|\b(how|wie|where|wo)\b.*\b(memor(y|ies|ys)|erinnerung(en)?)$/, not: /\b(best|beste\w*|good|gute\w*|better|which|welche\w*|level\w*|upgrad\w*|rais\w*|tiers?|many|much|viele?|decompos\w*|sell)\b/, say: /^(memor(y|ies|ys)|erinnerung(en)?|get|bekomm\w*|krieg\w*|obtain|farm\w*|funktionier\w*|equip\w*|more|mehr|new|neue\w*|legendary|epic|rare)$/, want: [["Checked rule: What is a memory", 90]] },
  { ask: /\b(steam|bluestacks|ldplayer|emulators?)\b/, say: /^(steam|bluestacks|ldplayer|emulators?|pc|play\w*|spiel\w*|game|on|there|download\w*|run|allowed|erlaubt|ban\w*|safe|sicher|which|haikyuu?|haikyu|fly|high|hfh)$/, want: [["Checked rule: Can I play on PC", 60]] },
  // "universal memories good for all teams": das Wort „team“ schaltet die Regel darunter ab, bei diesen klaren Wörtern gilt sie trotzdem
  { ask: /^(?=.*\b(mems?|memor(y|ies|ys)|erinnerung\w*)\b).*\b(univers\w*|all-?round\w*|versatile|vielseitig\w*)\b/, team: true, not: /\b(can|kann|konnen|how|wie|where|wo|woher|when|wann|level\w*|upgrad\w*|rais\w*|farm\w*|exp|decompos\w*|sell|zerleg\w*|lists?|liste\w*)\b/, want: [["Universal memories", 300], ["Best memories in Club Contest", 60]] },
  // "What are the best universal memories to grab?", "welche Memorys sind universell gut", "which memory should I pick from the selection banner" (tools/wissen/empfehlung.cjs)
  { ask: /^(?=.*\b(mems?|memor(y|ies|ys)|erinnerung\w*)\b).*\b(univers\w*|all-?round\w*|versatile|vielseitig\w*|generic|generell\w*|flexib\w*|(fits?|works?|good|gut|passt|passen|equip\w*|use) (on|for|with|in|auf|fur|zu|bei) (every\w*|all|any\w*|many|most|multiple|alle\w*|jede\w*|viele\w*|fast)|(any|every|many|most|several|multiple|viele\w*|meisten) (cards?|players?|characters?|units?|karten|spieler\w*|charakter\w*))\b/, not: /\b(can|kann|konnen|how|wie|where|wo|woher|when|wann|level\w*|upgrad\w*|rais\w*|farm\w*|exp|decompos\w*|sell|zerleg\w*|lists?|liste\w*)\b/, want: [["Universal memories", 300], ["Best memories in Club Contest", 60]] },
  { ask: /^(?=.*\b(mems?|memor(y|ies|ys)|erinnerung\w*)\b)(?=.*\b(which|what|whats|welche\w*|was|best|beste\w*|good|gute\w*)\b).*\b(pull\w*|pick\w*|grab\w*|choose|select\w*|wish\w*|worth|zieh\w*|nehm\w*|hol\w*|wahl\w*|aussuch\w*|auswahl\w*)\b/, not: /\b(free|gratis|kostenlos|how (many|much)|wie viele?|cost\w*|kost\w*|odds|pity|chance\w*|when|wann|next|nachste\w*|starter|jp|japan\w*)\b/, say: new RegExp(`${MEMSAY.source}|^(?:pull\\w*|pick\\w*|grab\\w*|choose|select\\w*|supreme|wish\\w*|wishlist|worth|zieh\\w*|nehm\\w*|hol\\w*|wahl\\w*|aussuch\\w*|auswahl\\w*|banners?|now|current\\w*|aktuell\\w*|first|zuerst|get|lohn\\w*|sp-?banner|global)$`), want: [["Universal memories", 300], ["Memory banners (Supreme Memory) in Global: running", 200]] },
  // "which SSR players are good for CC?", "best SSR setter cc": je Position, was jeder wirklich bringt, danach die Ranglisten. Im Peak nur die
  ...[["Global", false], ["Japan", true]].flatMap(([a, jp]) => [false, true].map((li) => ({ ask: new RegExp(`^(?${jp ? "=" : "!"}.*\\b(?:jp|japan\\w*)\\b)(?${li ? "=" : "!"}.*\\bliberos?\\b)(?=.*\\bssrs?\\b).*\\b(?:which|what|welche\\w*|best|beste\\w*|top|good|gut\\w*|strong\\w*|stark\\w*|worth|lohn\\w*|build|use\\w*|nutzlich\\w*|play|spiel\\w*|recommend\\w*|empfehl\\w*)\\b`), not: /\b(peak|pvp|arena|memor\w*|mems?|erinnerung\w*|potentials?|coach\w*|support\w*|unterstutz\w*|helfer|helpers?|buffers?|sps?|urs?|srs?|teams?|new|neue?r?|beginners?|starters?|anfanger\w*|einsteiger\w*|first|zuerst|wish\w*|wunsch\w*|pick|packs?|get|pull\w*|zieh\w*|banners?|tickets?|next|when|wann|mean\w*|bedeut\w*|stands?|what is|whats|was ist|how (many|much)|wie viele?|r[2-6]|attackers?|angreifer|upgrad\w*|level\w*|older|better|besser\w*)\b/,
    say: /^(ssrs?|top|strong\w*|stark\w*|good|gut\w*|worth|lohn\w*|build|use\w*|usable|viable|recommend\w*|empfehl\w*|play\w*|spiel\w*|jp|japan\w*|global|wing|spikers?|hitters?|ws|middles?|blockers?|mbs?|mittelblocker|setters?|zuspieler|opposites?|diagonal\w*|ops?|liberos?|li|position\w*|boss|school|still|noch|lists?|liste|tiers?|tier-?list\w*|there|budget|f2p)$/, want: [[`Good SSR cards in Club Contest by position (${a})`, 170], ...(li ? [] : [["CC ranking by rarity", 90], ["Peak ranking by rarity", 60]])] }))),
  // "which ur first", "best SR card", "which SSR should I wish for": je Seltenheit die besten
  { ask: /\b(ranking|rangliste|tier-?list\w*|best|beste\w*|top)\b.*\b(rarity|rarities|seltenheit\w*)\b/, want: [["CC ranking by rarity", 64], ["Peak ranking by rarity", 63]] },
  { ask: /\bssrs?\b/, say: /^(ssrs?|wish\w*|wunsch\w*|pick|get|pull\w*|zieh\w*)$/, not: /\b(how many|how much|wie viele?|pity|chance|odds|free|gratis|r[2-6]|mean\w*|stands?|bedeut\w*|heisst|what is|whats|was ist)\b/, want: [["CC ranking by rarity", 100], ["Peak ranking by rarity", 99]] },
  { ask: /^(?=.*\b(urs?|ssrs?|srs?)\b).*\b(best|beste\w*|top|strong\w*|stark\w*|good|gut\w*|worth|lohn\w*|first|zuerst|level\w*|build\w*|invest\w*|upgrad\w*|hochzieh\w*|focus|still|noch)\b/, say: /^(urs?|ssrs?|srs?|top|strong\w*|stark\w*|good|gut\w*|level\w*|build\w*|invest\w*|upgrad\w*|hochzieh\w*|focus|still|old\w*|alte\w*|raise|train\w*|ranks?|ranking|tiers?|tier-?list\w*)$/, want: [["CC ranking by rarity", 64], ["Peak ranking by rarity", 63]] },
  { ask: /^(?=.*\bsps?\b)(?=.*\b(old\w*|alte\w*|still|noch)\b).*\b(good|gut\w*|worth|lohn\w*|strong\w*|stark\w*|viable|usable|relevant|best|beste\w*)\b/, say: /^(sps?|old\w*|alte\w*|still|good|gut\w*|strong\w*|stark\w*|viable|usable|relevant|play\w*)$/, want: [["CC ranking: best cards of all", 60], ["Peak ranking: best cards of all", 58], ["Checked rule: Which SP should I pick", 40]] },
];
// "which SP should I save for", "who should I pull", "welchen SP soll ich holen", "should I pull or save", "next global banner"
const BUYV = /\b(pull(s|ing)?|summon\w*|roll\w*|wish\w*|buy\w*|skip\w*|sav(e|ing)|wait\w*|unlock|obtain|go for|aim for|get|pick|take|choose|select|kauf\w*|zieh\w*|hole?n?|(auf)?spar\w*|nehm\w*|wahl\w*|auswahl\w*|picke?n?|warten?|recommend\w*|empfehl\w*|empfiehl\w*|use|play|run|spielen?|benutzen?|verwenden?|einsetzen|aufstellen|need|brauchen?)\b/, USEV = /\b(use|play|run|spielen?|benutzen?|verwenden?|einsetzen|aufstellen|need|brauchen?)\b/, SAVEV = /\b(sav(e|ing)( (up )?for)?|(auf)?spar(e|en|t)?|skip|wait|warten?)\b/;
const PULLV = /\b(pull\w*|summon\w*|roll\w*|wish\w*|buy\w*|get|unlock|obtain|go for|aim for|kauf\w*|zieh\w*)\b/;
const BUYW = /^(pull(s|ing)?|summon\w*|roll\w*|wish\w*|buy\w*|skip\w*|sav(e|ing)|wait\w*|unlock|obtain|go|aim|select\w*|kauf\w*|zieh\w*|(auf)?spar\w*|warten?|next|nachste\w*|upcoming|kommende\w*|current\w*|running|aktuelle\w*|laufende\w*|lauft|laufen|gerade|future|coming|soon|bald|new|neue\w*|banners?|bannern|global\w*|now|jetzt|today|heute|anniversary|jubilaum|diamonds?|diamanten|up|one|recommend\w*|empfehl\w*|empfiehl\w*|play|run|spielen?|einsetzen|aufstellen)$/;
const modeGl = (q) => /\b(global|next|nachste\w*|upcoming|kommende\w*|future|coming|soon|bald)\b/.test(q) && !/\b(jp|japan)\b/.test(q);
const STAMV = /^(bekomm\w*|mehr|more|erhoh\w*|steiger\w*|increas\w*|rais\w*|auffull\w*|refill\w*|full\w*|spar\w*|sav(e|es|ing)|zuruck\w*|back|regain\w*|regen\w*|heal\w*|heil\w*|restor\w*|recover\w*|gibt|gives?)$/;
const ASKC = /\b(best|beste\w*|who|whom|which|what|wen|wer|was|welche\w*|should|soll\w*|worth|lohnt|when|wann)\b/, BANNERQ = /\bbanners?\b/;
// "Welche Karten sind limitiert?", "will Korai come back", "last Tendo banner", "when is the next select banner": Alle Termine stehen in einem Eintrag (tools/wissen/wiederkehr.cjs).
// RERUN sagt es schon allein. COMEBACK braucht eine Karte oder ein Banner daneben (BACKOF) und meint oft etwas aus dem Match (INGAME: "limited to 1 time per match", "does the buff
// come back after a sub"). Nie gemeint: Pässe und Events (NOCARD) und was ein Banner kostet (PRICEQ: "does pity from the last SP banner carry over")
const RERUN = /\b(re-?run(s|ning)?|rebanners?|vaulted|(second|2nd|third|3rd|last|previous|past|older|old|zweite[rsn]?|dritte[rsn]?|letzte[rsn]?|vorige[rsn]?|fruhere[rsn]?|alte[rsn]?) (?!(days?|tage?|chance|hours?|stunden?)\b)(\S+ ){0,4}banners?|(had|hatten?|gab) (\S+ ){0,5}banners?|(did|has|have) (\S+ ){1,5}(have|get|got|gotten) (\S+ ){0,2}banners?|banners? (did|has|have|hatten?) (\S+ ){1,5}(have|had|get|got|gotten)|(gets?|getting) (another|a (second|2nd|new)) (\S+ )?banners?)\b/;
const COMEBACK = /\b(limited|limitiert\w*|permanent\w*|(come|comes|coming|came|be) back|returns?|returned|returning|missed|verpasst\w*|wiederkommen|zuruckkommen|still (get|pull|obtain|summon|available)|noch (bekomm\w*|hol\w*|zieh\w*|krieg\w*)|(standard|permanent) (pool|banners?)|(komm\w*|kam\w*|gibt)\b.*\b(wieder|zuruck|nochmal|noch mal|erneut))\b/;
const BACKOF = /\b(sps?|urs?|ssrs?|cards?|karten?|characters?|charakter\w*|players?|spieler|units?|banners?|he|she|they|er|sie)\b/;
const INGAME = /\b(limited to|limitiert auf|\d+ ?(times?|x|mal)|per|pro|effects?|effekte?|skills?|ults?|ultimates?|stacks?|buffs?|debuffs?|stats?|morale|moral|sub(s|bed|bing)?|substitut\w*|\w*wechsel\w*|court|feld|rein|raus|bench|bank|line-?ups?|aufstellung|stamina|ausdauer|rotation|time-?outs?|auszeit\w*|rall(y|ies)|matches|balls?|attempts?|tries|versuche|diamonds?|diamanten|tickets?|servers?|streaks?|rewards?|bonus(es)?|boni|damage|schaden|cooldowns?|cds?|abklingzeit\w*|increas\w*|reduc\w*|erhoh\w*|beat(s|ing)?|against|gegen|tags?|marks?|markier\w*)\b/;
// Diese Wörter stehen auch in Namen von Memorys ("Block Boost", "Power ATK Boost"): Nach einer Memory gefragt zeigen sie nicht aufs Match
const INSTAT = /\b(sets?|receives?|serves?|spikes?|boosts?|strength|speed|jump|technique|awareness|power|attacks?|angriff\w*|block\w*)\b/;
const NOCARD = /\b(packs?|pass(es)?|shop|events?|codes?|coach(es)?|(returning|come-?back) players?|returner\w*)\b/, POSW = { S: /\b(setters?|zuspieler)\b/, WS: /\b(wing ?spikers?|ws|outside hitters?|aussenangreifer)\b/, MB: /\b(middle ?blockers?|mbs?|middles?|mittelblocker)\b/, OP: /\b(opposites?( hitters?)?|ops?|diagonal\w*)\b/, Li: /\bliberos?\b/ };
const MEMQ = /\b(mems?|memor(y|ies|ys)|erinnerung(en)?)\b/, WEARS = /\b(uses?|using|wears?|wearing|equip\w*|gets?|takes?|trag\w*|tragt|benutz\w*|nutz\w*|nehm\w*|bekomm\w*|anleg\w*)\b/;
// „Ich habe Korai nicht, wen nehme ich stattdessen?“ (24.12.2026): Zu jeder Karte der Bestteams steht der gemessene Ersatz in einem eigenen Eintrag. Vorher kam ihr
// Bestteam, in dem sie natürlich mitspielt. SWAPNO: Geht es um Memorys, Potentials, Wechsel im Match, Kopien oder Banner, ist kein Ersatz für die Karte gemeint
const SWAPQ = /\b(?:replac\w*|\w*replaceable|alternativ\w*|substitutes? for|instead|in place of|(?:budget|cheap\w*|billig\w*|gunstig\w*) (?:options?|versions?|swaps?)|ersatz(?!bank|spieler(?! fur\b))\w*|ersetz\w*|unersetz\w*|(?:an)?statt|stattdessen|anstelle|similar (?:to|cards?|players?)|ahnlich\w* (?:wie|zu|karten?|spieler)|(?:next|second|zweit) ?best\w* (?:thing )?(?:to|after|nach)|(?:swap|switch|exchange|tausch\w*) (?:\S+ ){1,4}(?:for|with|gegen|mit) (?:who|whom|wen|wem|what)(?= *$| (?:if|when|in|on|wenn|falls|im)\b)|(?:who|whom|wen|what) (?:\S+ ){0,3}(?:swap|switch|exchange|tausch\w*) (?:\S+ ){1,4}(?:for|with|gegen|mit)(?= *$| (?:if|in|on|wenn|falls|im)\b)|gegen (?:wen|wem|welche\w*(?: \S+)?) (?:\S+ ){0,3}tausch\w*|wen (?:\S+ ){0,3}gegen (?:\S+ ){1,3}(?:ein|aus)?tausch\w*)\b/;
const HAPPENS = /\b(?:find\w*|fand\w*)\b.*\bstatt(?=$| (?:oder|und|am|im|in|um|heute|morgen|bald|noch|wieder|\d+)\b)|\bstatt(?:find|gefund|zufind)\w*\b/; // "Wann findet das Event statt?"
// Wer fehlt? "I don't have Korai", "Ich habe Kenma und Korai nicht", "Do I need Lev?". Wer ihn HAT und klagt, sucht keinen Ersatz ("Korai doesn't have a good receive",
// "Ich habe Korai, aber er trifft nicht"). Darum steht in der Frage für jede genannte Karte ein Zeichen: @ für die geprüfte, # für die anderen
const NEG = "(?:do not|don t|dont|did not|didn t|didnt|never|haven t|havent|have not|can t|cant|cannot|couldn t|could not)", OWN = "(?:have|own|got|get|gotten|pull(?:ed)?|obtain(?:ed)?)", SMALL = "(?:(?:even|currently|yet|really|actually|still|ever|seem to|manage to) )?";
const HAVE = "(?:hab\\w*|hat|hast|besitz\\w*)", GET = "(?:hab\\w*|hat|hast|besitz\\w*|krieg\\w*|bekomm\\w*)", NOT = "(?:(?:leider|noch|gar|immer|einfach|uberhaupt|auch|halt|eben|bisher|aktuell|momentan) )*(?:nicht|nich|nie)";
// THIS = die Karte selbst, nicht etwas von ihr ("Korai's ult", "no Korai build"). HAS: Danach steht, was sie nicht kann, er hat sie also ("nicht gelevelt", "nicht zum Laufen", "to work", "on R4")
const ART = "(?:(?:a|an|the|my|any|of|both|either|having|card|den|die|der|einen?|meine\\w*|karte|ich|really|wirklich|unbedingt) )*", ITS = "s|builds?|guides?|tipps?|tips?|stats?|info\\w*|videos?|help|hilfe|event\\w*", THIS = `@(?! (?:${ITS})\\b)`;
const NOTOWN = new RegExp(`\\b${NEG} ${SMALL}${OWN}\\b`);
const HASDE = `(?! (?:(?!(?:gezogen|gepullt|gekriegt|gehabt|geholt|gekauft|gefunden|gewonnen|geschafft|geht|gehen|gern\\w*|gerade|genau|gegen|gesehen|ergattert|erst)\\b)(?:(?:auf|aus|hoch|ein|an|ab|durch|um)?ge\\w+|(?:ver|ent|er)\\w+t)|\\w+iert|zum|zur|richtig|stark|gut|hoch\\w*|besiegt|down|weg|klein|level\\w*|max\\w*|auf(?! (?:mein\\w*|dies\\w*|(?:(?:dem|den|beiden) )?(?:\\S+ )?(?:account|konto|servern?)|global|jp|japan)\\b))\\b)`;
const HASEN = `(?! (?:to|past|up(?! (?:to|till|until) now)|teams?|level\\w*|max\\w*|built|working|blocked|high|enough|(?:at|on)(?! (?:all|the moment|this|my|hand|any|global|jp|japan|(?:(?:the|either|both) )?(?:\\S+ )?(?:accounts?|servers?))\\b))\\b)`;
const GONE = new RegExp([`\\b(?:without|missing|lack\\w*|no|neither|(?:i|we) (?:skipped|missed)|ohne|kein\\w*|weder) ${ART}${THIS}`,
  `\\b${ALLBUT} ${ART}${THIS}`, `(?:^|\\b(?:have|got|own|pulled) (?:\\S+ ){0,2}?)${ALLOF}(?:but|bis auf) ${ART}${THIS}(?=$| (?:and|so|who|what|which|best|any|is there|wen|wer|was|wie|welche\\w*|und|yet|now|jetzt|can i|how|[@#])\\b)`,
  `\\b(?:need|brauche?n?) ${ART}${THIS}(?! teams?\\b)`, "@ (?:\\S+ ){0,2}?(?:fehlt|fehlen|missing|necessary|required|mandatory|essential|must(?: |-)?have|notig|notwendig|pflicht|unverzichtbar)\\b", `\\bfehl(?:t|en) (?:mir |uns )?${ART}${THIS}`,
  `(?<![@#] )\\b(?:${NEG}|doesn t|does not|hasn t|has not) ${SMALL}${OWN} ${ART}${THIS}${HASEN}`, `@ (?:i|we|you|they) ${NEG} ${SMALL}${OWN}\\b(?! ${ART}[@#])`,
  `\\b${GET} (?:ich |wir |du |man )?${ART}@ ${NOT}\\b${HASDE}`, `@ ${GET} (?:ich|wir|du|man) ${NOT}\\b${HASDE}`, `@ ${NOT} (?:${GET}|gezogen)\\b`].join("|"));
// "Who do I put in for Kuroo if I don't have him?": Das Fürwort steht für die genannte Karte. Gilt nur, wenn die Frage jemanden sucht: "Should I pull Korai if I don't have him?" tut das nicht
const HIM = new RegExp(`\\b(?:i|we|you|u|they) ${NEG} ${SMALL}${OWN} (?:him|her|it|them|that card|this card)\\b${HASEN}|\\b(?:ich|wir|du|man) (?:ihn|sie|den|die|die karte) ${NOT} (?:(?:gezogen|bekommen|gekriegt|gekauft) )?${GET}\\b|\\b${GET} (?:(?:ich|wir|du|man) )?(?:ihn|sie|den|die|die karte) ${NOT}\\b${HASDE}`, "g");
const SEEKS = /\b(who|whom|wen|wer|wem|what|was|which|welche\w*|anyone|someone|else|sonst|swap|jemand\w*)\b/, GETS = /\b(gets?|getting|pull\w*|summon\w*|obtain\w*|recruit\w*|buy\w*|hol\w*|zieh\w*|bekomm\w*|krieg\w*|kauf\w*|counter\w*|konter\w*|beat\w*|schlag\w*|against|gegen)\b/;
function lacks(H, q, asked) {
  const cards = H._cards.filter((p) => asked.some((a) => p.who.includes(a))), t = q.split(/[\s-]+/), runs = []; // auch "Term-End Lev"
  const name = (w) => w && cards.some((p) => p.who.includes(bare(H, w))), more = (w) => w && ((RARW.has(w) && w.length > 1) || cards.some((p) => p.v.includes(w) || (ALIASES[w] && words(ALIASES[w]).join(" ") === p.v.join(" "))));
  // Eine Nennung = Vor- und Nachname, Fassung und Seltenheit am Stück ("Winter Sports Korai"), auch mehrere Karten mit "und" dazwischen
  for (let i = 0, j; i < t.length; i = Math.max(j, i + 1)) {
    for (j = i; name(t[j]) || more(t[j]) || (j > i && /^(and|und|or|oder|nor|noch|plus)$/.test(t[j]) && (name(t[j + 1]) || more(t[j + 1]))); j++);
    if (t.slice(i, j).some(name)) runs.push([i, j]);
  }
  const him = q.replace(HIM, " "); if (him !== q && SEEKS.test(him) && !GETS.test(him) && (runs.length === 1 || /\b(them|sie|die)\b/.test(q))) return asked.filter((a) => runs.some((r) => t.slice(...r).some((w) => bare(H, w) === a)));
  const sign = (r) => runs.reduceRight((l, x) => [...l.slice(0, x[0]), x === r ? "@" : "#", ...(bare(H, t[x[1] - 1]) === t[x[1] - 1] ? [] : ["s"]), ...l.slice(x[1])], t).join(" ");
  return asked.filter((a) => runs.some((r) => t.slice(...r).some((w) => bare(H, w) === a) && GONE.test(sign(r))));
}
const MAYBE = new RegExp(`\\b(?:${NEG}|no|not|without|ohne|nicht|nich|nie|kein\\w*|weder|neither|missing|missed|skipped|lack\\w*|fehl\\w*|except|but|ausser|bis auf)\\b`), HAVEW = new RegExp(`\\b(?:${OWN}|${GET}|without|ohne|missing|missed|skipped|lack\\w*|fehl\\w*|gezogen)\\b`);
// Ohne Namen: "I don't have all the cards of the best team", "Was, wenn ich nicht alle Karten habe?"
const LACKQ = new RegExp(`(?:^|\\b(?:i|we) (?:(?:still|just|also|currently) )?|\\b(?:if|when|because|and|but|who) (?:(?:i|we|you|u|they|people|someone|one) )?(?:(?:still|just|also) )?)${NEG} ${SMALL}${OWN}\\b|\\b(?:i|we|you) (?:have|got) no\\b|\\b${HAVE} (?:ich |wir |du |man )?(?:\\S+ ){0,4}?(?:nicht|nich|nie|kein\\w*)\\b|\\b(?:nicht|kein\\w*) (?:\\S+ ){0,5}?${HAVE}\\b`);
// "I am missing some cards of the best team", "Ersatz für fehlende Karten". "Which cards am I missing?" fragt dagegen nach der Seite mit den fehlenden Karten
const MISSQ = /\b(missing|lack(ing)?|fehl(t|en|ende\w*))\b/, MISSNO = /\b(which|welche\w*|page|seite|noch|(?:who|what|wer|was) (?:is|s|are|am i|fehlt|fehlen))\b/, SWAPW = /^(missing|lack\w*|fehl\w*|\w*replaceable|ersetzbar\w*|if|wenn|falls|some|einige|paar|still|yet|just|currently|noch|nicht|m|re)$/;
const SWAPNO = /\b(in (?:the |a )?match|(?<!zuruck )im (?:match|spiel)|mems?|memor\w*|erinnerung\w*|potentials?|potentiale|potis?|(?<!\b(?:can|could|to|will) )sets?|substats?|coach\w*|trainer|bonds?|bindung\w*|resonan\w*|r[1-6]|cop(y|ies)|kopien?|dupes?|skills?|\w*wechsel\w*|subbed|subbing|bench|bank|swap\w* (?:\S+ ){0,3}?(?:after|once|nach|sobald)|rall(y|ies)|diamonds?|diamanten|tickets?|banners?|pity|pull(s|ing)?|sav(e|ing)|worth|wait|milk|milch|cheers?|liberos? (swap|tausch)|re-?runs?|(come|comes|coming|came|be) back|(when|wann|will|does) .*(returns?|returning)|(kommt?|kommen|kehrt) .*(zuruck|wieder)|wiederkomm\w*|zuruckk\w*)\b/, BUILDS = /(?<!\b(?:to|i|we|you|can|should|would|please) )\bbuilds?\b/; // "alternative build for Korai", nicht "how do I build a team without Korai"
const PRICEQ = /\b(pity|odds(?! .*\b(com(es?|ing)|returns?|returning|re-?runs?|another banner)\b)|50 ?50|(drop|pull) chances?|chancen? (on|at|per|pro|bei|beim|to (get|pull|hit|win))|(my|the|pull|pity|mein\w*|der) (counter|zahler)|(pull|summon) counts?|left ?over|ubrig\w*|guarantee\w*|garanti\w*|rates?|costs?|kostet|kosten|how much|milestones?|rewards?|belohnung\w*|carr(y|ies) over|ubertrag\w*|(how many|wie viele) (\S+ )?(pulls?|summons?|rolls?|diamonds?|tickets?|copies|zuge|ziehungen|diamanten|kopien))\b/;
// Was eine genannte Karte kostet: Züge, Diamanten, Pity, Chance. "odds that he blocks" meint das Match, "how many copies" die Resonanz
const CARDPRICE = (q) => /\b(pity|(how many|wie viele) (\S+ )?(pulls?|summons?|rolls?|diamonds?|sp tickets?|ur tickets?|zuge|ziehungen|diamanten))\b/.test(q) || (/\b(odds|chances?|chancen?)\b/.test(q) && PRICEQ.test(q.replace(/\bchance auf\b/, "chance bei")) && !INGAME.test(q) && !INSTAT.test(q));
const SELECTQ = (q) => /\b(select|wish|auswahl|wunsch|choice)\b.*\bbanners?\b|\b(auswahl|wunsch)-?banners?\b|\bselect recruit\b/.test(q) && /\b(when|wann|next|nachste\w*|last|letzte\w*|previous|often|oft|again|wieder|future|another|ever|every|more|coming|come|back|there|gibt)\b/.test(q) && !/\b(whom?|wen|pick|take|choose|get|nehm\w*|worth|lohnt|best|beste\w*)\b/.test(q);
// "what is crit", "how does morale work", "was macht Moral": Gefragt ist eine Erklärung, keine Liste von Karten
const EXPLQ = (q) => (/^(what|was|whats|wofur|wozu|define|how|wie)\b.*\b(is|are|does|do|works?|means?|ist|sind|macht|bringt|bewirkt|bedeutet|heisst|funktionier\w*|wirkt)\b|\b(explain\w*|erklar\w*|meaning|bedeutung)\b/.test(q)) && !/\b(which|who|whose|cards?|players?|characters?|list|all|welche\w*|wer|wen|karten|spieler|alle|liste|how many|wie viele)\b/.test(q);
// "cc team with SSR", "budget cc team", "beginner team"
const BUDGETQ = /\b(budget|f2p|free to play|cheap\w*|beginners?|anfanger\w*|gunstig\w*|starter)\b|\bonly s?sr\b|\bs?srs? only\b|\bnur s?sr\b|\b(no|without|ohne) (sps?|urs?)\b|\b(with|mit|of|aus) s?srs?\b|\bs?sr (cc |club contest |peak )?(teams?|line-?ups?)\b/;
// Fragen nach dem, was dem Gegner schadet
// Wörter, die in vielen Fragen stehen und nichts übers Thema sagen: "wie viele … brauche ich", "soll ich … nehmen". Das Wissen ist englisch, deutsche Füllwörter
// sind dort selten und zählten deshalb wie seltene Fachwörter. Sie zählen jetzt so wenig wie das häufigste Wort (idf) und bei einer Regel gar nicht (heavy)
const FILLW = new Set(("show zeig zeige nenn nenne sag sage gib please bitte mal aller viel viele vielen many much need needed needs brauche brauchen braucht brauch benotige soll sollte sollen nehmen nehme nimmt wahlen wahle choose choice pick take bring brings bringt bringen insgesamt total empfehlung empfehlen recommendation recommend wunsch works work working " +
  "funktioniert first zuerst nach noch schon eigentlich wirklich really actually bitte please denn dann wenn auch immer lieber muss darf will werden wird passiert happens meiste meisten lohnt lohnen lohnenswert worth better besser stronger starker when wann come comes coming kommt kommen find finde finden use used using benutzen verwenden every each jede jeden jeder jedes matter matters gets getting explain explained erklar erklare erklart why warum wieso weshalb together zusammen auswahlen holen hole hol picken picke").split(" "));
const FOEL = /^list: (who \w+ the opponent|other debuffs)/, FOE = /\b(down|nerf|worse|hurt|disabl|opponent|opposing|opposition|enem|gegn|debuff|weak|lower|reduc|drain|drop|decreas|less|minus|cut|against|appl|inflict|stop|prevent|block|enrage|disrupt|pressure|silenc|tense|tranquil|lock|germaphob|impatient|schwach|senk|verring|abzieh|verhinder|stopp)/;
// "who increases the cooldown of ultimates": gemeint sind die des Gegners. "longer cooldown reduction" nicht
const CDUP = (q) => /\b(increas|longer|rais|extend|prolong|verlanger|erhoh)\w*\b.*\b(cooldowns?|cd|abklingzeit)\b|\bcooldowns? up\b/.test(q) && !/reduc|short|kurz/.test(q);
const CLEANSE = /cleans|\b(remov|clear|immun|dispel|purif|unaffected|entfern|heil|cur(e|es|ing)\b|protect|resist|delet|eras|lift|anti|schutz|loswerden|wegmach)|\b(los|weg|rid)\b/;
// Endungen, die im Schlüssel der Listen fehlen dürfen (blocks/block, gegners/gegner, spikers/spiker)
const ENDING = /^(.{4,}?)(?:e?s|e?n)$/;
// steht ein Wort in Schlüssel oder Titel einer Liste: 1 = ganz, 0.5 = als Anfang eines Wortes (kurze nur ganz: "sp" ist nicht "spikers"), 0 = nein
const inList = (list, t) => { const s = t.replace(ENDING, "$1"); return list.includes(t) || list.includes(s) ? 1 : s.length > 3 && list.some((w) => w.startsWith(s)) ? 0.5 : 0; };
// Nennt die Frage eine Karte und eines dieser Themen, ist der Eintrag der Karte zu diesem Thema gemeint ("Korai peak resonance" → seine
// Resonanz-Stufen, nicht eine Regel, in der beide Wörter vorkommen)
// word = Wort der Frage, kind = Art des Eintrags, rule = Wort im Titel einer Regel dazu, also = was die Frage noch nennen muss, one = nur bei einem genannten Spieler, alone = nur ohne anderes Thema
// ("Korai memory tier 5" fragt nach der Memory). Dazu gehören alle Suchformen, die web-regeln.md dem Modell nennt ("<name> CC tier test", "<name> CC potentials
// why", "<name> peak meta role", "<name> Peak value for Global"), und "best team for Korai WS": sein eigenes Bestteam steht im CC tier test
// GIVES: "does Shirabu BB give team morale", "what buffs does Yaku give the team" fragt nach seinen Skills, nicht nach einem Team mit ihm (not = dann gilt das Thema nicht)
// (Bei zwei Namen geht es meist darum, ob sie zusammenpassen: GIVE1 muss dabei stehen. NOTKIT = Partner, Builds und Wertung haben eigene Einträge,
// BESIDE = "who works best with Shirabu" auch, "does Kita heal with his skills" nicht. HOWQ = "wie spiele ich Lev": seine Karte und sein eigenes Bestteam)
const GIVE1 = /\b(gives?|gibt|geben|heals?|heilt|buffs?|debuffs?|boosts?|starkt|raises?|increases?|erhoht|shortens?|verkurzt|lowers?|reduces?|senkt|removes?|entfernt)\b/;
const NOTKIT = /\b(partner\w*|duos?|combos?|combinations?|kombi\w*|synerg\w*|pair\w*|builds?|building|coach\w*|trainer\w*|alternativ\w*|substitute|ersatz\w*|replac\w*|instead|statt|strong\w*|stark\w*|good|gut\w*|bad|schlecht\w*|better|besser\w*|best|beste\w*|ratings?|rated|score|meta|viable|useful|brauchbar)\b/;
const BESIDE = (H, q) => [...q.matchAll(/\b(?:with|without|mit|ohne|neben|next to) (?:(?:my|the|mein\w*|dem|der) )?([^\s-]+)/g)].some((m) => H._names.has(bare(H, m[1])));
const HOWQ = /\b(how (to|do i|should i|can i)|where (to|do i|should i)|wie|wo) (use|play|put|run|spiele?n?|benutze?n?|nutze?n?|stelle?n?|setze?n?)\b/;
const MORALE = /\bteam ?moral\w*/g, GIVES = { test: (q) => /\b(gives?|gibt|geben|brings?|bringt|heals?|heilt|buffs?|boosts?|starkt|raises?|increases?|erhoht)\b.*\b(teams?|teammates?|mitspielern?)\b/.test(q) || (q.search(MORALE) >= 0 && !TEAMW.test(q.replace(MORALE, ""))) };
// SETQ = nach dem Potential-Set gefragt ("which set gives Lev the most power"), nicht nach dem Zuspiel ("who sets for Hinata", "what set skill does Kageyama have")
const SETQ = /\b(which|what|best|good|right|welche[srn]?|beste[srn]?|gute[srn]?|richtige[srn]?) ((cc|peak|potential) )?sets?\b(?! (skill|ult|power|stat|type|buff|value|wert))|\bset bonus\b|\bpotential sets?\b|^(?!.*\b(who|wer)\b).*\bsets? (for|fur)\b/;
const POTQ = new RegExp(SETQ.source + "|\\b(main|sub) ?stats?\\b|\\b(which|what|welche\\w*) stats? (is|are|ist|sind)\\b.*\\b(important|wichtig\\w*|best|beste\\w*)\\b|\\bcrit\\w* (or|oder|vs|versus)\\b|\\b(or|oder|vs|versus) crit|\\b(need\\w*|brauch\\w*|much|viel|enough|genug|builds?)\\b.*\\bcrit"), KITQ = { test: (q) => GIVE1.test(q) && !SETQ.test(q) };
// SAVES: Gespart wird für eine Karte ("save for the ScF Bokuto", "save diamonds for 2 copies of Korai", "auf Kita sparen"). Zwischen "for" und dem Namen steht nur, was zur Karte gehört:
// "save for a partner for Bokuto", "save on back row", "den Skill für Bokuto aufsparen" und "den Ult sparen oder für Bokuto einsetzen" meinen etwas anderes
const TOCARD = /^(an?|one|the|my|his|her|their|new|next|upcoming|coming|first|second|other|another|more|\d+|cop(y|ies)|dupes?|of|banner|rerun|versions?|setters?|liberos?|middle|wing|blockers?|spikers?|opposite|cards?|players?|den|die|das|dem|der|eine[nrs]?|neue\w*|nachste\w*|kommende\w*|kopien?|von|zuspieler|karte|spieler\w*|fassung)$/;
const HOLDS = /\b(skills?|ult\w*|stamina|ausdauer|time-?outs?|auszeit\w*|balle?|wechsel\w*|subs?)\b/, SPAREN = /^(auf|an)?spare?n?$/;
const SAVES = { test: (q, H) => {
  const w = q.split(/[\s-]+/), named = (t) => !!t && H._names.has(bare(H, t)), ofCard = (t) => !!t && (named(t) || RARW.has(t) || !!ALIASES[t] || H._cards.some((p) => p.v.includes(t)));
  const card = (i) => { while (TOCARD.test(w[i]) || (ofCard(w[i]) && !named(w[i]))) i++; if (!named(w[i]) && !/^(him|her|them|it|this|ihn|sie)$/.test(w[i])) return 0; while (ofCard(w[++i])); return i; }; // das Wort hinter der Karte
  return w.some((t, i) => {
    if (/^(fur|auf)$/.test(t)) {
      if (SPAREN.test(w[i - 1])) return card(i + 1) > 0;
      let j = card(i + 1); if (!j || HOLDS.test(w.slice(0, i).join(" ").split(/\b(?:oder|or|und|and)\b/).pop())) return /^wen$/.test(w[i + 1]) && w.some((x) => SPAREN.test(x));
      while (/^(oder|und|fur|auf|zu|lieber|eher|warten|jetzt|noch|weiter|schon|wirklich|alles|meine|diamanten|tickets|zuge|geld|mich|mir|es|lohnt|sich)$/.test(w[j]) || TOCARD.test(w[j]) || ofCard(w[j])) j++;
      return SPAREN.test(w[j]);
    }
    if (!/^(for|on)$/.test(t)) return false;
    let j = i - 1; while (/^(up|my|the|all|some|a|few|more|enough|everything|\d+|diamonds?|gems?|tickets?|pulls?|pity|sp|ur)$/.test(w[j])) j--;
    return /^sav(e|ing)$/.test(w[j]) && !named(w[j - 1]) && card(i + 1) > 0;
  });
} };
// AIMQ: "what stats should Korai have at the end", "how much Strength does Bokuto need", "is 6500 power attack good for Korai": Die Zielwerte stehen bei seinen Potentials (tools/wissen/werte.cjs)
const STATW = "(?:stats?|werte?n?|strength|spirit|awareness|reflex|tech(?:nique)?|attack|atk|receive|block|set|save|serve|crit\\w*)", NEEDW = "(?:need\\w*|should|must|have|has|brauch\\w*|soll\\w*|haben|aim\\w*|target\\w*|goals?|reach\\w*|enough|genug|good|gut\\w*|ok\\w*)";
const AIMS = new RegExp(`\\b(?:how (?:much|high)|wie (?:viel\\w*|hoch)|(?:what|which|welche\\w*)(?= (?:\\S+ )?(?:stats?|werte?n?)\\b))\\b.*\\b${STATW}\\b.*\\b${NEEDW}\\b|\\b(?:target|final|max\\w*|perfect|end|ideal\\w*|optimal\\w*|recommended|empfohlen\\w*|good|gute\\w*) (?:stats?|stat values?|werte?n?)\\b|\\b(?:stats?|werte?n?)\\b.*\\b(?:at the end|am ende|aim|targets?|goals?|values?|max\\w*)\\b|\\b(?:is|are|ist|sind|reicht|reichen) \\d[\\d.,]*k?\\b.*\\b${STATW}\\b`);
// "is 200 tickets enough to save for Korai", "how much do I need to save to have Korai": Hier geht es ums Sparen. "how much save does Yaku need" fragt nach dem Wert
const SAVING = /\b(tickets?|pulls?|diamonds?|dias?|gems?|diamanten|zuge|ziehungen|pity|summons?|banners?|spar\w*|saving|save (up|for|to|until|my|more|or|and)|(better|just|to|should|can|must|i|we|(?<!\b(?:receive|spirit|reflex|block|set|serve|awareness|strength|stats?) )or) save)\b/;
const AIMQ = { test: (q) => AIMS.test(q) && (!SAVING.test(q) || /\b(stats?|werte?n?|how much save)\b/.test(q)) };
const TOPIC = [
  { word: /^(resonan[cz]\w*|dupes?|copies|kopien)$/, kind: /^reso$/, rule: /resonance|\br[1-6]\b/ },
  { word: /^r[1-6]$/, kind: /^reso$/, rule: /resonance|\br[1-6]\b/, not: /\br[1-5] (\S+ )?memor|memor\w* (\S+ )?r[1-5]\b/ }, // "shirabu r5 memory": Bei Memorys ist das ihre Stufe
  { word: /^(memor(y|ies|ys)|erinnerung(en)?)$/, kind: /^cc-memtest$/, rule: /memor/ },
  { word: /^(potentials?|potentiale|potis?|substats?|nebenwerte)$/, kind: /^(cc|peak)-pot(why)?$/, rule: /potential/ },
  // "which set for Lev", "Bokuto crit or power", "how much crit does Korai need": seine Potentials. "does Kita give crit", "what set skill does Kageyama have" nicht
  { word: /^(sets?|crit\w*|krit\w*|stats?)$/, kind: /^(cc|peak)-pot(why)?$/, rule: /potential/, also: POTQ, not: KITQ },
  { word: new RegExp(`^${STATW}$`), kind: /^(cc|peak)-pot$/, rule: /potential/, also: AIMQ, not: KITQ },
  { word: /^(role|rolle)$/, kind: /^(peak-why|tiertest)$/ },
  { word: /^(replac\w*|alternativ\w*|substitute|ersatz\w*|ersetz\w*)$/, kind: /^ersatz$/, one: true },
  { word: /^value$/, kind: /^(cc|peak)-soon$/, also: /\bglobal\b/ },
  { word: /^soon$/, kind: /^(cc|peak)-soon$/, also: /\b(cc|peak) soon global\b/ }, // so sucht das Modell des Bots danach
  { word: /^(stamina|ausdauer|energy|energie)$/, kind: /^player$/ },
  { word: /^(teams?|line-?ups?|aufstellung(en)?|teammates?|mitspieler|around|fits?|passt|passen)$/, kind: /^(tiertest|peak-why)$/, one: true, not: GIVES },
  { word: /^(tiers?|tierlist|tierliste|ranks?|ranking)$/, kind: /^(tiertest|peak-tier)$/, alone: true },
  { word: /^scor(e|es|ed)$/, kind: /^tiertest$/, alone: true }, // "highest CC score with SSR Aran": wie weit sein eigenes Bestteam kommt
  // Bei einer neuen oder kommenden Karte gehört dazu, was sie den heutigen Bestteams in Global bringt (soon)
  { word: /^(worth|pull(ing)?|lohnt|ziehen|holen)$/, kind: /^(tiertest|peak-tier|(cc|peak)-soon)$/, alone: true },
  { word: /^(sav(e|ing)|(auf)?spare?n?)$/, kind: /^(tiertest|peak-tier|(cc|peak)-soon)$/, also: SAVES, alone: true },
  { word: /^(strong|stark|viable|useful|usable|brauchbar|rated)$/, kind: /^(tiertest|peak-tier)$/, alone: true }, // "how strong is Bokuto BB in peak"
  // "when does Bokuto SCF come to Global": Die Termine stehen auf seiner eigenen Seite
  { word: /^(when|wann|releas\w*|comes?|coming|kommt|kommen|erschein\w*|datum)$/, kind: /^player$/, alone: true },
];
// GAINQ: Was bringt mir die Karte? "how strong is Hanamaki BB", "is he stronger than my cards", "does my team get stronger with Bokuto", "would he be an upgrade". Nicht: "who made Kuroo
// stronger", "strong team with Bokuto", "how much gold to upgrade Bokuto". GAINNO: ein Teil der Karte oder ihr Verlauf im Match
const GAINQ = /\bteams?\b.*\b(stronger|starker)\b|\b(stronger|starker)\b.*\bteams?\b|\bhow (much )?strong(er)?\b|\bwie (viel )?stark(er)?\b|^(is|are|ist|sind)\b.*\b(strong(er)?|stark(er)?)\b(?! teams?)|\b(an?|big|huge|real|good|much of an|worth the|eine?|grosse\w*|gute\w*|echte\w*) upgrade\b|(?<!\b(to|should|can|could|do|must|i|we|you|ich|man) )upgrade (for|over|compared|fur|gegenuber)\b|\b(makes?|macht|machen) (me|us|mich|uns|(my|our|mein\w*|unser\w*) (\S+ )?(cards?|karten|account|konto|line-?up|aufstellung|roster|squad)) (\S+ )?(stronger|starker|better|besser)\b/;
const GAINNO = /\b(awaken\w*|erwach\w*|skills?|ult\w*|buffs?|stack\w*|memor\w*|potentials?|coach\w*|r[1-6]|resonan[cz]\w*|moral\w*|match(es)?|rall(y|ies)|ballwechsel\w*|during|wahrend|late)\b|\bhow (much )?strong(er)? (does|do|can)\b(?!.*\bteams?\b).*\b(get|become)\b/;
const FORMW = /^(tests?|steps?|stufen?|list|liste|meta|why|warum|wieso)$/, WHYQ = /\b(why|warum|wieso|weshalb)\b/;
// Themen, die im Eintrag der Karte selbst stehen
const STILLW = /^(gut\w{0,2}|schlecht\w{0,2}|bad|still|noch|immer|now|jetzt|nowadays|currently|aktuell|derzeit|momentan|mittlerweile|inzwischen|anymore|even|really|wirklich|actually|any)$/; // "is Ushijima BB still good" fragt dasselbe wie "is Ushijima BB good"
const KIT = /^(skills?|s[1-5]|ults?|ultimates?|effects?|kit|fahigkeit(en)?|r[1-6])$/, MODE = /^(cc|peak|jp|japan|global)$/;
const STOP = new Set("mir dir uns the a an is are of for in on to and or with what which who how does do i my me you your it its be best good next get should can about from at this that ist der die das und oder ein eine wie was wer welche welcher mit von für im fur des dem den einen einem einer eines vom beim zum zur sind hat haben auf ich du man es kann kannst können welches welchen welchem mein meine meinen meinem meiner ins zu am bei neben sich beste besten bester bestes wen wem wessen whom whose where wo worauf darauf wofur wozu affect affects affecting affected influence influences beeinflusst beeinflussen".split(" "));
// "what's", "doesn't", "I'm", "Korai's": Nach norm stehen s, t und m einzeln da und zählten als eigenes Wort der Frage. "What's new" ist ein Titel
// Die Positionsbuchstaben aus dem Spiel stehen auch allein: "best S in peak", "which L is best", nicht "S tier"
const POSL = /\b(best|beste\w*|top|strongest|which|good|gute\w*) (s|l)\b(?![ -]?(tiers?|ranks?|rang)\b)/g;
const APO = /\b(what|who|how|where|when|it|that|there|here|let|he|she) s\b(?! new\b)|\b(?:don|doesn|didn|isn|aren|wasn|weren|can|won|couldn|shouldn|wouldn|haven|hasn) t\b|\b(i|you|we|they|he|she|it) (?:m|re|ve|ll|d)\b/g;
// gängige Abkürzungen der Varianten (wie auf der Seite)
const ALIASES = { __proto__: null, ws: "winter sports", wb: "winter break", scf: "school festival", te: "term-end", ff: "fireworks festival", spf: "sports festival", as: "after-school", bb: "blazing beach", hw: "halloween", flag: "school flag" };
// "WS" heißt auch Wing Spiker und "as" ist ein englisches Wort: Die Variante ist nur gemeint, wenn die Frage einen Spieler nennt, den es so gibt
// ("Korai WS", "Sugawara AS"), oder nach Banner, Bond oder Erscheinen fragt. Liefert die Wörter der Frage mit ausgeschriebenen Varianten
const EVENTQ = /\b(banner|bonds?|bindung(en)?|event|released?|comes?|coming|erschein\w*|kommt|kommen)\b/;
function expand(H, raw) {
  const q = raw.join(" "), has = (v) => H._cards.some((p) => p.v.join(" ") === v && p.who.some((w) => raw.some((t) => t.length > 2 && w.startsWith(t)))); // auch "Suga WS"
  return raw.flatMap((t) => {
    if (/^sr[1-6]$/.test(t)) return [t.slice(1)]; // "sr4" = Signature Resonance 4
    if (/^seijoh?$/.test(t)) return [t, "aoba", "johsai"];
    if (/^annehmer(in)?$/.test(t)) return ["receiver"]; // im Schlüssel stünde es auch bei "annehmen"
    if (/^krit(s|isch\w*)?$/.test(t)) return ["crit"]; if (t === "ausdauer") return ["stamina"]; if (/^(team)?moral$/.test(t)) return ["morale"]; // sonst findet die deutsche Frage andere Einträge als die englische
    const v = ALIASES[t]; if (!v || (t === "flag" && raw.includes("school"))) return [t];
    const full = words(v).join(" ");
    if (t === "ws" && !has(full) && !EVENTQ.test(q)) return [t];
    if (t === "as" && !has(full)) return [];
    return norm(v).split(/\s+/);
  });
}

// Welche der genannten Namen eine Person am genauesten nennen: ohne "Rintaro" neben "Numajiri", ohne "Miya" neben "Atsumu"
function precise(H, l) {
  const of = (t) => new Set(H._cards.filter((p) => p.who.includes(t)).map((p) => p.who.join(" "))), set = new Map(l.map((t) => [t, of(t)]));
  return l.filter((a) => !l.some((b) => set.get(b).size && set.get(b).size < set.get(a).size && [...set.get(b)].every((x) => set.get(a).has(x))));
}

// Einträge (Index) mit Schlüssel-Treffer bzw. Text-Treffer für ein Suchwort, gemerkt pro Instanz
function hits(H, t) {
  let r = H._hit.get(t);
  if (r) return r;
  const key = new Set(), txt = new Set();
  for (const [w, a] of H._kv) if (w.startsWith(t)) each(a, (i) => key.add(i));
  for (const [w, a] of H._tv) if (w.includes(t)) each(a, (i) => txt.add(i));
  r = { key, txt };
  if (H._hit.size > 2000) H._hit.clear();
  H._hit.set(t, r);
  return r;
}
// Einträge, in denen zwei Wörter hintereinander stehen, ebenso gemerkt (nur suchen, wo beide im Schlüssel oder beide im Text vorkommen)
function pairHits(H, a, b) {
  const p = `${a} ${b}`; let r = H._pair.get(p);
  if (r) return r;
  const A = hits(H, a), B = hits(H, b); r = new Set();
  for (const k of ["key", "txt"]) for (const i of A[k]) if (B[k].has(i) && !r.has(i) && (H.chunks[i]._k.includes(" " + p) || H.chunks[i]._t.includes(p))) r.add(i);
  if (H._pair.size > 2000) H._pair.clear();
  H._pair.set(p, r);
  return r;
}
export function prepare(DATA) { load(DATA); }
// CC-Gegner der Woche (weeks = in wie vielen Wochen): Woche ab Mo 09.11.2026 = Nekoma (Index 2), Wechsel montags um 06:00 UTC (wie CC_ANCHOR in wiki/lib/wiki.js)
const ccSchool = (H, now, weeks = 0) => (H.ccOrder || [])[((2 + weeks + Math.floor((now.getTime() - Date.UTC(2026, 10, 9, 6)) / (7 * 864e5))) % 8 + 8) % 8];

// Schulen in einer Frage. Im Club Contest spielt man jede Woche gegen eine Schule, man kann aber auch ihre Spieler aufstellen (Schulbonus). Je genannte Schule:
// foe = gegen sie wird gespielt ("vs Nekoma", "Nekoma week", "the boss is Nekoma", "defeat Nekoma"), own = ihre Spieler sind gemeint ("with Karasuno players",
// "Karasuno bonus"), weak = eher ihre Spieler ("best Karasuno team"), open = nichts davon ("best CC team Nekoma"). Bei weak und open zeigt die Suche beides, das Team
// gegen die Schule und die Schule selbst; nur die Reihenfolge ist anders. Direkt hinter "gegen" reicht das erste Wort ("Team gegen Date")
const GAP = "(?: (?:s|an?|the|this|next|our|my|der|die|das|den|dem|dies\\w*|na?e?chste\\w*|unser\\w*|is|ist|are|sind|of|von|from|aus|for|fur|to|zu|school|schule|specialty|teams?|mannschaft\\w*|club|contest|cc|now|currently|jetzt|gerade|again|i|ich|we|wir|you|man|full|mono|all|alle\\w*|only|nur|pure|strong|stark\\w*|players?|spielern?|cards?|karten)){0,4}";
const FILL = "(?: (?:only|nur|all|alle\\w*|my|meine\\w*|the|some|full|sp|ur|ssr|sr|players?|spielern?|cards?|karten|members?|of|from|von|aus|\\d+)){0,3}";
const MODES = "(?: (?:cc|club contest|peak|pvp|best|beste|good|gute|meta|global|jp|japan|attack|defen[sc]e|angriffs?|abwehr|power|quick|receive|block))*";
const BOSS = "(?:boss|opponents?|gegners?|enem(?:y|ies)|rivals?|week|woche)", BOSSW = new RegExp(`\\b${BOSS}\\b`);
const ROLES = [
  ["foe", (S, first) => `\\b(?:against|vs|versus|gegen)${GAP} ${first}\\b`],
  ["own", (S) => `\\b(?:with|mit|using|uses|aus|only|nur|mono|all|full|around|every(?:one|body) is|alle sind)${FILL} ${S}\\b|\\b${S}${FILL} (?:players?|cards?|spielern?|karten|members?|only|mono|(?:school )?bon(?:us|uses|ds?)|boni|schulbon\\w+)\\b`],
  ["foe", (S) => `\\b(?:${BOSS}|counters?|kontert|beat(?:s|ing)?|facing|face|fight(?:ing)?|defeat(?:ing)?|besieg\\w+|schlag\\w+)${GAP} ${S}\\b|\\b${S}(?: s)?(?: (?:this|next|dies\\w*|na?e?chste\\w*|school|schule))* (?:${BOSS}|bosses|weeks|wochen)\\b|\\b${S} (?:zu )?(?:besiegen|schlagen|beat|defeat)\\b|\\b${S} (?:is|are|ist|sind|as|als)${GAP} ${BOSS}\\b`],
  ["weak", (S) => `\\b(?:of|from|von|um|use|play|playing|have|spiele|habe)${FILL} ${S}\\b|\\b${S}${MODES} ${TEAMN}\\b`],
];
const WHOQ = /\b(cards?|players?|members?|karten|spieler\w*|setters?|liberos?|blockers?|spikers?|hitters?|zuspieler|angreifer|best|beste\w*|strongest)\b/;
const WHENQ = /\b(boss|week|woche|dran)\b|\b(opponents?|gegner|schule)\b.*\b(after|nach|comes?|kommt|order|reihenfolge)\b|\bopponent school\b/;
// (mit nichts anderem in der Frage: "Reihenfolge der Wechsel im CC" und "how does rotation work in cc" wollen etwas anderes)
const PLANW = /^(cc|club|contest|boss(es)?|opponents?|gegner|schools?|schulen?|order|rotation|reihenfolge|schedule|plan|next|nachste\w*|kommende\w*|upcoming|current|aktuelle\w*|this|weeks?|wochen?|after|nach|list|liste|all|alle|when|wann)$/;
const DATEW = /^(\d+|now|today|tomorrow|currently|heute|jetzt|gerade|morgen|month|monat|years?|jahr|jan(uary|uar)?|feb(ruary|ruar)?|march|marz|april|may|mai|june?|juni|july?|juli|aug(ust)?|sep(t|tember)?|o[ck]t(ober)?|nov(ember)?|de[cz](ember)?)$/;
const PLANQ = /\b(next|nachste\w*|kommende\w*) (?:cc |club contest )?(?:opponent|gegner|boss|school|schule)\b|\b(?:cc|club contest|boss|opponents?|gegner|schools?|schulen?)\b.*\b(?:order|rotation|reihenfolge|schedule)\b|\b(?:order|rotation|reihenfolge|schedule)\b.*\b(?:cc|club contest|boss|opponents?|gegner|schools?|schulen?)\b/;
// Ohne das Wort Team nur, wenn gefragt ist, wie man gewinnt oder wen man nimmt: "How do I beat Nekoma", "who is good for Nekoma week". "What week is Nekoma" und
// "Nekoma boss skills" fragen nach dem Plan oder dem Gegner selbst
const SELF = (name) => new RegExp(`\\b(?:does|can|has|have|is|are|hat|kann|ist|sind)(?: the| der| die| das)? ${norm(name)}(?: s)?(?: school| schule)? (?:boss|team|blockers?)\\b`); // "how strong is the Nekoma boss", "does Nekoma boss have good receive"
const PLAYQ = /\b(against|vs|versus|gegen|beat\w*|counters?|kontern?t?|defeat\w*|win|wins|gewinn\w*|besieg\w*|schlag\w*|use|using|bring|play|run|take|nehmen|nehme|spielen|einsetzen|good|gute?|best|beste\w*|strong\w*|stark\w*|cards?|karten|players?|spieler|for|fur)\b/;
// Spitznamen einer Schule. "Seijoh" steht auch in Bond-Namen, als Suchwort bleibt es deshalb erhalten (expand)
const NICK = /\bseijoh?\b|\baoba josai\b/g, NICKW = /^(seijoh?|josai)$/;
function schoolsIn(H, text) {
  const q = ` ${text.replace(NICK, "aoba johsai").replace(/-/g, " ")} `, out = [];
  for (const name of H._schools) {
    const S = norm(name), first = words(name)[0], role = ([r, re], i) => (i ? q.includes(` ${S} `) : true) && new RegExp(re(S, first)).test(q) && r;
    const as = ROLES.map(role).find(Boolean) || (q.includes(` ${S} `) ? "open" : "");
    // Schulen ohne Specialty sind im Club Contest nie der Gegner
    if (as) out.push({ name, as: (H.ccSpec || {})[name] ? as : "own" });
  }
  // "against Nekoma and Karasuno", "Nekoma and Karasuno weeks": beide sind Gegner. Sonst geht es bei mehreren Schulen um ihre Spieler ("Karasuno and Nekoma players")
  const with1 = (x) => x.as === "open" && out.some((y) => y.as === "foe" && new RegExp(`\\b(?:${norm(x.name)} (?:and|or|und|oder) ${norm(y.name)}|${norm(y.name)} (?:and|or|und|oder) ${norm(x.name)})\\b`).test(q));
  return out.length > 1 ? out.map((x) => ({ ...x, as: x.as === "foe" || with1(x) ? "foe" : "own" })) : out;
}
// Fragt ein Satz mit Schule oder Specialty nach einem ganzen Team? Nur, wenn außer "Team" lauter Wörter vorkommen, die nichts Eigenes fragen ("What's a strong team vs
// Nekoma?", "How do I beat Nekoma?"). Sonst geht es um Karten, eine Position, eine Wirkung oder eine Regel ("Which cards heal the team in Nekoma week", "How does the Karasuno bonus work for the team")
// Zwei Karten im Vergleich: CMPQ = so vergleicht man, NOVS = dann geht es um Mitspieler und Coach, CMPW = was in "which Kageyama is better" noch dastehen darf
const CMPQ = /\b(or|oder|vs|versus|better|stronger|besser|starker|best|beste\w*|differen\w*|unterschied\w*|compar\w*|vergleich\w*|replac\w*|ersetz\w*|swap\w*|switch\w*|tausch\w*|instead|statt)\b/, NOVS = /\b(teammates?|partner\w*|mitspieler|fits?|passt|passen|(?<!\b(?:replac\w*|ersetz\w*|compar\w*|vergleich\w*)\b.*)(?:with|mit)|coach|trainer|bonds?|rotation)\b/;
const BOTHW = /^(can|could|may|is|are|be|sein|it|its|possible|allowed|moglich|erlaubt|kann|konnen|darf|durfen|geht|gehen|works?|funktioniert|why|warum|not|nicht|t|cannot|do|does|i|we|you|ich|wir|man|to|use|using|play|playing|run|put|place|field|have|nutzen|benutzen|spielen?|aufstell\w*|stellen|haben|einsetzen|both|two|2|2x|beide\w*|zwei|twice|times?|doppelt|zweimal|of|the|my|his|der|die|das|den|von|mein\w*|cards?|versions?|karten|fassungen|versionen|and|und|plus|with|mit|as|wie|together|zusammen|gleichzeitig|at|once|same|one|single|an?|in|im|on|auf|time|zur|selben|gleichen|eine[mnrs]?|teams?|line-?ups?|lineup|squad|aufstellung|court|feld|cc|peak|club|contest|global|jp|japan)$/;
const CMPW = /^(better|strong\w*|besser|stark\w*|use|play|run|pick|choose|take|nehm\w*|spiel\w*|benutz\w*|versions?|fassung\w*|one|new|neue\w*|old|alte\w*|good|gut\w*|right|now|jetzt|aktuell)$/;
const PLAINW = new Set("aus only nur mono full around strong stronger top solid ideal perfect optimal great right proper recommended recommend recommendation suggest suggestion use using used play playing run take bring need needed build make setup comp comps composition field counter counters beat beats beating win wins winning defeat defeating fight fighting face facing effective please pls bitte now today current this these here there one everyone if where s t re starke starkes starker starken optimales optimale perfektes perfekte ideales ideale richtiges richtige passendes passende empfehlung empfiehlst empfehlen spielen spiele nehmen nehme nimmt brauche brauch brauchen bauen baue aufstellen stellen einsetzen kontern kontert schlagen schlage schlagt besiegen besiege gewinnen gewinnt gewinne gegen vs versus against jetzt heute aktuelle aktuelles hier we our unser unsere wir team teams lineup lineups line-up up line aufstellung aufstellungen club contest season saison attack defense defence angriff abwehr power quick receive block boss opponent opponents gegner enemy week woche school schule next nachste nachsten nachster naechste naechsten".split(" "));

// "what is the best defense in peak", "beste Abwehr": gemeint ist das ganze Team, auch wenn das Wort fehlt (sonst standen die Ranglisten der einzelnen Karten vorn)
const SIDEW = "defen[cs]es?|abwehr|verteidigung(?:en)?|offen[cs]es?|attacks?|angriffe?";
const SIDEQ = new RegExp(`^(?=.*\\b(?:best|strongest|top|beste\\w*|starkste\\w*)\\b)(?=.*\\b(?:peak|pvp|arena|defen[cs]es?|abwehr|verteidigung(?:en)?)\\b)(?=.*\\b(?:${SIDEW})\\b)(?:(?:what|whats|which|is|are|the|s|was|welche\\w*|ist|sind|die|der|das|best|strongest|top|beste\\w*|starkste\\w*|peak|pvp|arena|global|jp|japan\\w*|in|im|on|for|fur|right|now|current\\w*|jetzt|aktuell\\w*|meta|${SIDEW})(?: |$))+$`);
const sideTeam = (q) => q.replace(new RegExp(`\\b(?:${SIDEW})\\b`), (w) => `${/^off/.test(w) ? "attack" : w} team`);

export function searchWiki(DATA, query, max = 5, now = new Date()) {
  const H = load(DATA); if (!H) return "The wiki data is not available.";
  const q = halfNames(H, without(H, forTeam(realNames(H, norm(String(query).slice(0, 600)).replace(/\s+/g, " ").trim())))).replace(/\bmem(s?)\b/g, (m, x) => (x ? "memories" : "memory")).replace(/\bdate ?(tech|kou?)\b/g, "date kogyo").replace(/^(?=.*\b(?:sp|select|banner)\b)(.*)\bwhich one\b/, "$1which one choose").replace(/\b(wofur|wozu)\b(.*) gut$/, "$1$2").replace(/\bschlag(?:e|t|st|en)\b(.*?) auf(?= (?:im|in|bei|beim|am|und|oder|wenn)\b|$)/, "aufschlag$1").replace(SIDEQ, sideTeam); // "free SP which one": die Auswahl. "wozu ist X gut": das "gut" ist keine Wertung. "Wer schlägt auf" ist der Aufschlag, "X schlägt Y" nicht
  // "Block-Skill", "SP-Karten", "CC-Team": Steht das Wort so in keinem Schlüssel, zählen seine Teile (vorher: kein einziger Treffer)
  const toks = expand(H, q.replace(APO, "$1$2").replace(/\b(\S+) s\b/g, (m, w) => (H._names.has(w) ? w : m)).replace(POSL, (m, a, b) => `${a} ${b === "s" ? "setter" : "libero"}`).split(/\s+/).filter((t) => t && !STOP.has(t)).map((t) => bare(H, t)))
    .flatMap((t) => (t.includes("-") && !hits(H, t).key.size ? t.split("-").filter((x) => x && !STOP.has(x)) : [t]));
  if (!toks.length) return "Empty search.";
  if (toks.length > 12) toks.splice(0, toks.length, ...new Set(toks)); // Lange Eingaben: jedes Wort zählt einmal
  toks.length = Math.min(toks.length, 24); // ein ganzer Aufsatz als Suche kostet sonst Sekunden
  const res = [], rest = [], N = H.chunks.length;
  // seltene Wörter zählen mehr: "trial" (in wenigen Einträgen) mehr als "specialty" (in fast jedem Spieler)
  const idf = (t) => {
    if (FILLW.has(t)) return 0.35;
    if (!H._df.has(t)) { const h = hits(H, t); H._df.set(t, new Set([...h.key, ...h.txt]).size); }
    return Math.min(2, Math.max(0.35, Math.log((N + 1) / (H._df.get(t) + 1)) / 3));
  };
  const W = toks.map(idf), onlyFill = toks.every((t) => FILLW.has(t));
  const TH = toks.map((t) => hits(H, t)), PH = toks.slice(1).map((t, i) => pairHits(H, toks[i], t));
  const modeCC = /\b(cc|club)\b/.test(q), modePeak = /\b(peak|pvp|arena)\b/.test(q);
  // Genannte Namen. "Rintaro Numajiri" meint nur ihn, nicht auch Rintaro Suna: Nennt ein anderes Wort die Person genauer, zählt der gemeinsame Name nicht
  const named = toks.filter((t) => H._names.has(t)), subq = SUBASK.test(q), asked = precise(H, named), names = (c) => asked.some((t) => c._who.includes(t));
  // "Set Boost: Kenjiro Shirabu" ist der Name EINER Memory (hier die der SSR), nicht die Frage nach Shirabu. Ohne das kam die Memory seiner höchsten Seltenheit
  const memos = asked.length && /\bboost\b/.test(q) ? H.chunks.map((c, i) => [i, c]).filter(([, c]) => c.kind === "memory" && c._for && c._for.some((t) => asked.includes(t)) && ` ${q} `.includes(` ${norm(c.title.split(":")[0]).replace(/\s+/g, " ").trim()} `)) : [];
  const longest = Math.max(0, ...memos.map(([, c]) => c.title.indexOf(":"))), exactMemo = memos.filter(([, c]) => c.title.indexOf(":") === longest), memo = exactMemo.length === 1 ? exactMemo[0][0] : -1;
  // same = die Karten, auf die alle genannten Namen passen; keine = mehrere Spieler sind genannt
  const same = asked.length ? H._cards.filter((p) => asked.every((a) => p.who.includes(a))) : [], several = asked.length > 1 && !same.length;
  const parts = toks.flatMap((t) => t.split("-")), said = asked.length ? TOPIC.filter((x) => parts.some((t) => x.word.test(t)) && (!x.also || x.also.test(q, H)) && !(x.not && x.not.test(q)) && !(x.one && several)) : [], topic = said.some((x) => !x.alone) ? said.filter((x) => !x.alone) : said;
  // Welche Karten eines Namens gemeint sind: nach der Variante ("Tanaka Sakura"), sonst nach der Seltenheit ("Kita SSR"); leer = nichts dazu gesagt
  // Nennt sie mehrere Karten, zählt die Seltenheit, die direkt am Namen steht ("SSR Aran … SP Ushijima" meint nicht den Aran der SP), nur ohne eine solche jede genannte
  const w0 = q.split(/[\s-]+/), nameAt = (i) => { const t = w0[i] && bare(H, w0[i]); return t && H._names.has(t) ? t : null; }, rarAt = (i) => (w0[i] && w0[i].length > 1 && RARW.has(w0[i]) ? w0[i] : null);
  const rarOf = (a) => w0.flatMap((_, i) => { const l = H._cards.filter((p) => p.who.includes(a)), his = (j) => l.some((p) => p.who.includes(nameAt(j)) || p.v.includes(w0[j])); if (nameAt(i) !== a) return [];
    let x = i, y = i; while (his(x - 1)) x--; while (his(y + 1)) y++; return [rarAt(x - 1) || (!/^(tickets?|banners?|pulls?)$/.test(w0[y + 2]) && !nameAt(y + 2) && rarAt(y + 1))].filter(Boolean); });
  // "Korai Winter Sports or Sugawara": Die Fassung steht direkt hinter Korai, Sugawara kommt erst danach, seine ist also nicht genannt. "Hinata and Kageyama Jazz" meint beide
  const seq = several && /\b(or|oder|vs|versus|better|stronger|besser\w*|starker\w*|than|als)\b/.test(q) && !TEAMW.test(q) ? expand(H, q.split(/\s+/).map((t) => bare(H, t))).flatMap((t) => t.split("-")) : [];
  const foreign = (p, a) => { const at = seq.flatMap((_, i) => (p.v.every((x, k) => seq[i + k] === x) ? [i] : [])); return at.length > 0 && at.every((i) => i > 0 && H._names.has(seq[i - 1]) && !p.who.includes(seq[i - 1]) && !seq.slice(0, i).includes(a)); };
  const rar = toks.filter((t) => t.length > 1 && RARW.has(t)), meant = new Map(asked.map((a) => {
    const l = H._cards.filter((p) => p.who.includes(a)), v = ofVersion(l, parts).filter((p) => !several || !foreign(p, a)), at = several && new Set(rar).size > 1 ? rarOf(a) : [];
    return [a, v.length ? v : l.filter((p) => (at.length ? at : rar).includes(p.r))];
  }));
  // Dieselben Karten, ohne Angabe die mit der höchsten Seltenheit (wie versionNote)
  const picks = (a) => { const l = H._cards.filter((p) => p.who.includes(a)), r = (p) => RANK[p.r.toUpperCase()] ?? 9, top = Math.min(...l.map(r)); return meant.get(a).length ? meant.get(a) : l.filter((p) => r(p) === top); };
  const isOne = (title) => asked.some((a) => picks(a).some((p) => p.title === title));
  // Eintrag zu einem gefragten Thema: im genannten Modus, bei den Potentials mit "why" die Begründung, sonst der Build
  const mode = (c) => modeCC === modePeak || modePeak === /^peak/i.test(c.title);
  const onTopic = (c) => topic.some((x) => x.kind.test(c.kind)) && mode(c) && (!/^cc-pot/.test(c.kind) || WHYQ.test(q) === (c.kind === "cc-potwhy"));
  // Nur eine Karte und höchstens ein Thema ("Shirabu BB skills", "Bokuto SCF memory", "Tanaka Sakura R4"): Ihr eigener Eintrag steht vorn, keine Regel, in der sie nur vorkommt
  const mine = [...meant.values()].flat(), cards = new Set(mine.map((p) => p.title));
  // Ausdrücklich genannte Karten eines Spielers: jede Fassung und jede Seltenheit, die an seinem Namen steht ("Kuroo Flag and Kuroo FF", "Kita FF or the SSR Kita", "Lev TE or the SSR one").
  // "SP Bokuto" allein nennt eine, auch wenn er zwei SP-Karten hat, "UR tickets for Bokuto" keine und "is there a better SSR than Kita FF" irgendeine SSR
  const him = asked.length && !several ? H._cards.filter((p) => p.who.includes(asked[0])) : [], ONE = `(?:${asked[0]}|one|version|fassung|card|karte)`;
  const itsR = (r) => new RegExp(`\\b${r} ${asked[0]}\\b|\\b(?:the|his|der|die|den|seine) ${r} ${ONE}\\b|\\b${asked[0]} ${r}\\b(?! (?:tickets?|banners?|pulls?)\\b)|\\b(?:or|oder|vs|versus|than|als) (?:the |der |die |den )?${r}$`).test(q);
  const byV = ofVersion(him, parts), byR = him.filter((p) => rar.includes(p.r) && itsR(p.r) && !byV.some((m) => m.r === p.r));
  const pair = [...new Set([...byV, ...byR])], twoOf = new Set(byV.map((p) => p.title)).size + new Set(byR.map((p) => p.r)).size > 1;
  // Nennt die Frage die Fassung ("does my team get stronger with Bokuto ScF"), sind seine anderen Karten nicht gemeint. Ihre Einträge nennen ihn aber auch und standen dann davor
  const others = /\b(normal\w*|old|older|alte\w*|other|andere\w*|versions?|fassung\w*|both|beide\w*)\b/.test(q) ? new Set() : new Set(asked.flatMap((a) => (meant.get(a).length ? H._cards.filter((p) => p.who.includes(a) && !cards.has(p.title) && !rar.includes(p.r)).map((p) => p.title) : [])));
  const plain = same.length > 0
    && parts.every((t) => named.includes(t) || rar.includes(t) || KIT.test(t) || MODE.test(t) || STILLW.test(t) || (topic.length && (FORMW.test(t) || LISTW.has(t))) || TOPIC.some((x) => x.word.test(t) && (!(x.also === SAVES || x.also === AIMQ) || x.also.test(q, H))) || mine.some((p) => p.v.includes(t)) || same.some((p) => p.who.includes(t)));
  const own = (c) => !names(c) || (cards.size && !cards.has(baseTitle(c.title))) ? 0 : c.kind === "player" || onTopic(c) ? (/-soon$/.test(c.kind) && !/\bvalue\b/.test(q) ? 20 : 40) : !topic.length && /^(tiertest|peak-tier)$/.test(c.kind) && mode(c) ? 20 : 0; // nur der Name: dazu die Bewertung in CC und Peak
  // Ein ganzes Team ist gefragt: die Bestteams des genannten Modus und der Region (ohne Angabe Global). Im CC gegen die genannte Specialty, sonst gegen
  // den Gegner dieser Woche; ist kein Modus genannt, dazu das beste Peak-Team. "Best team against the boss this week" zeigt vorn, welche Schule das ist
  const schoolNamed = H._schools.some((x) => ` ${q} `.includes(` ${norm(x)} `));
  const spec = H.ccSpec || {}, vs = AGAINST.test(q), schools = asked.length ? [] : schoolsIn(H, q), as = (...l) => schools.filter((x) => l.includes(x.as)).map((x) => x.name);
  const rivals = as("foe"), [rival] = rivals, mates = as("own", "weak", "open"), vsSpec = vs && !rival && (q.split(AGAINST).pop() || "").replace(TEAMW.test(q) ? /$^/ : /\b(power|quick)[ -](attack\w*|spike\w*|angriff\w*)/g, "").split(/[\s-]+/).find((t) => /^(power|quick|receive|block)$/.test(t)); // "against quick attacks" meint die Angriffe
  // "best power team": im CC das Team mit dieser Specialty, also das gegen die Schule, die sie kontert. "Peak meta JP attack team #12": genau dieses
  const kind = (q.match(OWNSPEC) || q.match(OWNSPEC2) || []).slice(1).find((x) => /^(power|quick|receive|block)$/.test(x)), beats = kind && norm(Object.keys(H.ccCounter || {}).find((x) => norm(H.ccCounter[x]) === kind));
  const nr = (String(query).match(/#\s?(\d{1,2})\b/) || q.match(/\b(?:teams?|platz|rank|nr|no|number|nummer)\s+(\d{1,2})\b/) || [])[1];
  // teamQ = ein ganzes Team ist gefragt, dann bleiben Listen, Ranglisten und Regeln weg. Fragt jemand nach Karten für ein Team gegen eine Schule, kommt das Bestteam nur dazu
  const schoolw = new Set(schools.flatMap((x) => words(x.name))), ofSchool = (t) => schoolw.has(t) || (schoolw.has("johsai") && NICKW.test(t));
  const pure = () => q.split(/[\s-]+/).every((t) => !t || STOP.has(t) || PLAINW.has(t) || LISTW.has(t) || MODE.test(t) || RARW.has(t) || ofSchool(t));
  // ("best setter against Date Tech", "what is good against Block": ebenso, auch ohne das Wort Team)
  const team = !asked.length && !NOTEAM.test(q) && (TEAMW.test(q) || (!!rival && PLAYQ.test(q) && !SELF(rival).test(q) && pure()) || (!!rival && WHOQ.test(q) && RATEQ.test(q)) || (!!vsSpec && !SPECVS.test(q) && pure())), teamQ = team && (TEAMQ.test(q) || (pure() && (!!rival || !!vsSpec || !GIVEQ.test(q)))), best = new Map();
  const want = (t, pts, exact) => { const i = H.chunks.findIndex((c) => (exact ? c.title === t : c.title.startsWith(t))); if (i >= 0) best.set(i, pts); return i; }, boss = BOSSW.test(q) || NEXTW.test(q);
  // Der Eintrag jeder genannten Schule gehört dazu, auch ohne Team. Fragt jemand nach ihren Spielern ("best Nekoma setter"), steht er weit vorn, sonst bleibt die Liste
  // oder Regel zur Frage vorn ("Which Karasuno bond gives team morale")
  for (const x of schools) if (x.as !== "foe" || !team) want(`${x.name} (school)`, !teamQ ? (x.as === "foe" ? 8 : BESTQ.test(q) || RANKQ.test(q) ? 36 : WHOQ.test(q) ? 20 : 14) : x.as === "open" ? 30 : 36);
  // Wann welche Schule dran ist: "When is Nekoma week", "opponent school after Nekoma". "Which Nekoma cards lower the opponent's block" fragt nicht danach
  const after = schools.some((x) => new RegExp(`\\b(?:after|nach)(?: the| der| die)? ${norm(x.name)}\\b`).test(q)); // "who comes after Nekoma", nicht "what does Nekoma do after a timeout"
  if ((!team || rival) && !asked.length && (after || (PLANQ.test(q) && q.split(/[\s-]+/).every((t) => !t || STOP.has(t) || PLANW.test(t) || MODE.test(t) || DATEW.test(t))) || (WHENQ.test(q) && (schools.length || /\b(school|schule)\b/.test(q))))) want("Club Contest opponent school of the week", team ? 14 : after ? 34 : 20);
  // "cc opponent", "who is the opponent in cc today": der Plan, nicht die Listen, wer den Gegner schwächt
  const said1 = q.split(/[\s-]+/).filter((t) => t && !STOP.has(t)), oppQ = !asked.length && !modePeak && /\b(opponents?|gegner)\b/.test(q) && said1.every((t) => PLANW.test(t) || MODE.test(t) || DATEW.test(t) || FILLW.has(t) || LISTW.has(t));
  if (oppQ) want("Club Contest opponent school of the week", 40);
  if (asked.length && toks.some((t) => /^(coach|trainer)$/.test(t))) want("Best coaches in Club Contest and Peak", 12); // "which coach for Bokuto": Welcher passt, hängt am Team
  // ("Power or Quick": nur, wenn sonst nichts dasteht. "does the libero receive or block" fragt nach etwas anderem)
  const SPECN = /^(spe[cz]iali?t\w*|power|quick|receive|block)$/, specOnly = toks.every((t) => SPECN.test(t) || FILLW.has(t) || LISTW.has(t));
  if (!team && (SPECVS.test(q) || (specOnly && (toks.every((t) => !SPECN.test(t) || /^spe/.test(t)) ? toks.some((t) => SPECN.test(t)) : /\b(or|oder)\b/.test(q) && toks.filter((t) => SPECN.test(t)).length > 1)))) want("Checked rule: How much does the lineup specialty bring?", 30);
  // "Lohnt sich R4?", "Which card needs R4": ohne Namen die Übersicht, ob R2 reicht. "Does Lev need stamina": zu seinen Skills die allgemeine Regel
  const RES = /^(r[1-6]|resonan[cz]\w*)$/;
  const resQ = !asked.length && toks.some((t) => RES.test(t)) && toks.every((t) => RES.test(t) || FILLW.has(t) || LISTW.has(t) || RARW.has(t) || MODE.test(t) || AGAINST.test(t) || /^(difference|unterschied|enough|genug|reicht|means?|bedeutet|levels?|steps?|stufen?|guide|important|wichtig|effects?)$/.test(t));
  if (resQ && (/\b(lohn\w*|worth|need\w*|brauch\w*|first|zuerst|better|besser|enough|genug|reicht)\b/.test(q) || toks.filter((t) => RES.test(t)).length > 1)) { want("Resonance steps: is R2 enough", 36); want("Checked rule: How many copies", 16); want("Checked rule: How are R1 to R6 counted", 18); }
  else if (resQ && !LISTQ.test(q)) { want("Checked rule: How are R1 to R6 counted", 40); want("Checked rule: How many copies", 26); want("Resonance steps: is R2 enough", 20); } // "what is resonance", "what does R4 do"
  // (lead = auch vor den Einträgen der gemeinten Karte, siehe versionNote)
  const lead = new Set(); if (asked.some((a) => H._cards.some((p) => p.who.includes(a))) && toks.some((t) => /^(stamina|ausdauer)$/.test(t))) { want("Checked rule: How does stamina work in a match?", 24); for (const i of best.keys()) lead.add(i); }
  // Ein eingefügter Kartenbogen ("RYUNOSUKE TANAKA SSR | WS | Lv80 | Memory: … | Bond: Kiyoko's Knights"): zuerst die Karte, dann ihre Potentials und Memorys, nicht jeder Bond, der dasteht
  const sheet = String(query).split("|"), of1 = sheet.length > 3 ? asked.find((a) => words(sheet[0]).some((w) => bare(H, w) === a)) : null;
  if (of1) for (const p of picks(of1).slice(0, 1)) [p.title, `CC potentials: ${p.title}`, `CC memory test: ${p.title}`].forEach((t, i) => { const j = want(t, 180 - i, true); if (j >= 0) lead.add(j); });
  if (asked.length && toks.some((t) => /^(fragments?|fragmenten?|shards?|splittern?)$/.test(t))) lead.add(want("Checked rule: How many fragments do I need for a card", 45)); // "daichi fragments", "where to farm aone fragments"
  // Überblicke und Kaufberatung (OVER, BUYV oben)
  const neutral = (t) => FILLW.has(t) || LISTW.has(t) || MODE.test(t) || /^(whats|challenge|contest|club|pvp|arena|overview|uberblick|they|them|than|als|means?|bedeutet|heisst|important|importance|wichtig|value|effects?|impact|useful|sinnvoll)$/.test(t), expl = EXPLQ(q), free = !asked.length && !schools.length && !team;
  // "should I skip Bokuto ScF", "is Terushima FF good for Global", ohne "worth", "pull" oder "save for" (die stehen in TOPIC): Was eine neue oder kommende Karte den heutigen Bestteams in Global bringt
  // (nennt sie die ganze Fassung und "Global", steht dieser Wert vor den eigenen Einträgen der Karte)
  const forGlobal = /\bglobal\b/.test(q) && /\b(good|worth|gut|lohnt\w*|useful|strong|stark|pull|skip|buy|get|holen|ziehen)\b/.test(q);
  // "compare Sakusa with Bokuto beach": Die Karten beider stehen vorn, auch wenn die Messungen des einen das andere Wort öfter nennen. „wer ersetzt X und Y“ sucht den Ersatz, „wer ist besser“ die Bewertung
  if (several && !topic.length && !team && !TEAMW.test(q) && /\b(compar\w*|vergleich\w*|replac(?:e|es|ing)|ersetz(?:e|en|te?))\b/.test(q) && !/\b(who|whom|which|what(?!(?: \w+){0,4} (?:if|when)\b)|wer|wen|wem|was(?!(?: \w+){0,4} (?:wenn|falls)\b)|welche\w*)\b.*\b(replac|ersetz|better|stronger|besser|starker|staerker)/.test(q)) for (const a of asked.slice(0, 3)) for (const p of picks(a).slice(0, 1)) want(p.title, 40);
  if (asked.length && !several && (!plain || forGlobal) && !topic.some((x) => x.kind.test("cc-soon")) && !/\b(jp|japan)\b/.test(q) && !NOCARD.test(q) && (toks.some((t) => /^(skip\w*|global)$/.test(t)) || (GAINQ.test(q) && !GAINNO.test(q))))
    for (const p of asked.flatMap(picks).slice(0, 2)) for (const m of modePeak === modeCC ? ["CC", "Peak"] : modePeak ? ["Peak"] : ["CC"]) want(`${m} value for Global: ${p.title}`, plain ? 45 : 13, true); // genau diese Karte: Der Anfang allein träfe bei "Bokuto UR" den Eintrag der SP-Karte
  // "what counters Power": welche Specialty und was sie bringt. "which coach against Block" fragt nach mehr
  if (vsSpec) want("Checked rule: How much does the lineup specialty bring?", !TEAMW.test(q) && toks.every((t) => SPECN.test(t) || AGAINST.test(t) || neutral(t)) ? 45 : 9);
  // "Ausdauer auffüllen", "how do I save stamina in CC": erst wer Ausdauer gibt oder spart, dann wie sie funktioniert
  if (free && /\b(stamina|ausdauer)\b/.test(q) && toks.every((t) => /^(stamina|ausdauer)$/.test(t) || STAMV.test(t) || neutral(t))) { const v = toks.some((t) => STAMV.test(t)); want("List: stamina", v ? 60 : 10); want("Checked rule: How does stamina work", v ? 12 : 40); }
  if (free) for (const o of OVER) if (!(o.not && o.not.test(q)) && !(o.also && !o.also.test(q)) && toks.some((t) => o.word.test(t)) && toks.every((t) => o.word.test(t) || o.rest.test(t) || neutral(t))) want(o.title, 60);
  // (names = Kartennamen dürfen dastehen, und der Eintrag steht vor denen der Karte. Ohne einen Namen muss die Frage zu names passen)
  const tops = []; for (const x of START) {
    if (!(free || x.any || (x.team && !asked.length && !schools.length)) || !x.ask.test(q) || (x.not && x.not.test(q)) || (x.names && !asked.length && !x.names.test(q))) continue;
    if (x.say && !toks.every((t) => x.say.test(t) || neutral(t) || (x.names && (H._names.has(t) || (asked.length && H._vars.has(t)))))) continue;
    for (const [t, pts] of x.want) { const i = want(t, pts); tops.push(i); if (x.names && i >= 0) lead.add(i); }
  }
  // Anleitung zu einer Seite des Hubs (need = ihr Name oder eine Frage, die nur sie beantwortet): "how do I save my team", "which team can I build with my cards"
  if (!asked.length) H.chunks.forEach((c, i) => { if (c.kind === "help" && c._need.length && !best.has(i) && c._need.every((re) => re.test(q))) best.set(i, 50); });
  const buy = free && !oppQ && !/\b(diamonds?|diamanten|copy|copies|kopien?)\b/.test(q) && (BUYV.test(q) || BANNERQ.test(q)) && toks.every((t) => BUYW.test(t) || RARW.has(t) || neutral(t)) && !/\b(how many|how much|wie viele?)\b/.test(q) && (BANNERQ.test(q) ? !/\b(jp|japan)\b/.test(q) : ASKC.test(q) && (SAVEV.test(q) || (PULLV.test(q) && /\b(should|soll\w*)\b/.test(q) && !/\bget\b/.test(q)) || toks.some((t) => RARW.has(t)) || /\b(who|whom|wen|wer|cards?|characters?|players?|karten?|charakter\w*|spieler)\b/.test(q)));
  // "how many pulls should I save": was es kostet, nicht welche Karte
  if (free && /\b(how many|how much|wie viele?)\b/.test(q) && !/\b(copy|copies)\b/.test(q) && toks.some((t) => /^(pulls?|diamonds?|diamanten|tickets?|zuge|ziehungen|summons?)$/.test(t)) && toks.every((t) => BUYW.test(t) || RARW.has(t) || neutral(t) || /^(tickets?|zuge|ziehungen|cards?)$/.test(t))) { want("Banner odds, pity, cost", 60); want("Hub video: Gacha math", 44); }
  if (free && /\b200\b/.test(q) && /\bsps?\b/.test(q) && toks.every((t) => t === "200" || /^(pulls?|sps?|zuge|ziehungen)$/.test(t))) want("Checked rule: Which SP should I pick", 80); // bei 200 Zügen wählt man eine SP
  if (buy) {
    // sparen, warten, Banner, ziehen: was kommt und was sich lohnt. auswählen, nehmen: das Auswahl-Banner. aufstellen: die Ranglisten (wanted unten)
    const save = SAVEV.test(q), pull = save || BANNERQ.test(q) || PULLV.test(q), use = !pull && USEV.test(q); if (!/\b(jp|japan)\b/.test(q) || /\bglobal\b/.test(q)) want("Upcoming SP cards in Global", pull ? 90 : use ? 30 : 44); // in Japan sind diese Karten schon da
    if (BANNERQ.test(q)) { want("Hub video: Global roadmap", 40); want('How to use the page "Release plan"', 20); } else { want("Checked rule: Which SP should I pick", save ? 30 : pull ? 44 : use ? 34 : 60); want("Hub video: Complete F2P guide", save ? 56 : 10); }
    if (/\b(worth|lohnt\w*)\b/.test(q) && modeGl(q)) want("Hub video: Is the next SP worth pulling?", 70);
  }
  // "who should I pick from the select banner", "welche SP aus dem Auswahlbanner"
  if (free && !MEMQ.test(q) && /\b(select|auswahl)\S* ?.*(banner|recruit)/.test(q) && !SELECTQ(q) && !RERUN.test(q)) want("Checked rule: Which SP should I pick", 100);
  // Ob und wann eine Karte wiederkommt. Mit einem Namen steht seine Karte gleich dahinter, sie nennt ihre eigenen Banner
  const mems = MEMQ.test(q) || memo >= 0, back = COMEBACK.test(q) && !INGAME.test(q) && (mems || !INSTAT.test(q)) && (asked.length || mems || (BACKOF.test(q) && !/\bliberos?\b/.test(q)) || toks.every((t) => COMEBACK.test(t) || neutral(t)));
  if (!team && (RERUN.test(q) || SELECTQ(q) || back) && !NOCARD.test(q) && !PRICEQ.test(q)) {
    // "Is the Set Boost Shirabu memory limited?", "are memories limited": Bis SSR gibt es jede immer. Eine SP- oder UR-Memory ist limitiert, da steht zuerst, wann sie wiederkommt
    const always = mems && /\b(limited|limitiert\w*|permanent\w*|standard)\b/.test(q) && !RERUN.test(q) && (memo >= 0 ? /^[^\n]*? – S?S?R /.test(H.chunks[memo].text) : /\b(ssrs?|srs?|legendary|legendare?\w*)\b/.test(q) || (!asked.length && !/\b(sps?|urs?)\b/.test(q)));
    if (always) lead.add(want("Checked rule: Are SSR memories limited", 300));
    lead.add(want(mems ? "Limited memories and reruns" : "Limited players and reruns", always && memo >= 0 ? 90 : 200));
    if (memo >= 0) { best.set(memo, 120); lead.add(memo); } else for (const p of asked.flatMap(picks).slice(0, 3)) { const i = mems ? H.chunks.findIndex((c) => c.kind === "memory" && norm(c.title).includes(norm(p.title))) : -1; if (i >= 0) { best.set(i, 120); lead.add(i); } else lead.add(want(p.title, 120)); }
    if (mems && !asked.length && BANNERQ.test(q)) want("Memory banners", 90);
  } else if (free && mems && BANNERQ.test(q) && !PRICEQ.test(q)) want("Memory banners", 60);
  if (free && BANNERQ.test(q) && PRICEQ.test(q) && !NOCARD.test(q)) want("Banner odds, pity, cost", 60);
  if (asked.length && !team && CARDPRICE(q) && !NOCARD.test(q)) { for (const p of asked.flatMap(picks).slice(0, 2)) lead.add(want(p.title, 120)); lead.add(want("Banner odds, pity, cost", 119)); }
  // Wen statt der Karte? Ein Name: ihr Eintrag vorn, bei Karten außerhalb der Bestteams die Übersicht ("steht in keinem dieser Teams"). Zwei Namen ("Aran instead of
  // Bokuto") sind ein Vergleich, da kommt der Ersatz nur dazu. Ohne Namen ("alternative cc team", "I don't have all the cards of the best team"): die Übersicht
  const gone = asked.length ? lacks(H, q, asked) : [], lacking = asked.length ? gone.length > 0 : LACKQ.test(q) || (MISSQ.test(q) && !MISSNO.test(q)), SUBOF = "Which cards of the best teams can I replace";
  // ("replace Bokuto BB with Bokuto ScF", "Bokuto ScF instead of Bokuto BB" vergleicht zwei Karten desselben Spielers: Karte, Bindewort und Karte stehen hintereinander. "who can replace SP Bokuto" sucht Ersatz)
  const his = (t) => !!t && (bare(H, t) === asked[0] || him.some((p) => p.who.includes(bare(H, t)) || p.v.includes(t) || (ALIASES[t] && words(ALIASES[t]).join(" ") === p.v.join(" "))) || (RARW.has(t) && t.length > 1)), LINK = "(?:the|my|his|den|die|das|dem|der|mein\\w*)";
  const runs = twoOf ? q.split(/[\s-]+/).map((t) => (his(t) ? "@" : t)).join(" ").replace(/@( @)+/g, "@") : "";
  const against = new RegExp(`@ (?:instead of|rather than|over|(?:an)?statt|anstelle(?: von)?|replac\\w*|ersetz\\w*) (?:${LINK} )?@|\\b(?:replac\\w*|swap\\w*|exchang\\w*|switch\\w*|ersetz\\w*|tausch\\w*) (?:${LINK} )?@ (?:with|by|for|to|durch|mit|gegen) (?:${LINK} )?@|@ (?:durch|mit|gegen) (?:${LINK} )?@ (?:zu )?(?:ersetz|aus|tausch)\\w*`).test(runs);
  // "the same but with SSR Aran instead" nennt den, der reinkommt: Er steht direkt vor "instead". "Someone for Aran instead" und "who should I use instead" suchen ihn
  const w1 = w0.findIndex((t, i) => /^(instead|stattdessen)$/.test(t) && w0[i + 1] !== "of"), mineAt = (j) => j >= 0 && (nameAt(j) || rarAt(j) || ALIASES[w0[j]] || H._cards.some((p) => p.v.includes(w0[j]) && asked.some((a) => p.who.includes(a))));
  let w2 = w1 - 1; while (/^(in|im|cc|peak|then|dann|there|dort|lieber)$/.test(w0[w2])) w2--; const wEnd = w2; while (mineAt(w2)) w2--;
  const comesIn = w1 >= 0 && w2 < wEnd && asked.length > 0 && !/^(for|fur|of|von)$/.test(w0[w2]) && !SWAPQ.test(q.replace(/\b(instead(?! of\b)|stattdessen)\b/g, " ")) && !/\b(who|whom|wen|wem|wer)\b/.test(q);
  // Eine Frage zum Wechsel im Match: Jedes Wort muss dazu passen. "who comes out first, Aran or Suga" meint das Erscheinen
  const subCard = asked.length > 0 && asked.length < 4 && !team && !gone.length && subq && !(several && OUTNOW.test(q) && !INMATCH.test(q)) && w0.every((t, i) => !t || SUBSAY.test(t) || STOP.has(t) || MODE.test(t) || t === "club" || RARW.has(t) || H._states.has(t) || nameAt(i) || ALIASES[t] || H._cards.some((p) => p.v.includes(t) && asked.some((x) => p.who.includes(x))));
  const swapQ = ((SWAPQ.test(q) && !HAPPENS.test(q) && !BUILDS.test(q) && !against && !comesIn) || lacking) && !subCard && !SWAPNO.test(q.replace(LACKQ, " ").replace(NOTOWN, " "));
  if (comesIn && !several && !lacking && /\b(instead|stattdessen)\b/.test(q) && !SWAPNO.test(q)) for (const p of picks(asked[0]).slice(0, 1)) [p.title, `${p.title} CC tier test`, `Peak tier list: ${p.title}`].forEach((t, i) => want(t, 60 - i, true));
  const has = (l) => [...new Set(l.map((p) => p.title))].map((t) => `Replacement for ${t}:`).filter((t) => H.chunks.some((c) => c.title.startsWith(t)));
  // Nicht eindeutig ("I can't seem to get Korai going"): Der Ersatz kommt als letzter Eintrag dazu, dann entscheidet das Modell, was gemeint ist
  const perhaps = !swapQ && asked.length && MAYBE.test(q) && HAVEW.test(q) && !SWAPNO.test(q) ? has(asked.flatMap(picks))[0] : null;
  if (swapQ && asked.length) {
    // Ohne Version gefragt, und die seltenste steht in keinem Bestteam: die Version, die drinsteht (Tanaka SSR in Japan). Bei "Can I replace Shirabu with an SSR?"
    // meint das SSR den Ersatz, nicht den Shirabu der SSR
    // "with Shirabu and Hanamaki instead of Kenma and Lev": Raus gehen die hinter "instead of"
    const after = w0.findIndex((t, i) => (/^(instead|rather|place)$/.test(t) && /^(of|than)$/.test(w0[i + 1])) || /^(an)?statt$|^anstelle$/.test(t)), out = [];
    if (several && after >= 0) for (let i = after + 1; w0[i] && (nameAt(i) || rarAt(i) || /^(of|than|von|the|my|den|die|der|and|und|or|oder|both)$/.test(w0[i]) || H._cards.some((p) => p.v.includes(w0[i])) || ALIASES[w0[i]]); i++) if (asked.includes(nameAt(i))) out.push(nameAt(i));
    const sr = (a) => rarOf(a).some((x) => /^ss?r$/.test(x)); // "No Aran SSR": diese Karte, nicht seine SP
    const l = [...new Set((gone.length ? gone : out.length > 1 ? out : asked).flatMap((a) => { const x = has(picks(a)); return x.length || sr(a) || (meant.get(a).length && !/\b(ssrs?|srs?)\b/.test(q)) ? x : has(H._cards.filter((p) => p.who.includes(a) && (several || asked.every((b) => p.who.includes(b))))); }))];
    if (several && !gone.length) l.forEach((t, i) => (out.length > 1 ? lead.add(want(t, 60 - i)) : want(t, 22))); else if (l.length) l.slice(0, 2).forEach((t, i) => lead.add(want(t, 140 - i))); else lead.add(want(SUBOF, 140));
    // Trägt die Karte das ganze Team, stehen Teams ohne sie in einem eigenen Eintrag: nach einem Team gefragt vorn, sonst gleich hinter dem Ersatz
    if ((!several || gone.length) && !modePeak && (!/\b(jp|japan)\b/.test(q) || /\bglobal\b/.test(q))) for (const t of l) { const n = `Club Contest without ${t.slice(16, -1)}:`; if (H.chunks.some((c) => c.title.startsWith(n))) lead.add(want(n, TEAMW.test(q) ? 141 : 138)); }
  } else if (swapQ && (free || team) && !rival && !vsSpec && toks.every((t) => SWAPQ.test(t) || SWAPW.test(t) || TEAMW.test(t) || CARD1.test(t) || neutral(t))) lead.add(want(SUBOF, 140));
  else if (swapQ && team && (SWAPQ.test(q) || toks.some((t) => CARD1.test(t)))) want(SUBOF, 24);
  // "yaku or jazz noya mem for yaku", "shirabu r5 memory or akashi r1", "is a tier 5 Nakashima memory better than Korai's": Verglichen werden die Memorys, nicht die Karten. Hinter "for" oder "on"
  // steht, wer sie tragen soll: seine Tests vorn. Ohne ihn die Regel, die alle Genannten kennt. Danach die Memorys selbst
  // Ohne "or": "Kuroo memory on Lev", "can Korai use Kenma's memory" (memOn). Passt die Position nicht, wirkt die Memory nicht, dann steht die Regel dazu vorn
  const memQ = several && asked.length < 5 && MEMQ.test(q) && !team && !BANNERQ.test(q) && !toks.some((t) => /^(bonds?|coach\w*|teams?|video)$/.test(t)), memVs = memQ && /\b(or|oder|vs|versus|better|stronger|besser|starker|differen\w*|unterschied\w*|compar\w*|vergleich\w*)\b/.test(q), memOn = memQ && !memVs && asked.length < 4;
  if (memVs || memOn) {
    // Wer wo genannt ist: der Name mit der Fassung und der Seltenheit, die direkt dabeistehen ("SP Bokuto ScF", "Aran Winter Sports"). mem = dahinter steht "memory", on = davor steht "for" oder "on"
    const spots = [], rk = (p) => RANK[p.r.toUpperCase()] ?? 9, inBest = (p) => H.chunks.some((c) => c.kind === "subplan" && c.title.includes(` ${p.title}${p.v.length ? "" : ` (${p.r.toUpperCase()})`}:`));
    for (let i = 0; i < w0.length; i++) {
      const a = nameAt(i); if (!a || !asked.includes(a)) continue;
      const l = H._cards.filter((p) => p.who.includes(a)), v = (j) => (w0[j] ? words(ALIASES[w0[j]] || w0[j]) : []).filter((w) => l.some((p) => p.v.includes(w))), near = (j) => rarAt(j) || v(j).length || (nameAt(j) && l.some((p) => p.who.includes(nameAt(j))));
      let x = i, y = i; while (x - 1 > (spots.length ? spots.at(-1).y : -1) && near(x - 1)) x--; while (near(y + 1) && !(rarAt(y + 1) && nameAt(y + 2))) y++; // "SP Korai: UR Sakusa": das UR gehört zum nächsten
     
      const at = Array.from({ length: y - x + 1 }, (_, k) => x + k), vs = at.flatMap(v), r0 = at.map(rarAt).find(Boolean); let n = y + 1; while (/^(s|own|eigen\w*|his|sein\w*|r[1-6]|t[1-6]|tier|level|lvl|star|\d+)$/.test(w0[n])) n++; const mem = MEMQ.test(w0[n] || ""), self = mem && w0.slice(y + 1, n).some((t) => /^(his|sein\w*)$/.test(t)); let b = x - 1; while (/^(the|my|a|an|den|die|der|dem|mein\w*)$/.test(w0[b])) b--;
      const of = /^(of|von|vom)$/.test(w0[b]) && MEMQ.test(w0[b - 1] || ""); // "Memory von Kenma auf Korai"
      const byV = l.filter((p) => p.v.length && p.v.every((w) => vs.includes(w))), some = byV.length ? byV : r0 ? l.filter((p) => p.r === r0) : [];
      spots.push({ a, x, y, mem: (mem || of) && !self, self, on: /^(for|on|auf|fur)$/.test(w0[b]), and: /^(and|or|und|oder)$/.test(w0[b]) && b === (spots.length ? spots.at(-1).y : -2) + 1, some, all: [...l].sort((p, o) => rk(p) - rk(o) || inBest(o) - inBest(p)) }); i = y;
    }
    // Träger: hinter "for" oder "on", auch mehrere ("for Lev or Kenma"). Wessen Memory genannt ist, trägt sie nicht, außer es ist seine eigene ("for Aran his own memory or Bokuto's")
    for (let i = spots.length - 2; i >= 0; i--) if (spots[i + 1].mem && spots[i + 1].and && !spots[i].on) spots[i].mem = true; // "Sakusa or Bokuto memory": beide Memorys
    spots.forEach((m, i) => { m.wears = !m.mem && (m.on || (m.and && i > 0 && spots[i - 1].wears)); });
    if (!spots.some((m) => m.wears) && (spots.filter((m) => m.mem).length > 1 || (memOn && WEARS.test(q)))) for (const m of spots) m.wears = !m.mem; // "should Korai use Sakusa memory or Bokuto memory"
    // "Kenma memory Korai": Der Name gleich hinter "memory" trägt sie, auch ohne "on"
    if (memOn && spots.length === 2 && spots[0].mem && !spots[1].mem && !spots[1].wears && MEMQ.test(w0[spots[1].x - 1] || "")) spots[1].wears = true;
    const memOf = (p) => H.chunks.findIndex((c) => c.kind === "memory" && norm(c.title.replace(/^[^:]*: /, "").replace(/ \(memory\)$/, "")) === norm(p.title)), uniq = (l) => [...new Set(l)].filter((i) => i >= 0);
    const lists = spots.filter((m) => !m.wears || m.self).map((m) => uniq((m.some.length ? m.some : m.all).map(memOf)).slice(0, 2)), mix = uniq([0, 1].flatMap((k) => lists.map((l) => l[k] ?? -1)));
    const held = (m) => (m.some.length ? m.some : m.all.filter((p) => rk(p) === rk(m.all[0]))), wrong = spots.filter((m) => m.mem).map((m) => spots.some((w) => w.wears) && spots.filter((w) => w.wears).every((w) => !held(w).some((p) => (m.some.length ? m.some : m.all).some((x) => x.pos === p.pos))));
    const posRule = wrong.some(Boolean) ? H.chunks.findIndex((c) => c.title.startsWith("Checked rule: Can I put a memory on a player of another position")) : -1;
    let pts = 300; const put = (i) => { if (i >= 0) { best.set(i, pts); lead.add(i); pts -= 15; } };
    // Die Tests der Träger: die genannte Karte, sonst seine seltensten, die aus den Bestteams zuerst. Zwei der fünf Plätze bleiben für die verglichenen Memorys
    const worn = spots.filter((m) => m.wears).map((m) => (m.some.length ? m.some : m.all.filter((p) => rk(p) === rk(m.all[0]))).slice(0, 2).map((p) => p.title)), tests = [];
    for (const k of [0, 1]) for (const m of modePeak && !modeCC ? ["Peak"] : modeCC && !modePeak ? ["CC"] : ["CC", "Peak"]) for (const l of worn) if (l[k]) tests.push(H.chunks.findIndex((y) => y.title === `${m} memory test: ${l[k]}`));
    if (memVs || (spots.some((m) => m.mem) && spots.some((m) => m.wears))) {
      if (wrong.every(Boolean)) put(posRule);
      uniq(tests).slice(0, mix.length ? 5 - Math.min(2, mix.length) - (posRule < 0 ? 0 : 1) : 5).forEach(put);
      if (!wrong.every(Boolean)) put(posRule);
      H.chunks.forEach((c, i) => { if (c.kind === "finding" && /\bmemor/.test(c._t0) && asked.every((a) => c._kw.includes(a))) put(i); });
      mix.slice(0, 4).forEach(put);
    }
  } else if (asked.length === 1 && !team && MEMQ.test(q) && (WEARS.test(q) || /\b(on|for|auf|fur|put)\b/.test(q))) {
    // "can a middle blocker use Kenma's memory": Hier steht statt des Trägers seine Position
    const pos = Object.keys(POSW).filter((p) => POSW[p].test(q)), l = meant.get(asked[0]).length ? meant.get(asked[0]) : H._cards.filter((p) => p.who.includes(asked[0]));
    if (pos.length && !l.some((p) => pos.includes(p.pos))) lead.add(want("Checked rule: Can I put a memory on a player of another position", 300));
  }
  // "wann wechsle ich Lev aus", "should I take out Kenma once his stacks are full": der Wechselplan der Karte (wechselplan.cjs), was nach dem Wechsel bleibt und die Karte selbst. Wird nach
  // Stacks oder Buffs gefragt, steht vorn, was bleibt. Ist die Karte in keinem Bestteam, sagt ihr Test im CC, ob sie dort beginnt oder eingewechselt wird. Gibt es eine geprüfte Regel genau dazu ("Should Shirabu (Blazing Beach) stay on the court …?"), kommt sie als zweites
  if (subCard) {
    const plan = (p) => H.chunks.findIndex((c) => c.title.startsWith(`When to substitute ${p.title}${p.v.length ? "" : ` (${p.r.toUpperCase()})`}:`)), byRank = (l) => [...l].sort((x, y) => (RANK[x.r.toUpperCase()] ?? 9) - (RANK[y.r.toUpperCase()] ?? 9));
    const men = asked.map((a) => { const l = byRank(meant.get(a).length ? meant.get(a) : H._cards.filter((p) => p.who.includes(a))), l2 = l.filter((p) => plan(p) >= 0); return (l2.length ? l2 : picks(a)).slice(0, 2); }).flat();
    const plans = men.map(plan).filter((i) => i >= 0), tests = men.filter((p) => plan(p) < 0).map((p) => H.chunks.findIndex((c) => c.title === `${p.title} CC tier test`)), at = (t) => H.chunks.findIndex((c) => c.title.startsWith(t));
    const stay = at("Substitutions: which skill"), rest = [...plans, ...tests, ...(plans.length ? [] : [at("When to substitute: who goes out")])], own1 = men.map((p) => H.chunks.findIndex((c) => c.kind === "player" && c.title === p.title));
    // "does Kenma work from the bench": seine Karte und die Liste aller Skills, die von der Bank wirken
    // Mit "replace" kann auch ein Ersatz gemeint sein ("who can replace Kenma once his stacks are full"): Er steht dahinter
    const swap = /\b(replac\w*|ersetz\w*|ersatz)\b/.test(q) && !/\bmatch\b/.test(q) ? has(men).map(at) : [];
    const facts = H.chunks.flatMap((c, i) => (c._of && /\b(stay|sub\w*|bench|court)\b/.test(c._t0) && c._need.every((re) => re.test(q)) && men.some((p) => asked.some((a) => (c._of.get(a) || []).includes(p.title))) ? [i] : []));
    const bench = /\b(from|on|von|auf|off) (the |der |die )?(bench|bank)\b/.test(q) && !/\b(sub\w*|\w*wechs\w*|start\w*|comes?|kommt?|kommen|put|take|bring)\b/.test(q);
    const stacks = /\b(how many|wie viele?) (\S+ )?(stacks?|stapel\w*)\b/.test(q); // "how many stacks does Aone need before I sub him": Die Zahl steht in seinem Skill
    const order = bench ? [...own1, ...facts, at("List: which skills and resonances work from the bench"), ...plans] : stacks ? [...own1.slice(0, 1), ...rest, ...facts, stay] : SUBKEEP.test(q) ? [stay, ...facts, ...own1.slice(0, 1), ...rest] : SUBFULL.test(q) ? [stay, ...rest, ...swap, ...own1.slice(0, 1)] : [...rest, ...swap, ...facts, ...own1.slice(0, 1), stay];
    order.filter((i) => i >= 0).forEach((i, k) => { best.set(i, 900 - 100 * k); lead.add(i); });
  } else if (asked.length === 1 && !team && !subq && OUTNOW.test(q) && !OUTDATE.test(q)) {
    // "when does Lev come out" kann beides meinen. Ist die Karte in Global längst erschienen, steht ihr Wechselplan gleich hinter ihrer Karte mit dem Datum
    const p = picks(asked[0])[0], x = p && H.release.find((c) => c.name === p.title), i = p && (!x || (x.gl && x.gl <= now.toISOString().slice(0, 10))) ? H.chunks.findIndex((c) => c.title.startsWith(`When to substitute ${p.title}`)) : -1;
    if (i >= 0) { lead.add(want(p.title, 200, true)); best.set(i, 190); lead.add(i); }
  }
  // "can I use both Hinata in one team", "Kuroo Flag and Kuroo FF together": zwei Karten desselben Spielers gehen nicht in ein Team. Jedes andere Wort muss dazu passen: "Bokuto BB statt Bokuto ScF im
  // Team" und "does Bokuto spike twice in my team" fragen nach etwas anderem (Atsumu und Osamu Miya sind zwei Spieler)
  const oneMan = new Set(him.map((p) => p.who.join(" "))).size === 1, twice = new RegExp(`\\b(?:both|two|2|beide\\w*|zwei) (?:\\S+ )?(?:(?:of|von) (?:the |my )?)?${asked[0]}s?\\b|\\b${asked[0]} (?:\\S+ ){0,2}(?:twice|two times|doppelt|zweimal|2x)\\b`);
  if (oneMan && (twoOf || twice.test(q)) && /\b(together|zusammen|gleichzeitig|(same|one|a|my|einem|einer|selben|gleichen|im|mein\w*) (teams?|line-?ups?|aufstellung))\b/.test(q) && q.split(/[\s-]+/).every((t) => his(t) || BOTHW.test(t))) lead.add(want("Checked rule: Can I put two cards of the same character", 150));
  // "how does peak work", "club contest": nur der Modus ist genannt. "how do points work in peak", "how to rank up in peak": die Regeln der Peak Challenge
  const only1 = free && toks.every(neutral) && (modeCC || modePeak) && !LISTQ.test(q) && !RATEQ.test(q), PTS = /^(points?|punkte?n?|scor(e|es|ing))$/, pts0 = free && !modeCC && !modePeak && toks.some((t) => PTS.test(t)) && toks.every((t) => PTS.test(t) || neutral(t));
  const least = (t, pts) => { const i = H.chunks.findIndex((c) => c.title.startsWith(t)); if (i >= 0 && !(best.get(i) > pts)) best.set(i, pts); }; // nie weniger, als START schon gab
  if ((only1 && modeCC) || pts0) least("Club Contest: how it works", 40);
  if (pts0) least("Peak Challenge rules", 38);
  // "how does the simulator work", "is the peak simulator good": die Seite dazu und wie genau er ist
  const SIMW = /^(sims?|simulators?|simulation(en)?|simulate)$/;
  if (free && toks.some((t) => SIMW.test(t)) && toks.every((t) => SIMW.test(t) || neutral(t) || /^(accura\w*|genau\w*|correct|right|trust|reliable|guide|page|seite)$/.test(t))) { if (modeCC || !modePeak) want('How to use the page "CC simulator"', 40); if (modePeak || !modeCC) want('How to use the page "Peak simulator"', 39); want("How accurate is the CC simulator?", /accura|genau|correct|trust|reliable/.test(q) ? 50 : 36); }
  if (!asked.length && !team && /\b(beginners?|anfanger\w*|new player|newbie|neuling|einsteiger\w*)\b/.test(q)) { want("Hub video: Beginner start guide", 34); want("Hub video: Welcome to Fly High Hub", 24); }
  if ((only1 && modePeak) || (free && modePeak && /\b(rules?|regeln?|points?|punkte?n?|rank up|aufsteigen|steigen?|steige|aufstieg|climb\w*)\b/.test(q) && toks.every((t) => neutral(t) || /^(rules?|regeln?|points?|punkte?n?|ranks?|up|aufsteigen|steigen?|steige|aufstieg|climb\w*|fast|faster|schnell\w*|season|saison|many|viele)$/.test(t)))) least("Peak Challenge rules", 40);
  if (team && BUDGETQ.test(q) && (rival || vsSpec) && !(modePeak && !modeCC)) want(`Hub video: Best CC teams vs every boss + budget swaps (${/\b(jp|japan)\b/.test(q) ? "Japan" : "Global"})`, 50); // das Bestteam gegen den Gegner bleibt vorn
  if (team && BUDGETQ.test(q) && !schools.length && !vsSpec) { want(`Hub video: Best CC teams vs every boss + budget swaps (${/\b(jp|japan)\b/.test(q) ? "Japan" : "Global"})`, modePeak && !modeCC ? 10 : 66); want("Hub video: Beginner start guide", /beginner|anfanger|starter/.test(q) ? 64 : 10); want("Hub video: Complete F2P guide", /f2p|free to play|budget|cheap|gunstig/.test(q) ? 40 : 10); }
  if (teamQ || (team && (rival || vsSpec))) {
    // Nennt die Frage beide Listen ("Global attack team #8 and JP attack team #23"), gilt die Region vor der ersten Nummer
    const at = q.match(/\b(global|jp|japan) (?:attack|defen[sc]e) teams? +\d/), reg = at ? (at[1] === "global" ? "global" : "jp") : /\b(jp|japan)\b/.test(q) ? "jp" : "global", side = /\b(defen[sc]e|abwehr|verteidigung)/.test(q) ? "defense" : "attack";
    // Gegen wen: die genannte Specialty oder Schule, sonst der Gegner der Woche. "best Karasuno team" kann beides heißen, "with Karasuno players" und "best Karasuno team for the boss" nicht
    const week = norm(spec[ccSchool(H, now, NEXTW.test(q) ? 1 : 0)]), both = as("weak", "open")[0];
    const to = vsSpec ? [vsSpec] : rival ? [...new Set(rivals.map((x) => norm(spec[x])))].filter(Boolean) : [beats || (!(boss && as("weak").length) && norm(spec[both])) || week], pts = !teamQ ? 20 : vsSpec || rival || as("open").length ? 60 : 34;
    H.chunks.forEach((c, i) => {
      const t = c.kind === "cc-team" || c.kind === "peak-team" ? norm(c.title) : "";
      if (c.kind === "cc-team" && (modeCC || !modePeak) && to.some((x) => t.startsWith(`best cc team ${reg} vs ${x}`))) best.set(i, / why /.test(t) ? Math.min(26, pts - 8) : pts);
      const n = teamQ && c.kind === "peak-team" && (modePeak || (!modeCC && !vs)) && t.match(new RegExp(`${reg} ${side} team +(\\d+)`));
      // (eine Schule ohne Modus, "best Nekoma team": Das Bestteam im CC bleibt vor dem Peak-Team mit ihren Spielern, wie weit oben das auch steht)
      if (n) best.set(i, n[1] === nr ? 60 : Math.max(8, 32 - 2 * n[1]) - (mates.length && !modeCC && !modePeak ? 6 : 0));
      // Zu Teams mancher Schulen gibt es ein eigenes Video ("Peak team: Nekoma with …"): sein erster Teil vor dem allgemeinen Bestteam
      if (teamQ && !rival && c.kind === "video" && (modePeak || !modeCC) && /peak team/i.test(c.title) && mates.some((m) => c.title.includes(m))) best.set(i, 24);
    });
    if (!vsSpec && !rival && boss) want("Club Contest opponent school of the week", 40);
  }
  // Wer die Überschrift eines Eintrags eintippt, meint diesen Eintrag
  // Bei kopierten Überschriften zählt die genaue Fassung.
  const copied = String(query).slice(0, 600).trim();
  if (/\|\s*Lv\d+\s*\|/i.test(copied)) {
    const name = norm(copied.split("|")[0].trim().replace(/\s+(?:SP|UR|SSR|SR|R)$/i, ""));
    const card = H.chunks.find(c => c.kind === "player" && norm(c.title) === name);
    if (card) want(card.title, 300, true);
  }
  if (toks.length > 4) { let own = null; for (const c of H.chunks) if (c._own && c._own.length > (own ? own._own.length : 24) && q.includes(c._own)) own = c; if (own) want(own.title, 200, true); }
  // "best Karasuno setter", "top Nekoma players": erst die Schule mit allen Spielern, dann die Ranglisten und ihre Karten, keine Regeln und keine Kollektionen ("KARASUNO's Setter")
  const topOf = !team && mates.length > 0 && WHOQ.test(q) && (BESTQ.test(q) || RANKQ.test(q));
  // Wie gut ein Fund zu den genannten Namen passt: im Titel, im Schlüssel, ganz ohne Namen. 0 = die Frage will ein ganzes Team, der Fund nennt im Titel jemand
  // anderen oder eine andere Fassung der Karte, oder er gehört zu einer einzelnen Karte (card), die die Frage nicht nennt. Stehen im Titel mehrere Karten,
  // muss die erste gefragt sein oder zwei davon: "Best team around Bokuto SCF" will nicht die Regel, ob Aran statt Bokuto Hauptangreifer sein kann
  const fits = (c) => {
    const of = [...c._of], about = of.filter(([n]) => asked.includes(n));
    if (teamQ || about.some(([n, t]) => meant.get(n).length && !meant.get(n).some((p) => t.includes(p.title)))) return 0;
    if (names(c) && of.length && about.length < 2 && about[0] !== of[0]) return 0;
    if (bondQ && !/\bbonds?\b/.test(c._t0)) return 0;
    if (plain) return names(c) && topic.some((x) => x.rule && x.rule.test(c._t0)) ? 70 : 0;
    return names(c) ? 30 : c.card ? 0 : asked.some((t) => c._k.includes(" " + t)) ? 20 : !c._who.length ? 12 : asked.length ? 0 : 5;
  };
  // Ob die Frage genug mit einer Regel zu tun hat: Es zählen nur ganze Wörter ihres Schlüssels, jedes einmal und nach Seltenheit gewichtet. Darunter muss eines sein, das
  // mehr sagt als "peak" oder "score" und kein Name ist. Nennt die Regel die gefragte Karte im Titel, reicht ein Wort zur Resonanz ("Lev resonance 4"), bei einem Coach irgendeines. Vorher standen vor "Highest cc score" und "recommend lev term end potential" fremde Regeln (559 echte Fragen, 23.12.2026)
  const sumW = W.reduce((a, b) => a + b, 0), ofCard = (t) => named.includes(t) || rar.includes(t) || mine.some((p) => t.split("-").every((x) => p.v.includes(x))); // auch "term-end"
  // ("Welche SP soll ich nehmen": Alles außer den Füllwörtern steht im Schlüssel der Regel, und sie kennt auch eines davon)
  // (lone: "how does stamina work in cc", "how much does specialty matter": Nach Füllwörtern und Modus bleibt nur das Thema der Regel übrig)
  // Gibt es zu dem einen Wort einen eigenen allgemeinen Eintrag ("Was bringt am meisten Rating?"), entscheidet die normale Suche
  const core = toks.filter((t) => !neutral(t)), topicOf = core.length === 1 && H.chunks.some((c) => /^(rating|gacha|packs|mechanic|mechanic-subs|accuracy|codes)$/.test(c.kind) && c._tt.has(core[0]));
  // (dasselbe bei "morale", "team morale": nur das Thema. Bei Stats, Specialty und Positionen will man dann eher die Karten)
  const wide = core.some((t) => /^(power|quick|receive|block|set|serve|attack|(libero|setter|blocker|spiker|hitter|bond)s?|memor\w*)$/.test(t)), alone = core.length < 3 && toks.every((t) => core.includes(t) || MODE.test(t) || /^(challenge|contest|club|pvp|arena)$/.test(t)) && !wide;
  const ofMode = (c) => (/\bpeak\b/.test(c._t0) ? 1 : 0) + (/\b(cc|club contest)\b/.test(c._t0) ? 2 : 0), here = (c) => ((ofMode(c) & 1) && modePeak) || ((ofMode(c) & 2) && modeCC);
  const vague = core.length === 1 && /^(long|lang\w*|dauer\w*|start\w*|last\w*|time\w*|zeit|count\w*|open\w*|happen\w*|high\w*|low\w*|take\w*|match\w*|game|site|show\w*|another|spot|early|same)$/.test(core[0]);
  const lone = (c) => c.kind === "finding" && !teamQ && !vague && core.length > 0 && !named.length && !topicOf && !resQ && (core.length > 1 ? core.every((t) => inList(c._kw, t) === 1) : inList(c._tw, core[0]) > 0 && (!ofMode(c) || here(c)))
    && (expl || alone || here(c) || (toks.some((t) => FILLW.has(t)) && !(wide && core.length === 1))) && toks.every((t) => !/^(skills?|cards?|players?|characters?|karten?|spieler)$/.test(t) || inList(c._kw, t) > 0);
  // phrases = Ausdrücke, die für sich allein schon diese Regel meinen ("quick win", "memory level"), nicht bei einer genannten Karte und nicht im anderen Modus
  const line = ` ${q.split(/[\s-]+/).filter(Boolean).join(" ")} `, phr = (c) => c.kind === "finding" && c._ph.length > 0 && !teamQ && !named.length && c._ph.some((x) => line.includes(x)) && (!ofMode(c) || here(c) || (!modeCC && !modePeak) ? 30 : 1);
  const only = (c) => core.length > 0 && !named.length && core.every((t) => inList(c._kw, t) === 1) && toks.some((t) => FILLW.has(t) && c._kw.includes(t));
  const heavy = (c) => {
    const seen = new Set(); let sum = 0, most = 0;
    toks.forEach((t, i) => { const s = t.replace(ENDING, "$1"); if (seen.has(s) || FILLW.has(t) || !(inList(c._kw, t) || c._k.includes(` ${t} `))) return; seen.add(s); sum += W[i]; if (!ofCard(t)) most = Math.max(most, W[i]); });
    if (names(c) && (asked.every((a) => !H._cards.some((p) => p.who.includes(a))) || toks.some((t) => /^(r[1-6]|resonan[cz]e?)$/.test(t) && inList(c._kw, t) === 1))) return true;
    return (most >= 0.4 && sum >= 0.9 && sum >= Math.min(1.3, 0.28 * sumW)) || only(c);
  };
  // "Hoshiumi or Hirugami", "Kenma TE or Kuroo FF": Will jemand nur wissen, welchen von beiden, hilft die Regel, die alle Genannten kennt (Auswahl-Banner)
  const orQ = several && /\b(or|oder|lieber|first|zuerst|vs|versus|which|welche\w*|better|best|besser)\b/.test(q) && toks.every((t) => ofCard(t) || FILLW.has(t) || LISTW.has(t) || MODE.test(t) || AGAINST.test(t) || /^(one|than|als)$/.test(t)), knows = (c) => several && c.kind === "finding" && asked.every((a) => c._kw.includes(a)), both = (c) => orQ && knows(c);
  // Wer einen Charakter oder Coach nennt oder nach dem Besten fragt, will in erster Linie etwas anderes als eine Liste (quiet): Dann zählt sie ohne Zuschlag
  // wie jeder andere Eintrag ("best debuff cleansers" findet sie trotzdem zuerst), und Listen aller Karten einer Position bleiben weg
  const cdUp = CDUP(q), foe = cdUp || FOE.test(q), listQ = LISTQ.test(q);
  // (Schule, Woche und "Team" sagen nichts darüber, welche Liste gemeint ist: "which libero for my team in Nekoma week")
  // ("who removes stamina": die Ausdauer entscheidet, nicht das Entfernen)
  const STAMQ = /\b(stamina|ausdauer)\b/.test(q), LT = teamQ || oppQ || buy ? [] : toks.filter((t) => t.length > 1 && !LISTW.has(t) && (!FILLW.has(t) || (/^(stronger|starker)$/.test(t) && NOTEAM.test(q))) && !named.includes(t) && !MODE.test(t) && !(/^(club|contest|challenge)$/.test(t) && /\b(club contest|peak challenge)\b/.test(q)) && !(STAMQ && /^(remov|entfern)/.test(t)) && !(schools.length && (WEEK.test(t) || TEAMW.test(t) || ofSchool(t)))), LS = LT.reduce((x, t) => x + 6 * idf(t), 0);
  if (LT.length === 1 && /^teams?$/.test(LT[0])) LT.length = 0; // "how many players in a team": „Team“ allein nennt keine Liste
  // "who receives in peak": Eine Regel, die Modus und Thema in der Überschrift trägt, sagt mehr als die Liste aller Karten mit hohem Receive
  const ruled = (modeCC || modePeak) && LT.length > 0 && H.chunks.some((c) => c.kind === "finding" && (modePeak ? /\bpeak\b/ : /\b(cc|club contest)\b/).test(c._t0) && LT.every((t) => inList(c._tw, t) > 0)), quiet = RATEQ.test(q) || asked.length > 0 || expl || ruled;
  // "who gives morale and strength": Jedes der beiden Wörter hat seine eigene Liste
  const two = listQ && LT.length === 2 && /\b(and|und|or|oder)\b/.test(q) && LT.every((t) => H.chunks.some((c) => c.kind === "list" && inList(c._kw, t) === 1));
  // Ranglisten: Die Position der Frage ("opposite hitter") entscheidet, ohne Position ("CC tier list") die über alle; genannter Modus oder beide
  const wanted = new Set(tops.map((i) => H.chunks[i]).filter((c) => c && c.kind === "ranking"));
  // ("good cards for peak", "cards for cc", "good setter": gefragt ist dasselbe wie "best cards" und "best setter")
  const GOODW = /^(good|gut\w{0,2}|strong|stark\w{0,2})$/, posT = (t) => H.chunks.some((c) => c.kind === "ranking" && c._pw && inList(c._pw, t)), goodPos = /\b(good|gut\w{0,2}|strong|stark\w{0,2})\b/.test(q) && !/\b(important|wichtig|matters?|need\w*|brauch\w*)\b/.test(q) && toks.some(posT);
  const goodQ = free && (modeCC || modePeak || goodPos) && toks.every((t) => neutral(t) || GOODW.test(t) || posT(t)) && (goodPos || /\b(cards?|players?|characters?|karten?|charakter\w*|spieler)\b/.test(q)) && !/\b(how|wie|all|alle|every|list|liste|new|neue\w*)\b/.test(q);
  if (!teamQ && !asked.length && (BESTQ.test(q) || RANKQ.test(q) || buy || goodQ) && !(buy && BANNERQ.test(q))) { // beim Banner zählen Termine und Urteil, nicht die Rangliste
    const all = H.chunks.filter((c) => c.kind === "ranking");
    const pos = LT.filter((t) => all.some((c) => c._pw && inList(c._pw, t))), n = (c) => pos.filter((t) => inList(c._pw || [], t)).length, most = Math.max(...all.map(n));
    if (all.length && LT.every((t) => goodQ || FILLW.has(t) || pos.includes(t) || inList(all[0]._kw, t) || MODE.test(t) || RARW.has(t))) for (const c of all) if ((c.title.startsWith("Peak") ? modePeak || !modeCC : modeCC || !modePeak) && (most ? n(c) === most : !c._pw)) wanted.add(c);
  }
  // "Who is better, Yaku or Nishinoya?", "Atsumu vs Kageyama": die Bewertung der Genannten, jeder mit seinem eigenen Bestteam. "Lev TE bond": Die Wirkung steht beim Bond
  // (nur bei einem echten Vergleich: "best teammates for Bokuto and Kuroo" und "Bokuto and Kuroo against Nekoma" wollen gemeinsame Teams)
  // ("two teams, one with SSR Aran, the other with SP Ushijima, who scores the most": das eigene Bestteam jedes der beiden)
  const twoTeams = several && /\b(one|eins|eine[ms]?) (\S+ )?(with|mit|around|um)\b.*\b(the other|another|the second|das andere|das zweite) (\S+ )?(with|mit|around|um)\b/.test(q);
  const duel = twoTeams || (several && !memVs && !TEAMW.test(q) && /\b(or|oder|vs|versus|better|stronger|besser|starker|staerker)\b/.test(q) && !NOVS.test(q) && !schoolNamed), versus = duel && (twoTeams || topic.every((x) => x.alone && x.kind.test("tiertest"))), BOND = /^(bonds?|bindung(en)?)$/, bondQ = asked.length > 0 && toks.some((t) => BOND.test(t)) && toks.every((t) => BOND.test(t) || ofCard(t) || FILLW.has(t) || LISTW.has(t) || MODE.test(t) || /^(partners?|members?|mitglied\w*|effects?|effekte?|wirkung|activ\w*|aktiv\w*|stufen?|levels?)$/.test(t));
  // Karten desselben Spielers im Vergleich ("Hinata Sakura vs Hinata Jazz", "Kita SSR or Kita FF", "which Kageyama is better", "better than the normal Bokuto") oder eine Karte in beiden Modi
  // und gegen alle anderen ("is Bokuto ScF better in cc or peak", "better than any other spiker"): die Bewertung jeder dieser Karten. Vorher kamen Teams und Regeln, in denen er vorkommt. Nach dem Unterschied gefragt stehen seine Skills davor
  const ofHim = !several && asked.length > 0 && !topic.some((x) => !x.kind.test("ersatz")) && !TEAMW.test(q) && !NOVS.test(q) && !GIVE1.test(q) && !parts.some((t) => KIT.test(t)) ? him : [];
  const rankOf = (p) => RANK[p.r.toUpperCase()] ?? 9, topTwo = (l) => { const r = [...new Set(l.map(rankOf))].sort((a, b) => a - b), one = l.filter((p) => rankOf(p) === r[0]); return one.length > 1 ? one : l.filter((p) => rankOf(p) <= (r[1] ?? r[0])); };
  const OLDV = new RegExp(`\\b(?:normal\\w*|base|other|old|older|alte\\w*|andere\\w*) ${ONE}\\b`);
  const WHICHV = new RegExp(`\\b(which|welche\\w*) ((version|fassung|card|karte) (of |von )?)?${asked[0]}\\b|\\b(which|best|better|welche\\w*|beste\\w*) (version|fassung)\\b|\\b(new|neue\\w*)\\b.*\\b(old|alte\\w*)\\b`);
  const twins = new Set((!ofHim.length ? [] : twoOf ? (CMPQ.test(q) ? pair : [])
    : mine.length && CMPQ.test(q) && OLDV.test(q) ? [...new Set([...mine, ...topTwo(ofHim.filter((p) => !mine.includes(p)))])].slice(0, 3)
    : /\b(better|stronger|besser|starker) (than|als)\b/.test(q) || (modeCC && modePeak && CMPQ.test(q)) ? (mine.length ? mine : picks(asked[0]))
    : !mine.length && WHICHV.test(q) && toks.every((t) => asked.includes(t) || neutral(t) || RARW.has(t) || CMPW.test(t)) ? topTwo(ofHim) : []).map((p) => p.title));
  const versusOne = twins.size > 0 && !/\b(differen\w*|unterschied\w*)\b/.test(q);
  // Zwei Namen: der Bond, in dem beide stehen, egal in welcher Fassung ("Nishinoya Tanaka bond")
  const shared = new Set(bondQ && several ? H.chunks.filter((c) => c.kind === "bond" && asked.every((a) => c._of.some((t) => words(t).includes(a)))) : []);
  // "Aran and Suga or Korai and Hiru for the bond buff": die Bonds, in denen die meisten der Genannten zusammen stehen
  const inBond = (c) => c._of.filter((t) => asked.some((a) => words(t).includes(a) && picks(a).some((p) => p.title === t))).length, ofBonds = several && !bondQ && toks.some((t) => BOND.test(t)) ? H.chunks.filter((c) => c.kind === "bond").map((c) => [c, inBond(c)]) : [];
  const mostB = Math.max(1, ...ofBonds.map(([, n]) => n)), pairs = new Set(mostB > 1 ? ofBonds.filter(([, n]) => n === mostB).map(([c]) => c) : []);
  // "how much morale does Shirabu BB give", "does Lev TE work from the bench": Eine Karte ist genannt und kein Thema, das einen eigenen Eintrag hat. Die Antwort steht in ihren Skills
  const howTo = asked.length > 0 && !several && HOWQ.test(q), does = asked.length > 0 && !topic.length && !versus && !versusOne && !bondQ && !vs && !NOTKIT.test(q) && !BESIDE(H, q) && !howTo && (!TEAMW.test(q) || GIVES.test(q)) && (!several || GIVE1.test(q));
  // "was macht Ukai", "best team for Kurosu": nur ein Coach. "Is Receive Boost Hanamaki good": So heißt die Memory im Spiel ("does Kita boost receive" fragt nach dem Skill)
  const coachQ = asked.length > 0 && !H._cards.some((p) => asked.some((a) => p.who.includes(a))), verb = q.match(/\b(?:does|do|can|will|kann)\b(.*)\bboost\b/);
  const boosts = !!verb && words(verb[1]).some((w) => H._names.has(w)), memName = asked.length > 0 && /\b(attack|atk|def|defen[sc]e|offense|power|quick|spike|block|receive|save|set|serve|strength|spirit|awareness|reflex|technique|touch|contact|stats?|dump|stamina|morale) boost\b/.test(q) && !boosts && !/\b(gives?|gibt|geben|event)\b/.test(q);
  const ver = (String(query).match(/\b\d+\.\d+\.\d+\b/) || [])[0]; // "what changed in 4.63.320"
  // Ziehen kostet in Japan doppelt so viel, Chancen, Belohnungen und Einnahmen sind andere: Nennt die Frage Japan, steht der Eintrag für Japan vor dem für Global
  if (/\b(jp|japan\w*)\b/.test(q)) for (const k of ["gacha", "income"]) { const [g, j] = [k, `${k}-jp`].map((x) => H.chunks.findIndex((c) => c.kind === x)); if (j >= 0 && best.has(g)) { best.set(j, best.get(g) + 5); if (lead.has(g)) lead.add(j); } }
  const first = new Set(), cand = new Set(); for (const h of TH) { for (const i of h.key) cand.add(i); for (const i of h.txt) cand.add(i); }
  if (LT.length) H.chunks.forEach((c, i) => { if (c.kind === "list") cand.add(i); });
  for (const i of best.keys()) cand.add(i);
  if (wanted.size) H.chunks.forEach((c, i) => { if (wanted.has(c)) cand.add(i); }); // "beste Karten": Kein Wort davon steht in der englischen Rangliste
  for (const ci of [...cand].sort((a, b) => a - b)) {
    const c = H.chunks[ci];
    // Schlüssel nur am Wortanfang (sonst trifft "work" auch "fireworks"), Text überall
    const key = c._k, txt = c._t;
    let sc = 0, hit = 0, kh = 0, real = onlyFill;
    toks.forEach((t, i) => {
      if (TH[i].key.has(ci)) { sc += (t.length > 2 ? 6 : 2) * W[i]; hit++; kh++; } else if (TH[i].txt.has(ci)) { sc += 1.5 * W[i]; hit++; } else return;
      if (!FILLW.has(t)) real = true;
    });
    // Füllwörter allein sind kein Treffer ("Wie viele Bonds brauche ich" will nicht die Regel zu den Kopien), außer es gibt sonst keinen (rest)
    if (hit && !real && c.kind !== "list" && !best.has(ci)) { if (c.kind !== "finding") rest.push([sc, c]); continue; }
    if (!best.has(ci) && (c.kind === "overview" || (/^ersatz/.test(c.kind) && (!SWAPQ.test(q) || comesIn)) || (!hit && c.kind !== "list" && !wanted.has(c)) || (topOf && /^(bond|collection|finding)$/.test(c.kind)))) continue;
    // Client, App und Simulator-Tests sind nicht schon mit "latest changes" oder "simulator update" gemeint: Ein eigenes Wort muss dabei sein
    // (solo: "Regeln", "ist das verboten", "terms of service" fragen nur dann nach ihm, wenn sonst nichts genannt ist, nicht "stamina rules" oder "how many subs are allowed")
    if (c._hard && !best.has(ci) && !knows(c) && !phr(c) && !toks.some((t) => (t.length > 3 ? c._hard.some((w) => w.startsWith(t)) : c._hard.includes(t)))
      && !(c._solo && !modeCC && toks.some((t) => c._solo.includes(t)) && toks.every((t) => c._solo.includes(t) || (c._weak && c._weak.includes(t)) || FILLW.has(t) || LISTW.has(t) || MODE.test(t)))) continue;
    // (need: Muster, die alle in der Frage stehen müssen. "team morale per round" will nicht die Regel zu einem einzelnen Bond)
    if (((c.kind === "subplan" && !(names(c) && subq)) || !c._need.every((re) => re.test(q))) && !best.has(ci)) continue;
    // "allowed substitutions Peak", "how is damage calculated in Peak": Dauer, Score und Gegnerplan des Club Contest helfen da nicht
    if (c.kind === "cc" && modePeak && !modeCC && !best.has(ci)) continue;
    sc += hit === toks.length ? 10 : 0;
    // Wortpaare der Frage hintereinander im Titel/Text ("specialty trial", "school bonus")
    for (const p of PH) if (p.has(ci)) sc += 5;
    if (c.kind === "player") sc += topOf && toks.every((t, i) => TH[i].key.has(ci)) ? 9 : 1;
    if (does && c.kind === "player" && isOne(c.title)) sc += 26;
    if (howTo && /^(player|tiertest)$/.test(c.kind) && isOne(baseTitle(c.title))) sc += 14;
    if (coachQ && c.kind === "coach" && asked.some((a) => c._tt.has(a))) { sc += 30; first.add(c); }
    if (boosts && /^(memory|event)$/.test(c.kind)) sc -= 14;
    if (memName && c._for && c._for.some((t) => asked.includes(t))) { sc += ci === memo ? 60 : 30; if (memo < 0 || ci === memo) first.add(c); }
    if (c._name && line.includes(c._name)) { sc += 45; first.add(c); }
    if (ver && c.kind === "changelog" && c.title.includes(` ${ver} `)) { sc += 60; first.add(c); }
    if (nr && c.kind === "team-tested" && c.title.endsWith(` #${nr}`)) sc += 6; // die Ziffer allein ist kein Suchwort, vier Teams stünden sonst gleichauf
    if (c._who && onTopic(c) && names(c)) sc += 14;
    if (c.kind === "cc-memtest" && asked.length && !names(c)) sc -= 6;
    if (c._who && others.has(baseTitle(c.title))) sc -= 15;
    // "should I pull Lev or Kenma": die Wertungen der beiden, bei einer kommenden Karte auch ihr Wert für Global. Den anderer Karten, der einen von ihnen nur erwähnt, nicht
    if (versus && /^(tiertest|peak-tier)$|-soon$/.test(c.kind) && mode(c)) sc += !names(c) ? -15 : isOne(baseTitle(c.title)) && (!/-soon$/.test(c.kind) || onTopic(c)) ? 30 : 0;
    if (twins.size && /^(tiertest|peak-tier|player)$/.test(c.kind) && mode(c) && twins.has(baseTitle(c.title))) { sc += versusOne ? (c.kind === "player" ? 20 : 60) : c.kind === "player" ? 40 : 30; if (c.kind !== "player") first.add(c); }
    if (bondQ && c.kind === "bond" && (shared.size ? shared.has(c) : c._of.some(isOne))) { sc += 45; first.add(c); }
    if (pairs.has(c)) { sc += 45; first.add(c); }
    if (lead.has(ci)) first.add(c);
    if (c.kind === "help" && /\b(where|wo)\b/.test(q) && toks.some((t) => !/^(how|use|page)$/.test(t) && c._tt.has(t))) sc += 8;
    // Ein Team mit mehreren genannten Spielern: die Teams, in denen sie zusammen stehen
    if (several && !topic.length && TEAMW.test(q) && /^(cc-team|peak-team|tiertest)$/.test(c.kind) && asked.every((a) => (meant.get(a).length ? meant.get(a) : H._cards.filter((p) => p.who.includes(a))).some((p) => txt.includes(norm(p.title))))) {
      sc += c.kind === "tiertest" ? 14 : 24;
      // Bei Gleichstand zuerst das Team, in dem der zuerst genannte Spieler startet.
      if (c.kind === "cc-team") {
        const starters = words(c.text.split("\n").filter(l => /^Pos \d+ ·/.test(l)).join(" "));
        if (starters.includes(asked[0])) sc += 0.25;
      }
    }
    if (plain && c._who && own(c)) { sc += own(c); if (cards.size) first.add(c); }
    if (best.has(ci)) sc += best.get(ci);
    // Geprüfte Regeln (Einträge "Checked rule: …") sind genau für solche Fragen geschrieben: passt der größere Teil der Wörter, stehen sie vorn.
    // Videos ebenso, wenn die Frage nach einem Video ist. first = auch vor den Einträgen des genannten Spielers (siehe versionNote unten)
    // (bei nur zwei Wörtern müssen beide in der Überschrift stehen: "what counts as a debuff")
    if ((both(c) || lone(c) || phr(c) || (toks.length > 2 ? kh > 1 && (hit >= 0.6 * toks.length || (c.kind === "finding" && core.length > 2 && core.filter((t) => c._k.includes(" " + t)).length >= 0.6 * core.length)) && (c.kind !== "finding" || heavy(c)) : toks.length === 2 && !asked.length && c.kind === "finding" && toks.every((t) => inList(c._tw, t) || (FILLW.has(t) && c._kw.includes(t))))) && ((c.kind === "finding" && fits(c)) || (/^video/.test(c.kind) && VIDEO.test(q)))) { sc += c.kind === "finding" ? fits(c) + (both(c) || (core.length < 3 && lone(c)) ? 20 : 0) + (phr(c) || 0) : 12; first.add(c); }
    // Vollständige Listen (Einträge "List: …") zählen nur die eigenen Wörter der Frage. Bei einer Listenfrage stehen sie vorn, wenn der größere Teil
    // davon im Schlüssel steht (seltene Wörter zählen auch hier mehr: "pack" entscheidet, nicht "most value"), bei bloßen Suchwörtern ("stamina heal") müssen alle passen. Sonst ganz hinten oder gar nicht: Sie sind lang.
    // Bei Gleichstand gewinnt die Liste, deren Überschrift die Wörter nennt und kürzer ist ("who gives Team Morale" vor "other debuffs: …, Team Morale"),
    // Listen über den Gegner und über das Entfernen von Debuffs nur, wenn die Frage danach klingt ("who gives strength to the whole team", "best receivers" wollen etwas anderes), Listen aller
    // Karten einer Position oder Specialty nicht, wenn sie die Spieler einer Schule will ("best libero from Nekoma").
    if (c.kind === "list") {
      const on = LT.filter((t) => inList(c._kw, t)), all = on.length === LT.length, sum = on.reduce((x, t) => x + 6 * idf(t), 0);
      const most = (all || (on.length >= 0.6 * LT.length && sum >= 0.6 * LS) || (two && on.length === 1 && inList(c._kw, on[0]) === 1)) && !(FOEL.test(c._t1) && !foe) && !(/^list: who shortens/.test(c._t1) && cdUp) && !(/^list: debuff cleansers/.test(c._t1) && !CLEANSE.test(q)) && !(mates.length && !rival && /^list: all /.test(c._t1))
        && !(!listQ && /^list: all .*specialty/.test(c._t1) && !/\b(power|quick|receive|block|set|serve|average|kraft|schnell|annahme|zuspiel|aufschlag)\b/.test(q));
      if (!best.has(ci) && (!on.length || (quiet ? !most || (/potential/.test(q) ? /^List: all / : /^List: all (?!memories)/).test(c.title) : !(all || listQ)))) continue;
      const fit = 6 * LT.reduce((x, t) => x + inList(c._tw, t), 0) / (LT.length || 1) + 4 / c._tw.length;
      sc = !most ? sum - 12 : sum + fit + (asked.length ? -8 : all ? 10 : 0) + (quiet ? 0 : listQ ? 14 : on.length > 1 ? 7 : 0) + (BESTQ.test(q) && /^list: highest stats/.test(c._t1) ? 12 : 0);
      sc += best.get(ci) || 0;
    }
    // Ranglisten (wanted oben) nur auf "best setter in CC", "Wer ist der beste Libero im Peak?", "CC tier list": eine Position oder alle, sonst höchstens Modus, Region und Seltenheit
    // ("best libero from Nekoma": erst die Schule, dann die Rangliste)
    if (c.kind === "ranking") { if (!wanted.has(c)) continue; sc = (c.title.startsWith("Peak") ? 50 : 51) - (mates.length && !rival ? 20 : 0); }
    // Videos bleiben auf dem Stand ihres Tages, die anderen Einträge kommen bei jedem Bau neu aus der Seite
    if (/^video/.test(c.kind) && !VIDEO.test(q)) sc -= 3;
    // Nennt die Frage nur Wörter der Überschrift, ist wohl dieser Eintrag gemeint ("cc meta over time receive"), bei allen sicher. Karten haben oben ihre eigene Regel
    // Zahlen zählen nicht mit: Teil 1 und 2 einer Liste oder zwei Versionen passen gleich gut. Die Überschrift eines Videos nennt jedes Kapitel, sie zählt nur auf die Frage nach einem Video
    if (!c._who && !plain && parts.length > 1 && parts.every((t) => c._tt.has(t)) && (!/^video/.test(c.kind) || VIDEO.test(q))) { const l = [...new Set(parts)]; sc += 10 + (c.grp ? 0 : 14 * l.filter((t) => !/^\d+$/.test(t)).length / (c._tn || 1)); if (l.length === c._tt.size) first.add(c); }
    // Teile langer Videos teilen sich viele Wörter (15 Teile, gleiche Themen): wer die ganze Überschrift eines Teils nennt, meint genau diesen
    if (c.grp && norm(c.title).trim() === norm(query).trim()) sc += 40;
    // Änderungsprotokolle nur, wenn sie wirklich passen (sie sind lang und treffen sonst fast jedes Wort)
    // Bei gleichem Treffer die neuere Version zuerst: Sie gilt
    if (c.kind === "changelog") sc -= 12 + 0.01 * c._new;
    // "latest / newest / what's new": die neuesten Versionen zuerst
    if (c.kind === "changelog" && NEWLOG.test(q)) sc += Math.max(0, 30 - 6 * c._new);
    // "What's new in the game?", "Welche Karten sind neu in Global?": der Stand des letzten Updates im Spiel
    if (c.kind === "update" && ((LATEST.test(q) && GAMEW.test(q)) || NEWC.test(q))) sc += 40;
    res.push([sc, c]);
  }
  // (nur, wenn auch die übrigen Wörter irgendwo stehen: "wann kommt Turnier" soll nichts Fremdes liefern)
  if (!res.length && toks.every((t, i) => FILLW.has(t) || TH[i].key.size || TH[i].txt.size)) res.push(...rest);
  res.sort((a, b) => b[0] - a[0]);
  const note = memo >= 0 ? null : versionNote(H, q);
  // "Akaashi's memory next to Bokuto School Festival", "with Korai Winter Sports": Diese Karte ist nur der Zusammenhang. "Bokuto beach vs school skills": beide Karten sind gefragt
  const beside = (p) => new RegExp(`\\b(?:with|mit|next to|neben|beside|alongside|if i have|wenn ich)(?: (?:the|my|a|dem|der|meinem?))? (?:${p.who.join("|")})\\b`).test(q), swap = /\b(compar\w*|vergleich\w*|differen\w*|unterschied\w*|replac\w*|ersetz\w*|swap\w*|switch\w*|tausch\w*)\b/.test(q), noTeam = several && TEAMW.test(q) && res.length > 0 && !/-team$/.test(res[0][1].kind), // „best team Bokuto beach and Korai“, und kein Team hat beide: Dann bekommt jede der zwei Karten ihren Eintrag
    also = note && several && (!TEAMW.test(q) || noTeam) ? mine.filter((p) => swap || noTeam || !beside(p)) : [];
  // Ein Team mit zwei Spielern ("team with Kuroo fireworks and Kenma"): die Teams bleiben vorn, wenn welche gefunden sind
  if ((note && !(several && mine.length && TEAMW.test(q) && res.length && /-team$/.test(res[0][1].kind))) || (twoOf && !several && !TEAMW.test(q))) {
    // die gemeinten Versionen (höchste Seltenheit) nach vorn, damit ihre Einträge sicher dabei sind. Eine zweite Karte, deren Fassung in der Frage steht, ebenso ("Aone Blazing Beach and then Lev")
    const want = new Set((note ? [...note.pick, ...also] : mine).map((x) => x.title)), top = (c) => (want.has(baseTitle(c.title)) || first.has(c) ? 1 : 0);
    res.sort((a, b) => top(b[1]) - top(a[1]) || b[0] - a[0]);
  }
  // Dasselbe Event in mehreren Ausgaben ("Global event: Chain Pack"): erst die laufende, dann die nächste, die vorbei ist zuletzt. Sonst rechnet der Chat mit den Preisen von neulich
  const editions = new Map(); res.forEach(([, c], i) => { if (c.kind === "event") editions.set(c.title, [...(editions.get(c.title) || []), i]); });
  for (const l of editions.values()) if (l.length > 1) { const s = l.map((i) => res[i]).map((x) => [eventState(x[1], now), x]).sort((a, b) => a[0] - b[0]); l.forEach((i, k) => { res[i] = s[k][1]; }); }
  if (!res.length) return (note ? note.text + "\n\n" : "") + `Nothing found in the wiki for "${query}".`;
  // Im Vergleich gehört jedem einer der ersten beiden Plätze, höchstens eine Regel steht davor ("switch from Kuroo FF to Kuroo Flag", "should I pull Bokuto or Hinata"). Ohne das standen
  // dort oft die CC- und die Peak-Wertung derselben Karte
  const side = ([, c]) => (c.title.startsWith("Checked rule: ") ? "" : twins.size > 1 ? (twins.has(baseTitle(c.title)) ? baseTitle(c.title) : "") : (duel || (also.length && !memVs && (!TEAMW.test(q) || noTeam))) && c._who ? asked.filter((a) => c._who.includes(a)).join() : ""), at = res.findIndex((x) => side(x));
  if (at >= 0 && at < 3 && res[at + 1] && side(res[at + 1]) === side(res[at])) { const l = res.filter((x) => side(x) && side(x) !== side(res[at])), x = l.find(([, c]) => isOne(baseTitle(c.title))) || l[0]; if (x) res.splice(at + 1, 0, ...res.splice(res.indexOf(x), 1)); }
  // Drei oder mehr Spieler, nur einige mit Fassung: Jeder bekommt zuerst einen Eintrag, sonst füllen die Einträge der ersten beiden alle Plätze
  if (also.length && asked.length > 2 && !first.has(res[0][1]) && !memVs && !TEAMW.test(q)) { const l = asked.map((a) => res.find((x) => side(x) === a && isOne(baseTitle(x[1].title)))).filter(Boolean).sort((a, b) => res.indexOf(a) - res.indexOf(b)); res.splice(0, res.length, ...l, ...res.filter((x) => !l.includes(x))); }
  // lange Einträge (z. B. die CC-Zeitleiste) dürfen mit c.max mehr Platz haben
  // zusammen höchstens etwa 16 000 Zeichen (die großen Team-Einträge), mindestens ein Treffer
  if (/^Replacement for /i.test(copied)) {
    const card = H.chunks.find(c => c.kind === "ersatz" && norm(c.title) === norm(copied));
    if (card) {
      const index = res.findIndex(([, c]) => c === card);
      if (index >= 0) res.splice(index, 1);
      res.unshift([300, card]);
    }
  }
  const out = [], seen = new Map(); let len = 0;
  for (const [, c] of res) {
    if (out.length >= max) break;
    // Lange Videos stehen in Teilen im Wissen (grp = Video): höchstens zwei Teile desselben Videos, sonst verdrängen sie die anderen Einträge
    if (c.grp) { const n = seen.get(c.grp) || 0; if (n >= 2) continue; seen.set(c.grp, n + 1); }
    // Spieler-Einträge ganz (bis ~4400 Zeichen), sonst fehlen bei langen Kits die letzten Potentials (R2, R4 …)
    // Keep the canonical team title for numbered lookups shared by both regions.
    const title = c.kind === "peak-team" && !/#\s*\d/.test(copied) && /\b(jp|japan)\b/.test(q) && !/\bglobal\b/.test(q)
      ? c.title.replace(/^Peak meta: (Global .*? team #\d+) and (JP .*? team #\d+)/, "Peak meta: $2 and $1") : c.title;
    const L = c.max || (c.kind === "player" ? 5000 : 3000), s = `### ${title}\n${c.text.length > L ? c.text.slice(0, L) + " …" : c.text}`;
    if (out.length && len + s.length > 16500) {
      // Eine fast vollständige Aufstellung noch bis zum letzten ganzen Absatz zeigen.
      const end = s.lastIndexOf("\n", 16500 - len - 2 - 2 * out.length);
      if (c.kind === "cc-team" && end >= 0.8 * s.length) {
        out.push(s.slice(0, end) + " …");
        len += end + 2;
      }
      break;
    }
    out.push(s); len += s.length;
  }
  const extra = perhaps && H.chunks.find((c) => c.title.startsWith(perhaps));
  if (extra && !out.some((s) => s.startsWith(`### ${extra.title}`))) {
    const s = `### ${extra.title}\n${extra.text}`;
    while (out.length > 1 && (out.length >= max || len + s.length > 16500)) len -= out.pop().length;
    out.push(s);
  }
  return (note ? note.text + "\n\n" : "") + out.join("\n\n");
}

// Charakter ohne Variante/Seltenheit gefragt ("Korai", "Kageyama"): gemeint ist die höchste Seltenheit; gibt es dort mehrere
// Versionen, für alle antworten. Liefert { text, pick } oder null.
const RANK = { SP: 0, UR: 1, SSR: 2, SR: 3, R: 4, N: 5 };
const RARW = new Set(["sp", "ur", "ssr", "sr", "r", "n"]);
// Titel eines Eintrags ohne Vorsatz ("Peak tier list: X" -> "X")
const baseTitle = (t) => String(t).replace(/^[^:]*:\s*/, "").replace(/\s+CC tier test$/, "").trim();
let VER = null, VER_KEY = null;
export function versions(H) {
  if (VER && VER_KEY === H) return VER;
  const by = {};
  for (const c of H.chunks) {
    if (c.kind !== "player") continue;
    const m = c.text.match(/^[^–\n]*– (SP|UR|SSR|SR|R|N) /); if (!m) continue;
    const base = c.title.replace(/\s*\(.*\)\s*$/, "").trim(), variant = (c.title.match(/\(([^)]+)\)/) || [])[1] || "";
    (by[norm(base).trim()] = by[norm(base).trim()] || []).push({ title: c.title, r: m[1], variant: norm(variant) });
  }
  VER = by; VER_KEY = H; return by;
}
export function versionNote(H, query) {
  const raw = halfNames(H, norm(query).replace(/\s+/g, " ").trim()).split(/\s+/).filter(Boolean);
  if (raw.some((t) => RARW.has(t))) return null; // Seltenheit genannt
  const every = expand(H, raw.map((t) => bare(H, t))), people = every.filter((t) => H._names.has(t)), exact = precise(H, people);
  const toks = every.filter((t) => !people.includes(t) || exact.includes(t));
  const V = versions(H), hits = [];
  for (const [base, list] of Object.entries(V)) {
    const parts = base.split(/\s+/).filter((p) => p.length >= 3);
    if (!parts.some((p) => toks.includes(p))) continue;
    // Variante genannt (Wort aus dem Klammerteil, z. B. "jazz", "winter sports")?
    const named = list.filter((v) => v.variant && v.variant.split(/\s+/).filter((w) => w.length >= 3).every((w) => toks.includes(w)));
    if (named.length) continue;
    if (list.length < 2) continue;
    hits.push([base, list]);
  }
  if (hits.length !== 1) return null; // kein oder mehrdeutiger Name: nichts erzwingen
  const list = hits[0][1].slice().sort((a, b) => RANK[a.r] - RANK[b.r]);
  const top = RANK[list[0].r], pick = list.filter((v) => RANK[v.r] === top);
  const all = list.map((v) => `${v.title} (${v.r})`).join(", ");
  const text = pick.length === 1
    ? `NOTE: no variant or rarity was named. Versions: ${all}. Answer for the highest rarity: ${pick[0].title} (${pick[0].r}), and say in a few words that you took that one.`
    : `NOTE: no variant or rarity was named. Versions: ${all}. The highest rarity (${pick[0].r}) has ${pick.length} versions: ${pick.map((v) => v.title).join(", ")}. Answer for ALL of them (search each one if needed), one short part per version, so the user does not have to ask again.`;
  return { text, pick };
}

const D = (s) => String(s || "").slice(0, 10);
// Zeiten in den Spieltabellen: Global = UTC, Japan = japanische Zeit (UTC+9)
const gameTime = (now, reg) => new Date(now.getTime() + (reg === "jp" ? 9 * 36e5 : 0)).toISOString().slice(0, 16);
// Events in einer Zeile je Region: was läuft (bis wann) und was in den nächsten 30 Tagen beginnt (ab wann, ohne die, die alle zwei Wochen
// wiederkommen). Jeder Name nur einmal, mit allen Enden bzw. dem ersten Anfang. Belohnungen stehen in den Einträgen der Suche.
function eventLines(H, reg, label, now) {
  const all = (H.events || {})[reg] || [], iso = gameTime(now, reg), soon = gameTime(new Date(now.getTime() + 30 * 864e5), reg), cur = new Map(), next = new Map();
  for (const [s, e, n, often] of all) {
    if (s <= iso && iso <= e) cur.set(n, [...(cur.get(n) || []), D(e)]);
    else if (s > iso && s <= soon && !often && !next.has(n)) next.set(n, `${s === e ? "on" : "from"} ${D(s)}`);
  }
  const say = (m) => m.join(", ") || "none known";
  return `${label} events running now: ${say([...cur].map(([n, t]) => `${n} (until ${[...new Set(t)].join(" and ")})`))}. ` +
    `${label} events coming next: ${say([...next].map(([n, t]) => `${n} (${t})`))}.`;
}
// 0 = das Event läuft, 1 = es kommt noch, 2 = vorbei. Die Zeiten stehen in der ersten Zeile des Eintrags, in der Zeit seines Servers
function eventState(c, now) {
  const t = gameTime(now, c.title.startsWith("JP") ? "jp" : "gl"), l = [...c.text.split("\n")[0].matchAll(/(\d{4}-\d\d-\d\d) (\d\d:\d\d)(?: – (\d{4}-\d\d-\d\d) (\d\d:\d\d))?/g)].map((m) => [`${m[1]}T${m[2]}`, m[3] ? `${m[3]}T${m[4]}` : `${m[1]}T${m[2]}`]);
  return l.some(([a, b]) => a <= t && t <= b) ? 0 : l.some(([a]) => a > t) ? 1 : 2;
}
export function bannerOverview(DATA, now = new Date()) {
  const H = load(DATA); if (!H) return "";
  const today = now.toISOString().slice(0, 10);
  const nm = {}; H.release.forEach((c) => { nm[c.id] = c.name; });
  const who = (b) => b.c.map((id) => nm[id] || id).join(", ");
  // Ohne Ende: Japans Auswahl-Banner stehen offen, bis das Spiel sie schließt. Bis 24.12.2026 fehlten sie hier, und der Bot sagte für Japan "none known"
  // Das Banner für neue Konten steht am Schluss und sagt das dazu
  const neu = (b) => !b.e && /^Beginner/.test(b.name);
  const line = (since) => (b) => `- ${b.e ? `${D(b.s)} – ${D(b.e)}` : `${since} ${D(b.s)}, no end date`}: ${who(b)} (${b.kind.replace("-Auswahl", " select").replace("-Wunsch", " wish")} banner "${b.name}"${neu(b) ? ", only for new accounts" : ""}${/-Auswahl$/.test(b.kind) && b.c.length > 1 ? `, you choose 1 of these ${b.c.length}` : ""})`;
  const part = (reg, label) => {
    const all = H.banners[reg] || [], iso = gameTime(now, reg);
    const cur = all.filter((b) => b.s <= iso && (!b.e || iso <= b.e)).sort((x, y) => neu(x) - neu(y)), next = all.filter((b) => b.s > iso).slice(0, 8);
    return `${label} running now:\n${cur.map(line("since")).join("\n") || "- none known"}\n${label} coming next (from the game files, can still change):\n${next.map(line("from")).join("\n") || "- none known yet"}`;
  };
  // Vor ihrem ersten Tag in Japan ist eine Karte nirgends zu haben: ohne den Hinweis nannte der Bot sie „nur in Japan“
  const jpDay = gameTime(now, "jp").slice(0, 10), soon = H.release.filter((c) => !c.gl && c.glEst).sort((a, b) => (a.glEst < b.glEst ? -1 : 1))
    .map((c) => `- ${c.name}: ${c.jp > jpDay ? "not out yet, JP from" : "JP"} ${c.jp}, Global estimated ≈ ${c.glEst}`).join("\n");
  const school = (n) => { const x = ccSchool(H, now, n), sp = (H.ccSpec || {})[x]; return x ? x + (sp ? ` (specialty ${sp}, a ${H.ccCounter[sp]} team counters it)` : "") : "?"; };
  return `Today is ${today}. Banner plan from the Fly High Hub wiki (tab Release-Plan, data ${H.relMade}):
${part("gl", "Global")}
${part("jp", "JP")}
${eventLines(H, "gl", "Global", now)}
${eventLines(H, "jp", "JP", now)}
Not in Global yet (estimated Global date = JP date + ${H.lag} days, median of the last releases):
${soon || "- none"}
Club Contest opponent school this week: ${school(0)}, next week: ${school(1)}.`;
}
