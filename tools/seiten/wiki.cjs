// Seiten für Memories, Bonds, Schulen, Coaches, Kollektionen und Banner
"use strict";
const { esc, day, time, stamp, list, tag, who, sec } = require("./html.cjs");
const { dot } = require("./spieler.cjs");

module.exports = (X, url) => {
  const link = (p) => `<a href="${url(p)}">${esc(p.name)}</a>`;
  const people = (ids, extra, badge) => `<div class="pg-cs">${ids.map((id) => X.P.get(id)).filter(Boolean).map((p) => who(p, url(p), extra ? extra(p) : null, "", badge && p.cc.gl ? p.cc.gl.t : "")).join("")}</div>`;
  const data = `Data: game files of ${day(X.made)}.`;
  // Eine neue Karte steht manchmal schon im Release-Plan oder in einem Bond, aber noch nicht in den Spieldaten (neu = wie viele)
  const soon = (n) => (n ? `${n === 1 ? "a card that is" : `${n} cards that are`} not in the game data yet` : ""), LEER = { url: "/img/share/wiki-home.jpg", w: 1200, h: 630 };
  const cardsOf = (b) => { const n = b.c.length + b.neu; return n > 4 ? `${n} cards to choose from` : list([...b.c.map((id) => link(X.P.get(id))), soon(b.neu)].filter(Boolean)) || "not known yet"; };
  const paras = (t) => t.map((x) => `<p>${x}</p>`).join("");
  const note = (n) => (n ? `<p class="pg-note"><b>${n.open ? "Not confirmed:" : "In the game it works differently:"}</b> ${esc(n.text)}</p>` : "");
  const relTxt = (r) => (!r ? "" : r.gl ? `Global ${day(r.gl)}${r.jp ? `, Japan ${day(r.jp)}` : ""}` : `${r.jp ? `Japan ${day(r.jp)}, ` : ""}${r.glEst ? `Global about ${day(r.glEst)} (estimate)` : "no Global date yet"}`);

  // ---------- Memory ----------
  const memory = (m) => {
    const o = m.owner ? X.P.get(m.owner) : null, dates = `simulator tests of ${dot(X.memDate)}`;
    const use = (mode, name) => {
      const b = m.best[mode], q = m.equal[mode], l = m.low[mode]; if (!b.length && !q.length && !l.length) return "";
      return `<div class="h-card pg-use ${mode === "cc" ? "cc" : "peak"}"><h3 class="h-ct">${name}</h3>${b.length ? `<h4>Best memory for</h4>${people(b)}` : ""}${q.length ? `<h4>As good as the best one for</h4>${people(q)}` : ""}${l.length ? `<h4>Best at tier 1 for</h4>${people(l)}` : ""}</div>`;
    };
    const uses = use("cc", "Club Contest") + use("peak", "Peak Challenge"), n = m.best.cc.length, short = X.plain(m.text.join(" "));
    const top = m.best.cc.slice(0, 3).map((id) => X.P.get(id).name);
    return {
      path: url(m).slice(1), title: `${m.name}: memory effect and best players | Haikyu Fly High`, ogTitle: `${m.name} (${m.rarity} memory, ${m.pos}) | Fly High Hub`,
      desc: `${m.rarity} memory for ${m.posName}s. ${cut(short, 105)}${top.length ? ` Best for ${top[0]}${n > 1 ? ` and ${n - 1} more` : ""}.` : ""}`, ogDesc: `${short}${top.length ? `\nBest in Club Contest for: ${list(top)}${n > 3 ? ` and ${n - 3} more` : ""}.` : ""}`,
      image: X.og("memories", m, { url: m.img, w: 400, h: 225 }), crumbs: [["memories/", "Memories"], [url(m).slice(1), m.name]], updated: data,
      body: `<article>
<header class="pg-hero mem r-${m.rarity}"><div class="pg-memo"><img src="${m.img}" width="400" height="225" alt="${esc(m.name)}" fetchpriority="high"></div>
<div class="pg-who"><h1 class="h-title">${esc(m.name)}</h1><p class="pg-tags">${tag(m.rarity)}<span class="h-tag"><img src="/wiki/img/ui/ic_${m.pos}.webp" width="16" height="16" alt="">for ${m.posName}s</span>${o ? `<a class="h-tag" href="${url(o)}">${esc(o.name)}</a>` : ""}</p>
<p class="h-lead">Memory for ${m.posName}s.${o ? ` It shows ${esc(o.name)}${m.rel ? ` and comes with the card: ${relTxt(m.rel)}` : ""}.` : ""} ${n ? `It is the best Club Contest memory for ${n} player${n > 1 ? "s" : ""}.` : m.equal.cc.length ? "In Club Contest it is as good as the best memory for some players." : ""}</p>
<p class="h-btns"><a class="h-btn main" href="/#wiki/memory-${m.id}">Open in the hub</a></p></div></header>
${sec("effect", "Effect", `<div class="h-card"><p class="h-cp">The values stand for memory tier 1 to 5.</p>${paras(m.text)}${note(m.note)}${m.jp.map((t) => `<p class="pg-note jp"><b>Changed in Japan:</b> ${esc(t)}</p>`).join("")}</div>`)}
${sec("players", "Who should use it?", uses ? `<p>Measured by the hub: every ${m.pos} player was tested with every ${m.pos} memory from SR up, Global cards only with memories that are on Global (${dates}). Club Contest and Peak are tested separately.</p><div class="pg-two">${uses}</div>`
    : m.rarity === "R" ? `<p>The hub only tests memories from SR up, so there is no result for this one. It works on every ${m.posName}.</p>` : `<p>In the tests of the hub it is not the best memory for any player where the choice matters (${dates}). It still works on every ${m.posName}.</p>`)}
</article>` };
  };
  const cut = (s, n) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, "")} …`);

  // ---------- Bond ----------
  const bond = (b) => {
    const ps = b.chars.map((id) => X.P.get(id)), names = [...ps.map((p) => p.name), soon(b.neu)].filter(Boolean), short = X.plain(b.text.join(" "));
    const when = b.gl != null && b.gl !== "" ? `It works on Global from ${day(b.gl)} on, the day the last of its cards arrives.` : b.glEst ? `It works on Global from about ${day(b.glEst)} on (estimate), when the last of its cards arrives.` : "";
    const dates = ps.filter((p) => p.rel);
    const together = b.neu ? [] : X.teamsWith(b.chars);
    return {
      path: url(b).slice(1), title: `${b.name} bond${ps.length ? ": " : ""}${ps.map((p) => p.short.split(" ").pop() + (p.variant ? ` (${p.variant})` : "")).join(" + ")} | Haikyu Fly High`, ogTitle: `Bond: ${b.name}`, desc: `Bond ${b.name} with ${list(names)}. ${cut(short, 100)}`, ogDesc: `${names.join(" + ")}\n${short}`,
      image: X.og("bonds", b, ps.length ? { url: ps[0].photo, w: 200, h: 290 } : LEER), crumbs: [["bonds/", "Bonds"], [url(b).slice(1), b.name]], updated: data,
      body: `<article>
<header><h1 class="h-title">${esc(b.name)}</h1><p class="h-lead">Bond between ${esc(list(names))}.${b.also ? ` In the game it is called “${esc(b.also)}”.` : ""} It only works with exactly these cards and only while all of them are on the court, not from the bench.</p>
<p class="h-btns"><a class="h-btn main" href="/#wiki/bond-${b.id}">Open in the hub</a><a class="h-btn" href="/#wiki/team-builder">Try it in the Team Builder</a></p></header>
${sec("cards", "The cards", ps.length && people(b.chars, (p) => `${p.variant ? `${esc(p.variant)} · ` : ""}${p.rarity} ${p.pos}`))}
${sec("effect", "Effect", `<div class="h-card"><p class="h-cp">The values stand for bond star 1 to 5.</p>${paras(b.text)}${note(b.note)}${b.jpc.map((t) => `<p class="pg-note jp"><b>Changed in Japan:</b> ${esc(t)}</p>`).join("")}</div>`)}
${dates.length ? sec("release", "When can you use it?", `<p>${when}</p><div class="pg-scroll"><table class="pg-tbl"><thead><tr><th scope="col">Card</th><th scope="col">Global</th><th scope="col">Japan</th></tr></thead><tbody>${dates.map((p) => `<tr><td>${link(p)}</td><td>${p.rel.gl ? time(p.rel.gl) : p.rel.glEst ? `about ${day(p.rel.glEst)}` : "no date yet"}</td><td>${p.rel.jp ? time(p.rel.jp) : "–"}</td></tr>`).join("")}</tbody></table></div>`) : ""}
${together.length ? sec("teams", "Teams that use it", `<p>All cards of the bond are part of these best Club Contest teams: ${together.map((t) => `<a href="/best-teams/#${t.id}">${t.reg} against ${t.opp}</a>`).join(", ")}.</p>`) : ""}
</article>` };
  };

  // ---------- Schule ----------
  const school = (s) => {
    const n = s.players.length, list0 = s.players.map((id) => X.P.get(id)), rars = X.RARS.filter((r) => list0.some((p) => p.rarity === r)), weeks = X.ccOrder.includes(s.name);
    return {
      path: url(s).slice(1), title: `${s.name}: all ${n} players${s.bonus ? " and school bonus" : ""} | Haikyu Fly High`, desc: `${s.bonus ? `School bonus: ${cut(s.bonus, 95)} ` : ""}All ${n} ${s.name} players in Haikyu!! Fly High with rarity, position and tier.`, ogTitle: `${s.name} (${n} players) | Fly High Hub`,
      image: X.og("schools", s, { url: list0[0].photo, w: 200, h: 290 }), crumbs: [["schools/", "Schools"], [url(s).slice(1), s.name]], updated: data,
      body: `<article>
<header><h1 class="h-title">${esc(s.name)}</h1><p class="h-lead">${s.bonus ? `${esc(s.bonus)}${/[.!]$/.test(s.bonus) ? "" : "."}` : `${esc(s.name)} has no school bonus.`} ${n} player${n > 1 ? "s" : ""} in the game.</p><p class="h-btns"><a class="h-btn main" href="/#wiki/${s.bonus ? `school-${s.id}` : "schools"}">Open in the hub</a></p></header>
${weeks ? sec("cc", `${s.name} as Club Contest opponent`, `<p>Specialty of the school team: <b>${s.spec}</b>. Bring a <b>${s.counter}</b> team, it counters ${s.spec}. The opponent school changes every Monday, see the <a href="/club-contest/">Club Contest schedule</a>. The best teams against ${s.spec}: <a href="/best-teams/#g-${s.spec.toLowerCase()}">Global</a>, <a href="/best-teams/#jp-${s.spec.toLowerCase()}">Japan</a>.</p>`) : ""}
${rars.map((r) => sec(`r-${r.toLowerCase()}`, `${r} players`, people(list0.filter((p) => p.rarity === r).map((p) => p.id), null, true))).join("")}
</article>` };
  };

  // ---------- Coaches und Kollektionen: je eine Seite ----------
  const coaches = () => ({
    path: "coaches/", title: `All ${X.coaches.length} coaches and their effects | Haikyu Fly High`, desc: `What every coach in Haikyu!! Fly High does: ${list(X.coaches.map((c) => c.name).slice(0, 4), ", ")} and more, values for each coach level.`, image: { url: "/img/share/wiki-coaches.jpg", w: 1200, h: 630, alt: "Coaches" }, crumbs: [["coaches/", "Coaches"]], updated: data,
    body: `<header><h1 class="h-title">Coaches</h1><p class="h-lead">One coach per team. The values stand for coach level 1 to 3.</p><p class="h-btns"><a class="h-btn main" href="/#wiki/coaches">Open in the hub</a></p></header>
<div class="pg-list">${X.coaches.map((c) => `<section class="h-card pg-coach" id="c${c.id}"><img src="${c.img}" width="94" height="250" alt="${esc(c.name)}" loading="lazy" decoding="async"><div><h2 class="h-ct">${esc(c.name)}</h2><p class="pg-tags">${X.schools.some((s) => s.name === c.school) ? `<a class="h-tag" href="${url({ kind: "school", id: c.school })}">${esc(c.school)}</a>` : `<span class="h-tag">${esc(c.school)}</span>`}${c.jp ? `<span class="h-tag warn">Only in Japan so far</span>` : ""}</p>${paras(c.text)}</div></section>`).join("")}</div>` });
  const collections = () => ({
    path: "collections/", title: `All ${X.collections.length} collections and their stats | Haikyu Fly High`, desc: "Collection bonds in Haikyu!! Fly High: which cards belong together and which stat they raise for your whole account.", image: { url: "/img/share/wiki-bonds.jpg", w: 1200, h: 630, alt: "Collections" }, crumbs: [["collections/", "Collections"]], updated: data,
    body: `<header><h1 class="h-title">Collections</h1><p class="h-lead">Account-wide bonus: you only have to own the cards, they do not have to play together. A card raises the stat behind its name, by ${X.collLevels.flat.slice(1).join("/")} and ${X.collLevels.pct.slice(1).join("/")} % at collection level 1 to ${X.collLevels.flat.length - 1}.</p><p class="h-btns"><a class="h-btn main" href="/#wiki/bonds">Open in the hub</a></p></header>
<div class="pg-scroll"><table class="pg-tbl"><thead><tr><th scope="col">Collection</th><th scope="col">Cards and stat</th></tr></thead><tbody>${X.collections.map((c) => `<tr id="c${c.id}"><td><b>${esc(c.name)}</b>${c.jp ? "<br>only in Japan so far" : ""}</td><td>${c.chars.filter(([id]) => X.P.has(id)).map(([id, st]) => link(X.P.get(id)) + (st ? ` (${esc(st)})` : "")).join(", ")}</td></tr>`).join("")}</tbody></table></div>` });

  // ---------- Banner ----------
  const runs = (b, titel, reg) => (b.length ? `<div class="pg-scroll"><table class="pg-tbl"><caption>${titel}</caption><thead><tr><th scope="col">Card</th><th scope="col">From</th><th scope="col">Until</th></tr></thead><tbody>${b.slice().reverse().map((x) => `<tr data-s="${stamp(x.s, reg)}" data-e="${stamp(x.e, reg)}"><td>${cardsOf(x)}</td><td>${time(x.s)}</td><td>${x.e ? time(x.e) : "no end date"}</td></tr>`).join("")}</tbody></table></div>` : "");
  const banner = (b) => {
    const ps = b.cards.map((id) => X.P.get(id)), first = b.runs.gl[0], pics = ps.filter((p) => X.art.has(String(p.id))).slice(0, 6), ty = list([...new Set(b.types)]), n = ps.length + b.neu, names = [...ps.map((p) => p.name), soon(b.neu)].filter(Boolean), odds = X.gacha(b.types), auto = b.name.startsWith(b.types[0]);   // auto: noch ohne Namen, heißt „SP banner with …“
    const est = b.runs.gl.length ? [] : ps.filter((p) => p.rel && !p.rel.gl && p.rel.glEst);
    return {
      path: url(b).slice(1), title: `${b.name}${auto ? "" : " banner"}: dates${odds ? ", cards and odds" : " and cards"} | Haikyu Fly High`, ogTitle: `${b.name} | Fly High Hub`,
      desc: `${auto ? b.name : `${b.name} (${ty})`}${auto ? "" : n > 3 ? ` with ${n} cards${ps.length ? `, among them ${ps[0].name}` : ""}` : n ? ` with ${list(names)}` : ""}. ${b.runs.gl.length ? `Global dates: ${b.runs.gl.slice(-2).map((x) => `${day(x.s)}${x.e ? ` to ${day(x.e)}` : ""}`).join(", ")}.` : est.length ? `Global about ${day(est[0].rel.glEst)} (estimate).` : "Only in Japan so far."}${odds ? " Odds, pity and rewards." : " All dates and cards."}`,
      image: X.og("banners", b, pics[0] ? { url: `/wiki/img/ev/ban/en/${pics[0].id}.webp`, w: 1024, h: 453 } : ps.length ? { url: ps[0].photo, w: 200, h: 290 } : LEER), crumbs: [["banners/", "Banners"], [url(b).slice(1), b.name]], updated: `${data} Global times are UTC, Japan times are Japanese time.`,
      body: `<article>
<header><h1 class="h-title">${esc(b.name)}</h1><p class="h-lead">${esc(ty[0].toUpperCase() + ty.slice(1))}${n ? ` with ${n > 4 ? `${n} cards` : esc(list(names))}` : ""}.${first ? ` First on Global on ${day(first.s)}.` : est.length ? ` Not on Global yet, estimated for about ${day(est[0].rel.glEst)}.` : b.runs.jp.length ? " Only in Japan so far." : ""}</p>
<p class="h-btns"><a class="h-btn main" href="/#wiki/banners">All banners in the hub</a><a class="h-btn" href="/#wiki/gacha-calculator">Calculate your chance</a></p></header>
${pics.length ? `<div class="pg-art">${pics.map((p, i) => `<a href="${url(p)}"><img src="/wiki/img/ev/ban/en/${p.id}.webp" width="1024" height="453" alt="Banner art of ${esc(p.name)}"${i ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"></a>`).join("")}</div>` : ""}
${sec("dates", "Dates", runs(b.runs.gl, "Global (starts 06:00 UTC, ends 05:59 UTC)", "gl") + runs(b.runs.jp, "Japan (Japanese time)", "jp"))}
${sec("cards", b.select ? "Cards you can choose from" : "Cards", ps.length && people(b.cards, null, true))}
${sec("odds", "Odds, pity and rewards", odds)}
</article>` };
  };
  return { memory, bond, school, coaches, collections, banner, cardsOf, people, link, soon, data };
};
