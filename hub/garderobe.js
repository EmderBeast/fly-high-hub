/* Garderobe der privaten Extrafigur. hub/helper-own.js lädt diese Datei nur, wenn der Server für das Inhaberkonto eine Garderobe hat.
   Hier stehen KEINE Bilder, Namen oder Kleidungsstücke: alles kommt aus /api/priv/garderobe/ (teile.json und je Teil eine <id>.webp).
   teile.json: {name, w, h, stand:[x,y,breite,höhe], head:[x,y,kante], order:[Teile von hinten nach vorne], base:[Teile, die immer da sind],
     slots:[{id, label, default, options:[{id, label, parts:[…]}]}], presets:[{label, pick:{slot:option}}],
     moods:{slot, idle, wave, talk, cheer, angry, point (je Anlass eine Option dieses Slots, z. B. ein Gesicht), sway:[Teile, die mitschwingen]}}
   Regeln: ein Slot zeigt immer genau eine Wahl, ohne eigene Wahl die Standardwahl (Grundkleidung). Lädt ein Teil einer Wahl nicht,
   gilt die Standardwahl; fehlt auch dort etwas oder ein festes Teil, wird gar nichts gezeichnet. So ist die Figur nie nur halb angezogen.
   Eine Wahl kann drop:[slot-ids] haben (diese Slots werden dabei nicht gezeichnet, z. B. ein Komplett-Outfit statt Ober- und
   Unterteil) und without:[Teile] (diese Teile fallen weg, z. B. ein Haarteil unter einer Mütze). Wer in einem ausgeblendeten Slot
   etwas wählt, legt die ausblendende Wahl ab.
   Körper (auch je als Wahl eines Slots): recolor:{parts:[…], mul:[r,g,b] (Hauttöne) | ramp:[dunkel,hell] (Haare) | hue:0..1 (gelbe
   Augen)}, widen:{factor, from, keep:[Teile]} (unterhalb der Zeile from breiter oder schmaler, außer keep) und grow:{factor, feet}
   (alles von der Fußlinie aus kleiner oder größer).
   Ein Slot mit keep:true bleibt beim Wählen eines Komplettlooks, wie er ist.
   moods macht aus der Wahl kurze Bildstreifen: Atmen, Hüpfer, Schritte und Schwingen sind Versatz, dazu zeigt sie je Anlass
   der Hilfe-Figur die genannte Option (beim Warten z. B. kurz geschlossene Augen).
   Neue Kleidung = neues ZIP mit mehr Optionen, ohne Änderung hier. */
window.HFHGarderobe = function (data, h) {
  "use strict";
  const { tx, t5, changed } = h;
  const SWAY = Math.max(1, Math.round((data.h || 1536) / 300));   // so weit schwingen Haare und Jacke, in Bildpunkten der Teile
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
  // Farbton (0..1), Helligkeit und Sättigung eines Bildpunkts
  function hls(r, g, b) {
    const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255, l = (max + min) / 2, d = max - min;
    if (!d) return [0, l, 0];
    const R = r / 255, G = g / 255, B = b / 255;
    const hh = max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
    return [hh / 6, l, d / (1 - Math.abs(2 * l - 1))];
  }
  function rgb(h, l, s) {
    const a = s * Math.min(l, 1 - l);
    return [0, 8, 4].map((n) => { const k = (n + h * 12) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); });
  }
  function change(p, i, how) {
    const r = p[i], g = p[i + 1], b = p[i + 2];
    let out = null;
    if (how.mul) {   // nur Hauttöne
      const [h, l] = hls(r, g, b);
      if ((h < 0.11 || h > 0.97) && l > 0.25 && r > b + 20) out = [r * how.mul[0], g * how.mul[1], b * how.mul[2]];
    } else if (how.ramp) {   // Haare nach Helligkeit einfärben; Konturen und warme Töne bleiben
      const l = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
      if (l >= 0.16 && r <= b + 25) { const t = Math.min(1, Math.max(0, (l - 0.25) / 0.68)); out = how.ramp[0].map((v, k) => v + (how.ramp[1][k] - v) * t); }
    } else if (how.hue !== undefined) {   // nur das Gelb der Augen
      const [h, l, s] = hls(r, g, b);
      if (h > 0.07 && h < 0.17 && s > 0.5 && l > 0.2) out = rgb(how.hue, l, s * 0.85);
    }
    if (out) { p[i] = out[0]; p[i + 1] = out[1]; p[i + 2] = out[2]; }
  }
  const painted = new Map();   // umgefärbte Teile nur einmal rechnen
  function colored(img, id, how) {
    const key = id + "|" + JSON.stringify([how.mul, how.ramp, how.hue]);
    if (!painted.has(key)) {
      const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
      const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) if (p[i + 3]) change(p, i, how);
      g.putImageData(d, 0, 0);
      painted.set(key, c);
    }
    return painted.get(key);
  }
  const complete = async (parts) => (await Promise.all(parts.map(image))).every(Boolean);

  // die Figur in voller Größe, oder null
  async function compose(over, sway) {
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
    const colors = worn.map(([, o]) => o.recolor).filter(Boolean), wide = worn.map(([, o]) => o.widen).find(Boolean);
    const size = worn.map(([, o]) => o.grow).find(Boolean);
    g.imageSmoothingEnabled = false;
    for (const id of data.order) if (parts.has(id)) {
      let img = await image(id);
      for (const how of colors) if (how.parts.includes(id)) img = colored(img, id, how);
      const dx = sway && sway.includes(id) ? SWAY : 0;
      if (!wide || (wide.keep || []).includes(id)) { g.drawImage(img, dx, 0); continue; }
      const y = wide.from, w = img.width * wide.factor;
      if (y) g.drawImage(img, 0, 0, img.width, y, dx, 0, img.width, y);
      g.drawImage(img, 0, y, img.width, img.height - y, dx + (img.width - w) / 2, y, w, img.height - y);
    }
    if (!size) return c;
    const small = document.createElement("canvas"); small.width = data.w; small.height = data.h;
    const s = small.getContext("2d"), f = size.factor; s.imageSmoothingEnabled = false;
    s.drawImage(c, data.w * (1 - f) / 2, size.feet * (1 - f), data.w * f, data.h * f);
    small.grow = size;
    return small;
  }
  function cut(src, x, y, w, hh, outW, outH) {
    const c = document.createElement("canvas"); c.width = outW; c.height = outH;
    const g = c.getContext("2d"), s = Math.min(outW / w, outH / hh);
    g.imageSmoothingQuality = "high";
    g.drawImage(src, x, y, w, hh, (outW - w * s) / 2, outH - hh * s, w * s, hh * s);
    return c.toDataURL("image/png");
  }
  // je Anlass: wie viele Bilder, wie viele Sekunden, welche davon zeigen die Stimmung
  const hop = [0, -6, -10, -6, 0, -4, -6, -3];
  const CLIPS = {
    idle: { n: 12, s: 3.6, mood: (i) => i === 11, move: (i) => [0, i >= 3 && i < 9 ? -1 : 0], sway: (i) => i >= 6 },
    walk: { n: 4, s: 0.6, move: (i) => [0, i % 2 ? -3 : 0], sway: (i) => i >= 2, own: true },
    wave: { n: 8, s: 1.2, mood: () => true, move: (i) => [0, hop[i]], sway: (i) => i >= 4 },
    talk: { n: 8, s: 2, mood: (i) => i % 2 === 1, move: (i) => [0, i % 4 === 1 ? -2 : 0], sway: (i) => i >= 4 },
    cheer: { n: 8, s: 1.1, mood: () => true, move: (i) => [0, hop[i] * 1.6], sway: (i) => i % 4 >= 2 },
    angry: { n: 8, s: 1, mood: () => true, move: (i) => [i < 6 ? (i % 2 ? 3 : -3) : 0, 0] },
    point: { n: 4, s: 2.4, mood: () => true, move: (i) => [0, i === 1 ? -3 : 0] } };
  // die Figur als Bildfolge nebeneinander, 160 x 240 je Bild
  function strip(frame, clip) {
    const c = document.createElement("canvas"); c.width = 160 * clip.n; c.height = 240;
    const g = c.getContext("2d");
    for (let i = 0; i < clip.n; i++) {
      const [x, y] = clip.move(i);
      g.save(); g.beginPath(); g.rect(160 * i, 0, 160, 240); g.clip();
      g.drawImage(frame(!!(clip.mood && clip.mood(i)), !!(clip.sway && clip.sway(i))), 160 * i + x, y);
      g.restore();
    }
    return c.toDataURL("image/webp", 0.92);
  }
  // als Look für die Hilfe-Figur: ein Standbild, mit moods dazu die Bildstreifen
  async function look() {
    const c = await compose(); if (!c) return null;
    const small = (src) => { const k = document.createElement("canvas"); k.width = 160; k.height = 240;
      const g = k.getContext("2d"), [x, y, w, hh] = data.stand, s = Math.min(160 / w, 240 / hh);
      g.imageSmoothingQuality = "high"; g.drawImage(src, x, y, w, hh, (160 - w * s) / 2, 240 - hh * s, w * s, hh * s); return k; };
    let [x, y, s] = data.head;
    if (c.grow) { const { factor: f, feet } = c.grow; x = data.w / 2 + (x - data.w / 2) * f; y = feet - (feet - y) * f; s *= f; }   // der Kopf rückt mit
    const calm = small(c), stand = calm.toDataURL("image/png"), head = cut(c, x, y, s, s, 112, 112);
    const anim = { w: 160 }, urls = { stand, head }, m = data.moods;
    if (m) {
      const made = new Map([["|false", calm]]);
      const get = async (face, sway) => {
        const key = (face || "") + "|" + sway;
        if (!made.has(key)) { const v = await compose(face ? { [m.slot]: face } : {}, sway ? m.sway : null); made.set(key, v ? small(v) : calm); }
        return made.get(key);
      };
      for (const name in CLIPS) {
        const clip = CLIPS[name], face = m[name];
        if (!face && !clip.own) continue;
        const f = {};
        for (const a of [false, true]) for (const b of [false, true]) f[a + "|" + b] = await get(a ? face : null, b);
        urls[name] = strip((mood, sway) => f[(mood && !!face) + "|" + sway], clip);
        anim[name] = [clip.n, clip.s];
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
