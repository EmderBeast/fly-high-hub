// Übersichten: alle Spieler, Memories, Bonds, Schulen und Banner, Tierlisten, Release-Plan, Codes, Exercising-Antworten, Club Contest, beste Teams
"use strict";
const { esc, day, time, stamp, list, soon, tag, pct, sign, rank, who, sec } = require("./html.cjs");
const { dot } = require("./spieler.cjs");

module.exports = (X, url, W) => {
  const { link, cardsOf, data } = W;
  const li = (t) => (t === "L" ? "Li" : t), share = (n, alt) => ({ url: `/img/share/${n}.jpg`, w: 1200, h: 630, alt }), RR = X.RARS.filter((r) => X.players.some((p) => p.rarity === r));
  const btn = (h, t, main) => `<a class="h-btn${main ? " main" : ""}" href="${h.startsWith("/") ? h : `/#${h}`}">${t}</a>`;
  const head = (h1, lead, btns = "") => `<header><h1 class="h-title">${h1}</h1><p class="h-lead">${lead}</p>${btns ? `<p class="h-btns">${btns}</p>` : ""}</header>`;
  // Filter: pages.js blendet ihn ein und filtert nach Text und Knopf. Ohne Skript steht einfach die ganze Liste da
  const filter = (what, sets = {}) => `<div class="pg-filter" hidden><input class="h-in" type="search" placeholder="Filter ${what} …" aria-label="Filter ${what}">${Object.entries(sets).map(([n, [key, vals]]) => `<span class="pg-chips" role="group" aria-label="${n}" data-g="${key}">${vals.map((v) => `<button type="button" class="h-chip" data-f="${v}" aria-pressed="false">${v}</button>`).join("")}</span>`).join("")}<span class="pg-count" role="status"></span></div>`;
  const chips = (rars) => ({ Position: ["p", Object.keys(X.POS)], Rarity: ["r", rars] });
  const keys = (p) => ` data-k="${esc([p.name, p.pos, p.posName, p.school, ...p.spec].filter(Boolean).join(" ").toLowerCase())}" data-p="${p.pos}" data-r="${p.rarity}"`;
  const toc = (a) => `<p class="pg-toc">${a.map(([h, t]) => `<a class="h-chip" href="#${h}">${t}</a>`).join("")}</p>`;

  // ---------- Spieler, Memories, Bonds, Schulen ----------
  const players = () => ({
    path: "players/", title: `All ${X.players.length} players: tier, position, school | Haikyu Fly High`, desc: `Every player card in Haikyu!! Fly High with Club Contest tier, position and school. Each has its own page: best build, skills with values, bonds and banner dates.`, image: share("wiki-players", "Players"), crumbs: [["players/", "Players"]], updated: data,
    body: `${head("Players", `All ${X.players.length} cards of Haikyu!! Fly High. In the order of the Global release, cards that are only in Japan so far come last. The letter on the picture is the Club Contest tier on Global.`, btn("wiki/players", "Open in the hub", true) + btn("/tier-list/", "Tier lists"))}
${filter("players", chips(RR))}
${RR.map((r) => `<section class="pg-sec" id="r-${r.toLowerCase()}"><h2 class="h-h2">${r} players</h2><div class="pg-cs">${X.players.filter((p) => p.rarity === r).map((p) => who(p, url(p), null, keys(p), p.cc.gl && p.cc.gl.t)).join("")}</div></section>`).join("")}` });

  const memories = () => ({
    path: "memories/", title: `All ${X.memories.length} memories and who should use them | Haikyu Fly High`, desc: "Every memory in Haikyu!! Fly High with its effect at tier 5 and the players it is the best choice for, tested in the simulator for Club Contest and Peak.", image: share("wiki-memories", "Memories"), crumbs: [["memories/", "Memories"]], updated: data,
    body: `${head("Memories", `All ${X.memories.length} memories with their effect at tier 5. “Best for” counts the players for whom it is the best one in Club Contest, measured in the simulator.`, btn("wiki/memories", "Open in the hub", true))}
${filter("memories", chips(X.RARS.filter((r) => X.memories.some((m) => m.rarity === r))))}
${X.RARS.filter((r) => X.memories.some((m) => m.rarity === r)).map((r) => `<section class="pg-sec" id="r-${r.toLowerCase()}"><h2 class="h-h2">${r} memories</h2><div class="pg-ms">${X.memories.filter((m) => m.rarity === r).map((m) => `<a class="h-card pg-m r-${r}" href="${url(m)}" data-p="${m.pos}" data-r="${r}" data-k="${esc(`${m.name} ${m.pos} ${m.posName}`.toLowerCase())}"><img src="${m.img}" width="400" height="225" alt="" loading="lazy" decoding="async"><b>${esc(m.name)}</b><small>${m.pos}${m.best.cc.length ? ` · best for ${m.best.cc.length} player${m.best.cc.length > 1 ? "s" : ""}` : ""}</small><span>${esc(m.t5 || X.plain(m.text.join(" ")))}</span></a>`).join("")}</div></section>`).join("")}` });

  const faces = (ids) => `<span class="pg-faces">${ids.map((id) => X.P.get(id)).filter(Boolean).map((p) => `<img class="r-${p.rarity}" src="${p.head}" width="42" height="47" alt="${esc(p.name)}" loading="lazy" decoding="async">`).join("")}</span>`;
  const bonds = () => ({
    path: "bonds/", title: `All ${X.bonds.length} bonds: cards and effects | Haikyu Fly High`, desc: `Every bond in Haikyu!! Fly High: which cards you need on the court and what each bond star gives.`, image: share("wiki-bonds", "Bonds"), crumbs: [["bonds/", "Bonds"]], updated: data,
    body: `${head("Bonds", `All ${X.bonds.length} bonds. A bond only works with exactly these cards and only while all of them are on the court. The values stand for bond star 1 to 5.`, btn("wiki/bonds", "Open in the hub", true) + btn("/collections/", "Collections"))}
${filter("bonds")}
<div class="pg-list">${X.bonds.map((b) => `<article class="h-card pg-bond" data-k="${esc([b.name, b.also, ...b.chars.map((id) => X.P.get(id).name)].join(" ").toLowerCase())}">${faces(b.chars)}<h2 class="h-ct"><a href="${url(b)}">${esc(b.name)}</a></h2><p class="h-cp">${esc(list([...b.chars.map((id) => X.P.get(id).name), soon(b.neu)].filter(Boolean)))}</p>${b.text.map((t) => `<p>${t}</p>`).join("")}</article>`).join("")}</div>` });

  const schools = () => ({
    path: "schools/", title: "All schools, school bonuses and players | Haikyu Fly High", desc: `School bonuses in Haikyu!! Fly High and all players of ${list(X.schools.slice(0, 5).map((s) => s.name))} and more.`, image: share("wiki-schools", "Schools"), crumbs: [["schools/", "Schools"]], updated: data,
    body: `${head("Schools", "The school bonus works when enough players of one school are on the court.", btn("wiki/schools", "Open in the hub", true))}
<div class="pg-list">${X.schools.map((s) => `<article class="h-card pg-bond"><h2 class="h-ct"><a href="${url(s)}">${esc(s.name)}</a></h2>${s.bonus ? `<p>${esc(s.bonus)}</p>` : `<p class="h-cp">No school bonus.</p>`}${faces(s.players.slice(0, 12))}<p class="h-cp">${s.players.length} player${s.players.length > 1 ? "s" : ""}</p></article>`).join("")}</div>` });

  // ---------- Banner und Release-Plan ----------
  const table = (reg) => `<div class="pg-scroll"><table class="pg-tbl pg-ban"><thead><tr><th scope="col">Banner</th><th scope="col">Cards</th><th scope="col">Dates</th></tr></thead><tbody>${X.bans[reg].slice().reverse().map((b) => `<tr data-s="${stamp(b.s, reg)}" data-e="${stamp(b.e, reg)}"><td><a href="${url(X.pageOf(b))}">${esc(b.name)}</a><small>${b.type}</small></td><td>${cardsOf(b)}</td><td>${time(b.s)}<small>${b.e ? `until ${time(b.e)}` : "no end date"}</small></td></tr>`).join("")}</tbody></table></div>`;
  const banners = () => ({
    path: "banners/", title: "Banner schedule: Global and Japan dates | Haikyu Fly High", desc: "All SP and UR banners in Haikyu!! Fly High with start and end dates on Global and in Japan, plus odds, pity and pull rewards.", image: share("wiki-banners", "Banners"), crumbs: [["banners/", "Banners"]], updated: `${data} Global times are UTC, Japan times are Japanese time.`,
    body: `${head("Banner schedule", "Every banner so far and the next ones that are already announced. On Global a banner starts at 06:00 UTC and ends at 05:59 UTC.", btn("wiki/banners", "Open in the hub", true) + btn("wiki/gacha-calculator", "Calculate your chance") + btn("/release-plan/", "Release plan"))}
${toc([["global", "Global"], ["japan", "Japan"], ["odds", "Odds and pity"]])}
${sec("global", "Global", table("gl"))}
${sec("japan", "Japan", table("jp"))}
${sec("odds", "Odds, pity and rewards", X.gacha(["SP banner", "UR banner"]))}` });

  const plan = () => {
    // Erschienen ist eine Karte erst mit einem Termin aus den Spieldaten. Eine Schätzung, deren Tag vorbei ist, bleibt oben stehen, bis er feststeht
    const at = (p) => p.rel.gl || p.rel.glEst, cut = X.today, da = (p) => p.rel.gl && p.rel.gl <= cut, R = X.players.filter((p) => p.rel && at(p)), next = R.filter((p) => !da(p)).sort((a, b) => (at(a) < at(b) ? -1 : 1)), out = R.filter(da).sort((a, b) => (at(a) < at(b) ? 1 : -1));
    const wer = next.filter((p) => at(p) > cut).slice(0, 2).map((p) => `${p.name}: ${p.rel.gl ? "" : "about "}${day(at(p))}`).join(", ");
    const row = (p) => `<tr data-s="${stamp(at(p), "gl")}"${p.rel.gl ? "" : ' data-est="1"'}><td>${link(p)}<small>${p.rarity} ${p.pos}</small></td><td>${p.rel.gl ? time(p.rel.gl) : `about ${time(p.rel.glEst)}${p.rel.glEst <= cut ? "<small>not confirmed yet</small>" : ""}`}</td><td>${p.rel.jp ? time(p.rel.jp) : "–"}</td></tr>`, tab = (id, a) => `<div class="pg-scroll"><table class="pg-tbl" id="${id}"><thead><tr><th scope="col">Card</th><th scope="col">Global</th><th scope="col">Japan</th></tr></thead><tbody>${a.map(row).join("")}</tbody></table></div>`;
    return { path: "release-plan/", title: "Global release plan: upcoming SP players and dates | Haikyu Fly High", desc: `${wer ? `Who comes to Global next in Haikyu!! Fly High? ${wer}.` : "When did each card come to Global in Haikyu!! Fly High?"} All dates and estimates (Japan date plus ${X.lag} days).`, image: share("wiki-release-plan", "Release plan"), crumbs: [["release-plan/", "Release plan"]], updated: data,
      body: `${head("Global release plan", `Which player comes to Global next? Dates without “about” come from the game files. “About” is an estimate: the Japan date plus ${X.lag} days.`, btn("wiki/release-plan", "Open in the hub", true) + btn("me/save", "Who should I save for?") + btn("/banners/", "Banner schedule"))}
${sec("next", "Next on Global", next.length ? tab("pg-next", next) : `<p>Every card with a known date is already out.</p>`)}
${sec("out", "Already on Global", tab("pg-out", out))}` };
  };

  // ---------- Tierlisten ----------
  const T = "SABCDEF".split(""), ccRow = (reg, t) => X.players.filter((p) => p.cc[reg] && p.cc[reg].t === t).sort((a, b) => b.cc[reg].v - a.cc[reg].v), pk = (s, t) => X.players.filter((p) => p.peak && p.peak[s] && X.tierOf(p.peak[s].v) === t).sort((a, b) => b.peak[s].v - a.peak[s].v);
  const tiers = (get, extra, li0) => `<div class="pg-tiers">${T.map((t) => [t, get(t)]).filter(([, a]) => a.length).map(([t, a]) => `<div class="pg-tier"><h3>${rank(t)}<span class="pg-sr">${t} tier</span></h3><div class="pg-cs">${a.map((p) => who(p, url(p), extra(p))).join("")}</div></div>`).join("")}${li0 ? `<div class="pg-tier"><h3>${rank("L")}<span class="pg-sr">Liberos</span></h3><div class="pg-cs">${li0.map((p) => who(p, url(p), extra(p))).join("")}</div></div>` : ""}</div>`;
  const ccNote = `<p>How it is rated: every card gets its own best team, built around it, and plays against all four opponent specialties. The number is the score of that team in percent of the best team of the hub. S from ${X.ccCut.S} %, A from ${X.ccCut.A} %, B from ${X.ccCut.B} %, C from ${X.ccCut.C} %, D from ${X.ccCut.D} %, E from ${X.ccCut.E} %. Liberos are ranked on their own, because they hardly change the score.</p>`;
  const pkNote = `<p>How it is rated: every card gets its own best team and plays against the strongest teams of the hub. The number shows by how many points the win rate is higher than with the best N or R card on the same spot. S from +${X.peakCut.S}, A from +${X.peakCut.A}, B from +${X.peakCut.B}, C from +${X.peakCut.C}, D from +${X.peakCut.D}. All cards are fully built.</p>`;
  // Hat der Hub seit der Rechnung der Liste stärkere Bestteams, vergleichen ihre Prozente noch mit denen davor. Dieselben Angaben wie Bot und CC-Seite (since aus tools/wissen/cc.cjs),
  // nach der nächsten Rechnung verschwindet der Hinweis von selbst
  const seit = (reg) => { const N = X.since[reg]; return N ? `<p class="pg-note"><b>Since ${dot(N.date)} the hub has new best teams on ${reg === "jp" ? "the Japanese server" : "Global"}, ${N.from} to ${N.to} % stronger than the ones before${N.opp.length < 4 ? ` (against ${list(N.opp)})` : ""}.</b> The percentages here still compare with the teams before that. Against the new ones they would be lower, the order of the cards remains a good guide.${N.miss.length ? ` In the new teams, but not in the list yet: ${list(N.miss.map((id) => link(X.P.get(id))))}.` : ""}</p>` : ""; };
  const verCC = `Tier list of ${dot(X.tierDates.cc)} (simulator ${X.tierDates.ccVer}).`, verPk = `Tier list of ${dot(X.tierDates.peak)} (simulator ${X.tierDates.peakVer}).`;
  const ccPct = (reg) => (p) => `${p.variant ? `${esc(p.variant)} · ` : ""}${p.pos} · ${pct(p.cc[reg].v)}`, pkPct = (s) => (p) => `${p.variant ? `${esc(p.variant)} · ` : ""}${p.pos} · ${sign(p.peak[s].v)}`;
  const byPos = (get, extra) => Object.entries(X.POS).map(([k, n]) => [k, n, get(k).slice(0, 8)]).filter(([, , a]) => a.length).map(([k, n, a]) => `<h3 class="pg-h3" id="best-${k.toLowerCase()}">Best ${n}s</h3><ol class="pg-cs pg-ol">${a.map((p) => `<li>${who(p, url(p), extra(p))}</li>`).join("")}</ol>`).join("");
  const top = (a, n = 3) => list(a.slice(0, n).map((p) => p.name));
  const tierCC = () => {
    const s = ccRow("gl", "S"), n = (reg) => X.players.filter((p) => p.cc[reg]).length;
    return { path: "tier-list/club-contest/", title: "Club Contest tier list (Global and Japan) | Haikyu Fly High", desc: `The best Club Contest players in Haikyu!! Fly High: ${top(s, 2)} lead on Global. ${n("gl")} cards for Global, ${n("jp")} for Japan, rated by simulator.`, image: share("cc-tierlist", "Club Contest tier list"), crumbs: [["tier-list/", "Tier lists"], ["tier-list/club-contest/", "Club Contest"]], updated: `${data} ${verCC}`,
      body: `${head("Club Contest tier list", `Which players give the most points in Club Contest? S tier on Global: ${top(s)}${s.length > 3 ? ` and ${s.length - 3} more` : ""}. Peak Challenge has <a href="/tier-list/peak/">its own list</a>, because other cards are good there.`, btn("cc/tierlist", "Open in the hub", true) + btn("/best-teams/", "Best teams"))}
${toc([["global", "Global"], ["japan", "Japan"], ["positions", "By position"], ["how", "How it is rated"]])}
${sec("global", `Global (${n("gl")} cards)`, seit("gl") + tiers((t) => ccRow("gl", t), ccPct("gl"), ccRow("gl", "L")))}
${sec("japan", `Japan (${n("jp")} cards)`, seit("jp") + tiers((t) => ccRow("jp", t), ccPct("jp"), ccRow("jp", "L")))}
${sec("positions", "The best of each position on Global", byPos((k) => X.players.filter((p) => p.pos === k && p.cc.gl).sort((a, b) => b.cc.gl.v - a.cc.gl.v), ccPct("gl")))}
${sec("how", "How it is rated", ccNote + `<p>${verCC}</p>`)}` };
  };
  const tierPk = () => {
    const n = X.players.filter((p) => p.peak).length, best = (s) => X.players.filter((p) => p.peak && p.peak[s]).sort((a, b) => b.peak[s].v - a.peak[s].v);
    return { path: "tier-list/peak/", title: "Peak Challenge tier list: attack and defense | Haikyu Fly High", desc: `The best Peak Challenge players in Haikyu!! Fly High. Attack: ${top(best("a"), 2)}. Defense: ${top(best("d"), 2)}. ${n} cards rated by simulator.`, image: share("peak-tierlist", "Peak tier list"), crumbs: [["tier-list/", "Tier lists"], ["tier-list/peak/", "Peak Challenge"]], updated: `${data} ${verPk}`,
      body: `${head("Peak Challenge tier list", `Which players win the most matches in Peak Challenge? Attack: ${top(best("a"))}. Defense: ${top(best("d"))}. The list holds all cards, also those that are only in Japan so far. Club Contest has <a href="/tier-list/club-contest/">its own list</a>.`, btn("peak/tierlist", "Open in the hub", true) + btn("peak/meta", "Peak meta teams"))}
${toc([["attack", "Attack"], ["defense", "Defense"], ["positions", "By position"], ["how", "How it is rated"]])}
${sec("attack", "Attack team", tiers((t) => pk("a", t), pkPct("a")))}
${sec("defense", "Defense team", tiers((t) => pk("d", t), pkPct("d")))}
${sec("positions", "The best of each position in the attack team", byPos((k) => best("a").filter((p) => p.pos === k), pkPct("a")))}
${sec("how", "How it is rated", pkNote + `<p>${verPk}</p>`)}` };
  };
  const tierAll = () => {
    const two = (get, extra) => tiers((t) => (/[SAB]/.test(t) ? get(t) : []), extra);
    return { path: "tier-list/", title: "Tier lists for Club Contest and Peak | Haikyu Fly High", desc: `Haikyu!! Fly High tier list: the best players for Club Contest (${top(ccRow("gl", "S"), 1)} and more) and Peak Challenge (${top(X.players.filter((p) => p.peak && p.peak.a).sort((a, b) => b.peak.a.v - a.peak.a.v), 1)} and more), rated by simulator, not by votes.`, image: share("wiki-tier-list", "Tier lists"), crumbs: [["tier-list/", "Tier lists"]], updated: `${data} Club Contest: ${verCC} Peak: ${verPk}`,
      body: `${head("Tier lists", "Club Contest and Peak Challenge need different players, so each has its own list. Both come from the simulators of the hub: every card gets its own best team.", btn("/tier-list/club-contest/", "Club Contest tier list", true) + btn("/tier-list/peak/", "Peak tier list"))}
${sec("cc", "Club Contest: the best players on Global", seit("gl") + two((t) => ccRow("gl", t), ccPct("gl")) + `<p><a href="/tier-list/club-contest/">The full Club Contest tier list, also for Japan</a></p>`)}
${sec("peak", "Peak Challenge: the best attackers", two((t) => pk("a", t), pkPct("a")) + `<p><a href="/tier-list/peak/">The full Peak tier list, attack and defense</a></p>`)}
${sec("how", "How the lists are made", ccNote + pkNote)}` };
  };

  // ---------- Codes ----------
  const KIND = { mem: "Memory Tickets", sp: "SP Tickets", ur: "UR Tickets", dia: "Diamonds", rec: "Recruit Tickets", ssr: "SSR Tickets", rad: "Radiant Tickets", free: "Rewards" };
  const codes = () => {
    const C = X.codes, what = ([, k, n]) => (KIND[k] ? `${n ? n.toLocaleString("en-US") + "× " : ""}${KIND[k]}` : "Reward unknown"), mal = C.new.slice(0, 4).map((c) => `${c[0]} (${what(c)})`), mehr = C.new.length - mal.length;
    const rows = (a, copy) => `<div class="pg-codes">${a.map((c) => `<div class="h-card pg-code"><code>${esc(c[0])}</code><span>${what(c)}${c[3] ? `<small>${copy === "exp" ? "ended" : "since"} ${time(c[3])}</small>` : ""}</span>${copy === true ? `<button type="button" class="h-btn s" data-copy="${esc(c[0])}" hidden>Copy</button>` : ""}</div>`).join("")}</div>`;
    return { path: "codes/", title: `Gift codes: ${C.new.length ? `${C.new.length} current code${C.new.length > 1 ? "s" : ""}` : "list and how to redeem"} (${day(C.date).replace(/^\d+ /, "")}) | Haikyu Fly High`, desc: `${mal.length ? `Working gift codes for Haikyu!! Fly High: ${mal.join(", ")}${mehr ? ` and ${mehr} more` : ""}.` : "Gift codes for Haikyu!! Fly High. No new code is known."} How to redeem them, plus older codes to try.`, image: share("wiki-codes", "Gift codes"), crumbs: [["codes/", "Gift codes"]], updated: `Codes last checked on ${day(C.date)}.`,
      body: `${head("Gift codes", `Free tickets and diamonds. Last checked on ${time(C.date)}. A code can end at any time, so use it as soon as you can.`, btn("wiki/codes", "Open in the hub", true))}
${sec("current", "Current codes", C.new.length ? rows(C.new, true) : `<p>No new code is known. New ones show up here and in the Discord of the hub.</p>`)}
${sec("redeem", "How to redeem a code", `<ol class="pg-steps"><li>Finish the tutorial of the game.</li><li>Tap the gear at the top left to open the settings.</li><li>Tap the yellow “Gift Code” button at the bottom.</li><li>Paste the code and confirm. Capital letters matter.</li><li>The reward is in your in-game mailbox.</li></ol>`)}
${sec("older", "Older codes: probably expired, just try them", rows(C.old, true))}
${sec("expired", "Expired codes", rows(C.exp, "exp"))}` };
  };

  // ---------- Exercising ----------
  const exercising = () => {
    const E = X.exercising, it = (id) => (id === 201 ? "Energy Bar" : (E.items[id] || {}).en || id), rew = (id, n) => `${n.toLocaleString("en-US")}× ${esc(it(id))}`, rk = (id) => (id === 108 ? 2 : id === 100 ? 0 : 1), map = (id) => E.maps.find((m) => m.id === id).en;
    const best = (r) => (rk(r[0]) !== rk(r[2]) ? (rk(r[0]) > rk(r[2]) ? 0 : 1) : r[1] === r[3] && r[0] === r[2] ? -1 : r[0] === r[2] ? (r[1] > r[3] ? 0 : 1) : -1);
    const ans = (q, i) => `<td role="cell"${best(q.r) === i ? ' class="best"' : ""}><b>${esc(q.en[1 + i])}</b><small>${rew(q.r[i * 2], q.r[i * 2 + 1])}</small></td>`;
    return { path: "exercising/", title: `Exercising answers: all ${E.q.length} questions and rewards | Haikyu Fly High`, desc: `All ${E.q.length} exercising questions in Haikyu!! Fly High with the reward of both answers. There is no wrong answer, one of them just gives diamonds and the other gold or an item.`, image: share("wiki-exercising-questions", "Exercising answers"), crumbs: [["exercising/", "Exercising answers"]], updated: data,       body: `${head("Exercising answers", `All ${E.q.length} questions with the reward of both answers. No answer is wrong, they only give different rewards. Highlighted is the one with diamonds, otherwise the one with an item.`, btn("wiki/exercising-questions", "Open in the hub", true) + btn("wiki/exercising-cards", "Maps of the routes"))}
${filter("questions")}
<div class="pg-scroll"><table class="pg-tbl pg-ex" role="table"><thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Question</th><th scope="col" role="columnheader">Answer A</th><th scope="col" role="columnheader">Answer B</th></tr></thead><tbody role="rowgroup">${E.q.map((q) => `<tr role="row" data-k="${esc([q.en[0], q.en[1], q.en[2], ...q.m.map(map)].join(" ").toLowerCase())}"><td role="cell">${esc(q.en[0])}<small>${q.m.map(map).join(", ")}</small></td>${ans(q, 0)}${ans(q, 1)}</tr>`).join("")}</tbody></table></div>
${sec("routes", "Routes and rewards at the finish", `<div class="pg-scroll"><table class="pg-tbl"><thead><tr><th scope="col">Route</th><th scope="col">From level</th><th scope="col">Action points</th><th scope="col">Reward at the finish</th></tr></thead><tbody>${E.maps.map((m) => `<tr><td><b>${esc(m.en)}</b></td><td>${m.lvl}</td><td>${m.ap}</td><td>${m.fin.map(([i, n]) => rew(i, n)).join(", ")}</td></tr>`).join("")}</tbody></table></div>`)}
${sec("items", "What the items do", `<dl class="pg-dl">${Object.entries(E.items).filter(([k, v]) => +k >= 701000000 && v.dsc_en).map(([, v]) => `<div><dt>${esc(v.en)}</dt><dd>${esc(v.dsc_en.replace(/\.?$/, "."))}</dd></div>`).join("")}</dl>`)}` };
  };

  // ---------- Club Contest ----------
  const WEEK = 7 * 864e5, iso = (t) => new Date(t).toISOString().slice(0, 16);
  const contest = () => {
    const C = X.contest, n = C.order.length, w0 = Math.floor((Date.parse(X.made + "T06:00Z") - C.anchor) / WEEK), wk = (k) => ({ s: C.anchor + k * WEEK, school: C.order[(((C.first + k) % n) + n) % n] });
    const weeks = Array.from({ length: n * 4 }, (_, i) => wk(w0 + i)), S = (s) => X.schools.find((x) => x.name === s), how = X.ccText.split("\n");
    const pick = (re) => { const l = how.find((x) => re.test(x)); if (!l) throw new Error("Club-Contest-Text ohne " + re); return esc(l.replace(/^- /, "").replace(/ ?The formula with colours: \S+/, "").replace(/ \(entry [^)]*\)/, "")); };
    return { path: "club-contest/", title: "Club Contest schedule: opponent school of the week | Haikyu Fly High", desc: `Which school is the Club Contest opponent this week? All dates in Haikyu!! Fly High, the specialty of each school, which team counters it and how the score is counted.`, image: share("wiki-club-contest", "Club Contest"), crumbs: [["club-contest/", "Club Contest"]], updated: `${data} The week changes on Monday at 06:00 UTC.`,
      body: `${head("Club Contest schedule", "Every Monday at 06:00 UTC another school is the opponent. The eight schools always come in the same order.", btn("wiki/club-contest", "Open in the hub", true) + btn("cc/lineup", "Simulate your team") + btn("/best-teams/", "Best teams"))}
<p class="pg-now h-card" id="pg-week" hidden></p>
${sec("weeks", "Opponent of the week", `<div class="pg-scroll"><table class="pg-tbl pg-wk"><thead><tr><th scope="col">Week from</th><th scope="col">School</th><th scope="col">Specialty</th><th scope="col">Bring</th></tr></thead><tbody>${weeks.map((x) => { const s = S(x.school); return `<tr data-s="${iso(x.s)}Z" data-e="${iso(x.s + WEEK - 6e4)}Z" data-w="${esc(s.name)}|${s.spec}|${s.counter}"><td>${time(iso(x.s))}</td><td><a href="${url(s)}">${esc(s.name)}</a></td><td>${s.spec}</td><td>${s.counter}</td></tr>`; }).join("")}</tbody></table></div>`)}
${sec("teams", "Best team against each specialty", `<p>${["receive", "power", "quick", "block"].map((k) => { const g = X.teamsCC.find((t) => t.id === `g-${k}`); return `<a href="/best-teams/#g-${k}">Against ${g.opp}</a>: a ${g.own} team`; }).join(" · ")}.</p>`)}
${sec("score", "How the score is counted", `<p>${pick(/^How the score is counted/).replace(/^How the score is counted: e/, "E")}</p><p>${pick(/^Length:/)}</p><h3 class="pg-h3">How to raise your score</h3><ul class="pg-ul"><li>${pick(/Counter the specialty/)}</li><li>${pick(/main attacker who gets/)}</li><li>${pick(/fast device/)}</li></ul><p><a href="/#wiki/formula">The full formula in the hub</a></p>`)}
${sec("lineups", "Lineups of the opponents", C.order.map((name, i) => { const last = C.boss[i][C.boss[i].length - 1]; return `<h3 class="pg-h3">${esc(name)}, stage ${last[0]}${last[1] !== last[0] ? ` to ${last[1]}` : ""}</h3>${W.people(last[2])}`; }).join(""))}` };
  };

  // ---------- Beste Teams ----------
  const bestTeams = () => {
    const M = (id) => { const m = X.M.get(id); return m ? `<a href="${url(m)}">${esc(m.name)}</a>` : ""; };
    const face = (p, small) => who(p, url(p), small);
    const cc = (t) => {
      const main = [...t.share].sort((a, b) => (b[1] || 0) - (a[1] || 0))[0], P = (id) => X.P.get(id);
      return `<section class="h-card pg-team cc" id="${t.id}"><h3 class="h-ct">${t.own} team against ${t.opp}</h3><p>${t.score.toLocaleString("en-US")} million points on average in the simulator, fully built. ${main && main[1] ? `${esc(X.name(main[0]))} scores ${Math.round(main[1])} % of it.` : ""} Coach: ${esc(X.coachName(t.coach.id))}.</p>
<h4>Starting six</h4><div class="pg-cs">${t.slots.sort((a, b) => a.s - b.s).map((q) => face(P(q.id), `Position ${q.s}`)).join("")}</div>
${t.li ? `<h4>Libero</h4><div class="pg-cs">${face(P(t.li.id), "Libero")}</div>` : ""}
<h4>Substitutions</h4><ul class="pg-ul">${t.subs.map((s) => `<li>After rally ${s.after}: ${link(P(s.in))} for ${link(P(s.out))}</li>`).join("")}</ul>${t.bench.length ? `<p>On the bench for their effects: ${list(t.bench.map((id) => link(P(id))))}.</p>` : ""}
<details><summary>Memories</summary><ul class="pg-ul">${[...t.slots, t.li, ...t.subs.map((s) => ({ id: s.in, mem: s.mem }))].filter((q) => q && q.mem && M(q.mem)).map((q) => `<li>${link(P(q.id))}: ${M(q.mem)}</li>`).join("")}</ul></details></section>`;
    };
    const rate = (x, reg) => { const [w, best] = x.win[reg].map((v) => pct(Math.round(v * 100))); return x.side === "atk" ? `Wins ${w} against all defense teams of the list, ${best} against the five best.` : `Holds ${w} against all attack teams of the list.`; };
    const pkTeam = ([x, nr, reg]) => {
      const t = x.t, P = (id) => X.P.get(id), on = Object.entries(t.start).map(([s, id]) => [+s, id]), end = Object.values(t.end), sub = (t.team.subs || []).map((s) => ({ in: +s.in, out: +s.out, after: s.afterRally }));
      return `<section class="h-card pg-team peak"><h4>No. ${nr}</h4><p>${rate(x, reg)}</p><div class="pg-cs">${on.map(([s, id]) => face(P(id), `Position ${s}${end.includes(id) ? "" : ", goes out"}`)).join("")}${t.li ? face(P(t.li), "Libero") : ""}</div>${sub.length ? `<ul class="pg-ul">${sub.map((s) => `<li>After rally ${s.after}: ${link(P(s.in))} for ${link(P(s.out))}</li>`).join("")}</ul>` : ""}</section>`;
    };
    // Teams aus Global-Karten stehen auch in der Rangliste für Japan (jpRank), dort zählen alle. Umgekehrt hat nicht jedes davon einen Platz in der
    // Global-Liste (win.gl): Dieselbe Aufstellung mit einem anderen Coach zählt dort nur einmal
    const peak = (side, gl) => X.teamsPeak.filter((x) => x.side === side && (gl ? x.win.gl : x.jpRank)).map((x) => [x, gl ? x.rank : x.jpRank, gl ? "gl" : "jp"]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(pkTeam).join("");
    const grp = (reg) => X.teamsCC.filter((t) => t.reg === reg).map(cc).join("");
    return { path: "best-teams/", title: "Best teams for Club Contest and Peak | Haikyu Fly High", desc: `The best teams in Haikyu!! Fly High from the simulators of the hub: Club Contest against Receive, Power, Quick and Block, and the top Peak attack and defense teams, for Global and Japan.`, image: share("cc-best-team", "Best teams"), crumbs: [["best-teams/", "Best teams"]], updated: data,
      body: `${head("Best teams", "The strongest teams the simulators of the hub have found so far, with all cards fully built. For your own cards use the simulator, it finds the best team you can play today.", btn("cc/best-team", "Open Club Contest teams", true) + btn("peak/meta", "Open Peak teams"))}
${toc([["cc-global", "Club Contest Global"], ["cc-japan", "Club Contest Japan"], ["peak-global", "Peak Global"], ["peak-japan", "Peak Japan"]])}
${sec("cc-global", "Club Contest, Global", `<div class="pg-two">${grp("Global")}</div>`)}
${sec("cc-japan", "Club Contest, Japan", `<div class="pg-two">${grp("Japan")}</div>`)}
${sec("peak-global", "Peak Challenge, Global", `<h3 class="pg-h3">Attack teams</h3><div class="pg-three">${peak("atk", true)}</div><h3 class="pg-h3">Defense teams</h3><div class="pg-three">${peak("def", true)}</div>`)}
${sec("peak-japan", "Peak Challenge, Japan", `<h3 class="pg-h3">Attack teams</h3><div class="pg-three">${peak("atk", false)}</div><h3 class="pg-h3">Defense teams</h3><div class="pg-three">${peak("def", false)}</div>`)}` };
  };

  return { players, memories, bonds, schools, banners, plan, tierAll, tierCC, tierPk, codes, exercising, contest, bestTeams };
};
