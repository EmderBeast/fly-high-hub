/* Pull-Planer im Diamanten-Rechner (13.12.2026, Idee nach valkren.app "Economy"; Simulation 16.12.2026):
   Kommende SP-Banner (Global) untereinander, je Banner "Will ich": 1–5 Kopien oder "bis Zug 200" (Gratis-Kopie).
   Simuliert die Züge (Monte Carlo, fester Seed): SP-Tickets zuerst, Pity läuft über alle SP-Banner weiter und fängt nach jedem SP-Treffer bei 0 an.
   Banner-Meilensteine aus lotterytimerewardconfig (Global, SP-Banner Typ 13): Zug 10 = 2 SP-Tickets, Zug 50 = 5 SP-Tickets,
   Zug 200 = Gratis-Kopie des Banner-Spielers (setzt die Pity nicht zurück), Kaffeemilch-Gutscheine bei 160/240/280/320/360.
   Diamanten am letzten Banner-Tag kommen aus dem Diamanten-Rechner (Stand + Einnahmen), davon gehen die Ausgaben des Laufs ab.
   Banner: Release-Plan (Global-Daten, Start 06:00 UTC); ohne Global-Datum ≈ geschätzt aus dem Japan-Abstand. */
(function () {
  "use strict";
  const KEY = "hfh-pullplan-v1", PULL = 150, CAP = 140, RUNS = 4000, SPARK = 200;
  const MS_TIX = { 10: 2, 50: 5 }, MS_VOUCH = { 160: 5, 240: 2, 280: 3, 320: 5, 360: 5 };
  const OPTS = ["1", "2", "3", "4", "5", "200"];
  const T = {
    de: { game: (d) => `Tickets, Pity und Diamanten aus dem Spiel übernommen (Login ${d}). Wieder lesen: App „Fly High Hub“ → Konto jetzt lesen.`, live: "läuft", h: "Pull-Planer: Züge für kommende Banner simulieren",
      intro: "Wähl bei jedem Banner, wie viele Kopien du willst. Der Planer spielt deine Züge 4.000-mal durch: mit deiner Pity, die über alle SP-Banner weiterläuft, deinen Tickets, den Banner-Belohnungen (Zug 10, 50 und die Gratis-Kopie bei Zug 200) und den Diamanten, die du bis zum Banner-Ende hast.",
      tix: "SP-Tickets schon da", pity: "Pity jetzt (Züge seit dem letzten SP)", res: "Diamanten-Reserve (nie darunter)",
      o: { "1": "1 Kopie", "2": "2 Kopien", "3": "3 Kopien", "4": "4 Kopien", "5": "5 Kopien", "200": "Bis Zug 200 (Gratis-Kopie)" },
      date: "Start", ban: "Banner", want: "Will ich", chance: "Chance", copies: "Ø Kopien", pulls: "Züge Ø (Pech)", cost: "Ø Diamanten", pa: "Pity danach", bal: "Stand danach", nw: "NEU", rr: "RERUN", est: "geschätzt",
      sum: (p, n) => `Chance, dass du alle ${n} Wunsch-Banner schaffst: ${p}`, none: "Noch nichts gewählt. Wähl oben bei „Will ich“ die Kopien.", end: "Endstand Ø", endLo: "mit Pech (10 %)", spend: "Ausgaben Ø",
      flow: "Diamanten-Verlauf (Stand nach jedem Banner: Linie = typisch, gestrichelt = mit Pech)", balTip: "typisch · mit Pech (10 % der Läufe schlechter)",
      try: "🎲 Probelauf: einmal ziehen", tryH: "Probelauf (ein zufälliger Durchgang)", tryAgain: "🎲 Nochmal",
      hit: (n) => `SP bei Zug ${n}`, spark: "Gratis-Kopie bei Zug 200", noCopy: "keine Kopie", broke: "Diamanten alle", got: (a, b) => `${a}/${b} Kopien`, gotS: (n, c) => `${n}/200 Züge, ${c} Kopien`, used: (z, d) => `${z} Züge, ${d} 💎`, vouch: (v) => `${v} Kaffeemilch-Gutscheine`, tixGot: (n) => `+${n} SP-Tickets`,
      note: "Regeln aus den Spieldateien: 1 Zug = 150 Diamanten = 1 SP-Ticket, 0,1 % pro Zug, ab Zug 91 +0,32 % je Zug, Zug 140 sicher. Die Pity zählt über alle SP-Banner weiter und beginnt nach jedem SP-Treffer neu. Jedes SP-Banner zählt deine Züge dort: Zug 10 = 2 SP-Tickets, Zug 50 = 5 SP-Tickets, Zug 200 = eine Gratis-Kopie des Spielers (die Pity läuft dabei weiter), Kaffeemilch-Gutscheine bei Zug 160, 240, 280, 320 und 360. Gezogen wird, bis die Kopien da sind oder Diamanten und Tickets alle sind. Gespeichert nur in diesem Browser.",
      none2: "Keine kommenden SP-Banner in den Daten." },
    en: { game: (d) => `Tickets, pity and diamonds taken from the game (login ${d}). Read again: app "Fly High Hub" → Read account now.`, live: "live", h: "Pull planner: simulate pulls for upcoming banners",
      intro: "Pick how many copies you want on each banner. The planner plays your pulls 4,000 times: with your pity carrying over between SP banners, your tickets, the banner rewards (pull 10, 50 and the free copy at pull 200) and the diamonds you have by the end of each banner.",
      tix: "SP tickets you have", pity: "Pity now (pulls since your last SP)", res: "Diamond reserve (never go below)",
      o: { "1": "1 copy", "2": "2 copies", "3": "3 copies", "4": "4 copies", "5": "5 copies", "200": "Up to pull 200 (free copy)" },
      date: "Start", ban: "Banner", want: "Want", chance: "Chance", copies: "Avg copies", pulls: "Pulls avg (unlucky)", cost: "Avg diamonds", pa: "Pity after", bal: "Balance after", nw: "NEW", rr: "RERUN", est: "estimate",
      sum: (p, n) => `Chance to get all ${n} wanted banners: ${p}`, none: "Nothing picked yet. Choose copies under “Want” above.", end: "Final balance avg", endLo: "unlucky (10%)", spend: "Spending avg",
      flow: "Diamond flow (balance after each banner: line = typical, dashed = unlucky)", balTip: "typical · unlucky (10% of runs are worse)",
      try: "🎲 Test run: pull once", tryH: "Test run (one random playthrough)", tryAgain: "🎲 Again",
      hit: (n) => `SP at pull ${n}`, spark: "free copy at pull 200", noCopy: "no copy", broke: "out of diamonds", got: (a, b) => `${a}/${b} copies`, gotS: (n, c) => `${n}/200 pulls, ${c} copies`, used: (z, d) => `${z} pulls, ${d} 💎`, vouch: (v) => `${v} coffee milk vouchers`, tixGot: (n) => `+${n} SP tickets`,
      note: "Rules from the game files: 1 pull = 150 diamonds = 1 SP ticket, 0.1% per pull, +0.32% per pull from pull 91, pull 140 guaranteed. Pity carries over between SP banners and restarts after every SP hit. Each SP banner counts your pulls on it: pull 10 = 2 SP tickets, pull 50 = 5 SP tickets, pull 200 = a free copy of the player (pity keeps running), coffee milk vouchers at pulls 160, 240, 280, 320 and 360. You pull until you have the copies or run out of diamonds and tickets. Saved in this browser only.",
      none2: "No upcoming SP banners in the data." },
    es: { game: (d) => `Tickets, pity y diamantes tomados del juego (login ${d}). Volver a leer: app "Fly High Hub" → Read account now.`, live: "activo", h: "Planificador: simula tiradas para banners futuros",
      intro: "Elige cuántas copias quieres en cada banner. El planificador juega tus tiradas 4.000 veces: con tu pity que sigue entre banners SP, tus tickets, las recompensas del banner (tirada 10, 50 y la copia gratis en la 200) y los diamantes que tendrás al final de cada banner.",
      tix: "Tickets SP que tienes", pity: "Pity actual (tiradas desde tu último SP)", res: "Reserva de diamantes (nunca por debajo)",
      o: { "1": "1 copia", "2": "2 copias", "3": "3 copias", "4": "4 copias", "5": "5 copias", "200": "Hasta la tirada 200 (copia gratis)" },
      date: "Inicio", ban: "Banner", want: "Lo quiero", chance: "Probab.", copies: "Copias Ø", pulls: "Tiradas Ø (mala suerte)", cost: "Diamantes Ø", pa: "Pity después", bal: "Saldo después", nw: "NUEVO", rr: "RERUN", est: "estimado",
      sum: (p, n) => `Probabilidad de conseguir los ${n} banners deseados: ${p}`, none: "Aún no elegiste nada. Elige copias en „Lo quiero“.", end: "Saldo final Ø", endLo: "mala suerte (10 %)", spend: "Gasto Ø",
      flow: "Flujo de diamantes (saldo tras cada banner: línea = típico, discontinua = mala suerte)", balTip: "típico · mala suerte (10 % de las pruebas peor)",
      try: "🎲 Prueba: tirar una vez", tryH: "Prueba (una partida al azar)", tryAgain: "🎲 Otra vez",
      hit: (n) => `SP en la tirada ${n}`, spark: "copia gratis en la tirada 200", noCopy: "sin copia", broke: "sin diamantes", got: (a, b) => `${a}/${b} copias`, gotS: (n, c) => `${n}/200 tiradas, ${c} copias`, used: (z, d) => `${z} tiradas, ${d} 💎`, vouch: (v) => `${v} vales de leche con café`, tixGot: (n) => `+${n} tickets SP`,
      note: "Reglas de los archivos del juego: 1 tirada = 150 diamantes = 1 ticket SP, 0,1 % por tirada, +0,32 % por tirada desde la 91, la 140 garantizada. El pity sigue entre banners SP y vuelve a 0 tras cada SP. Cada banner SP cuenta tus tiradas en él: tirada 10 = 2 tickets SP, tirada 50 = 5 tickets SP, tirada 200 = una copia gratis del jugador (el pity sigue), vales de leche con café en las tiradas 160, 240, 280, 320 y 360. Se tira hasta tener las copias o quedarse sin diamantes y tickets. Se guarda solo en este navegador.",
      none2: "No hay banners SP próximos en los datos." },
    fr: { game: (d) => `Tickets, pity et diamants repris du jeu (connexion ${d}). Relire : app « Fly High Hub » → Read account now.`, live: "en cours", h: "Planificateur : simule tes tirages sur les bannières à venir",
      intro: "Choisis combien de copies tu veux sur chaque bannière. Le planificateur joue tes tirages 4 000 fois : avec ton pity qui continue d'une bannière SP à l'autre, tes tickets, les récompenses de bannière (tirage 10, 50 et la copie gratuite au tirage 200) et les diamants que tu auras à la fin de chaque bannière.",
      tix: "Tickets SP que tu as", pity: "Pity actuel (tirages depuis ton dernier SP)", res: "Réserve de diamants (jamais en dessous)",
      o: { "1": "1 copie", "2": "2 copies", "3": "3 copies", "4": "4 copies", "5": "5 copies", "200": "Jusqu'au tirage 200 (copie gratuite)" },
      date: "Début", ban: "Bannière", want: "Je veux", chance: "Chance", copies: "Copies Ø", pulls: "Tirages Ø (malchance)", cost: "Diamants Ø", pa: "Pity après", bal: "Solde après", nw: "NOUVEAU", rr: "RERUN", est: "estimation",
      sum: (p, n) => `Chance d'obtenir les ${n} bannières voulues : ${p}`, none: "Rien de choisi. Choisis des copies sous « Je veux ».", end: "Solde final Ø", endLo: "malchance (10 %)", spend: "Dépenses Ø",
      flow: "Évolution des diamants (solde après chaque bannière : ligne = typique, pointillés = malchance)", balTip: "typique · malchance (10 % des essais pires)",
      try: "🎲 Essai : tirer une fois", tryH: "Essai (une partie au hasard)", tryAgain: "🎲 Encore",
      hit: (n) => `SP au tirage ${n}`, spark: "copie gratuite au tirage 200", noCopy: "aucune copie", broke: "plus de diamants", got: (a, b) => `${a}/${b} copies`, gotS: (n, c) => `${n}/200 tirages, ${c} copies`, used: (z, d) => `${z} tirages, ${d} 💎`, vouch: (v) => `${v} bons de lait au café`, tixGot: (n) => `+${n} tickets SP`,
      note: "Règles des fichiers du jeu : 1 tirage = 150 diamants = 1 ticket SP, 0,1 % par tirage, +0,32 % par tirage dès le 91e, 140e garanti. Le pity continue d'une bannière SP à l'autre et repart à 0 après chaque SP. Chaque bannière SP compte tes tirages : tirage 10 = 2 tickets SP, tirage 50 = 5 tickets SP, tirage 200 = une copie gratuite du joueur (le pity continue), bons de lait au café aux tirages 160, 240, 280, 320 et 360. On tire jusqu'à avoir les copies ou plus de diamants ni tickets. Enregistré dans ce navigateur uniquement.",
      none2: "Aucune bannière SP à venir dans les données." },
    pt: { game: (d) => `Tickets, pity e diamantes trazidos do jogo (login ${d}). Ler de novo: app "Fly High Hub" → Read account now.`, live: "ativo", h: "Planejador: simule giros para banners futuros",
      intro: "Escolha quantas cópias você quer em cada banner. O planejador joga seus giros 4.000 vezes: com o pity que continua entre banners SP, seus tickets, as recompensas do banner (giro 10, 50 e a cópia grátis no giro 200) e os diamantes que você terá no fim de cada banner.",
      tix: "Tickets SP que você tem", pity: "Pity atual (giros desde o último SP)", res: "Reserva de diamantes (nunca abaixo)",
      o: { "1": "1 cópia", "2": "2 cópias", "3": "3 cópias", "4": "4 cópias", "5": "5 cópias", "200": "Até o giro 200 (cópia grátis)" },
      date: "Início", ban: "Banner", want: "Quero", chance: "Chance", copies: "Cópias Ø", pulls: "Giros Ø (azar)", cost: "Diamantes Ø", pa: "Pity depois", bal: "Saldo depois", nw: "NOVO", rr: "RERUN", est: "estimado",
      sum: (p, n) => `Chance de conseguir os ${n} banners desejados: ${p}`, none: "Nada escolhido ainda. Escolha cópias em „Quero“.", end: "Saldo final Ø", endLo: "azar (10 %)", spend: "Gastos Ø",
      flow: "Fluxo de diamantes (saldo após cada banner: linha = típico, tracejado = azar)", balTip: "típico · azar (10 % das rodadas pior)",
      try: "🎲 Teste: girar uma vez", tryH: "Teste (uma rodada aleatória)", tryAgain: "🎲 De novo",
      hit: (n) => `SP no giro ${n}`, spark: "cópia grátis no giro 200", noCopy: "nenhuma cópia", broke: "sem diamantes", got: (a, b) => `${a}/${b} cópias`, gotS: (n, c) => `${n}/200 giros, ${c} cópias`, used: (z, d) => `${z} giros, ${d} 💎`, vouch: (v) => `${v} vales de leite com café`, tixGot: (n) => `+${n} tickets SP`,
      note: "Regras dos arquivos do jogo: 1 giro = 150 diamantes = 1 ticket SP, 0,1 % por giro, +0,32 % por giro a partir do 91, o 140 garantido. O pity continua entre banners SP e recomeça após cada SP. Cada banner SP conta seus giros nele: giro 10 = 2 tickets SP, giro 50 = 5 tickets SP, giro 200 = uma cópia grátis do jogador (o pity continua), vales de leite com café nos giros 160, 240, 280, 320 e 360. Gira-se até ter as cópias ou acabarem diamantes e tickets. Salvo só neste navegador.",
      none2: "Nenhum banner SP futuro nos dados." } };
  const L = () => { const l = (document.documentElement.lang || "en").slice(0, 2); return T[l] ? l : "en"; };
  const t = () => T[L()];
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nf = () => new Intl.NumberFormat(L());
  const pct = (v) => new Intl.NumberFormat(L(), { style: "percent", maximumFractionDigits: v > 0.995 && v < 1 ? 1 : 0 }).format(v);
  let P; try { P = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { P = null; }
  if (!P || typeof P !== "object") P = { want: {}, tix: 0, pity: 0 };
  if (!P.want || typeof P.want !== "object") P.want = {};
  // alte Fassung (13.12.): Ziel Durchschnitt/90 %/Garantie je Banner -> jetzt 1 Kopie
  for (const k in P.want) if (!OPTS.includes(String(P.want[k]))) P.want[k] = "1";
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} };
  // SP-Tickets und Pity aus dem Spiel (App "Fly High Hub" / PC-Mitschnitt, cc/kontotake.js -> "hfh:konto:res", 13.12.2026):
  // Item 318 Supreme Recruit Ticket, Pity = Züge seit dem letzten SP der SP-Banner-Gruppe 90 (LotteryInfoS2C share_data).
  function kontoRes() {
    let k = null; try { k = JSON.parse(localStorage.getItem("hfh:konto:res")); } catch (e) {}
    if (!k || !k.res || !(+k.t > (+P.kontoT || 0))) return false;
    if (typeof k.res.spTickets === "number") P.tix = k.res.spTickets;
    if (typeof k.res.pity === "number") P.pity = Math.min(k.res.pity, CAP - 1);
    P.kontoT = +k.t; save(); return true;
  }
  kontoRes();
  addEventListener("storage", (e) => { if (e.key === "hfh:konto:res" && kontoRes()) try { render(); } catch (err) {} });
  const clamp = (v, a, b) => { v = Math.floor(Number(v)); return v !== v ? a : Math.min(b, Math.max(a, v)); };

  // Treffer-Wahrscheinlichkeit beim n-ten Zug seit dem letzten SP
  const HZ = new Float64Array(CAP + 1);
  for (let n = 1; n <= CAP; n++) HZ[n] = n >= CAP ? 1 : Math.min(1, 0.001 + (n > 90 ? 0.0032 * (n - 90) : 0));
  // kleiner Zufallsgenerator mit Seed (gleiche Eingaben = gleiche Zahlen, nichts flackert)
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

  // Ein Banner ziehen. st = {tix, pity, dia}; avail = Diamanten, die man hier ausgeben darf. log = Ereignisse für den Probelauf
  function pullBanner(st, want, avail, R, log) {
    const goal = want === "200" ? Infinity : +want, stopAt = want === "200" ? SPARK : Infinity;
    let n = 0, copies = 0, spent = 0, vouch = 0, broke = false;
    while (copies < goal && n < stopAt) {
      if (st.tix > 0) st.tix--; else if (avail - spent >= PULL) spent += PULL; else { broke = true; break; }
      n++; st.pity++;
      if (R() < HZ[st.pity]) { copies++; if (log) log.push(["hit", n]); st.pity = 0; }
      if (MS_TIX[n]) { st.tix += MS_TIX[n]; if (log) log.push(["tix", MS_TIX[n]]); }
      if (MS_VOUCH[n]) vouch += MS_VOUCH[n];
      if (n === SPARK) { copies++; if (log) log.push(["spark", n]); }
    }
    return { n, copies, spent, vouch, broke, ok: want === "200" ? n >= SPARK : copies >= goal };
  }

  const isoUTC = (ms) => { const d = new Date(ms); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const glT = (s) => Date.parse(s.length <= 10 ? s + "T06:00Z" : s + "Z") + (/:59$/.test(s) ? 6e4 : 0);
  function rows() {
    const R = window.HFH_REL; if (!R) return [];
    const now = Date.now(), first = {}, out = [];
    R.gl.forEach((b) => b.c.forEach((id) => { const x = glT(b.s); if (!(first[id] <= x)) first[id] = x; }));
    R.gl.filter((b) => b.kind === "SP" && glT(b.e || b.s) > now).forEach((b) => b.c.forEach((id) => {
      const s = glT(b.s), e = glT(b.e || b.s);
      out.push({ k: b.id + "-" + id, id, s, on: s <= now, last: isoUTC(e - 864e5 / 2), title: (b.name[L()] || b.name.en || ""), rr: first[id] < s, est: false });
    }));
    const W = window.HFHW, have = new Set(out.map((r) => r.id));
    if (W && W.relChars) W.relChars().filter((c) => c.r === "SP" && !c.gl && c.glEst && !have.has(c.id)).forEach((c) => {
      const s = glT(c.glEst.slice(0, 10)); out.push({ k: "est-" + c.id, id: c.id, s, last: isoUTC(s + 13.5 * 864e5), title: "", rr: false, est: true });
    });
    return out.sort((a, b) => a.s - b.s || a.id - b.id).slice(0, 24);
  }
  const nameOf = (id) => (window.HFHW && window.HFHW.charName ? window.HFHW.charName(id) : String(id));
  const fmtD = (ms) => new Date(ms).toLocaleDateString(L(), { day: "2-digit", month: "2-digit", year: "2-digit" });

  // Alle Banner der Reihe nach, RUNS-mal (oder einmal mit Protokoll für den Probelauf)
  function simulate(list, base, runs, seed, withLog) {
    const R = rng(seed), m = list.length, wantIdx = list.map((r, i) => (P.want[r.k] ? i : -1)).filter((i) => i >= 0);
    const acc = list.map(() => ({ ok: 0, copies: 0, n: 0, ns: [], spent: 0, pity: 0, bal: [] }));
    let allOk = 0, logs = null;
    const tix0 = clamp(P.tix, 0, 99999), pity0 = clamp(P.pity, 0, CAP - 1), reserve = clamp(P.res, 0, 1e9);
    for (let run = 0; run < runs; run++) {
      const st = { tix: tix0, pity: pity0 }; let spent = 0, all = true; if (withLog) logs = [];
      for (let i = 0; i < m; i++) {
        const w = P.want[list[i].k], a = acc[i];
        if (w) {
          const log = withLog ? [] : null, r = pullBanner(st, w, base[i] - spent - reserve, R, log);
          spent += r.spent; if (r.ok) a.ok++; else all = false;
          a.copies += r.copies; a.n += r.n; a.ns.push(r.n); a.spent += r.spent; a.pity += st.pity;
          if (withLog) logs.push({ i, r, log, pity: st.pity });
        }
        a.bal.push(base[i] - spent);
      }
      if (all) allOk++;
    }
    const q = (arr, p) => { const s = Float64Array.from(arr).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };
    return { runs, all: wantIdx.length ? allOk / runs : null, wantN: wantIdx.length, logs,
      rows: acc.map((a) => ({ ok: a.ok / runs, copies: a.copies / runs, n: a.n / runs, n90: a.ns.length ? q(a.ns, 0.9) : 0, spent: a.spent / runs, pity: a.pity / runs, mid: q(a.bal, 0.5), lo: q(a.bal, 0.1), avg: a.bal.reduce((x, y) => x + y, 0) / runs })) };
  }

  let tryRun = null; // letzter Probelauf {seed}
  function render() {
    const box = document.getElementById("ppPanel"), D = window.HFHDia; if (!box || !D) return;
    const x = t(), N = nf(), list = rows();
    if (!list.length) { box.innerHTML = `<h2>${x.h}</h2><p class="hint">${x.none2}</p>`; return; }
    const base = list.map((r) => Math.round(D.balanceOn(r.last)));
    const S = simulate(list, base, RUNS, 20261216, false);
    const body = list.map((r, i) => {
      const g = P.want[r.k] || "", s = S.rows[i];
      const cls = g ? (s.ok >= 0.9 ? "ok" : s.ok >= 0.5 ? "mid" : "bad") : "no";
      const sel = `<select data-ppg="${r.k}" aria-label="${esc(x.want)}"><option value="">–</option>${OPTS.map((k) => `<option value="${k}"${g === k ? " selected" : ""}>${esc(x.o[k])}</option>`).join("")}</select>`;
      return `<tr class="pp-${cls}"><td class="nw">${r.on ? `<span class="badge run">${x.live}</span>` : fmtD(r.s)}${r.est ? ` <span class="hint" title="${esc(x.est)}">≈</span>` : ""}</td>
        <td><span class="pp-who"><img src="img/head/${r.id}.webp" alt="" loading="lazy">${esc(nameOf(r.id))}</span><div class="hint">${esc(r.title)} <span class="badge ${r.rr ? "old" : "next"}">${r.rr ? x.rr : x.nw}</span></div></td>
        <td>${sel}</td><td class="num pp-ch">${g ? pct(s.ok) : "–"}</td><td class="num">${g ? N.format(Math.round(s.copies * 10) / 10) : "–"}</td>
        <td class="num">${g ? `${N.format(Math.round(s.n))} <span class="hint">(${N.format(s.n90)})</span>` : "–"}</td><td class="num">${g ? N.format(Math.round(s.spent)) : "–"}</td>
        <td class="num">${g ? N.format(Math.round(s.pity)) : "–"}</td>
        <td class="num pp-bal" title="${esc(x.balTip)}">${N.format(Math.round(s.mid))}${g && s.lo < s.mid ? `<div class="hint">${N.format(Math.round(s.lo))}</div>` : ""}</td></tr>`;
    }).join("");
    const last = S.rows[S.rows.length - 1], spentAll = S.rows.reduce((a, s) => a + s.spent, 0);
    const sum = S.wantN ? `<div class="pp-sum ${S.all >= 0.9 ? "good" : S.all >= 0.5 ? "midt" : "badt"}"><b>${x.sum(pct(S.all), S.wantN)}</b><span>${x.spend}: ${N.format(Math.round(spentAll))} · ${x.end}: ${N.format(Math.round(last.avg))} · ${x.endLo}: ${N.format(Math.round(last.lo))}</span></div>` : `<p class="hint">${x.none}</p>`;
    box.innerHTML = `<h2>${x.h}</h2><p class="hint" style="margin-top:0">${x.intro}</p>
      <div class="cp-grid"><label class="field"><span>${x.tix}</span><input type="number" min="0" step="1" data-pp="tix" value="${clamp(P.tix, 0, 99999)}"></label>
        <label class="field"><span>${x.pity}</span><input type="number" min="0" max="139" step="1" data-pp="pity" value="${clamp(P.pity, 0, CAP - 1)}"></label>
        <label class="field"><span>${x.res}</span><input type="number" min="0" step="150" data-pp="res" value="${clamp(P.res, 0, 1e9)}"></label></div>${P.kontoT ? `<p class="hint">${x.game(new Date(P.kontoT).toLocaleString(L(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }))}</p>` : ""}
      ${sum}${chart(list, S, x)}
      <div class="tablewrap"><table class="bp pp-tbl"><thead><tr><th>${x.date}</th><th>${x.ban}</th><th>${x.want}</th><th class="num">${x.chance}</th><th class="num">${x.copies}</th><th class="num">${x.pulls}</th><th class="num">${x.cost}</th><th class="num">${x.pa}</th><th class="num">${x.bal}</th></tr></thead><tbody>${body}</tbody></table></div>
      ${S.wantN ? `<div class="pp-try"><button class="btn" type="button" data-pptry>${tryRun ? x.tryAgain : x.try}</button>${tryRun ? tryHtml(list, base, x) : ""}</div>` : ""}
      <p class="note">${x.note}</p>`;
  }
  function tryHtml(list, base, x) {
    const N = nf(), S = simulate(list, base, 1, tryRun.seed, true);
    const li = S.logs.map(({ i, r, log, pity }) => {
      const ev = log.filter((e) => e[0] !== "tix").map((e) => (e[0] === "hit" ? x.hit(e[1]) : x.spark));
      const tx = log.filter((e) => e[0] === "tix").reduce((a, e) => a + e[1], 0);
      const g = P.want[list[i].k];
      return `<li class="${r.ok ? "ok" : "bad"}"><b>${esc(nameOf(list[i].id))}</b> · ${r.ok ? "✅" : "❌"} ${g === "200" ? x.gotS(r.n, r.copies) : x.got(r.copies, +g)} — ${ev.length ? ev.join(", ") : x.noCopy}${r.broke ? ` · ${x.broke}` : ""}
        <div class="hint">${x.used(N.format(r.n), N.format(r.spent))}${tx ? ` · ${x.tixGot(tx)}` : ""}${r.vouch ? ` · ${x.vouch(r.vouch)}` : ""} · ${x.pa}: ${pity}</div></li>`;
    }).join("");
    return `<h3>${x.tryH}</h3><ul class="pp-trylist">${li}</ul>`;
  }
  function chart(list, S, x) {
    const pts = S.rows.map((s, i) => ({ mid: s.mid, lo: s.lo, w: !!P.want[list[i].k], ok: s.ok }));
    if (pts.length < 2) return "";
    const W = 640, H = 150, pad = 8, lo = Math.min(0, ...pts.map((p) => p.lo)), hi = Math.max(1, ...pts.map((p) => p.mid));
    const X = (i) => pad + i * (W - 2 * pad) / (pts.length - 1), Y = (v) => H - 18 - (v - lo) / (hi - lo) * (H - 30);
    const path = (k) => pts.map((p, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(p[k]).toFixed(1)).join(" ");
    const line = path("mid");
    return `<div class="pp-chart"><div class="hint">${x.flow}</div><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(x.flow)}">
      ${lo < 0 ? `<line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="#ff6b6b" stroke-dasharray="4 4" stroke-width="1"/>` : ""}
      <path d="${line} L ${X(pts.length - 1)} ${H - 18} L ${X(0)} ${H - 18} Z" fill="rgba(70,224,220,.12)"/><path d="${line}" fill="none" stroke="#46e0dc" stroke-width="2"/>
      <path d="${path("lo")}" fill="none" stroke="#f5a524" stroke-width="1.5" stroke-dasharray="5 4"/>
      ${pts.map((p, i) => p.w ? `<circle cx="${X(i)}" cy="${Y(p.mid)}" r="4" fill="${p.ok >= 0.9 ? "#5fe3a1" : p.ok >= 0.5 ? "#f5a524" : "#ff6b6b"}"/>` : "").join("")}
      <text x="${W - 4}" y="12" text-anchor="end" fill="#9fb8bf" font-size="11">${nf().format(Math.round(hi))}</text></svg></div>`;
  }
  document.addEventListener("change", (e) => {
    const g = e.target.closest && e.target.closest("[data-ppg]");
    if (g) { if (g.value) P.want[g.dataset.ppg] = g.value; else delete P.want[g.dataset.ppg]; save(); render(); }
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest && e.target.closest("[data-pptry]")) { tryRun = { seed: (Math.random() * 4294967296) >>> 0 }; render(); }
  });
  document.addEventListener("input", (e) => {
    const f = e.target.closest && e.target.closest("[data-pp]"); if (!f) return;
    const k = f.dataset.pp; P[k] = k === "pity" ? clamp(f.value, 0, CAP - 1) : clamp(f.value, 0, k === "res" ? 1e9 : 99999); save();
    clearTimeout(render.t); render.t = setTimeout(() => { const a = document.activeElement && document.activeElement.dataset.pp; render(); if (a) { const el = document.querySelector(`[data-pp="${a}"]`); if (el) { el.focus(); const v = el.value; el.value = ""; el.value = v; } } }, 350);
  });
  // Bei jeder Änderung im Diamanten-Rechner (Stand, Einnahmen, Sprache) mitrechnen
  const prev = window.HFHcp;
  window.HFHcp = function () { if (prev) prev.apply(this, arguments); try { render(); } catch (e) { console.warn("pullplan", e); } };
  // für Tests (Node/Konsole)
  window.HFHPullSim = { pullBanner, rng, HZ };
  const st = document.createElement("style");
  st.textContent = "#ppPanel .pp-tbl td{vertical-align:middle}#ppPanel .pp-who{display:inline-flex;align-items:center;gap:8px;font-weight:700}#ppPanel .pp-who img{width:28px;height:28px;border-radius:6px;object-fit:cover}" +
    "#ppPanel select{min-width:190px}#ppPanel tr.pp-ok .pp-ch{color:#5fe3a1;font-weight:800}#ppPanel tr.pp-mid .pp-ch{color:#f5a524;font-weight:800}#ppPanel tr.pp-bad .pp-ch{color:#ff6b6b;font-weight:800}#ppPanel tr.pp-bad{background:rgba(255,107,107,.07)}" +
    "#ppPanel .pp-bal .hint{font-size:.78em;color:#f5a524}" +
    "#ppPanel .pp-sum{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;padding:10px 12px;border-radius:10px;margin:10px 0;border:1px solid}#ppPanel .pp-sum.good{border-color:#5fe3a1;background:rgba(95,227,161,.08)}#ppPanel .pp-sum.midt{border-color:#f5a524;background:rgba(245,165,36,.08)}#ppPanel .pp-sum.badt{border-color:#ff6b6b;background:rgba(255,107,107,.08)}" +
    "#ppPanel .pp-chart svg{width:100%;height:150px;display:block}#ppPanel .pp-chart{margin:6px 0 12px}" +
    "#ppPanel .pp-try{margin:12px 0}#ppPanel .pp-try h3{margin:12px 0 6px}#ppPanel .pp-trylist{list-style:none;padding:0;margin:0;display:grid;gap:6px}#ppPanel .pp-trylist li{padding:8px 10px;border-radius:8px;border-left:3px solid #5fe3a1;background:rgba(255,255,255,.03)}#ppPanel .pp-trylist li.bad{border-left-color:#ff6b6b}";
  document.head.appendChild(st);
  render();
})();
