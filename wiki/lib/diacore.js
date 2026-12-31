/* Ein Rechenkern für alle Diamanten- und Pull-Rechner (23.12.2026, Auftrag Emder: Rechner auf dem Hub und im HFH Client
   sollen bei gleichen Eingaben gleiche Zahlen zeigen, dazu Memory-Züge und Prognosen).
   Benutzt von: wiki/ (Diamanten-Rechner, Charakter- und Pull-Planer), calculator/, me/ ("Worauf sparen?"), chat-api/calc.js.
   Der HFH Client hat denselben Kern als hfh_client_money.py. Beide rechnen tools/dia/fixture.json nach
   (tools/dia/test.cjs hier, server/test_client_money.py im Client): Wer hier etwas ändert, erzeugt die Datei neu
   (node tools/dia/test.cjs --write), legt sie auch in den Client und zieht dort nach.

   Seit 24.12.2026 mit Japans Regeln: HFHDiaCore rechnet wie bisher für Global (und Nordamerika), HFHDiaCore.of("jp") ist derselbe Kern mit
   Japans Preisen, Chancen, Belohnungen und Einnahmen (Tabellen vom 12.12.2026, noch an keinem Japan-Konto nachgeprüft).

   Regeln und woher sie kommen (Global-Tabellen vom 18.12.2026, was Japan anders macht, steht dahinter):
   - Tage sind Spieltage als Tageszahl seit 1970, benannt nach dem Datum in den Spieltabellen (Global: Wechsel 06:00 UTC,
     Nordamerika 11:00 UTC mit denselben Daten, Japan 06:00 Uhr japanischer Zeit: Match Streaks laufen dort von 06:00 bis 05:59, Regeltext „毎日06:00“).
   - Ein Zug kostet 1 Ticket oder 150 Diamanten (SP, UR), 1 Memory-Ticket oder 100 Diamanten (currencyexchange 9901). Japan: 300 und 200.
   - SP und UR: 0,1 % je Zug, ab Zug 91 je Zug +0,32 %, Zug 140 sicher (cardlotteryconfig URShow*, cumulativeruleconfig 90 / 26).
     Japan: ab Zug 81 je Zug +0,22 %, Zug 140 sicher (cumulativeruleconfig 95 / 42).
   - Memory-Banner: 0,2 % je Zug, ab Zug 81 je Zug +2,8 %, Zug 100 sicher (Regeltext RecallGachaRule 9 im Spiel), auf beiden Servern.
     Der Zähler gilt für alle Memory-Banner zusammen (Cumulative 4), genau wie bei SP und UR.
   - Banner-Belohnungen je Banner nach Zügen: lotterytimerewardconfig. Memory-Banner haben keine.
   - Regelmäßige Einnahmen: SOURCES unten. Läuft ein Event derselben Art, zählt das Event statt der Pauschale (Tag für Tag). */
(function (root) {
  "use strict";
  // ---------------------------------------------------------------- Tage
  const p2 = (n) => String(n).padStart(2, "0");
  const dn = (iso) => { const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const isoOf = (n) => { const d = new Date(n * 864e5); return d.getUTCFullYear() + "-" + p2(d.getUTCMonth() + 1) + "-" + p2(d.getUTCDate()); };
  const RESET = { gl: 6, na: 11, jp: -3 }; // Stunden nach 00:00 UTC des Spieltags
  const gameDay = (ms, reg) => Math.floor((ms - (RESET[reg] || RESET.gl) * 36e5) / 864e5);
  const dow = (n) => ((n + 4) % 7 + 7) % 7; // Sonntag = 0 (1.1.1970 war ein Donnerstag)
  const dom = (n) => new Date(n * 864e5).getUTCDate();
  const lastDom = (n) => { const d = new Date(n * 864e5); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); };
  // letzter Spieltag eines Banners aus der Zeit in der Tabelle: "2027-01-06T05:59" gehört noch zum 5. Januar, in Global (UTC) wie in Japan (japanische Zeit)
  const lastDay = (e) => Math.floor((Date.parse(String(e).length > 10 ? String(e) + "Z" : String(e) + "T12:00Z") - 6 * 36e5) / 864e5);

  // ---------------------------------------------------------------- Währungen und Banner-Regeln je Server
  const CUR = ["dia", "sp", "ur", "mem"], PULL_MAX = 9999; // Tageslimit im Spiel
  const feat = (from, add) => ({ cap: 140, base: 0.001, from, add }), MEM = { cap: 100, base: 0.002, from: 80, add: 0.028 };
  // REW = Belohnungen eines Banners: [Zug, was, wie viele]. t = Tickets dieses Banners, mem = Memory-Tickets, copy = die Karte gratis,
  // ssr = SSR-Auswahlpaket, cv = Kaffeemilch-Gutscheine, vb = Bananenmilch-Gutscheine, mb / pb = Boost-Auswahlpakete,
  // nur in Japan: ct = begrenzte Cheer-Tickets, ml = Auswahlbox für eine legendäre Memory
  // PASS = Diamanten am Tag aus den beiden Monatspässen: Monthly Pass (Kaufgruppe 104011) und Premium (104021), EveryDayItemReward in mallrecharge
  const RULES = {
    gl: {
      ITEM: { 108: "dia", 318: "sp", 240: "ur", 9901: "mem" }, COST: { sp: 150, ur: 150, mem: 100 }, PASS: { 104011: 90, 104021: 100 }, CURVE: { sp: feat(90, 0.0032), ur: feat(90, 0.0032), mem: MEM },
      REW: {
        sp: [[10, "t", 2], [20, "mem", 5], [50, "t", 5], [80, "mem", 10], [120, "ssr", 1], [160, "cv", 5], [200, "copy", 1], [240, "cv", 2], [280, "cv", 3], [320, "cv", 5], [360, "cv", 5], [420, "mem", 20], [480, "mb", 1], [600, "pb", 1]],
        ur: [[10, "t", 2], [20, "mem", 5], [50, "t", 5], [80, "mem", 5], [120, "ssr", 1], [160, "vb", 5], [200, "copy", 1], [210, "t", 2], [220, "mem", 5], [250, "t", 5], [280, "mem", 5], [320, "ssr", 1], [360, "vb", 5], [400, "copy", 1]],
        mem: []
      }
    },
    // Diamanten sind in Japan zwei Währungen (108 geschenkt, 109 gekauft), das Spiel zeigt die Summe. In Global ist 109 etwas anderes: Star Gems
    jp: {
      ITEM: { 108: "dia", 109: "dia", 318: "sp", 327: "ur", 9901: "mem" }, COST: { sp: 300, ur: 300, mem: 200 }, PASS: { 104011: 160, 104021: 160 }, CURVE: { sp: feat(80, 0.0022), ur: feat(80, 0.0022), mem: MEM },
      REW: {
        sp: [[10, "t", 2], [20, "ct", 5], [50, "t", 5], [80, "mem", 10], [120, "ssr", 1], [160, "cv", 5], [200, "copy", 1], [240, "cv", 2], [280, "cv", 3], [320, "cv", 5], [360, "cv", 5], [420, "ml", 1], [480, "ct", 40], [600, "ct", 60]],
        // Das Dauer-Auswahlbanner (seit 20.11.2026) gibt dieselben sieben Belohnungen alle 200 Züge wieder, ohne Ende (IsCirculate in lotterytimerewardconfig). Hier fünf Runden
        ur: [0, 200, 400, 600, 800].flatMap((r) => [[10, "t", 2], [20, "ct", 5], [50, "t", 5], [80, "t", 10], [120, "ssr", 1], [160, "vb", 5], [200, "copy", 1]].map(([z, w, n]) => [z + r, w, n])),
        mem: []
      }
    }
  };

  // ---------------------------------------------------------------- Regelmäßige Einnahmen eines aktiven Spielers
  /* n Name, g Gruppe, f Takt (daily, 20h, weekly = Montag, biweekly = jeder zweite Mittwoch, monthly = Tag `day`), dia/sp/ur/mem Menge,
     ev = Event-Art, die sie ersetzt, a = bekannter Mittwoch des Zwei-Wochen-Takts, v = hängt stark vom Spieler ab, est = geschätzt.
     Diamanten: Richtwerte aus senzaemon_giyuus Planer, soweit möglich gegen die Tabellen geprüft (Quiz, Specialty Trial, Triple Clash,
     Match Streak, Läden). Geändert gegenüber dort: "Character Event" 125 statt 775 (Sterne 75 + unterste Rangstufe 50; auch Platz 1 bekommt nur 325).
     Tickets: goodsconfig (Triple-Clash-Laden 5 SP + 5 UR + 5 Memory im Monat, Match-Streak-Laden 5 UR + 5 Memory im Monat, Bonus-Training-Laden
     3 SP + 1 UR + 1 Memory je Runde, SP-Event-Laden 5 SP + 5 Memory), specificrewardconf, arenaladder(3v3), arenareward3v3.
     Wovon einzelne Beträge abhängen: Club Bonus nach dem Beitrag in der Woche, bis 100 / 300 / 500 / 900 / darüber 10 / 20 / 30 / 40 / 50
     (associationbenefit WeekReward). Specialty Trial in Hell 200 + 2 Memory ab 800.000 Punkten, zusammen 520 + 5 ab 1,3 Mio. (specificrewardconf);
     auf Hard ist es ein Memory-Ticket weniger. Check-in alle 15 Anmeldetage 50 Diamanten und 1 Memory-Ticket (totalsignin), hier als zwei Wochen. */
  const A1 = "2026-12-23", A2 = "2026-12-30";
  const GLOBAL = [
    { n: "Daily Mission", g: "dailies", f: "daily", dia: 60 },
    { n: "Training Program", g: "dailies", f: "daily", dia: 85 },
    { n: "Peak Daily Challenge", g: "dailies", f: "daily", dia: 15 },
    { n: "Daily Comfort Pack", g: "dailies", f: "daily", dia: 10 },
    { n: "Quiz", g: "dailies", f: "daily", dia: 10 },
    { n: "Exercising", g: "dailies", f: "20h", dia: 45, est: 1 },
    { n: "Peak Daily Rankings", g: "ranks", f: "daily", dia: 30, v: 1 },
    { n: "Specialty Trial", g: "ranks", f: "weekly", dia: 520, mem: 5, v: 1 },
    { n: "Match Streak 2v2", g: "ranks", f: "biweekly", a: A2, dia: 960, ev: "streak2", v: 1 },
    { n: "Match Streak 3v3", g: "ranks", f: "biweekly", a: A1, dia: 720, ev: "streak3", v: 1 },
    { n: "Peak Season Rank", g: "ranks", f: "monthly", day: 1, dia: 350, v: 1 },
    { n: "Peak Rank Up", g: "ranks", f: "monthly", day: 15, mem: 12, v: 1 },
    { n: "Triple Clash Rank Up", g: "ranks", f: "monthly", day: 1, dia: 280, mem: 7, v: 1 },
    { n: "Triple Clash Final Rank", g: "ranks", f: "monthly", day: 1, dia: 100, mem: 3, v: 1 },
    { n: "Weekend Bonus", g: "base", f: "weekly", dia: 120 },
    { n: "Weekly Mission", g: "base", f: "weekly", dia: 100, mem: 1 },
    { n: "Check-in Bonus", g: "base", f: "biweekly", a: A1, dia: 50, mem: 1 },
    { n: "Maintenance", g: "base", f: "monthly", day: 1, dia: 300 },
    { n: "Casual Games", g: "extras", f: "weekly", dia: 150, v: 1 },
    { n: "Instagram", g: "extras", f: "weekly", dia: 88, v: 1 },
    { n: "Triple Clash", g: "extras", f: "weekly", dia: 60, mem: 1, v: 1 },
    { n: "Club Bonus", g: "extras", f: "weekly", dia: 50, v: 1 },
    { n: "Garden Order Goals", g: "extras", f: "weekly", dia: 50, mem: 1 },
    { n: "Character Event", g: "extras", f: "biweekly", a: A1, dia: 125, sp: 10, mem: 5, ev: "sp", v: 1 },
    { n: "Chain Pack (free steps)", g: "extras", f: "biweekly", a: A1, sp: 1, mem: 1, ev: "chain" },
    { n: "Other events", g: "extras", f: "monthly", day: 7, sp: 5, mem: 5, ev: "other", est: 1 },
    { n: "Triple Clash shop", g: "shops", f: "monthly", day: 7, sp: 5, ur: 5, mem: 5 },
    { n: "Match Streak shop", g: "shops", f: "monthly", day: 7, ur: 5, mem: 5 },
    { n: "Bonus Training shop", g: "shops", f: "biweekly", a: A1, sp: 3, ur: 1, mem: 1 }
  ];
  /* Japan: dieselben Quellen, hier steht nur, was dort anders ist (Tabellen vom 12.12.2026). Vieles ist doppelt so hoch, ein Zug kostet dort aber auch
     doppelt so viel. Match Streaks beginnen montags, SP-Events und Chain Packs freitags um 12:00 japanischer Zeit. Specialty Trial ohne Memory-Tickets
     (specificrewardconf 8 und 9: 600 + 300), Check-in auch (totalsignin), der Klub-Laden verkauft jede Woche 2 Memory-Tickets (goodsconfig 10104009).
     Weg fallen: Instagram (kein Beleg für Codes in Japan) und der Bonus-Training-Laden (dort nur SSR-Tickets). Maintenance steht in keiner Tabelle. */
  const JAPAN = {
    "Training Program": { dia: 172 }, "Quiz": { dia: 20 }, "Peak Daily Rankings": { dia: 25 }, "Specialty Trial": { dia: 900, mem: 0 },
    "Match Streak 2v2": { a: "2026-12-21", dia: 1280 }, "Match Streak 3v3": { a: "2026-12-28", dia: 960 }, "Peak Season Rank": { dia: 700 }, "Peak Rank Up": { mem: 10 },
    "Triple Clash Rank Up": { dia: 545 }, "Triple Clash Final Rank": { dia: 200 }, "Weekly Mission": { dia: 150 }, "Check-in Bonus": { dia: 100, mem: 0 }, "Maintenance": { est: 1 },
    "Triple Clash": { dia: 120 }, "Club Bonus": { dia: 100 }, "Garden Order Goals": { dia: 100 }, "Character Event": { a: "2026-12-25", dia: 200 }, "Chain Pack (free steps)": { a: "2026-12-25", dia: 100, sp: 0 },
    "Instagram": null, "Bonus Training shop": null
  };
  RULES.gl.SOURCES = GLOBAL;
  RULES.jp.SOURCES = GLOBAL.filter((s) => JAPAN[s.n] !== null).map((s) => Object.assign({}, s, JAPAN[s.n])).concat({ n: "Club shop", g: "shops", f: "weekly", mem: 2 });
  const GROUPS = ["dailies", "ranks", "extras", "base", "shops"];

  // ---------------------------------------------------------------- Der Kern für einen Server
  function kern(server) {
    const { ITEM, COST, PASS, CURVE, REW, SOURCES } = RULES[server];
    // Einnahmen nach eingeschalteten Gruppen, dazu ein eigener Betrag am Tag.
    // careful (31.12., Standard im Rechner): nur, was man ohne Siege, Ränge, Codes und Minispiele bekommt: ohne die Zeilen mit v und, bei den Events, ohne Sterne und Stufen
    function sources(opt) {
      const o = opt || {}, out = SOURCES.filter((s) => o[s.g] !== false && !(o.careful && s.v)).map((s) => Object.assign({}, s));
      if (+o.extra_daily) out.push({ n: "Extra per day", f: "daily", dia: Math.trunc(+o.extra_daily) });
      return out;
    }
    const mod = (a, b) => ((a % b) + b) % b;
    // Wie oft zählt diese Einnahme an Tag d? Der 20-Stunden-Takt bringt an jedem fünften Kalendertag zwei. Er hängt nicht am Tag des Standes:
    // Der rückt mit jedem Besuch auf heute, und wer täglich vorbeischaut, bekäme den zweiten sonst nie.
    function times(s, d) {
      switch (s.f) {
        case "daily": return 1;
        case "20h": return Math.floor((d + 1) * 6 / 5) - Math.floor(d * 6 / 5);
        case "weekly": return dow(d) === (s.day == null ? 1 : +s.day) ? 1 : 0;
        case "biweekly": return mod(d - dn(s.a || A1), 14) === 0 ? 1 : 0;
        case "monthly": return dom(d) === Math.min(+s.day || 1, lastDom(d)) ? 1 : 0;
        case "once": return s.a && d === dn(s.a) ? 1 : 0;
        default: return 0;
      }
    }
    const perDay = (list, cur) => list.reduce((a, s) => a + (+s[cur || "dia"] || 0) * ({ daily: 1, "20h": 1.2, weekly: 1 / 7, biweekly: 1 / 14, monthly: 12 / 365 }[s.f] || 0), 0);

    // ---------------------------------------------------------------- Events
    const FREE = new Set(["signFree", "signFest", "stars", "stages", "rank", "chain"]);
    const NOEV = new Set(["banner", "update", "expire"]);
    // Pauschale, die dieses Event ersetzt
    const srcKey = (e) => e.k === "streak" ? (e.sub === 3 ? "streak3" : e.sub === 2 ? "streak2" : "other") : e.k === "sp" ? "sp" : e.k === "chain" ? "chain" : "other";
    const evKey = (e) => e.k + "|" + String(e.s0 || e.s).slice(0, 16) + "|" + ((e.n && (e.n.en || e.n.de || e.n.ja)) || e.char || "");
    // Rang-Zeile: leer/0 = unterste Stufe, die jeder bekommt (rankRest bzw. letzte Zeile)
    function rankRow(rows, rank) {
      const r = Math.floor(+rank || 0), rest = rows.find((x) => x[0][0] === "rankRest"), ranked = rows.filter((x) => x[0][0] === "rank");
      if (r > 0) { const hit = ranked.find((x) => r >= x[0][1] && r <= x[0][2]); if (hit) return hit; }
      return rest || ranked[ranked.length - 1] || null;
    }
    // Gratis-Gutschriften eines Events: [{d, dia, sp, ur, mem, why}], d = Tageszahl
    function credits(e, opt) {
      const o = opt || {}, out = [], sd = String(e.s0 || e.s || ""), ed = String(e.e0 || e.e || e.s || "");
      if (!sd || !ed || ed.slice(0, 4) >= "2040") return out;
      const s = dn(sd), D = Math.max(1, dn(ed) - s + 1), last = s + D - 1;
      const add = (d, items, why) => { const c = { d: Math.min(d, last), dia: 0, sp: 0, ur: 0, mem: 0, why };
        for (const [id, n] of items || []) if (ITEM[id]) c[ITEM[id]] += n;
        if (c.dia || c.sp || c.ur || c.mem) out.push(c); };
      for (const sec of e.sec || []) {
        if (!FREE.has(sec.t) || (o.careful && (sec.t === "stars" || sec.t === "stages"))) continue;
        const rows = sec.rows || [];
        if (sec.t === "signFree" || sec.t === "signFest") rows.forEach(([l, it]) => add(s + Math.max(0, (+l[1] || 1) - 1), it, sec.t));
        else if (sec.t === "stars") rows.forEach(([, it], i) => add(s + Math.round((i + 1) / rows.length * (D - 1)), it, "stars"));
        else if (sec.t === "stages") rows.forEach(([, it]) => add(last, it, "stages"));
        else if (sec.t === "rank") { const r = rankRow(rows, o.rank); if (r) add(last, r[1], "rank"); }
        else if (sec.t === "chain") { for (const [l, it] of rows) { if (l[1] != null && l[1] !== 0) break; add(s, it, "chain"); } }
      }
      if (e.k === "sp" && !o.noShop) add(s + 1, [[318, 5], [9901, 5]], "shop");
      return out;
    }
    /* Alle Events mit Gratis-Belohnungen ab Tag `from`: day[d] = Summe, iv[Art] = [[von, bis]] der Tage, an denen die Pauschale nicht zählt.
       opt: rank, off {evKey: 1} (abgewählt: bringt nichts, ersetzt die Pauschale trotzdem), pred false = ohne Prognosen (e.pred). */
    function plan(list, from, opt) {
      const o = opt || {}, off = o.off || {}, seen = new Set(), rows = [], day = {}, iv = {};
      let until = 0, predUntil = 0;
      for (const e of list || []) {
        if (NOEV.has(e.k) || !e.sec || (e.pred && o.pred === false)) continue;
        const ed = String(e.e0 || e.e || e.s || ""); if (!ed || ed.slice(0, 4) >= "2040" || dn(ed) < from) continue;
        const cr = credits(e, o); if (!cr.length) continue;
        const key = evKey(e); if (seen.has(key + "|" + (e.sub || ""))) continue; seen.add(key + "|" + (e.sub || ""));
        const a = dn(e.s0 || e.s), b = dn(ed), k = srcKey(e), on = !off[key], sum = { dia: 0, sp: 0, ur: 0, mem: 0 };
        (iv[k] = iv[k] || []).push([a, b]);
        if (e.pred) predUntil = Math.max(predUntil, b); else until = Math.max(until, b);
        cr.forEach((c) => { CUR.forEach((x) => { sum[x] += c[x]; }); if (on) { const t = day[c.d] || (day[c.d] = { dia: 0, sp: 0, ur: 0, mem: 0 }); CUR.forEach((x) => { t[x] += c[x]; }); } });
        rows.push({ e, key, k, a, b, cr, sum, on });
      }
      rows.sort((x, y) => x.a - y.a || x.b - y.b);
      return { rows, day, iv, until, predUntil };
    }
    const covers = (pl, k, d) => !!(pl && k && pl.iv[k] && pl.iv[k].some(([a, b]) => d >= a && d <= b));

    // ---------------------------------------------------------------- Stand Tag für Tag
    /* inp: start (Tageszahl des Standes), done (heutige Belohnungen schon abgeholt), have {dia, sp, ur, mem}, sources [...], plan (oder null),
       passes [{per, from, to}] (Tageszahlen, einschließlich).
       walk(inp, until, cb): ruft cb(d, stand) für jeden Tag bis einschließlich until, stand = laufende Summe (dasselbe Objekt). */
    function walk(inp, until, cb) {
      const st = { dia: 0, sp: 0, ur: 0, mem: 0, pass: 0, ev: { dia: 0, sp: 0, ur: 0, mem: 0 } }, start = inp.start, pl = inp.plan || null, src = inp.sources || [];
      CUR.forEach((c) => { st[c] = +(inp.have || {})[c] || 0; });
      for (let d = start; d <= until; d++) {
        if (d > start || !inp.done) {
          for (const s of src) { if (pl && s.ev && covers(pl, s.ev, d)) continue; const k = times(s, d); if (k) CUR.forEach((c) => { if (s[c]) st[c] += k * s[c]; }); }
          const e = pl && pl.day[d]; if (e) CUR.forEach((c) => { st[c] += e[c]; st.ev[c] += e[c]; });
        }
        for (const p of inp.passes || []) if (d >= p.from && d <= p.to) { st.dia += p.per; st.pass += p.per; }
        if (cb) cb(d, st);
      }
      return st;
    }
    const stock = (inp, until) => walk(inp, Math.max(until, inp.start));

    // ---------------------------------------------------------------- Chancen, exakt gerechnet (kein Würfeln)
    const FR = {}; // je Banner-Art: f[i] = Treffer genau beim i-ten Zug nach dem letzten Treffer, S[i] = noch keiner nach i Zügen
    function fresh(t) {
      if (FR[t]) return FR[t];
      const c = CURVE[t], h = [0], f = [0], S = [1];
      for (let n = 1; n <= c.cap; n++) { h.push(n >= c.cap ? 1 : Math.min(1, c.base + (n > c.from ? c.add * (n - c.from) : 0))); f.push(S[n - 1] * h[n]); S.push(S[n - 1] * (1 - h[n])); }
      return (FR[t] = { cap: c.cap, h, f, S, U: [1], C: [null] });
    }
    const chance = (t, n) => { const F = fresh(t); return F.h[Math.min(Math.max(1, n), F.cap)]; };
    // U[m] = Chance, dass der m-te Zug nach einem Treffer wieder einer ist
    function renew(F, m) { for (let k = F.U.length; k <= m; k++) { let x = 0; for (let i = 1; i <= F.cap && i <= k; i++) x += F.f[i] * F.U[k - i]; F.U.push(x); } return F.U; }
    // C[k][x] = Chance, dass k weitere Treffer in x Zügen kommen (k >= 1)
    function within(F, k) {
      for (let j = F.C.length; j <= k; j++) {
        const len = F.cap * j, a = new Array(len + 1).fill(0), prev = F.C[j - 1];
        for (let x = 1; x <= len; x++) { let v = 0; for (let i = 1; i <= F.cap && i <= x; i++) { const r = x - i; v += F.f[i] * (j === 1 ? 1 : r >= prev.length ? 1 : prev[r]); } a[x] = v; }
        F.C.push(a);
      }
      return F.C[k];
    }
    // Verteilung der Pity als Feld dist[p] = Chance, dass schon p Züge ohne Treffer gemacht sind
    const pityDist = (t, p) => { const F = fresh(t), a = new Array(F.cap).fill(0); a[Math.min(Math.max(0, Math.floor(+p || 0)), F.cap - 1)] = 1; return a; };
    // g[i] = Chance, dass der erste Treffer genau beim i-ten Zug kommt
    function first(t, dist) {
      const F = fresh(t), g = new Array(F.cap + 1).fill(0);
      dist.forEach((w, p) => { if (w > 0) for (let i = 1; p + i <= F.cap; i++) g[i] += w * F.f[p + i] / F.S[p]; });
      return g;
    }
    // Chance auf mindestens k Treffer in n Zügen (ohne Gratis-Kopien)
    function atLeast(t, g, k, n) {
      if (k <= 0) return 1;
      const F = fresh(t), C = k > 1 ? within(F, k - 1) : null; let v = 0;
      for (let i = 1; i <= F.cap && i <= n; i++) { const r = n - i; v += g[i] * (k === 1 ? 1 : r >= C.length ? 1 : C[r]); }
      return Math.min(1, v);
    }
    const copies = (t, n) => REW[t].reduce((a, [z, w, q]) => a + (w === "copy" && n >= z ? q : 0), 0);
    // n Züge ab der Pity-Verteilung dist: {dist danach, any, p[1..5], exp, sure, low}; Gratis-Kopien zählen mit
    function odds(t, dist, n) {
      const F = fresh(t), low = dist.findIndex((x) => x > 1e-12), free = copies(t, n), g = first(t, dist);
      const u = [0], U = renew(F, n); let exp = 0;
      for (let m = 1; m <= n; m++) { let x = 0; for (let i = 1; i <= F.cap && i <= m; i++) x += g[i] * U[m - i]; u.push(x); exp += x; }
      const nd = new Array(F.cap).fill(0);
      for (let j = 0; j < F.cap && j < n; j++) nd[j] += u[n - j] * F.S[j];
      dist.forEach((w, p) => { if (w > 0 && p + n < F.cap) nd[p + n] += w * F.S[p + n] / F.S[p]; });
      const p = [1]; for (let k = 1; k <= 5; k++) p.push(atLeast(t, g, k - free, n));
      return { dist: n > 0 ? nd : dist.slice(), any: p[1], p, exp: exp + free, free, sure: Math.floor((low + n) / F.cap) + free, low };
    }
    /* Wie viele Züge für k Kopien? {half: in der Hälfte der Fälle, p90: in 9 von 10, sure: in jedem Fall, avg: im Schnitt, wenn man dann aufhört} */
    function need(t, dist, k) {
      const F = fresh(t), g = first(t, dist), low = dist.findIndex((x) => x > 1e-12);
      let sure = 0; while (Math.floor((low + sure) / F.cap) + copies(t, sure) < k) sure++;
      const p = (n) => atLeast(t, g, k - copies(t, n), n), out = { half: sure, p90: sure, sure, avg: 0 };
      let h = false, q = false;
      for (let n = 0; n <= sure; n++) { const x = n >= sure ? 1 : p(n); if (!h && x >= 0.5) { out.half = n; h = true; } if (!q && x >= 0.9) { out.p90 = n; q = true; } out.avg += 1 - x; }
      return out;
    }

    // ---------------------------------------------------------------- Züge auf einem Banner
    /* n Züge: zuerst Tickets, dann Diamanten (dia null = so viele, wie nötig). Tickets aus den Stufen 10/50 sind sofort nutzbar. */
    function pull(t, n, tix, dia) {
      const c = COST[t], rew = {}; let made = 0, ft = 0, fd = 0, i = 0; const R = REW[t];
      while (made < n) {
        if (tix > 0) { tix--; ft++; } else if (dia == null || dia >= c * (fd + 1)) fd++; else break;
        made++;
        while (i < R.length && R[i][0] === made) { const [, w, q] = R[i++]; rew[w] = (rew[w] || 0) + q; if (w === "t") tix += q; }
      }
      return { made, fromTix: ft, fromDia: fd, tix, rew };
    }
    const ORD = { sp: 0, ur: 1, mem: 2 };
    /* Plan über mehrere Banner. banners [{k, t: "sp"|"ur"|"mem", s, e}] (s, e = erster und letzter Spieltag), want {k: Züge},
       inp wie bei walk, dazu pity {sp, ur, mem}. Gerechnet wird nach dem letzten Tag: Was zuerst endet, wird zuerst bezahlt.
       Diamanten eines Banners = Stand an seinem letzten Tag minus alles, was die Banner davor kosten. */
    function pullPlan(inp, banners, want) {
      const list = (banners || []).slice().sort((a, b) => a.e - b.e || !!a.open - !!b.open || ORD[a.t] - ORD[b.t] || a.s - b.s || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0));
      const ends = [...new Set(list.map((b) => Math.max(b.e, inp.start)))], at = {};
      if (ends.length) walk(inp, ends[ends.length - 1], (d, st) => { if (ends.includes(d)) at[d] = { dia: st.dia, sp: st.sp, ur: st.ur, mem: st.mem, ev: Object.assign({}, st.ev), pass: st.pass }; });
      const pi = inp.pity || {}, dist = { sp: pityDist("sp", pi.sp), ur: pityDist("ur", pi.ur), mem: pityDist("mem", pi.mem) };
      const move = { sp: 0, ur: 0, mem: 0 }; // Tickets: + aus Banner-Stufen, - benutzt
      let spent = 0; const rows = {}, tot = { pulls: 0, fromTix: 0, fromDia: 0, dia: 0, missDia: 0, missPulls: 0 };
      for (const b of list) {
        const st = at[Math.max(b.e, inp.start)], t = b.t, tix = Math.max(0, st[t] + move[t]), avail = Math.max(0, st.dia - spent), n = Math.max(0, Math.min(PULL_MAX, Math.floor(+(want || {})[b.k] || 0)));
        const r = pull(t, n, tix, avail), full = r.made < n ? pull(t, n, tix, null) : r, max = pull(t, PULL_MAX, tix, avail).made, o = odds(t, dist[t], r.made), cost = r.fromDia * COST[t];
        const miss = r.made < n ? Math.max(0, full.fromDia * COST[t] - avail) : 0;
        dist[t] = o.dist; spent += cost; move[t] += r.tix - tix; if (r.rew.mem) move.mem += r.rew.mem;
        rows[b.k] = { k: b.k, t, want: n, made: r.made, fromTix: r.fromTix, fromDia: r.fromDia, dia: cost, avail, tixIn: tix, diaLeft: avail - cost, tixLeft: r.tix, missPulls: n - r.made, missDia: miss, max,
          guar: fresh(t).cap - o.low, any: o.any, p: o.p, exp: o.exp, sure: o.sure, pityMin: o.dist.findIndex((x) => x > 1e-12), pityMax: o.dist.reduce((m, x, i) => x > 1e-12 ? i : m, 0), pityAvg: o.dist.reduce((a, x, i) => a + i * x, 0), rew: r.rew, dist: o.dist };
        tot.pulls += r.made; tot.fromTix += r.fromTix; tot.fromDia += r.fromDia; tot.dia += cost; tot.missDia += miss; tot.missPulls += n - r.made;
      }
      const end = ends.length ? at[ends[ends.length - 1]] : stock(inp, inp.start);
      return { rows: (banners || []).map((b) => rows[b.k]), byKey: rows, total: tot, end: { dia: end.dia - spent, sp: end.sp + move.sp, ur: end.ur + move.ur, mem: end.mem + move.mem }, ev: end.ev || null, pass: end.pass || 0 };
    }

    // ---------------------------------------------------------------- Welche Banner kommen?
    /* Abstand Japan -> Global in Tagen: der mittlere der letzten sechs Spieler, die beide Fassungen haben (dieselbe Regel wie der Release-Plan) */
    function lag(chars) {
      const both = (chars || []).filter((c) => c.gl && c.jp).sort((a, b) => a.jp < b.jp ? -1 : a.jp > b.jp ? 1 : 0).slice(-6), g = both.map((c) => dn(c.gl) - dn(c.jp)).sort((a, b) => a - b);
      return g.length ? g[Math.floor(g.length / 2)] : 180;
    }
    /* Alle laufenden und kommenden Banner ab Tag `now`: [{k, t, s, e, c, sel, est}], nach Start sortiert.
       rel = HFH_REL, mem = HFH_MEMB (Memory-Banner aus recallgachaconf), opt: est false = ohne geschätzte Termine,
       reg "jp" = Japan (nur feste SP- und UR-Banner: für Japan gibt es keinen Vorläufer, von dem man schätzen könnte), ohne Angabe der Server dieses Kerns.
       k ist der Schlüssel, unter dem der Plan des Spielers gespeichert wird: "2027-01-06-5304", Auswahl-Banner "2026-12-23-sel8702",
       Memory "2027-01-06-m231845", geschätzt "est-5305" / "est-m231850". Was man in einem Auswahl-Banner wählen kann, hat einen festen Termin.
       Ein Banner ohne Ende (Japans UR-Auswahl seit 20.11.2026) trägt open: true. Es kann warten, deshalb steht es hinten und wird zuletzt bezahlt: e ist
       der letzte Tag der anderen Banner, mindestens zwei Wochen. Das Anfänger-Banner fehlt, das bekommen nur neue Konten. */
    const TYPE = { 13: "sp", 9: "ur", 16: "sp", 15: "ur" }, SEL = { 16: 1, 15: 1 };
    function banners(rel, mem, now, opt) {
      const o = opt || {}, jp = (o.reg || server) === "jp", out = [], have = new Set(), haveM = new Set(), pick = new Set(), pickM = new Set();
      for (const b of (rel && (jp ? rel.jp : rel.gl)) || []) {
        const t = TYPE[b.t]; if (!t || (!b.e && /ビギナー/.test((b.name || {}).ja))) continue;
        const s = dn(b.s), e = b.e ? lastDay(b.e) : Infinity, open = b.e ? {} : { open: true };
        if (e < now) { if (!SEL[b.t]) (b.c || []).forEach((c) => have.add(c)); continue; }
        if (SEL[b.t]) { (b.c || []).forEach((c) => pick.add(c)); out.push(Object.assign({ k: b.s.slice(0, 10) + "-sel" + b.id, t, s, e, c: null, sel: (b.c || []).slice(), name: b.name || null }, open)); continue; }
        for (const c of b.c || []) { have.add(c); out.push(Object.assign({ k: b.s.slice(0, 10) + "-" + c, t, s, e, c, name: b.name || null }, open)); }
      }
      for (const b of (!jp && mem && mem.gl) || []) {
        const s = dn(b.s), e = lastDay(b.e); if (e < now) { if (!b.sel) (b.m || []).forEach((m) => haveM.add(m)); continue; }
        if (b.sel) { (b.m || []).forEach((m) => pickM.add(m)); out.push({ k: b.s.slice(0, 10) + "-msel" + b.id, t: "mem", s, e, m: null, sel: (b.m || []).slice() }); continue; }
        for (const m of b.m || []) { haveM.add(m); out.push({ k: b.s.slice(0, 10) + "-m" + m, t: "mem", s, e, m, c: (b.c || [])[0] || null }); }
      }
      if (o.est !== false && !jp) {
        const L = lag((rel && rel.chars) || []);
        for (const c of (rel && rel.chars) || []) {
          const t = c.r === "SP" ? "sp" : c.r === "UR" ? "ur" : ""; if (!t || have.has(c.id) || !(c.gl || c.jp)) continue;
          if (c.gl && dn(c.gl) <= now) continue;
          const s = Math.max(c.gl ? dn(c.gl) : dn(c.jp) + L, now);
          if (!pick.has(c.id)) out.push({ k: "est-" + c.id, t, s, e: s + 13, c: c.id, est: true });
          for (const m of ((mem && mem.of) || {})[c.id] || []) if (!haveM.has(m) && !pickM.has(m)) out.push({ k: "est-m" + m, t: "mem", s, e: s + 13, m, c: c.id, est: true });
        }
      }
      const last = out.reduce((m, b) => b.open ? m : Math.max(m, b.e), now + 13);
      for (const b of out) if (b.open) b.e = Math.max(last, b.s + 13);
      return out.sort((a, b) => !!a.open - !!b.open || a.s - b.s || ORD[a.t] - ORD[b.t] || a.e - b.e || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0));
    }
    /* Steht der feste Termin einer geschätzten Karte fest, bekommt ihr Banner einen neuen Schlüssel: Die geplanten Züge ziehen mit um.
       list = banners(), want {Banner: Züge}, sel {Auswahl-Banner: gewählte Karte}, beide werden geändert. In ein Auswahl-Banner ziehen sie nur,
       wenn dort nichts geplant und nichts anderes gewählt ist; die Karte ist dann gewählt. Zurück kommt, ob etwas umgezogen ist. */
    function movePlan(list, want, sel) {
      const was = (b, x) => (b.t === "mem" ? "est-m" : "est-") + x, to = {}; let moved = false;
      const go = (a, k) => { if (!(want[k] > 0)) want[k] = want[a]; delete want[a]; moved = true; };
      for (const b of list) { const x = b.t === "mem" ? b.m : b.c; if (x && !b.est && !b.sel && !to[was(b, x)]) to[was(b, x)] = b.k; }
      for (const b of list) for (const x of b.sel || []) { const a = was(b, x); if (want[a] > 0 && !to[a] && !(want[b.k] > 0) && (!sel[b.k] || sel[b.k] === x)) { go(a, b.k); sel[b.k] = x; } }
      for (const a in to) if (a in want) go(a, to[a]);
      return moved;
    }

    return { server, of, dn, iso: isoOf, gameDay: (ms, reg) => gameDay(ms, reg || server), lastDay, dow, CUR, COST, PASS, CURVE, REW, PULL_MAX, ITEM, SOURCES, GROUPS, SELECT: new Set(Object.keys(SEL).map(Number)), sources, times, perDay, credits, rankRow, srcKey, evKey, plan, covers, walk, stock,
      chance, pityDist, odds, need, copies, pull, pullPlan, lag, banners, movePlan };
  }
  const CORE = {};
  // Derselbe Kern mit den Regeln eines Servers: "jp" = Japan, alles andere (auch "na" und nichts) = Global
  function of(server) { const k = server === "jp" ? "jp" : "gl"; return CORE[k] || (CORE[k] = kern(k)); }

  const api = of("gl");
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.HFHDiaCore = api;
})(typeof window !== "undefined" ? window : globalThis);
