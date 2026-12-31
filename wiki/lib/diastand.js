/* „Woher deine Diamanten kommen“ im Diamanten-Rechner. 23.12.2026 (Emder: "so wie im Client"): dieselben fünf Gruppen wie auf der Seite
   „Diamanten“ im HFH Client, je Gruppe ein Haken und was sie am Tag und im Monat bringt, dazu Monatspässe, Events und Prognosen.
   Die einzelnen Zeilen bleiben in der Tabelle „Einnahmen“ (wiki/index.html); ein Haken hier schaltet dort alle Zeilen der Gruppe um.
   24.12.2026: Dazu der Schalter Global | Japan. Er steht über dem Diamanten- und über dem Gacha-Rechner ([data-diareg]) und gilt für beide. */
(function () {
  "use strict";
  const Q = window.HFHDiaState; if (!Q) return;
  const T = {
    de: { care: ["Vorsichtig", "Alles mitnehmen", "Vorsichtig: nur, was du ohne Siege, Ränge, Codes und Minispiele bekommst. Durchgestrichene Zeilen zählen nicht.", "Alles mitnehmen: rechnet mit allen Sternen, Rängen, Codes und Minispielen. Das ist mehr, als die meisten schaffen."], nav: { dia: "Diamanten", pull: "Pull-Planer", char: "Charakter-Planer" }, navL: "Ansicht", jp: "Japan", jpN: (d) => `Japan: Preise, Chancen und Einnahmen aus den Spieldateien vom ${d}, an keinem Japan-Konto nachgeprüft. Echtgeld-Packs und Memory-Banner gibt es hier nur für Global.`, h: "Woher deine Diamanten kommen", intro: "Übliche Werte eines aktiven Spielers. Schalte aus, was du nicht abholst.",
      g: { dailies: "Tägliche Missionen und Training", ranks: "Rang-Belohnungen", extras: "Club, Events und Extras", base: "Wochenmission, Wochenende, Wartung", shops: "Tickets aus den Monats-Shops", own: "Eigene Einnahmen" },
      pd: (n) => `${n} Diamanten am Tag`, pm: (l) => `Tickets im Monat: ${l}`, off: "aus", mem: "Memory", passH: "Monatspässe (Echtgeld)", pass: ["Monatspass", "Premium-Monatspass"], day: (n) => `+${n} am Tag`,
      ev: "Kostenlose Belohnungen aus Events mitzählen", evT: "Check-in, Sterne, Stufen, Rang, kostenlose Schritte im Chain Pack und die 5 SP-Tickets aus jedem SP-Event-Shop.",
      pred: "🔮 Prognosen", predT: "Geschätzte Banner und vorhergesagte Events mitrechnen",
      sum: (a, w) => `Etwa <b>${a}</b> Diamanten am Tag. Das sind ${w} pro Woche.`, sumP: (a, g, p, w) => `Etwa <b>${a}</b> Diamanten am Tag (${g} aus dem Spiel und ${p} aus Pässen). Das sind ${w} pro Woche.`,
      edit: "Einzelne Beträge ändern", pulls: (n) => `reicht für ${n} SP-Züge`,
      n: { "Maintenance": "Wartung", "Chain Pack (free steps)": "Chain Pack (kostenlose Schritte)", "Other events": "Andere Events", "Triple Clash shop": "Triple-Clash-Shop", "Match Streak shop": "Match-Streak-Shop", "Bonus Training shop": "Bonus-Training-Shop" } },
    en: { care: ["Careful", "Take everything", "Careful: only what you get without wins, ranks, codes and mini games. Struck-through rows do not count.", "Take everything: counts all stars, ranks, codes and mini games. That is more than most players manage."], nav: { dia: "Diamonds", pull: "Pull planner", char: "Character planner" }, navL: "View", jp: "Japan", jpN: (d) => `Japan: prices, rates and income come from the game files of ${d} and have not been checked on a Japanese account. Real-money packs and memory banners are only here for Global.`, h: "Where your diamonds come from", intro: "Typical values of an active player. Turn off what you don't collect.",
      g: { dailies: "Daily missions and training", ranks: "Rank rewards", extras: "Club, events and extras", base: "Weekly mission, weekend, maintenance", shops: "Tickets from the monthly shops", own: "Your own income" },
      pd: (n) => `${n} diamonds a day`, pm: (l) => `tickets a month: ${l}`, off: "off", mem: "Memory", passH: "Monthly passes (real money)", pass: ["Monthly pass", "Premium monthly pass"], day: (n) => `+${n} a day`,
      ev: "Count free rewards from events", evT: "Check-in, stars, stages, rank, free Chain Pack steps and the 5 SP tickets of each SP event shop.",
      pred: "🔮 Forecasts", predT: "Count estimated banners and predicted events",
      sum: (a, w) => `About <b>${a}</b> diamonds a day. That is ${w} a week.`, sumP: (a, g, p, w) => `About <b>${a}</b> diamonds a day (${g} from the game and ${p} from passes). That is ${w} a week.`,
      edit: "Change single amounts", pulls: (n) => `enough for ${n} SP pulls` },
    es: { care: ["Prudente", "Todo", "Prudente: solo lo que recibes sin victorias, rangos, códigos ni minijuegos. Las líneas tachadas no cuentan.", "Todo: cuenta todas las estrellas, rangos, códigos y minijuegos. Es más de lo que logra la mayoría."], nav: { dia: "Diamantes", pull: "Plan de tiradas", char: "Plan de personaje" }, navL: "Vista", jp: "Japón", jpN: (d) => `Japón: precios, probabilidades e ingresos salen de los archivos del juego del ${d} y no se han comprobado en una cuenta japonesa. Los packs de dinero real y los banners de memoria solo están aquí para Global.`, h: "De dónde vienen tus diamantes", intro: "Valores habituales de un jugador activo. Desactiva lo que no recoges.",
      g: { dailies: "Misiones diarias y entrenamiento", ranks: "Recompensas de rango", extras: "Club, eventos y extras", base: "Misión semanal, fin de semana, mantenimiento", shops: "Tickets de las tiendas mensuales", own: "Tus propios ingresos" },
      pd: (n) => `${n} diamantes al día`, pm: (l) => `tickets al mes: ${l}`, off: "desactivado", mem: "memoria", passH: "Pases mensuales (dinero real)", pass: ["Pase mensual", "Pase mensual premium"], day: (n) => `+${n} al día`,
      ev: "Contar recompensas gratis de eventos", evT: "Check-in, estrellas, fases, ranking, pasos gratis del Chain Pack y los 5 tickets SP de cada tienda de evento SP.",
      pred: "🔮 Predicciones", predT: "Contar banners estimados y eventos previstos",
      sum: (a, w) => `Unos <b>${a}</b> diamantes al día. Son ${w} por semana.`, sumP: (a, g, p, w) => `Unos <b>${a}</b> diamantes al día (${g} del juego y ${p} de pases). Son ${w} por semana.`,
      edit: "Cambiar cantidades sueltas", pulls: (n) => `alcanza para ${n} tiradas SP`,
      n: { "Maintenance": "Mantenimiento", "Chain Pack (free steps)": "Chain Pack (pasos gratis)", "Other events": "Otros eventos", "Triple Clash shop": "Tienda de Triple Clash", "Match Streak shop": "Tienda de Match Streak", "Bonus Training shop": "Tienda de Bonus Training" } },
    fr: { care: ["Prudent", "Tout prendre", "Prudent : seulement ce que tu reçois sans victoires, rangs, codes ni mini-jeux. Les lignes barrées ne comptent pas.", "Tout prendre : compte toutes les étoiles, rangs, codes et mini-jeux. C’est plus que ce que la plupart obtiennent."], nav: { dia: "Diamants", pull: "Plan de tirages", char: "Plan de personnage" }, navL: "Vue", jp: "Japon", jpN: (d) => `Japon : prix, chances et revenus viennent des fichiers du jeu du ${d} et n'ont pas été vérifiés sur un compte japonais. Les packs payants et les bannières de mémoires ne sont ici que pour Global.`, h: "D'où viennent tes diamants", intro: "Valeurs habituelles d'un joueur actif. Désactive ce que tu ne récupères pas.",
      g: { dailies: "Missions quotidiennes et entraînement", ranks: "Récompenses de rang", extras: "Club, événements et extras", base: "Mission hebdo, week-end, maintenance", shops: "Tickets des boutiques mensuelles", own: "Tes propres revenus" },
      pd: (n) => `${n} diamants par jour`, pm: (l) => `tickets par mois : ${l}`, off: "désactivé", mem: "mémoire", passH: "Passes mensuels (argent réel)", pass: ["Passe mensuel", "Passe mensuel premium"], day: (n) => `+${n} par jour`,
      ev: "Compter les récompenses gratuites des événements", evT: "Check-in, étoiles, étapes, classement, étapes gratuites du Chain Pack et les 5 tickets SP de chaque boutique d'événement SP.",
      pred: "🔮 Prévisions", predT: "Compter les bannières estimées et les événements prévus",
      sum: (a, w) => `Environ <b>${a}</b> diamants par jour. Cela fait ${w} par semaine.`, sumP: (a, g, p, w) => `Environ <b>${a}</b> diamants par jour (${g} du jeu et ${p} des passes). Cela fait ${w} par semaine.`,
      edit: "Modifier les montants un par un", pulls: (n) => `assez pour ${n} tirages SP`,
      n: { "Chain Pack (free steps)": "Chain Pack (étapes gratuites)", "Other events": "Autres événements", "Triple Clash shop": "Boutique Triple Clash", "Match Streak shop": "Boutique Match Streak", "Bonus Training shop": "Boutique Bonus Training" } },
    pt: { care: ["Cauteloso", "Pegar tudo", "Cauteloso: só o que você ganha sem vitórias, rankings, códigos e minijogos. Linhas riscadas não contam.", "Pegar tudo: conta todas as estrelas, rankings, códigos e minijogos. É mais do que a maioria consegue."], nav: { dia: "Diamantes", pull: "Plano de giros", char: "Plano de personagem" }, navL: "Visão", jp: "Japão", jpN: (d) => `Japão: preços, chances e rendas vêm dos arquivos do jogo de ${d} e não foram conferidos em uma conta japonesa. Pacotes pagos e banners de memória só existem aqui para o Global.`, h: "De onde vêm seus diamantes", intro: "Valores comuns de um jogador ativo. Desligue o que você não coleta.",
      g: { dailies: "Missões diárias e treino", ranks: "Recompensas de ranking", extras: "Clube, eventos e extras", base: "Missão semanal, fim de semana, manutenção", shops: "Tickets das lojas mensais", own: "Suas próprias rendas" },
      pd: (n) => `${n} diamantes por dia`, pm: (l) => `tickets por mês: ${l}`, off: "desligado", mem: "memória", passH: "Passes mensais (dinheiro real)", pass: ["Passe mensal", "Passe mensal premium"], day: (n) => `+${n} por dia`,
      ev: "Contar recompensas grátis de eventos", evT: "Check-in, estrelas, fases, ranking, passos grátis do Chain Pack e os 5 tickets SP de cada loja de evento SP.",
      pred: "🔮 Previsões", predT: "Contar banners estimados e eventos previstos",
      sum: (a, w) => `Cerca de <b>${a}</b> diamantes por dia. São ${w} por semana.`, sumP: (a, g, p, w) => `Cerca de <b>${a}</b> diamantes por dia (${g} do jogo e ${p} de passes). São ${w} por semana.`,
      edit: "Mudar valores um a um", pulls: (n) => `dá para ${n} giros SP`,
      n: { "Maintenance": "Manutenção", "Chain Pack (free steps)": "Chain Pack (passos grátis)", "Other events": "Outros eventos", "Triple Clash shop": "Loja da Triple Clash", "Match Streak shop": "Loja da Match Streak", "Bonus Training shop": "Loja da Bonus Training" } } };
  const L = () => { const l = (document.documentElement.lang || "en").slice(0, 2); return T[l] ? l : "en"; };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = (v, d) => new Intl.NumberFormat(L(), { maximumFractionDigits: d || 0 }).format(v);
  const D = () => window.HFHDia, S = () => D().state(), EV = () => window.HFHDiaEv, K = () => Q.core(S()); // K = der Rechenkern des gewählten Servers
  const passes = () => Q.PASSES.map(([n, id]) => [n, K().PASS[id]]);
  const groupOf = (s) => (Q.row(S(), s.name) || {}).g || (Q.PASSES.some((p) => p[0] === s.name) ? "pass" : "own");
  // Was eine Gruppe bringt: Diamanten am Tag, Tickets im Monat (wie im Client: Tagesschnitt mal 30)
  function gives(list, x) {
    const C = K(), dia = Math.round(C.perDay(list, "dia")), tix = [["sp", "SP"], ["ur", "UR"], ["mem", x.mem]].map(([k, n]) => [C.perDay(list, k) * 30, n]).filter((a) => a[0]);
    return [dia ? x.pd(num(dia)) : "", tix.length ? x.pm(tix.map(([v, n]) => `${num(v, v >= 10 ? 0 : 1)} ${n}`).join(" · ")) : ""].filter(Boolean).join(" + ");
  }
  function data() {
    const st = S(), on = D().sources(), names = new Map(); // Name -> Zeile für den Kern (nur eingeschaltete)
    on.forEach((s) => names.set(s.n, (names.get(s.n) || []).concat(s)));
    const by = {}; D().rows().forEach((s) => { const g = groupOf(s); (by[g] = by[g] || []).push(s); });
    const rows = (g) => on.filter((s) => groupOf({ name: s.n }) === g);
    return { st, by, rows, all: on };
  }
  function rowHtml(g, d, x) {
    const l = d.by[g] || [], act = l.filter((s) => s.on).length; if (g === "own" && !l.length) return "";
    const list = l.map((s) => `<span class="${s.on && !Q.skipped(d.st, s) ? "" : "off"}">${esc((x.n || {})[s.name] || s.name)}${+s.amount ? " " + num(+s.amount) : ""}</span>`).join(" · ");
    return `<div class="ds-g"><label class="ds-l"><input type="checkbox" data-dsg="${g}"${act ? " checked" : ""}${act && act < l.length ? ' data-part="1"' : ""}><b>${x.g[g]}</b></label><span class="ds-v">${act ? gives(d.rows(g), x) || "0" : x.off}</span><small>${list}</small></div>`;
  }
  /* Drei Ansichten wie die Seiten „Diamanten“ und „Pull-Planer“ im Client, „Dein Stand“ steht über allen. Die letzte Ansicht bleibt gemerkt. */
  const VK = "hfh:dia:view"; let view = "dia"; try { view = localStorage.getItem(VK) || "dia"; } catch (e) {} if (!T.en.nav[view]) view = "dia";
  function show(v, keep) {
    if (!T.en.nav[v]) return; view = v; if (!keep) try { localStorage.setItem(VK, v); } catch (e) {}
    const g = document.getElementById("diaGrid"), n = document.getElementById("diaNav"), x = T[L()]; if (g) g.dataset.view = v; if (!n) return;
    if (n.dataset.l !== L()) { n.dataset.l = L(); n.setAttribute("aria-label", x.navL); n.innerHTML = Object.keys(x.nav).map((k) => `<button type="button" data-view="${k}">${x.nav[k]}</button>`).join(""); }
    n.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === v)));
  }
  // Der Schalter. Steht er schon da, ändert sich nur, was gewählt ist: So bleibt der Fokus auf dem Knopf
  function server() {
    const r = D().server(), x = T[L()];
    document.querySelectorAll("[data-diareg]").forEach((el) => {
      if (el.dataset.l !== L()) { el.dataset.l = L(); el.innerHTML = `<div class="h-seg dia-nav" role="group" aria-label="Server">${[["gl", "Global"], ["jp", x.jp]].map(([k, n]) => `<button type="button" data-reg="${k}">${n}</button>`).join("")}</div><p class="hint">${x.jpN(new Date("2026-12-12T12:00").toLocaleDateString(L()))}</p>`; }
      el.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.reg === r))); el.querySelector("p").hidden = r !== "jp";
    });
  }
  function render() {
    show(view, 1); server(); const sub = document.getElementById("curSub"), box = document.getElementById("incPanel"); if (!D() || !D().state) return;
    const x = T[L()], d = data(), cur = Math.max(0, Math.floor(+d.st.cur || 0)); if (sub) sub.textContent = x.pulls(num(Math.floor(cur / K().COST.sp)));
    if (!box) return; const C = K();
    const a = document.activeElement, keep = a && box.contains(a) ? ["data-dsg", "data-dsp", "data-dse", "data-dsedit", "data-dscare"].find((n) => a.hasAttribute(n)) : null, val = keep && a.getAttribute(keep);
    const c = EV() && EV().cfg ? EV().cfg() : null, all = C.perDay(d.all, "dia"), pass = C.perDay(d.rows("pass"), "dia");
    const has = (n) => (d.by.pass || []).find((s) => s.name === n);
    box.innerHTML = `<h2>${x.h}</h2><p class="hint ds-in">${x.intro}</p><div class="h-seg dia-nav ds-care" role="group">${[1, 0].map((v) => `<button type="button" data-dscare="${v}" aria-pressed="${!!d.st.careful === !!v}">${x.care[v ? 0 : 1]}</button>`).join("")}</div><p class="hint ds-in">${x.care[d.st.careful ? 2 : 3]}</p><div class="ds">${C.GROUPS.concat("own").map((g) => rowHtml(g, d, x)).join("")}
      <div class="ds-g"><b class="ds-l">${x.passH}</b><div class="ds-p">${passes().map(([n, v], i) => { const s = has(n); return `<label class="check"><input type="checkbox" data-dsp="${esc(n)}"${s && s.on ? " checked" : ""}> ${x.pass[i]} (${x.day(num(s && +s.amount ? +s.amount : v))})</label>`; }).join("")}</div></div>
      ${c ? `<div class="ds-g"><label class="ds-l"><input type="checkbox" data-dse="on"${c.on !== false ? " checked" : ""}><b>${x.ev}</b></label><small>${x.evT}</small></div>
      <div class="ds-g"><label class="ds-l"><input type="checkbox" data-dse="pred"${c.pred ? " checked" : ""}><b>${x.pred}</b></label><small>${x.predT}</small></div>` : ""}</div>
      <p class="ds-sum">${pass ? x.sumP(num(Math.round(all)), num(Math.round(all - pass)), num(Math.round(pass)), num(Math.round(all * 7))) : x.sum(num(Math.round(all)), num(Math.round(all * 7)))}</p>
      <button type="button" class="btn" data-dsedit>${x.edit}</button>`;
    box.querySelectorAll("[data-part]").forEach((el) => { el.indeterminate = true; });
    if (keep) { const el = box.querySelector(`[${keep}="${val}"]`); if (el) el.focus({ preventScroll: true }); }
  }
  document.addEventListener("change", (e) => {
    const el = e.target; if (!el.closest || !el.closest("#incPanel")) return; const st = S();
    if (el.dataset.dsg) {
      const g = el.dataset.dsg, l = D().rows().filter((s) => groupOf(s) === g);
      // Die Gruppe fehlt ganz (alle Zeilen gelöscht): mit den üblichen Werten wieder anlegen
      if (el.checked && g !== "own" && !l.length) K().SOURCES.filter((s) => s.g === g).forEach((s) => D().rows().push(D().row(s.n))); else l.forEach((s) => { s.on = el.checked; });
    } else if (el.dataset.dsp) {
      const n = el.dataset.dsp, v = passes().find((p) => p[0] === n)[1]; let s = D().rows().find((y) => y.name === n);
      if (!s) D().rows().push(s = { name: n, amount: v, freq: "daily", day: 1, date: K().iso(K().dn(st.startDate || "2026-01-01")), on: true, v: true });
      s.on = el.checked; if (el.checked && !(+s.amount > 0)) s.amount = v;
    } else if (el.dataset.dse) { const c = EV().cfg(); c[el.dataset.dse] = el.checked; if (EV().reset) EV().reset(); } else return;
    D().update();
  });
  document.addEventListener("click", (e) => {
    const nv = e.target.closest && e.target.closest("#diaNav [data-view]"); if (nv) { show(nv.dataset.view); return; }
    const sv = e.target.closest && e.target.closest("[data-diareg] [data-reg]"); if (sv) { D().server(sv.dataset.reg); return; }
    const vc = e.target.closest && e.target.closest("#incPanel [data-dscare]"); if (vc) { S().careful = vc.dataset.dscare === "1"; if (EV() && EV().reset) EV().reset(); D().update(); return; }
    if (!(e.target.closest && e.target.closest("#incPanel [data-dsedit]"))) return;
    const f = document.getElementById("incFold"); if (!f) return; f.open = true; f.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); const s = f.querySelector("summary"); if (s) s.focus({ preventScroll: true });
  });
  const prev = window.HFHcp, safe = () => { try { render(); } catch (e) { console.warn("diastand", e); } };
  window.HFHcp = function () { if (prev) prev.apply(this, arguments); safe(); };
  const st = document.createElement("style");
  st.textContent = ".dia-bar{display:flex;flex-wrap:wrap;gap:0 16px;align-items:flex-start}.dia-bar>[data-diareg]{display:contents}.dia-bar [data-reg]{white-space:nowrap}.dia-bar>[data-diareg]>.h-seg{margin-left:auto}.dia-bar>[data-diareg]>p{flex:1 0 100%}[data-diareg] p.hint{margin:0 0 16px}#incPanel .ds-in{margin:0 0 8px}#incPanel .ds-g{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,auto);gap:2px 12px;align-items:center;padding:7px 0;border-top:1px solid rgba(255,255,255,.08)}#incPanel .ds-g:first-child{border-top:0}#incPanel .ds-l{display:flex;gap:10px;align-items:center;min-height:28px;margin:0}#incPanel label.ds-l{cursor:pointer}#incPanel .ds-l input{width:20px;height:20px;flex:none}" +
    "#incPanel .ds-v{text-align:right;font-weight:700;color:#dfdfe8}#incPanel .ds-g small{grid-column:1/-1;color:#b8b8c7;padding-left:30px;line-height:1.45}#incPanel .ds-g small .off{text-decoration:line-through;opacity:.6}#incPanel .ds-p{display:flex;flex-wrap:wrap;gap:4px 18px;justify-content:flex-end}#incPanel .ds-p .check{min-height:28px}#incPanel .ds-p input{width:20px;height:20px}#incPanel .ds-sum{margin:12px 0 4px;font-size:1.02rem}" +
    "@media(max-width:760px){#incPanel .ds-g{grid-template-columns:minmax(0,1fr)}#incPanel .ds-l{min-height:44px}#incPanel .ds-v{text-align:left;padding-left:30px}#incPanel .ds-p{justify-content:flex-start;flex-direction:column}#incPanel .ds-p .check{min-height:44px}#incPanel .btn{min-height:44px}}";
  document.head.appendChild(st);
  window.HFHDiaStand = { render, T, groupOf, show, server };
  const tab = document.getElementById("tab-diamanten"); if (!(tab && tab.hidden)) safe(); else server(); // im Gacha-Rechner steht nur der Schalter
})();
