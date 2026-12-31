// Daten der festen Seiten (/players/…, /memories/…, /bonds/… usw., tools/seiten/build.cjs). Alles kommt aus denselben Dateien, aus denen der Hub,
// der Bot und der Web-Chat lesen. Hier wird nichts gerechnet und nichts von Hand eingetragen, sonst widersprechen sich Seite und Hub.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");

const POS = { WS: "wing spiker", MB: "middle blocker", S: "setter", OP: "opposite hitter", Li: "libero" };
const RARS = ["SP", "UR", "SSR", "SR", "R", "N"];
const SPEC = { receive: "Receive", power: "Power", quick: "Quick", block: "Block" };
const ROLE = { m: "main scorer", s: "plays the whole match", w: "substitute", l: "libero" };
const KLEIN = new Set(["a", "an", "the", "of", "in", "on", "to", "and", "by", "for", "with", "at", "from", "or", "into", "is", "vs"]);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const slug = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/['’"]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

module.exports = (HUB) => {
  const rd = (...p) => fs.readFileSync(path.join(HUB, ...p), "utf8");
  const wiki = require("../wissen/wiki.cjs")(HUB), cc = require("../wissen/cc.cjs")(HUB, wiki.release), extra = require("../wissen/extra.cjs")(HUB, wiki.release), spiel = require("../wissen/spiel.cjs")(HUB);
  const w = {}; w.window = w; vm.createContext(w);
  // aus wiki.js kommen nur die Listen am Anfang (HFH_JPCHG, HFH_COACH_JP), der Rest hört ohne die Seite von selbst auf
  for (const f of ["wiki/lib/hfh-data.js", "wiki/lib/release.js", "wiki/lib/relorder.js", "wiki/lib/codes.js", "wiki/lib/wiki.js", "reso/data.js", "pot/mem-data.js"]) vm.runInContext(rd(f), w, { filename: f });
  const D = w.HFH_RAW, REL = w.HFH_REL, JPC = w.HFH_JPCHG, RESO = w.RESO, MD = w.POT_MEM, BUILD = JSON.parse(rd("img", "build", "index.json"));

  // ---------- Schreibweise ----------
  // In den Spieldaten stehen Namen und Skills in GROSSBUCHSTABEN, auch mitten im Satz. Hier werden sie zu normaler Schreibung, ATK, PERFECT, BAD usw. bleiben.
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1).toLowerCase();
  const name = (s) => String(s || "").trim().toLowerCase().replace(/(^|[\s(\-/])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  const skillName = (s) => String(s || "").trim().split(/(\s+|-)/).map((x, i) => (i && KLEIN.has(x.toLowerCase()) ? x.toLowerCase() : /^(ATK|DEF|MB|WS|OP|II|III|IV)$/.test(x) ? x : x.replace(/\p{L}[\p{L}'’]*/gu, cap))).join("");
  const words = new Set(["KARASUNO", "NEKOMA", "AOBA", "JOHSAI", "SEIJOH", "DATE", "KOGYO", "SHIRATORIZAWA", "FUKURODANI", "JOHZENJI", "INARIZAKI", "KAMOMEDAI", "ITACHIYAMA", "KITAGAWA", "DAIICHI", "YUKIGAOKA", "GAKUEN",
    "TSUCHIYO", "MIMI", "TERUJIMA", "FUTAGI", "TOKONAMI"]);   // letzte Zeile: Namen, die im Spieltext anders geschrieben sind als auf der Karte
  for (const c of D.characters) for (const x of c.name.replace(/\([^)]*\)/g, " ").split(/\s+/)) if (x) words.add(x);
  const esR = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const skills = [...new Set(D.characters.flatMap((c) => Object.values(c.skills || {}).map((s) => s && s.name).filter(Boolean)))].sort((a, b) => b.length - a.length);
  const reSkill = new RegExp(`(?<![A-Za-z])(${skills.map(esR).join("|")})(?![A-Za-z])`, "g");
  const reWord = new RegExp(`\\b(${[...words].sort((a, b) => b.length - a.length).map(esR).join("|")})(?:(['’])S)?\\b`, "g");
  const reVar = /\b((?:[A-Z][a-z]+ )+)\((PRACTICE|YUKIGAOKA|KITAGAWA DAIICHI)\)/g;
  // Zustände wie [THE NEXT LITTLE GIANT] oder "ADAPTIVE RECEPTION" stehen in Klammern oder Anführungszeichen. PERFECT, BAD und NORMAL bleiben groß
  const reState = /([[“"])([A-Z][A-Z'’!\- ]{3,})([\]”"])/g;
  const nice = (t) => String(t || "").replace(reSkill, (m) => (words.has(m) ? m : skillName(m))).replace(reState, (m, a, x, b) => (/^(PERFECT|NORMAL|BAD)$/.test(x) ? m : a + skillName(x) + b)).replace(reWord, (m, x, q) => cap(x) + (q ? q + "s" : "")).replace(/\b(Karasuno|Nekoma|Aoba Johsai|Date Kogyo|Johzenji|Inarizaki|Fukurodani Gakuen|Shiratorizawa Gakuen) HIGH( SCHOOL)?\b/g, (m, s, z) => `${s} High${z ? " School" : ""}`)
    .replace(reVar, (m, a, v) => `${a}(${name(v)})`).replace(/\s*[　 ]\s*/g, " ").trim();
  // Skilltext mit eingesetzten Werten als HTML: Werte fett, "[Lv.1/2/3]:" am Anfang fällt weg (steht an der Überschrift), Zeilenumbrüche werden Absätze
  const LV = /^\s*\[LV\.\s*(?:\{(\d+)\}|([\d/]+))\]\s*:?\s*/i;
  const text = (desc, params) => {
    const parts = String(desc || "").replace(LV, "").split(/\\n|\n/).map((x) => x.trim()).filter(Boolean);
    return parts.map((p) => esc(nice(p)).replace(/\{(\d+)\}(\s?%)?/g, (m, i, q) => (params && params[+i] != null ? `<b>${esc(params[+i])}${q || ""}</b>` : m)));
  };
  const plain = (html) => html.replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const levels = (desc, params) => { const m = String(desc || "").match(LV), v = m && (m[1] != null ? params[+m[1]] : m[2]); return v ? String(v).split("/").length : 0; };
  // Hinweis „im Spiel anders als im Text“: { head, text } oder null. tools/wissen/spiel.cjs hängt ihn als " → <Überschrift>: …" an; eine
  // Überschrift, die hier fehlt, bricht den Bau ab (sonst fehlen die Hinweise still auf den Seiten)
  const HEADS = { "Not confirmed": "Not confirmed:", "In the game (this beats the text)": "In the game it works differently:",
    "Game data, not match-tested (this beats the text)": "From the game data, not tested in a match yet:" };
  const inGame = (s) => { if (!s) return null; const m = String(s).match(/^ → ([^:]+): ([\s\S]*)$/);
    if (!m || !HEADS[m[1]]) throw new Error("Unbekannte Überschrift aus tools/wissen/spiel.cjs: " + String(s).slice(0, 80));
    return { head: HEADS[m[1]], text: nice(m[2]) }; };

  // ---------- Karten ----------
  const rel = new Map(wiki.release.map((r) => [r.id, r])), order = w.hfhRelOrder(D.characters.map((c) => c.id)), idx = new Map(order.map((id, i) => [id, i]));
  const byOrder = (a, b) => RARS.indexOf(a.rarity) - RARS.indexOf(b.rarity) || idx.get(a.id) - idx.get(b.id);
  const tierCC = {}; for (const reg of ["gl", "jp"]) for (const x of cc.tierData[reg] || []) (tierCC[x.id] = tierCC[x.id] || {})[reg] = x;
  for (const reg of ["gl", "jp"]) for (const t of "SABCDEFL") (cc.tierData[reg] || []).filter((x) => x.t === t).forEach((x, i) => { tierCC[x.id][reg].rk = i + 1; });
  const pt = extra.tierData, tierPk = new Map(pt.list.map((e) => [e.id, e])), tierOf = (v) => ["S", "A", "B", "C", "D", "E"].find((k) => v >= pt.cut[k]) || "F";
  // Memory-Test der Seite „Potentials“ (Teil 3). Grenzen wie in tools/wissen/memory.cjs und pot/app.js: darunter ist der Unterschied nicht messbar
  const TIE = { c: 0.3, p: 0.05 };
  const memTest = (id, k) => {
    const d = MD[k][id]; if (!d || !d.t5 || !d.t5.length) return null;
    const matters = -d.n5[0] > Math.max(TIE[k], 2 * d.n5[1]), tied = (x) => x[1] > -Math.max(TIE[k], 2 * x[2]), best = d.t5[0][0], low = d.t1[0][0], b1 = d.t1.find((x) => x[0] === best);
    return { matters, best, equal: d.t5.slice(1).filter(tied).map((x) => x[0]), low: low === best || (b1 && tied(b1)) ? null : low };
  };
  const reso = (id) => {
    const verdict = (x) => (x.flat ? "Resonance hardly matters" : x.en <= 2 ? `R${x.en} is enough` : `Needs R${x.en}`);
    const g = (RESO.cc.gl || []).find((x) => x.id === id), j = (RESO.cc.jp || []).find((x) => x.id === id), p = (RESO.peak || []).find((x) => x.id === id);
    return { cc: g ? { reg: "Global", v: verdict(g) } : j ? { reg: "Japan", v: verdict(j) } : null, peak: p ? { v: verdict(p) } : null };
  };
  const build = (id, mode) => {
    const e = BUILD[mode] && BUILD[mode][id]; if (!e) return null;
    const rows = e.d.split("\n").map((l) => { const i = l.indexOf(": "); return [l.slice(0, i), l.slice(i + 2)]; });
    return { rows: rows.filter(([k]) => !/memory/i.test(k)), img: `/img/build/${mode}/${id}.jpg?v=${e.h || e.b || 0}` };
  };
  const COLLS = [...D.collections, ...(D.collectionsJp || []).map((b) => ({ ...b, jp: true }))];
  const base = (n) => n.replace(/\s*\([^)]*\)\s*$/, "").trim().toUpperCase();
  const SK = { S1: "Skill 1", S2: "Skill 2", S3: "Skill 3", S4: "Skill 4", R2: "Resonance 2", R4: "Resonance 4" };
  const players = D.characters.map((c) => {
    const n = name(c.name), v = (n.match(/\(([^)]+)\)$/) || [])[1] || "", half = path.join(HUB, "wiki", "img", "photo", `${c.id}.webp`);
    const jpRows = ((JPC.chars[c.id] || {}).rows || []).map((r) => [r[0], nice(r[2]), r[3] || JPC.date]);   // r[3]: Zeile aus einem späteren Update
    return { id: c.id, kind: "player", name: n, short: n.replace(/\s*\([^)]*\)$/, ""), variant: v, rarity: c.rarity, pos: c.pos, posName: POS[c.pos], school: c.school, spec: c.specialty || [], base: base(c.name),
      stats: c.lv80 ? Object.entries(c.lv80) : [],
      skills: Object.keys(SK).filter((k) => c.skills && c.skills[k]).map((k) => { const s = c.skills[k]; return { k, label: SK[k], name: s.name ? skillName(s.name) : "", tags: s.tags || [], cd: s.cd || 0, levels: levels(s.desc, s.params), text: text(s.desc, s.params), note: inGame(spiel.player(c.id, k)), jp: jpRows.filter((r) => r[0] === k).map((r) => [r[1], r[2]]) }; }),
      jpAll: jpRows.filter((r) => !SK[r[0]]).map((r) => [[r[0], r[1]].filter(Boolean).join(": "), r[2]]),
      rel: rel.get(c.id) || null, gl: [], jp: [],
      bonds: D.bonds.filter((b) => b.chars.includes(c.id)).map((b) => b.id), colls: COLLS.filter((b) => b.chars && b.chars[c.id] != null).map((b) => ({ id: b.id, name: nice((b.name && (b.name.en || Object.values(b.name)[0])) || String(b.id)), stat: b.chars[c.id], jp: !!b.jp })),
      cc: tierCC[c.id] || {}, peak: tierPk.get(c.id) || null, mem: { cc: memTest(c.id, "c"), peak: memTest(c.id, "p") }, reso: reso(c.id), build: { cc: build(c.id, "cc"), peak: build(c.id, "peak") },
      photo: fs.existsSync(half) ? `/wiki/img/photo/${c.id}.webp` : `/wiki/img/head/${c.id}.webp`, head: `/wiki/img/head/${c.id}.webp` };
  }).sort(byOrder);
  const P = new Map(players.map((p) => [p.id, p]));

  // ---------- Memories ----------
  const memNm = (m) => { const i = m.name.indexOf(":"); return i < 0 ? nice(m.name) : `${m.name.slice(0, i)}: ${name(m.name.slice(i + 1)).replace(/^(Ws|Mb|Op|S|Li)$/, (x) => x.toUpperCase())}`; };
  // Wem gehört die Memory? Die Nummer endet mit der Nummer der Karte (215001 → 5001), der Name muss dazu passen
  const owner = (m) => { const p = P.get(m.id % 10000), t = m.name.slice(m.name.indexOf(":") + 1).trim().toUpperCase(); return p && t.startsWith(p.base) ? p : players.find((q) => q.name.toUpperCase() === t) || null; };
  const memories = D.memories.map((m) => {
    const o = owner(m), of = (k, f) => players.filter((p) => p.mem[k] && p.mem[k].matters && f(p.mem[k])).map((p) => p.id), x = MD.m[m.id];
    return { id: m.id, kind: "memory", name: memNm(m), rarity: m.rarity, pos: m.pos, posName: POS[m.pos], owner: o ? o.id : null, text: text(m.desc, m.params), t5: x ? nice(x[4]) : "", t1: x ? nice(x[5]) : "", note: inGame(spiel.memory(m.id)), jp: (JPC.mems[m.id] || []).map((r) => nice(r[2])),
      best: { cc: of("cc", (t) => t.best === m.id), peak: of("peak", (t) => t.best === m.id) }, equal: { cc: of("cc", (t) => t.equal.includes(m.id)), peak: of("peak", (t) => t.equal.includes(m.id)) }, low: { cc: of("cc", (t) => t.low === m.id), peak: of("peak", (t) => t.low === m.id) },
      img: `/wiki/img/mem/${m.id}.webp`, rel: o ? o.rel : null };
  }).sort((a, b) => RARS.indexOf(a.rarity) - RARS.indexOf(b.rarity) || (a.owner ? idx.get(a.owner) : 999) - (b.owner ? idx.get(b.owner) : 999) || a.id - b.id);
  const M = new Map(memories.map((m) => [m.id, m]));

  // ---------- Bonds, Schulen, Coaches, Kollektionen ----------
  const INGAME = { 1007: "KARASUNO Senior Year", 1024: "SEIJOH's Senior Year Pillars" };
  const bonds = D.bonds.map((b) => {
    const chars = b.chars.filter((id) => P.has(id)), ps = chars.map((id) => P.get(id)), day = (k) => (ps.length === b.chars.length && ps.every((p) => !p.rel || p.rel[k]) ? ps.map((p) => (p.rel && p.rel[k]) || "").sort().pop() : null);
    // in Global nutzbar, sobald die letzte der Karten da ist
    const est = ps.map((p) => (p.rel ? p.rel.gl || p.rel.glEst : "") || "").sort().pop();
    return { id: b.id, kind: "bond", name: b.name === b.name.toUpperCase() ? skillName(b.name) : nice(b.name), also: INGAME[b.id] ? nice(INGAME[b.id]) : "", chars, neu: b.chars.length - chars.length, text: text(b.desc, b.params), note: inGame(spiel.bond(b.id)), jpc: (JPC.bonds[b.id] || []).map((r) => nice(r[2])), gl: day("gl"), glEst: day("gl") || chars.length < b.chars.length ? null : est, jp: day("jp") };
  });
  const schools = [...new Set(D.characters.map((c) => c.school).filter(Boolean))].map((s) => ({ id: slug(s), kind: "school", name: s, bonus: D.schools[s] ? nice(D.schools[s]) : "", players: players.filter((p) => p.school === s).map((p) => p.id), spec: wiki.ccSpec[s] || "", counter: wiki.ccSpec[s] ? wiki.ccCounter[wiki.ccSpec[s]] : "" }))
    .sort((a, b) => (b.bonus ? 1 : 0) - (a.bonus ? 1 : 0) || b.players.length - a.players.length || (a.name < b.name ? -1 : 1));
  const coaches = D.coaches.map((c) => ({ id: c.id, kind: "coach", name: c.name, school: c.school, text: text(c.desc, c.params), img: `/wiki/img/coach/${c.id}.webp`, jp: w.HFH_COACH_JP[c.id] ? (c.jp || true) : false }));
  const collName = (b) => nice((b.name && (b.name.en || Object.values(b.name)[0])) || String(b.id));
  const collections = COLLS.map((b) => ({ id: b.id, kind: "collection", name: collName(b), chars: Object.entries(b.chars || {}).map(([id, st]) => [+id, st]), jp: !!b.jp }));

  // ---------- Banner: je Name eine Seite, darin alle Termine beider Fassungen ----------
  // Namen in dieser Reihenfolge: englischer Name aus dem Spiel, sonst der englische Name eines Banners mit demselben japanischen Namen, sonst der eines Banners mit denselben Karten,
  // sonst die Übersetzung aus tools/wissen/wiki.cjs. Japan hat viele Banner früher, und dort fehlt der englische Name so lange, bis das Banner nach Global kommt.
  const KIND = { SP: "SP banner", UR: "UR banner", SSR: "SSR banner", "SP-Auswahl": "SP select banner", "UR-Auswahl": "UR select banner", "UR-Wunsch": "UR wish event" };
  const art = new Set(fs.readdirSync(path.join(HUB, "wiki", "img", "ev", "ban", "en")).map((f) => f.replace(/\.webp$/, "")));
  const enOf = {}, cardOf = {};
  for (const reg of ["gl", "jp"]) for (const b of REL[reg]) if (b.name && b.name.en) { if (b.name.ja) enOf[b.name.ja] = b.name.en; if ((b.c || []).length === 1) cardOf[`${b.kind}|${b.c}`] = b.name.en; }
  const known = (b) => { const n = b.name || {}, tr = (wiki.banners.jp.find((x) => x.s === b.s && x.c.join() === (b.c || []).join()) || {}).name || ""; return n.en || enOf[n.ja] || cardOf[`${b.kind}|${b.c}`] || (n.ja ? tr.replace(/\s*\([^()]*\)$/, "") : ""); };
  const kind = (b) => KIND[b.kind] || `${b.kind} banner`, tag = (s) => new Date(s.slice(0, 10)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const echt = (b) => { const n = known(b); return n && !/[\u3040-\u30ff\u3400-\u9fff]/.test(n) ? nice(n) : ""; };
  // Kennt noch niemand einen englischen Namen (neues Banner in Japan), heißt es nach seiner ersten Karte. Die Adresse daraus bleibt, der Name wechselt, sobald es einen gibt
  const ersatz = (b) => { const ps = b.c.map((id) => P.get(id)).filter(Boolean); return ps.length ? `${kind(b)} with ${ps[0].name}${ps.length > 1 ? ` and ${ps.length - 1} more` : ""}` : `${kind(b)} from ${tag(b.s)}`; };
  // c = Karten, die es in den Spieldaten gibt. Der Release-Plan kennt eine neue Karte oft ein paar Tage früher: neu = so viele fehlen noch. auto = heißt noch nach seiner Karte.
  // page = welche Termine auf eine Seite gehören: die mit demselben Namen („Undisputed Ace“ und „UNDISPUTED ACE!“ sind dasselbe, verglichen wird wie in der Adresse),
  // ohne englischen Namen die mit demselben japanischen, ganz ohne Namen die mit denselben Karten
  const bans = {}; for (const reg of ["gl", "jp"]) bans[reg] = REL[reg].map((b) => {
    const alle = b.c || [], c = alle.filter((id) => P.has(id)), n = echt(b), ja = (b.name && b.name.ja) || "";
    return { id: b.id, s: b.s, e: b.e, kind: b.kind, type: kind(b), name: n || ersatz({ ...b, c }), auto: !n, ja, c, neu: alle.length - c.length, page: n ? slug(n) : ja ? `ja ${ja}` : c.length && c.length === alle.length ? `c ${b.kind} ${[...c].sort()}` : `nr ${reg}${b.id}` };
  }).sort((x, y) => (x.s < y.s ? -1 : x.s > y.s ? 1 : 0));
  const sets = new Map(), namen = new Set();
  for (const reg of ["gl", "jp"]) for (const b of bans[reg]) {
    if (!sets.has(b.page)) sets.set(b.page, { kind: "banner", auto: b.auto, name: b.name, types: new Set(), runs: { gl: [], jp: [] }, cards: new Set() });
    const s = sets.get(b.page); s.types.add(b.type); s.runs[reg].push(b); b.c.forEach((id) => s.cards.add(id)); if (!b.auto) namen.add(b.page);
  }
  for (const [k, s] of sets) {
    const alle = [...s.runs.gl, ...s.runs.jp], [r] = alle; s.types = [...s.types]; s.cards = [...s.cards].sort((a, b) => idx.get(a) - idx.get(b)); s.neu = Math.max(...alle.map((x) => x.neu)); s.select = s.types.some((t) => /select|wish/.test(t));
    // Zwei verschiedene heißen nie gleich, sonst steht der Tag dabei
    if (s.auto) { const n = ersatz({ ...r, c: s.cards }); s.name = [n, ...(s.cards.length ? [`${n} (${tag(r.s)})`] : []), `${n} (${s.runs.gl.length ? "GL" : "JP"} ${r.id})`].find((x) => !namen.has(slug(x))); namen.add(slug(s.name)); }
    s.id = s.auto ? slug(s.name) : k;
  }
  const banners = [...sets.values()], pageOf = (b) => sets.get(b.page);
  for (const p of players) for (const reg of ["gl", "jp"]) p[reg] = bans[reg].filter((b) => b.c.includes(p.id));

  // ---------- Club Contest: Reihenfolge der Gegner-Schulen und ihre Aufstellungen (wiki/lib/wiki.js) ----------
  const wjs = rd("wiki/lib/wiki.js"), num = (re, n) => { const m = wjs.match(re); if (!m) throw new Error(`wiki/lib/wiki.js: ${n} nicht gefunden`); return m; };
  const an = num(/const CC_ANCHOR = Date\.UTC\((\d+), (\d+), (\d+), (\d+)\), CC_ANCHOR_I = (\d+);/, "CC_ANCHOR").slice(1).map(Number), boss = JSON.parse(num(/const CC_BOSS = (\[\[\[.*?\]\]\]);/, "CC_BOSS")[1]);
  const contest = { anchor: Date.UTC(an[0], an[1], an[2], an[3]), first: an[4], order: wiki.ccOrder, boss };

  // ---------- Beste Teams: CC je Gegner und Fassung, Peak aus der Meta-Liste ----------
  const OPP = { r: "receive", p: "power", q: "quick", b: "block" }, OWN = { r: "power", p: "block", q: "receive", b: "quick" };
  const why = cc.why, teamsCC = [];
  for (const reg of ["g", "jp"]) for (const k of ["r", "p", "q", "b"]) {
    const t = cc.best(reg, k), wy = why[`b_${reg}_${k}`], late = new Set(t.subs.map((s) => +s.in)), bank = t.bench.filter(Boolean);
    teamsCC.push({ id: `${reg}-${OPP[k]}`, reg: reg === "g" ? "Global" : "Japan", opp: SPEC[OPP[k]], own: SPEC[OWN[k]], score: wy.score, coach: t.coach, slots: Object.entries(t.slots).map(([s, q]) => ({ s: +s, id: q.id, mem: q.memory && q.memory.id })), li: t.libero && { id: t.libero.id, mem: t.libero.memory && t.libero.memory.id },
      subs: t.subs.map((s) => ({ in: +s.in, out: +s.out, after: s.afterRally, mem: ((bank.find((q) => q.id === +s.in) || {}).memory || {}).id })), bench: bank.map((q) => q.id).filter((id) => !late.has(id)), share: new Map(wy.rows.map((r) => [r.n.toUpperCase(), r.s])) });
  }
  const inBest = new Map(); for (const t of teamsCC) for (const id of new Set([...t.slots.map((q) => q.id), t.li && t.li.id, ...t.subs.map((s) => s.in), ...t.bench])) if (id) { if (!inBest.has(id)) inBest.set(id, []); inBest.get(id).push(t); }
  // Stehen diese Karten in dem Team irgendwann zugleich auf dem Feld? Wechsel nach demselben Ballwechsel passieren zusammen, der Libero zählt durchgehend
  const together = (t, ids) => {
    const on = new Set([...t.slots.map((q) => q.id), t.li && t.li.id]), all = () => ids.every((id) => on.has(id)); if (all()) return true;
    for (const n of [...new Set(t.subs.map((s) => s.after))].sort((a, b) => a - b)) { for (const s of t.subs) if (s.after === n) { on.delete(s.out); on.add(s.in); } if (all()) return true; }
    return false;
  };
  const teamsWith = (ids) => teamsCC.filter((t) => together(t, ids));

  // Exercising-Fragen (DATA in wiki/lib/exercising.js), Banner-Chancen und Club-Contest-Regeln aus dem Wissen des Bots
  const ex = rd("wiki/lib/exercising.js"), i0 = ex.indexOf("const DATA = ") + 13; let i1 = i0, dep = 0;
  for (; i1 < ex.length; i1++) { if (ex[i1] === "{") dep++; else if (ex[i1] === "}" && !--dep) break; }
  const exercising = JSON.parse(ex.slice(i0, i1 + 1));
  const gachaText = require("../wissen/ziehen.cjs")(HUB).chunks.find((c) => c.kind === "gacha").text, ccText = cc.chunks.find((c) => c.kind === "cc" && /how it works/.test(c.title)).text;

  return { D, REL, POS, RARS, SPEC, ROLE, RESO, made: wiki.relMade, version: cc.version, lag: wiki.lag, tierDates: { cc: cc.tierData.date, ccVer: cc.tierData.ver, peak: pt.date, peakVer: pt.ver }, ccCut: Object.fromEntries(cc.tierData.cut), peakCut: pt.cut, tierOf,
    players, P, memories, M, bonds, schools, coaches, collections, collLevels: D.collLevels, banners, bans, KIND, art, idx, codes: w.HFH_CODES, contest, since: cc.since, teamsCC, teamsPeak: Object.values(extra.peakTeams), inBest, teamsWith, together, pageOf, coachName: extra.coachNm, exercising, gachaText, ccText, memDate: MD.date, ccOrder: wiki.ccOrder, ccSpec: wiki.ccSpec, ccCounter: wiki.ccCounter, tierCC: cc.tierData, best: cc.best, soon: extra.chunks.filter((c) => c.kind === "cc-soon" || c.kind === "peak-soon"),
    esc, slug, nice, name, skillName, plain, text };
};
module.exports.slug = slug;
module.exports.esc = esc;
