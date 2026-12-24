/* HFH Calculator + Events: Rechnung der eigenen Seite /calculator/ (22.12.2026, Emder: Diamanten-Tabelle "HFH Public Calculator v5.10"
   als eigene Seite, nicht im Hub; Events und Banner sollen sich selbst aktualisieren).
   Seit 24.12.2026 rechnet sie mit demselben Kern wie der Diamanten-Rechner und Pull-Planer im Hub und im HFH Client
   (wiki/lib/diacore.js): Einnahmen, Events, Prognosen, Banner, Tickets und Chancen. Gleiche Eingaben geben überall gleiche Zahlen.
   Hier steht nur, was die Tabelle dazu braucht: ihre Zeilen, Kopien und Gutscheine, die Spekulation der Community (spec.js) und der
   Umstieg der Stände von vorher. Prüfung: node tools/dia/calc-test.cjs
   Läuft im Browser (window.HFHCalc, nach diacore.js laden) und in Node (module.exports) für Tests. */
(function (root) {
  "use strict";
  const C = root.HFHDiaCore || require("../wiki/lib/diacore.js"), { dn, iso } = C;
  const N = (x) => { const v = +x; return isFinite(v) ? v : 0; };
  const todayLocal = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };

  // ---------------------------------------------------------------- Einnahmen: vier Tabellen wie im Original, die Beträge aus dem Kern
  const TBL = { D: "dia", S: "sp", M: "mem", U: "ur" };
  const KIND = { streak2: "2v2", streak3: "3v3", sp: "SP ev", chain: "Chain", other: "Other ev" };
  const FREQ = { "20h": "20h", daily: "Daily", weekly: "Weekly", biweekly: "Biweekly", monthly: "Monthly" };
  const EXTRA = { D: ["daily", "weekly", "biweekly", "monthly"], S: ["weekly", "biweekly", "monthly"], M: ["weekly", "biweekly", "monthly"], U: ["weekly", "biweekly", "monthly"] };
  const ROWS = {}, ROW = {};
  for (const t in TBL) {
    const all = C.SOURCES.filter((s) => s[TBL[t]]).concat(EXTRA[t].map((f) => ({ n: "Extra", f })));
    ROWS[t] = Object.keys(FREQ).flatMap((f) => all.filter((s) => s.f === f)).map((s) => ({ id: t + "|" + s.n + (s.n === "Extra" ? " " + s.f : ""), src: s.n,
      f: FREQ[s.f] + (s.f === "monthly" && s.day > 1 ? ` (${s.day}th)` : ""), v: s[TBL[t]] || 0, k: KIND[s.ev] || "", s }));
    ROWS[t].forEach((r) => { ROW[r.id] = r; });
  }
  // Gespeichert wird nur, was jemand geändert hat: Bessere Richtwerte gelten für alle anderen sofort
  const amount = (st, r) => st.amt[r.id] === undefined ? r.v : N(st.amt[r.id]);
  const sources = (st) => Object.keys(TBL).flatMap((t) => ROWS[t].map((r) => ({ n: r.src, f: r.s.f, day: r.s.day, a: r.s.a, ev: r.s.ev, [TBL[t]]: amount(st, r) })));
  // Rang in SP-Events: Name der Stufe und ein Platz darin (0 = unterste Stufe, die jeder bekommt)
  const TIERS = [["Top 1", 1], ["Top 2", 2], ["Top 3", 3], ["Top 4 - 100", 100], ["Top 101 - 500", 500], ["Top 501 - 1,000", 1000], ["Top 1,001 - 5,000", 5000],
    ["Top 5,001 - 10,000", 10000], ["Top 10,001 - 25,000", 25000], ["Top 25,001 - 100,000", 100000], ["Below 100,000", 0]];
  const rankNo = (name) => (TIERS.find((t) => t[0] === name) || TIERS[TIERS.length - 1])[1];
  // Alle Events und Prognosen ab einem Tag, mit Gutschriften und den Tagen, an denen sie eine Pauschale ersetzen
  const plan = (st, ev, pred, from) => C.plan(((ev && ev.gl) || []).concat((pred && pred.gl) || []), from, { rank: rankNo(st.rank), pred: !!st.evPred });

  // ---------------------------------------------------------------- Kurzname wie in der Community-Tabelle ("Shirabu B", "Kita FW")
  const ABBR = { "sakura": "S", "blazing beach": "B", "fireworks festival": "FW", "school festival": "SF", "winter break": "WB", "winter sports": "WS", "term-end": "TE",
    "jazz": "Jazz", "after-school": "AS", "cleanup": "C", "school flag": "Flag", "halloween": "HW", "sports festival": "Sport" };
  const NICK = { sawamura: "Daichi", kozume: "Kenma", haiba: "Lev", tsukishima: "Tsuki", nishinoya: "Noya", ojiro: "Aran", nakashima: "Takeru" };
  const cap = (w) => NICK[w.toLowerCase()] || w.charAt(0) + w.slice(1).toLowerCase();
  function shortName(full) {
    const m = String(full || "").match(/^(.*?)\s*\(([^)]*)\)\s*$/), base = (m ? m[1] : full || "").trim().split(/\s+/), v = m ? m[2].toLowerCase() : "";
    let nm = base.length > 1 ? base[base.length - 1] : base[0] || "";
    if (/^MIYA$/i.test(nm) && base.length > 1) nm = base[0];
    const ab = v ? (ABBR[v] || m[2]) : "";
    return (cap(nm) + (ab ? " " + ab : "")).trim();
  }

  // ---------------------------------------------------------------- Zeilen der Banner-Tabelle
  /* [{id, n, r: "SP" | "UR" | "MEM", s, last, st, ban: {sp, ur, mem}}], nach dem letzten Tag sortiert. ban = Schlüssel der Banner im Kern: SP oder UR
     mit dem Memory-Banner derselben Karte in einer Zeile. st: "conf" fester Termin, "est" aus Japan geschätzt (wie im Pull-Planer), "spec" Spekulation der
     Community. Davon zählt nur, was nach dem letzten festen Banner liegt und nicht dasselbe Banner wie eine andere Zeile ist (gleiche Karte, höchstens
     45 Tage entfernt): vor allem Wiederholungen. d: {rel, mem, spec, name(id)}, from = ab diesem Tag. */
  function banners(d, from, today) {
    const now = Math.max(from, today), core = C.banners(d.rel, d.mem, from, { est: false }), est = C.banners(d.rel, d.mem, now, {}).filter((b) => b.est);
    const rows = [], nm = (id) => shortName(d.name(id));
    for (const b of core.concat(est)) if (b.t !== "mem") {
      rows.push({ id: b.k, n: b.sel ? (b.t === "ur" ? "UR" : "SP") + " Select" : nm(b.c) || "Banner", r: b.t.toUpperCase(), s: b.s, last: b.e, st: b.est ? "est" : "conf", c: b.c, ban: { [b.t]: b.k } });
    }
    for (const b of core.concat(est)) if (b.t === "mem") {
      const r = b.c && rows.find((x) => x.c === b.c && x.last === b.e && !x.ban.mem);
      if (r) r.ban.mem = b.k; else rows.push({ id: b.k, n: b.sel ? "Memory Select" : "Memory " + nm(b.c), r: "MEM", s: b.s, last: b.e, st: b.est ? "est" : "conf", c: b.c, ban: { mem: b.k } });
    }
    const fix = Math.max(now - 1, ...core.filter((b) => b.t !== "mem" && !b.sel).map((b) => b.e)), known = rows.slice();
    for (const s of d.spec || []) { const l = dn(s.e); if (l > fix && !known.some((r) => r.n === s.n && Math.abs(r.last - l) <= 45)) rows.push({ id: `spec-${s.n}-${s.e}`, n: s.n, r: s.r, s: l - 13, last: l, st: "spec", ban: {} }); }
    const ORD = { SP: 0, UR: 1, MEM: 2 };
    rows.sort((a, b) => a.last - b.last || ORD[a.r] - ORD[b.r] || a.s - b.s || (a.id < b.id ? -1 : 1)); rows.core = core.concat(est);
    return rows;
  }
  // Schlüssel der Züge in st.want. In jeder Zeile gehen alle drei Arten, wie in der Tabelle, auch wenn der Kern dort kein Banner dieser Art kennt
  const wantKey = (b, t) => b.ban[t] || b.id + ":" + t;
  // Ohne Prognosen bleiben nur feste Termine und Zeilen, für die schon etwas geplant ist (wie im Pull-Planer)
  const visible = (st, rows) => rows.filter((b) => b.st === "conf" || st.est || ["sp", "ur", "mem"].some((t) => st.want[wantKey(b, t)] > 0));

  // ---------------------------------------------------------------- Gespeicherter Stand
  function defaults() {
    return { v: 2, lu: "", done: true, dia: 0, ur: 0, urPity: 140, banana: 0, sp: 0, spPity: 140, coffee: 0, mem: 0, memPity: 100, rate: 120, evOn: true, evPred: true, est: true,
      rank: "Below 100,000", showDone: false, current: 0, gems: 0, extra: 0, prem: 0, reg: 0, amt: {}, want: {}, own: {}, milk: {}, sel: {} };
  }
  // Richtwerte der Fassung vom 22.12.2026 (Name|Takt: Betrag): Was davon abweicht, hat jemand geändert. "=" gleiche Zeile im Kern, sonst zählt der Unterschied als "Extra"
  const OLD = {
    D: "Exercise|20h=Exercising:75,Peak Daily Rankings|Daily=:30,Training Program|Daily=:85,Daily Comfort Pack|Daily=:10,Quiz|Daily=:10,Peak Daily Challenge|Daily=:15,Daily Mission|Daily=:60,Extra|Daily:0,Specialty Trial|Weekly=:520,Club Bonus|Weekly=:50,Garden Order Goals|Weekly=:50,Triple Clash|Weekly=:60,Instagram|Weekly=:88,Weekly Mission|Weekly=:100,Weekend Bonus|Weekly=:120,Casual Games|Weekly=:150,Extra|Weekly:0,Match Streak 2v2|Biweekly=:960,Match Streak 3v3|Biweekly=:720,Check-in Bonus|Biweekly=:50,Character Event|Biweekly=:775,Extra|Biweekly:0,Triple Clash Final Rank|Monthly=:100,Triple Clash Rank Up|Monthly=:280,Peak Season Rank|Monthly=:350,Maintenance|Monthly=:300,Extra|Monthly:0",
    S: "Character Event Check in|Biweekly:5,Character Event Store|Biweekly:5,Bonus Training Store|Biweekly=Bonus Training shop:3,Extra|Biweekly:1,Non Character Events|Monthly=Other events:5,Challenge Store|Monthly=Triple Clash shop:5,Extra|Monthly:0",
    M: "Specialty Trial|Weekly=:5,Garden Order Goals|Weekly=:1,Weekly Mission|Weekly=:1,Triple Clash|Weekly=:1,Extra|Weekly:0,Character Event Shop|Biweekly=Character Event:5,Charc Event Final Rank|Biweekly:2,Character Chain Pack|Biweekly=Chain Pack (free steps):1,Check-in Bonus|Biweekly=:1,Extra|Biweekly:0,Peak Rank Up|Monthly=:12,Triple Clash Rank Up|Monthly=:7,Triple Clash Final Rank|Monthly=:3,Match Streak|Monthly=Match Streak shop:5,Challenge Store|Monthly=Triple Clash shop:5,Non Character Events|Monthly=Other events:5,Extra|Monthly:0",
    U: "Bonus Training|Biweekly=Bonus Training shop:1,Challenge Store|Monthly=Triple Clash shop:5"
  };
  function oldAmounts(s, amt) {
    for (const t in OLD) {
      const was = {}; for (const x of OLD[t].split(",")) { const [, src, f, same, to, v] = x.match(/^(.*?)\|(\w+)(=?)(.*):(\d+)$/); was[src + "|" + f] = { v: +v, id: same ? t + "|" + (to || src) : "" }; }
      for (const r of Array.isArray(s[t]) ? s[t] : []) {
        const f = String((r && r.f) || "").split(" ")[0], o = was[(r && r.src) + "|" + f], v = N(r && r.v); if (!o || v === o.v) continue;
        if (o.id && ROW[o.id]) amt[o.id] = v; else { const x = `${t}|Extra ${f.toLowerCase()}`; if (ROW[x]) amt[x] = N(amt[x]) + v - o.v; }
      }
    }
  }
  // Aus dem Browser oder einer Sicherung: nur bekannte Felder, nur Zahlen. Alte Fassung: die Züge liegen in `old`, bis die Banner da sind (settle)
  function load(s) {
    const st = defaults(); if (!s || typeof s !== "object") return st;
    for (const k in st) {
      if (k === "v" || s[k] === undefined || s[k] === null) continue;
      if (typeof st[k] === "boolean") st[k] = !!s[k];
      else if (typeof st[k] === "number") st[k] = Math.max(-1e9, Math.min(1e9, N(s[k])));
      else if (k === "lu") st.lu = /^\d{4}-\d\d-\d\d$/.test(s.lu) ? s.lu : "";
      else if (k === "rank") st.rank = TIERS.some((t) => t[0] === s.rank) ? s.rank : st.rank;
      else if (typeof s[k] === "object") for (const x of Object.keys(s[k]).slice(0, 2000)) { if (x === "__proto__") continue; if (k === "amt" ? ROW[x] : x.length < 80) st[k][x] = N(s[k][x]); }
    }
    if (s.v !== 2) { if (N(s.expMem) > 0) st.memPity = Math.min(100, N(s.expMem)); oldAmounts(s, st.amt); if (s.pulls && typeof s.pulls === "object") st.old = s.pulls; }
    else if (s.old && typeof s.old === "object") st.old = s.old;
    return st;
  }
  /* Sobald die Banner da sind: Züge der alten Fassung ("Suna FW#1") zu ihrer Zeile bringen, Pläne von einer Prognose oder Spekulation auf den festen
     Termin umziehen lassen (movePlan im Kern). Was keine Zeile findet, bleibt in st.old liegen. */
  function settle(st, rows) {
    if (st.old) {
      const left = {};
      for (const k of Object.keys(st.old)) {
        const m = k.match(/^(.*)#(\d+)$/), P = st.old[k] || {}, n = m ? m[1].split(" + ")[0] : "", b = m && (rows.filter((r) => r.n === n)[+m[2] - 1] || (n === "UR banner" ? rows.filter((r) => r.r === "UR")[+m[2] - 1] : null));
        if (!b) { left[k] = P; continue; }
        for (const t of ["ur", "sp", "mem"]) if (N(P[t]) > 0 && !(st.want[wantKey(b, t)] > 0)) st.want[wantKey(b, t)] = N(P[t]);
        if (P.milk) st.milk[b.id] = 1; if (P.owned !== undefined && P.owned !== "") st.own[b.id] = N(P.owned);
      }
      if (Object.keys(left).length) st.old = left; else delete st.old;
    }
    for (const m of [st.want, st.own, st.milk]) C.movePlan(rows.core || [], m, st.sel);
    // Aus der Spekulation "spec-Suna FW-2027-02-02" wurde eine Zeile des Kerns: die mit demselben Namen, die am nächsten liegt
    const gone = new Set(Object.keys(st.want).concat(Object.keys(st.own), Object.keys(st.milk)).map((k) => (k.match(/^spec-.*-\d{4}-\d\d-\d\d/) || [""])[0]).filter((id) => id && !rows.some((r) => r.id === id)));
    for (const id of gone) {
      const n = id.slice(5, -11), e = dn(id.slice(-10)), b = rows.filter((r) => r.n === n && r.st !== "spec" && Math.abs(r.last - e) <= 45).sort((x, y) => Math.abs(x.last - e) - Math.abs(y.last - e))[0]; if (!b) continue;
      move(st.own, id, b.id); move(st.milk, id, b.id); for (const t of ["sp", "ur", "mem"]) move(st.want, id + ":" + t, wantKey(b, t));
    }
    for (const b of rows) for (const t in b.ban) move(st.want, b.id + ":" + t, b.ban[t]);
    return st;
  }
  const move = (m, a, k) => { if (a === k || m[a] === undefined) return; if (!(m[k] > 0)) m[k] = m[a]; delete m[a]; };

  // ---------------------------------------------------------------- Rechnung
  // Eingaben für den Kern. Star Gems: je 60 Stück 20 Diamanten dazu. Pässe: Tage, die noch laufen, 999 = immer
  function input(st, pl, today) {
    const start = st.lu ? dn(st.lu) : today, from = start + (st.done ? 1 : 0), gems = N(st.gems), days = (n) => n >= 999 ? 1e9 : from + n - 1;
    return { start, done: !!st.done, plan: st.evOn ? pl : null, sources: sources(st),
      have: { dia: N(st.dia) + N(st.current) + gems + Math.floor(gems / 60) * 20 + N(st.extra), sp: N(st.sp), ur: N(st.ur), mem: N(st.mem) },
      passes: [["prem", 100], ["reg", 90]].filter(([k]) => N(st[k]) > 0).map(([k, per]) => ({ per, from, to: days(N(st[k])) })),
      pity: { sp: 140 - N(st.spPity), ur: 140 - N(st.urPity), mem: 100 - N(st.memPity) } };
  }
  /* Eine Zeile je Banner. Diamanten, Tickets, Kosten, Rest und Chance kommen aus dem Kern (pullPlan). Die Kopien zählt die Tabelle wie bisher:
     mit der Zugzahl, nach der der Spieler eine Karte erwartet (rate), dazu Gratis-Kopien, Milch und Kopien aus früheren Zeilen. */
  function compute(st, rows, pl, today) {
    const inp = input(st, pl, today), PR = Math.max(1, N(st.rate) || 120), live = rows.filter((b) => b.last >= inp.start), T = ["sp", "ur", "mem"], list = [];
    for (const b of live) for (const t of T) list.push({ k: wantKey(b, t), t, s: b.s, e: b.last });
    const P = C.pullPlan(inp, list, st.want), bal = {}, copies = {}, out = [];
    if (live.length) C.walk(inp, live[live.length - 1].last, (d, s) => { bal[d] = s.dia; });
    const wrap = (x) => ((x - 1) % PR + PR) % PR + 1, left = { sp: wrap(N(st.spPity) - 140 + PR), ur: wrap(N(st.urPity) - 140 + PR) };
    let spent = 0, banana = N(st.banana), coffee = N(st.coffee), drunk = 0;
    for (const b of rows) {
      const done = b.last < inp.start, r = { b, done }; if (done) { if (st.showDone) out.push(r); continue; }
      const x = {}; for (const t of T) x[t] = P.byKey[wantKey(b, t)]; r.x = x;
      const main = b.r === "MEM" ? "mem" : b.r.toLowerCase(), miss = x.sp.missDia + x.ur.missDia + x.mem.missDia;
      r.dia = Math.max(0, bal[b.last] - spent); r.cost = x.sp.dia + x.ur.dia + x.mem.dia; spent += r.cost; r.left = miss ? -miss : Math.max(0, bal[b.last] - spent); r.miss = miss;
      r.pity = { sp: left.sp, ur: left.ur, mem: x.mem.guar }; r.any = x[main].made ? x[main].any : null;
      banana += x.ur.rew.vb || 0; coffee += (x.sp.rew.cv || 0) - drunk; r.banana = banana; r.coffee = coffee; r.milks = Math.floor(coffee / 20);
      const milk = !!st.milk[b.id]; drunk = milk ? r.milks * 20 : 0; r.milk = milk;
      if (b.r !== "MEM") {
        const typed = st.own[b.id] !== undefined, before = b.c || b.st === "spec" ? copies[b.n] : undefined; r.own = typed ? N(st.own[b.id]) : before; r.auto = !typed && before !== undefined;
        const got = Math.floor((x[main].made + PR - left[main]) / PR) + C.copies(main, x[main].made) + (milk ? r.milks : 0); r.total = Math.min(11, got + N(r.own)); copies[b.n] = r.total;
      }
      for (const t of ["sp", "ur"]) left[t] = wrap(left[t] - x[t].made);
      out.push(r);
    }
    return { start: inp.start, rows: out, plan: pl, end: P.end };
  }

  const api = { dn, iso, TBL, ROWS, TIERS, EVK: Object.values(KIND), KIND, amount, sources, plan, banners, visible, wantKey, shortName, defaults, load, settle, input, compute, todayLocal };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.HFHCalc = api;
})(typeof window !== "undefined" ? window : globalThis);
