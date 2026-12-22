/* HFH Calculator + Events: Rechenkern der eigenen Seite /calculator/ (22.12.2026, Emder: Diamanten-Tabelle
   "HFH Public Calculator v5.10" als eigene Seite, nicht im Hub; Events und Banner sollen sich selbst aktualisieren).
   Rechnet wie die Excel-Fassung "HFH Calculator + Events.xlsx" (gleiche Formeln, geprüft gegen LibreOffice).
   Läuft im Browser (window.HFHCalc) und in Node (module.exports) für Tests. */
(function (root) {
  "use strict";
  // ---------- Datum als Tageszahl (UTC, ohne Sommerzeit-Sprünge)
  const dn = (iso) => { const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
  const ym = (n) => { const d = new Date(n * 864e5); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
  const wd = (n) => ((n + 3) % 7 + 7) % 7; // Montag = 0 (wie WEEKDAY(x;3))
  const weeks = (a, b) => Math.max(0, ((b - wd(b)) - (a - wd(a))) / 7); // Montage dazwischen
  const months = (a, b, sh) => Math.max(0, ym(b - (sh || 0)) - ym(a - (sh || 0)));
  const todayLocal = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };

  // ---------- Gratis-Belohnungen eines Events (Port von wiki/lib/diaev.js credits, dazu Memory-Tickets 9901)
  const DIA = 108, SPT = 318, URT = 240, MEM = 9901;
  const FREE = new Set(["signFree", "signFest", "stars", "stages", "rank", "chain"]);
  function credits(e) {
    const out = [], s = dn(e.s), end = dn(e.e || e.s);
    if (!e.s || String(e.e || "").slice(0, 4) >= "2040") return out;
    const D = Math.max(1, end - s + 1), last = s + D - 1;
    const add = (d, items, why) => { const c = { d: Math.min(d, last), dia: 0, sp: 0, ur: 0, mem: 0, why };
      for (const [id, n] of items || []) { if (id === DIA) c.dia += n; else if (id === SPT) c.sp += n; else if (id === URT) c.ur += n; else if (id === MEM) c.mem += n; }
      if (c.dia || c.sp || c.ur || c.mem) out.push(c); };
    for (const sec of e.sec || []) {
      if (!FREE.has(sec.t)) continue;
      const rows = sec.rows || [];
      if (sec.t === "signFree" || sec.t === "signFest") rows.forEach(([l, it]) => add(s + Math.max(0, (+l[1] || 1) - 1), it, "check-in"));
      else if (sec.t === "stars") rows.forEach(([, it], i) => add(s + Math.round((i + 1) / rows.length * (D - 1)), it, "stars"));
      else if (sec.t === "stages") rows.forEach(([, it]) => add(last, it, "stages"));
      else if (sec.t === "rank") { if (e.k === "sp") out.push({ d: last, dia: 0, sp: 0, ur: 0, mem: 0, why: "rank", rank: true }); }
      else if (sec.t === "chain") { for (const [l, it] of rows) { if (l[1] != null && l[1] !== 0) break; add(s, it, "chain (free)"); } }
    }
    if (e.k === "sp") add(s + 1, [[SPT, 5]], "event shop");
    return out;
  }
  // Rang in SP-Events (Global-Tabelle, bei allen SP-Events gleich)
  const TIERS = [["Top 1", 250, 5, 10], ["Top 2", 250, 4, 8], ["Top 3", 250, 3, 6], ["Top 4 - 100", 250, 2, 5], ["Top 101 - 500", 250, 1, 4], ["Top 501 - 1,000", 250, 1, 3],
    ["Top 1,001 - 5,000", 200, 1, 2], ["Top 5,001 - 10,000", 150, 0, 2], ["Top 10,001 - 25,000", 100, 0, 1], ["Top 25,001 - 100,000", 50, 0, 1], ["Below 100,000", 50, 0, 0]];
  const kindOf = (e) => e.k === "streak" ? (e.sub === 2 ? "2v2" : e.sub === 3 ? "3v3" : "Other ev") : e.k === "sp" ? "SP ev" : "Other ev";

  // ---------- Kurzname wie in der Community-Tabelle ("Shirabu B", "Kita FW")
  const ABBR = { "sakura": "S", "blazing beach": "B", "fireworks festival": "FW", "school festival": "SF", "winter break": "WB", "winter sports": "WS", "term-end": "TE",
    "jazz": "Jazz", "after-school": "AS", "cleanup": "C", "school flag": "Flag", "halloween": "HW", "sports festival": "Sport" };
  const cap = (w) => w.charAt(0) + w.slice(1).toLowerCase();
  function shortName(full) {
    const m = String(full || "").match(/^(.*?)\s*\(([^)]*)\)\s*$/), base = (m ? m[1] : full || "").trim().split(/\s+/), v = m ? m[2].toLowerCase() : "";
    let nm = base.length > 1 ? base[base.length - 1] : base[0] || "";
    if (/^MIYA$/i.test(nm) && base.length > 1) nm = base[0];
    const ab = v ? (ABBR[v] || m[2]) : "";
    return (cap(nm) + (ab ? " " + ab : "")).trim();
  }

  // ---------- Events (Global) aus HFH_EVENTS + eigene Prognose alle 14 Tage für 2v2 / 3v3 / SP-Event
  function events(list, charName, opt) {
    opt = opt || {};
    const from = opt.from || 0, predTo = opt.predTo || from + 700, seen = new Set(), rows = [], evs = [], last = {};
    let id = 0;
    const name = (e, k) => k === "2v2" ? "Match Streak 2v2" : k === "3v3" ? "Match Streak 3v3" : k === "SP ev" ? "Character Event" + (e.char && charName(e.char) ? ": " + shortName(charName(e.char)) : "") : ((e.n && (e.n.en || e.n.de)) || e.k);
    for (const e of list || []) {
      const j = JSON.stringify(e); if (seen.has(j)) continue; seen.add(j);
      if (e.k === "expire" || e.k === "banner" || !e.sec) continue;
      const end = dn(e.e || e.s); if (end < from || String(e.e || "").slice(0, 4) >= "2040") continue;
      const cr = credits(e); if (!cr.length) continue;
      const k = kindOf(e), ev = { id: ++id, start: dn(e.s), end, name: name(e, k), kind: k, pred: false };
      evs.push(ev); cr.forEach((c) => rows.push(Object.assign({ id: ev.id, kind: k, pred: false }, c)));
      if (k !== "Other ev" && (!last[k] || dn(e.s) > dn(last[k].e.s))) last[k] = { e, cr };
    }
    for (const k of Object.keys(last)) {
      const { e, cr } = last[k], s0 = dn(e.s), dur = dn(e.e) - s0;
      for (let s = s0 + 14; s <= predTo; s += 14) {
        const ev = { id: ++id, start: s, end: s + dur, name: k === "SP ev" ? "Character Event" : name(e, k), kind: k, pred: true };
        evs.push(ev); cr.forEach((c) => rows.push(Object.assign({}, c, { id: ev.id, kind: k, pred: true, d: c.d + (s - s0) })));
      }
    }
    rows.sort((a, b) => a.d - b.d || a.id - b.id); evs.sort((a, b) => a.start - b.start || a.id - b.id);
    return { rows: rows.filter((r) => r.d >= from), evs };
  }

  // ---------- Banner: bestätigte aus dem Release-Plan, danach die Spekulationen der Community-Tabelle
  function banners(rel, charName, spec, from) {
    const out = [];
    let lastConf = 0;
    for (const b of (rel && rel.gl) || []) {
      if (b.kind !== "SP" && b.kind !== "UR") continue;
      const e = String(b.e || b.s), lastDay = dn(e) - (/T0[0-6]:/.test(e) ? 1 : 0);
      if (lastDay > lastConf) lastConf = lastDay;
      if (lastDay < from) continue;
      const nm = b.kind === "UR" && (b.c || []).length > 2 ? "UR banner" : (b.c || []).map((c) => shortName(charName(c))).filter(Boolean).join(" + ") || ((b.name && b.name.en) || "Banner");
      out.push({ n: nm, r: b.kind, last: lastDay, st: "conf" });
    }
    for (const s of spec || []) { const l = dn(s.e); if (l > lastConf && l >= from) out.push({ n: s.n, r: s.r, last: l, st: s.st === "mid" ? "mid" : "spec" }); }
    out.sort((a, b) => a.last - b.last);
    const cnt = {}; out.forEach((b) => { cnt[b.n] = (cnt[b.n] || 0) + 1; b.key = b.n + "#" + cnt[b.n]; });
    return out;
  }

  // ---------- Standardwerte wie im Original v5.10
  const FREQS = ["20h", "Daily", "Weekly", "Biweekly", "Monthly", "Monthly (7th)", "Monthly (15th)"];
  const R = (src, f, v, k) => ({ src, f, v, k: k || "" });
  function defaults() {
    return {
      lu: "", dia: 0, ur: 0, urPity: 140, banana: 0, sp: 0, spPity: 140, coffee: 0, mem: 0, expMem: 100, rate: 120,
      evOn: true, evPred: true, rank: "Below 100,000", showDone: false,
      current: 0, gems: 0, extra: 0, prem: 0, reg: 0,
      D: [R("Exercise", "20h", 75), R("Peak Daily Rankings", "Daily", 30), R("Training Program", "Daily", 85), R("Daily Comfort Pack", "Daily", 10), R("Quiz", "Daily", 10),
        R("Peak Daily Challenge", "Daily", 15), R("Daily Mission", "Daily", 60), R("Extra", "Daily", 0), R("Specialty Trial", "Weekly", 520), R("Club Bonus", "Weekly", 50),
        R("Garden Order Goals", "Weekly", 50), R("Triple Clash", "Weekly", 60), R("Instagram", "Weekly", 88), R("Weekly Mission", "Weekly", 100), R("Weekend Bonus", "Weekly", 120),
        R("Casual Games", "Weekly", 150), R("Extra", "Weekly", 0), R("Match Streak 2v2", "Biweekly", 960, "2v2"), R("Match Streak 3v3", "Biweekly", 720, "3v3"),
        R("Check-in Bonus", "Biweekly", 50), R("Character Event", "Biweekly", 775, "SP ev"), R("Extra", "Biweekly", 0), R("Triple Clash Final Rank", "Monthly", 100),
        R("Triple Clash Rank Up", "Monthly", 280), R("Peak Season Rank", "Monthly", 350), R("Maintenance", "Monthly", 300), R("Extra", "Monthly", 0)],
      S: [R("Character Event Check in", "Biweekly", 5, "SP ev"), R("Character Event Store", "Biweekly", 5, "SP ev"), R("Bonus Training Store", "Biweekly", 3), R("Extra", "Biweekly", 1),
        R("Non Character Events", "Monthly (7th)", 5, "Other ev"), R("Challenge Store", "Monthly (7th)", 5), R("Extra", "Monthly (7th)", 0)],
      M: [R("Specialty Trial", "Weekly", 5), R("Garden Order Goals", "Weekly", 1), R("Weekly Mission", "Weekly", 1), R("Triple Clash", "Weekly", 1), R("Extra", "Weekly", 0),
        R("Character Event Shop", "Biweekly", 5), R("Charc Event Final Rank", "Biweekly", 2, "SP ev"), R("Character Chain Pack", "Biweekly", 1, "Other ev"), R("Check-in Bonus", "Biweekly", 1),
        R("Extra", "Biweekly", 0), R("Peak Rank Up", "Monthly (15th)", 12), R("Triple Clash Rank Up", "Monthly (15th)", 7), R("Triple Clash Final Rank", "Monthly", 3), R("Match Streak", "Monthly", 5),
        R("Challenge Store", "Monthly", 5), R("Non Character Events", "Monthly", 5, "Other ev"), R("Extra", "Monthly", 0)],
      U: [R("Bonus Training", "Biweekly", 1), R("Challenge Store", "Monthly (7th)", 5)],
      pulls: {}
    };
  }
  const EVK = ["2v2", "3v3", "SP ev", "Other ev"];
  const N = (x) => { const v = +x; return isFinite(v) ? v : 0; };

  // ---------- Rechnung (Spalten wie in der Tabelle)
  function compute(st, bl, ev, today) {
    const LU = st.lu ? dn(st.lu) : (today == null ? todayLocal() : today), PR = N(st.rate) || 120;
    const tier = TIERS.find((t) => t[0] === st.rank) || TIERS[TIERS.length - 1];
    const used = (r) => st.evOn && (!r.pred || st.evPred);
    const er = ev.rows.map((r) => r.rank ? Object.assign({}, r, { dia: tier[1], sp: tier[2], mem: tier[3] }) : r);
    // letzter gezählter Event-Tag je Art -> ab da zählen die Pauschalen wieder
    const start = {}; EVK.forEach((k) => { let hz = 0; er.forEach((r) => { if (r.kind === k && used(r) && r.d > hz) hz = r.d; }); start[k] = st.evOn ? Math.max(LU, hz) : LU; });
    const rate = (tbl, f, k) => (st[tbl] || []).reduce((a, x) => a + ((x.f === f && (x.k || "") === k) ? N(x.v) : 0), 0);
    const cum = (dd) => {
      const days = dd - LU, c = { "20h": Math.floor(days * 6 / 5), "Daily": days, "Weekly": weeks(LU, dd), "Biweekly": Math.floor(weeks(LU, dd) / 2),
        "Monthly": months(LU, dd), "Monthly (7th)": months(LU, dd, 6), "Monthly (15th)": months(LU, dd, 14) };
      const out = {};
      for (const [x, tbl] of [["dia", "D"], ["sp", "S"], ["ur", "U"], ["mem", "M"]]) {
        let v = 0; FREQS.forEach((f) => { v += c[f] * rate(tbl, f, ""); });
        EVK.forEach((k) => { const s = start[k]; v += Math.floor(weeks(s, dd) / 2) * rate(tbl, "Biweekly", k) + months(s, dd) * rate(tbl, "Monthly", k) + months(s, dd, 6) * rate(tbl, "Monthly (7th)", k); });
        er.forEach((r) => { if (used(r) && r.d > LU && r.d <= dd) v += r[x]; });
        out[x] = v;
      }
      out.pass = (N(st.prem) === 999 ? days : Math.min(days, N(st.prem))) * 100 + (N(st.reg) === 999 ? days : Math.min(days, N(st.reg))) * 90;
      return out;
    };
    const gems = N(st.gems), extra = N(st.current) + (Math.floor(gems / 60) * 80 + gems - Math.floor(gems / 60) * 60) + N(st.extra);
    const rows = []; let p = null, spent = 0, memBack = 0, memUsed = 0; const copies = {};
    for (const b of bl) {
      const done = b.last < LU; if (done && !st.showDone) continue;
      const P = st.pulls[b.key] || {}, Le = done ? 0 : N(P.ur), Pe = done ? 0 : N(P.sp), We = done ? 0 : N(P.mem), milk = !done && !!P.milk;
      const dd = Math.max(b.last, LU), c = cum(dd), r = { b, done, dd, c, L: Le, P: Pe, W: We, S: milk };
      r.I = N(st.dia) + extra + c.dia + c.pass - spent;
      r.J = p ? p.Z + c.ur - p.c.ur : N(st.ur) + c.ur;
      const fp = (x) => x > 0 ? x : ((x - 1) % PR + PR) % PR + 1;
      r.K = p ? fp(p.K - p.L) : N(st.urPity) - 140 + PR;
      r.M = (p ? p.M : N(st.banana)) + (Le >= 360 ? 10 : Le >= 160 ? 5 : 0);
      r.N = p ? p.AB + c.sp - p.c.sp : N(st.sp) + c.sp;
      r.O = p ? fp(p.O - p.P) : N(st.spPity) - 140 + PR;
      r.Q = (p ? p.Q : N(st.coffee)) + (Pe >= 360 ? 20 : Pe >= 320 ? 15 : Pe >= 280 ? 10 : Pe >= 240 ? 7 : Pe >= 160 ? 5 : 0) - (p && p.S ? p.R * 20 : 0);
      r.R = Math.floor(r.Q / 20);
      const own = P.owned !== undefined && P.owned !== "" ? N(P.owned) : (copies[b.n] !== undefined ? copies[b.n] : null);
      r.T = own; r.Tauto = !(P.owned !== undefined && P.owned !== "") && copies[b.n] !== undefined;
      const got = b.r === "UR" ? Math.floor((Le + (PR - r.K)) / PR) + (Le >= 200 ? 1 : 0) + (Le >= 400 ? 1 : 0)
        : Math.floor((Pe + (PR - r.O)) / PR) + (Pe >= 200 ? 1 : 0) + (milk ? r.R : 0);
      r.U = Math.min(11, got + N(own)); copies[b.n] = r.U;
      memBack += (Le >= 280 ? 20 : Le >= 220 ? 15 : Le >= 80 ? 10 : Le >= 20 ? 5 : 0) + (Pe >= 80 ? 15 : Pe >= 20 ? 5 : 0);
      r.V = N(st.mem) + c.mem + memBack - memUsed;
      const J = r.J, L = Le, Nn = r.N, Pp = Pe;
      r.Z = J > L ? J - L + (L >= 250 ? 14 : L >= 210 ? 9 : L >= 50 ? 7 : L >= 10 ? 2 : 0) : (L >= 255 ? 0 : L >= 250 ? 255 - L : L >= 212 ? 0 : L >= 210 ? 212 - L : L >= 55 ? 0 : L >= 50 ? 55 - L : L >= 12 ? 0 : L >= 10 ? 12 - L : 0);
      r.AA = L <= 10 ? (J > L ? 0 : L - J) : L <= 12 ? (J > L ? 0 : 10 - J) : L < 50 ? (J + 2 > L ? 0 : L - J - 2) : L <= 55 ? (J > L ? 0 : 50 - J - 2) : L < 210 ? (J + 7 > L ? 0 : L - J - 7)
        : L <= 212 ? (J > L ? 0 : 210 - J - 7) : L < 250 ? (J + 9 > L ? 0 : L - J - 9) : L <= 255 ? (J > L ? 0 : 250 - J - 9) : (J + 14 > L ? 0 : L - J - 14);
      r.AB = Nn > Pp ? Nn - Pp + (Pp >= 50 ? 7 : Pp >= 10 ? 2 : 0) : (Pp >= 55 ? 0 : Pp >= 50 ? 55 - Pp : Pp >= 12 ? 0 : Pp >= 10 ? 12 - Pp : 0);
      r.AC = Pp <= 10 ? (Nn > Pp ? 0 : Pp - Nn) : Pp <= 12 ? (Nn > Pp ? 0 : 10 - Nn) : Pp < 50 ? (Nn + 2 > Pp ? 0 : Pp - Nn - 2) : Pp <= 55 ? (Nn > Pp ? 0 : 50 - Nn - 2) : (Nn + 7 > Pp ? 0 : Pp - Nn - 7);
      r.AE = Math.min(r.V, We); r.AF = Math.max(0, We - r.V);
      r.AG = (r.AA + r.AC) * 150 + r.AF * 100;
      r.X = r.I - r.AG;
      spent += r.AG; memUsed += r.AE;
      rows.push(r); p = r;
    }
    return { LU, rows, start, known: Math.max(0, ...ev.rows.filter((r) => !r.pred).map((r) => r.d)), predUntil: Math.max(0, ...ev.rows.filter((r) => r.pred).map((r) => r.d)) };
  }

  const api = { dn, iso, weeks, months, credits, events, banners, shortName, compute, defaults, TIERS, FREQS, EVK, todayLocal };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.HFHCalc = api;
})(typeof window !== "undefined" ? window : globalThis);
