// Verhalten der festen Seiten (/players/…, /codes/ … aus tools/seiten/build.cjs). Ohne dieses Skript steht der ganze Inhalt trotzdem da, es macht ihn nur bequemer:
// Aussehen aus den Einstellungen des Hubs, Marken „läuft / startet in … / vorbei“, Filter, Suche mit Vorschlägen, Codes kopieren.
(function () {
  "use strict";
  // Einstellungen des Hubs (hub/shell.js, Schlüssel hfh:ui) vor dem ersten Bild setzen, damit nichts umspringt
  try {
    const u = JSON.parse(localStorage.getItem("hfh:ui") || "{}"), h = document.documentElement;
    if (u.theme) h.dataset.hubTheme = u.theme; if (u.acc && u.acc !== "teal") h.dataset.hubAcc = u.acc; if (u.size && u.size !== "m") h.dataset.hubSize = u.size;
  } catch (e) {}

  const $$ = (s, r) => [...(r || document).querySelectorAll(s)], el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const DAY = 864e5, inDays = (ms) => { const d = Math.floor(ms / DAY), h = Math.floor(ms / 36e5); return d >= 2 ? d + " days" : d === 1 ? "1 day" : h >= 2 ? h + " hours" : "1 hour"; };

  // ---------- Termine: Die Seite kennt den Tag nicht, an dem jemand liest. Das ergänzt der Browser ----------
  function dates() {
    const now = Date.now();
    for (const tr of $$("tr[data-s]")) {
      const s = Date.parse(tr.dataset.s), e = Date.parse(tr.dataset.e || ""), first = tr.cells[0]; if (!s) continue;
      if (s > now) first.append(el("span", "h-tag", (tr.dataset.est ? "in about " : "in ") + inDays(s - now)));
      else if (e > now) { tr.classList.add("now"); first.append(el("span", "h-tag good", "now, " + inDays(e - now) + " left")); }
      else if (tr.dataset.e) tr.classList.add("over");
    }
    // Release-Plan: Was seit dem letzten Bau erschienen ist, wandert zu den erschienenen Karten
    const a = document.querySelector("#pg-next tbody"), b = document.querySelector("#pg-out tbody");
    if (a && b) for (const tr of $$("tr:not([data-est])", a)) if (Date.parse(tr.dataset.s) <= now) b.prepend(tr);
    const w = document.getElementById("pg-week"), cur = w && document.querySelector(".pg-wk tr.now");
    if (cur) {
      const [school, spec, counter] = cur.dataset.w.split("|"), next = cur.nextElementSibling;
      w.append(el("span", "h-over", "This week"), el("b", "h-ct", school), document.createTextNode(`Its specialty is ${spec}, so bring a ${counter} team. ${next ? `From Monday: ${next.dataset.w.split("|")[0]}.` : ""}`)); w.hidden = false;
    }
  }

  // Die offene Seite steht in der Leiste am Handy oft rechts außerhalb
  function nav() { const a = document.querySelector(".pg-nav [aria-current]"), box = a && a.parentElement; if (a && a.offsetLeft + a.offsetWidth > box.clientWidth) box.scrollLeft = a.offsetLeft - 40; }

  // Breite Tabellen rollt man am Handy seitlich. Steht kein Link darin, kommt man mit der Tastatur sonst nicht hinein
  function wide() { for (const d of $$(".pg-scroll")) if (d.scrollWidth > d.clientWidth + 1 && !d.querySelector("a,button")) { const c = d.querySelector("caption"), h = d.closest(".pg-sec") && d.closest(".pg-sec").querySelector("h2"); d.tabIndex = 0; d.setAttribute("role", "region"); d.setAttribute("aria-label", (c || h || document.querySelector("h1")).textContent); } }

  // ---------- Filter der Übersichten: ?q=… in der Adresse füllt ihn aus ----------
  function filters() {
    const box = document.querySelector(".pg-filter"); if (!box) return;
    const inp = box.querySelector("input"), items = $$("main [data-k]"), groups = $$("[data-g]", box), on = {}, count = box.querySelector(".pg-count"), secs = $$("main .pg-sec").filter((s) => s.querySelector("[data-k]"));
    const run = () => {
      const words = norm(inp.value).split(" ").filter(Boolean); let n = 0;
      for (const x of items) { const ok = Object.keys(on).every((g) => !on[g] || x.dataset[g] === on[g]) && words.every((w) => norm(x.dataset.k).includes(w)); x.hidden = !ok; if (ok) n++; }
      for (const s of secs) s.hidden = !s.querySelector("[data-k]:not([hidden])");
      count.textContent = words.length || Object.values(on).some(Boolean) ? (n ? `${n} of ${items.length}` : "Nothing found") : "";
    };
    inp.addEventListener("input", run);
    for (const g of groups) { const k = g.dataset.g, bs = $$("button", g); for (const b of bs) b.addEventListener("click", () => { on[k] = on[k] === b.dataset.f ? "" : b.dataset.f; for (const x of bs) x.setAttribute("aria-pressed", String(x.dataset.f === on[k])); run(); }); }
    box.hidden = false; const q = new URLSearchParams(location.search).get("q"); if (q) { inp.value = q; run(); }
  }
  const norm = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

  // ---------- Suche im Kopf: lädt ihre Liste erst, wenn jemand hineintippt ----------
  let list = null; const load = () => list || (list = fetch("/search/seiten.json").then((r) => (r.ok ? r.json() : [])).then((a) => a.map((r) => ({ n: r[0], u: r[1], k: r[2], t: norm(r[0]) }))).catch(() => { list = null; return []; }));
  function find(rows, q) {
    const words = norm(q).split(" ").filter(Boolean); if (!words.length) return [];
    // je Wort: Anfang eines Worts zählt mehr als mittendrin; ein ganzes Wort am meisten
    return rows.map((r) => { let s = 0; for (const w of words) { const i = (" " + r.t).indexOf(" " + w); if (i >= 0) s += (" " + r.t + " ").includes(" " + w + " ") ? 3 : 2; else if (r.t.includes(w)) s += 1; else return null; } return { r, s: s + (r.k === "Page" ? .5 : r.k === "Player" ? .4 : 0) }; }).filter(Boolean).sort((a, b) => b.s - a.s || a.r.t.length - b.r.t.length).slice(0, 10).map((x) => x.r);
  }
  function search() {
    const form = document.querySelector(".pg-find"); if (!form) return;
    const inp = form.querySelector("input"), ul = el("ul", "pg-hits"); let hits = [], at = -1, turn = 0; ul.id = "pg-hits"; ul.setAttribute("role", "listbox"); ul.setAttribute("aria-label", "Search results"); ul.hidden = true; form.append(ul);
    for (const [k, v] of [["role", "combobox"], ["aria-expanded", "false"], ["aria-controls", "pg-hits"], ["aria-autocomplete", "list"]]) inp.setAttribute(k, v);
    const open = (on) => { ul.hidden = !on; inp.setAttribute("aria-expanded", String(on)); if (!on) { at = -1; inp.removeAttribute("aria-activedescendant"); } };
    const mark = (i) => { at = i; [...ul.children].forEach((li, j) => { li.setAttribute("aria-selected", String(j === i)); if (j === i) { inp.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); } }); };
    const run = async () => {
      const me = ++turn, q = inp.value; if (!q.trim()) { hits = []; return open(false); }
      const rows = await load(); if (me !== turn) return;   // eine ältere Eingabe überholt keine neuere
      hits = find(rows, q); at = -1; inp.removeAttribute("aria-activedescendant");
      ul.replaceChildren(...(hits.length ? hits.map((h, i) => { const li = el("li"), a = el("a", "", h.n); li.id = "pg-hit-" + i; li.setAttribute("role", "option"); li.setAttribute("aria-selected", "false"); a.href = h.u; a.tabIndex = -1; a.append(el("small", "", h.k)); li.append(a); return li; }) : [el("li", "none", "Nothing found. Try the search in the hub.")])); open(true);
    };
    inp.addEventListener("focus", () => { load(); if (inp.value.trim()) run(); }); inp.addEventListener("input", run);
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { if (!ul.hidden) { e.preventDefault(); open(false); } }
      else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && hits.length) { e.preventDefault(); if (ul.hidden) open(true); mark((at + (e.key === "ArrowDown" ? 1 : at < 0 ? 0 : -1) + hits.length) % hits.length); }
    });
    // Eingabetaste: der markierte, sonst der erste Treffer. Ohne Treffer geht die Suche des Hubs auf
    form.addEventListener("submit", async (e) => { e.preventDefault(); const q = inp.value.trim(); if (!q) return; const h = hits[Math.max(at, 0)] || find(await load(), q)[0]; location.href = h ? h.u : "/#wiki/home"; });
    document.addEventListener("click", (e) => { if (!form.contains(e.target)) open(false); }); form.addEventListener("focusout", (e) => { if (e.relatedTarget && !form.contains(e.relatedTarget)) open(false); });
  }

  // ---------- Codes kopieren ----------
  function copy() {
    if (!(navigator.clipboard && navigator.clipboard.writeText)) return;
    for (const b of $$("[data-copy]")) { b.hidden = false; b.setAttribute("aria-label", "Copy " + b.dataset.copy); b.addEventListener("click", async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Copied"; } catch (e) { b.textContent = "Mark it and copy"; } setTimeout(() => { b.textContent = "Copy"; }, 1800); }); }
  }

  const start = () => { for (const f of [nav, dates, filters, wide, search, copy]) try { f(); } catch (e) { console.error(e); } addEventListener("load", () => { if (window.HFHStat) window.HFHStat.page("page/" + location.pathname.split("/")[1]); }); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
