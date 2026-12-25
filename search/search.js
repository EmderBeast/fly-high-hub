/* Fly High Hub – global search (command palette). Vanilla JS, no dependencies.
   Index: search/index.json (built by tools/search/build-index.cjs), fetched lazily on first open.
   Direkte Antworten: search/antworten.json (25.12.2026). Wer „Pity“ oder „Wie viele Kopien für R4?“ tippt, liest die Antwort gleich oben, statt nur Seiten zu finden.
   API: window.HFHSearch = { open(q?), close(), addPages(list), setPageFilter(fn), setRecent(fn), onPick(cb), onMore(cb), setLang(l) }  – see search/README.md */
(function () {
  "use strict";
  if (window.HFHSearch) return;

  // ---------- paths (relative to this script, so it works from "/" and from sub folders)
  const SRC = (document.currentScript && document.currentScript.src) || (function () {
    const s = document.querySelector('script[src*="search/search.js"]'); return s ? s.src : location.href;
  })();
  const url = (rel) => { try { return new URL(rel, SRC).href; } catch (e) { return rel; } };
  const INDEX_URL = url("index.json");
  const ANTW_URL = url("antworten.json");
  const CSS_URL = url("search.css");
  const imgUrl = (p) => url("../" + p); // index img paths are relative to the site root

  // ---------- texts
  const TX = {
    de: { ph: "Spieler, Memories, Events suchen …", label: "Suche", none: "Nichts gefunden für", load: "Lade Suchindex …", fail: "Suchindex konnte nicht geladen werden.",
      hint: "Tippe einen Namen oder frag nach einem Wort, z. B. Hinata, Pity oder Resonanz.", keys: "↑↓ wählen · Enter öffnen · Esc schließen", close: "Schließen",
      quelle: "Aus den Spieltabellen und echten Matches", mehr: "Mehr dazu", g: { antwort: "Kurz erklärt", recent: "Zuletzt geöffnet", page: "Seiten", player: "Spieler", memory: "Memories", coach: "Coaches", school: "Schulen", bond: "Bonds", event: "Events", banner: "Banner" }, more: (n) => "+" + n + " weitere",
      wiki: (q) => "Im Wiki nach „" + q + "“ suchen", wikiS: "Findet auch Skills und Exercising-Fragen" },
    en: { ph: "Search players, memories, events …", label: "Search", none: "No results for", load: "Loading search index …", fail: "Could not load the search index.",
      hint: "Type a name or ask about a word, e.g. Hinata, pity or resonance.", keys: "↑↓ select · Enter open · Esc close", close: "Close",
      quelle: "From the game tables and real matches", mehr: "More about it", g: { antwort: "In short", recent: "Recently opened", page: "Pages", player: "Players", memory: "Memories", coach: "Coaches", school: "Schools", bond: "Bonds", event: "Events", banner: "Banners" }, more: (n) => "+" + n + " more",
      wiki: (q) => "Search the wiki for “" + q + "”", wikiS: "Finds skills and Exercising questions too" }
  };
  const ORDER = ["page", "player", "memory", "coach", "school", "bond", "event", "banner"];
  const BADGE = { page: "≡", player: "P", memory: "M", coach: "C", school: "S", bond: "B", event: "E", banner: "★" };
  const PER_GROUP = 8;
  let lang = "de";
  const T = () => TX[lang];

  // ---------- normalisation + scoring
  const norm = (s) => String(s == null ? "" : s).toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9぀-ヿ㐀-鿿]+/g, " ").trim();
  const words = (s) => { const n = norm(s); return n ? n.split(" ") : []; };

  // true if a and b differ by at most one edit (insert, delete, substitute, adjacent swap)
  function near(a, b) {
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    let i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
    if (i === la && i === lb) return true;
    if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }
  // typo match of a token against a word: whole word, or (for longer words) the word's prefix of similar length
  function typo(t, w) {
    if (t.length < 5 || w.length < 4) return false;
    if (near(t, w)) return true;
    return w.length > t.length && (near(t, w.slice(0, t.length)) || near(t, w.slice(0, t.length - 1)) || near(t, w.slice(0, t.length + 1)));
  }
  // score one token against a list of words; returns 0 if no match
  function tokScore(t, ws, full) {
    let best = 0;
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i];
      if (w === t) return i === 0 ? 1 : 0.95;
      if (w.startsWith(t)) best = Math.max(best, i === 0 ? 0.9 : 0.8);
      else if (best < 0.5 && t.length >= 3 && w.includes(t)) best = 0.5;
      else if (best < 0.4 && typo(t, w)) best = 0.4;
    }
    if (!best && t.length >= 3 && full.includes(t)) best = 0.45; // e.g. compound words / across spaces
    return best;
  }
  function score(e, toks, qn) {
    const f = e._f[lang];
    let sc = 0;
    for (const t of toks) {
      const a = tokScore(t, f.tw, f.t) * 100;
      const b = a >= 80 ? 0 : tokScore(t, f.aw, f.a) * 70;
      const c = a >= 80 || b >= 56 ? 0 : tokScore(t, f.xw, f.x) * 35;
      const s = Math.max(a, b, c);
      if (!s) return 0;
      sc += s;
    }
    sc /= toks.length;
    if (f.t === qn) sc += 40; else if (f.t.startsWith(qn)) sc += 20; else if (f.a.startsWith(qn)) sc += 10;
    sc -= Math.min(f.t.length, 60) / 60; // shorter titles first on otherwise equal scores
    return sc;
  }
  function prep(e) {
    const de = e.de || e.en || "", en = e.en || e.de || "";
    const sub = (l) => (l === "de" ? e.s_de || e.s_en : e.s_en || e.s_de) || "";
    const mk = (title, alt, l) => {
      const t = norm(title), a = norm(alt), x = norm([e.x, sub(l), l === "de" ? e.area_de : e.area_en].filter(Boolean).join(" "));
      return { t, a, x, tw: t ? t.split(" ") : [], aw: a ? a.split(" ") : [], xw: x ? x.split(" ") : [] };
    };
    e._f = { de: mk(de, en === de ? "" : en, "de"), en: mk(en, en === de ? "" : de, "en") };
    return e;
  }

  // ---------- data
  let DATA = null, loading = null, failed = false;
  let PAGES = [];
  let recentFn = null;       // Hülle: zuletzt geöffnete Seiten, oben bei leerem Suchfeld
  let pageOk = () => true;   // Hülle: im Einsteiger-Modus ausgeblendete Seiten nicht vorschlagen
  const shownPages = () => PAGES.filter((e) => pageOk(e.h));
  function load() {
    if (DATA || loading) return loading;
    failed = false;
    loading = fetch(INDEX_URL, { credentials: "same-origin" })
      .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then((arr) => { DATA = (Array.isArray(arr) ? arr : []).map((e, i) => { e._i = i; return prep(e); }); NAMEN = new Set(DATA.flatMap((e) => [...e._f.de.tw, ...e._f.en.tw])); })
      .catch(() => { failed = true; })
      // Fehlt die Datei mit den Antworten, sucht die Suche wie bisher
      .then(() => fetch(ANTW_URL, { credentials: "same-origin" })).then((r) => (r.ok ? r.json() : [])).then((l) => { ANTW = l.map((a) => Object.assign(a, { _x: words(a.x) })); }).catch(() => {})
      .then(() => { loading = null; if (!isOpen) return; if (!bewegt) active = -1; render(); });   // wer noch nichts selbst gewählt hat, steht auf dem ersten Treffer der ganzen Liste
    return loading;
  }

  function search(q) {
    const qn = norm(q), toks = qn ? qn.split(" ") : [];
    if (!toks.length) return [];
    const res = [];
    const run = (list, isPage) => {
      for (const e of list) {
        const s = score(e, toks, qn);
        if (s > 0) res.push({ e, s: s + (isPage ? 0.001 : 0) }); // pages first on equal score
      }
    };
    run(shownPages(), true);
    if (DATA) run(DATA, false);
    // group by kind
    const groups = {};
    for (const r of res) (groups[r.e.k] = groups[r.e.k] || []).push(r);
    const out = Object.keys(groups).map((k) => {
      const l = groups[k].sort((a, b) => b.s - a.s || (a.e._i || 0) - (b.e._i || 0));
      return { k, top: l[0].s, items: l.slice(0, PER_GROUP).map((r) => r.e), total: l.length };
    });
    const oi = (k) => { const i = ORDER.indexOf(k); return i < 0 ? 99 : i; };
    // groups ordered by their best hit (rounded so near-equal groups keep the fixed order: pages first)
    out.sort((a, b) => Math.round(b.top / 5) - Math.round(a.top / 5) || oi(a.k) - oi(b.k));
    return out;
  }

  // ---------- direkte Antworten
  // Ein Eintrag passt, wenn jedes Wort der Frage, das etwas bedeutet, eins seiner Stichwörter ist (oder der Anfang davon, ab drei Buchstaben). Ein Name wie „Hinata“ findet so nie eine Antwort
  let ANTW = [], NAMEN = new Set();   // NAMEN = Wörter aus den Titeln der Treffer: „Lev“ ist ein Spieler, nicht der Anfang von „Level“
  const LEER = new Set(("was ist sind ein eine einen der die das den dem des wie viel viele oft lange hoch macht bringt bedeutet heisst fur im in am zu und oder ich du man mein meine brauche braucht kann mit von bei gibt es welche welcher welches wann warum wo geht karte karten " +
    "what is are a an the how many much often long does do i you my need needs can to of for in on and or with it mean means which when why where get work works there card cards").split(" "));
  function antwort(q) {
    const alle = words(q), toks = alle.filter((w) => !LEER.has(w)); if (!toks.length) return [];
    const trifft = (t, w) => w === t ? 3 : NAMEN.has(t) ? 0 : t.length >= 3 && w.startsWith(t) ? 2 : t.length >= 5 && near(t, w) ? 1 : 0, L = [];
    for (const a of ANTW) {
      let sum = 0; for (const t of toks) { const p = a._x.reduce((m, w, i) => Math.max(m, trifft(t, w) - i / 100), 0); if (p <= 0) { sum = 0; break; } sum += p; }
      if (sum) L.push([sum, a]);
    }
    L.sort((x, y) => y[0] - x[0]);
    return L.slice(0, 1).map((x) => x[1]);
  }

  // ---------- UI
  let root, input, list, status, isOpen = false, bewegt = false, active = -1, flat = [], lastFocus = null, pickCb = null, moreCb = null, uid = 0, prevOverflow = "";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const title = (e) => (lang === "de" ? e.de || e.en : e.en || e.de) || "";
  const subt = (e) => (lang === "de" ? e.s_de || e.s_en || e.area_de || e.area_en : e.s_en || e.s_de || e.area_en || e.area_de) || "";

  function ensureCss() {
    if ([...document.querySelectorAll('link[rel~="stylesheet"]')].some((l) => l.href === CSS_URL || l.hasAttribute("data-hfhs"))) return;
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = CSS_URL; l.setAttribute("data-hfhs", "");
    (document.head || document.documentElement).appendChild(l);
  }
  function build() {
    if (root) return;
    ensureCss();
    root = document.createElement("div");
    root.className = "hfhs"; root.hidden = true;
    root.innerHTML = `<div class="hfhs-back" data-close></div>
<div class="hfhs-box" role="dialog" aria-modal="true" aria-labelledby="hfhs-lbl">
  <div class="hfhs-head">
    <label id="hfhs-lbl" class="hfhs-sr" for="hfhs-in"></label>
    <svg class="hfhs-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
    <input id="hfhs-in" class="hfhs-in" type="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"
      role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="hfhs-list">
    <button type="button" class="hfhs-x" data-close><span class="hfhs-esc">Esc</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
  </div>
  <div class="hfhs-body"><div id="hfhs-list" class="hfhs-list" role="listbox"></div><p class="hfhs-status" aria-live="polite"></p></div>
  <div class="hfhs-foot" aria-hidden="true"></div>
</div>`;
    document.body.appendChild(root);
    input = root.querySelector(".hfhs-in"); list = root.querySelector(".hfhs-list"); status = root.querySelector(".hfhs-status");
    input.addEventListener("input", () => { active = -1; bewegt = false; render(); });
    input.addEventListener("keydown", onKey);
    root.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-close]")) { close(); return; }
      const o = ev.target.closest("[data-idx]"); if (o) pick(+o.dataset.idx);
    });
    list.addEventListener("mousemove", (ev) => { const o = ev.target.closest("[data-idx]"); if (o && +o.dataset.idx !== active) { bewegt = true; setActive(+o.dataset.idx, false); } });
    list.addEventListener("error", (ev) => { const t = ev.target; if (t && t.tagName === "IMG") t.replaceWith(badge(t.dataset.k)); }, true);
    root.addEventListener("keydown", (ev) => { if (ev.key === "Tab") { ev.preventDefault(); input.focus(); } }); // focus trap
    labels();
  }
  function labels() {
    if (!root) return;
    const t = T();
    root.querySelector("#hfhs-lbl").textContent = t.label;
    root.querySelector(".hfhs-box").setAttribute("aria-label", t.label);
    root.querySelector(".hfhs-x").setAttribute("aria-label", t.close);
    root.querySelector(".hfhs-foot").textContent = t.keys;
    list.setAttribute("aria-label", t.label);
    input.placeholder = t.ph;
  }
  function badge(k) { const s = document.createElement("span"); s.className = "hfhs-badge hfhs-k-" + (k || "page"); s.textContent = BADGE[k] || "•"; return s; }
  const icon = (e) => e.img ? `<img src="${esc(imgUrl(e.img))}" alt="" loading="lazy" decoding="async" width="36" height="36" data-k="${esc(e.k)}">`
    : `<span class="hfhs-badge hfhs-k-${esc(e.k)}">${esc(BADGE[e.k] || "•")}</span>`;

  function render() {
    if (!root) return;
    const q = input.value, t = T();
    let groups;
    if (!norm(q)) {
      { const P = shownPages(); groups = P.length ? [{ k: "page", items: P, total: P.length, all: true }] : []; }
      { let rec = []; try { rec = recentFn ? recentFn() || [] : []; } catch (e) {} if (rec.length) groups.unshift({ k: "recent", items: rec.map((e) => Object.assign({}, e, { k: "page" })), total: rec.length, all: true }); }
      status.textContent = t.hint;
    } else {
      groups = search(q);
      status.textContent = groups.length ? "" : loading ? t.load : failed ? t.fail : t.none + " „" + q.trim() + "“";
      if (!groups.length && !DATA && !failed && !loading) load();
    }
    flat = []; let html = "";
    const A = antwort(q);
    for (const a of A) {
      const x = a[lang], i = a.h ? flat.push({ k: "page", h: a.h, de: a.de[0], en: a.en[0] }) - 1 : -1;
      html += `<div class="hfhs-grp"><div class="hfhs-gh" role="presentation">${esc(t.g.antwort)}</div><div class="hfhs-antw${i < 0 ? "" : " hfhs-opt"}"${i < 0 ? "" : ` role="option" id="hfhs-o${i}" data-idx="${i}" aria-selected="false"`}><b>${esc(x[0])}</b><p>${esc(x[1])}</p><small>${esc(t.quelle)}${i < 0 ? "" : ` · <u>${esc(t.mehr)}</u>`}</small></div></div>`;
    }
    for (const g of groups) {
      const gid = "hfhs-g" + (++uid);
      const more = !g.all && g.total > g.items.length ? `<span class="hfhs-more">${esc(t.more(g.total - g.items.length))}</span>` : "";
      html += `<div class="hfhs-grp" role="group" aria-labelledby="${gid}"><div class="hfhs-gh" id="${gid}" role="presentation">${esc(t.g[g.k] || g.k)}${more}</div>`;
      for (const e of g.items) {
        const i = flat.push(e) - 1, s = subt(e);
        html += `<div class="hfhs-opt" role="option" id="hfhs-o${i}" data-idx="${i}" aria-selected="false">${icon(e)}<span class="hfhs-txt"><span class="hfhs-t">${esc(title(e))}</span>${s ? `<span class="hfhs-s">${esc(s)}</span>` : ""}</span></div>`;
      }
      html += "</div>";
    }
    const erste = A.length && A[0].h && flat.length > 1 ? 1 : 0;   // Enter öffnet wie bisher den ersten Treffer, nicht die Antwort: Die ist schon gelesen. Gibt es keinen, öffnet es die Seite zur Antwort
    // Skills und Exercising-Fragen kennt nur die Suche des Wikis, sie lädt dafür eigene Daten: mit demselben Wort dort weitersuchen
    if (moreCb && norm(q)) { const i = flat.push({ _q: q.trim() }) - 1; html += `<div class="hfhs-opt hfhs-wiki" role="option" id="hfhs-o${i}" data-idx="${i}" aria-selected="false"><span class="hfhs-badge">📖</span><span class="hfhs-txt"><span class="hfhs-t">${esc(t.wiki(q.trim()))}</span><span class="hfhs-s">${esc(t.wikiS)}</span></span></div>`; }
    list.innerHTML = html;
    list.hidden = !flat.length && !A.length;
    status.hidden = !status.textContent || (A.length && !loading);
    root.classList.toggle("hfhs-empty", !norm(q));
    setActive(flat.length ? (active >= 0 && active < flat.length ? active : (norm(q) ? Math.min(erste, flat.length - 1) : -1)) : -1, false);
  }
  function setActive(i, scroll) {
    const prev = list.querySelector('[aria-selected="true"]'); if (prev) prev.setAttribute("aria-selected", "false");
    active = i;
    const el = i >= 0 ? list.querySelector("#hfhs-o" + i) : null;
    if (el) {
      el.setAttribute("aria-selected", "true"); input.setAttribute("aria-activedescendant", el.id);
      if (scroll) el.scrollIntoView({ block: "nearest" });
    } else input.removeAttribute("aria-activedescendant");
  }
  function onKey(ev) {
    const n = flat.length;
    if (ev.key === "ArrowDown") { bewegt = true; ev.preventDefault(); if (n) setActive((active + 1) % n, true); }
    else if (ev.key === "ArrowUp") { bewegt = true; ev.preventDefault(); if (n) setActive(active <= 0 ? n - 1 : active - 1, true); }
    else if (ev.key === "Enter") { ev.preventDefault(); if (n) pick(active >= 0 ? active : 0); }
    else if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); if (input.value) { input.value = ""; active = -1; render(); } else close(); }
  }
  function pick(i) {
    const e = flat[i]; if (!e) return;
    close();
    if (e._q) return moreCb(e._q);
    const clean = {}; for (const k in e) if (k.charAt(0) !== "_") clean[k] = e[k];
    try { if (pickCb) pickCb(e.h, clean); else location.hash = e.h; }
    catch (err) { setTimeout(() => { throw err; }); }
  }

  function open(q) {
    if (!document.body) { document.addEventListener("DOMContentLoaded", () => open(q), { once: true }); return; }
    build();
    if (!isOpen) {
      lastFocus = document.activeElement;
      root.hidden = false; isOpen = true;
      prevOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
    }
    if (typeof q === "string") input.value = q;
    active = -1; bewegt = false;
    render();
    load();
    input.focus();
    if (input.value) input.select();   // das Wort vom letzten Mal ist markiert: wer tippt, ersetzt es
  }
  function close() {
    if (!isOpen) return;
    isOpen = false; root.hidden = true;
    document.documentElement.style.overflow = prevOverflow;
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    lastFocus = null;
  }

  document.addEventListener("keydown", (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && !ev.shiftKey && (ev.key === "k" || ev.key === "K")) {
      ev.preventDefault();
      if (isOpen) close(); else open();
    }
  });

  window.HFHSearch = {
    open,
    close,
    isOpen: () => isOpen,
    addPages(arr) {
      const base = PAGES.length;
      (Array.isArray(arr) ? arr : []).forEach((p, j) => {
        if (!p || !p.h) return;
        const e = Object.assign({}, p, { k: "page" });
        PAGES = PAGES.filter((x) => x.h !== e.h);
        e._i = -100000 + base + j; PAGES.push(prep(e));
      });
      if (isOpen) render();
    },
    setRecent(fn) { recentFn = typeof fn === "function" ? fn : null; if (isOpen) render(); },
    setPageFilter(fn) { pageOk = typeof fn === "function" ? fn : () => true; if (isOpen) render(); },
    onPick(cb) { pickCb = typeof cb === "function" ? cb : null; },
    onMore(cb) { moreCb = typeof cb === "function" ? cb : null; },
    setLang(l) {
      lang = l === "de" ? "de" : "en";
      labels(); if (isOpen) render();
    },
    preload: load
  };
  // initial language from <html lang>
  window.HFHSearch.setLang((document.documentElement.getAttribute("lang") || "en").slice(0, 2));
})();
