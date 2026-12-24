// Seite eines Spielers: /players/<name>/ . Oben die Antwort (wie gut, welche Memory, wie viel Resonanz, wann in Global), darunter alles zum Nachlesen.
"use strict";
const { esc, day, time, stamp, list, soon, tag, pct, sign, rank, who, sec } = require("./html.cjs");

module.exports = (X, url) => {
  const link = (p) => `<a href="${url(p)}">${esc(p.name)}</a>`, memLink = (id) => { const m = X.M.get(id); return m ? `<a href="${url(m)}">${esc(m.name)}</a>` : ""; };
  const people = (ids, extra) => `<div class="pg-cs">${ids.map((id) => X.P.get(id)).filter(Boolean).map((p) => who(p, url(p), extra ? extra(p) : null)).join("")}</div>`;
  const hub = (h, t) => `<a href="/#${h}">${esc(t)}</a>`;
  const rated = (p) => ["SP", "UR", "SSR", "SR"].includes(p.rarity);

  // Erscheinen in einem Satz, ohne „heute“: Der Bau kennt den Tag nicht, an dem jemand liest
  const release = (p) => {
    const r = p.rel; if (!r) return "";
    if (r.gl) return `Release: Global ${day(r.gl)}${r.jp ? `, Japan ${day(r.jp)}` : ""}.`;
    // Nakashima: sein erstes Banner in Japan war ein Auswahl-Banner, geschätzt wird ab dem ersten eigenen (tools/wissen/wiki.cjs)
    const from = r.glEst && new Date(Date.parse(r.glEst) - X.lag * 864e5).toISOString().slice(0, 10), how = from && r.jp && from !== r.jp.slice(0, 10) ? `${X.lag} days after the Japanese banner of ${day(from)}` : `Japan date plus ${X.lag} days`;
    return `Release: ${r.jp ? `Japan ${day(r.jp)}, ` : ""}${r.glEst ? `Global about ${day(r.glEst)} (estimate: ${how})` : "no date for Global yet"}.`;
  };
  // „C tier on Global“ usw. in Worten für Einleitung und Beschreibung
  const ccWord = (p) => { const x = p.cc.gl || p.cc.jp; return x ? { t: x.t, reg: p.cc.gl ? "Global" : "Japan", v: x.v } : null; };
  const pkSide = (x) => (x ? X.tierOf(x.v) : null);

  const lead = (p) => {
    const s = [`${p.name} is ${/^(SR|SSR|SP|R|N|UR)$/.test(p.rarity) && /^[SRN]/.test(p.rarity) ? "an" : "a"} ${p.rarity} ${p.posName}${p.school ? ` from ${p.school}` : ""}${p.spec.length ? ` (specialty ${list(p.spec)})` : ""}.`], c = ccWord(p), k = p.peak;
    if (c) s.push(c.t === "L" ? `In Club Contest the best team built around this card reaches ${pct(c.v)} of the best team (${c.reg}). Liberos are ranked on their own, because they hardly change the score.` : `Club Contest: ${c.t} tier on ${c.reg === "Global" ? "Global" : "the Japanese server"}, the best team built around this card reaches ${pct(c.v)} of the best team.`);
    if (k && (k.a || k.d)) s.push(`Peak Challenge: ${[k.a && `${pkSide(k.a)} tier in attack`, k.d && `${pkSide(k.d)} tier in defense`].filter(Boolean).join(" and ")}.`);
    if (!c && !k && !rated(p)) s.push("R and N cards are not part of the tier lists.");
    if (p.rel) s.push(release(p));
    return s.join(" ");
  };
  const desc = (p) => {
    const c = ccWord(p), k = p.peak, b = p.mem.cc && p.mem.cc.matters ? X.M.get(p.mem.cc.best) : null;
    return [`${p.name}: ${p.rarity} ${p.posName}${p.school ? `, ${p.school}` : ""}.`, c && (c.t === "L" ? "Club Contest: ranked among liberos." : `Club Contest ${c.t} tier${c.reg === "Japan" ? " (Japan)" : ""}.`),
      k && (k.a || k.d) && `Peak ${[k.a && `attack ${pkSide(k.a)}`, k.d && `defense ${pkSide(k.d)}`].filter(Boolean).join(", ")}.`, b && `Best memory: ${b.name}.`, "Build, skills, bonds and banner dates."].filter(Boolean).join(" ");
  };

  const tiles = (p) => {
    const T = [], c = p.cc, k = p.peak, m = p.mem.cc, r = p.reso;
    const line = (x, reg) => `<span class="pg-line">${rank(x.t)}<span><b>${reg}</b> ${pct(x.v)} of the best team</span></span>`;
    // Neuere Bestteams als die Tierliste: der lange Hinweis steht über der Liste (listen.cjs)
    const seit = (reg, name) => { const N = c[reg] && X.since[reg]; return N ? `<span class="h-cp">${name}: compared with the best teams before ${dot(N.date)}, today’s are ${N.from} to ${N.to} % stronger.</span>` : ""; };
    if (c.gl || c.jp) T.push(`<div class="h-card pg-tile cc"><span class="h-over">Club Contest</span>${c.gl ? line(c.gl, "Global") : ""}${c.jp ? line(c.jp, "Japan") : ""}${seit("gl", "Global")}${seit("jp", "Japan")}</div>`);
    if (k && (k.a || k.d)) T.push(`<div class="h-card pg-tile peak"><span class="h-over">Peak Challenge</span>${[["a", "Attack"], ["d", "Defense"]].filter(([s]) => k[s]).map(([s, n]) => `<span class="pg-line">${rank(pkSide(k[s]))}<span><b>${n}</b> ${sign(k[s].v)} points win rate</span></span>`).join("")}</div>`);
    if (m) T.push(`<div class="h-card pg-tile"><span class="h-over">Best memory (Club Contest)</span>${m.matters ? `<span class="pg-mem">${memPic(m.best)}<b>${memLink(m.best)}</b></span>${m.low ? `<span class="h-cp">At tier 1 better: ${memLink(m.low)}</span>` : ""}` : `<b>Any memory works</b><span class="h-cp">It barely changes the score, use one you already have.</span>`}</div>`);
    if (r.cc || r.peak) T.push(`<div class="h-card pg-tile"><span class="h-over">How much resonance?</span>${r.cc ? `<span class="h-cp">Club Contest</span><b>${r.cc.v}</b>` : ""}${r.peak ? `<span class="h-cp">Peak Challenge</span><b>${r.peak.v}</b>` : ""}</div>`);
    return T.length ? `<div class="pg-tiles">${T.join("")}</div>` : "";
  };
  const memPic = (id) => { const m = X.M.get(id); return m ? `<img src="${m.img}" width="96" height="54" alt="" loading="lazy" decoding="async">` : ""; };

  const builds = (p) => {
    const card = (mode, cls, titel) => {
      const b = p.build[mode], m = p.mem[mode]; if (!b) return "";
      const mem = !m ? "" : m.matters ? `${memLink(m.best)}${m.equal.length ? ` <span class="pg-eq">as good: ${list(m.equal.slice(0, 3).map(memLink), " or ")}${m.equal.length > 3 ? " …" : ""}</span>` : ""}${m.low ? ` <span class="pg-eq">at tier 1 better: ${memLink(m.low)}</span>` : ""}` : "any, it barely matters here";
      return `<div class="h-card pg-build ${cls}"><h3 class="h-ct">${titel}</h3><dl>${b.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}${mem ? `<div><dt>Memory</dt><dd>${mem}</dd></div>` : ""}</dl>
<a class="pg-pic" href="${b.img}"><img src="${b.img}" width="1200" height="630" alt="${esc(`${titel} build of ${p.name}: potential sets, main stats, substats and memory`)}" loading="lazy" decoding="async"></a>
<p class="h-cp">${hub(`${mode}/potentials/${p.id}`, "See every option and the reason in the hub")}</p></div>`;
    };
    const h = card("cc", "cc", "Club Contest") + card("peak", "peak", "Peak Challenge");
    return h ? `<div class="pg-two">${h}</div>` : "";
  };

  const skills = (p) => p.skills.map((s) => `<div class="h-card pg-skill${/^R/.test(s.k) ? " res" : ""}"><h3><span class="h-over">${s.label}</span>${s.name ? esc(s.name) : /^R/.test(s.k) ? `Effect from ${s.k} on` : ""}</h3>
${s.tags.length || s.cd ? `<p class="pg-tags">${s.tags.map((t) => `<span class="h-tag">${esc(t)}</span>`).join("")}${s.cd ? `<span class="h-tag">Cooldown ${s.cd} net crossings</span>` : ""}</p>` : ""}${s.text.map((t) => `<p>${t}</p>`).join("")}${s.levels > 1 ? `<p class="h-cp">Values for level ${Array.from({ length: s.levels }, (_, i) => i + 1).join("/")}.</p>` : ""}${s.note ? `<p class="pg-note"><b>${s.note.open ? "Not confirmed:" : "In the game it works differently:"}</b> ${esc(s.note.text)}</p>` : ""}${s.jp.map((t) => `<p class="pg-note jp"><b>Japan since ${day(p.jpDate)}:</b> ${esc(t)}</p>`).join("")}</div>`).join("")
    + p.jpAll.map((t) => `<p class="pg-note jp"><b>Japan since ${day(p.jpDate)}:</b> ${esc(t)}</p>`).join("");

  const team = (p) => {
    const x = p.cc.gl || p.cc.jp, reg = p.cc.gl ? "Global" : "Japan"; let h = "";
    if (x && x.team) {
      const t = x.team, late = t.e.filter((id) => !t.s.includes(id)), out = new Set(t.s.filter((id) => !t.e.includes(id)));
      h += `<p>Every card is rated only with a team built around it, against each of the four opponent specialties. This is the strongest one for ${esc(p.short)}, against ${X.SPEC[x.best]} teams (${reg}): ${pct(x.per[x.best][0])} of the best team. Role: ${X.ROLE[x.per[x.best][1]]}.</p>
<h3 class="pg-h3">Starting six</h3>${people(t.s, (q) => (out.has(q.id) ? "goes out early" : q.id === x.team.main ? "main scorer" : q.pos))}
${late.length ? `<h3 class="pg-h3">Come in from the bench</h3>${people(late, (q) => (q.id === x.team.main ? "main scorer" : q.pos))}` : ""}
${t.li ? `<h3 class="pg-h3">Libero</h3>${people([t.li])}` : ""}
<div class="pg-scroll"><table class="pg-tbl"><caption>Own best team against each opponent, in percent of the best team (${reg})</caption><thead><tr>${Object.keys(x.per).map((k) => `<th scope="col">${X.SPEC[k]}</th>`).join("")}<th scope="col">Average</th></tr></thead><tbody><tr>${Object.values(x.per).map((v) => `<td>${pct(v[0])}</td>`).join("")}<td><b>${pct(x.v)}</b></td></tr></tbody></table></div>`;
    }
    const best = (X.inBest.get(p.id) || []);
    if (best.length) h += `<p>Part of the best Club Contest teams of the hub: ${best.map((b) => `<a href="/best-teams/#${b.id}">${b.reg} against ${b.opp}</a>`).join(", ")}.</p>`;
    return h;
  };

  const bonds = (p) => {
    const b = p.bonds.map((id) => X.bonds.find((x) => x.id === id));
    let h = b.map((x) => `<div class="h-card pg-bond"><h3><a href="${url(x)}">${esc(x.name)}</a></h3><p class="h-cp">with ${list([...x.chars.filter((id) => id !== p.id).map((id) => link(X.P.get(id))), soon(x.neu)].filter(Boolean))}</p>${x.text.map((t) => `<p>${t}</p>`).join("")}</div>`).join("");
    if (b.length) h = `<p>A bond only works with exactly these cards and only while all of them are on the court. The values stand for bond star 1 to 5.</p>${h}`;
    if (p.colls.length) h += `<h3 class="pg-h3">Collections</h3><p>Account-wide bonus, the cards do not have to play together: ${p.colls.map((c) => `<a href="/collections/#c${c.id}">${esc(c.name)}</a> (${esc(c.stat || "")}${c.jp ? ", only in Japan so far" : ""})`).join(", ")}.</p>`;
    return h;
  };

  const banners = (p) => {
    const tab = (reg, titel) => (p[reg].length ? `<div class="pg-scroll"><table class="pg-tbl"><caption>${titel}</caption><thead><tr><th scope="col">Banner</th><th scope="col">From</th><th scope="col">Until</th></tr></thead><tbody>${p[reg].slice().reverse().map((b) => `<tr data-s="${stamp(b.s, reg)}" data-e="${stamp(b.e, reg)}"><td><a href="${url(X.pageOf(b))}">${esc(b.name)}</a></td><td>${time(b.s)}</td><td>${b.e ? time(b.e) : "no end date"}</td></tr>`).join("")}</tbody></table></div>` : "");
    const t = tab("gl", "Global") + tab("jp", "Japan");
    return p.rel || t ? `<p>${esc(release(p))}</p>${t}${p.rel && !p.rel.gl ? `<p class="h-cp">Global gets cards about ${X.lag} days after Japan. See the <a href="/release-plan/">release plan</a>.</p>` : ""}` : "";
  };

  const stats = (p) => (p.stats.length ? `<dl class="pg-stats">${p.stats.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v.toLocaleString("en-US")}</dd></div>`).join("")}</dl>` : "");

  // Verwandte Karten: andere Fassungen derselben Person, dann die Nachbarn seiner Position in der Tierliste
  const more = (p) => {
    const vers = X.players.filter((q) => q.id !== p.id && q.base === p.base), reg = p.cc.gl ? "gl" : "jp", x = p.cc[reg]; let h = "";
    if (vers.length) h += `<h3 class="pg-h3">Other versions of ${esc(p.short)}</h3>${people(vers.map((q) => q.id))}`;
    if (x) {
      const row = X.players.filter((q) => q.pos === p.pos && q.cc[reg]).sort((a, b) => b.cc[reg].v - a.cc[reg].v), i = row.indexOf(p), near = row.slice(Math.max(0, Math.min(i - 4, row.length - 9)), Math.max(0, Math.min(i - 4, row.length - 9)) + 9).filter((q) => q !== p);
      h += `<h3 class="pg-h3">Rated close in Club Contest (${X.POS[p.pos]}s, ${reg === "gl" ? "Global" : "Japan"})</h3>${people(near.map((q) => q.id), (q) => `${q.cc[reg].t === "L" ? "Li" : q.cc[reg].t} · ${pct(q.cc[reg].v)}`)}`;
    }
    const mates = X.players.filter((q) => q.school === p.school && q.base !== p.base).slice(0, 12);
    if (mates.length) h += `<h3 class="pg-h3">More from ${esc(p.school)}</h3>${people(mates.map((q) => q.id))}<p class="pg-all"><a href="${url({ kind: "school", id: p.school })}">All ${esc(p.school)} players</a></p>`;
    return h;
  };

  return (p) => {
    const b = p.build.cc || p.build.peak, img = b ? { url: b.img, w: 1200, h: 630, alt: `Build of ${p.name}` } : null;
    return {
      path: url(p).slice(1), title: `${p.name}: build, tier, skills | Haikyu Fly High`, ogTitle: `${p.name} (${p.rarity} ${p.pos}) | Fly High Hub`, desc: desc(p), image: img, crumbs: [["players/", "Players"], [url(p).slice(1), p.name]],
      updated: `Data: game files of ${day(X.made)}. Club Contest tier list of ${dot(X.tierDates.cc)} (simulator ${X.tierDates.ccVer}), Peak tier list of ${dot(X.tierDates.peak)} (simulator ${X.tierDates.peakVer}).`,
      body: `<article>
<header class="pg-hero r-${p.rarity}"><div class="pg-photo"><img src="${p.photo}" width="200" height="290" alt="${esc(p.name)}" fetchpriority="high"></div>
<div class="pg-who"><h1 class="h-title">${esc(p.short)}${p.variant ? ` <small>${esc(p.variant)}</small>` : ""}</h1>
<p class="pg-tags">${tag(p.rarity)}<span class="h-tag"><img src="/wiki/img/ui/ic_${p.pos}.webp" width="16" height="16" alt="">${p.pos}</span>${p.school ? `<a class="h-tag" href="${url({ kind: "school", id: p.school })}">${esc(p.school)}</a>` : ""}${p.spec.map((s) => `<span class="h-tag"><img src="/wiki/img/ui/ic_${s.toLowerCase()}.webp" width="16" height="16" alt="">${esc(s)}</span>`).join("")}</p>
<p class="h-lead">${esc(lead(p))}</p>
<p class="h-btns"><a class="h-btn main" href="/#wiki/player-${p.id}">Open in the hub</a>${b ? `<a class="h-btn" href="#build">Best build</a>` : ""}<a class="h-btn" href="#skills">Skills</a>${p.cc.gl || p.cc.jp ? `<a class="h-btn" href="/#me/compare/${p.id}">Compare with another card</a>` : ""}</p></div></header>
${tiles(p)}
${sec("build", `Best build for ${p.short}`, builds(p))}
${sec("skills", "Skills and resonance", skills(p))}
${sec("team", `Best Club Contest team with ${p.short}`, team(p))}
${sec("bonds", "Bonds and collections", bonds(p))}
${sec("banners", "Release date and banners", banners(p))}
${sec("stats", "Stats at level 80", stats(p))}
${sec("more", "More players", more(p))}
</article>`,
    };
  };
};
// 22.12.2026 → 22 Dec 2026
const dot = (s) => { const m = String(s).match(/^(\d+)\.(\d+)\.(\d{4})$/); return m ? day(`${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`) : s; };
module.exports.dot = dot;
