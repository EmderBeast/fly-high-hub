/* Der gespeicherte Stand des Diamanten-Rechners, ohne Seite drumherum (24.12.2026, vorher in lib/rechner.js). Zwei Seiten rechnen damit: der Rechner
   im Wiki (lib/rechner.js, lib/diaev.js) und „Worauf sparen?“ (me/geld.js). Beide öffnen ihn mit lib/stand.js, darum wird nur gespeichert, was jemand
   eingibt.
     S.cur, S.startDate, S.todayDone  Diamanten am Tag des Standes; todayDone = die Belohnungen dieses Tages sind schon abgeholt
     S.tix {sp, ur, mem}              je [Zahl, Tag], Tag = der erste, dessen Einnahmen noch dazukommen. Er kann je Art ein anderer sein, weil nicht jeder
                                      Login alle Zahlen hat
     S.own                            jemand hat Diamanten, Tag oder Tickets eingetragen. Ohne own und ohne Login (leer) wird nichts hochgerechnet
     S.sources                        die Zeilen der Einnahmen, S.ev = Events und Prognosen (lib/diaev.js), S.kontoT = der letzte übernommene Login
     S.ev.reg                         der Server, "gl" oder "jp". Bis zum 24.12.2026 galt er nur für die Events, jetzt für alles: Einnahmen, Preis und Chancen
                                      eines Zugs und Banner (core). S.sources sind immer die Zeilen von Global, S.jp die von Japan. Der Stand selbst
                                      (Diamanten, Tickets, Pity) ist einer, die meisten spielen auf einem Server
   Die Pity gehört dem Pull-Planer (PKEY, lib/pullplan.js); pity nimmt sie aus dem neuesten Login.
   heal bringt jeden alten oder kaputten Stand in diese Form, input macht daraus die Eingaben für den Kern (lib/diacore.js), heute rechnet ihn bis
   heute hoch. Prüfung: tools/dia/seite-test.cjs und tools/dia/gleich-test.cjs */
(function (root) {
  "use strict";
  const C = root.HFHDiaCore || require("./diacore.js");
  const KEY = "hfh-tools-diamanten-v1", SETS = [["cur", "startDate", "todayDone", "tix", "kontoT", "rolled", "own"]]; // Felder, die nur zusammen stimmen (lib/stand.js)
  const p2 = (n) => String(n).padStart(2, "0"), iso = (d) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
  const heuteIso = () => iso(new Date()), copy = (o) => JSON.parse(JSON.stringify(o));
  const days = (a, b) => C.dn(b) - C.dn(a);
  // Eingaben begrenzen: leer oder Unsinn = 0, nichts unter 0 (nur Einnahmen dürfen negativ sein), höchstens 1 Mrd. – sonst sprengen die Zahlen die Kästen
  const LIM = 1e9, num = (v, neg) => { v = Number(v); return v !== v ? 0 : Math.min(LIM, Math.max(neg ? -LIM : 0, v)); };
  const cnt = (v) => Math.min(99999, Math.max(0, Math.floor(Number(v)) || 0));
  const read = (k) => { try { const o = JSON.parse(root.localStorage.getItem(k)); return o && typeof o === "object" ? o : null; } catch (e) { return null; } };

  // ---------------------------------------------------------------- Einnahmen
  const reg = (S) => (S && S.ev && S.ev.reg === "jp" ? "jp" : "gl"), core = (S) => C.of(reg(S));
  // Übliche Quellen: je Server eine Liste im Rechenkern (SOURCES), mit Tickets und nachgeprüften Beträgen. v: hängt stark vom Spieler ab
  const ROW = {}; for (const k of ["gl", "jp"]) { ROW[k] = Object.create(null); C.of(k).SOURCES.forEach((s) => { ROW[k][s.n] = s; }); }
  const mkRow = (s) => ({ name: s.n, amount: s.dia || 0, freq: s.f, day: s.day || 1, date: s.a || heuteIso(), on: true, v: !!s.v, ...(s.ev ? { ev: s.ev } : {}) });
  const preset = (r) => C.of(r).SOURCES.map(mkRow);
  // Die beiden Monatspässe stehen nicht unter den üblichen Quellen, ihr Betrag schon im Kern: [Zeile, Nummer in PASS]
  const PASSES = [["Monthly Pass", 104011], ["Premium Monthly Pass", 104021]];
  /* Japans Zeilen aus denen von Global, solange dort noch niemand etwas geändert hat. Was genau so in der üblichen Liste steht, bekommt Japans Werte (der Haken
     bleibt) oder fällt weg, wenn es die Quelle dort nicht gibt. Eigene Zeilen und geänderte Beträge bleiben, wie sie sind. */
  function nachJapan(list) {
    const P = C.of("gl").PASS, N = C.of("jp").PASS, da = new Set(list.map((s) => s.name)); let wie = 0;
    const out = list.map((s) => {
      const k = ROW.gl[s.name], n = ROW.jp[s.name], p = PASSES.find((x) => x[0] === s.name), o = copy(s);
      if (p) { if (+s.amount === P[p[1]]) o.amount = N[p[1]]; return o; }
      if (!k || +s.amount !== (k.dia || 0) || s.freq !== k.f) return o;
      wie++; return n ? Object.assign(o, { amount: n.dia || 0 }, n.a ? { date: n.a } : {}) : null;
    }).filter(Boolean);
    // Quellen, die es nur dort gibt: nur dazu, wenn jemand die Liste überhaupt benutzt
    return wie < 11 ? out : out.concat(C.of("jp").SOURCES.filter((k) => !ROW.gl[k.n] && !da.has(k.n)).map(mkRow));
  }
  const rows = (S, r) => ((r || reg(S)) === "jp" ? S.jp || nachJapan(S.sources) : S.sources);
  const setRows = (S, list) => { S[reg(S) === "jp" ? "jp" : "sources"] = list; };
  // Den Server wechseln. true = es war bisher der andere. Wer als Kosten pro Zug den Preis des einen Servers eingetragen hat, bekommt den des anderen
  function server(S, r) {
    const alt = core(S), neu = C.of(r), c = read(ROLL); if (alt === neu) return false;
    // Hat heute() den eingetragenen Stand nur weitergerechnet, gilt wieder der eingetragene: Auch die Tage seitdem bringen, was es auf dem neuen Server gibt.
    // Mit OK bestätigt (rolled ist dann null) bleibt die Zahl stehen
    if (S.rolled !== null && c && c.base && JSON.stringify(c.now) === JSON.stringify(teil(S))) { Object.assign(S, JSON.parse(c.base)); delete S.rolled; }
    S.ev.reg = neu.server; if (+S.pull === alt.COST.sp) S.pull = neu.COST.sp;
    if (neu.server === "jp" && !S.jp) S.jp = nachJapan(S.sources); return true;
  }
  // Zeilen der Tabelle für den Kern; Tickets der bekannten Quellen kommen über den Namen dazu
  // „Vorsichtig“ (S.careful): Zeilen, die vom Spieler abhängen (v), zählen nicht. Wer dort selbst einen Betrag eingetragen hat, meint ihn: Der zählt
  const skipped = (S, s, r) => { const k = ROW[r || reg(S)][s.name]; return !!(S.careful && k && k.v && s.amount !== "" && +s.amount === (k.dia || 0)); };
  const sources = (S, r) => rows(S, r).filter((s) => s && s.on && !skipped(S, s, r)).map((s) => { const k = ROW[r || reg(S)][s.name] || {}; return { n: s.name, f: s.freq, day: s.day, a: s.date || heuteIso(), dia: num(s.amount, 1), sp: k.sp || 0, ur: k.ur || 0, mem: k.mem || 0, ev: s.ev || k.ev }; });

  // ---------------------------------------------------------------- Stand öffnen
  const DAY = /^\d{4}-\d\d-\d\d$/, FREQ = ["daily", "20h", "weekly", "biweekly", "monthly", "once"];
  // Pauschalen, die die Events (lib/diaev.js) bis zum letzten bekannten Event ersetzen (18.12.2026)
  const EVSRC = { "Match Streak 2v2": "streak2", "Match Streak 3v3": "streak3", "Character Event": "sp" };
  const KRES = { sp: "spTickets", ur: "ultraTickets", mem: "memoryTickets" }, KINDS = Object.keys(KRES);
  const plus = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const defaults = () => ({ cur: 0, startDate: heuteIso(), todayDone: true, mode: "goal", goal: 5000, pull: "", target: plus(30), sources: preset("gl"), careful: true, v: 3 });
  // Was ohne Zutun passiert, beim Öffnen und wenn woanders gespeichert wurde: Unsinn heilen, alte Fassungen umstellen, neuester Login
  function heal(S) {
    const D = defaults(), today = heuteIso();
    for (const k in D) if (k !== "v" && S[k] === undefined) S[k] = D[k];
    S.careful = S.careful !== false;
    if (!Array.isArray(S.sources)) S.sources = preset("gl");
    for (const k of ["jp", "alt"]) if (S[k] !== undefined && !Array.isArray(S[k])) delete S[k];
    for (const k of ["sources", "jp", "alt"]) if (S[k] && S[k].some((s) => !s || typeof s !== "object")) S[k] = S[k].filter((s) => s && typeof s === "object");
    S.sources.concat(S.jp || [], S.alt || []).forEach((s) => { s.name = String(s.name == null ? "" : s.name).slice(0, 80); if (s.amount !== "") s.amount = num(s.amount, 1); if (s.date && !DAY.test(s.date)) s.date = ""; if (!FREQ.includes(s.freq)) s.freq = "daily"; });
    // Früher blieb beim Tippen eines Datums manchmal ein Tag wie im Jahr 0002 stehen
    if (!(Math.abs(days(String(S.startDate), today)) <= 3660)) S.startDate = today;
    if (!DAY.test(S.target) || S.target < today) S.target = D.target;
    if (S.rolled && !DAY.test(S.rolled.from)) delete S.rolled;
    ["cur", "goal", "pull"].forEach((k) => { if (Number(S[k]) !== Number(S[k])) S[k] = 0; });
    // Charakter-Planer und Banner-Plan: lib/charplan.js (rechnet mit lib/diacore.js, Banner aus lib/release.js)
    if (!S.cp || typeof S.cp !== "object") S.cp = { id: null, goal: "p90", date: "" };
    // Events und Prognosen: lib/diaev.js
    S.ev = Object.assign({ on: true, pred: true, reg: "gl", rank: "", off: {} }, S.ev); if (S.ev.reg !== "jp") S.ev.reg = "gl"; if (!S.ev.off || typeof S.ev.off !== "object") S.ev.off = {};
    S.sources.forEach((s) => { if (s.ev === undefined && EVSRC[s.name]) s.ev = EVSRC[s.name]; });
    // vor lift: gerechnet wird mit den Beträgen von damals. alt = seine Zeilen, wenn der Konto-Abgleich ihn mit einem neueren Stand vereinigt hat (hub/account.js)
    if (!(S.v >= 3) && !vorgabe(S.alt ? Object.assign({}, S, { sources: S.alt }) : S)) S.own = 1;
    delete S.alt;
    lift(S);
    if (reg(S) === "jp" && !S.jp) S.jp = nachJapan(S.sources);
    if (leer(S)) { S.cur = 0; S.startDate = today; S.todayDone = true; delete S.rolled; }
    login(S, tickets(S));
    // Weiter nichts: Dann gelten die Zahlen, die „Worauf sparen?“ bis zum 24.12.2026 für sich behielt, sonst 0. Beide haben keinen Tag, sind also immer von heute
    if (leer(S)) { const a = read(PREFS) || {}, d = firstDay(S); S.cur = num(a.dia); KINDS.forEach((n) => { if (!S.tix[n][0]) S.tix[n] = [n === "sp" ? cnt(a.tix) : 0, d]; }); }
    return S;
  }
  const PREFS = "hfhme:prefs", leer = (S) => !S.own && !S.kontoT;
  /* Bis zum 23.12.2026 speicherte der Rechner schon beim Öffnen: 1.000 Diamanten, die niemand eingetragen hat, und bei jedem Besuch an einem späteren Tag das,
     was seine Zeilen bis dahin ergaben. Genau daran ist so ein Stand zu erkennen. Getippt ist cur ein Text oder eben eine andere Zahl. */
  function vorgabe(S) {
    const r = S.rolled, zahl = r ? r.old : S.cur, bis = r ? r.from : S.startDate, von = S.sources.map((s) => (s.freq === "daily" && s.date) || "9").sort()[0];
    if (S.kontoT || typeof S.cur === "string") return false;
    return zahl === 1000 || (DAY.test(von) && von < bis && C.walk({ start: C.dn(von), done: true, have: { dia: 1000 }, sources: sources(Object.assign({}, S, { careful: false }), "gl") }, C.dn(bis) - 1).dia === zahl);
  }
  // Alte Stände (bis 23.12.2026) auf die neue Liste heben: nur Zeilen, die noch genau die alte Vorgabe haben. Eigene Zeilen und geänderte Beträge bleiben.
  function lift(S) {
    if (S.v >= 2) { S.v = 3; return; }
    const OLD = { "Daily Mission": 60, "Training Program": 85, "Peak Daily Rankings": 30, "Peak Daily Challenge": 15, "Daily Comfort Pack": 10, "Quiz": 10, "Specialty Trial": 520, "Casual Games": 150, "Weekend Bonus": 120, "Weekly Mission": 100, "Instagram": 88, "Triple Clash": 60, "Club Bonus": 50, "Garden Order Goals": 50, "Match Streak 2v2": 960, "Match Streak 3v3": 720, "Character Event": 775, "Check-in Bonus": 50, "Peak Season Rank": 350, "Maintenance": 300, "Triple Clash Rank Up": 280, "Triple Clash Final Rank": 100 };
    let same = 0;
    S.sources.forEach((s) => { const k = s && ROW.gl[s.name]; if (!k || !(s.name in OLD)) return; same++;
      if (Number(s.amount) === OLD[s.name]) s.amount = k.dia || 0;
      if (s.freq === "biweekly" && k.a && s.date && C.dow(C.dn(s.date)) === 3) s.date = k.a; });
    // Quellen, die es in der alten Liste nicht gab (Läden, Exercising ...): nur dazu, wenn jemand die Liste überhaupt benutzt
    if (same >= 11) C.SOURCES.forEach((k) => { if (!(k.n in OLD) && !S.sources.some((s) => s && s.name === k.n)) S.sources.push(mkRow(k)); });
    // Prognosen zählen jetzt mit. Bis 23.12.2026 waren sie aus, ohne dass das jemand gewählt hat
    S.ev.pred = true; S.v = 3;
  }
  const firstDay = (S) => C.iso(C.dn(S.startDate) + (S.todayDone ? 1 : 0)); // erster Tag, dessen Einnahmen beim jetzigen Stand noch zählen
  // Bis 24.12.2026 standen die Tickets ohne Tag beim Pull-Planer, davor beim Charakter-Planer
  function tickets(S) {
    const neu = !S.tix || typeof S.tix !== "object", today = heuteIso(); // Umstieg: Der Login von jetzt ist danach schon eingerechnet
    if (neu) {
      // alt = der Login, den die alte Fassung zuletzt übernommen hat (tixT: Der neue Pull-Planer hat schon gespeichert, kontoT gehört dann ihm).
      // Ihre Tickets können seitdem von Hand geändert sein und gelten weiter, bis ein neuerer Login kommt.
      const p = read(PKEY) || {}, k = read("hfh:konto:res") || {}, alt = +(p.v === 2 || p.tixT !== undefined ? p.tixT : p.kontoT) || 0, old = { sp: p.tix, ur: p.tixU };
      S.tix = {};
      KINDS.forEach((n) => {
        const [z, t] = (k.res && ausLogin(k, KRES[n])) || [], g = +t > 0 ? cnt(z) : null, c = g !== null && (t > alt || old[n] === undefined) ? g : cnt(old[n] || (g === null && n === "sp" ? S.cp.tix : 0));
        S.tix[n] = [c, c === g && (t >= alt || old[n] === undefined) ? iso(new Date(+t)) : firstDay(S)];
      });
    }
    KINDS.forEach((n) => { const [c, d] = Array.isArray(S.tix[n]) ? S.tix[n] : []; S.tix[n] = [cnt(c), Math.abs(days(String(d), today)) <= 3660 ? d : firstDay(S)]; });
    return neu;
  }
  // Konto aus dem Spiel (App "Fly High Hub" / PC-Mitschnitt, 13.12.2026): cc/kontotake.js legt {t: Login-Zeit, res: {diamonds, spTickets, pity, ...}} in
  // "hfh:konto:res"; neuer als der letzte Stand = übernehmen. Startdatum = Tag des Logins, heutige Belohnungen gelten als noch nicht abgeholt.
  // Fehlt dem Login eine Zahl, steht die aus dem Login davor in vor: {Feld: [Zahl, Login-Zeit]}
  const ausLogin = (k, f) => (typeof k.res[f] === "number" ? [k.res[f], +k.t] : (k.vor && Array.isArray(k.vor[f]) && typeof k.vor[f][0] === "number" && k.vor[f]) || null);
  function login(S, had) {
    const k = read("hfh:konto:res"), seit = +S.kontoT || 0; if (!k || !k.res || !(+k.t > seit)) return;
    const nimm = (f, g) => { const x = ausLogin(k, f); if (x && +x[1] > seit) g(x[0], iso(new Date(+x[1]))); }; S.kontoT = +k.t;
    const wo = /^(gl|na|jp):/.exec(k.acc); if (wo) server(S, wo[1] === "jp" ? "jp" : "gl"); // Der Login weiß, auf welchem Server das Konto spielt
    nimm("diamonds", (n, d) => { S.cur = num(n); S.startDate = d; S.todayDone = false; delete S.rolled; });
    if (!had) KINDS.forEach((n) => nimm(KRES[n], (z, d) => { S.tix[n] = [cnt(z), d]; }));
  }
  // Pull-Planer: Pity und Gutscheine aus dem neuesten Login. Tickets und Diamanten stehen oben. Bis zu welchem Login ein alter Plan (vor dem 23.12.2026) die
  // Tickets kannte, braucht tickets() auch danach noch, darum bleibt dieser Tag in tixT stehen
  const PKEY = "hfh-pullplan-v1", PSETS = [["kontoT", "pity", "pityU", "pityM", "vc", "vb"]];
  function pity(P) {
    if (P.v !== 2 && P.tixT === undefined) P.tixT = +P.kontoT || 0;
    const k = read("hfh:konto:res"), seit = +P.kontoT || 0;
    if (!seit && P.pity === undefined) { const a = read(PREFS); if (a && cnt(a.pity)) P.pity = Math.min(139, cnt(a.pity)); } // wie oben: früher nur auf „Worauf sparen?“ eingetragen
    if (!k || !k.res || !(+k.t > seit)) return;
    const take = (von, nach, max) => { const x = ausLogin(k, von); if (x && +x[1] > seit) P[nach] = Math.min(x[0], max); };
    take("pity", "pity", 139); take("ultraPity", "pityU", 139); take("memoryPity", "pityM", 99); take("coffeeVouchers", "vc", Infinity); take("bananaVouchers", "vb", Infinity);
    P.kontoT = +k.t;
  }

  // ---------------------------------------------------------------- Rechnen
  // Tickets am Morgen des Tages b (als Nummer), mit den Einnahmen i. Gelten sie erst ab einem späteren Tag, kann das unter 0 sein: Was sie bis dahin
  // bekommen, rechnet der Kern ja noch dazu. Angezeigt wird dann 0.
  function tixAt(S, b, i) {
    const r = {};
    KINDS.forEach((k) => { const [n, d] = S.tix[k], a = C.dn(d), z = a === b ? 0 : C.walk({ start: Math.min(a, b), sources: i.sources, plan: i.plan }, Math.max(a, b) - 1)[k]; r[k] = a < b ? n + z : n - z; });
    return r;
  }
  const tixFrom = (S) => Math.min(...KINDS.map((k) => C.dn(S.tix[k][1])));
  // Eingaben für den Kern. list = Events und Prognosen des Servers in Tabellenzeit; ohne sie zählen nur die Zeilen. r = ein anderer Server als der im Stand
  function input(S, list, pity, r) {
    const c = S.ev, start = C.dn(S.startDate), done = !!S.todayDone, src = sources(S, r);
    const plan = c.on !== false && list ? C.of(r || reg(S)).plan(list, Math.min(start, tixFrom(S)), { rank: c.rank, off: c.off, pred: !!c.pred, careful: !!S.careful }) : null;
    return { start, done, have: Object.assign({ dia: num(S.cur) }, tixAt(S, done ? start + 1 : start, { sources: src, plan })), sources: src, plan, pity: pity || {} };
  }
  /* Bis heute hochrechnen, inp() = die Eingaben zum Stand in S. Weitergerechnet wird jedes Mal von dem Tag, bis zu dem es schon gemacht ist (ROLL, nur auf
     diesem Gerät, läuft nicht mit dem Konto mit, gilt für einen Server): Was vergangen ist, ändert sich nicht mehr, wenn alte Events aus den Daten fallen. */
  const ROLL = "dia-stand-heute", teil = (S) => ({ cur: S.cur, startDate: S.startDate, todayDone: S.todayDone, tix: S.tix });
  function heute(S, inp) {
    const today = heuteIso(), now = () => teil(S), base = JSON.stringify(now()), from = S.startDate, old = num(S.cur), c = read(ROLL), b = C.dn(today);
    if (c && c.base === base && (c.reg || "gl") === reg(S) && c.now && c.now.startDate <= today) Object.assign(S, copy(c.now));
    const i = inp(), h = tixAt(S, b, i);
    KINDS.forEach((k) => { if (C.dn(S.tix[k][1]) < b) S.tix[k] = [cnt(h[k]), today]; });
    if (S.startDate < today) { S.cur = C.stock(i, b - 1).dia; S.startDate = today; S.todayDone = false; }
    if (from < today) S.rolled = { from, old };
    if (JSON.stringify(now()) !== base) try { root.localStorage.setItem(ROLL, JSON.stringify({ base, reg: reg(S), now: now() })); } catch (e) { /* voll oder gesperrt */ }
  }

  const api = { KEY, SETS, PKEY, PSETS, KINDS, PASSES, reg, core, server, rows, setRows, row: (S, n) => ROW[reg(S)][n], mkRow, preset, defaults, copy, read, num, cnt, sources, skipped, leer, heal, pity, firstDay, tixAt, tixFrom, input, heute };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.HFHDiaState = api;
})(typeof window !== "undefined" ? window : globalThis);
