/* Echtgeld-Packs und Pässe im Pull-Planer (22.12.2026).
   Daten: lib/packs-data.js (erzeugt von tools/packs/build.py). Preise je Land nur so, wie der App Store sie dort zeigt – nie umgerechnet.
   Man wählt, was man kaufen will; Tickets und Diamanten daraus fließen in die Simulation (lib/pullplan.js), die Kosten werden summiert.
   gain() rechnet ohne DOM und läuft auch in Node (Tests, HFH Client). */
(function (root) {
  "use strict";
  const DATA = typeof module !== "undefined" && module.exports ? require("./packs-data.js") : root.HFH_PACKS;
  if (!DATA) return;
  const DAY = 864e5, byId = {}; DATA.packs.forEach((p) => (byId[p.id] = p));
  const dn = (iso) => Math.round(Date.parse(iso + "T00:00Z") / DAY); // Tagesnummer
  const monday = (d) => Math.floor((d + 3) / 7); // Wochennummer, Wechsel am Montag (Tag 0 = Donnerstag)
  const window14 = (d) => Math.floor((d - dn(DATA.anchor)) / 14);
  const PASS_SRC = { month: "Monthly Pass", premium: "Premium Monthly Pass" };
  const value = (p) => ((p.sp || 0) + (p.ur || 0) + (p.ch || 0)) * 150 + (p.mem || 0) * 100 + (p.dia || 0) + (p.daily || 0) * (p.days || 0) + (p.gem || 0);
  const BASE = value(byId.gem3) / byId.gem3.usd; // Diamanten je $ beim direkten Aufladen (980er)
  // Wie viel mal so viel wie beim direkten Aufladen (null = nicht bewertbar, z. B. Kaffeemilch)
  const factor = (p) => (value(p) ? value(p) / p.usd / BASE : null);
  const qtyOf = (sel, p) => Math.max(0, Math.min(p.lim, Math.floor(+sel[p.id] || 0)));

  /* sel = {packId: Anzahl je Zeitraum}; o = {today, until, banners: [{kind, last}] (nur gewollte), choice: "sp"|"ur", paidPass: {month: true}}
     -> {sp, ur, mem, dia (inkl. Sternjuwelen 1:1), milk, buys: [[pack, Anzahl Käufe]]} */
  function gain(sel, o) {
    const out = { sp: 0, ur: 0, mem: 0, dia: 0, milk: 0, buys: [] };
    const t = dn(o.today), u = dn(o.until), days = u - t + 1;
    if (days <= 0) return out;
    const banners = (o.banners || []).filter((b) => dn(b.last) <= u);
    for (const p of DATA.packs) {
      const q = qtyOf(sel, p); if (!q) continue;
      let n = 0, ch = 0;
      if (p.g === "pass") {
        n = Math.ceil(days / p.days);
        out.dia += (p.gem || 0) * n;
        // Tages-Diamanten nicht doppelt, wenn der Pass schon als Einnahme im Diamanten-Rechner steht
        if (!(o.paidPass && o.paidPass[p.id])) out.dia += (p.daily || 0) * days;
        ch = Math.floor((p.ch || 0) * days / p.days);
      } else {
        if (p.g[0] === "w") n = monday(u) - monday(t) + 1;
        else if (p.g === "two") n = window14(u) - window14(t) + 1;
        else if (p.g === "day") n = days;
        else if (p.g === "banner") n = banners.filter((b) => b.kind !== "UR").length;
        else if (p.g === "urw") n = banners.filter((b) => b.kind === "UR").length;
        else if (p.g === "event") n = t <= dn(p.to) && u >= dn(p.from) ? 1 : 0;
        else n = 1;
        n *= q;
        for (const k of ["sp", "ur", "mem", "milk"]) out[k] += (p[k] || 0) * n;
        out.dia += ((p.dia || 0) + (p.gem || 0)) * n;
        ch = (p.ch || 0) * n;
      }
      out[o.choice === "ur" ? "ur" : "sp"] += ch;
      if (n) out.buys.push([p, n]);
    }
    return out;
  }
  // Kosten in Landeswährung; Stufen ohne belegten Preis kommen getrennt zurück
  function priceOf(cc, usd, own) {
    const mine = own && own[cc] && own[cc][usd];
    if (mine > 0) return mine;
    const v = DATA.prices[cc] && DATA.prices[cc][1][String(usd)];
    return v === undefined ? (cc === "us" ? usd : null) : v;
  }
  function cost(buys, cc, own) {
    let sum = 0; const missing = {};
    for (const [p, n] of buys) { const v = priceOf(cc, p.usd, own); if (v === null) missing[p.usd] = (missing[p.usd] || 0) + n; else sum += v * n; }
    return { sum, missing };
  }
  if (typeof module !== "undefined" && module.exports) { module.exports = { gain, cost, priceOf, factor, value, DATA }; return; }

  // ---------- Anzeige ----------
  const KEY = "hfh-packs-v1";
  const T = {
    de: { h: "💳 Echtgeld: Packs und Pässe", intro: "Wähl aus, was du mit echtem Geld kaufst. Tickets und Diamanten daraus rechnet der Pull-Planer unten mit ein. Ohne Auswahl ändert sich nichts.",
      cc: "Land (Preise aus dem App Store dort)", choice: "Wahl-Tickets (SP oder UR) nehme ich als", none: "Alles abwählen",
      g: { pass: "Pässe (laufen weiter)", wsp: "Jede Woche: SP-Tickets", wur: "Jede Woche: UR-Tickets", wmem: "Jede Woche: Memory-Tickets", two: "Alle 14 Tage neu im Shop", banner: "Zu jedem SP-Banner", urw: "Zu jeder UR-Woche (Rerun)", event: "Feiertage", day: "Jeden Tag", once: "Kaffeemilch", gems: "Sternjuwelen direkt aufladen" },
      per: { wsp: "je Woche", wur: "je Woche", wmem: "je Woche", two: "je 14 Tage", banner: "je gewähltem SP-Banner", urw: "je gewähltem UR-Banner", day: "am Tag", once: "einmal", event: "einmal", gems: "einmal" },
      pn: { pass: "läuft immer weiter", season: "alle 28 Tage neu" }, pack: "Pack", inh: "Inhalt", price: "Preis", val: "Wert", buy: "Kaufe ich", unknown: "kein belegter Preis", enter: "Preis eintragen", own: "dein Preis",
      r: ["top", "gut", "ok", "schwach"], it: { sp: "SP-Tickets", ur: "UR-Tickets", ch: "Tickets SP oder UR", mem: "Memory-Tickets", dia: "Diamanten", gem: "Sternjuwelen", daily: "Diamanten am Tag", milk: "Kaffeemilch", ssrm: "SSR-Memory nach Wahl" },
      m30: "In 30 Tagen", till: (d) => `Bis ${d}`, gets: "Dafür bekommst du", missing: (n, s) => `+ ${n} Käufe ohne belegten Preis (US-Stufen ${s}), nicht in der Summe`, nothing: "Noch nichts ausgewählt.",
      noban: "Packs „je Banner“ zählen erst, wenn du unten bei „Will ich“ ein Banner gewählt hast.", dbl: "Monatspass steht schon als Einnahme im Diamanten-Rechner: seine Tages-Diamanten werden hier nicht noch einmal gezählt.",
      note: (d, pd) => `Inhalte aus den Spieldateien (Stand ${d}). ≈ = Inhalt steht nicht in den Spieldateien (kommt vom Server), Angabe nach valkren.app. Preise: In-App-Käufe von HAIKYU!! FLY HIGH im Apple App Store des Landes, abgelesen am ${pd}, nicht nach Kurs umgerechnet; Google Play kann abweichen. Der Store zeigt je Land nur 10 Käufe: fehlt eine Preisstufe, kannst du deinen Preis selbst eintragen. Wert = Diamanten-Gegenwert je Geld im Vergleich zum direkten Aufladen (980 Sternjuwelen = ×1): Ticket 150, Memory-Ticket 100, Sternjuwel 1 Diamant. Kaffeemilch ist nicht bewertet.`,
      fromPacks: (s) => `💳 Aus gekauften Packs bis zum letzten Banner: ${s}` },
    en: { h: "💳 Real money: packs and passes", intro: "Pick what you buy with real money. The pull planner below counts the tickets and diamonds. With nothing picked, nothing changes.",
      cc: "Country (prices from the App Store there)", choice: "I take choice tickets (SP or UR) as", none: "Clear all",
      g: { pass: "Passes (renewing)", wsp: "Weekly: SP tickets", wur: "Weekly: UR tickets", wmem: "Weekly: memory tickets", two: "New in the shop every 14 days", banner: "With every SP banner", urw: "With every UR week (rerun)", event: "Holidays", day: "Daily", once: "Coffee milk", gems: "Top up Star Gems" },
      per: { wsp: "per week", wur: "per week", wmem: "per week", two: "per 14 days", banner: "per picked SP banner", urw: "per picked UR banner", day: "per day", once: "once", event: "once", gems: "once" },
      pn: { pass: "keeps renewing", season: "new every 28 days" }, pack: "Pack", inh: "Contents", price: "Price", val: "Value", buy: "I buy", unknown: "no confirmed price", enter: "enter price", own: "your price",
      r: ["great", "good", "ok", "weak"], it: { sp: "SP tickets", ur: "UR tickets", ch: "tickets SP or UR", mem: "memory tickets", dia: "diamonds", gem: "Star Gems", daily: "diamonds a day", milk: "coffee milk", ssrm: "SSR memory of your choice" },
      m30: "In 30 days", till: (d) => `Until ${d}`, gets: "You get", missing: (n, s) => `+ ${n} purchases without a confirmed price (US tiers ${s}), not in the total`, nothing: "Nothing picked yet.",
      noban: "“Per banner” packs only count once you pick a banner under “Want” below.", dbl: "The monthly pass is already an income in the diamond calculator: its daily diamonds are not counted twice.",
      note: (d, pd) => `Contents from the game files (as of ${d}). ≈ = contents are not in the game files (sent by the server), taken from valkren.app. Prices: HAIKYU!! FLY HIGH in-app purchases in that country's Apple App Store, read on ${pd}, not converted by exchange rate; Google Play may differ. The store only lists 10 purchases per country: if a price tier is missing you can enter yours. Value = diamond equivalent per money compared with topping up directly (980 Star Gems = ×1): ticket 150, memory ticket 100, Star Gem 1 diamond. Coffee milk is not rated.`,
      fromPacks: (s) => `💳 From bought packs until the last banner: ${s}` },
    es: { h: "💳 Dinero real: packs y pases", intro: "Elige lo que compras con dinero real. El planificador de abajo suma los tickets y diamantes. Sin elegir nada, nada cambia.",
      cc: "País (precios del App Store de allí)", choice: "Los tickets a elegir (SP o UR) los tomo como", none: "Quitar todo",
      g: { pass: "Pases (se renuevan)", wsp: "Cada semana: tickets SP", wur: "Cada semana: tickets UR", wmem: "Cada semana: tickets de memoria", two: "Nuevo en la tienda cada 14 días", banner: "Con cada banner SP", urw: "Con cada semana UR (rerun)", event: "Fiestas", day: "Cada día", once: "Leche con café", gems: "Recargar gemas estelares" },
      per: { wsp: "por semana", wur: "por semana", wmem: "por semana", two: "cada 14 días", banner: "por banner SP elegido", urw: "por banner UR elegido", day: "al día", once: "una vez", event: "una vez", gems: "una vez" },
      pn: { pass: "se renueva", season: "nuevo cada 28 días" }, pack: "Pack", inh: "Contenido", price: "Precio", val: "Valor", buy: "Compro", unknown: "sin precio confirmado", enter: "poner precio", own: "tu precio",
      r: ["excelente", "bueno", "ok", "flojo"], it: { sp: "tickets SP", ur: "tickets UR", ch: "tickets SP o UR", mem: "tickets de memoria", dia: "diamantes", gem: "gemas estelares", daily: "diamantes al día", milk: "leche con café", ssrm: "recuerdo SSR a elegir" },
      m30: "En 30 días", till: (d) => `Hasta ${d}`, gets: "Recibes", missing: (n, s) => `+ ${n} compras sin precio confirmado (niveles US ${s}), fuera del total`, nothing: "Aún nada elegido.",
      noban: "Los packs „por banner“ solo cuentan si eliges un banner en „Lo quiero“ abajo.", dbl: "El pase mensual ya está como ingreso en la calculadora: sus diamantes diarios no se cuentan dos veces.",
      note: (d, pd) => `Contenido de los archivos del juego (${d}). ≈ = no está en los archivos (lo envía el servidor), según valkren.app. Precios: compras de HAIKYU!! FLY HIGH en el App Store de Apple del país, leídos el ${pd}, sin convertir por cambio; Google Play puede variar. La tienda solo muestra 10 compras por país: si falta un nivel, puedes poner tu precio. Valor = equivalente en diamantes por dinero frente a recargar (980 gemas = ×1): ticket 150, ticket de memoria 100, gema 1 diamante. La leche con café no se valora.`,
      fromPacks: (s) => `💳 De los packs comprados hasta el último banner: ${s}` },
    fr: { h: "💳 Argent réel : packs et passes", intro: "Choisis ce que tu achètes avec de l'argent réel. Le planificateur ci-dessous compte les tickets et diamants. Sans choix, rien ne change.",
      cc: "Pays (prix de l'App Store là-bas)", choice: "Je prends les tickets au choix (SP ou UR) en", none: "Tout retirer",
      g: { pass: "Passes (renouvelés)", wsp: "Chaque semaine : tickets SP", wur: "Chaque semaine : tickets UR", wmem: "Chaque semaine : tickets mémoire", two: "Nouveau en boutique tous les 14 jours", banner: "Avec chaque bannière SP", urw: "Avec chaque semaine UR (rerun)", event: "Fêtes", day: "Chaque jour", once: "Lait au café", gems: "Recharger des gemmes d'étoile" },
      per: { wsp: "par semaine", wur: "par semaine", wmem: "par semaine", two: "par 14 jours", banner: "par bannière SP choisie", urw: "par bannière UR choisie", day: "par jour", once: "une fois", event: "une fois", gems: "une fois" },
      pn: { pass: "se renouvelle", season: "nouveau tous les 28 jours" }, pack: "Pack", inh: "Contenu", price: "Prix", val: "Valeur", buy: "J'achète", unknown: "prix non confirmé", enter: "saisir le prix", own: "ton prix",
      r: ["excellent", "bon", "ok", "faible"], it: { sp: "tickets SP", ur: "tickets UR", ch: "tickets SP ou UR", mem: "tickets mémoire", dia: "diamants", gem: "gemmes d'étoile", daily: "diamants par jour", milk: "lait au café", ssrm: "souvenir SSR au choix" },
      m30: "En 30 jours", till: (d) => `Jusqu'au ${d}`, gets: "Tu reçois", missing: (n, s) => `+ ${n} achats sans prix confirmé (paliers US ${s}), hors total`, nothing: "Rien de choisi.",
      noban: "Les packs « par bannière » ne comptent que si tu choisis une bannière sous « Je veux ».", dbl: "Le passe mensuel est déjà un revenu dans le calculateur : ses diamants quotidiens ne sont pas comptés deux fois.",
      note: (d, pd) => `Contenu des fichiers du jeu (${d}). ≈ = absent des fichiers (envoyé par le serveur), selon valkren.app. Prix : achats de HAIKYU!! FLY HIGH dans l'App Store Apple du pays, relevés le ${pd}, sans conversion ; Google Play peut différer. La boutique n'affiche que 10 achats par pays : s'il manque un palier, saisis ton prix. Valeur = équivalent diamants par argent comparé à la recharge directe (980 gemmes = ×1) : ticket 150, ticket mémoire 100, gemme 1 diamant. Le lait au café n'est pas noté.`,
      fromPacks: (s) => `💳 Des packs achetés jusqu'à la dernière bannière : ${s}` },
    pt: { h: "💳 Dinheiro real: pacotes e passes", intro: "Escolha o que você compra com dinheiro real. O planejador abaixo soma os tickets e diamantes. Sem escolher nada, nada muda.",
      cc: "País (preços da App Store de lá)", choice: "Fico com os tickets à escolha (SP ou UR) como", none: "Limpar tudo",
      g: { pass: "Passes (renovam)", wsp: "Toda semana: tickets SP", wur: "Toda semana: tickets UR", wmem: "Toda semana: tickets de memória", two: "Novo na loja a cada 14 dias", banner: "Com cada banner SP", urw: "Com cada semana UR (rerun)", event: "Festas", day: "Todo dia", once: "Leite com café", gems: "Recarregar gemas estelares" },
      per: { wsp: "por semana", wur: "por semana", wmem: "por semana", two: "a cada 14 dias", banner: "por banner SP escolhido", urw: "por banner UR escolhido", day: "por dia", once: "uma vez", event: "uma vez", gems: "uma vez" },
      pn: { pass: "renova sempre", season: "novo a cada 28 dias" }, pack: "Pacote", inh: "Conteúdo", price: "Preço", val: "Valor", buy: "Compro", unknown: "sem preço confirmado", enter: "inserir preço", own: "seu preço",
      r: ["ótimo", "bom", "ok", "fraco"], it: { sp: "tickets SP", ur: "tickets UR", ch: "tickets SP ou UR", mem: "tickets de memória", dia: "diamantes", gem: "gemas estelares", daily: "diamantes por dia", milk: "leite com café", ssrm: "memória SSR à escolha" },
      m30: "Em 30 dias", till: (d) => `Até ${d}`, gets: "Você recebe", missing: (n, s) => `+ ${n} compras sem preço confirmado (níveis US ${s}), fora do total`, nothing: "Nada escolhido ainda.",
      noban: "Pacotes „por banner“ só contam se você escolher um banner em „Quero“ abaixo.", dbl: "O passe mensal já está como renda na calculadora: os diamantes diários não contam duas vezes.",
      note: (d, pd) => `Conteúdo dos arquivos do jogo (${d}). ≈ = não está nos arquivos (vem do servidor), segundo valkren.app. Preços: compras de HAIKYU!! FLY HIGH na App Store da Apple do país, lidos em ${pd}, sem conversão por câmbio; o Google Play pode diferir. A loja só mostra 10 compras por país: se faltar um nível, insira o seu preço. Valor = equivalente em diamantes por dinheiro comparado à recarga direta (980 gemas = ×1): ticket 150, ticket de memória 100, gema 1 diamante. Leite com café não é avaliado.`,
      fromPacks: (s) => `💳 Dos pacotes comprados até o último banner: ${s}` } };
  const lang = () => { const l = (document.documentElement.lang || "en").slice(0, 2); return T[l] ? l : "en"; };
  const x = () => T[lang()];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = (v) => new Intl.NumberFormat(lang(), { maximumFractionDigits: 0 }).format(v);
  const todayIso = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const addDays = (iso, n) => new Date((dn(iso) + n) * DAY).toISOString().slice(0, 10);
  const fmtDay = (iso) => new Date(iso + "T12:00").toLocaleDateString(lang(), { day: "2-digit", month: "2-digit", year: "2-digit" });
  function guessCc() {
    for (const l of navigator.languages || []) { const r = (l.split("-")[1] || "").toLowerCase(); if (DATA.prices[r]) return r; }
    let z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    return { "Europe/Berlin": "de", "Europe/Vienna": "at", "Europe/Zurich": "ch" }[z] || "us";
  }
  let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!S || typeof S !== "object") S = {};
  if (!DATA.prices[S.cc]) S.cc = guessCc();
  S.sel = S.sel || {}; S.own = S.own || {}; S.ch = S.ch === "ur" ? "ur" : "sp";
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const money = (v) => new Intl.NumberFormat(lang(), { style: "currency", currency: DATA.prices[S.cc][0], maximumFractionDigits: v % 1 ? 2 : 0, minimumFractionDigits: v % 1 ? 2 : 0 }).format(v);
  const ccName = (cc) => { try { return new Intl.DisplayNames([lang()], { type: "region" }).of(cc.toUpperCase()); } catch (e) { return cc.toUpperCase(); } };

  function paidPass() {
    const D = root.HFHDia, src = (D && D.state && D.state().sources) || [], out = {};
    for (const id in PASS_SRC) out[id] = src.some((s) => s.name === PASS_SRC[id] && s.on && s.amount > 0);
    return out;
  }
  const opts = (until, banners) => ({ today: todayIso(), until, banners, choice: S.ch, paidPass: paidPass() });
  // Für den Pull-Planer: Gewinne je Banner (kumuliert bis zu dessen letztem Tag). list = Banner-Zeilen, want = P.want
  function forList(list, want) {
    const banners = list.filter((r) => want[r.k]).map((r) => ({ kind: r.kind, last: r.last }));
    return list.map((r) => gain(S.sel, opts(r.last, banners)));
  }

  const ICON = { sp: "img/ev/it/icon_item_318.webp", ur: "img/ev/it/icon_item_23.webp", mem: "img/ev/it/icon_wupin_zhuiyizhaomuquan.webp" };
  const EMO = { ch: "🎟️", dia: "💎", daily: "💎", gem: "⭐", milk: "🥛", ssrm: "🖼️" };
  const chip = (k, v) => `<span class="pk-chip" title="${esc(x().it[k])}">${ICON[k] ? `<img src="${ICON[k]}" alt="${esc(x().it[k])}" loading="lazy">` : EMO[k]} ${num(v)}${k === "daily" ? "/" + x().per.day : ""}</span>`;
  const KINDS = ["sp", "ur", "ch", "mem", "ssrm", "daily", "dia", "gem", "milk"];
  const contents = (p) => KINDS.filter((k) => p[k]).map((k) => chip(k, p[k])).join("");
  // Was die Zeichen heißen: am Handy gibt es keinen Hinweis beim Drüberfahren
  const legend = () => `<div class="hint pk-chips pk-leg">${KINDS.filter((k) => k !== "daily" && DATA.packs.some((p) => p[k])).map((k) => `<span class="pk-chip">${ICON[k] ? `<img src="${ICON[k]}" alt="" loading="lazy">` : EMO[k]} ${esc(x().it[k])}</span>`).join("")}</div>`;
  function rating(p) {
    const f = factor(p); if (f === null) return "–";
    const i = f >= 3 ? 0 : f >= 2 ? 1 : f >= 1.3 ? 2 : 3;
    return `<span class="pk-val pk-v${i}">×${new Intl.NumberFormat(lang(), { maximumFractionDigits: 1 }).format(f)} ${x().r[i]}</span>`;
  }
  function priceCell(p) {
    const v = priceOf(S.cc, p.usd, S.own), mine = S.own[S.cc] && S.own[S.cc][p.usd];
    if (v !== null && !mine) return `<b>${money(v)}</b>`;
    return `${mine ? "" : `<div class="hint">${x().unknown} (US $${p.usd})</div>`}<input type="number" min="0" step="0.01" class="pk-own" data-pkown="${p.usd}" value="${mine || ""}" placeholder="${esc(x().enter)}" aria-label="${esc(x().enter + " " + p.n)}">${mine ? `<div class="hint">${x().own} · ${money(mine)}</div>` : ""}`;
  }
  function qtyCell(p) {
    const q = qtyOf(S.sel, p), label = esc(x().buy + ": " + p.n);
    if (p.lim === 1) return `<input type="checkbox" data-pkq="${p.id}" ${q ? "checked" : ""} aria-label="${label}">`;
    const opts = Array.from({ length: p.lim + 1 }, (_, i) => `<option value="${i}"${i === q ? " selected" : ""}>${i ? i + "×" : "–"}</option>`).join("");
    return `<select data-pkq="${p.id}" aria-label="${label}">${opts}</select>`;
  }
  const open = new Set(["pass"]);
  function summary(list, want) {
    const t = x(), today = todayIso(), banners = list.filter((r) => want[r.k]).map((r) => ({ kind: r.kind, last: r.last }));
    if (!DATA.packs.some((p) => qtyOf(S.sel, p))) return `<p class="hint">${t.nothing}</p>`;
    const line = (title, until) => {
      const g = gain(S.sel, opts(until, banners)), c = cost(g.buys, S.cc, S.own), miss = Object.keys(c.missing);
      const got = ["sp", "ur", "mem", "dia", "milk"].filter((k) => g[k]).map((k) => chip(k, g[k])).join("");
      return `<div class="pk-sum"><div><span class="hint">${title}</span><b class="pk-total">${money(Math.round(c.sum * 100) / 100)}</b></div><div><span class="hint">${t.gets}</span><div class="pk-chips">${got || "–"}</div></div>${miss.length ? `<p class="pk-miss">${t.missing(miss.reduce((a, k) => a + c.missing[k], 0), miss.map((k) => "$" + k).join(", "))}</p>` : ""}</div>`;
    };
    const last = banners.map((b) => b.last).sort().pop();
    const perBanner = !banners.length && DATA.packs.some((p) => (p.g === "banner" || p.g === "urw") && qtyOf(S.sel, p));
    const dbl = Object.keys(PASS_SRC).some((id) => S.sel[id] && paidPass()[id]);
    return `<div class="pk-sums">${line(t.m30, addDays(today, 29))}${last && last > addDays(today, 29) ? line(t.till(fmtDay(last)), last) : ""}</div>${perBanner ? `<p class="hint">${t.noban}</p>` : ""}${dbl ? `<p class="hint">${t.dbl}</p>` : ""}`;
  }
  function render(list, want) {
    const box = document.getElementById("pkPanel"); if (!box) return;
    // Preise und Inhalte gibt es hier nur für Global: Ist im Diamanten-Rechner Japan gewählt, fehlt der Kasten
    const jp = !!root.HFHDia && root.HFHDia.server() === "jp"; (box.closest("details") || box).hidden = jp; if (jp) return;
    render.last = [list, want];
    const t = x(), today = todayIso(), groups = [...new Set(DATA.packs.map((p) => p.g))];
    const countries = Object.keys(DATA.prices).map((c) => [c, ccName(c)]).sort((a, b) => a[1].localeCompare(b[1], lang()));
    const body = groups.map((g) => {
      const ps = DATA.packs.filter((p) => p.g === g && !(p.to && p.to < today));
      if (!ps.length) return "";
      const n = ps.filter((p) => qtyOf(S.sel, p)).length;
      return `<details class="pk-g" data-pkg="${g}"${open.has(g) ? " open" : ""}><summary>${t.g[g]}${n ? ` <span class="badge run">${n}</span>` : ""}</summary><div class="tablewrap"><table class="bp pk-tbl"><thead><tr><th>${t.buy}</th><th>${t.pack}</th><th>${t.inh}</th><th class="num">${t.price}</th><th>${t.val}</th></tr></thead><tbody>${ps.map((p) => {
        const sub = g === "pass" ? t.pn[p.id === "season" ? "season" : "pass"] : g === "event" ? fmtDay(p.from) + " – " + fmtDay(p.to) : (p.lim > 1 && g !== "gems" ? "max. " + p.lim + "× " : "") + t.per[g];
        return `<tr class="${qtyOf(S.sel, p) ? "pk-on" : ""}"><td>${qtyCell(p)}</td><td><b>${esc(p.n)}</b>${p.c ? ' <span class="hint">≈</span>' : ""}<div class="hint">${sub}</div></td><td><div class="pk-chips">${contents(p)}</div></td><td class="num">${priceCell(p)}</td><td>${rating(p)}</td></tr>`;
      }).join("")}</tbody></table></div></details>`;
    }).join("");
    box.innerHTML = `<h2>${t.h}</h2><p class="hint" style="margin-top:0">${t.intro}</p>
      <div class="cp-grid"><label class="field"><span>${t.cc}</span><select data-pkcc>${countries.map(([c, n]) => `<option value="${c}"${c === S.cc ? " selected" : ""}>${esc(n)} (${DATA.prices[c][0]})</option>`).join("")}</select></label>
      <label class="field"><span>${t.choice}</span><select data-pkch><option value="sp"${S.ch === "sp" ? " selected" : ""}>SP</option><option value="ur"${S.ch === "ur" ? " selected" : ""}>UR</option></select></label></div>
      ${summary(list, want)}${legend()}${body}<p><button class="btn" type="button" data-pknone>${t.none}</button></p><p class="note">${t.note(fmtDay(DATA.stand), fmtDay(DATA.pricesAt))}</p>`;
  }
  function changed() {
    save();
    const a = document.activeElement, attr = a && ["data-pkq", "data-pkcc", "data-pkch", "data-pkown"].find((n) => a.hasAttribute && a.hasAttribute(n));
    const sel = attr ? `#pkPanel [${attr}="${a.getAttribute(attr)}"]` : null;
    if (root.HFHPullRender) root.HFHPullRender(); else if (render.last) render(...render.last);
    if (sel) { const el = document.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
  }
  document.addEventListener("change", (e) => {
    const el = e.target.closest && e.target.closest("#pkPanel [data-pkq], #pkPanel [data-pkcc], #pkPanel [data-pkch], #pkPanel [data-pkown]");
    if (!el) return;
    if (el.hasAttribute("data-pkcc")) S.cc = el.value;
    else if (el.hasAttribute("data-pkch")) S.ch = el.value;
    else if (el.hasAttribute("data-pkown")) { const o = (S.own[S.cc] = S.own[S.cc] || {}), v = +el.value; if (v > 0) o[el.dataset.pkown] = v; else delete o[el.dataset.pkown]; }
    else {
      const p = byId[el.dataset.pkq], q = el.type === "checkbox" ? (el.checked ? 1 : 0) : +el.value;
      if (q) S.sel[p.id] = q; else delete S.sel[p.id];
      // Stufen II/III gibt es nur nach I: beim Anwählen die davor mitnehmen, beim Abwählen die danach streichen
      if (q) for (let n = p.need; n; n = byId[n].need) S.sel[n] = 1;
      else for (let gone = [p.id]; gone.length;) { const id = gone.pop(); for (const c of DATA.packs) if (c.need === id && S.sel[c.id]) { delete S.sel[c.id]; gone.push(c.id); } }
    }
    changed();
  });
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("[data-pknone]")) { S.sel = {}; changed(); } });
  document.addEventListener("toggle", (e) => { const d = e.target; if (d && d.matches && d.matches("#pkPanel .pk-g")) d.open ? open.add(d.dataset.pkg) : open.delete(d.dataset.pkg); }, true);

  root.HFHPacks = { gain, cost, priceOf, factor, forList, render, fromPacks: (s) => x().fromPacks(s), chip };
  const st = document.createElement("style");
  st.textContent = "#pkPanel .pk-g{margin:8px 0;border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:8px 10px}#pkPanel .pk-g summary{cursor:pointer;font-weight:700}" +
    "#pkPanel .pk-tbl td{vertical-align:middle}#pkPanel .pk-tbl input[type=checkbox]{width:20px;height:20px}#pkPanel .pk-tbl select{min-width:64px}#pkPanel tr.pk-on{background:rgba(70,224,220,.09)}" +
    "#pkPanel .pk-chips{display:flex;flex-wrap:wrap;gap:4px 10px}#pkPanel .pk-leg{margin:10px 0}#pkPanel .pk-chip,#ppPanel .pk-chip{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}#pkPanel .pk-chip img,#ppPanel .pk-chip img{width:18px;height:18px;object-fit:contain}" +
    "#pkPanel .pk-val{white-space:nowrap;font-weight:700}#pkPanel .pk-v0{color:#5fe3a1}#pkPanel .pk-v1{color:#46c8ff}#pkPanel .pk-v2{color:#f5a524}#pkPanel .pk-v3{color:#ff6b6b}#pkPanel .pk-own{width:110px}" +
    "#pkPanel .pk-sums{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;margin:10px 0}#pkPanel .pk-sum{display:flex;flex-wrap:wrap;gap:6px 18px;padding:10px 12px;border-radius:10px;border:1px solid #46e0dc;background:rgba(70,224,220,.07)}" +
    "#pkPanel .pk-sum .hint{display:block}#pkPanel .pk-total{font-size:1.4em}#pkPanel .pk-miss{flex-basis:100%;margin:0;color:#f5a524;font-size:.85em}" +
    /* Handy: je Pack eine Karte statt Tabellenzeile, sonst sind Preis und Wertung abgeschnitten */
    "@media(max-width:640px){#pkPanel .pk-tbl,#pkPanel .pk-tbl tbody{display:block;width:100%;min-width:0}#pkPanel .pk-tbl thead{display:none}#pkPanel .pk-tbl tr{display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;padding:9px 6px;border-bottom:1px solid rgba(255,255,255,.1)}#pkPanel .pk-tbl td{display:block;padding:0;border:0;min-width:0;text-align:left;white-space:normal}#pkPanel .pk-tbl td:nth-child(1){grid-row:1/4;align-self:center}#pkPanel .pk-tbl td:nth-child(2){grid-column:2;grid-row:1}#pkPanel .pk-tbl td:nth-child(4){grid-column:3;grid-row:1;text-align:right;max-width:120px}#pkPanel .pk-tbl td:nth-child(3){grid-column:2;grid-row:2}#pkPanel .pk-tbl td:nth-child(5){grid-column:3;grid-row:2;text-align:right}}";
  document.head.appendChild(st);
})(typeof window !== "undefined" ? window : globalThis);
