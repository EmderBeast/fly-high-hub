/* Fly High Hub – die große Karte oben auf der Startseite (24.12.2026, Emder: „Alle drei umbauen“).
   Das Zeichen des Hubs sind drei schräge Balken und ein Ball. Genau so zeigt die Karte den Weg zum besten Team: das beste bekannte Team, der nächste
   Schritt und dein Team, maßstabsgetreu. Club Contest und Peak getrennt, weil die meisten nur eins von beiden spielen. Alles Global.

   Zahlen: lib/start-daten.js (HFH_START, gebaut von tools/me/start.cjs). Dein Team rechnet dieselbe Rechnung wie „Für dich“ und „Worauf sparen?“
   (HFHSave.overview in me/sparen.js). Ihre Dateien laden nur, wenn Karten eingetragen sind, und erst nach der Seite. Das Ergebnis merkt sich das Gerät:
   Beim nächsten Besuch steht es sofort da und wird im Hintergrund nachgerechnet, sobald es neue Zahlen gibt.
   Aufruf aus lib/wiki.js: HFHStart.zeichne(Kasten, Angaben). Test: node tools/hub/startseite-test.cjs */
(function () {
  "use strict";
  const TX = {
    de: { inZ: "in", vs: "Club Contest Global, diese Woche gegen", next: "Danach", best: "Bestes Team", ohne: (n) => "Ohne " + n, mit: (n) => "Mit " + n, mehr: (n) => `Mit ${n} Karten mehr`, plus: (n) => (n > 1 ? `+ ${n} Karten` : "+ 1 Karte"), du: "Dein Team", fehlt: (n) => (n > 1 ? n + " Karten fehlen" : "1 Karte fehlt"), mio: "Mio", go: "Mein bestes Team finden", see: "Mein Team ansehen", top: "Bestes Team",
      atk: ["Angriff", "Gewonnen gegen die besten Global-Teams"], def: ["Abwehr", "Gehalten gegen die besten Global-Teams"], wahl: "Club Contest oder Peak", seite: "Angriff oder Abwehr", rech: "wird gerechnet",
      fuss: "Im Simulator gerechnet: Level 80, perfekte Potentials.", alt: (v) => `Simulator ${v} (alte Regeln): Level 80, perfekte Potentials.`, ok: (a, b) => `${a} von ${b} Wirkungen im Spiel geprüft.` },
    en: { inZ: "in", vs: "Club Contest Global, this week against", next: "Next", best: "Best team", ohne: (n) => "Without " + n, mit: (n) => "With " + n, mehr: (n) => `With ${n} more cards`, plus: (n) => (n > 1 ? `+ ${n} cards` : "+ 1 card"), du: "Your team", fehlt: (n) => (n > 1 ? n + " cards missing" : "1 card missing"), mio: "M", go: "Find my best team", see: "See my team", top: "Best team",
      atk: ["Attack", "Won against the best Global teams"], def: ["Defense", "Held against the best Global teams"], wahl: "Club Contest or Peak", seite: "Attack or defense", rech: "working it out",
      fuss: "Worked out in the simulator: level 80, perfect potentials.", alt: (v) => `Simulator ${v} (old rules): level 80, perfect potentials.`, ok: (a, b) => `${a} of ${b} effects confirmed in the game.` },
    es: { inZ: "en", vs: "Club Contest Global, esta semana contra", next: "Después", best: "Mejor equipo", ohne: (n) => "Sin " + n, mit: (n) => "Con " + n, mehr: (n) => `Con ${n} cartas más`, plus: (n) => (n > 1 ? `+ ${n} cartas` : "+ 1 carta"), du: "Tu equipo", fehlt: (n) => (n > 1 ? `faltan ${n} cartas` : "falta 1 carta"), mio: "M", go: "Encontrar mi mejor equipo", see: "Ver mi equipo", top: "Mejor equipo",
      atk: ["Ataque", "Ganados contra los mejores de Global"], def: ["Defensa", "Defendidos contra los mejores de Global"], wahl: "Club Contest o Peak", seite: "Ataque o defensa", rech: "calculando",
      fuss: "Calculado en el simulador: nivel 80, potentials perfectos.", alt: (v) => `Simulador ${v} (reglas antiguas): nivel 80, potentials perfectos.`, ok: (a, b) => `${a} de ${b} efectos confirmados en el juego.` },
    fr: { inZ: "dans", vs: "Club Contest Global, cette semaine contre", next: "Ensuite", best: "Meilleure équipe", ohne: (n) => "Sans " + n, mit: (n) => "Avec " + n, mehr: (n) => `Avec ${n} cartes de plus`, plus: (n) => (n > 1 ? `+ ${n} cartes` : "+ 1 carte"), du: "Ton équipe", fehlt: (n) => (n > 1 ? `il manque ${n} cartes` : "il manque 1 carte"), mio: "M", go: "Trouver ma meilleure équipe", see: "Voir mon équipe", top: "Meilleure équipe",
      atk: ["Attaque", "Gagnés contre les meilleures équipes Global"], def: ["Défense", "Tenus contre les meilleures équipes Global"], wahl: "Club Contest ou Peak", seite: "Attaque ou défense", rech: "calcul en cours",
      fuss: "Calculé dans le simulateur : niveau 80, potentials parfaits.", alt: (v) => `Simulateur ${v} (anciennes règles) : niveau 80, potentials parfaits.`, ok: (a, b) => `${a} effets sur ${b} confirmés en jeu.` },
    pt: { inZ: "em", vs: "Club Contest Global, nesta semana contra", next: "Depois", best: "Melhor time", ohne: (n) => "Sem " + n, mit: (n) => "Com " + n, mehr: (n) => `Com mais ${n} cartas`, plus: (n) => (n > 1 ? `+ ${n} cartas` : "+ 1 carta"), du: "Seu time", fehlt: (n) => (n > 1 ? `faltam ${n} cartas` : "falta 1 carta"), mio: "M", go: "Encontrar meu melhor time", see: "Ver meu time", top: "Melhor time",
      atk: ["Ataque", "Vencidas contra os melhores times do Global"], def: ["Defesa", "Seguradas contra os melhores times do Global"], wahl: "Club Contest ou Peak", seite: "Ataque ou defesa", rech: "calculando",
      fuss: "Calculado no simulador: nível 80, potentials perfeitos.", alt: (v) => `Simulador ${v} (regras antigas): nível 80, potentials perfeitos.`, ok: (a, b) => `${a} de ${b} efeitos confirmados no jogo.` }
  };
  const ART = { r: "Receive", p: "Power", q: "Quick", b: "Block" };
  const MODUS = "hfh:mode", SEITE = "hfh3in1:start:pk", TEAM = "hfh3in1:start:team";   // Modus: derselbe Merker wie der Schalter CC | Peak in der Hülle. hfh3in1: bleibt auf diesem Gerät
  const lies = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const merke = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const wort = (k) => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
  const liste = (x) => (Array.isArray(x) ? x : []);

  /* Das Zeichen: drei schräge Balken und ein Ball. Dieselbe Zeichnung steht oben in der Kopfleiste (index.html) */
  const zeichen = '<svg viewBox="0 0 31 24" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width=".9" stroke-linejoin="round" d="M1.4 22.4h6.4l1.98-4.4h-6.4zM4.5 15.5h9.6l1.98-4.4h-9.6zM7.6 8.6h11.2l1.98-4.4h-11.2z"/><circle cx="25.9" cy="5.4" r="4.4"/></svg>';

  // ---------- Dein Team ----------
  // Deine Karten, wie auf allen Seiten (besitz.js); dazu alle N- und R-Karten, wenn das auf „Für dich“ so eingestellt ist, außer den abgewählten
  const karten = () => { const L = HFHBesitz.liste(), zahlen = (s) => [...s].sort((x, y) => x - y); return { ids: zahlen(L.alle), nr: (lies("hfhme:prefs") || {}).nr !== false, ohne: zahlen(L.off) }; };
  const kenn = (K) => { let h = 5381; for (const c of K.ids.join() + K.nr + (K.nr ? K.ohne.join() : "")) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
  const heute = () => "2." + window.HFH_START.sig + new Date().toISOString().slice(0, 10);   // Banner und Erscheinen hängen am Tag. 2: Stand der Rechnung unten; ändert sie sich, zählt ein gemerktes Ergebnis nicht mehr
  const skript = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(src)); }; document.head.append(s); });
  let da = null;
  const dateien = () => da || (da = Promise.all(["/me/data.js?v=10", "/me/sparen.js?v=13"].map(skript)).catch((e) => { da = null; throw e; }));
  // Eine Seite der Rechnung (cc, atk, def) als kleine Zahlen: v = dein Team heute (null = noch keins komplett), w = Karten, mit denen es am meisten mehr wird, n = ihre Namen, x = der Wert damit.
  // wert = null: Gegen diesen Gegner geht mit den Karten noch kein Team, gegen einen anderen schon
  function seite(s, wert, name) {
    const v = s.best ? wert(s.best) : null, mehr = (r) => wert(r) > (v || 0) * 1.01;
    const g = s.best && s.gains.find((x) => mehr(x.r)), r = !s.best ? s.close[0] : g ? g.r : s.near.find(mehr), w = !r ? [] : g ? [g.id] : r.miss;
    return { v, w, n: w.map(name), x: r ? wert(r) : null };
  }
  // P = HFHSave.overview() mit deinen Karten. Je Gegner (r, p, q, b) und je Seite in Peak (atk, def) dein Team und der nächste Schritt
  function team(D, Z, P) {
    const name = (id) => (D.cards[id] || [String(id)])[0], aus = {};
    // Solange noch kein Team geht, steht bei jedem Gegner das, dem am wenigsten fehlt (closeBy)
    const je = P.cc.closeBy || {}; for (const b in Z.cc) aus[b] = seite(Object.assign({}, P.cc, { close: je[b] ? [je[b]] : liste(P.cc.close).filter((r) => !r.nur) }), (r) => (r.boss && !r.boss[b] ? null : (r.per && r.per[b] != null ? r.per[b] : r.v) * Z.cc[b].m), name);
    for (const k in Z.pk) aus[k] = seite(P[k], (r) => r.sc, name);
    return aus;
  }
  async function rechne(K) {
    await dateien();
    const D = window.HFHME, O = new Set(K.ids); if (K.nr) for (const id in D.cards) if (/^[NR]$/.test(D.cards[id][1]) && !K.ohne.includes(+id)) O.add(+id);
    return team(D, window.HFH_START, window.HFHSave.overview(D, "gl", O));   // Karten, die es nur in Japan gibt, zählen dort nicht mit
  }

  // ---------- Zeichnen ----------
  let A = null, E = null, stand = "", läuft = "";   // A = Kasten und Angaben der Seite, E = dein Team (alle Seiten), stand = Kennung dazu
  const peak = () => wort(MODUS) === "peak", side = () => (wort(SEITE) === "def" ? "def" : "atk");
  const T = () => TX[A.lang] || TX.en;
  // Der mittlere Balken: seine Beschriftung, dahinter mit | immer kürzere für schmale Handys (passt). k = wie viele Karten dazukommen (0 = dem besten Team fehlt eine), n = ihre Namen
  const texte = (k, n) => { const t = T(); return (!k ? [t.ohne(n[0]), "− " + n[0], t.plus(1).replace("+", "−")] : [...(k === 1 ? [t.mit(n[0]), "+ " + n[0], n[0]] : [...(k === 2 ? [t.mit(n.join(" + "))] : []), t.mehr(k)]), t.plus(k)]).join("|"); };
  const knopf = (k, v, an, text) => `<button type="button" data-${k}="${v}" aria-pressed="${an}">${text}</button>`;
  function inhalt() {
    const Z = window.HFH_START, t = T(), pk = peak(), k = pk ? side() : Z.opp[A.woche], S = pk ? Z.pk[k] : Z.cc[k], K = karten(), ich = K.ids.length > 0, e = ich && E ? E[k] : null, einh = pk ? "%" : t.mio, alt = (Z.alt || {})[pk ? "pk" : "cc"];   // alt: v ist älter als die letzten neuen Regeln im Simulator
    const zahl = (v) => `${v > 0 && v < 0.5 ? "&lt;1" : Math.round(v)} <small>${einh}</small>`, karte = (id) => "#player-" + id;
    const Z3 = [{ v: S.v, t: t.best, h: pk ? "/#peak/meta" : "/#cc/meta", top: 1, c: "ziel" }];
    // Mitte: der nächste Schritt. Mit eigenen Karten die eine (oder die zwei), die am meisten bringt; sonst das beste bekannte Team ohne die wichtigste Karte
    if (e && e.w.length) { const k = e.w.length; Z3.push({ v: e.x, t: texte(k, e.n), h: k > 1 ? "/#me/for-you" : karte(e.w[0]), top: k > 1 }); }
    else if (S.o) Z3.push({ v: S.o[2], t: texte(0, [S.o[1]]), h: karte(S.o[0]) });
    if (e && e.v != null) Z3.push({ v: e.v, t: t.du, h: "/#me/for-you", top: 1, c: "ich" });
    Z3.sort((x, y) => y.v - x.v);
    const max = Z3[0].v;
    // Noch kein Team komplett: gestrichelt, und dazu, was dem nächsten fehlt
    if (!(e && e.v != null)) Z3.push({ t: t.du, h: "/#me/for-you", top: 1, c: "ich leer", s: !ich ? "?" : !e ? `<span class="sta-warte" title="${t.rech}">…</span>` : e.w.length ? t.fehlt(e.w.length) : "?" });
    const balken = Z3.map((z, i) => { const l = z.v == null ? 42 : Math.max(4, 100 * z.v / max), innen = !i || l > 74;
      return `<a class="sta-bk${z.c ? " " + z.c : ""}${innen ? " innen" : ""}" href="${z.h}"${z.top ? ' target="_top"' : ""} style="--l:${l.toFixed(1)};--v:${(Z3.length - 1 - i) * 17}px"><i class="b"></i><b class="t" data-n="${A.esc(z.t)}">${A.esc(z.t.split("|")[0])}</b><em${z.s && z.s.length > 1 && e ? ' class="fehlt"' : ""}>${z.v != null ? zahl(z.v) : z.s}</em>${i ? "" : '<i class="ball"></i>'}</a>`; }).join("");
    const rechts = pk ? `<span class="sta-seg klein" role="group" aria-label="${t.seite}">${["atk", "def"].map((x) => knopf("stpk", x, x === k, t[x][0])).join("")}</span>`
      : `<a class="sta-uhr" href="#clubcontest"><span>${t.next} ${A.esc(A.danach)}</span> ${t.inZ} <b data-ck="${A.wechsel}">${A.uhr(A.wechsel - Date.now())}</b></a>`;
    return `<div class="sta-hinten">${zeichen}</div><div class="sta-glas">
      <div class="sta-kopf"><span class="sta-seg" role="group" aria-label="${t.wahl}">${knopf("stmo", "cc", !pk, "CC")}${knopf("stmo", "peak", pk, "Peak")}</span>${rechts}</div>
      <p class="sta-gegen">${pk ? t[k][1] : t.vs}</p><h2 class="sta-ti">${pk ? `<a href="/#peak/meta" target="_top">Peak</a><small>${t[k][0]}</small>` : `<a href="#clubcontest">${A.esc(A.gegner)}</a><small><img src="${A.bild("ic_" + ART[k].toLowerCase())}" alt="">${A.esc(A.art(ART[k]))}</small>`}</h2>
      <div class="sta-balken">${balken}</div>
      <p class="sta-fuss">${alt ? t.alt(A.esc(alt)) : t.fuss}${S.ok ? " " + t.ok(S.ok[0], S.ok[1]) : ""}</p>
      <a class="h-btn main l sta-los" href="/#me/for-you" target="_top">${ich ? t.see : t.go}</a>
      <a class="sta-kader" href="${pk ? "/#peak/meta" : "/#cc/meta"}" target="_top"><span>${S.t.map((id) => A.kopf(id)).join("")}</span><b>${t.top} ›</b></a></div>`;
  }
  // Passt die Schrift nicht in ihren Balken, steht sie daneben. In den langen Balken steht auch die Zahl: dort bricht die Schrift in zwei Zeilen um, ebenso im kürzeren Balken, wenn daneben drei nötig wären.
  // Braucht sie am Handy trotzdem drei Zeilen (zwei lange Namen) oder ist ein Wort breiter als der Platz, kommt die nächste kürzere Beschriftung: „Mit 2 Karten mehr“, zuletzt „+ 2 Karten“
  function passt() {
    if (A) A.el.querySelectorAll(".sta-bk").forEach((z) => {
      const t = z.querySelector(".t"), b = z.querySelector(".b"), innen = z.classList.contains("innen"), platz = () => b.offsetWidth - (innen ? z.querySelector("em").offsetWidth + 43 : 34);   // 34 und 43: die Schrägen und etwas Luft
      const weg = () => { z.classList.remove("raus", "eng"); t.style.maxWidth = ""; }, geht = (wo) => { weg(); z.classList.add(wo); if (wo === "eng") t.style.maxWidth = platz() + "px";   // erst die Klasse: Auf sehr schmalen Handys fällt damit „Mio“ weg, und die Zahl wird kürzer
        return t.offsetHeight <= b.offsetHeight && t.scrollWidth <= t.clientWidth + 1; };
      for (const n of t.dataset.n.split("|")) { weg(); t.textContent = n; if (t.offsetWidth <= platz() || (innen ? ["eng"] : ["raus", "eng"]).some(geht)) break; }
    });
  }
  // offen: Die Karten haben sich geändert, während eine andere Seite des Hubs zu sehen war. Gerechnet wird erst, wenn die Startseite wieder da ist, sonst bremst sie jeden Tipp auf „Meine Karten“
  let offen = false; const neu = () => { if (!breite || A.el.getClientRects().length) { offen = false; eigenes(); male(); } else offen = true; };
  const breite = window.ResizeObserver ? new ResizeObserver(() => { if (offen) neu(); else passt(); }) : null;
  function male() { if (!A || !A.el.isConnected) return; A.el.innerHTML = inhalt(); passt(); }

  // Eigene Karten da: das gemerkte Ergebnis zeigen und nachrechnen, sobald die Seite ruht. Kommen die Dateien nicht an (ohne Netz), bleibt das letzte Ergebnis stehen
  function eigenes() {
    const K = karten(); if (!K.ids.length) { E = null; stand = ""; return; }
    const k = kenn(K), alt = lies(TEAM); E = alt && alt.k === k ? alt.e : stand === k ? E : null; stand = k;
    if (alt && alt.k === k && alt.t === heute() || läuft === k) return;
    läuft = k;
    const los = () => rechne(K).then((e) => { if (stand !== k) return; const neu = JSON.stringify(e) !== JSON.stringify(E); E = e; merke(TEAM, JSON.stringify({ k, t: heute(), e })); if (neu) male(); },
      (e) => { console.warn("start", e); }).then(() => { if (läuft === k) läuft = ""; });
    (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(los, { timeout: 2500 });
  }

  /* x = {lang, esc, woche (0–7, Reihenfolge CC_ORDER), gegner, danach, wechsel (Zeit), uhr(ms), bild(Name), art(Specialty), kopf(id)} */
  function zeichne(el, x) {
    A = Object.assign({ el }, x);
    if (breite) { breite.disconnect(); breite.observe(el); }
    eigenes(); male();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-stmo], [data-stpk]"); if (!b || !A || !A.el.contains(b)) return;
    if (b.dataset.stmo) merke(MODUS, b.dataset.stmo); else merke(SEITE, b.dataset.stpk);
    male(); const n = A.el.querySelector(b.dataset.stmo ? `[data-stmo="${b.dataset.stmo}"]` : `[data-stpk="${b.dataset.stpk}"]`); if (n) n.focus({ preventScroll: true });   // der alte Knopf ist ersetzt
  });
  // Karten in einem anderen Rahmen eingetragen (Meine Karten, Scanner, Konto) oder den Schalter woanders umgestellt
  addEventListener("storage", (e) => { if (!A || !A.el.isConnected) return; if (["hfh:own", "hfh-cc-sim-v1:profiles", "hfh-cc-sim-v1:accounts", "hfhme:prefs"].includes(e.key)) neu(); else if (e.key === MODUS) male(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(passt);

  window.HFHStart = { zeichne, zeichen, karten, team, texte, passt };
})();
