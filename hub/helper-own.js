/* Extrafiguren der Hilfe-Figur für das Konto des Inhabers. hub/helper.js lädt diese Datei nur, wenn der Server das Konto als Inhaber meldet.
   Hier stehen KEINE Bilder und keine Namen: alles kommt aus /api/priv, und dieser Dienst antwortet nur dem Inhaber (functions/api/priv).
   Ein „Look“ ist ein Ordner mit look.json {name, style, view, order, w, anim:{idle:[Bilder, Sekunden], …}}, stand.webp, head.webp und
   je Bewegung <bewegung>-<bilder>.webp (alle Bilder nebeneinander, 240 px hoch, w px je Bild; größer im selben Seitenverhältnis geht auch).
   Neuer Style oder neue Darstellung (view: pixel, 3d, real) = neuer Ordner als ZIP laden. */
window.HFHOwn = function (h) {
  "use strict";
  const { st, save, btn, esc, tx, t5 } = h;
  const FILE = /(?:^|\/)([a-z0-9-]{1,30})\/([a-z0-9-]{1,20}\.(?:webp|png|json))$/;
  const VIEW = { pixel: "Pixel", "3d": "3D", real: "Real" };   // Darstellungen einer Figur, in dieser Reihenfolge
  let looks = {}, note = "", v = 0, wardrobe = null, script = null;

  // Garderobe (hub/garderobe.js): nur, wenn für dieses Konto eine hochgeladen ist
  async function dresser() {
    const r = await fetch("/api/priv/garderobe/teile.json", { credentials: "same-origin", cache: "no-store" });
    if (!r.ok) return null;
    const data = await r.json();
    script = script || new Promise((ok, no) => {
      const s = document.createElement("script"); s.src = "hub/garderobe.js";
      s.onload = ok; s.onerror = () => { script = null; no(new Error("garderobe")); }; document.head.appendChild(s);
    });
    await script;
    return window.HFHGarderobe(data, { tx, t5, changed: async (use) => {
      if (use) { st.x = "garderobe"; save(); }
      const l = await wardrobe.look(); if (!l) return;
      looks.garderobe = l; h.set(looks);
    } });
  }

  async function refresh() {
    const r = await fetch("/api/priv", { credentials: "same-origin", cache: "no-store" });
    if (!r.ok) return;
    looks = {};
    for (const l of (await r.json()).looks.sort((a, b) => (a.order || 0) - (b.order || 0))) {
      const anim = { w: +l.w };
      for (const k in l.anim) anim[k] = l.anim[k];
      const id = l.id, ver = v;
      looks[id] = { name: String(l.name), style: String(l.style || id), view: VIEW[l.view] ? l.view : "pixel", anim,
        url: (n) => "/api/priv/" + id + "/" + (anim[n] ? n + "-" + anim[n][0] : n) + ".webp" + (ver ? "?v=" + ver : "") };
    }
    try {
      wardrobe = await dresser();
      const l = wardrobe && await wardrobe.look();
      if (l) looks.garderobe = l;
    } catch (e) { wardrobe = null; /* ohne Garderobe geht alles andere weiter */ }
    // als Standard: solange noch nie etwas anderes gewählt wurde
    const first = Object.keys(looks)[0];
    if (first && st.x === undefined) { st.x = first; save(); }
    h.set(looks);
  }

  // ---------- ZIP lesen (gespeichert oder deflate) und Datei für Datei hochladen ----------
  async function unzip(file) {
    const buf = await file.arrayBuffer(), d = new DataView(buf), out = [];
    let e = buf.byteLength - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("zip");
    let p = d.getUint32(e + 16, true);
    for (let i = d.getUint16(e + 10, true); i > 0; i--) {
      const method = d.getUint16(p + 10, true), size = d.getUint32(p + 20, true), nl = d.getUint16(p + 28, true), at = d.getUint32(p + 42, true);
      const name = new TextDecoder().decode(new Uint8Array(buf, p + 46, nl));
      p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
      const start = at + 30 + d.getUint16(at + 26, true) + d.getUint16(at + 28, true);
      let data = new Blob([new Uint8Array(buf, start, size)]);
      if (method === 8) data = await new Response(data.stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob();
      else if (method !== 0) throw new Error("zip");
      const m = FILE.exec(name); if (m) out.push({ look: m[1], file: m[2], data });
    }
    return out;
  }
  function tell(text) { note = text; const n = document.querySelector("#hlpbox .own-note"); if (n) n.textContent = text; }
  async function upload(file) {
    try {
      const list = await unzip(file);
      if (!list.length) throw new Error("empty");
      // look.json zuletzt: ein Look erscheint erst, wenn alle seine Bilder da sind
      const last = (f) => f.file === "look.json" || f.file === "teile.json";
      list.sort((a, b) => last(a) - last(b));
      let n = 0;
      for (const f of list) {
        const r = await fetch("/api/priv/" + f.look + "/" + f.file, { method: "POST", credentials: "same-origin", body: f.data });
        if (!r.ok) throw new Error(String(r.status));
        tell(++n + " / " + list.length);
      }
      v++; note = tx(t5("Fertig geladen.", "Uploaded.", "Cargado.", "Importé.", "Enviado."));
      await refresh();
    } catch (e) { tell(tx(t5("Das hat nicht geklappt. Ist es das richtige ZIP?", "That did not work. Is it the right ZIP?", "No funcionó. ¿Es el ZIP correcto?", "Échec. Est-ce le bon ZIP ?", "Não funcionou. É o ZIP certo?"))); }
  }
  document.addEventListener("change", (e) => {
    const i = e.target; if (!i.matches || !i.matches("#hlpbox .own-zip") || !i.files[0]) return;
    tell("…"); upload(i.files[0]);
  });

  document.addEventListener("click", (e) => { if (wardrobe && e.target.closest && e.target.closest("#hlpbox .own-wardrobe")) wardrobe.open(); });

  // ---------- Auswahl ----------
  const seg = (title, items) => `<div class="hlp-opt"><h4>${esc(title)}</h4><div class="hlp-seg" role="radiogroup" aria-label="${esc(title)}">${items.map(([id, label, on]) =>
    btn("extra", esc(label), "", ` role="radio" data-id="${esc(id)}" aria-checked="${on}"`)).join("")}</div></div>`;
  const uniq = (list) => list.filter((x, i) => list.indexOf(x) === i);

  const loader = () => `<label class="own"><span>${esc(tx(t5("Eigene Figur laden (ZIP)", "Load your own character (ZIP)", "Cargar tu personaje (ZIP)", "Charger ton personnage (ZIP)", "Carregar seu personagem (ZIP)")))}</span><input type="file" class="own-zip" accept=".zip"></label><p class="own-note" role="status">${esc(note)}</p>`;

  refresh().catch(() => {});
  return {
    load: () => refresh().catch(() => {}),
    clear() { looks = {}; wardrobe = null; document.getElementById("gdb")?.remove(); h.set({}); },
    // oben in der Figurenauswahl: je Name eine Kachel; ist noch nichts geladen, steht hier gleich der Ladeknopf
    // (außerhalb der <section>, damit die Suche ihn nie ausblendet)
    pick() {
      const ids = Object.keys(looks), names = uniq(ids.map((i) => looks[i].name));
      if (!ids.length) return loader();
      return `<section class="own-sec"><h4>${esc(tx(t5("Nur für dich", "Only for you", "Solo para ti", "Rien que pour toi", "Só para você")))}</h4><div class="chars">${names.map((name) => {
        const id = ids.find((i) => looks[i].name === name), on = !!looks[h.cur()] && looks[h.cur()].name === name;
        return btn("extra", `<img alt="" src="${looks[id].url("head")}" width="56" height="56"><span>${esc(name)}</span>`, on ? "on" : "", ` data-id="${esc(id)}" data-q="${esc(name.toLowerCase())}" aria-pressed="${on}"`);
      }).join("")}</div></section>`;
    },
    // unter „Anpassen“: Style und Ansicht der gewählten Extrafigur, darunter das Laden neuer Looks
    custom() {
      const c = looks[h.cur()]; let html = "";
      if (c) {
        const same = Object.keys(looks).filter((i) => looks[i].name === c.name);
        const find = (style, view) => same.find((i) => looks[i].style === style && looks[i].view === view) || same.find((i) => looks[i].style === style);
        // die Darstellung wechselt über alle Styles hinweg; zurück auf Pixel führt in die Garderobe, wenn es eine gibt
        const as = (view) => { const l = same.filter((i) => looks[i].view === view);
          return (view === "pixel" && l.includes("garderobe") && "garderobe") || l.find((i) => looks[i].style === c.style) || l[0]; };
        html += seg("Style", uniq(same.map((i) => looks[i].style)).map((s) => [find(s, c.view), s, s === c.style]))
          + seg(tx(t5("Ansicht", "View", "Vista", "Vue", "Visual")), Object.keys(VIEW).filter(as).map((w) => [w === c.view ? h.cur() : as(w), VIEW[w], w === c.view]));
      }
      if (wardrobe) html += `<button type="button" class="own-wardrobe">${esc(tx(t5("👗 Garderobe", "👗 Wardrobe", "👗 Armario", "👗 Garde-robe", "👗 Guarda-roupa")))}</button>`;
      return html + loader();
    }
  };
};
