/* Garderobe der privaten Extrafigur. hub/helper-own.js lädt diese Datei nur, wenn der Server für das Inhaberkonto eine Garderobe hat.
   Hier stehen KEINE Bilder, Namen oder Kleidungsstücke: alles kommt aus /api/priv/garderobe/ (teile.json und je Teil eine <id>.webp).
   teile.json: {name, w, h, stand:[x,y,breite,höhe], head:[x,y,kante], order:[Teile von hinten nach vorne], base:[Teile, die immer da sind],
     slots:[{id, label, default, options:[{id, label, parts:[…]}]}], presets:[{label, pick:{slot:option}}],
     moods:{slot, idle, wave, talk, cheer, angry, point} (je Anlass eine Option dieses Slots, z. B. ein Gesicht)}
   Regeln: ein Slot zeigt immer genau eine Wahl, ohne eigene Wahl die Standardwahl (Grundkleidung). Lädt ein Teil einer Wahl nicht,
   gilt die Standardwahl; fehlt auch dort etwas oder ein festes Teil, wird gar nichts gezeichnet. So ist die Figur nie nur halb angezogen.
   Eine Wahl kann drop:[slot-ids] haben (diese Slots werden dabei nicht gezeichnet, z. B. ein Komplett-Outfit statt Ober- und
   Unterteil) und without:[Teile] (diese Teile fallen weg, z. B. ein Haarteil unter einer Mütze). Wer in einem ausgeblendeten Slot
   etwas wählt, legt die ausblendende Wahl ab.
   Ein Slot mit keep:true bleibt beim Wählen eines Komplettlooks, wie er ist.
   moods macht aus der Wahl kurze Bildstreifen: beim Warten schließt sie kurz die Augen (moods.idle), bei den anderen Anlässen
   der Hilfe-Figur zeigt sie die genannte Option.
   Neue Kleidung = neues ZIP mit mehr Optionen, ohne Änderung hier. */
window.HFHGarderobe = function (data, h) {
  "use strict";
  const { tx, t5, changed } = h;
  const KEY = "hfh3in1:garderobe";   // hfh3in1: gleicht hub/account.js nicht ab, die Wahl gilt je Gerät
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const images = new Map();
  let pick = {};
  try { pick = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}

  function image(id) {
    if (!images.has(id)) images.set(id, new Promise((ok) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => { images.delete(id); ok(null); };   // beim nächsten Mal neu versuchen
      i.src = "/api/priv/garderobe/" + encodeURIComponent(id) + ".webp";
    }));
    return images.get(id);
  }
  const option = (slot, id) => slot.options.find((o) => o.id === id) || slot.options.find((o) => o.id === slot.default);
  const complete = async (parts) => (await Promise.all(parts.map(image))).every(Boolean);

  // die Figur in voller Größe, oder null
  async function compose(over) {
    const chosen = { ...pick, ...over };
    if (!(await complete(data.base))) return null;
    const worn = [];
    for (const slot of data.slots) {
      let o = option(slot, chosen[slot.id]);
      if (!(await complete(o.parts))) { o = option(slot, slot.default); if (!(await complete(o.parts))) return null; }
      worn.push([slot, o]);
    }
    const dropped = new Set(worn.flatMap(([, o]) => o.drop || [])), parts = new Set(data.base);
    for (const [slot, o] of worn) if (!dropped.has(slot.id)) o.parts.forEach((p) => parts.add(p));
    for (const [, o] of worn) (o.without || []).forEach((p) => parts.delete(p));
    const c = document.createElement("canvas"); c.width = data.w; c.height = data.h;
    const g = c.getContext("2d");
    for (const id of data.order) if (parts.has(id)) g.drawImage(await image(id), 0, 0);
    return c;
  }
  function cut(src, x, y, w, hh, outW, outH) {
    const c = document.createElement("canvas"); c.width = outW; c.height = outH;
    const g = c.getContext("2d"), s = Math.min(outW / w, outH / hh);
    g.imageSmoothingQuality = "high";
    g.drawImage(src, x, y, w, hh, (outW - w * s) / 2, outH - hh * s, w * s, hh * s);
    return c.toDataURL("image/png");
  }
  // je Anlass: wie viele Bilder, wie viele Sekunden, welche davon zeigen die Stimmung
  const CLIPS = { idle: [12, 6, (i) => i === 11], wave: [2, 1.6, () => true], talk: [8, 2, (i) => i % 2 === 1],
    cheer: [2, 1.8, () => true], angry: [2, 1.8, () => true], point: [2, 2.4, () => true] };
  // die Figur als Bildfolge nebeneinander, 160 x 240 je Bild; beim Warten hebt sie sich dabei leicht (Atmen)
  function strip(calm, mood, [frames, , shows], breathe) {
    const c = document.createElement("canvas"); c.width = 160 * frames; c.height = 240;
    const g = c.getContext("2d");
    for (let i = 0; i < frames; i++) g.drawImage(shows(i) ? mood : calm, 160 * i, breathe && i >= 3 && i < 9 ? -1 : 0);
    return c.toDataURL("image/webp", 0.92);
  }
  // als Look für die Hilfe-Figur: ein Standbild, mit moods dazu die Bildstreifen
  async function look() {
    const c = await compose(); if (!c) return null;
    const small = (src) => { const k = document.createElement("canvas"); k.width = 160; k.height = 240;
      const g = k.getContext("2d"), [x, y, w, hh] = data.stand, s = Math.min(160 / w, 240 / hh);
      g.imageSmoothingQuality = "high"; g.drawImage(src, x, y, w, hh, (160 - w * s) / 2, 240 - hh * s, w * s, hh * s); return k; };
    const calm = small(c), stand = calm.toDataURL("image/png"), [x, y, s] = data.head, head = cut(c, x, y, s, s, 112, 112);
    const anim = { w: 160 }, urls = { stand, head }, m = data.moods;
    if (m) {
      const made = new Map();
      for (const name in CLIPS) {
        if (!m[name]) continue;
        if (!made.has(m[name])) { const v = await compose({ [m.slot]: m[name] }); made.set(m[name], v ? small(v) : calm); }
        urls[name] = strip(calm, made.get(m[name]), CLIPS[name], name === "idle");
        anim[name] = CLIPS[name].slice(0, 2);
      }
    }
    return { name: String(data.name), style: tx(t5("Garderobe", "Wardrobe", "Armario", "Garde-robe", "Guarda-roupa")), view: "pixel", anim,
      url: (n) => urls[n] || stand };
  }

  // ---------- Fenster ----------
  const CSS = `#gdb{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:12px}
#gdb>div{display:flex;gap:16px;background:var(--h-card);color:var(--h-text);border:1px solid var(--h-line);border-radius:16px;padding:16px;max-width:760px;width:100%;max-height:100%;overflow:auto}
#gdb canvas{flex:1 1 0;min-width:0;width:100%;height:auto;max-height:78vh;object-fit:contain;align-self:flex-start}
#gdb .side{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:10px}
#gdb h4{margin:0 0 4px;font-size:13px;color:var(--h-faint)}
#gdb .row{display:flex;flex-wrap:wrap;gap:6px}
#gdb button{font:inherit;font-size:13px;min-height:36px;padding:6px 12px;border-radius:10px;border:2px solid transparent;background:var(--h-card-hi);color:inherit;cursor:pointer}
#gdb button[aria-checked="true"]{border-color:var(--h-sel);background:var(--h-sel-soft)}
#gdb .use{background:var(--h-main);color:var(--h-on-main);font-weight:700}
@media (max-width:600px){#gdb>div{flex-direction:column}#gdb canvas{flex:none;max-height:46vh}#gdb .side{flex:none}}`;
  let box = null, run = 0;
  async function paint() {
    const n = ++run, c = await compose(); if (!box || n !== run) return;
    const view = box.querySelector("canvas"), g = view.getContext("2d");
    g.clearRect(0, 0, view.width, view.height);
    if (c) g.drawImage(c, ...data.stand, 0, 0, view.width, view.height);
    for (const b of box.querySelectorAll("[data-slot]")) b.setAttribute("aria-checked", String(option(data.slots.find((s) => s.id === b.dataset.slot), pick[b.dataset.slot]).id === b.dataset.opt));
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(pick)); } catch (e) {} paint(); changed(false); }
  function close() { if (box) box.remove(); box = null; document.removeEventListener("keydown", esc_, true); }
  const esc_ = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
  function open() {
    close();
    box = document.createElement("div"); box.id = "gdb"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", String(data.name));
    const b = (label, extra) => `<button type="button" ${extra}>${esc(label)}</button>`;
    box.innerHTML = `<style>${CSS}</style><div><canvas width="${data.stand[2]}" height="${data.stand[3]}"></canvas><div class="side">`
      + `<div class="row">${(data.presets || []).map((p, i) => b(p.label, `data-preset="${i}"`)).join("")}</div>`
      + data.slots.map((s) => `<div><h4>${esc(s.label)}</h4><div class="row" role="radiogroup" aria-label="${esc(s.label)}">${s.options.map((o) =>
        b(o.label, `role="radio" data-slot="${esc(s.id)}" data-opt="${esc(o.id)}" aria-checked="false"`)).join("")}</div></div>`).join("")
      + `<div class="row">${b(tx(t5("Als Figur zeigen", "Show as my helper", "Usar como ayudante", "Afficher comme assistant", "Usar como ajudante")), 'class="use"')}${b(tx(t5("Schließen", "Close", "Cerrar", "Fermer", "Fechar")), 'class="shut"')}</div></div></div>`;
    box.addEventListener("click", (e) => {
      const t = e.target.closest("button");
      if (!t) { if (e.target === box) close(); return; }
      if (t.classList.contains("shut")) return close();
      if (t.classList.contains("use")) { close(); return void changed(true); }
      if (t.dataset.preset !== undefined) {   // ein Komplettlook lässt Slots mit keep (z. B. Frisur) stehen
        const kept = data.slots.filter((s) => s.keep && pick[s.id]).map((s) => [s.id, pick[s.id]]);
        pick = { ...Object.fromEntries(kept), ...data.presets[+t.dataset.preset].pick };
      }
      else {
        for (const s of data.slots) if ((option(s, pick[s.id]).drop || []).includes(t.dataset.slot)) delete pick[s.id];
        pick[t.dataset.slot] = t.dataset.opt;
      }
      store();
    });
    document.body.appendChild(box);
    document.addEventListener("keydown", esc_, true);
    box.querySelector("button").focus();
    paint();
  }
  return { open, look };
};
