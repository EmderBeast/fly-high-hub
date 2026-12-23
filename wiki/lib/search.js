/* HFH Tools – globale Wiki-Suche oben in der Kopfleiste.
   Durchsucht Spieler (inkl. Skills), Memories, Coaches, Bonds/Kollektionen, Banner, Exercising-Fragen und die Seiten selbst.
   Daten: window.HFH_RAW (lib/hfh-data.js), DATA (Exercising), #bannerData. Öffnen über window.HFHB (lib/builder.js). */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const lang = () => (typeof S !== "undefined" && S.lang) || "de";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ßäöü%+.\s-]/g, " ");
  const nm = (s) => (typeof _n === "function" ? _n(s) : s);

  const TX = {
    de: { ph: "Wiki durchsuchen: Spieler, Skills, Memories, Fragen …", none: "Nichts gefunden für", pl: "Spieler", sk: "Skills", mem: "Memories", co: "Coaches", col: "Bonds & Kollektionen", ban: "Banner", ex: "Exercising-Fragen", page: "Seiten", hint: "↑↓ wählen · Enter öffnen · Esc schließen", more: "weitere" },
    en: { ph: "Search the wiki: players, skills, memories, questions …", none: "Nothing found for", pl: "Players", sk: "Skills", mem: "Memories", co: "Coaches", col: "Bonds & collections", ban: "Banners", ex: "Exercising questions", page: "Pages", hint: "↑↓ select · Enter open · Esc close", more: "more" },
    es: { ph: "Buscar en la wiki: jugadores, habilidades, recuerdos, preguntas …", none: "No se encontró nada para", pl: "Jugadores", sk: "Habilidades", mem: "Recuerdos", co: "Entrenadores", col: "Vínculos y colecciones", ban: "Banners", ex: "Preguntas de ejercicio", page: "Páginas", hint: "↑↓ elegir · Enter abrir · Esc cerrar", more: "más" },
    fr: { ph: "Rechercher dans le wiki : joueurs, compétences, souvenirs, questions …", none: "Aucun résultat pour", pl: "Joueurs", sk: "Compétences", mem: "Souvenirs", co: "Entraîneurs", col: "Liens et collections", ban: "Bannières", ex: "Questions d'exercice", page: "Pages", hint: "↑↓ choisir · Entrée ouvrir · Échap fermer", more: "de plus" },
    pt: { ph: "Buscar na wiki: jogadores, habilidades, memórias, perguntas …", none: "Nada encontrado para", pl: "Jogadores", sk: "Habilidades", mem: "Memórias", co: "Treinadores", col: "Vínculos e coleções", ban: "Banners", ex: "Perguntas de exercício", page: "Páginas", hint: "↑↓ escolher · Enter abrir · Esc fechar", more: "mais" }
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
    try {
      const bd = JSON.parse(($("#bannerData") || {}).textContent || "{}");
      for (const b of bd.b || []) {
        const ch = (b[4] || []).map((x) => x[0]);
        out.push({ g: "ban", id: b[0] + b[3], title: b[3] + " (" + b[2] + ")", sub: ch.join(", ") + " · " + b[0].slice(0, 10) + " – " + b[1].slice(0, 10), img: "",
          key: norm(b[3] + " " + b[2]), extra: norm(ch.join(" ")), go: () => openGacha(ch[0]) });
      }
    } catch (e) {}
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
    setTimeout(() => { const q = $("#q"); if (q) { q.value = text.slice(0, 40); q.dispatchEvent(new Event("input", { bubbles: true })); q.scrollIntoView({ block: "center" }); } }, 60);
  }
  function openGacha(name) {
    goTab("gacha");
    setTimeout(() => {
      const s = $("#gSearch"), sel = $("#gCard"); if (!sel) return;
      if (s && s.value) { s.value = ""; s.dispatchEvent(new Event("input", { bubbles: true })); }
      const want = norm(name || "");
      const o = [...sel.options].find((x) => norm(x.textContent).startsWith(want));
      if (o) { sel.value = o.value; sel.dispatchEvent(new Event("change")); }
    }, 80);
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
  const css = `
.wsearch{position:relative;width:min(560px,100%);margin-left:auto}
.wsearch input{width:100%;padding:9px 12px 9px 36px;border-radius:10px;border:1px solid var(--line);background:var(--surface-2);color:var(--ink);font:inherit;font-size:14.5px}
.wsearch input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.wsearch .ws-ico{position:absolute;left:11px;top:50%;width:16px;height:16px;transform:translateY(-50%);stroke:var(--ink-3);fill:none;stroke-width:2.2;pointer-events:none}
.wsearch kbd{position:absolute;right:9px;top:50%;transform:translateY(-50%);font:600 11px var(--f-body,inherit);color:var(--ink-3);border:1px solid var(--line);border-radius:5px;padding:1px 6px;pointer-events:none}
.wsearch input:focus ~ kbd,.wsearch input:not(:placeholder-shown) ~ kbd{display:none}
.ws-panel{position:absolute;z-index:95;top:calc(100% + 6px);left:0;right:0;max-height:min(70vh,560px);overflow-y:auto;background:var(--surface);border:1px solid var(--line);border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,.6);padding:4px}
.ws-grp{position:sticky;top:-4px;background:var(--surface);padding:8px 10px 4px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);z-index:1}
.ws-it{display:flex;align-items:center;gap:10px;width:100%;padding:6px 10px;border:0;background:none;color:var(--ink);text-align:left;border-radius:8px;cursor:pointer;font:inherit}
.ws-it[aria-selected="true"],.ws-it:hover{background:var(--accent-soft)}
.ws-it img,.ws-it .ws-dot{flex:none;width:34px;height:34px;object-fit:contain;border-radius:6px}
.ws-it .ws-dot{display:grid;place-items:center;background:var(--surface-2);color:var(--accent);font-weight:800;font-size:13px}
.ws-t{min-width:0;flex:1}
.ws-t b{display:block;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ws-t small{display:block;color:var(--ink-3);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ws-t mark{background:none;color:var(--accent);font-weight:700}
.ws-foot{padding:8px 10px 6px;font-size:11.5px;color:var(--ink-3);border-top:1px solid var(--line);margin-top:4px}
.ws-none{padding:14px 10px;color:var(--ink-3)}
@media (max-width:860px){.hbar-r .wsearch{width:100%}.wsearch kbd{display:none}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const host = $(".hbar-r") || $(".hbar");
  if (!host) return;
  const box = document.createElement("div"); box.className = "wsearch"; box.setAttribute("role", "search");
  box.innerHTML = `<svg class="ws-ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
    <input id="wikiSearch" type="search" autocomplete="off" spellcheck="false" aria-autocomplete="list" aria-controls="wsPanel" placeholder=" "><kbd>/</kbd>
    <div class="ws-panel" id="wsPanel" role="listbox" hidden></div>`;
  host.appendChild(box);
  const inp = $("#wikiSearch"), panel = $("#wsPanel");
  let items = [], sel = 0;

  function hl(text, q) {
    let h = esc(text);
    for (const t of norm(q).split(/\s+/).filter((x) => x.length > 1)) {
      const i = norm(text).indexOf(t); if (i < 0) continue;
      const raw = text.substr(i, t.length); h = h.replace(esc(raw), "<mark>" + esc(raw) + "</mark>");
    }
    return h;
  }
  function render() {
    const q = inp.value.trim();
    if (!q) { panel.hidden = true; return; }
    const res = search(q), T = tx(), groups = {};
    for (const r of res) (groups[r.g] = groups[r.g] || []).push(r);
    const order = ["pl", "page", "mem", "co", "sk", "col", "ban", "ex"];
    items = []; let h = "";
    for (const g of order) {
      const list = groups[g]; if (!list) continue;
      const lim = g === "pl" ? 8 : 5;
      h += `<div class="ws-grp">${T[g]}${list.length > lim ? ` · +${list.length - lim} ${T.more}` : ""}</div>`;
      for (const r of list.slice(0, lim)) {
        const i = items.push(r) - 1;
        const pic = r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'ws-dot',textContent:'${T[g][0]}'}))">` : `<span class="ws-dot">${esc(T[g][0])}</span>`;
        h += `<button type="button" class="ws-it" role="option" data-i="${i}" aria-selected="${i === sel}">${pic}<span class="ws-t"><b>${hl(r.title, q)}</b>${r.sub ? `<small>${hl(r.sub, q)}</small>` : ""}</span></button>`;
      }
    }
    if (!items.length) h = `<div class="ws-none">${esc(T.none)} „${esc(q)}“</div>`;
    else h += `<div class="ws-foot">${esc(T.hint)}</div>`;
    panel.innerHTML = h; panel.hidden = false;
  }
  function choose(i) { const r = items[i]; if (!r) return; panel.hidden = true; inp.blur(); r.go(); }
  function move(d) {
    if (!items.length) return; sel = (sel + d + items.length) % items.length;
    panel.querySelectorAll(".ws-it").forEach((b) => b.setAttribute("aria-selected", String(+b.dataset.i === sel)));
    const cur = panel.querySelector(`.ws-it[data-i="${sel}"]`); if (cur) cur.scrollIntoView({ block: "nearest" });
  }
  inp.addEventListener("input", () => { sel = 0; render(); });
  inp.addEventListener("focus", () => { if (inp.value.trim()) render(); });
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
  function relang() { inp.placeholder = tx().ph; inp.setAttribute("aria-label", tx().ph); IDX = null; if (!panel.hidden) render(); }
  relang();
  document.addEventListener("click", (e) => { if (e.target.closest("[data-lang]")) setTimeout(relang, 50); });
  window.HFHSearch = { relang, search };
})();
