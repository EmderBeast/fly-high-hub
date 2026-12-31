// Prüft den gemeinsamen Rechenkern der Diamanten- und Pull-Rechner (wiki/lib/diacore.js) und seine Daten.
//   node tools/dia/test.cjs            rechnet fixture.json nach (dieselbe Datei prüft im HFH Client server/test_client_money.py)
//   node tools/dia/test.cjs --write    schreibt die Ergebnisse neu, nur nach einer gewollten Änderung der Regeln. Danach fixture.json
//                                      nach tools/dia/ im Client-Repo kopieren und hfh_client_money.py nachziehen
//   node tools/dia/test.cjs --fresh    dazu neue Eingaben aus den heutigen Daten (Banner, Memories, Events)
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert");
const HUB = path.join(__dirname, "..", ".."), FILE = path.join(__dirname, "fixture.json"), LIB = path.join(HUB, "wiki", "lib");
global.window = global;
const D = require(path.join(LIB, "diacore.js")), GL = D, JP = D.of("jp"), WRITE = process.argv.includes("--write") || process.argv.includes("--fresh");

// ---------------------------------------------------------------- Eingaben
function inputs() {
  const NOW = "2026-12-23";
  require(path.join(LIB, "release.js")); require(path.join(LIB, "events.js"));
  const R = global.HFH_REL, M = require(path.join(LIB, "membanner.js")), E = global.HFH_EVENTS, ITEMS = new Set([108, 318, 240, 9901]), ITEMJ = new Set(Object.keys(JP.ITEM).map(Number));
  const ban = (b) => Object.assign({ id: b.id, t: b.t, s: b.s, e: b.e, c: b.c }, b.e ? {} : { name: { ja: (b.name || {}).ja } });   // ohne Ende: Am Namen erkennt der Kern das Anfänger-Banner
  // Belohnungen ohne die Items, die der Rechner nicht zählt (eins je Zeile bleibt, damit das Überspringen mit geprüft wird)
  const slim = (items) => (e) => ({ k: e.k, sub: e.sub, s: e.s, e: e.e, n: e.n && { en: e.n.en }, char: e.char,
    sec: e.sec && e.sec.map((x) => ({ t: x.t, rows: (x.rows || []).map(([l, it]) => [l, (it || []).filter((y, i) => items.has(y[0]) || i === 0)]) })) });
  const now = (items) => (e) => (e.e || e.s) >= "2026-12-20" && (e.sec || e.k === "expire") ? [slim(items)(e)] : [];
  const ev = E.gl.flatMap(now(ITEMS));
  // Dazu Prognosen: dieselben Events vier Wochen später, einmal in Ortszeit mit der Tabellenzeit daneben (so liefert sie die Events-Seite)
  const plus = (s, n) => D.iso(D.dn(s) + n) + s.slice(10);
  const pred = ev.filter((e) => ["sp", "streak", "chain"].includes(e.k)).slice(0, 4).map((e, i) => Object.assign({}, e, i % 2 ? { s: plus(e.s, 28), e: plus(e.e, 28) }
    : { s: D.iso(D.dn(e.s) + 27) + "T23:00", e: plus(e.e, 28).replace("T05:59", "T22:59"), s0: plus(e.s, 28), e0: plus(e.e, 28) }, { pred: true }));
  return { now: D.dn(NOW), rel: { gl: R.gl.filter((b) => b.e >= "2026-09" || D.SELECT.has(b.t)).map(ban), jp: R.jp.filter((b, i, l) => !b.e || i >= l.length - 6).map(ban), chars: R.chars.map((c) => ({ id: c.id, r: c.r, gl: c.gl, jp: c.jp })) },
    mem: { gl: M.gl.filter((b) => b.e >= "2026-11"), of: M.of }, ev: ev.concat(pred), evjp: E.jp.flatMap(now(ITEMJ)) };
}

// ---------------------------------------------------------------- Fälle
function cases(I) {
  const out = [], add = (f, a) => out.push(Object.assign({ f }, a)), N = I.now;
  const S = (o) => D.sources(o), pl = { rank: 0 };
  add("banners", { now: N }); add("banners", { now: N, opt: { est: false } }); add("banners", { now: N, opt: { reg: "jp" } }); add("banners", { now: N + 40 });
  add("plan", { from: N, opt: {} }); add("plan", { from: N, opt: { rank: 1 } }); add("plan", { from: N, opt: { rank: "250", pred: false } }); add("plan", { from: N, opt: { noShop: 1 } });
  const first = D.plan(I.ev, N, {}).rows; add("plan", { from: N - 5, opt: { off: { [first[0].key]: 1, [first[first.length - 1].key]: 1 } } });
  for (const [e, reg] of [["2027-01-06T05:59", "gl"], ["2027-01-06T06:00", "gl"], ["2027-01-06T05:59", "na"], ["2027-01-07T23:59", "jp"], ["2027-01-08T04:59", "jp"], ["2027-01-06", "gl"]]) add("lastDay", { e, reg });
  for (const [iso, reg] of [["2026-12-23T05:59:59Z", "gl"], ["2026-12-23T06:00:00Z", "gl"], ["2026-12-23T10:59:59Z", "na"], ["2026-12-23T11:00:00Z", "na"], ["2026-12-22T19:59:59Z", "jp"], ["2026-12-22T20:00:00Z", "jp"], ["2027-01-01T00:00:00Z", "gl"]]) add("gameDay", { ms: Date.parse(iso), reg });
  for (const n of D.SOURCES) add("times", { s: n, from: N, to: N + 45 });
  add("times", { s: { f: "monthly", day: 31 }, from: D.dn("2027-01-30"), to: D.dn("2027-05-02") }); add("times", { s: { f: "once", a: "2027-01-05" }, from: N, to: N + 20 });
  add("times", { s: { f: "weekly", day: 0 }, from: N, to: N + 15 }); add("times", { s: { f: "biweekly", a: "2025-03-05" }, from: N, to: N + 30 });
  for (const c of D.CUR) add("perDay", { sources: S({}), cur: c });
  add("sources", { opt: { ranks: false, shops: false, extra_daily: "55.9" } }); add("sources", { opt: { extra_daily: 0 } });
  const pass = [{ per: 90, from: N, to: N + 21 }, { per: 100, from: N + 5, to: 99999 }];
  const inp = (o) => Object.assign({ start: N, done: true, have: { dia: 12345, sp: 17, ur: 4, mem: 33 }, sources: S({}), plan: pl, passes: [] }, o);
  add("walk", { inp: inp({ done: false }), until: N + 35 }); add("walk", { inp: inp({ passes: pass, plan: null }), until: N + 40 });
  add("walk", { inp: inp({ start: N - 6, sources: S({ ranks: false, extras: false }), passes: pass }), until: N + 10 });
  add("stock", { inp: inp({ plan: { pred: false } }), until: N + 120 }); add("stock", { inp: inp({ have: {}, sources: [], plan: null }), until: N - 3 });
  for (const [t, p] of [["sp", 0], ["sp", 89], ["ur", 139], ["mem", 0], ["mem", 99]]) for (const n of [0, 1, 11, 60, 100, 140, 200, 333]) add("odds", { t, p, n });
  for (const t of ["sp", "ur", "mem"]) for (const p of [0, 64, 98]) for (const k of [1, 2, 3, 5]) add("need", { t, p, k });
  // zweites Banner derselben Art: die Pity ist dann eine Verteilung, keine Zahl
  add("chain", { t: "sp", p: 20, n: [75, 80, 200] }); add("chain", { t: "mem", p: 5, n: [40, 90, 120] });
  const B = D.banners(I.rel, I.mem, N), k = (re) => B.filter((b) => re.test(b.k)).map((b) => b.k), w = (o) => o;
  const sp = k(/^20.*-5\d\d\d$/), sel = k(/-sel/), mem = k(/^20.*-m\d/), msel = k(/-msel/), est = k(/^est-\d/), estM = k(/^est-m/);
  const P = (o, want) => add("pullPlan", { inp: inp(o), want });
  P({}, {});                                                                                                 // nichts geplant
  P({ have: { dia: 0, sp: 0, ur: 0, mem: 0 }, sources: [], plan: null }, w({ [sp[0]]: 10, [mem[0]]: 10 }));   // gar nichts da
  P({}, w({ [sp[1]]: 200 }));                                                                                // Gratis-Kopie bei Zug 200
  P({ have: { dia: 90000, sp: 40, ur: 0, mem: 60 }, pity: { sp: 139, ur: 0, mem: 99 } }, w({ [sp[1]]: 1, [mem[0]]: 1, [sp[2]]: 80 }));
  P({ have: { dia: 90000, sp: 40, ur: 0, mem: 60 }, pity: { sp: 71, mem: 12 } }, w({ [sp[1]]: 69, [sp[2]]: 69, [mem[0]]: 88, [mem[1]]: 100 }));
  P({ have: { dia: 150, sp: 9, ur: 0, mem: 0 }, sources: [], plan: null }, w({ [sp[0]]: 12 }));               // Tickets zuerst, die zwei von Zug 10 gleich mit
  P({ have: { dia: 30000, sp: 5, ur: 5, mem: 5 }, passes: pass }, w({ [sel[0]]: 120, [msel[0]]: 100, [est[0]]: 90 }));
  P({ have: { dia: 250000, sp: 100, ur: 0, mem: 200 }, pity: { sp: 30, ur: 10, mem: 50 } }, w(Object.fromEntries(B.map((b, i) => [b.k, 20 + 13 * i]))));
  P({ have: { dia: 200000, sp: 0, ur: 0, mem: 0 }, plan: { pred: false } }, w({ [sp[1]]: 620, [mem[0]]: 100 }));   // alle Stufen eines SP-Banners
  P({ start: N - 9, done: false, have: { dia: 7777, sp: 61, ur: 12, mem: 80 }, pity: { sp: 90, ur: 3, mem: 81 } }, w({ [sp[0]]: 61, [mem[0]]: 80, [estM[0]]: 45, [est[1]]: 140 }));
  P({ have: { dia: 45000, sp: 20, ur: 0, mem: 30 }, plan: { off: { [first[0].key]: 1 } } }, w({ [est[2]]: 9999, [estM[2]]: 9999 }));  // mehr als möglich
  P({ have: { dia: 45000, sp: 20, ur: 0, mem: 30 }, sources: S({ dailies: false, extra_daily: 100 }) }, w({ [sp[1]]: "70", [sp[2]]: -5, [mem[1]]: 33.7, unbekannt: 50 }));
  // Eine geschätzte Karte und ihr Memory bekommen einen festen Termin: eigenes Banner, Auswahl-Banner, beides
  const eb = B.find((b) => b.est && b.t === "sp"), em = B.find((b) => b.est && b.t === "mem"), other = B.find((b) => b.est && b.t === "sp" && b.c !== eb.c).c, T0 = "2027-01-27T06:00", T1 = "2027-02-10T05:59";
  const own = { id: 9001, t: 13, s: T0, e: T1, c: [eb.c] }, choice = { id: 9002, t: 16, s: T0, e: T1, c: [other, eb.c] }, mOwn = { id: 91, s: T0, e: T1, m: [em.m], c: [eb.c] }, mSel = { id: 92, s: T0, e: T1, m: [em.m], c: [], sel: 1 };
  const E = "est-" + eb.c, EM = "est-m" + em.m, F1 = "2027-01-27-" + eb.c, FS = "2027-01-27-sel9002", FM = "2027-01-27-msel92";
  for (const more of [{ gl: [own], mem: [mOwn] }, { gl: [choice], mem: [mSel] }, { gl: [own, choice], mem: [mOwn, mSel] }, {}])
    for (const [want, sel] of [[{ [E]: 126, [EM]: 40 }, {}], [{ [E]: 126, [F1]: 10, [FS]: 20, [FM]: 5, [EM]: 40 }, {}], [{ [E]: 126, [EM]: 40 }, { [FS]: other, [FM]: 1 }], [{ [E]: 126 }, { [FS]: eb.c }], [{ ["est-" + other]: 30, [E]: 126 }, { [FS]: 0 }]])
      add("movePlan", { now: N, more, want, sel });
  // UR-Banner (gerade läuft keines in Global): zwei erfundene
  const U = [{ k: "u1", t: "ur", s: N, e: N + 13, c: 1 }, { k: "u2", t: "ur", s: N + 7, e: N + 20, c: 2 }, { k: "s1", t: "sp", s: N, e: N + 13, c: 3 }, { k: "m1", t: "mem", s: N, e: N + 13, m: 4 }];
  add("pullPlan", { bans: U, inp: inp({ have: { dia: 60000, sp: 12, ur: 45, mem: 9 }, pity: { ur: 100, sp: 5 } }), want: { u1: 210, u2: 60, s1: 40, m1: 30 } });
  return out.concat(casesJp(I, U));
}
/* Dieselben Rechnungen mit Japans Regeln (HFHDiaCore.of("jp")), im Fall steht dann srv: "jp". Seit 24.12.2026, hinter den Global-Fällen: Die sind Zeichen für Zeichen geblieben */
function casesJp(I, U) {
  const out = [], add = (f, a) => out.push(Object.assign({ f, srv: "jp" }, a)), N = I.now, S = (o) => JP.sources(o);
  add("banners", { now: N }); add("banners", { now: N + 20 });
  add("plan", { from: N, opt: {} }); add("plan", { from: N, opt: { rank: 1, noShop: 1 } });
  add("lastDay", { e: "2027-01-07T23:59" }); add("gameDay", { ms: Date.parse("2026-12-22T20:59:59Z") }); add("gameDay", { ms: Date.parse("2026-12-22T21:00:00Z") });
  for (const n of JP.SOURCES) add("times", { s: n, from: N, to: N + 31 });
  for (const c of JP.CUR) add("perDay", { sources: S({}), cur: c });
  add("sources", { opt: { ranks: false, shops: false, extra_daily: "55.9" } });
  const inp = (o) => Object.assign({ start: N, done: true, have: { dia: 24690, sp: 17, ur: 4, mem: 33 }, sources: S({}), plan: { rank: 0 }, passes: [] }, o), pass = [{ per: 90, from: N, to: N + 21 }];
  add("walk", { inp: inp({ done: false }), until: N + 35 }); add("walk", { inp: inp({ passes: pass, plan: null }), until: N + 16 });
  add("stock", { inp: inp({}), until: N + 120 }); add("stock", { inp: inp({ sources: S({ dailies: false, extras: false }), plan: null }), until: N + 60 });
  for (const [t, p] of [["sp", 0], ["sp", 79], ["ur", 139], ["mem", 81]]) for (const n of [1, 60, 100, 200, 420]) add("odds", { t, p, n });
  for (const t of ["sp", "ur", "mem"]) for (const p of [0, 64, 98]) for (const k of [1, 3]) add("need", { t, p, k });
  add("chain", { t: "sp", p: 20, n: [75, 80, 200] });
  for (const [t, n, tix, dia] of [["sp", 12, 9, 299], ["sp", 12, 9, 300], ["ur", 620, 0, null], ["mem", 7, 2, 999], ["sp", 600, 30, null]]) add("pull", { t, n, tix, dia });
  const sp = JP.banners(I.rel, I.mem, N).filter((b) => b.t === "sp" && !b.sel).map((b) => b.k), P = (o, want) => add("pullPlan", { inp: inp(o), want });
  P({}, {}); P({ have: { dia: 90000, sp: 40, ur: 0, mem: 60 }, pity: { sp: 139 } }, { [sp[0]]: 1, [sp[1]]: 200 });
  P({ have: { dia: 9000, sp: 5, ur: 5, mem: 5 }, passes: pass, pity: { sp: 71 } }, { [sp[0]]: 69, [sp[1]]: 120 });
  add("pullPlan", { bans: U, inp: inp({ have: { dia: 120000, sp: 12, ur: 45, mem: 9 }, pity: { ur: 100, sp: 5 } }), want: { u1: 420, u2: 60, s1: 40, m1: 30 } });
  const open = JP.banners(I.rel, I.mem, N).find((b) => b.open);   // das UR-Auswahlbanner ohne Ende
  P({ have: { dia: 60000, sp: 5, ur: 25, mem: 5 }, pity: { ur: 41 } }, { [open.k]: 210, [sp[1]]: 60 });
  return out;
}
const bans = {};
function run(I, c) {
  const D = c.srv === "jp" ? JP : GL, evs = c.srv === "jp" ? I.evjp : I.ev, inp = c.inp && Object.assign({}, c.inp, { plan: c.inp.plan ? D.plan(evs, c.inp.start, c.inp.plan) : null });
  switch (c.f) {
    case "banners": return D.banners(I.rel, I.mem, c.now, c.opt);
    case "movePlan": { const w = Object.assign({}, c.want), s = Object.assign({}, c.sel), l = D.banners(Object.assign({}, I.rel, { gl: I.rel.gl.concat(c.more.gl || []) }), Object.assign({}, I.mem, { gl: I.mem.gl.concat(c.more.mem || []) }), c.now);
      return { moved: D.movePlan(l, w, s), want: w, sel: s, again: D.movePlan(l, w, s), est: l.filter((b) => b.est).map((b) => b.k) }; }
    case "plan": { const p = D.plan(evs, c.from, c.opt); return { day: p.day, iv: p.iv, until: p.until, predUntil: p.predUntil, rows: p.rows.map((r) => [r.key, r.k, r.a, r.b, r.cr, r.sum, r.on]) }; }
    case "lastDay": return D.lastDay(c.e, c.reg);
    case "gameDay": return D.gameDay(c.ms, c.reg);
    case "times": { const r = []; for (let d = c.from; d <= c.to; d++) r.push(D.times(c.s, d)); return r; }
    case "perDay": return D.perDay(c.sources, c.cur);
    case "sources": return D.sources(c.opt);
    case "walk": { const r = []; D.walk(inp, c.until, (d, st) => r.push([d, st.dia, st.sp, st.ur, st.mem, st.pass, st.ev.dia, st.ev.sp, st.ev.ur, st.ev.mem])); return r; }
    case "stock": return D.stock(inp, c.until);
    case "odds": { const o = D.odds(c.t, D.pityDist(c.t, c.p), c.n); return Object.assign({}, o, { dist: o.dist.map((x, i) => [i, x]).filter(([, x]) => x > 0).slice(0, 12) }); }
    case "need": return D.need(c.t, D.pityDist(c.t, c.p), c.k);
    case "chain": { let d = D.pityDist(c.t, c.p); return c.n.map((n) => { const o = D.odds(c.t, d, n), k = D.need(c.t, d, 2); d = o.dist; return [o.any, o.p, o.exp, o.sure, o.low, k]; }); }
    case "pull": return D.pull(c.t, c.n, c.tix, c.dia);
    case "pullPlan": { const b = c.bans || (bans[D.server] = bans[D.server] || D.banners(I.rel, I.mem, I.now)), p = D.pullPlan(inp, b, c.want);
      return { rows: p.rows.filter((r) => r.want || c.bans).map((r) => Object.assign({}, r, { dist: undefined })), max: p.rows.map((r) => r.max), total: p.total, end: p.end, ev: p.ev, pass: p.pass }; }
  }
  throw new Error("unbekannter Fall " + c.f);
}
const CONST = () => ({ SOURCES: D.SOURCES, GROUPS: D.GROUPS, REW: D.REW, CURVE: D.CURVE, COST: D.COST, PASS: D.PASS, PULL_MAX: D.PULL_MAX, CUR: D.CUR, jp: { SOURCES: JP.SOURCES, REW: JP.REW, CURVE: JP.CURVE, COST: JP.COST, PASS: JP.PASS, ITEM: JP.ITEM } });
const plain = (x) => JSON.parse(JSON.stringify(x === undefined ? null : x));

let n = 0; const ok = (what) => { n++; if (process.argv.includes("-v")) console.log("ok   " + what); };

// ---------------------------------------------------------------- Regeln mit festen Zahlen, unabhängig von der Datei
const near = (a, b, d) => assert(Math.abs(a - b) < (d || 1e-9), a + " statt " + b), zero = (t) => D.pityDist(t, 0);
assert.strictEqual(D.need("sp", zero("sp"), 1).sure, 140); assert.strictEqual(D.need("ur", zero("ur"), 1).sure, 140); assert.strictEqual(D.need("mem", zero("mem"), 1).sure, 100); ok("Garantie: 140 bei SP und UR, 100 bei Memories");
near(1 / D.need("mem", zero("mem"), 1).avg, 0.012492, 5e-7); ok("kombinierte Rate der Memories 1,2492 % (Tabelle recallgachaconf CompPool: 1,249 %)");
near(D.chance("sp", 90), 0.001); near(D.chance("sp", 91), 0.0042); near(D.chance("mem", 80), 0.002); near(D.chance("mem", 99), 0.534); assert.strictEqual(D.chance("mem", 100), 1); ok("Chancen je Zug wie im Regeltext des Spiels");
{ const a = D.odds("sp", zero("sp"), 199), b = D.odds("sp", zero("sp"), 200);
  assert.strictEqual(a.free, 0); assert.strictEqual(b.free, 1); assert.strictEqual(b.sure, 2); near(b.exp - 1, a.exp + b.dist[0]); near(b.dist[0], D.odds("sp", zero("sp"), 200).dist[0]);
  assert(Math.abs(b.dist.reduce((x, y) => x + y, 0) - 1) < 1e-9); assert(b.dist[60] > 0, "die Gratis-Kopie setzt die Pity nicht zurück"); ok("Zug 200: eine Kopie gratis, der Zähler läuft weiter"); }
{ const r = D.pull("sp", 12, 9, 150); assert.deepStrictEqual([r.made, r.fromTix, r.fromDia, r.tix], [12, 11, 1, 0]); ok("Tickets vor Diamanten, die zwei Tickets von Zug 10 gelten sofort"); }
{ const a = D.pull("sp", 5, 0, 749), b = D.pull("ur", 5, 0, 750), c = D.pull("mem", 5, 0, 500), d = D.pull("mem", 5, 0, 499); assert.deepStrictEqual([a.made, b.made, c.made, d.made], [4, 5, 5, 4]); ok("150 Diamanten je SP- und UR-Zug, 100 je Memory-Zug"); }
{ assert.deepStrictEqual([JP.need("sp", JP.pityDist("sp", 0), 1).sure, JP.need("ur", JP.pityDist("ur", 0), 1).sure, JP.need("mem", JP.pityDist("mem", 0), 1).sure], [140, 140, 100]);
  near(JP.chance("sp", 80), 0.001); near(JP.chance("sp", 81), 0.0032); near(JP.chance("ur", 139), 0.1308); near(JP.chance("mem", 81), 0.03);
  assert.deepStrictEqual([JP.pull("sp", 5, 0, 1499).made, JP.pull("ur", 5, 0, 1500).made, JP.pull("mem", 5, 0, 1000).made, JP.pull("mem", 5, 0, 999).made], [4, 5, 5, 4]);
  assert.deepStrictEqual([200, 400, 600].map((z) => JP.copies("ur", z)), [1, 2, 3]); assert.strictEqual(JP.copies("sp", 600), 1);
  assert(D.of("na") === D && D.of() === D && D.of("gl") === D && JP.of("gl") === D, "alles außer jp ist Global"); ok("Japan: 300 Diamanten je Zug, 200 je Memory, ab Zug 81 bessere Chancen, Gratis-Kopie der UR alle 200 Züge"); }
{ const b = (id, t, s, e, c, ja) => ({ id, t, s, e, c: [c], name: { ja } }), N = D.dn("2026-12-24"), K = "2026-11-20-sel179", S = "2027-01-08-5704";
  const jp = [b(142, 15, "2026-01-23T00:00", "", 1109, "ビギナーガチャ"), b(179, 15, "2026-11-20T12:00", "", 1201, "ウルトラウィッシュガチャ"), b(182, 13, "2026-12-11T12:00", "2026-12-24T23:59", 5605, "a"), b(186, 13, "2027-01-08T12:00", "2027-01-21T23:59", 5704, "b")];
  const B = JP.banners({ jp, chars: [] }, null, N), of = (l, now) => JP.banners({ jp: l, chars: [] }, null, now).map((x) => [x.k, x.e - now, !!x.open]);
  assert.deepStrictEqual(of(jp, N), [["2026-12-11-5605", 0, false], [S, 28, false], [K, 28, true]]);
  assert.deepStrictEqual(of(jp.slice(0, 2), N), [[K, 13, true]]); assert.deepStrictEqual(of(jp, D.dn("2026-11-18")).pop(), [K, 64, true]);
  const p = JP.pullPlan({ start: N, done: true, have: { dia: 3000 }, sources: [], plan: null }, B, { [K]: 10, [S]: 10 }).byKey;
  assert.deepStrictEqual([p[S].made, p[K].made, p[K].missDia], [10, 0, 3000]);
  const ur = [jp[1], b(190, 9, "2026-12-25T12:00", "2027-01-07T23:59", 1301, "c")], U = "2026-12-25-1301", q = JP.pullPlan({ start: N, done: true, have: { dia: 3000 }, sources: [], plan: null }, JP.banners({ jp: ur, chars: [] }, null, N), { [K]: 10, [U]: 10 }).byKey;
  assert.deepStrictEqual([q[U].made, q[K].made], [10, 2], "auch nach dem letzten befristeten UR-Banner, dessen zwei Tickets von Zug 10 bleiben ihm"); ok("Banner ohne Ende (Japans UR-Auswahl): läuft immer, kommt zuletzt dran; das Anfänger-Banner fehlt"); }
{ const o = D.odds("sp", D.pityDist("sp", 70), 70); assert.strictEqual(o.any, 1); assert.strictEqual(D.odds("sp", D.pityDist("sp", 70), 69).sure, 0); ok("Pity 70 + 70 Züge = sicher"); }
{ const inp = { start: D.dn("2026-12-24"), done: true, have: {}, sources: D.SOURCES, plan: null }, a = D.stock(inp, D.dn("2027-12-23"));   // ein Jahr ohne Events
  near(a.dia / 365, D.perDay(D.SOURCES), 6); near(a.mem / 365, D.perDay(D.SOURCES, "mem"), 0.1); ok("Tag für Tag gerechnet kommt dieselbe Einnahme heraus wie im Schnitt"); }
// Die Seite schiebt den Stand bei jedem Besuch auf heute: Wer jeden Tag vorbeischaut, muss auf dieselben Zahlen kommen wie jemand, der erst am Ende nachsieht
{ const from = D.dn("2026-12-24"), src = D.SOURCES, all = D.stock({ start: from, have: {}, sources: src, plan: null }, from + 59); let have = {};
  for (let d = from; d < from + 60; d++) { const s = D.stock({ start: d, have, sources: src, plan: null }, d); have = { dia: s.dia, sp: s.sp, ur: s.ur, mem: s.mem }; }
  assert.deepStrictEqual(have, { dia: all.dia, sp: all.sp, ur: all.ur, mem: all.mem }); ok("60 Tage: täglich weitergeschoben = am Stück gerechnet"); }
{ const ev = (s, e) => ({ k: "infinite", s: s + "T06:00", e: e + "T05:59", n: { en: "x" + s }, sec: [{ t: "stages", rows: [[["s", 1], [[9901, 8]]]] }] }), from = D.dn("2027-01-01"), src = D.SOURCES.filter((s) => s.n === "Other events");
  const p = D.plan([ev("2027-01-02", "2027-01-30"), ev("2027-05-02", "2027-05-30")], from, {}), s = D.stock({ start: from, have: {}, sources: src, plan: p }, D.dn("2027-06-30"));
  assert.deepStrictEqual([s.sp, s.mem], [4 * 5, 4 * 5 + 16]); ok("Pauschale „Other events“ zählt in den Monaten zwischen zwei Events weiter"); } // Februar, März, April, Juni

// ---------------------------------------------------------------- Vorsichtig (Schalter im Rechner), eigene Datei, Eingaben = "in" aus fixture.json
const CAREFUL = path.join(__dirname, "fixture-careful.json");
function carefulCases(I) {
  const out = [], N = I.now;
  for (const srv of ["gl", "jp"]) {
    const D = srv === "jp" ? JP : GL, add = (f, a) => out.push(Object.assign(srv === "jp" ? { f, srv } : { f }, a)), S = D.sources({ careful: true }), pl = { rank: 0, careful: true };
    add("sources", { opt: { careful: true } }); add("sources", { opt: { careful: true, ranks: false, shops: false, extra_daily: "55.9" } });
    for (const c of D.CUR) add("perDay", { sources: S, cur: c });
    add("plan", { from: N, opt: { careful: true } }); add("plan", { from: N, opt: pl });
    const inp = { start: N, done: true, have: { dia: 12345, sp: 17, ur: 4, mem: 33 }, sources: S, plan: pl, passes: [] };
    add("walk", { inp, until: N + 30 }); add("stock", { inp, until: N + 180 });
  }
  return out;
}
if (WRITE) {
  const I = JSON.parse(fs.readFileSync(FILE, "utf8")).in, list = carefulCases(I).map(plain).map((c) => Object.assign(c, { r: plain(run(I, c)) }));
  fs.writeFileSync(CAREFUL, `{"about":"Schalter Vorsichtig: gleiche Eingaben wie fixture.json (in), erzeugt mit node tools/dia/test.cjs --write",\n"cases":[\n${list.map((c) => JSON.stringify(c)).join(",\n")}\n]}\n`);
}
{ const I = JSON.parse(fs.readFileSync(FILE, "utf8")).in, C = JSON.parse(fs.readFileSync(CAREFUL, "utf8")).cases;
  C.forEach((c, i) => assert.deepStrictEqual(plain(run(I, c)), c.r, `Vorsichtig-Fall ${i} (${c.f}) rechnet anders als in fixture-careful.json`)); ok(`${C.length} Fälle „Vorsichtig“ wie in fixture-careful.json`); }

// ---------------------------------------------------------------- Datei
if (WRITE) {
  const old = fs.existsSync(FILE) && !process.argv.includes("--fresh") ? JSON.parse(fs.readFileSync(FILE, "utf8")) : null, I = old ? Object.assign({ evjp: plain(inputs()).evjp }, old.in) : plain(inputs());
  const list = cases(I).map(plain).map((c) => Object.assign(c, { r: plain(run(I, c)) }));
  const line = (x) => JSON.stringify(x);
  fs.writeFileSync(FILE, `{"about":"Beispiele für wiki/lib/diacore.js (Hub) und hfh_client_money.py (HFH Client), erzeugt mit node tools/dia/test.cjs --write",\n"in":${line(I)},\n"const":${line(CONST())},\n"cases":[\n${list.map(line).join(",\n")}\n]}\n`);
  console.log(`fixture.json: ${list.length} Fälle, ${Math.round(fs.statSync(FILE).size / 1024)} KB`);
}
const F = JSON.parse(fs.readFileSync(FILE, "utf8"));
assert(fs.statSync(FILE).size < 400 * 1024, "fixture.json ist über 400 KB");
assert.deepStrictEqual(plain(CONST()), F.const, "Regeln geändert: node tools/dia/test.cjs --write, Datei in den Client kopieren, hfh_client_money.py nachziehen"); ok("Regeln und Einnahmen wie in der Datei");
F.cases.forEach((c, i) => assert.deepStrictEqual(plain(run(F.in, c)), c.r, `Fall ${i} (${c.f}) rechnet anders als in fixture.json`));
assert(F.cases.filter((c) => c.f === "pullPlan").length >= 12); ok(`${F.cases.length} Fälle der Datei`);

// ---------------------------------------------------------------- Die Daten von heute passen zusammen
{ require(path.join(LIB, "release.js")); const M = require(path.join(LIB, "membanner.js")), R = global.HFH_REL, now = D.dn(M.made), B = D.banners(R, M, now);
  assert.strictEqual(new Set(B.map((b) => b.k)).size, B.length, "zwei Banner mit demselben Schlüssel");
  assert(B.some((b) => b.t === "mem" && !b.est), "kein festes Memory-Banner ab " + M.made);
  const none = B.filter((b) => b.est && b.t === "sp" && !B.some((x) => x.t === "mem" && x.c === b.c && x.s === b.s)).map((b) => b.c);
  // Eine ganz neue Karte aus Japan steht im Release-Plan, bevor jemand die Memory-Tabelle neu liest: melden, nicht scheitern
  assert(none.length < 5, "erwartete SP-Karten ohne ihr Memory: " + none);
  if (none.length) console.log((process.env.GITHUB_ACTIONS ? "::warning::" : "HINWEIS ") + "Memory fehlt für " + none + ": tools/dia/membanner.py mit neuen Tabellen laufen lassen"); else ok("zu jeder erwarteten SP-Karte steht ihr Memory am selben Tag"); }

console.log(`Rechenkern: ${n} Prüfungen grün, ${F.cases.length} Fälle`);
