// Kopie von hfh-discord-bot/src/hub.js für den Web-Chat. Wissen aus dem Fly High Hub (wissen-hub/hub.json, erzeugt mit tools/hub-wissen.cjs):
// - searchWiki(query): Tierlisten-Test je Charakter (warum so gerankt), Spieler, Skills, Memories, Coaches, Bonds, Kollektionen, Schulen, Exercising, Codes (für das Tool search_wiki)
// - bannerOverview(now): laufende und kommende Banner und Events Global + JP, bald in Global, CC-Gegner der Woche (kommt in jeden Prompt)

// hub.json (Wiki, aus dem Hub) + tiertest.json (Tierlisten-Test des CC-Simulators, tools/tiertest-wissen.cjs)
// + extra.json (Peak-Tierliste/-Potentials/-Rollen, Bald in Global, CC-Resonanz/Memory; tools/hub-extra.cjs)
// Web-Fassung (Cloudflare): die Daten kommen fertig zusammengeführt aus ../chat-api/daten.js (tools/wissen/build.cjs).
let HUB = null;
function load(DATA) {
  if (!HUB) {
    HUB = DATA;
    for (const c of HUB.chunks) { c._k = " " + norm(c.keys); c._t = norm(c.text); c._tt = new Set(words(c.title).filter((w) => !STOP.has(w))); c._tn = [...c._tt].filter((w) => !/^\d+$/.test(w)).length; c._need = (c.need || []).map((x) => new RegExp(x)); if (c.weak) c._weak = words(c.weak); if (c.solo) c._solo = words(c.solo); if (c.weak || c.solo) c._hard = words(c.keys).filter((w) => !(c._weak || []).includes(w) && !(c._solo || []).includes(w)); if (c.kind === "list") { c._kw = words(c.keys); c._tw = words(c.title); c._t1 = c.title.toLowerCase(); } if (c.kind === "finding") { c._kw = words(c.keys); c._ph = (c.phrases || []).map((x) => ` ${words(x).join(" ")} `); } if (c.kind === "bond") c._of = ((c.title.match(/\(bond: (.*)\)$/) || [])[1] || "").split(" + "); }
    HUB._df = new Map();
    // Web-Fassung: Wortverzeichnis, damit eine Suche nicht alle 3 MB Text durchgehen muss (Cloudflare rechnet CPU-Zeit knapp).
    // Ein Suchwort hat keine Leerzeichen, also gilt: txt.includes(t) <=> ein Wort des Textes enthält t,
    // key.includes(" " + t) <=> ein Wort des Schlüssels beginnt mit t. Ergebnis wie im Bot.
    const addAll = (map, str, i) => { for (const w of str.split(/\s+/)) if (w) { let a = map.get(w); if (!a) map.set(w, (a = [])); if (a[a.length - 1] !== i) a.push(i); } };
    HUB._tv = new Map(); HUB._kv = new Map(); HUB._hit = new Map(); HUB._pair = new Map();
    HUB.chunks.forEach((c, i) => { addAll(HUB._tv, c._t, i); addAll(HUB._kv, c._k, i); });
    HUB._names = new Set(HUB.chunks.filter((c) => c.kind === "player" || c.kind === "coach").flatMap((c) => norm(c.title.replace(/\(.*$/, "")).split(/\s+/)).filter((w) => w.length > 2));
    HUB._schools = HUB.chunks.filter((c) => c.kind === "school" && / \(school\)$/.test(c.title)).map((c) => c.title.replace(/ \(school\)$/, ""));
    // jede Karte mit Namen, Variante ("winter sports") und Seltenheit
    HUB._cards = HUB.chunks.filter((c) => c.kind === "player").map((c) => { const [, n, v = ""] = c.title.match(/^([^(]*)(?:\((.*)\))?/); return { title: c.title, who: words(n), v: words(v), r: ((c.text.match(/^[^–\n]*– (SP|UR|SSR|SR|R|N) /) || [])[1] || "").toLowerCase() }; });
    // Wie ein Bond oder eine Kollektion heißt ("Perfect Chemistry"), ohne Artikel. Nicht dabei: ein einzelnes Wort, der Name einer Fassung ("Blazing Beach") und "KARASUNO's Setter", das fragt eher nach dem Spieler
    for (const c of HUB.chunks) if (c.kind === "bond" || c.kind === "collection") { const n = words(c.title.replace(/ \((bond|collection):.*$/, "")).filter((w, i) => i || w !== "the"); if (n.length > 1 && !HUB._cards.some((p) => p.v.join(" ") === n.join(" ")) && !HUB._schools.some((x) => n.includes(words(x)[0]))) c._name = ` ${n.join(" ")} `; }
    for (const c of HUB.chunks) if (c.kind === "memory") c._for = words(c.title).filter((w) => HUB._names.has(w));
    // wen ein Eintrag im Titel nennt: für Funde und für die Themen einer Karte (TOPIC). Bei Funden auch, welche Karten es genau sind: "Tanaka (SSR)"
    for (const c of HUB.chunks) if (c.kind === "finding" || c.kind === "player" || TOPIC.some((x) => x.kind.test(c.kind))) c._who = words(c.title).filter((w) => HUB._names.has(w));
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

const norm = (s) => String(s || "").toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9぀-鿿%+\s-]/g, " ");
const words = (s) => norm(s).split(/[\s-]+/).filter(Boolean);
// "Kitas Memory", "Korais Ult": der Name ohne das s am Ende
const bare = (H, t) => (/s$/.test(t) && !H._names.has(t) && H._names.has(t.slice(0, -1)) ? t.slice(0, -1) : t);
const LATEST = /\b(latest|newest|recent|recently|lately|last|neueste|neuesten|letzte|letzten|zuletzt)\b|\bwhat s new\b|\bwhats new\b|\b(was|gibt) .*\bneue?s?\b|\bneuerungen\b/;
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
const ALLOF = "(?:every(?:one|body|thing)?|all|alles?|jede\\w*) (?:\\S+ ){0,3}?", ALLBUT = `(?:(?:^|(?:i|we|ich|wir) (?:\\S+ ){0,2}?)(?:have|got|own|pulled|hab\\w*|besitz\\w*)|(?:have|own|hab\\w*|besitz\\w*) (?:i|we|ich|wir)) (?:\\S+ ){0,2}?${ALLOF}(?:except|besides|ausser|bis auf)`, HAVEALL = new RegExp(`\\b${ALLBUT}\\b`);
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
  { title: "Gift codes (Global)", word: /^(codes?|gift-?codes?|geschenkcodes?|redeem|einlosen|promo-?codes?|gutscheincodes?)$/, rest: /^(gift|new|neue\w*|latest|aktuelle\w*|current|active|working|enter|eingeben|where|wo|how|free|gratis|today|heute|december|dezember|rewards?|belohnung(en)?|global|jp|japan|promo|expired?|abgelaufen|valid|gultig\w*)$/ },
];
// Fragen von Einsteigern, deren Wörter nicht zum richtigen Eintrag führen ("why do I lose in peak", "how do I get to master"). ask = so fragt man, not = dann ist etwas anderes
// gemeint, say = was sonst noch dastehen darf (dazu Füllwörter und Modus; ohne say zählt nur ask), want = Titelanfang und Punkte. Ohne Kartennamen, Schule und Team; team = auch, wenn ein Team gefragt ist, any = immer
const CARDW = "(?:sps?|urs?|ssrs?|srs?|cards?|karten?|characters?|charakter\\w*|players?|spieler\\w*|units?)", MOVEW = "(?:swap\\w*|tausch\\w*|transfer\\w*|ubertrag\\w*|exchang\\w*|mov(?:e|es|ing)|switch\\w*)", LEVELW = "(?:resonan[cz]\\w*|skill ?(?:levels?|stufen?)|dupes?)", CARD1 = new RegExp(`^${CARDW}$`);
const BUILDV = "(?:upgrad\\w*|level\\w*|resonat\\w*|resonanz|resonance|improv\\w*|verbesser\\w*|aufwert\\w*|aufzuwerten|hoch(?:zieh|level)\\w*|build\\w*|invest\\w*|train\\w*|ausbau\\w*|focus|focus on|fokus\\w*|max|raise|steiger\\w*)";
const BUILDN = "(?:potentials?|potis?|pots|memor(?:y|ies|ys)|erinnerung\\w*|skills?|skill levels?|cop(?:y|ies)|kopien)";
const UPNOT = /\b(ssrs?|srs?|urs?|sps?|sub(s|bed)?|substitut\w*|serv(e|es|ing)|spik\w*|set(s|ting)?|block\w*|receiv\w*|rall(y|ies)|buffs?|start\w*|(which|what|welche\w*) (skills?|ults?))\b/;
const SCHOOLB = /\bschool[ -]?(bonus\w*|bonds?|buffs?)\b|\bschul(bonus|boni|bond\w*)\b|\b(school|schule)\b.*\b(best|beste\w*|strongest) (school )?(bonus|bonds?|buffs?)\b|\b(mono|only one|just one|one|single|same|eine|einer|gleiche\w*) (school|schule)\b/;
const START = [
  // "soll ich Diamanten kaufen": Echtgeld, nicht die Läden im Spiel. "what should I buy with diamonds" fragt nach den Läden
  { ask: /\b(buy(ing)?|purchas(e|ing)|top ?up|recharg\w*)\b (\S+ ){0,2}(diamonds?|dias?)\b|\bdiamant(en)? (\S+ ){0,1}(kaufen|kauf|aufladen)\b|\b(kaufe?|kaufen) (\S+ ){0,2}diamanten\b/, not: /\b(with|using|for|mit|fur|von)\b (\S+ ){0,2}(diamonds?|diamanten)\b|\b(stamina|ausdauer|energy|energie|exp|gold|tickets?|packs?|pakete?)\b/, want: [["Real-money packs", 40]] },
  // "what should I buy first": Läden und Pakete, kein Banner. Ein "pass" ist im Volleyball auch die Annahme ("who has the best pass"). "which SP should I buy" bleibt eine Frage nach der Karte
  { ask: /\b(packs?|pakete?|bundles?|pass(es)?)\b.*\b(buy\w*|kauf\w*|first|zuerst|worth|lohn\w*|best\w*)\b|\b(buy\w*|kauf\w*|worth|lohn\w*|best\w*)\b.*\b(packs?|pakete?|bundles?|pass(es)?)\b/, not: /\b(who|whom|whose|wer|wen|wem|players?|spieler\w*|cards?|karten?|characters?|charakter\w*|setters?|liberos?|teams?|receiv\w*|(?<!\b(?:buy|get|kaufen) )first pass(?! or\b)|volleyball(?! (?:pass(?:es)?|packs?|pakete?|bundles?)\b))\b/,
    say: /^(packs?|pakete?|bundles?|pass(es)?|battle|monthly|premium|season|weekly|volleyball|themed|buy\w*|kauf\w*|first|zuerst|worth|lohn\w*|money|geld|real|echt\w*|shops?)$/, want: [["Real-money packs", 96], ["Checked rule: Which shops are there", 60]] },
  { ask: /\b(buy\w*|purchas\w*|kauf\w*)\b/, not: /\b(who|whom|wen|wer|packs?|pakete?|bundles?|pass(es)?)\b/, say: /^(buy\w*|purchas\w*|kauf\w*|first|zuerst|worth|lohn\w*|money|geld|shops?|stores?|laden|items?|sachen|dinge)$/, want: [["Checked rule: Which shops are there", 120], ["Real-money packs", 92]] },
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
  { ask: /\bselect\b/, say: /^(select|supreme|recruit)$/, want: [["Checked rule: Which SP should I pick", 60]] },
  { ask: /^(what|was) (is|s|ist|gibt es|gibt s) (new|neu|neues)\b/, say: /^(new|neu\w*|game|spiel|global|today|heute)$/, want: [["What's new", 60]] },
  { ask: /\b(sims?|simulators?)\b.*\b(game|in-?game|spiel|real\w*|echt\w*|actual\w*)\b|\b(game|in-?game|spiel|real\w*|echt\w*|actual\w*)\b.*\b(sims?|simulators?)\b/, not: /\b(ratings?|wertung|help|test\w*|private|server)\b/, say: /^(sims?|simulators?|in-?game|real\w*|echt\w*|actual\w*|scor\w*|points?|punkte?n?|results?|ergebnis\w*|differ\w*|unterschied\w*|anders|same|gleich\w*|higher|lower|hoher|niedriger|match(es)?|vs|versus|compar\w*|vergleich\w*|accura\w*|genau\w*|close|nah|hub|cc)$/, want: [["How accurate is the CC simulator?", 60]] },
  { ask: /^(?=.*\b(cc|club contest)\b)(?=.*\bpeak\b).*\b(differen\w*|unterschied\w*|unterscheid\w*|compar\w*|vergleich\w*|vs|versus|or|oder|important|wichtiger)\b/, say: /^(differen\w*|unterschied\w*|unterscheid\w*|compar\w*|vergleich\w*|vs|versus|between|zwischen|main|more|mehr|important|wichtiger|focus|mode|modes|modus)$/, want: [["Club Contest: how it works", 60], ["Peak Challenge rules", 58]] },
  { ask: /\b(get|reach|hit|climb|push|erreich\w*|komm\w*|schaff\w*|aufsteig\w*)\b.*\b(silver|platinum|platin|master|ace)( rank| rang)?$/, say: /^(reach|hit|climb|push|erreich\w*|schaff\w*|aufsteig\w*|silver|platinum|platin|master|ace|ranks?|rang|season|saison|fast\w*|schnell\w*)$/, want: [["Peak Challenge rules", 60], ["Hub video: Peak Challenge complete guide", 40]] },
  { ask: /^(?=.*\bpeak\b)(?=.*\b(los(e|es|ing|t)|loosing|verlier\w*|verlor\w*|win|wins|winning|gewinn\w*|improv\w*|verbesser\w*|better|besser|stuck)\b)/, not: /\b(points?|punkte?n?|cards?|karten?|vs|or|oder)\b/, say: /^(los(e|es|ing|t)|loosing|verlier\w*|verlor\w*|wins?|winning|gewinn\w*|improv\w*|verbesser\w*|stuck|match(es)?|games?|fights?|so|always|keep|more|often|mehr|ofter|standig|dauernd|my|defen[sc]e|attack|abwehr|angriff)$/, want: [['How to use the page "Improve Peak team"', 60], ["Hub video: Peak Challenge complete guide", 50], ["Peak Challenge rules", 40]] },
  { ask: /^(?=.*\b(cc|club contest)\b)(?=.*\b(scor\w*|points?|punkte?n?)\b)/, say: /^(scor\w*|points?|punkte?n?|high|highest|max\w*|hochst\w*|count\w*|zahl\w*|berechn\w*|calculat\w*|explain\w*|erklar\w*|systems?)$/, want: [["Club Contest: how it works", 60]] },
  { ask: /^(?=.*\b(scor\w*|points?|punkte?n?)\b)(?=.*\b(low|niedrig\w*|bad|schlecht\w*|improv\w*|verbesser\w*|increas\w*|rais\w*|steiger\w*|erhoh\w*|higher|hoher\w*|more|mehr|better|besser)\b)/, not: /\b(peak|pvp|arena|tester|testers|sim\w*|discord)\b/, say: /^(scor\w*|points?|punkte?n?|low|niedrig\w*|bad|schlecht\w*|improv\w*|verbesser\w*|increas\w*|rais\w*|steiger\w*|erhoh\w*|higher|hoher\w*|more|mehr|so|always|boss|friends?|freunde?|bekomm\w*|krieg\w*)$/, want: [["Club Contest: how it works", 60], ['How to use the page "Team Coach (CC)"', 50]] },
  // Wirkt der Schulbonus, zählt er im Peak, bringt eine reine Schule etwas: erst wie Boni funktionieren. "Which school has the best bonus", "all school bonuses": alle nebeneinander
  { ask: SCHOOLB, not: /\b(ratings?|week|woche|opponent|gegner|boss|against|vs|gegen)\b/, team: true, want: [["All school bonuses at a glance", 80], ["How bonds work", 50]] },
  { ask: { test: (q) => SCHOOLB.test(q) && /\b(do|does|how|why|is|are|works?|matters?|counts?|worth|good|zahl\w*|funktionier\w*|wirk\w*|gilt|wichtig|lohn\w*|bringt)\b/.test(q) && !/\b(which|all|every|welche\w*|alle|best|beste\w*)\b/.test(q) }, not: /\b(ratings?|week|woche|opponent|gegner|boss|against|vs|gegen)\b/, team: true, want: [["How bonds work", 110]] },
  // "can I use SP tickets on the UR banner"
  { ask: /\b(use|benutz\w*|nutz\w*|verwend\w*|work|gelten|gehen)\b.*\btickets?\b|\btickets?\b.*\b(use|benutz\w*|nutz\w*|verwend\w*|work|gelten|gehen|expire\w*|verfallen)\b/, not: /\b(how many|how much|wie viele?|codes?|radiant|events?)\b/, want: [["Banner odds, pity, cost", 60]] },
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
  // "which ur first", "best SR card", "which SSR should I wish for": je Seltenheit die besten
  { ask: /\b(ranking|rangliste|tier-?list\w*|best|beste\w*|top)\b.*\b(rarity|rarities|seltenheit\w*)\b/, want: [["CC ranking by rarity", 64], ["Peak ranking by rarity", 63]] },
  { ask: /\bssrs?\b/, say: /^(ssrs?|wish\w*|wunsch\w*|pick|get|pull\w*|zieh\w*)$/, not: /\b(how many|how much|wie viele?|pity|chance|odds|free|gratis|r[2-6])\b/, want: [["CC ranking by rarity", 100], ["Peak ranking by rarity", 99]] },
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
const NOCARD = /\b(packs?|pass(es)?|shop|events?|codes?|coach(es)?|(returning|come-?back) players?|returner\w*)\b/, MEMQ = /\b(mems?|memor(y|ies|ys)|erinnerung(en)?)\b/;
// „Ich habe Korai nicht, wen nehme ich stattdessen?“ (24.12.2026): Zu jeder Karte der Bestteams steht der gemessene Ersatz in einem eigenen Eintrag. Vorher kam ihr
// Bestteam, in dem sie natürlich mitspielt. SWAPNO: Geht es um Memorys, Potentials, Wechsel im Match, Kopien oder Banner, ist kein Ersatz für die Karte gemeint
const SWAPQ = /\b(?:replac\w*|\w*replaceable|alternativ\w*|substitutes? for|instead|in place of|(?:budget|cheap\w*|billig\w*|gunstig\w*) (?:options?|versions?|swaps?)|ersatz(?!bank|spieler(?! fur\b))\w*|ersetz\w*|unersetz\w*|(?:an)?statt|stattdessen|anstelle|similar (?:to|cards?|players?)|ahnlich\w* (?:wie|zu|karten?|spieler)|(?:next|second|zweit) ?best\w* (?:thing )?(?:to|after|nach))\b/;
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
  `\\b(?:need|brauch\\w*) ${ART}${THIS}(?! teams?\\b)`, "@ (?:\\S+ ){0,2}?(?:fehlt|fehlen|missing|necessary|required|mandatory|essential|must(?: |-)?have|notig|notwendig|pflicht|unverzichtbar)\\b", `\\bfehl(?:t|en) (?:mir |uns )?${ART}${THIS}`,
  `(?<![@#] )\\b(?:${NEG}|doesn t|does not|hasn t|has not) ${SMALL}${OWN} ${ART}${THIS}${HASEN}`, `@ (?:i|we|you|they) ${NEG} ${SMALL}${OWN}\\b(?! ${ART}[@#])`,
  `\\b${GET} (?:ich |wir |du |man )?${ART}@ ${NOT}\\b${HASDE}`, `@ ${GET} (?:ich|wir|du|man) ${NOT}\\b${HASDE}`, `@ ${NOT} (?:${GET}|gezogen)\\b`].join("|"));
function lacks(H, q, asked) {
  const cards = H._cards.filter((p) => asked.some((a) => p.who.includes(a))), t = q.split(/[\s-]+/), runs = []; // auch "Term-End Lev"
  const name = (w) => w && cards.some((p) => p.who.includes(bare(H, w))), more = (w) => w && ((RARW.has(w) && w.length > 1) || cards.some((p) => p.v.includes(w) || (ALIASES[w] && words(ALIASES[w]).join(" ") === p.v.join(" "))));
  // Eine Nennung = Vor- und Nachname, Fassung und Seltenheit am Stück ("Winter Sports Korai"), auch mehrere Karten mit "und" dazwischen
  for (let i = 0, j; i < t.length; i = Math.max(j, i + 1)) {
    for (j = i; name(t[j]) || more(t[j]) || (j > i && /^(and|und|or|oder|nor|noch|plus)$/.test(t[j]) && (name(t[j + 1]) || more(t[j + 1]))); j++);
    if (t.slice(i, j).some(name)) runs.push([i, j]);
  }
  const sign = (r) => runs.reduceRight((l, x) => [...l.slice(0, x[0]), x === r ? "@" : "#", ...(bare(H, t[x[1] - 1]) === t[x[1] - 1] ? [] : ["s"]), ...l.slice(x[1])], t).join(" ");
  return asked.filter((a) => runs.some((r) => t.slice(...r).some((w) => bare(H, w) === a) && GONE.test(sign(r))));
}
const MAYBE = new RegExp(`\\b(?:${NEG}|no|not|without|ohne|nicht|nich|nie|kein\\w*|weder|neither|missing|missed|skipped|lack\\w*|fehl\\w*|except|but|ausser|bis auf)\\b`), HAVEW = new RegExp(`\\b(?:${OWN}|${GET}|without|ohne|missing|missed|skipped|lack\\w*|fehl\\w*|gezogen)\\b`);
// Ohne Namen: "I don't have all the cards of the best team", "Was, wenn ich nicht alle Karten habe?"
const LACKQ = new RegExp(`(?:^|\\b(?:i|we) (?:(?:still|just|also|currently) )?|\\b(?:if|when|because|and|but|who) (?:(?:i|we|you|u|they|people|someone|one) )?(?:(?:still|just|also) )?)${NEG} ${SMALL}${OWN}\\b|\\b(?:i|we|you) (?:have|got) no\\b|\\b${HAVE} (?:ich |wir |du |man )?(?:\\S+ ){0,4}?(?:nicht|nich|nie|kein\\w*)\\b|\\b(?:nicht|kein\\w*) (?:\\S+ ){0,5}?${HAVE}\\b`);
// "I am missing some cards of the best team", "Ersatz für fehlende Karten". "Which cards am I missing?" fragt dagegen nach der Seite mit den fehlenden Karten
const MISSQ = /\b(missing|lack(ing)?|fehl(t|en|ende\w*))\b/, MISSNO = /\b(which|welche\w*|page|seite|noch|(?:who|what|wer|was) (?:is|s|are|am i|fehlt|fehlen))\b/, SWAPW = /^(missing|lack\w*|fehl\w*|\w*replaceable|ersetzbar\w*|if|wenn|falls|some|einige|paar|still|yet|just|currently|noch|nicht|m|re)$/;
const SWAPNO = /\b(in (?:the |a )?match|(?<!zuruck )im (?:match|spiel)|mems?|memor\w*|erinnerung\w*|potentials?|potentiale|potis?|(?<!\b(?:can|could|to|will) )sets?|substats?|coach\w*|trainer|bonds?|bindung\w*|resonan\w*|r[1-6]|cop(y|ies)|kopien?|dupes?|skills?|\w*wechsel\w*|subbed|subbing|bench|bank|rall(y|ies)|diamonds?|diamanten|tickets?|banners?|pity|pull(s|ing)?|sav(e|ing)|worth|wait|milk|milch|cheers?|liberos? (swap|tausch)|re-?runs?|(come|comes|coming|came|be) back|(when|wann|will|does) .*(returns?|returning)|(kommt?|kommen|kehrt) .*(zuruck|wieder)|wiederkomm\w*|zuruckk\w*)\b/, BUILDS = /(?<!\b(?:to|i|we|you|can|should|would|please) )\bbuilds?\b/; // "alternative build for Korai", nicht "how do I build a team without Korai"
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
const FILLW = new Set(("viel viele vielen many much need needed needs brauche brauchen braucht brauch benotige soll sollte sollen nehmen nehme nimmt wahlen wahle choose choice pick take bring brings bringt bringen insgesamt total empfehlung empfehlen recommendation recommend wunsch works work working " +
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
const POTQ = new RegExp(SETQ.source + "|\\b(main|sub) ?stats?\\b|\\bcrit\\w* (or|oder|vs|versus)\\b|\\b(or|oder|vs|versus) crit|\\b(need\\w*|brauch\\w*|much|viel|enough|genug|builds?)\\b.*\\bcrit"), KITQ = { test: (q) => GIVE1.test(q) && !SETQ.test(q) };
const TOPIC = [
  { word: /^(resonan[cz]\w*|r[1-6]|dupes?|copies|kopien)$/, kind: /^reso$/, rule: /resonance|\br[1-6]\b/ },
  { word: /^(memor(y|ies|ys)|erinnerung(en)?)$/, kind: /^cc-memtest$/, rule: /memor/ },
  { word: /^(potentials?|potentiale|potis?|substats?|nebenwerte)$/, kind: /^(cc|peak)-pot(why)?$/, rule: /potential/ },
  // "which set for Lev", "Bokuto crit or power", "how much crit does Korai need": seine Potentials. "does Kita give crit", "what set skill does Kageyama have" nicht
  { word: /^(sets?|crit\w*|krit\w*|stats?)$/, kind: /^(cc|peak)-pot(why)?$/, rule: /potential/, also: POTQ, not: KITQ },
  { word: /^(role|rolle)$/, kind: /^(peak-why|tiertest)$/ },
  { word: /^(replac\w*|alternativ\w*|substitute|ersatz\w*|ersetz\w*)$/, kind: /^ersatz$/, one: true },
  { word: /^value$/, kind: /^(cc|peak)-soon$/, also: /\bglobal\b/ },
  { word: /^(stamina|ausdauer|energy|energie)$/, kind: /^player$/ },
  { word: /^(teams?|line-?ups?|aufstellung(en)?|teammates?|mitspieler|around|fits?|passt|passen)$/, kind: /^(tiertest|peak-why)$/, one: true, not: GIVES },
  { word: /^(tiers?|tierlist|tierliste|ranks?|ranking|worth|pull(ing)?|lohnt|ziehen|holen)$/, kind: /^(tiertest|peak-tier)$/, alone: true },
  { word: /^(strong|stark|viable|useful|usable|brauchbar|rated)$/, kind: /^(tiertest|peak-tier)$/, alone: true }, // "how strong is Bokuto BB in peak"
  // "when does Bokuto SCF come to Global": Die Termine stehen auf seiner eigenen Seite
  { word: /^(when|wann|releas\w*|comes?|coming|kommt|kommen|erschein\w*|datum)$/, kind: /^player$/, alone: true },
];
const FORMW = /^(tests?|steps?|stufen?|list|liste|meta|why|warum|wieso)$/, WHYQ = /\b(why|warum|wieso|weshalb)\b/;
// Themen, die im Eintrag der Karte selbst stehen
const KIT = /^(skills?|s[1-5]|ults?|ultimates?|effects?|kit|fahigkeit(en)?|r[1-6])$/, MODE = /^(cc|peak|jp|japan|global)$/;
const STOP = new Set("the a an is are of for in on to and or with what which who how does do i my me you your it its be best good next get should can about from at this that ist der die das und oder ein eine wie was wer welche welcher mit von für im fur des dem den einen einem einer eines vom beim zum zur sind hat haben auf ich du man es kann kannst können welches welchen welchem mein meine meinen meinem meiner ins zu am bei neben sich beste besten bester bestes wen wem wessen whom whose where wo worauf darauf wofur wozu".split(" "));
// "what's", "doesn't", "I'm", "Korai's": Nach norm stehen s, t und m einzeln da und zählten als eigenes Wort der Frage. "What's new" ist ein Titel
// Die Positionsbuchstaben aus dem Spiel stehen auch allein: "best S in peak", "which L is best", nicht "S tier"
const POSL = /\b(best|beste\w*|top|strongest|which|good|gute\w*) (s|l)\b(?![ -]?(tiers?|ranks?|rang)\b)/g;
const APO = /\b(what|who|how|where|when|it|that|there|here|let|he|she) s\b(?! new\b)|\b(?:don|doesn|didn|isn|aren|wasn|weren|can|won|couldn|shouldn|wouldn|haven|hasn) t\b|\b(i|you|we|they|he|she|it) (?:m|re|ve|ll|d)\b/g;
// gängige Abkürzungen der Varianten (wie auf der Seite)
const ALIASES = { ws: "winter sports", wb: "winter break", scf: "school festival", te: "term-end", ff: "fireworks festival", spf: "sports festival", as: "after-school", bb: "blazing beach", hw: "halloween", flag: "school flag" };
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
  for (const [w, a] of H._kv) if (w.startsWith(t)) for (const i of a) key.add(i);
  for (const [w, a] of H._tv) if (w.includes(t)) for (const i of a) txt.add(i);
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
const MODES = "(?: (?:cc|club contest|peak|pvp|best|beste|good|gute|meta|global|jp|japan|attack|defen[sc]e|angriffs?|abwehr|power|quick|receive|block))*", TEAMN = "(?:teams?|line-?ups?|aufstellung(?:en)?)";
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
const PLAINW = new Set("aus only nur mono full around strong stronger top solid ideal perfect optimal great right proper recommended recommend recommendation suggest suggestion use using used play playing run take bring need needed build make setup comp comps composition field counter counters beat beats beating win wins winning defeat defeating fight fighting face facing effective please pls bitte now today current this these here there one everyone if where s t re starke starkes starker starken optimales optimale perfektes perfekte ideales ideale richtiges richtige passendes passende empfehlung empfiehlst empfehlen spielen spiele nehmen nehme nimmt brauche brauch brauchen bauen baue aufstellen stellen einsetzen kontern kontert schlagen schlage schlagt besiegen besiege gewinnen gewinnt gewinne gegen vs versus against jetzt heute aktuelle aktuelles hier we our unser unsere wir team teams lineup lineups line-up up line aufstellung aufstellungen club contest season saison attack defense defence angriff abwehr power quick receive block boss opponent opponents gegner enemy week woche school schule next nachste nachsten nachster naechste naechsten".split(" "));

export function searchWiki(DATA, query, max = 5, now = new Date()) {
  const H = load(DATA); if (!H) return "The wiki data is not available.";
  const q = without(H, norm(String(query).slice(0, 600)).replace(/\s+/g, " ").trim()).replace(/\bdate ?(tech|kou?)\b/g, "date kogyo").replace(/^(?=.*\b(?:sp|select|banner)\b)(.*)\bwhich one\b/, "$1which one choose").replace(/\b(wofur|wozu)\b(.*) gut$/, "$1$2"); // "free SP which one": die Auswahl. "wozu ist X gut": das "gut" ist keine Wertung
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
  const named = toks.filter((t) => H._names.has(t)), asked = precise(H, named), names = (c) => asked.some((t) => c._who.includes(t));
  // "Set Boost: Kenjiro Shirabu" ist der Name EINER Memory (hier die der SSR), nicht die Frage nach Shirabu. Ohne das kam die Memory seiner höchsten Seltenheit
  const memos = asked.length && /\bboost\b/.test(q) ? H.chunks.map((c, i) => [i, c]).filter(([, c]) => c.kind === "memory" && c._for && c._for.some((t) => asked.includes(t)) && ` ${q} `.includes(` ${norm(c.title.split(":")[0]).replace(/\s+/g, " ").trim()} `)) : [];
  const longest = Math.max(0, ...memos.map(([, c]) => c.title.indexOf(":"))), exactMemo = memos.filter(([, c]) => c.title.indexOf(":") === longest), memo = exactMemo.length === 1 ? exactMemo[0][0] : -1;
  // same = die Karten, auf die alle genannten Namen passen; keine = mehrere Spieler sind genannt
  const same = asked.length ? H._cards.filter((p) => asked.every((a) => p.who.includes(a))) : [], several = asked.length > 1 && !same.length;
  const parts = toks.flatMap((t) => t.split("-")), said = asked.length ? TOPIC.filter((x) => parts.some((t) => x.word.test(t)) && (!x.also || x.also.test(q)) && !(x.not && x.not.test(q)) && !(x.one && several)) : [], topic = said.some((x) => !x.alone) ? said.filter((x) => !x.alone) : said;
  // Welche Karten eines Namens gemeint sind: nach der Variante ("Tanaka Sakura"), sonst nach der Seltenheit ("Kita SSR"); leer = nichts dazu gesagt
  const rar = toks.filter((t) => t.length > 1 && RARW.has(t)), meant = new Map(asked.map((a) => {
    const l = H._cards.filter((p) => p.who.includes(a)), v = l.filter((p) => p.v.length && p.v.every((w) => parts.includes(w)));
    return [a, v.length ? v : l.filter((p) => rar.includes(p.r))];
  }));
  // Dieselben Karten, ohne Angabe die mit der höchsten Seltenheit (wie versionNote)
  const picks = (a) => { const l = H._cards.filter((p) => p.who.includes(a)), r = (p) => RANK[p.r.toUpperCase()] ?? 9, top = Math.min(...l.map(r)); return meant.get(a).length ? meant.get(a) : l.filter((p) => r(p) === top); };
  const isOne = (title) => asked.some((a) => picks(a).some((p) => p.title === title));
  // Eintrag zu einem gefragten Thema: im genannten Modus, bei den Potentials mit "why" die Begründung, sonst der Build
  const mode = (c) => modeCC === modePeak || modePeak === /^peak/i.test(c.title);
  const onTopic = (c) => topic.some((x) => x.kind.test(c.kind)) && mode(c) && (!/^cc-pot/.test(c.kind) || WHYQ.test(q) === (c.kind === "cc-potwhy"));
  // Nur eine Karte und höchstens ein Thema ("Shirabu BB skills", "Bokuto SCF memory", "Tanaka Sakura R4"): Ihr eigener Eintrag steht vorn, keine Regel, in der sie nur vorkommt
  const mine = [...meant.values()].flat(), cards = new Set(mine.map((p) => p.title));
  const plain = same.length > 0
    && parts.every((t) => named.includes(t) || rar.includes(t) || KIT.test(t) || MODE.test(t) || (topic.length && (FORMW.test(t) || LISTW.has(t))) || TOPIC.some((x) => x.word.test(t)) || mine.some((p) => p.v.includes(t)) || same.some((p) => p.who.includes(t)));
  const own = (c) => !names(c) || (cards.size && !cards.has(baseTitle(c.title))) ? 0 : c.kind === "player" || onTopic(c) ? 40 : !topic.length && /^(tiertest|peak-tier)$/.test(c.kind) && mode(c) ? 20 : 0; // nur der Name: dazu die Bewertung in CC und Peak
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
  const want = (t, pts) => { const i = H.chunks.findIndex((c) => c.title.startsWith(t)); if (i >= 0) best.set(i, pts); return i; }, boss = BOSSW.test(q) || NEXTW.test(q);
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
  // Überblicke und Kaufberatung (OVER, BUYV oben)
  const neutral = (t) => FILLW.has(t) || LISTW.has(t) || MODE.test(t) || /^(challenge|contest|club|pvp|arena|overview|uberblick|they|them|than|als|means?|bedeutet|heisst|important|importance|wichtig|value|effects?|impact|useful|sinnvoll)$/.test(t), expl = EXPLQ(q), free = !asked.length && !schools.length && !team;
  // "what counters Power": welche Specialty und was sie bringt. "which coach against Block" fragt nach mehr
  if (vsSpec) want("Checked rule: How much does the lineup specialty bring?", !TEAMW.test(q) && toks.every((t) => SPECN.test(t) || AGAINST.test(t) || neutral(t)) ? 45 : 9);
  // "Ausdauer auffüllen", "how do I save stamina in CC": erst wer Ausdauer gibt oder spart, dann wie sie funktioniert
  if (free && /\b(stamina|ausdauer)\b/.test(q) && toks.every((t) => /^(stamina|ausdauer)$/.test(t) || STAMV.test(t) || neutral(t))) { const v = toks.some((t) => STAMV.test(t)); want("List: stamina", v ? 60 : 10); want("Checked rule: How does stamina work", v ? 12 : 40); }
  if (free) for (const o of OVER) if (!(o.not && o.not.test(q)) && !(o.also && !o.also.test(q)) && toks.some((t) => o.word.test(t)) && toks.every((t) => o.word.test(t) || o.rest.test(t) || neutral(t))) want(o.title, 60);
  const tops = []; for (const x of START) if ((free || x.any || (x.team && !asked.length && !schools.length)) && x.ask.test(q) && !(x.not && x.not.test(q)) && (!x.say || toks.every((t) => x.say.test(t) || neutral(t)))) for (const [t, pts] of x.want) tops.push(want(t, pts));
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
    lead.add(want(mems ? "Limited memories and reruns" : "Limited players and reruns", 200));
    if (memo >= 0) { best.set(memo, 120); lead.add(memo); } else for (const p of asked.flatMap(picks).slice(0, 3)) { const i = mems ? H.chunks.findIndex((c) => c.kind === "memory" && norm(c.title).includes(norm(p.title))) : -1; if (i >= 0) { best.set(i, 120); lead.add(i); } else lead.add(want(p.title, 120)); }
    if (mems && !asked.length && BANNERQ.test(q)) want("Memory banners", 90);
  } else if (free && mems && BANNERQ.test(q) && !PRICEQ.test(q)) want("Memory banners", 60);
  if (free && BANNERQ.test(q) && PRICEQ.test(q) && !NOCARD.test(q)) want("Banner odds, pity, cost", 60);
  if (asked.length && !team && CARDPRICE(q) && !NOCARD.test(q)) { for (const p of asked.flatMap(picks).slice(0, 2)) lead.add(want(p.title, 120)); lead.add(want("Banner odds, pity, cost", 119)); }
  // Wen statt der Karte? Ein Name: ihr Eintrag vorn, bei Karten außerhalb der Bestteams die Übersicht ("steht in keinem dieser Teams"). Zwei Namen ("Aran instead of
  // Bokuto") sind ein Vergleich, da kommt der Ersatz nur dazu. Ohne Namen ("alternative cc team", "I don't have all the cards of the best team"): die Übersicht
  const gone = asked.length ? lacks(H, q, asked) : [], lacking = asked.length ? gone.length > 0 : LACKQ.test(q) || (MISSQ.test(q) && !MISSNO.test(q)), SUBOF = "Which cards of the best teams can I replace";
  const swapQ = ((SWAPQ.test(q) && !HAPPENS.test(q) && !BUILDS.test(q)) || lacking) && !SWAPNO.test(q.replace(LACKQ, " ").replace(NOTOWN, " "));
  const has = (l) => [...new Set(l.map((p) => p.title))].map((t) => `Replacement for ${t}:`).filter((t) => H.chunks.some((c) => c.title.startsWith(t)));
  // Nicht eindeutig ("I can't seem to get Korai going"): Der Ersatz kommt als letzter Eintrag dazu, dann entscheidet das Modell, was gemeint ist
  const perhaps = !swapQ && asked.length && MAYBE.test(q) && HAVEW.test(q) && !SWAPNO.test(q) ? has(asked.flatMap(picks))[0] : null;
  if (swapQ && asked.length) {
    // Ohne Version gefragt, und die seltenste steht in keinem Bestteam: die Version, die drinsteht (Tanaka SSR in Japan). Bei "Can I replace Shirabu with an SSR?"
    // meint das SSR den Ersatz, nicht den Shirabu der SSR
    const l = [...new Set((gone.length ? gone : asked).flatMap((a) => { const x = has(picks(a)); return x.length || (meant.get(a).length && !/\b(ssrs?|srs?)\b/.test(q)) ? x : has(H._cards.filter((p) => p.who.includes(a) && (several || asked.every((b) => p.who.includes(b))))); }))];
    if (several && !gone.length) l.forEach((t) => want(t, 22)); else if (l.length) l.slice(0, 2).forEach((t, i) => lead.add(want(t, 140 - i))); else lead.add(want(SUBOF, 140));
    // Trägt die Karte das ganze Team, stehen Teams ohne sie in einem eigenen Eintrag: nach einem Team gefragt vorn, sonst gleich hinter dem Ersatz
    if ((!several || gone.length) && !modePeak && (!/\b(jp|japan)\b/.test(q) || /\bglobal\b/.test(q))) for (const t of l) { const n = `Club Contest without ${t.slice(16, -1)}:`; if (H.chunks.some((c) => c.title.startsWith(n))) lead.add(want(n, TEAMW.test(q) ? 141 : 138)); }
  } else if (swapQ && (free || team) && !rival && !vsSpec && toks.every((t) => SWAPQ.test(t) || SWAPW.test(t) || TEAMW.test(t) || CARD1.test(t) || neutral(t))) lead.add(want(SUBOF, 140));
  else if (swapQ && team && (SWAPQ.test(q) || toks.some((t) => CARD1.test(t)))) want(SUBOF, 24);
  // "how does peak work", "club contest": nur der Modus ist genannt. "how do points work in peak", "how to rank up in peak": die Regeln der Peak Challenge
  const only1 = free && toks.every(neutral) && (modeCC || modePeak) && !LISTQ.test(q) && !RATEQ.test(q), PTS = /^(points?|punkte?n?|scor(e|es|ing))$/, pts0 = free && !modeCC && !modePeak && toks.some((t) => PTS.test(t)) && toks.every((t) => PTS.test(t) || neutral(t));
  if ((only1 && modeCC) || pts0) want("Club Contest: how it works", 40);
  if (pts0) want("Peak Challenge rules", 38);
  // "how does the simulator work", "is the peak simulator good": die Seite dazu und wie genau er ist
  const SIMW = /^(sims?|simulators?|simulation(en)?|simulate)$/;
  if (free && toks.some((t) => SIMW.test(t)) && toks.every((t) => SIMW.test(t) || neutral(t) || /^(accura\w*|genau\w*|correct|right|trust|reliable|guide|page|seite)$/.test(t))) { if (modeCC || !modePeak) want('How to use the page "CC simulator"', 40); if (modePeak || !modeCC) want('How to use the page "Peak simulator"', 39); want("How accurate is the CC simulator?", /accura|genau|correct|trust|reliable/.test(q) ? 50 : 36); }
  if (!asked.length && !team && /\b(beginners?|anfanger\w*|new player|newbie|neuling|einsteiger\w*)\b/.test(q)) { want("Hub video: Beginner start guide", 34); want("Hub video: Welcome to Fly High Hub", 24); }
  if ((only1 && modePeak) || (free && modePeak && /\b(rules?|regeln?|points?|punkte?n?|rank up|aufsteigen|steigen?|steige|aufstieg|climb\w*)\b/.test(q) && toks.every((t) => neutral(t) || /^(rules?|regeln?|points?|punkte?n?|ranks?|up|aufsteigen|steigen?|steige|aufstieg|climb\w*|fast|faster|schnell\w*|season|saison|many|viele)$/.test(t)))) want("Peak Challenge rules", 40);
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
  const versus = several && !topic.length && !TEAMW.test(q) && /\b(or|oder|vs|versus|better|stronger|besser|starker|staerker)\b/.test(q) && !/\b(teammates?|partner\w*|mitspieler|fits?|passt|passen|with|mit|coach|trainer|bonds?|rotation)\b/.test(q) && !schoolNamed, BOND = /^(bonds?|bindung(en)?)$/, bondQ = asked.length > 0 && toks.some((t) => BOND.test(t)) && toks.every((t) => BOND.test(t) || ofCard(t) || FILLW.has(t) || LISTW.has(t) || MODE.test(t) || /^(partners?|members?|mitglied\w*|effects?|effekte?|wirkung|activ\w*|aktiv\w*|stufen?|levels?)$/.test(t));
  // Zwei Namen: der Bond, in dem beide stehen, egal in welcher Fassung ("Nishinoya Tanaka bond")
  const shared = new Set(bondQ && several ? H.chunks.filter((c) => c.kind === "bond" && asked.every((a) => c._of.some((t) => words(t).includes(a)))) : []);
  // "how much morale does Shirabu BB give", "does Lev TE work from the bench": Eine Karte ist genannt und kein Thema, das einen eigenen Eintrag hat. Die Antwort steht in ihren Skills
  const howTo = asked.length > 0 && !several && HOWQ.test(q), does = asked.length > 0 && !topic.length && !versus && !bondQ && !vs && !NOTKIT.test(q) && !BESIDE(H, q) && !howTo && (!TEAMW.test(q) || GIVES.test(q)) && (!several || GIVE1.test(q));
  // "was macht Ukai", "best team for Kurosu": nur ein Coach. "Is Receive Boost Hanamaki good": So heißt die Memory im Spiel ("does Kita boost receive" fragt nach dem Skill)
  const coachQ = asked.length > 0 && !H._cards.some((p) => asked.some((a) => p.who.includes(a))), verb = q.match(/\b(?:does|do|can|will|kann)\b(.*)\bboost\b/);
  const boosts = !!verb && words(verb[1]).some((w) => H._names.has(w)), memName = asked.length > 0 && /\b(attack|atk|def|defen[sc]e|offense|power|quick|spike|block|receive|save|set|serve|strength|spirit|awareness|reflex|technique|touch|contact|stats?|dump|stamina|morale) boost\b/.test(q) && !boosts && !/\b(gives?|gibt|geben|event)\b/.test(q);
  const ver = (String(query).match(/\b\d+\.\d+\.\d+\b/) || [])[0]; // "what changed in 4.63.320"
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
    if (!best.has(ci) && (c.kind === "overview" || (/^ersatz/.test(c.kind) && !SWAPQ.test(q)) || (!hit && c.kind !== "list" && !wanted.has(c)) || (topOf && /^(bond|collection|finding)$/.test(c.kind)))) continue;
    // Client, App und Simulator-Tests sind nicht schon mit "latest changes" oder "simulator update" gemeint: Ein eigenes Wort muss dabei sein
    // (solo: "Regeln", "ist das verboten", "terms of service" fragen nur dann nach ihm, wenn sonst nichts genannt ist, nicht "stamina rules" oder "how many subs are allowed")
    if (c._hard && !best.has(ci) && !knows(c) && !phr(c) && !toks.some((t) => (t.length > 3 ? c._hard.some((w) => w.startsWith(t)) : c._hard.includes(t)))
      && !(c._solo && !modeCC && toks.some((t) => c._solo.includes(t)) && toks.every((t) => c._solo.includes(t) || (c._weak && c._weak.includes(t)) || FILLW.has(t) || LISTW.has(t) || MODE.test(t)))) continue;
    // (need: Muster, die alle in der Frage stehen müssen. "team morale per round" will nicht die Regel zu einem einzelnen Bond)
    if (!c._need.every((re) => re.test(q)) && !best.has(ci)) continue;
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
    if (versus && /^(tiertest|peak-tier)$/.test(c.kind) && mode(c) && isOne(baseTitle(c.title))) sc += 30;
    if (bondQ && c.kind === "bond" && (shared.size ? shared.has(c) : c._of.some(isOne))) { sc += 45; first.add(c); }
    if (lead.has(ci)) first.add(c);
    if (c.kind === "help" && /\b(where|wo)\b/.test(q) && toks.some((t) => !/^(how|use|page)$/.test(t) && c._tt.has(t))) sc += 8;
    // Ein Team mit mehreren genannten Spielern: die Teams, in denen sie zusammen stehen
    if (several && !topic.length && TEAMW.test(q) && /^(cc-team|peak-team|tiertest)$/.test(c.kind) && asked.every((a) => (meant.get(a).length ? meant.get(a) : H._cards.filter((p) => p.who.includes(a))).some((p) => txt.includes(norm(p.title))))) sc += c.kind === "tiertest" ? 14 : 24;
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
    if (c.kind === "changelog" && LATEST.test(q)) sc += Math.max(0, 30 - 6 * c._new);
    // "What's new in the game?", "Welche Karten sind neu in Global?": der Stand des letzten Updates im Spiel
    if (c.kind === "update" && ((LATEST.test(q) && GAMEW.test(q)) || NEWC.test(q))) sc += 40;
    res.push([sc, c]);
  }
  // (nur, wenn auch die übrigen Wörter irgendwo stehen: "wann kommt Turnier" soll nichts Fremdes liefern)
  if (!res.length && toks.every((t, i) => FILLW.has(t) || TH[i].key.size || TH[i].txt.size)) res.push(...rest);
  res.sort((a, b) => b[0] - a[0]);
  const note = memo >= 0 ? null : versionNote(H, q);
  if (note) {
    // die gemeinten Versionen (höchste Seltenheit) nach vorn, damit ihre Einträge sicher dabei sind
    const want = new Set(note.pick.map((x) => x.title)), top = (c) => (want.has(baseTitle(c.title)) || first.has(c) ? 1 : 0);
    res.sort((a, b) => top(b[1]) - top(a[1]) || b[0] - a[0]);
  }
  if (!res.length) return (note ? note.text + "\n\n" : "") + `Nothing found in the wiki for "${query}".`;
  // lange Einträge (z. B. die CC-Zeitleiste) dürfen mit c.max mehr Platz haben
  // zusammen höchstens etwa 16 000 Zeichen (die großen Team-Einträge), mindestens ein Treffer
  const out = [], seen = new Map(); let len = 0;
  for (const [, c] of res) {
    if (out.length >= max) break;
    // Lange Videos stehen in Teilen im Wissen (grp = Video): höchstens zwei Teile desselben Videos, sonst verdrängen sie die anderen Einträge
    if (c.grp) { const n = seen.get(c.grp) || 0; if (n >= 2) continue; seen.set(c.grp, n + 1); }
    // Spieler-Einträge ganz (bis ~4400 Zeichen), sonst fehlen bei langen Kits die letzten Potentials (R2, R4 …)
    const L = c.max || (c.kind === "player" ? 5000 : 3000), s = `### ${c.title}\n${c.text.length > L ? c.text.slice(0, L) + " …" : c.text}`;
    if (out.length && len + s.length > 16000) break;
    out.push(s); len += s.length;
  }
  const extra = perhaps && H.chunks.find((c) => c.title.startsWith(perhaps));
  if (extra && !out.some((s) => s.startsWith(`### ${extra.title}`))) {
    const s = `### ${extra.title}\n${extra.text}`;
    while (out.length > 1 && (out.length >= max || len + s.length > 16000)) len -= out.pop().length;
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
function versions(H) {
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
  const raw = norm(query).split(/\s+/).filter(Boolean);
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
export function bannerOverview(DATA, now = new Date()) {
  const H = load(DATA); if (!H) return "";
  const today = now.toISOString().slice(0, 10);
  const nm = {}; H.release.forEach((c) => { nm[c.id] = c.name; });
  const who = (b) => b.c.map((id) => nm[id] || id).join(", ");
  const line = (b) => `- ${D(b.s)} – ${D(b.e)}: ${who(b)} (${b.kind.replace("-Auswahl", " select").replace("-Wunsch", " wish")} banner "${b.name}")`;
  const part = (reg, label) => {
    const all = H.banners[reg] || [], iso = gameTime(now, reg);
    const cur = all.filter((b) => b.s <= iso && iso <= b.e), next = all.filter((b) => b.s > iso).slice(0, 8);
    return `${label} running now:\n${cur.map(line).join("\n") || "- none known"}\n${label} coming next (from the game files, can still change):\n${next.map(line).join("\n") || "- none known yet"}`;
  };
  const soon = H.release.filter((c) => !c.gl && c.glEst).sort((a, b) => (a.glEst < b.glEst ? -1 : 1))
    .map((c) => `- ${c.name}: JP ${c.jp}, Global estimated ≈ ${c.glEst}`).join("\n");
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
