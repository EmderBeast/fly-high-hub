/* HFH Tools – globale Wiki-Suche oben in der Kopfleiste.
   Durchsucht Spieler (inkl. Skills), Memories, Coaches, Bonds/Kollektionen, Banner, Exercising-Fragen und die Seiten selbst.
   Daten: window.HFH_RAW (lib/hfh-data.js), DATA (lib/exercising.js), Banner aus dem Release-Plan (lib/release.js über lib/wiki.js); was davon noch fehlt, lädt beim ersten Antippen.
   Das Feld selbst (.wsearch) steht in index.html, dieses Skript kommt erst nach dem Laden der Seite dazu. Öffnen über window.HFHB (lib/builder.js). */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const lang = () => (typeof S !== "undefined" && S.lang) || "de";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ßäöü%+.\s-]/g, " ");
  const nm = (s) => (typeof _n === "function" ? _n(s) : s);

  const TX = {
    de: { none: "Nichts gefunden für", pl: "Spieler", sk: "Skills", mem: "Memories", co: "Coaches", col: "Bonds & Kollektionen", ban: "Banner", ex: "Exercising-Fragen", page: "Seiten", hint: "↑↓ wählen · Enter öffnen · Esc schließen", more: "weitere", live: "läuft gerade" },
    en: { none: "Nothing found for", pl: "Players", sk: "Skills", mem: "Memories", co: "Coaches", col: "Bonds & collections", ban: "Banners", ex: "Exercising questions", page: "Pages", hint: "↑↓ select · Enter open · Esc close", more: "more", live: "live now" },
    es: { none: "No se encontró nada para", pl: "Jugadores", sk: "Habilidades", mem: "Recuerdos", co: "Entrenadores", col: "Vínculos y colecciones", ban: "Banners", ex: "Preguntas de ejercicio", page: "Páginas", hint: "↑↓ elegir · Enter abrir · Esc cerrar", more: "más", live: "activo ahora" },
    fr: { none: "Aucun résultat pour", pl: "Joueurs", sk: "Compétences", mem: "Souvenirs", co: "Entraîneurs", col: "Liens et collections", ban: "Bannières", ex: "Questions d'exercice", page: "Pages", hint: "↑↓ choisir · Entrée ouvrir · Échap fermer", more: "de plus", live: "en cours" },
    pt: { none: "Nada encontrado para", pl: "Jogadores", sk: "Habilidades", mem: "Memórias", co: "Treinadores", col: "Vínculos e coleções", ban: "Banners", ex: "Perguntas de exercício", page: "Páginas", hint: "↑↓ escolher · Enter abrir · Esc fechar", more: "mais", live: "ativo agora" }
  };
  const tx = () => TX[lang()] || TX.de;

  // ---------- Index ----------
  let IDX = null;
  function build() {
    const out = [];
    const R = window.HFH_RAW || {};
    const chars = R.characters || [];
    const byId = {}; chars.forEach((c) => { byId[c.id] = c; });
    // Titel in der Sprache der Seite (wie in den Artikeln); gesucht wird im englischen UND im übersetzten Text
    const U = (window.HFHB && window.HFHB._) || {}, G = (x) => (x && U.gt ? U.gt(x) : x || ""), CN = (c) => (U.cName ? U.cName(c) : nm(c.name));
    const GD = (d) => G(d).replace(/\{\d+\}/g, "");
    for (const c of chars) {
      const skills = Object.values(c.skills || {}).map((s) => s.name + " " + G(s.name)).join(" ");
      out.push({ g: "pl", id: c.id, title: CN(c), sub: [c.rarity, c.pos, c.school].filter(Boolean).join(" · "),
        img: "img/head/" + c.id + ".webp", key: norm(c.name + " " + nm(c.name) + " " + CN(c)), extra: norm([c.rarity, c.pos, c.school, (c.specialty || []).join(" "), skills].join(" ")),
        go: () => openPlayer(c.id) });
      Object.entries(c.skills || {}).forEach(([k, s]) => {
        if (!s || !s.name) return;
        out.push({ g: "sk", id: c.id + k, title: G(s.name), sub: CN(c) + " · " + (/^S\d$/.test(k) ? "Skill " + k.slice(1) : k), img: "img/head/" + c.id + ".webp",
          key: norm(s.name + " " + G(s.name)), extra: norm((s.tags || []).join(" ") + " " + (s.desc || "").replace(/\{\d+\}/g, "") + " " + GD(s.desc)), go: () => openPlayer(c.id, k) });
      });
    }
    for (const m of R.memories || []) {
      out.push({ g: "mem", id: m.id, title: G(m.name), sub: [m.rarity, m.pos].filter(Boolean).join(" · "), img: "img/mem/" + m.id + ".webp",
        key: norm(m.name + " " + G(m.name)), extra: norm((m.desc || "").replace(/\{\d+\}/g, "") + " " + GD(m.desc)), go: () => openMem(m.id) });
    }
    for (const c of R.coaches || []) {
      out.push({ g: "co", id: c.id, title: G(c.name), sub: c.school || "", img: "img/coach/" + c.id + ".webp",
        key: norm(c.name + " " + G(c.name)), extra: norm((c.school || "") + " " + (c.desc || "").replace(/\{\d+\}/g, "") + " " + GD(c.desc)), go: () => openCoach(c.id) });
    }
    for (const b of [...(R.collections || []), ...(R.collectionsJp || [])]) {
      const n = typeof b.name === "object" ? (b.name[lang()] || b.name.en || Object.values(b.name)[0]) : b.name;
      const ids = Object.keys(b.chars || {}).map(Number);
      const who = ids.map((i) => byId[i] && CN(byId[i])).filter(Boolean);
      if (!n) continue;
      out.push({ g: "col", id: b.id, title: n, sub: who.join(", "), img: ids[0] ? "img/head/" + ids[0] + ".webp" : "",
        key: norm(typeof b.name === "object" ? Object.values(b.name).join(" ") : n), extra: norm(who.join(" ")), go: () => goTab("collection-" + b.id) });
    }
    for (const b of (R.bonds || [])) {
      const ids = b.chars || [], who = ids.map((i) => byId[i] && CN(byId[i])).filter(Boolean);
      out.push({ g: "col", id: "b" + b.id, title: G(b.name), sub: who.join(", "), img: ids[0] ? "img/head/" + ids[0] + ".webp" : "",
        key: norm(b.name + " " + G(b.name)), extra: norm(who.join(" ") + " " + (b.desc || "").replace(/\{\d+\}/g, "") + " " + GD(b.desc)), go: () => goTab("bond-" + b.id) });
    }
    for (const sc of [...new Set(chars.map((c) => c.school).filter(Boolean))]) {
      out.push({ g: "page", id: "sc" + sc, title: sc, sub: "", img: "", key: norm(sc), extra: "", go: () => goTab("school-" + sc.toLowerCase().replace(/[^a-z0-9]+/g, "-")) });
    }
    // laufende Banner zuerst, dann die nächsten, dann die vergangenen. Bis 24.12.2026 stand hier die alte Liste lib/banner.js, nur deutsch und nur bis 11.11.2026
    if (window.HFHW && HFHW.banners) {
      const jetzt = Date.now(), T = tx(), tag = (d) => (d ? d.toLocaleDateString(LOCALE[lang()] || "en-US", { day: "2-digit", month: "2-digit", year: "numeric" }) : "…");
      const rang = (b) => (b.s > jetzt ? 1 : !b.e || b.e >= jetzt ? 0 : 2), namen = (l, id) => Object.values((((window.HFH_REL || {})[l] || []).find((x) => x.id === id) || {})[l === "gl" ? "name" : "n"] || {});
      for (const b of [...HFHW.banners("gl")].sort((x, y) => rang(x) - rang(y) || (rang(x) === 1 ? x.s - y.s : y.s - x.s))) {
        const wer = b.ch.map((x) => x.name), eine = b.ch.length === 1;
        out.push({ g: "ban", id: b.i, title: b.title + " (" + b.type + ")", sub: (rang(b) ? "" : T.live + " · ") + tag(b.s) + " – " + tag(b.e) + " · " + wer.join(", "), img: b.ch[0] ? "img/head/" + b.ch[0].id + ".webp" : "",
          key: norm(b.title + " " + b.type), extra: norm([...namen("gl", b.i), ...wer, ...b.ch.flatMap((x) => namen("chars", x.id))].join(" ")), go: () => (eine ? openGacha(b.ch[0].id) : goTab("banners")) });
      }
    }
    try {
      if (typeof DATA !== "undefined" && DATA.q) for (const q of DATA.q) {
        const t = q[lang()] || q.en || q.de; if (!t) continue;
        const all = ["de", "en", "es", "fr", "pt"].map((l) => (q[l] || []).join(" ")).join(" ");
        out.push({ g: "ex", id: q.id, title: t[0], sub: t[1] + " / " + t[2], img: "", key: norm(t[0]), extra: norm(all), go: () => openExercise(t[0]) });
      }
    } catch (e) {}
    document.querySelectorAll(".snav .tab[data-tab]").forEach((b) => {
      out.push({ g: "page", id: b.dataset.tab, title: b.textContent.trim(), sub: "", img: "", key: norm(b.textContent + " " + b.dataset.tab), extra: "", go: () => { location.hash = b.dataset.tab; } });
    });
    return out;
  }

  // ---------- Öffnen ----------
  const B = () => window.HFHB || {};
  function goTab(t) { if (location.hash !== "#" + t) location.hash = t; }
  // Wiki-Artikel direkt öffnen (#player-ID, #memory-ID, #coach-ID); tab = Abschnitt im Artikel (z. B. "S2")
  function openPlayer(id, tab) { if (window.HFHW) window.HFHW.jump = tab || null; goTab("player-" + id); }
  function openMem(id) { goTab("memory-" + id); }
  function openCoach(id) { goTab("coach-" + id); }
  function openExercise(text) {
    goTab("exercising");
    HFHLade.dann(() => { const q = $("#q"); if (q) { q.value = text.slice(0, 40); q.dispatchEvent(new Event("input", { bubbles: true })); q.scrollIntoView({ block: "center" }); } });
  }
  function openGacha(id) {
    goTab("gacha");
    HFHLade.dann(() => {
      const s = $("#gSearch"), sel = $("#gCard"); if (!sel) return;
      if (s && s.value) { s.value = ""; s.dispatchEvent(new Event("input", { bubbles: true })); }
      if ([...sel.options].some((o) => o.value === String(id))) { sel.value = id; sel.dispatchEvent(new Event("change")); }
    });
  }

  // ---------- Suche ----------
  function search(q) {
    if (!IDX) IDX = build();
    const toks = norm(q).split(/\s+/).filter(Boolean); if (!toks.length) return [];
    const res = [];
    for (const it of IDX) {
      const hay = it.key + " " + it.extra; let ok = true, sc = 0;
      for (const t of toks) {
        if (it.key.startsWith(t)) sc += 30; else if (it.key.includes(" " + t)) sc += 22; else if (it.key.includes(t)) sc += 15;
        else if (hay.includes(t)) sc += 4; else { ok = false; break; }
      }
      if (!ok) continue;
      sc += { pl: 6, page: 5, co: 4, mem: 3, ban: 3, col: 2, sk: 2, ex: 1 }[it.g] || 0;
      res.push([sc, it]);
    }
    return res.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  }

  // ---------- Oberfläche ----------
  const inp = $("#wikiSearch"), panel = $("#wsPanel");
  if (!inp) return;
  let items = [], sel = 0;

  function hl(text, q) {
    let h = esc(text);
    for (const t of norm(q).split(/\s+/).filter((x) => x.length > 1)) {
      const i = norm(text).indexOf(t); if (i < 0) continue;
      const raw = text.substr(i, t.length); h = h.replace(esc(raw), "<mark>" + esc(raw) + "</mark>");
    }
    return h;
  }
  // Fähigkeiten und Exercising-Fragen gehören zu anderen Seiten: beim ersten Antippen nachladen, danach den Index neu bauen (Namen findet er vorher schon)
  let nach = 0;   // 0 fehlt, 1 unterwegs, 2 da
  function teile() {
    if (nach) return; nach = 1;
    HFHLade.holeAlle([...HFHLade.VOLL, "exercising"]).then(() => { nach = 2; }, () => { nach = 0; }).then(relang);
  }
  function render(halte) {   // halte: dieser Treffer steht auf jeden Fall da
    const q = inp.value.trim();
    if (!q) { panel.hidden = true; return; }
    const res = search(q), T = tx(), groups = {};
    for (const r of res) (groups[r.g] = groups[r.g] || []).push(r);
    const order = ["pl", "page", "mem", "co", "sk", "col", "ban", "ex"];
    items = []; let h = "";
    for (const g of order) {
      const list = groups[g]; if (!list) continue;
      const lim = g === "pl" ? 8 : 5, w = halte && halte.g === g ? list.findIndex((x) => x.id === halte.id) : -1;
      if (w >= lim) list.splice(lim - 1, 0, list.splice(w, 1)[0]);
      h += `<div class="ws-grp">${T[g]}${list.length > lim ? ` · +${list.length - lim} ${T.more}` : ""}</div>`;
      for (const r of list.slice(0, lim)) {
        const i = items.push(r) - 1;
        const pic = r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'ws-dot',textContent:'${T[g][0]}'}))">` : `<span class="ws-dot">${esc(T[g][0])}</span>`;
        h += `<button type="button" class="ws-it" role="option" data-i="${i}" aria-selected="${i === sel}">${pic}<span class="ws-t"><b>${hl(r.title, q)}</b>${r.sub ? `<small>${hl(r.sub, q)}</small>` : ""}</span></button>`;
      }
    }
    const lade = nach === 1 ? KURZ[lang()].lade[0] : "";
    if (!items.length) h = `<div class="ws-none">${lade || `${esc(T.none)} „${esc(q)}“`}</div>`;
    else h += `<div class="ws-foot">${lade || esc(T.hint)}</div>`;
    panel.innerHTML = h; panel.hidden = false;
  }
  function choose(i) { const r = items[i]; if (!r) return; panel.hidden = true; inp.blur(); r.go(); }
  function move(d) {
    if (!items.length) return; sel = (sel + d + items.length) % items.length;
    panel.querySelectorAll(".ws-it").forEach((b) => b.setAttribute("aria-selected", String(+b.dataset.i === sel)));
    const cur = panel.querySelector(`.ws-it[data-i="${sel}"]`); if (cur) cur.scrollIntoView({ block: "nearest" });
  }
  inp.addEventListener("input", () => { sel = 0; teile(); render(); });
  inp.addEventListener("focus", () => { teile(); if (inp.value.trim()) render(); });
  inp.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") { e.preventDefault(); choose(sel); }
    else if (e.key === "Escape") { panel.hidden = true; inp.blur(); }
  });
  panel.addEventListener("mousedown", (e) => { const b = e.target.closest(".ws-it"); if (b) { e.preventDefault(); choose(+b.dataset.i); } });
  document.addEventListener("click", (e) => { if (!e.target.closest(".wsearch")) panel.hidden = true; });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName)) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) { e.preventDefault(); inp.focus(); inp.select(); }
  });
  // Index neu, etwa weil Daten dazukamen. Wer mit den Pfeiltasten schon etwas gewählt hat, behält es, auch wenn es in der Liste rutscht
  function relang() {
    const w = sel && items[sel]; IDX = null; if (panel.hidden) return;
    render(w); if (w) { sel = Math.max(0, items.findIndex((x) => x.g === w.g && x.id === w.id)); move(0); }
  }
  if (document.activeElement === inp) { teile(); render(); }   // schon angetippt, bevor dieses Skript da war
  document.addEventListener("click", (e) => { if (e.target.closest("[data-lang]")) setTimeout(relang, 50); });
  window.HFHSearch = { relang, search };
})();
