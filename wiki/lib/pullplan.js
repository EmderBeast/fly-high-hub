/* Pull-Planer im Diamanten-Rechner (13.12.2026, Idee nach valkren.app "Economy"):
   Kommende SP-Banner (Global) untereinander, je Banner "Will ich" mit Ziel (Durchschnitt / 90 % / Garantie).
   Rechnet der Reihe nach: SP-Tickets zuerst, Pity läuft über alle SP-Banner weiter und fängt nach jedem SP bei 0 an.
   Diamanten am letzten Banner-Tag kommen aus dem Diamanten-Rechner (Stand + Einnahmen), davon gehen die geplanten Ausgaben ab.
   Banner: Release-Plan (Global-Daten, Start 06:00 UTC); ohne Global-Datum ≈ geschätzt aus dem Japan-Abstand. */
(function () {
  "use strict";
  const KEY = "hfh-pullplan-v1", PULL = 150, CAP = 140;
  const T = {
    de: { game: (d) => `Tickets, Pity und Diamanten aus dem Spiel übernommen (Login ${d}). Wieder lesen: App „Fly High Hub“ → Konto jetzt lesen.`, live: "läuft", h: "Pull-Planer: mehrere Banner", intro: "Hak die Banner an, die du willst. Der Planer zieht die Kosten der Reihe nach von deinen Diamanten ab (Stand und Einnahmen von oben) und zeigt, ob es reicht.",
      tix: "SP-Tickets schon da", pity: "Pity jetzt (Züge seit dem letzten SP)", goal: "Ziel je Banner", g: { mean: "Durchschnitt", p90: "90 % sicher", cap: "Garantie (140)" },
      date: "Start", ban: "Banner", want: "Will ich", pulls: "Züge", cost: "Kosten", bal: "Stand danach", nw: "NEU", rr: "RERUN", est: "geschätzt",
      sum: (a, b) => `Du schaffst ${a} von ${b} Wunsch-Bannern.`, none: "Noch nichts angehakt. Hak oben „Will ich“ an.", end: "Endstand", spend: "Geplante Ausgaben", short: "fehlen",
      flow: "Diamanten-Verlauf (Stand nach jedem Banner)", note: "Regeln aus den Spieldateien: 1 Zug = 150 Diamanten = 1 SP-Ticket, 0,1 % pro Zug, ab Zug 91 +0,32 % je Zug, Zug 140 sicher. Die Pity zählt über alle SP-Banner weiter und beginnt nach jedem SP neu. Gespeichert nur in diesem Browser.", none2: "Keine kommenden SP-Banner in den Daten." },
    en: { game: (d) => `Tickets, pity and diamonds taken from the game (login ${d}). Read again: app "Fly High Hub" → Read account now.`, live: "live", h: "Pull planner: several banners", intro: "Tick the banners you want. The planner takes the costs off your diamonds one after another (count and income from above) and shows whether it is enough.",
      tix: "SP tickets you have", pity: "Pity now (pulls since your last SP)", goal: "Target per banner", g: { mean: "Average", p90: "90% sure", cap: "Guarantee (140)" },
      date: "Start", ban: "Banner", want: "Want", pulls: "Pulls", cost: "Cost", bal: "Balance after", nw: "NEW", rr: "RERUN", est: "estimate",
      sum: (a, b) => `You can afford ${a} of ${b} wanted banners.`, none: "Nothing ticked yet. Tick “Want” above.", end: "Final balance", spend: "Planned spending", short: "short",
      flow: "Diamond flow (balance after each banner)", note: "Rules from the game files: 1 pull = 150 diamonds = 1 SP ticket, 0.1% per pull, +0.32% per pull from pull 91, pull 140 guaranteed. Pity carries over between SP banners and restarts after every SP. Saved in this browser only.", none2: "No upcoming SP banners in the data." },
    es: { game: (d) => `Tickets, pity y diamantes tomados del juego (login ${d}). Volver a leer: app "Fly High Hub" → Read account now.`, live: "activo", h: "Planificador de tiradas: varios banners", intro: "Marca los banners que quieres. El planificador resta los costes uno tras otro de tus diamantes (saldo e ingresos de arriba) y muestra si alcanza.",
      tix: "Tickets SP que tienes", pity: "Pity actual (tiradas desde tu último SP)", goal: "Objetivo por banner", g: { mean: "Media", p90: "90 % seguro", cap: "Garantía (140)" },
      date: "Inicio", ban: "Banner", want: "Lo quiero", pulls: "Tiradas", cost: "Coste", bal: "Saldo después", nw: "NUEVO", rr: "RERUN", est: "estimado",
      sum: (a, b) => `Te alcanza para ${a} de ${b} banners deseados.`, none: "Aún no marcaste nada. Marca „Lo quiero“ arriba.", end: "Saldo final", spend: "Gasto previsto", short: "faltan",
      flow: "Flujo de diamantes (saldo tras cada banner)", note: "Reglas de los archivos del juego: 1 tirada = 150 diamantes = 1 ticket SP, 0,1 % por tirada, +0,32 % por tirada desde la 91, la 140 garantizada. El pity se mantiene entre banners SP y vuelve a 0 tras cada SP. Se guarda solo en este navegador.", none2: "No hay banners SP próximos en los datos." },
    fr: { game: (d) => `Tickets, pity et diamants repris du jeu (connexion ${d}). Relire : app « Fly High Hub » → Read account now.`, live: "en cours", h: "Planificateur de tirages : plusieurs bannières", intro: "Coche les bannières que tu veux. Le planificateur retire les coûts l'un après l'autre de tes diamants (solde et revenus ci-dessus) et montre si ça suffit.",
      tix: "Tickets SP que tu as", pity: "Pity actuel (tirages depuis ton dernier SP)", goal: "Objectif par bannière", g: { mean: "Moyenne", p90: "90 % sûr", cap: "Garantie (140)" },
      date: "Début", ban: "Bannière", want: "Je veux", pulls: "Tirages", cost: "Coût", bal: "Solde après", nw: "NOUVEAU", rr: "RERUN", est: "estimation",
      sum: (a, b) => `Tu peux te payer ${a} des ${b} bannières voulues.`, none: "Rien de coché. Coche « Je veux » ci-dessus.", end: "Solde final", spend: "Dépenses prévues", short: "manquent",
      flow: "Évolution des diamants (solde après chaque bannière)", note: "Règles des fichiers du jeu : 1 tirage = 150 diamants = 1 ticket SP, 0,1 % par tirage, +0,32 % par tirage dès le 91e, 140e garanti. Le pity continue d'une bannière SP à l'autre et repart à 0 après chaque SP. Enregistré dans ce navigateur uniquement.", none2: "Aucune bannière SP à venir dans les données." },
    pt: { game: (d) => `Tickets, pity e diamantes trazidos do jogo (login ${d}). Ler de novo: app "Fly High Hub" → Read account now.`, live: "ativo", h: "Planejador de giros: vários banners", intro: "Marque os banners que você quer. O planejador desconta os custos um após o outro dos seus diamantes (saldo e renda de cima) e mostra se dá.",
      tix: "Tickets SP que você tem", pity: "Pity atual (giros desde o último SP)", goal: "Meta por banner", g: { mean: "Média", p90: "90 % garantido", cap: "Garantia (140)" },
      date: "Início", ban: "Banner", want: "Quero", pulls: "Giros", cost: "Custo", bal: "Saldo depois", nw: "NOVO", rr: "RERUN", est: "estimado",
      sum: (a, b) => `Você consegue ${a} de ${b} banners desejados.`, none: "Nada marcado ainda. Marque „Quero“ acima.", end: "Saldo final", spend: "Gastos previstos", short: "faltam",
      flow: "Fluxo de diamantes (saldo após cada banner)", note: "Regras dos arquivos do jogo: 1 giro = 150 diamantes = 1 ticket SP, 0,1 % por giro, +0,32 % por giro a partir do 91, o 140 garantido. O pity continua entre banners SP e recomeça após cada SP. Salvo só neste navegador.", none2: "Nenhum banner SP futuro nos dados." } };
  const L = () => { const l = (document.documentElement.lang || "en").slice(0, 2); return T[l] ? l : "en"; };
  const t = () => T[L()];
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nf = () => new Intl.NumberFormat(L());
  let P; try { P = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { P = null; }
  if (!P || typeof P !== "object") P = { want: {}, tix: 0, pity: 0, goal: "p90" };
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

  // Züge bis zum SP, wenn die Pity schon bei p steht
  const DIST = {};
  function dist(p) {
    if (DIST[p]) return DIST[p];
    let surv = 1, mean = 0, acc = 0, p90 = CAP - p;
    for (let n = p + 1; n <= CAP; n++) {
      const h = n >= CAP ? 1 : Math.min(1, 0.001 + (n > 90 ? 0.0032 * (n - 90) : 0)), q = surv * h, k = n - p;
      mean += q * k; acc += q; if (acc >= 0.9 && p90 === CAP - p) p90 = k; surv *= 1 - h;
    }
    return (DIST[p] = { mean: Math.round(mean), p90, cap: CAP - p });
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

  function render() {
    const box = document.getElementById("ppPanel"), D = window.HFHDia; if (!box || !D) return;
    const x = t(), N = nf(), list = rows();
    if (!list.length) { box.innerHTML = `<h2>${x.h}</h2><p class="hint">${x.none2}</p>`; return; }
    let tix = clamp(P.tix, 0, 99999), pity = clamp(P.pity, 0, CAP - 1), spent = 0, wantN = 0, okN = 0;
    const pts = [];
    const body = list.map((r) => {
      const g = P.want[r.k]; let pulls = 0, cost = 0, cls = "";
      if (g) {
        wantN++; pulls = dist(pity)[g] || dist(pity).p90; const useT = Math.min(tix, pulls); tix -= useT; cost = (pulls - useT) * PULL; spent += cost; pity = 0;
      }
      const bal = Math.round(D.balanceOn(r.last) - spent);
      if (g) { if (bal >= 0) { okN++; cls = "ok"; } else cls = "bad"; }
      pts.push({ ms: r.s, bal, w: !!g });
      const sel = `<select data-ppg="${r.k}" aria-label="${esc(x.want)}"><option value="">–</option>${["mean", "p90", "cap"].map((k) => `<option value="${k}"${g === k ? " selected" : ""}>${esc(x.g[k])}</option>`).join("")}</select>`;
      return `<tr class="pp-${cls || "no"}"><td class="nw">${r.on ? `<span class="badge run">${x.live}</span>` : fmtD(r.s)}${r.est ? ` <span class="hint" title="${esc(x.est)}">≈</span>` : ""}</td>
        <td><span class="pp-who"><img src="img/head/${r.id}.webp" alt="" loading="lazy">${esc(nameOf(r.id))}</span><div class="hint">${esc(r.title)} <span class="badge ${r.rr ? "old" : "next"}">${r.rr ? x.rr : x.nw}</span></div></td>
        <td>${sel}</td><td class="num">${g ? N.format(pulls) : "–"}</td><td class="num">${g ? N.format(cost) : "–"}</td><td class="num pp-bal">${N.format(bal)}</td></tr>`;
    }).join("");
    const endBal = pts.length ? pts[pts.length - 1].bal : 0;
    const sum = wantN ? `<div class="pp-sum ${okN === wantN ? "good" : "badt"}"><b>${x.sum(okN, wantN)}</b><span>${x.spend}: ${N.format(spent)} · ${x.end}: ${N.format(endBal)}</span></div>` : `<p class="hint">${x.none}</p>`;
    box.innerHTML = `<h2>${x.h}</h2><p class="hint" style="margin-top:0">${x.intro}</p>
      <div class="cp-grid"><label class="field"><span>${x.tix}</span><input type="number" min="0" step="1" data-pp="tix" value="${clamp(P.tix, 0, 99999)}"></label>
        <label class="field"><span>${x.pity}</span><input type="number" min="0" max="139" step="1" data-pp="pity" value="${clamp(P.pity, 0, CAP - 1)}"></label></div>${P.kontoT ? `<p class="hint">${x.game(new Date(P.kontoT).toLocaleString(L(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }))}</p>` : ""}
      ${sum}${chart(pts, x)}
      <div class="tablewrap"><table class="bp pp-tbl"><thead><tr><th>${x.date}</th><th>${x.ban}</th><th>${x.want}</th><th class="num">${x.pulls}</th><th class="num">${x.cost}</th><th class="num">${x.bal}</th></tr></thead><tbody>${body}</tbody></table></div>
      <p class="note">${x.note}</p>`;
  }
  function chart(pts, x) {
    if (pts.length < 2) return "";
    const W = 640, H = 150, pad = 8, lo = Math.min(0, ...pts.map((p) => p.bal)), hi = Math.max(1, ...pts.map((p) => p.bal));
    const X = (i) => pad + i * (W - 2 * pad) / (pts.length - 1), Y = (v) => H - 18 - (v - lo) / (hi - lo) * (H - 30);
    const line = pts.map((p, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(p.bal).toFixed(1)).join(" ");
    return `<div class="pp-chart"><div class="hint">${x.flow}</div><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(x.flow)}">
      ${lo < 0 ? `<line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="#ff6b6b" stroke-dasharray="4 4" stroke-width="1"/>` : ""}
      <path d="${line} L ${X(pts.length - 1)} ${H - 18} L ${X(0)} ${H - 18} Z" fill="rgba(70,224,220,.12)"/><path d="${line}" fill="none" stroke="#46e0dc" stroke-width="2"/>
      ${pts.map((p, i) => p.w ? `<circle cx="${X(i)}" cy="${Y(p.bal)}" r="4" fill="${p.bal >= 0 ? "#5fe3a1" : "#ff6b6b"}"/>` : "").join("")}
      <text x="${W - 4}" y="12" text-anchor="end" fill="#9fb8bf" font-size="11">${nf().format(hi)}</text></svg></div>`;
  }
  document.addEventListener("change", (e) => {
    const g = e.target.closest && e.target.closest("[data-ppg]");
    if (g) { if (g.value) P.want[g.dataset.ppg] = g.value; else delete P.want[g.dataset.ppg]; save(); render(); }
  });
  document.addEventListener("input", (e) => {
    const f = e.target.closest && e.target.closest("[data-pp]"); if (!f) return;
    P[f.dataset.pp] = f.dataset.pp === "pity" ? clamp(f.value, 0, CAP - 1) : clamp(f.value, 0, 99999); save();
    clearTimeout(render.t); render.t = setTimeout(() => { const a = document.activeElement && document.activeElement.dataset.pp; render(); if (a) { const el = document.querySelector(`[data-pp="${a}"]`); if (el) { el.focus(); const v = el.value; el.value = ""; el.value = v; } } }, 350);
  });
  // Bei jeder Änderung im Diamanten-Rechner (Stand, Einnahmen, Sprache) mitrechnen
  const prev = window.HFHcp;
  window.HFHcp = function () { if (prev) prev.apply(this, arguments); try { render(); } catch (e) { console.warn("pullplan", e); } };
  const st = document.createElement("style");
  st.textContent = "#ppPanel .pp-tbl td{vertical-align:middle}#ppPanel .pp-who{display:inline-flex;align-items:center;gap:8px;font-weight:700}#ppPanel .pp-who img{width:28px;height:28px;border-radius:6px;object-fit:cover}" +
    "#ppPanel select{min-width:120px}#ppPanel tr.pp-ok .pp-bal{color:#5fe3a1;font-weight:800}#ppPanel tr.pp-bad .pp-bal{color:#ff6b6b;font-weight:800}#ppPanel tr.pp-bad{background:rgba(255,107,107,.07)}" +
    "#ppPanel .pp-sum{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;padding:10px 12px;border-radius:10px;margin:10px 0;border:1px solid}#ppPanel .pp-sum.good{border-color:#5fe3a1;background:rgba(95,227,161,.08)}#ppPanel .pp-sum.badt{border-color:#ff6b6b;background:rgba(255,107,107,.08)}" +
    "#ppPanel .pp-chart svg{width:100%;height:150px;display:block}#ppPanel .pp-chart{margin:6px 0 12px}";
  document.head.appendChild(st);
  render();
})();
