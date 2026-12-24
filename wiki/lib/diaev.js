/* Events im Diamanten-Rechner (18.12.2026, Emder: "im diamond calculator sollen auch die events mit einberechnet werden",
   dazu "mach das man dort auch die predictions aus und an machen kann").
   Liest die Events aus lib/events.js (über HFHW.evList, dieselbe Liste wie die Events-Seite, auf Wunsch mit Prognosen 🔮)
   und schreibt dem Rechner Diamanten (108), SP-Tickets (318) und UR-Tickets (240) gut, die man GRATIS bekommt:
   - Check-in gratis (signFree / Fest-Check-in signFest): Tag N = N-ter Event-Tag
   - Sterne-Belohnungen (Match Streak, SP-Event): gleichmäßig über die Event-Tage verteilt, letzte Stufe am letzten Tag
   - Erste Siege aller Stufen (stages): am letzten Tag
   - Rang-Belohnungen (SP-Event, Freiheits-Meisterschaft): nach "Dein Rang" (leer = unterste Stufe, die jeder bekommt), am letzten Tag
   - Chain Pack: nur die Gratis-Stufen vor dem ersten Kauf, am ersten Tag
   - SP-Event-Shop: 5 SP-Tickets für Event-Münzen (goodsconfig, Währung 323, je SP-Event Limit 5; Global 150, JP 300 Münzen je Ticket), am 2. Tag
   Nicht eingerechnet: Premium-Check-in, Vorbesteller-/Chain-Kaufstufen, Pässe, Rückzahlungs-Box, Glückstüten, Zufalls-Pools (Schatzsuche, Lucky Gacha), Gipfel-Turnier.
   Pauschalen im Rechner ("Match Streak 2v2/3v3", "Character Event") zählen an Tagen, an denen ein Event dieser Art läuft, nicht; davor, danach und in Lücken weiter.
   Rechnen: window.HFHDiaEv (Browser) bzw. module.exports.credits (Node, für Tests und den HFH Client). */
(function (root) {
  "use strict";
  const DIA = 108, SPT = 318, URT = 240, SHOP_SP = 5;
  const FREE = new Set(["signFree", "signFest", "stars", "stages", "rank", "chain"]);
  const p2 = (n) => String(n).padStart(2, "0");
  const isoOf = (d) => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
  const dOf = (s) => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
  const addD = (s, n) => { const d = dOf(s); d.setDate(d.getDate() + n); return isoOf(d); };
  const span = (a, b) => Math.round((dOf(b) - dOf(a)) / 864e5);
  // Pauschale im Rechner, die dieses Event ersetzt
  const srcKey = (e) => e.k === "streak" ? (e.sub === 3 ? "streak3" : e.sub === 2 ? "streak2" : "") : e.k === "sp" ? "sp" : "";
  const evKey = (e) => e.k + "|" + String(e.s0 || e.s).slice(0, 16) + "|" + ((e.n && (e.n.en || e.n.de || e.n.ja)) || e.char || "");

  // Gutschriften eines Events: [{d, dia, sp, ur, why}] (d = Datum in der Zeitzone, in der e.s/e.e stehen)
  function credits(e, opt) {
    opt = opt || {};
    const out = [], s = String(e.s).slice(0, 10), end = String(e.e || e.s).slice(0, 10);
    if (!s || !end || end >= "2040") return out;
    const D = Math.max(1, span(s, end) + 1), last = addD(s, D - 1);
    const add = (d, items, why) => { const c = { d: d > last ? last : d, dia: 0, sp: 0, ur: 0, why };
      for (const [id, n] of items || []) { if (id === DIA) c.dia += n; else if (id === SPT) c.sp += n; else if (id === URT) c.ur += n; }
      if (c.dia || c.sp || c.ur) out.push(c); };
    for (const sec of e.sec || []) {
      if (!FREE.has(sec.t)) continue;
      const rows = sec.rows || [];
      if (sec.t === "signFree" || sec.t === "signFest") rows.forEach(([l, it]) => add(addD(s, Math.max(0, (+l[1] || 1) - 1)), it, sec.t));
      else if (sec.t === "stars") rows.forEach(([, it], i) => add(addD(s, Math.round((i + 1) / rows.length * (D - 1))), it, "stars"));
      else if (sec.t === "stages") rows.forEach(([, it]) => add(last, it, "stages"));
      else if (sec.t === "rank") { const r = rankRow(rows, opt.rank); if (r) add(last, r[1], "rank"); }
      else if (sec.t === "chain") { for (const [l, it] of rows) { if (l[1] != null && l[1] !== 0) break; add(s, it, "chain"); } }
    }
    if (e.k === "sp" && !opt.noShop) add(addD(s, 1), [[SPT, SHOP_SP]], "shop");
    return out;
  }
  // Rang-Zeile: leer/0 = unterste Stufe, die jeder bekommt (rankRest bzw. letzte Zeile)
  function rankRow(rows, rank) {
    const r = Math.floor(+rank || 0), rest = rows.find((x) => x[0][0] === "rankRest"), ranked = rows.filter((x) => x[0][0] === "rank");
    if (r > 0) { const hit = ranked.find((x) => r >= x[0][1] && r <= x[0][2]); if (hit) return hit; }
    return rest || ranked[ranked.length - 1] || null;
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { credits, rankRow, srcKey, evKey };
  if (typeof document === "undefined") return;

  // ---------------- Browser ----------------
  const T = {
    de: { resTix: (sp, ur, v) => `dazu aus Events: <b>${sp}</b> SP-Tickets${ur ? ` und <b>${ur}</b> UR-Tickets` : ""} (Wert ${v} 💎, im Pull-Planer eingerechnet)`, h: "Events einrechnen", on: "Gratis-Belohnungen aus Events einrechnen", pred: "🔮 Prognosen einrechnen (vorhergesagte Events wie auf der Events-Seite)",
      reg: "Server", gl: "Global", jp: "Japan", rank: "Dein Rang in Event-Ranglisten (leer = unterste Stufe)", ev: "Event", when: "Zeitraum", get: "Gratis", use: "Mit",
      intro: "Der Rechner schreibt dir die Diamanten und Tickets aus kommenden Events gut, die du gratis bekommst: Check-in, Sterne, Rang, Gratis-Stufen der Chain Packs und die 5 SP-Tickets aus dem SP-Event-Shop. Diamanten gehen in den Stand oben, SP- und UR-Tickets in den Pull-Planer.",
      sum: (d, sp, ur, n) => `Bis zum letzten Event (${n} Events): <b>+${d}</b> 💎 · <b>+${sp}</b> SP-Tickets${ur ? ` · <b>+${ur}</b> UR-Tickets` : ""}`,
      repl: (a, d) => `Deine Einnahme „${a}“ wird an allen Tagen, an denen so ein Event läuft (bekannt bis ${d}), durch die Events ersetzt. Davor, danach und in Lücken zählt sie weiter als Pauschale.`,
      replSrc: (d) => `aus Events, solange eins läuft (bis ${d})`, none: "Keine kommenden Events mit Gratis-Diamanten oder Tickets in den Daten.", off: "Aus: Events werden nicht eingerechnet, deine Pauschalen unten zählen wie bisher.",
      pr: "Prognose", live: "läuft", why: { signFree: "Check-in", signFest: "Check-in", stars: "Sterne", stages: "Stufen", rank: "Rang", chain: "Chain Pack gratis", shop: "Event-Shop" },
      sp: "SP-Tickets", ur: "UR-Tickets", data: (d, h) => `Event-Daten aus den Spieldateien vom ${d}, bekannt bis ${h}.`, predH: (h) => ` Mit Prognosen bis ${h}.`,
      note: "Nicht eingerechnet: Premium-Check-in, Kaufstufen (Vorbesteller- und Chain Packs), Pässe, Rückzahlungs-Box, Zufalls-Belohnungen (Schatzsuche, Lucky Gacha) und das Gipfel-Turnier. Sterne werden über die Event-Tage verteilt, Rang-Belohnungen am letzten Tag gutgeschrieben. Prognosen sind Schätzungen (Global-Rhythmus bzw. Japan + Abstand) und können sich verschieben.",
      ppTix: (sp, ur) => `inkl. Tickets aus Events bis zum letzten Banner: +${sp} SP${ur ? `, +${ur} UR` : ""}`, cpTix: (n, k) => `inkl. ${n} ${k}-Tickets aus Events bis dahin` },
    en: { resTix: (sp, ur, v) => `plus from events: <b>${sp}</b> SP tickets${ur ? ` and <b>${ur}</b> UR tickets` : ""} (worth ${v} 💎, counted in the pull planner)`, h: "Count events", on: "Count free rewards from events", pred: "🔮 Count predictions (predicted events like on the Events page)",
      reg: "Server", gl: "Global", jp: "Japan", rank: "Your rank in event rankings (empty = lowest tier)", ev: "Event", when: "Period", get: "Free", use: "Use",
      intro: "The calculator adds the diamonds and tickets you get for free from upcoming events: check-in, stars, rank, the free steps of Chain Packs and the 5 SP tickets from the SP event shop. Diamonds go into your balance above, SP and UR tickets into the pull planner.",
      sum: (d, sp, ur, n) => `Up to the last event (${n} events): <b>+${d}</b> 💎 · <b>+${sp}</b> SP tickets${ur ? ` · <b>+${ur}</b> UR tickets` : ""}`,
      repl: (a, d) => `Your income “${a}” is replaced by the events on every day such an event runs (known until ${d}). Before, after and in gaps it still counts as a flat rate.`,
      replSrc: (d) => `from events while one runs (until ${d})`, none: "No upcoming events with free diamonds or tickets in the data.", off: "Off: events are not counted, your flat rates below count as before.",
      pr: "Prediction", live: "live", why: { signFree: "check-in", signFest: "check-in", stars: "stars", stages: "stages", rank: "rank", chain: "free Chain Pack", shop: "event shop" },
      sp: "SP tickets", ur: "UR tickets", data: (d, h) => `Event data from the game files of ${d}, known until ${h}.`, predH: (h) => ` With predictions until ${h}.`,
      note: "Not counted: premium check-in, paid steps (pre-order and Chain Packs), passes, the rebate box, random rewards (Treasure Hunt, Lucky Gacha) and the Summit Tournament. Stars are spread over the event days, rank rewards are added on the last day. Predictions are estimates (Global rhythm or Japan + delay) and can shift.",
      ppTix: (sp, ur) => `incl. tickets from events up to the last banner: +${sp} SP${ur ? `, +${ur} UR` : ""}`, cpTix: (n, k) => `incl. ${n} ${k} tickets from events by then` },
    es: { resTix: (sp, ur, v) => `además de eventos: <b>${sp}</b> tickets SP${ur ? ` y <b>${ur}</b> tickets UR` : ""} (valen ${v} 💎, contados en el planificador)`, h: "Contar eventos", on: "Contar recompensas gratis de eventos", pred: "🔮 Contar predicciones (eventos previstos como en la página Eventos)",
      reg: "Servidor", gl: "Global", jp: "Japón", rank: "Tu puesto en rankings de eventos (vacío = nivel más bajo)", ev: "Evento", when: "Periodo", get: "Gratis", use: "Usar",
      intro: "La calculadora suma los diamantes y tickets que recibes gratis de los próximos eventos: check-in, estrellas, ranking, los pasos gratis de los Chain Packs y los 5 tickets SP de la tienda del evento SP. Los diamantes van a tu saldo de arriba, los tickets SP y UR al planificador de tiradas.",
      sum: (d, sp, ur, n) => `Hasta el último evento (${n} eventos): <b>+${d}</b> 💎 · <b>+${sp}</b> tickets SP${ur ? ` · <b>+${ur}</b> tickets UR` : ""}`,
      repl: (a, d) => `Tu ingreso «${a}» se sustituye por los eventos los días en que hay uno de ese tipo (conocidos hasta el ${d}). Antes, después y en huecos sigue contando como cantidad fija.`,
      replSrc: (d) => `por eventos mientras haya uno (hasta el ${d})`, none: "No hay próximos eventos con diamantes o tickets gratis en los datos.", off: "Desactivado: los eventos no cuentan, tus cantidades fijas de abajo cuentan como antes.",
      pr: "Predicción", live: "activo", why: { signFree: "check-in", signFest: "check-in", stars: "estrellas", stages: "fases", rank: "ranking", chain: "Chain Pack gratis", shop: "tienda del evento" },
      sp: "tickets SP", ur: "tickets UR", data: (d, h) => `Datos de eventos de los archivos del juego del ${d}, conocidos hasta el ${h}.`, predH: (h) => ` Con predicciones hasta el ${h}.`,
      note: "No se cuentan: check-in premium, pasos de pago (preventa y Chain Packs), pases, la caja de reembolso, recompensas aleatorias (búsqueda del tesoro, Lucky Gacha) ni el Torneo Cumbre. Las estrellas se reparten en los días del evento y el ranking se suma el último día. Las predicciones son estimaciones y pueden moverse.",
      ppTix: (sp, ur) => `incl. tickets de eventos hasta el último banner: +${sp} SP${ur ? `, +${ur} UR` : ""}`, cpTix: (n, k) => `incl. ${n} tickets ${k} de eventos hasta entonces` },
    fr: { resTix: (sp, ur, v) => `en plus via les événements : <b>${sp}</b> tickets SP${ur ? ` et <b>${ur}</b> tickets UR` : ""} (valeur ${v} 💎, comptés dans le planificateur)`, h: "Compter les événements", on: "Compter les récompenses gratuites des événements", pred: "🔮 Compter les prévisions (événements prévus comme sur la page Événements)",
      reg: "Serveur", gl: "Global", jp: "Japon", rank: "Ton rang dans les classements d'événements (vide = palier le plus bas)", ev: "Événement", when: "Période", get: "Gratuit", use: "Compter",
      intro: "Le calculateur ajoute les diamants et tickets que tu reçois gratuitement des prochains événements : connexion, étoiles, rang, étapes gratuites des Chain Packs et les 5 tickets SP de la boutique de l'événement SP. Les diamants vont dans ton solde ci-dessus, les tickets SP et UR dans le planificateur de tirages.",
      sum: (d, sp, ur, n) => `Jusqu'au dernier événement (${n} événements) : <b>+${d}</b> 💎 · <b>+${sp}</b> tickets SP${ur ? ` · <b>+${ur}</b> tickets UR` : ""}`,
      repl: (a, d) => `Ton revenu « ${a} » est remplacé par les événements chaque jour où un tel événement a lieu (connus jusqu'au ${d}). Avant, après et dans les trous, il compte toujours comme forfait.`,
      replSrc: (d) => `via événements tant qu'il y en a un (jusqu'au ${d})`, none: "Aucun événement à venir avec diamants ou tickets gratuits dans les données.", off: "Désactivé : les événements ne comptent pas, tes forfaits ci-dessous comptent comme avant.",
      pr: "Prévision", live: "en cours", why: { signFree: "connexion", signFest: "connexion", stars: "étoiles", stages: "étapes", rank: "rang", chain: "Chain Pack gratuit", shop: "boutique" },
      sp: "tickets SP", ur: "tickets UR", data: (d, h) => `Données d'événements des fichiers du jeu du ${d}, connues jusqu'au ${h}.`, predH: (h) => ` Avec prévisions jusqu'au ${h}.`,
      note: "Non comptés : connexion premium, étapes payantes (précommande et Chain Packs), passes, la boîte de remboursement, récompenses aléatoires (chasse au trésor, Lucky Gacha) et le Tournoi au sommet. Les étoiles sont réparties sur les jours de l'événement, le rang est ajouté le dernier jour. Les prévisions sont des estimations et peuvent bouger.",
      ppTix: (sp, ur) => `tickets d'événements inclus jusqu'à la dernière bannière : +${sp} SP${ur ? `, +${ur} UR` : ""}`, cpTix: (n, k) => `dont ${n} tickets ${k} d'événements d'ici là` },
    pt: { resTix: (sp, ur, v) => `mais dos eventos: <b>${sp}</b> tickets SP${ur ? ` e <b>${ur}</b> tickets UR` : ""} (valem ${v} 💎, contados no planejador)`, h: "Contar eventos", on: "Contar recompensas grátis de eventos", pred: "🔮 Contar previsões (eventos previstos como na página Eventos)",
      reg: "Servidor", gl: "Global", jp: "Japão", rank: "Sua posição em rankings de eventos (vazio = faixa mais baixa)", ev: "Evento", when: "Período", get: "Grátis", use: "Contar",
      intro: "A calculadora soma os diamantes e tickets que você ganha de graça nos próximos eventos: check-in, estrelas, ranking, as etapas grátis dos Chain Packs e os 5 tickets SP da loja do evento SP. Os diamantes vão para o seu saldo acima, os tickets SP e UR para o planejador de giros.",
      sum: (d, sp, ur, n) => `Até o último evento (${n} eventos): <b>+${d}</b> 💎 · <b>+${sp}</b> tickets SP${ur ? ` · <b>+${ur}</b> tickets UR` : ""}`,
      repl: (a, d) => `Sua renda “${a}” é substituída pelos eventos em todos os dias em que há um evento desse tipo (conhecidos até ${d}). Antes, depois e nas lacunas ela continua contando como valor fixo.`,
      replSrc: (d) => `pelos eventos enquanto houver um (até ${d})`, none: "Nenhum evento futuro com diamantes ou tickets grátis nos dados.", off: "Desligado: eventos não contam, seus valores fixos abaixo contam como antes.",
      pr: "Previsão", live: "ativo", why: { signFree: "check-in", signFest: "check-in", stars: "estrelas", stages: "fases", rank: "ranking", chain: "Chain Pack grátis", shop: "loja do evento" },
      sp: "tickets SP", ur: "tickets UR", data: (d, h) => `Dados de eventos dos arquivos do jogo de ${d}, conhecidos até ${h}.`, predH: (h) => ` Com previsões até ${h}.`,
      note: "Não contam: check-in premium, etapas pagas (pré-venda e Chain Packs), passes, a caixa de reembolso, recompensas aleatórias (caça ao tesouro, Lucky Gacha) e o Torneio do Cume. As estrelas são distribuídas pelos dias do evento e o ranking entra no último dia. Previsões são estimativas e podem mudar.",
      ppTix: (sp, ur) => `incl. tickets de eventos até o último banner: +${sp} SP${ur ? `, +${ur} UR` : ""}`, cpTix: (n, k) => `incl. ${n} tickets ${k} de eventos até lá` } };
  const L = () => { const l = (document.documentElement.lang || "en").slice(0, 2); return T[l] ? l : "en"; };
  const t = () => T[L()];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nf = () => new Intl.NumberFormat(L());
  const fmt = (s) => dOf(s).toLocaleDateString(L(), { day: "2-digit", month: "2-digit", year: "2-digit" });
  const SRCNAME = { streak2: "Match Streak 2v2", streak3: "Match Streak 3v3", sp: "Character Event" };

  // Einstellungen liegen im Zustand des Rechners (S.ev), damit sie mit "Dein Stand" zusammen gespeichert werden
  function cfg() {
    const D = root.HFHDia, S = D && D.state(); if (!S) return null;
    if (!S.ev || typeof S.ev !== "object") { let p = false; try { p = localStorage.getItem("hfh:evPred") === "1"; } catch (x) {} S.ev = { on: true, pred: p, reg: "gl", rank: "", off: {} }; }
    if (!S.ev.off) S.ev.off = {};
    if (S.ev.reg !== "jp") S.ev.reg = "gl";
    return S.ev;
  }
  /* Die Events für den Rechner. Abgewählte Prognosen standen bis 23.12.2026 mit der Ortszeit im Schlüssel, jetzt zählt überall die Zeit der
     Tabellen: Den alten Schlüssel hier umschreiben, sonst zählt so eine Prognose wieder mit. */
  function events(c) {
    const C = root.HFHDiaCore, ls = root.HFHW.evList(c.reg, !!c.pred && c.reg === "gl"), off = c.off;
    if (Object.keys(off).length) for (const e of ls) { if (!e.pred || !e.s0 || e.s === e.s0) continue; const alt = C.evKey(Object.assign({}, e, { s0: "" })); if (off[alt]) { delete off[alt]; off[C.evKey(e)] = 1; } }
    return ls;
  }
  let M = null; // {sig, list:[{e,key,cr,sum}], day:{iso:{dia,sp,ur}}, hz:{streak2,..}, until, predUntil}
  function build(force) {
    const c = cfg(), W = root.HFHW; if (!c || !W || !W.evList) return null;
    const sig = JSON.stringify([c.on, c.pred, c.reg, c.rank, c.off, L()]);
    if (M && M.sig === sig && !force) return M;
    // Gutschriften, Tage und ersetzte Pauschalen kommen aus dem gemeinsamen Kern (lib/diacore.js)
    const C = root.HFHDiaCore, pl = C.plan(events(c), C.dn(isoOf(new Date())), { rank: c.rank, off: c.off, pred: !!c.pred }), day = {}, iv = {}, hz = {};
    const list = pl.rows.map((q) => ({ e: q.e, key: q.key, cr: q.cr.map((y) => Object.assign({}, y, { d: C.iso(y.d) })), sum: q.sum, on: q.on }));
    if (c.on !== false) for (const d in pl.day) day[C.iso(+d)] = pl.day[d];
    for (const k in pl.iv) { iv[k] = pl.iv[k].map(([a, b]) => [C.iso(a), C.iso(b)]); hz[k] = C.iso(Math.max(...pl.iv[k].map((y) => y[1]))); }
    M = { sig, list, day, hz, iv, until: pl.until ? C.iso(pl.until) : "", predUntil: pl.predUntil ? C.iso(pl.predUntil) : "", days: Object.keys(day).sort() };
    return M;
  }
  const active = () => { const c = cfg(); return c && c.on !== false ? build() : null; };
  // Diamanten aus Events an einem Tag (iso = Datum des Rechners)
  function dia(iso) { const m = active(); const o = m && m.day[iso]; return o ? o.dia : 0; }
  // Ersetzt eine Pauschale (s.ev) an diesem Tag?
  function covers(k, iso) { const m = active(); return !!(m && k && m.iv[k] && m.iv[k].some(([a, b]) => iso >= a && iso <= b)); }
  // SP/UR-Tickets aus Events von start (ohne den ersten Tag, wenn schon abgeholt) bis einschließlich end
  function tickets(start, end, skipFirst) {
    const m = active(), r = { sp: 0, ur: 0 }; if (!m) return r;
    for (const d of m.days) { if (d < start || (skipFirst && d === start) || d > end) continue; r.sp += m.day[d].sp; r.ur += m.day[d].ur; }
    return r;
  }
  /* 23.12.2026: Eingaben für den gemeinsamen Rechenkern (lib/diacore.js) aus dem Zustand des Rechners. Tickets der Standard-Zeilen kommen
     über den Namen aus dem Kern (SOURCES), Beträge und Takt aus der Tabelle des Nutzers. pity vom Pull-Planer. */
  // Tickets, die bis zu einem Tag dazukommen (Events und regelmäßige Quellen zusammen)
  const TL = { de: ["dazu bis dahin:", "SP-Tickets", "UR-Tickets", "Memory-Tickets"], en: ["plus until then:", "SP tickets", "UR tickets", "Memory tickets"], es: ["además hasta entonces:", "tickets SP", "tickets UR", "tickets de memoria"], fr: ["en plus d'ici là :", "tickets SP", "tickets UR", "tickets mémoire"], pt: ["mais até lá:", "tickets SP", "tickets UR", "tickets de memória"] };
  function tixLine(sp, ur, mem) { const w = TL[L()]; return w[0] + " " + [[sp, w[1]], [ur, w[2]], [mem, w[3]]].filter((y) => y[0]).map((y) => `<b>${nf().format(y[0])}</b> ${y[1]}`).join(", "); }
  let PL = null; // {sig, plan}
  function inp(pity) {
    const C = root.HFHDiaCore, D = root.HFHDia, S = D && D.state && D.state(), c = cfg(); if (!C || !S) return null;
    const N = (v) => { v = Number(v); return v === v ? Math.min(1e9, Math.max(0, v)) : 0; }, start = C.dn(S.startDate || isoOf(new Date())), sources = D.sources ? D.sources() : [], from = Math.min(start, D.tixFrom());
    const W = root.HFHW, on = c.on !== false && W && W.evList;
    const ps = JSON.stringify([c.pred, c.reg, c.rank, c.off, from]);
    if (on && (!PL || PL.sig !== ps)) PL = { sig: ps, plan: C.plan(events(c), from, { rank: c.rank, off: c.off, pred: !!c.pred }) };
    const plan = on ? PL.plan : null, done = !!S.todayDone;
    return { start, done, have: Object.assign({ dia: N(S.cur) }, D.tixAt(done ? start + 1 : start, { sources, plan })), sources, plan, pity: pity || {} };
  }
  function render() {
    const box = document.getElementById("evPanel"); if (!box) return;
    const c = cfg(), x = t(), N = nf();
    if (!c || !root.HFHW || !root.HFHW.evList) { box.innerHTML = `<h2>${x.h}</h2>`; return; }
    const m = build(), D = root.HFHDia, S = D.state(), start = S.startDate || isoOf(new Date());
    const E = root.HFH_EVENTS || {};
    const head = `<h2>${x.h}</h2><p class="hint" style="margin-top:0">${x.intro}</p>
      <div class="toolrow" style="flex-wrap:wrap;gap:8px 18px"><label class="check"><input type="checkbox" data-dev="on"${c.on !== false ? " checked" : ""}> ${x.on}</label></div>`;
    if (c.on === false) { box.innerHTML = head + `<p class="hint">${x.off}</p>`; return; }
    const ctl = `<div class="cp-grid" style="margin:8px 0"><label class="field"><span>${x.reg}</span><select data-dev="reg"><option value="gl"${c.reg === "gl" ? " selected" : ""}>${x.gl}</option><option value="jp"${c.reg === "jp" ? " selected" : ""}>${x.jp}</option></select></label>
      <label class="field"><span>${x.rank}</span><input type="number" min="0" step="1" data-dev="rank" value="${esc(c.rank)}" placeholder="–"></label></div>`;
    if (!m || !m.list.length) { box.innerHTML = head + ctl + `<p class="hint">${x.none}</p>`; return; }
    const tot = { dia: 0, sp: 0, ur: 0, mem: 0 }; let n = 0;
    for (const it of m.list) if (it.on) { n++; for (const cr of it.cr) if (cr.d >= start && !(S.todayDone && cr.d === start)) { tot.dia += cr.dia; tot.sp += cr.sp; tot.ur += cr.ur; tot.mem += cr.mem || 0; } }
    const nm = (e) => { const l = L(), base = (e.n && (e.n[l] || e.n.en || e.n.de || e.n.ja)) || ""; const ch = e.char && root.HFHW.charName ? root.HFHW.charName(e.char) : "";
      return base && ch && !base.toUpperCase().includes(String(ch).toUpperCase()) ? `${base} · ${ch}` : base || ch || e.k; };
    const chips = (s) => [s.dia ? `<b>${N.format(s.dia)}</b> 💎` : "", s.sp ? `<b>${N.format(s.sp)}</b> ${x.sp}` : "", s.ur ? `<b>${N.format(s.ur)}</b> ${x.ur}` : "", s.mem ? `<b>${N.format(s.mem)}</b> ${TL[L()][3]}` : ""].filter(Boolean).join(" · ");
    const why = (cr) => [...new Set(cr.map((y) => x.why[y.why] || y.why))].join(", ");
    const now = isoOf(new Date());
    const rows = m.list.map((it) => { const e = it.e, s = String(e.s).slice(0, 10), en = String(e.e || e.s).slice(0, 10);
      return `<tr class="${it.on ? "" : "old"}"><td class="nw">${s <= now ? `<span class="badge run">${x.live}</span> ` : ""}${fmt(s)} – ${fmt(en)}</td>
        <td>${esc(nm(e))}${e.pred ? ` <span class="badge next" title="${esc(x.pr)}">🔮 ${esc(x.pr)}</span>` : ""}<div class="hint">${esc(why(it.cr))}</div></td>
        <td>${chips(it.sum)}</td><td><input type="checkbox" data-devk="${esc(it.key)}"${it.on ? " checked" : ""} aria-label="${esc(x.use)}"></td></tr>`; }).join("");
    const repl = Object.keys(m.hz).filter((k) => (S.sources || []).some((s) => s.on && s.ev === k)).map((k) => { const s = S.sources.find((y) => y.ev === k); return `<li>${esc(x.repl(s.name || SRCNAME[k], fmt(m.hz[k])))}</li>`; }).join("");
    box.innerHTML = head + ctl + `<div class="pp-sum good" style="display:block;padding:10px 12px;border-radius:10px;border:1px solid var(--good);margin:10px 0">${x.sum(N.format(tot.dia), N.format(tot.sp), tot.ur ? N.format(tot.ur) : 0, n)}${tot.mem ? ` · <b>+${N.format(tot.mem)}</b> ${TL[L()][3]}` : ""}</div>
      ${repl ? `<ul class="hint" style="margin:0 0 8px;padding-left:18px">${repl}</ul>` : ""}
      <div class="tablewrap"><table class="bp"><thead><tr><th>${x.when}</th><th>${x.ev}</th><th>${x.get}</th><th>${x.use}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="note">${esc(x.data(E.made ? fmt(E.made) : "–", m.until ? fmt(m.until) : "–"))}${c.pred && m.predUntil ? esc(x.predH(fmt(m.predUntil))) : ""} ${esc(x.note)}</p>`;
  }
  // Text für die Pauschalen-Tabelle ("bis … aus Events")
  function srcHint(k) { const m = active(); return m && k && m.hz[k] ? t().replSrc(fmt(m.hz[k])) : ""; }
  const changed = () => { M = null; PL = null; const D = root.HFHDia; if (D && D.update) D.update(); };
  document.addEventListener("change", (e) => {
    const k = e.target.closest && e.target.closest("[data-devk]");
    if (k) { const c = cfg(); if (k.checked) delete c.off[k.dataset.devk]; else c.off[k.dataset.devk] = 1; changed(); return; }
    const f = e.target.closest && e.target.closest("[data-dev]"); if (!f) return;
    const c = cfg(), n = f.dataset.dev;
    if (n === "on" || n === "pred") c[n] = f.checked; else if (n === "reg") c.reg = f.value === "jp" ? "jp" : "gl"; else if (n === "rank") c.rank = f.value === "" ? "" : String(Math.max(0, Math.floor(+f.value || 0)));
    changed();
  });
  root.HFHDiaEv = { credits, rankRow, srcKey, evKey, build, dia, covers, tickets, render, srcHint, t, inp, cfg, reset: () => { M = null; PL = null; }, tixLine };
  // Der Rechner ist schon geladen (Inline-Skript vor wiki.js): einmal neu rechnen, jetzt wo die Events da sind
  M = null; PL = null; if (root.HFHDiaRe) root.HFHDiaRe();
})(typeof window !== "undefined" ? window : globalThis);
