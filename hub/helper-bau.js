/* Figuren-Baukasten der Hilfe-Figur: jeder stellt sich seine eigene Figur zusammen. hub/helper.js lädt diese Datei nur, wenn
   der Baukasten geöffnet wird oder eine eigene Figur gewählt ist. Die Teile liegen in hub/helper/bau/ (aus den Chibi-Figuren
   des Spiels, erzeugt mit tools/helper-bau/):
   - je Kopf-Geber <id>-{back,face,brow,eyes,mouth,hair,glasses,skirt}.webp (220×240, im Stand)
   - je Körper <id>-{idle,walk,jump}.webp (Bildfolge ohne Kopf) und dazu …-m.png: welcher Körperteil liegt oben
     (Wert/28: 1 Oberarm, 2 Unterarm, 3 Hand, 4 Oberschenkel, 5 Unterschenkel, 6 Hose, 7 Hals, 8 Rumpf)
   - data.json: Gesichtsmitte je Figur und wie sich der Kopf in jedem Bild bewegt.
   Zusammengesetzt und gefärbt wird im Browser; die Wahl liegt als st.bau bei den übrigen Einstellungen in "hfh:helper".
   Prüfung: node tools/hub/bau-test.cjs */
window.HFHBau = function (h) {
  "use strict";
  const { st, save, esc, tx, t5 } = h;
  const DIR = "hub/helper/bau/", STAND = "hfh3in1:bauStand";

  // ---------- Farben ----------
  const HAIR = ["", "#2b2a30", "#6b4a33", "#a0522d", "#e06a3a", "#c8963c", "#ead08a", "#eeeeee", "#8d93a6", "#466ec8", "#57b7d8", "#5aaa78", "#aa82e6", "#d66e82", "#c8393c"];
  const CLOTH = ["", "#26262e", "#f2f2f5", "#c8393c", "#e8702c", "#f0b93c", "#4fa35e", "#2f8c88", "#3f6fd0", "#27408b", "#7d55c7", "#d76a94", "#7a5236", "#7c8090"];
  const EYES = ["", "#7a4a2a", "#c88c28", "#5f9a55", "#3f9c96", "#4f8fd8", "#7d55c7", "#c0455a", "#6c7080"];
  const SKIN = ["#fddebe", "#f6cfa8", "#e8b98c", "#c4906a", "#9a6b4c", "#74503a"];
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

  // ---------- Rubriken: [Schlüssel, Titel, Teile]. Jede Zeile: {k: Feld, t: Überschrift, v: Werte | c: Farben, crop: Ausschnitt} ----------
  const T = {
    title: t5("Eigene Figur", "Your own character", "Tu propio personaje", "Ton propre personnage", "Seu próprio personagem"),
    random: t5("🎲 Zufall", "🎲 Random", "🎲 Azar", "🎲 Hasard", "🎲 Aleatório"),
    cancel: t5("Abbrechen", "Cancel", "Cancelar", "Annuler", "Cancelar"),
    ok: t5("Übernehmen", "Use it", "Usar", "Valider", "Usar"),
    name: t5("Name", "Name", "Nombre", "Nom", "Nome"),
    close: t5("Schließen", "Close", "Cerrar", "Fermer", "Fechar"),
    fail: t5("Die Teile konnten nicht geladen werden. Bitte versuch es noch einmal.", "The parts could not be loaded. Please try again.", "No se pudieron cargar las piezas. Inténtalo de nuevo.", "Impossible de charger les pièces. Réessaie.", "Não foi possível carregar as peças. Tente de novo."),
    original: t5("Original", "Original", "Original", "Original", "Original"),
    none: t5("Ohne", "None", "Nada", "Aucun", "Nenhum"),
    skin: t5("Haut", "Skin", "Piel", "Peau", "Pele"),
    face: t5("Gesicht", "Face", "Cara", "Visage", "Rosto"),
    shape: t5("Kopfform", "Head shape", "Forma de la cabeza", "Forme de la tête", "Formato da cabeça"),
    brow: t5("Augenbrauen", "Eyebrows", "Cejas", "Sourcils", "Sobrancelhas"),
    mouth: t5("Mund", "Mouth", "Boca", "Bouche", "Boca"),
    eyes: t5("Augen", "Eyes", "Ojos", "Yeux", "Olhos"),
    color: t5("Farbe", "Color", "Color", "Couleur", "Cor"),
    hair: t5("Frisur", "Hair", "Pelo", "Cheveux", "Cabelo"),
    top: t5("Oberteile", "Tops", "Camisetas", "Hauts", "Blusas"),
    jacket: t5("Jacken", "Jackets", "Chaquetas", "Vestes", "Jaquetas"),
    pants: t5("Hosen & Röcke", "Pants & skirts", "Pantalones y faldas", "Pantalons et jupes", "Calças e saias"),
    cut: t5("Schnitt", "Cut", "Corte", "Coupe", "Corte"),
    short: t5("Kurz", "Shorts", "Corto", "Court", "Curto"),
    long: t5("Lang", "Long", "Largo", "Long", "Longo"),
    skirt: t5("Rock", "Skirt", "Falda", "Jupe", "Saia"),
    socks: t5("Socken", "Socks", "Calcetines", "Chaussettes", "Meias"),
    low: t5("Kurz", "Short", "Cortos", "Courtes", "Curtas"),
    mid: t5("Halb", "Mid", "Medios", "Mi-hautes", "Médias"),
    high: t5("Lang", "Long", "Largos", "Hautes", "Longas"),
    shoes: t5("Schuhe", "Shoes", "Zapatos", "Chaussures", "Sapatos"),
    glasses: t5("Brillen", "Glasses", "Gafas", "Lunettes", "Óculos"),
    frame: t5("Schwarz", "Black", "Negras", "Noires", "Pretos"),
    thin: t5("Fein", "Thin", "Finas", "Fines", "Finos"),
    sun: t5("Sonnenbrille", "Sunglasses", "De sol", "Soleil", "De sol"),
    acc: t5("Accessoires", "Accessories", "Accesorios", "Accessoires", "Acessórios"),
    many: t5("Mehrere gleichzeitig möglich", "You can pick several", "Puedes elegir varios", "Tu peux en choisir plusieurs", "Dá para escolher vários"),
    band: t5("Stirnband", "Headband", "Cinta", "Bandeau", "Faixa"),
    clip: t5("Haarspange", "Hair clip", "Pinza", "Barrette", "Presilha"),
    bow: t5("Schleife", "Bow", "Lazo", "Nœud", "Laço"),
    plaster: t5("Pflaster", "Band-aid", "Tirita", "Pansement", "Curativo"),
    phones: t5("Kopfhörer", "Headphones", "Auriculares", "Casque", "Fones"),
    wrist: t5("Armbänder", "Wristbands", "Muñequeras", "Poignets", "Munhequeiras"),
    knee: t5("Knieschoner", "Knee pads", "Rodilleras", "Genouillères", "Joelheiras")
  };
  const ACC = ["band", "clip", "bow", "plaster", "phones", "wrist", "knee"];
  const DEF = { body: "hinata", face: "hinata", brow: "hinata", mouth: "hinata", eyes: "hinata", hair: "hinata", skin: SKIN[0], hc: "", ec: "",
    tc: "", jc: "", cut: "short", pc: "", socks: "", sc: "#f2f2f5", shoes: "", glasses: "", acc: [], ac: "#e8702c" };

  // ---------- Laden ----------
  let data = null, loading = null;
  const cache = new Map();
  const load = () => loading || (loading = fetch(DIR + "data.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => (data = d)).catch((e) => { loading = null; throw e; }));
  function image(name) {
    if (!cache.has(name)) cache.set(name, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { cache.delete(name); no(new Error(name)); }; i.src = DIR + name; }));
    return cache.get(name);
  }
  const canvas = (w, ht) => { const c = document.createElement("canvas"); c.width = w; c.height = ht; return c; };
  const ctx2 = (c) => c.getContext("2d", { willReadFrequently: true });
  function pixels(img) { const c = canvas(img.width, img.height), g = ctx2(c); g.drawImage(img, 0, 0); return [c, g, g.getImageData(0, 0, c.width, c.height)]; }

  // nur gültige Werte: gespeichert ist vielleicht etwas von einer älteren Fassung oder von Hand Geändertes
  function clean(cfg) {
    const c = Object.assign({}, DEF, cfg && typeof cfg === "object" ? cfg : {});
    const color = (v, d) => (v === "" || /^#[0-9a-f]{6}$/i.test(v) ? v : d);
    if (!data.bodies[c.body]) c.body = DEF.body;
    for (const [k, layer] of [["face", "face"], ["brow", "brow"], ["mouth", "mouth"], ["eyes", "eyes"], ["hair", "hair"]]) {
      if (!data.heads[c[k]] || !data.heads[c[k]].layers.includes(layer)) c[k] = DEF[k];
    }
    for (const k of ["hc", "ec", "tc", "jc", "pc", "shoes"]) c[k] = color(c[k], "");
    c.skin = color(c.skin, "") || DEF.skin; c.sc = color(c.sc, "") || DEF.sc; c.ac = color(c.ac, "") || DEF.ac;
    if (!["short", "long", "skirt"].includes(c.cut)) c.cut = "short";
    if (!["", "low", "mid", "high"].includes(c.socks)) c.socks = "";
    if (!["", "frame", "thin", "sun"].includes(c.glasses)) c.glasses = "";
    c.acc = Array.isArray(c.acc) ? ACC.filter((a) => c.acc.includes(a)) : [];
    return c;
  }

  // ---------- Färben ----------
  const lum = (d, i) => d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
  const isSkin = (d, i) => d[i] > 195 && d[i + 1] > 150 && d[i + 2] > 115 && d[i] - d[i + 2] > 28 && d[i] >= d[i + 1] && d[i] - d[i + 1] < 75;
  // auch die weichen Ränder der Haut (mit der dunklen Linie vermischt): gleicher Farbton, beliebig dunkel
  const skinTone = (d, i) => { const r = d[i], g = d[i + 1] / r, b = d[i + 2] / r; return r > 70 && g > 0.8 && g < 0.95 && b > 0.62 && b < 0.86; };
  const median = (a) => { if (!a.length) return 120; a.sort((x, y) => x - y); return a[a.length >> 1]; };
  // Fläche auf eine neue Farbe: Schatten und Glanz bleiben als Abstufung
  function shade(d, i, c, ref) {
    const k = lum(d, i) / Math.max(ref, 1);
    for (let j = 0; j < 3; j++) d[i + j] = k <= 1 ? c[j] * Math.max(k, 0.55) : c[j] + (255 - c[j]) * Math.min((k - 1) * 0.9, 0.55);
  }
  const flat = (d, i, c) => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; };
  const BASE = [253, 222, 190];
  function skinTo(d, i, to, from) { for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, d[i + j] * to[j] / from[j]); }

  // Kopf-Ebene (gefärbt), je Einstellung nur einmal gerechnet
  const layers = new Map();
  async function layer(id, name, color) {
    const key = id + "-" + name + "|" + (color || "");
    if (layers.has(key)) return layers.get(key);
    const img = await image(id + "-" + name + ".webp");
    let out = img;
    if (color || name === "face") {
      const [c, g, id2] = pixels(img), d = id2.data;
      if (name === "face") {   // jede Figur hat ihren eigenen Hautton: auf den gewählten bringen
        const s = [[], [], []];
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 250 && lum(d, i) > 130) for (let j = 0; j < 3; j++) s[j].push(d[i + j]);
        const from = s.map(median), to = rgb(color);
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] && lum(d, i) > 90) skinTo(d, i, to, from);
      } else if (name === "eyes") {
        const to = rgb(color);
        for (let i = 0; i < d.length; i += 4) { const l = lum(d, i); if (d[i + 3] && l > 40 && l < 185) for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, to[j] * l / 105); }
      } else {
        const ls = [];
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 250 && lum(d, i) > 14) ls.push(lum(d, i));
        const ref = median(ls), to = rgb(color);
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] && lum(d, i) > 14) shade(d, i, to, ref);
      }
      g.putImageData(id2, 0, 0); out = c;
    }
    layers.set(key, out);
    return out;
  }
  // Umriss eines Bildes (Rechteck der sichtbaren Punkte)
  const boxes = new Map();
  function bounds(img, key) {
    if (boxes.has(key)) return boxes.get(key);
    const [c, , id] = pixels(img), d = id.data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const b = { x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
    boxes.set(key, b);
    return b;
  }

  // Körper-Bildfolge färben (Trikot, Jacke, Hose, Socken, Schuhe, Bänder) und Stellen für Rock und Reißverschluss merken
  async function bodyStrip(c, anim, only) {
    const W = data.w, H = data.h, n = data.bodies[c.body].anim[anim].n;
    const [img, mimg] = await Promise.all([image(c.body + "-" + anim + ".webp"), image(c.body + "-" + anim + "-m.png")]);
    const count = only ? 1 : n;
    const out = canvas(W * count, H), g = ctx2(out); g.drawImage(img, 0, 0);
    const mc = canvas(W * count, H), mg = ctx2(mc); mg.drawImage(mimg, 0, 0);
    const id = g.getImageData(0, 0, out.width, H), d = id.data, m = mg.getImageData(0, 0, out.width, H).data, src = d.slice();
    const part = (i) => Math.round(m[i] / 28);
    // Bezugswerte aus dem Original
    const skin = [[], [], []], ref = { top: [] };
    for (let i = 0; i < d.length; i += 4) {
      if (src[i + 3] < 251) continue;
      if (isSkin(src, i)) { for (let j = 0; j < 3; j++) skin[j].push(src[i + j]); } else { const p = part(i); if ((p === 8 || p === 1) && lum(src, i) > 40) ref.top.push(lum(src, i)); }
    }
    const from = skin[0].length ? skin.map(median) : BASE, to = rgb(c.skin), topRef = median(ref.top);
    const col = (v) => (v ? rgb(v) : null), tc = col(c.tc), jc = col(c.jc), shoes = col(c.shoes), sc = rgb(c.sc), ac = rgb(c.ac);
    const pc = col(c.pc) || (c.cut === "short" ? null : rgb("#3a3b47"));
    const long = c.cut === "long", knee = c.acc.includes("knee"), wrist = c.acc.includes("wrist");
    const W4 = out.width * 4;
    // dunkle Randlinie: dunkel und dicht neben durchsichtig
    const ink = (i) => lum(src, i) < 45 && (src[i - 8 + 3] < 100 || src[i + 8 + 3] < 100 || src[i - 2 * W4 + 3] < 100 || src[i + 2 * W4 + 3] < 100);
    const marks = [];
    for (let f = 0; f < count; f++) {
      // Höhen je Bein und Arm (beim Laufen und Springen stehen sie verschieden hoch)
      const ext = {}, rect = { torso: null, pants: null };
      const grow = (r, x, y) => { if (!r) return { x0: x, x1: x, y0: y, y1: y }; if (x < r.x0) r.x0 = x; if (x > r.x1) r.x1 = x; if (y < r.y0) r.y0 = y; if (y > r.y1) r.y1 = y; return r; };
      let sx = 0, sn = 0, ax = 0, an = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = part((y * out.width + f * W + x) * 4); if (p === 5) { sx += x; sn++; } if (p === 2) { ax += x; an++; } }
      const legMid = sn ? sx / sn : W / 2, armMid = an ? ax / an : W / 2;
      const side = (p, x) => p + (x < (p === 2 ? armMid : legMid) ? "l" : "r");
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const p = part((y * out.width + f * W + x) * 4);
        if (p === 2 || p === 4 || p === 5) { const k = side(p, x); ext[k] = grow(ext[k], x, y); }
        else if (p === 8) rect.torso = grow(rect.torso, x, y);
        else if (p === 6) rect.pants = grow(rect.pants, x, y);
      }
      marks.push(rect);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * out.width + f * W + x) * 4;
        if (!src[i + 3]) continue;
        const p = part(i), bare = skinTone(src, i), line = ink(i);
        if (p === 4 || p === 5) {
          const e = ext[side(p, x)], t = e ? (y - e.y0) / Math.max(1, e.y1 - e.y0) : 0;
          const shoe = p === 5 && t > 0.7;
          if (line) continue;
          if (shoe) { if (shoes && lum(src, i) > 25) flat(d, i, shoes); else if (bare) skinTo(d, i, to, from); continue; }
          if (long) { flat(d, i, pc); continue; }
          if (knee && ((p === 4 && t > 0.6) || (p === 5 && t < 0.2))) { flat(d, i, ac); continue; }
          if (c.socks) {
            const on = c.socks === "low" ? p === 5 && t > 0.45 : c.socks === "mid" ? p === 5 && t > 0.1 : p === 5 || t > 0.55;
            if (on) flat(d, i, sc); else flat(d, i, to);
            continue;
          }
          if (bare) skinTo(d, i, to, from);
          continue;
        }
        if (bare && !(jc && (p === 1 || p === 2))) { if (wrist && p === 2 && low(ext[side(2, x)], y)) flat(d, i, ac); else skinTo(d, i, to, from); continue; }
        if (line) continue;
        if (p === 6) { if (pc) shade(d, i, pc, lum(src, i) || 1); continue; }
        if (wrist && p === 2 && low(ext[side(2, x)], y)) { flat(d, i, ac); continue; }
        if (jc && (p === 8 || p === 1 || p === 2)) { if (lum(src, i) > 12) flat(d, i, jc); continue; }
        const white = lum(src, i) > 215 && Math.max(src[i], src[i + 1], src[i + 2]) - Math.min(src[i], src[i + 1], src[i + 2]) < 20;
        if (tc && (p === 8 || p === 1) && lum(src, i) > 25 && !white) shade(d, i, tc, topRef);
      }
      // Reißverschluss und Kragen der Jacke
      if (jc && rect.torso) {
        const r = rect.torso, mx = Math.round((r.x0 + r.x1) / 2);
        for (let y = r.y0 + 2; y < r.y1 - 1; y++) for (let x = mx - 1; x <= mx; x++) { const i = (y * out.width + f * W + x) * 4; if (part(i) === 8 && d[i + 3]) flat(d, i, x < mx ? [22, 18, 22] : [215, 215, 222]); }
      }
    }
    g.putImageData(id, 0, 0);
    return { out, marks };
  }
  function low(e, y) { if (!e) return false; const t = (y - e.y0) / Math.max(1, e.y1 - e.y0); return t > 0.62 && t < 0.9; }

  // ---------- Kopf-Zubehör (gezeichnet, an Gesicht und Haar ausgerichtet) ----------
  const INK = "#18100f";
  function stroke(g, path, color, width) { g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = width + 2.4; g.stroke(path); g.strokeStyle = color; g.lineWidth = width; g.stroke(path); }
  function fillShape(g, path, color) { g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(path); g.fillStyle = color; g.fill(path); }
  function accessory(kind, c, face, eyes, hair) {
    const W = data.w, H = data.h, out = canvas(W, H), g = out.getContext("2d");
    const { cx, w } = face, top = face.y0;
    if (kind === "band") {
      const p = new Path2D(); p.moveTo(cx - w * 0.75, top + face.h * 0.3); p.quadraticCurveTo(cx, top - face.h * 0.02, cx + w * 0.75, top + face.h * 0.3);
      stroke(g, p, c.ac, 8);
      g.globalCompositeOperation = "destination-in"; g.drawImage(hair, 0, 0);
    } else if (kind === "clip") {
      const p = new Path2D(); p.ellipse(cx + w * 0.3, top + face.h * 0.12, 7, 4.5, 0.35, 0, 7); fillShape(g, p, c.ac);
    } else if (kind === "bow") {
      const x = cx + w * 0.28, y = top - face.h * 0.06, p = new Path2D();
      p.moveTo(x, y); p.bezierCurveTo(x - 8, y - 16, x - 24, y - 12, x - 20, y); p.bezierCurveTo(x - 24, y + 12, x - 8, y + 14, x, y);
      p.bezierCurveTo(x + 8, y - 16, x + 24, y - 12, x + 20, y); p.bezierCurveTo(x + 24, y + 12, x + 8, y + 14, x, y);
      fillShape(g, p, c.ac);
      const k = new Path2D(); k.ellipse(x, y, 4.5, 5.5, 0, 0, 7); fillShape(g, k, c.ac);
    } else if (kind === "plaster") {
      g.translate(eyes.x1 - 4, eyes.y1 + 8); g.rotate(-0.5);
      const p = new Path2D(); p.roundRect ? p.roundRect(-9, -3.5, 18, 7, 3.5) : p.rect(-9, -3.5, 18, 7); fillShape(g, p, "#f0c9a0");
      g.fillStyle = "#d9a878"; g.fillRect(-3.5, -3, 7, 6);
    } else if (kind === "phones") {
      const arc = new Path2D(); arc.moveTo(cx - w * 0.5, face.cy); arc.bezierCurveTo(cx - w * 0.62, top - face.h * 0.5, cx + w * 0.62, top - face.h * 0.5, cx + w * 0.5, face.cy);
      stroke(g, arc, "#3a3b47", 6);
      for (const s of [-1, 1]) { const p = new Path2D(); p.ellipse(cx + s * w * 0.51, face.cy + 6, 9, 14, s * -0.12, 0, 7); fillShape(g, p, c.ac); }
    }
    return out;
  }
  function sunglasses(eyes) {
    const out = canvas(data.w, data.h), g = out.getContext("2d"), rw = eyes.w * 0.2, rh = Math.max(9, eyes.h * 0.55);
    const xs = [eyes.x0 + rw * 0.95, eyes.x1 - rw * 0.95];
    const bridge = new Path2D(); bridge.moveTo(xs[0] + rw, eyes.cy - 2); bridge.lineTo(xs[1] - rw, eyes.cy - 2); stroke(g, bridge, "#2b2a30", 2);
    for (const x of xs) {
      const p = new Path2D(); p.ellipse(x, eyes.cy + 1, rw + 3, rh + 2, 0, 0, 7); fillShape(g, p, "rgba(30,32,46,.92)");
      const s = new Path2D(); s.moveTo(x - rw * 0.6, eyes.cy - rh * 0.3); s.lineTo(x - rw * 0.1, eyes.cy - rh * 0.65);
      g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 2; g.stroke(s);
    }
    return out;
  }

  // ---------- Zusammensetzen: Bildfolge einer Bewegung (only = nur das erste Bild) ----------
  async function compose(c, anim, only) {
    const W = data.w, H = data.h, b = data.bodies[c.body], a = b.anim[anim], n = only ? 1 : a.n;
    const [body, face, brow, eyes, mouth, hair] = await Promise.all([bodyStrip(c, anim, only), layer(c.face, "face", c.skin), layer(c.brow, "brow"),
      layer(c.eyes, "eyes", c.ec), layer(c.mouth, "mouth"), layer(c.hair, "hair", c.hc)]);
    const back = data.heads[c.hair].layers.includes("back") ? await layer(c.hair, "back", c.hc) : null;
    const faceBox = bounds(face, c.face + "-face"), eyeBox = bounds(eyes, c.eyes + "-eyes");
    let glasses = null;
    if (c.glasses === "sun") glasses = sunglasses(eyeBox);
    else if (c.glasses) glasses = await layer(c.glasses === "frame" ? "tsukishima" : "kiyoko", "glasses");
    let skirt = null, skirtBox = null;
    if (c.cut === "skirt") { skirt = await layer("yachi", "skirt", c.pc); skirtBox = bounds(skirt, "yachi-skirt"); }
    const extras = c.acc.filter((k) => !["wrist", "knee"].includes(k)).map((k) => accessory(k, c, faceBox, eyeBox, hair));
    const out = canvas(W * n, H), g = out.getContext("2d");
    const [hx, hy] = b.c;
    for (let f = 0; f < n; f++) {
      const [dx, dy, rot] = a.head[f];
      const head = (list) => {
        g.save(); g.beginPath(); g.rect(f * W, 0, W, H); g.clip();
        g.translate(f * W + hx + dx, hy + dy); g.rotate(rot * Math.PI / 180); g.translate(-hx, -hy);
        for (const l of list) if (l) g.drawImage(l, 0, 0);
        g.restore();
      };
      head([back]);
      g.drawImage(body.out, f * W, 0, W, H, f * W, 0, W, H);
      const p = body.marks[f].pants;
      if (skirt && p) {
        const sw = (p.x1 - p.x0) * 1.3, k = sw / skirtBox.w;
        g.drawImage(skirt, skirtBox.x0, skirtBox.y0, skirtBox.w + 1, skirtBox.h + 1, f * W + (p.x0 + p.x1) / 2 - sw / 2, p.y0 - 3, sw, (skirtBox.h + 1) * k);
      }
      head([face, brow, eyes, mouth, hair, glasses, ...extras]);
    }
    return out;
  }
  // Brustbild fürs Gesprächsfenster und die Auswahl
  function crop(src, sx, sy, sw, sh, w, ht) { const c = canvas(w, ht); c.getContext("2d").drawImage(src, sx, sy, sw, sh, 0, 0, w, ht); return c; }
  const headShot = (frame, b) => crop(frame, b.c[0] - 62, b.c[1] - 70, 124, 124, 120, 120);

  // Die fertige Figur für hub/helper.js: {name, anim, url(bild)}
  async function build(cfg) {
    await load();
    const c = clean(cfg), b = data.bodies[c.body], urls = {}, anim = { w: data.w };
    for (const k of Object.keys(b.anim)) { urls[k] = (await compose(c, k)).toDataURL("image/webp", 0.92); anim[k] = [b.anim[k].n, b.anim[k].s]; }
    const first = await compose(c, "idle", true);
    urls.stand = first.toDataURL("image/webp", 0.92);
    urls.head = headShot(first, b).toDataURL("image/webp", 0.92);
    try { localStorage.setItem(STAND, urls.stand); } catch (e) {}   // Standbild der Startseite
    return { cfg: c, anim, url: (name) => urls[name] || urls.stand };
  }

  // ---------- Fenster ----------
  const heads = (l) => Object.keys(data.heads).filter((id) => data.heads[id].layers.includes(l));
  const uniq = new Map();
  const TABS = [
    ["hair", () => [{ k: "hair", t: T.hair, v: heads("hair"), crop: "head" }, { k: "hc", t: T.color, c: HAIR }]],
    ["face", () => [{ k: "face", t: T.shape, v: heads("face"), crop: "head" }, { k: "brow", t: T.brow, v: heads("brow"), crop: "face" }, { k: "mouth", t: T.mouth, v: heads("mouth"), crop: "face" }]],
    ["eyes", () => [{ k: "eyes", t: T.eyes, v: heads("eyes"), crop: "face" }, { k: "ec", t: T.color, c: EYES }]],
    ["skin", () => [{ k: "skin", t: T.skin, c: SKIN }]],
    ["top", () => [{ k: "body", t: T.top, v: Object.keys(data.bodies), crop: "body" }, { k: "tc", t: T.color, c: CLOTH }]],
    ["jacket", () => [{ k: "jc", t: T.jacket, c: CLOTH, none: T.none }]],
    ["pants", () => [{ k: "cut", t: T.cut, v: ["short", "long", "skirt"], label: (v) => T[v], crop: "body" }, { k: "pc", t: T.color, c: CLOTH }]],
    ["socks", () => [{ k: "socks", t: T.socks, v: ["", "low", "mid", "high"], label: (v) => T[v] || T.none, crop: "legs" }, { k: "sc", t: T.color, c: CLOTH.slice(1) }]],
    ["shoes", () => [{ k: "shoes", t: T.shoes, c: CLOTH }]],
    ["glasses", () => [{ k: "glasses", t: T.glasses, v: ["", "frame", "thin", "sun"], label: (v) => T[v] || T.none, crop: "face" }]],
    ["acc", () => [{ k: "acc", t: T.many, v: ACC, label: (v) => T[v], crop: "acc", multi: true }, { k: "ac", t: T.color, c: CLOTH.slice(1) }]]
  ];
  let dlg = null, cfg = null, tab = "hair", done = null, turn = 0, thumbsTurn = 0, poseTimer = 0, player = null, look = null, back = null;

  function close() {
    if (!dlg) return;
    clearTimeout(poseTimer); if (player) player.cancel();
    dlg.remove(); dlg = null; turn++; thumbsTurn++;
    document.removeEventListener("keydown", keys, true);
    if (back && back.isConnected) back.focus();
  }
  function keys(e) {
    if (e.key === "Escape") { e.stopPropagation(); close(); return; }
    if (e.key !== "Tab") return;   // der Fokus bleibt im Fenster
    const f = [...dlg.querySelectorAll("button, input")].filter((x) => x.offsetParent);
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  }
  // Vorschau: stehen, dann ab und zu laufen und springen
  async function preview() {
    const mine = ++turn;
    let fresh;
    try { fresh = await build(cfg); } catch (e) { if (mine === turn && dlg) dlg.querySelector(".bau-note").textContent = tx(T.fail); return; }
    if (mine !== turn || !dlg) return;
    look = fresh;
    const spr = dlg.querySelector(".bau-spr"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const poses = Object.keys(look.anim).filter((k) => k !== "w");
    let at = 0;
    const play = () => {
      clearTimeout(poseTimer); if (player) player.cancel();
      const name = poses[at % poses.length], [n, sec] = look.anim[name], w = spr.clientHeight * data.w / data.h;
      Object.assign(spr.style, { width: w + "px", backgroundImage: `url("${look.url(name)}")`, backgroundSize: (w * n) + "px 100%" });
      if (still) return;
      player = spr.animate([{ backgroundPositionX: "0px" }, { backgroundPositionX: (-w * n) + "px" }], { duration: sec * 1000, iterations: Infinity, easing: `steps(${n})` });
      poseTimer = setTimeout(() => { at++; play(); }, name === "idle" ? 4000 : name === "walk" ? 2000 : sec * 1000);
    };
    play();
    dlg.dataset.ready = "1";
  }
  const button = (attrs, label, on) => `<button type="button" ${attrs} aria-pressed="${!!on}">${label}</button>`;
  function panel() {
    const rows = TABS.find((t) => t[0] === tab)[1]();
    dlg.querySelector(".bau-tabs").innerHTML = TABS.map(([k]) => button(`data-tab="${k}"`, esc(tx(T[k])), k === tab)).join("");
    dlg.querySelector(".bau-rows").innerHTML = rows.map((r) => {
      const title = `<h4>${esc(tx(r.t))}</h4>`;
      if (r.c) return title + `<div class="bau-sw">${r.c.map((v) => button(`data-k="${r.k}" data-v="${v}"` + (v ? ` style="--c:${v}" aria-label="${v}"` : ` class="orig"`), v ? "" : esc(tx(r.none || T.original)), cfg[r.k] === v)).join("")}</div>`;
      return title + `<div class="bau-grid">${r.v.map((v, i) => {
        const label = r.label ? tx(r.label(v)) : "";
        return button(`data-k="${r.k}" data-v="${v}"${r.multi ? " data-multi" : ""} data-crop="${r.crop}" aria-label="${esc(label || tx(r.t) + " " + (i + 1))}"`,
          `<canvas width="88" height="88"></canvas>` + (label ? `<span>${esc(label)}</span>` : ""), r.multi ? cfg.acc.includes(v) : cfg[r.k] === v);
      }).join("")}</div>`;
    }).join("");
    thumbs();
  }
  // Vorschaubild je Kachel: die eigene Figur mit genau diesem Teil
  async function thumbs() {
    const mine = ++thumbsTurn;
    for (const btn of dlg.querySelectorAll(".bau-grid button")) {
      const { k, v, crop: cut } = btn.dataset;
      const c = Object.assign({}, cfg, btn.hasAttribute("data-multi") ? { acc: [v] } : { [k]: v });
      if (cut === "face" && k !== "glasses") c.glasses = "";
      let frame;
      try { frame = await compose(clean(c), "idle", true); } catch (e) { continue; }
      if (mine !== thumbsTurn || !dlg) return;
      const [hx, hy] = data.bodies[clean(c).body].c;
      const area = { head: [hx - 80, hy - 88, 160], face: [hx - 48, hy - 34, 96], body: [hx - 56, hy + 36, 112], legs: [hx - 42, hy + 78, 84],
        acc: v === "wrist" ? [hx - 56, hy + 40, 112] : v === "knee" ? [hx - 42, hy + 78, 84] : [hx - 80, hy - 90, 160] }[cut];
      const g = btn.querySelector("canvas").getContext("2d"); g.clearRect(0, 0, 88, 88); g.drawImage(frame, area[0], area[1], area[2], area[2], 0, 0, 88, 88);
    }
    if (dlg && mine === thumbsTurn) dlg.dataset.thumbs = "1";
  }
  const one = (list) => list[Math.floor(Math.random() * list.length)];
  function random() {
    const c = Object.assign({}, DEF, { body: one(Object.keys(data.bodies)), face: one(heads("face")), brow: one(heads("brow")), mouth: one(heads("mouth")),
      eyes: one(heads("eyes")), hair: one(heads("hair")), skin: one(SKIN), hc: one(HAIR), ec: one(EYES), tc: one(CLOTH), jc: Math.random() < 0.25 ? one(CLOTH) : "",
      cut: one(["short", "short", "long", "skirt"]), pc: one(CLOTH), socks: one(["", "", "low", "mid", "high"]), sc: one(CLOTH.slice(1)), shoes: one(CLOTH),
      glasses: one(["", "", "", "frame", "thin", "sun"]), acc: ACC.filter(() => Math.random() < 0.14), ac: one(CLOTH.slice(1)) });
    return c;
  }

  // opts: {name, placeholder, done(look, name)}
  async function open(opts) {
    if (dlg) return;
    back = document.activeElement; done = opts.done;
    if (!document.getElementById("hlpbau-css")) {
      const css = document.createElement("link"); css.id = "hlpbau-css"; css.rel = "stylesheet"; css.href = "hub/helper-bau.css"; document.head.appendChild(css);
    }
    dlg = document.createElement("div"); dlg.id = "hlpbau";
    dlg.innerHTML = `<section role="dialog" aria-modal="true" aria-label="${esc(tx(T.title))}"><header><b>✨ ${esc(tx(T.title))}</b><button type="button" class="x" aria-label="${esc(tx(T.close))}">✕</button></header>`
      + `<div class="bau-body"><div class="bau-side"><div class="bau-stage"><i class="bau-spr"></i></div><input type="text" class="bau-name" maxlength="20" autocomplete="off" aria-label="${esc(tx(T.name))}" placeholder="${esc(tx(T.name))}" value="${esc(opts.name || "")}"></div>`
      + `<div class="bau-main"><nav class="bau-tabs"></nav><p class="bau-note" role="status"></p><div class="bau-rows"></div></div></div>`
      + `<footer><button type="button" class="rnd">${esc(tx(T.random))}</button><button type="button" class="no">${esc(tx(T.cancel))}</button><button type="button" class="ok">${esc(tx(T.ok))}</button></footer></section>`;
    document.body.appendChild(dlg);
    document.addEventListener("keydown", keys, true);
    dlg.querySelector(".x").focus();
    dlg.addEventListener("click", async (e) => {
      if (e.target === dlg) return;   // ein Tipp daneben schließt nicht: die Arbeit wäre weg
      const b = e.target.closest("button"); if (!b) return;
      if (b.matches(".x, .no")) return close();
      if (!cfg) return;
      if (b.matches(".ok")) {
        b.disabled = true;
        const name = dlg.querySelector(".bau-name").value.trim().slice(0, 20);
        let made; try { made = await build(cfg); } catch (err) { b.disabled = false; dlg.querySelector(".bau-note").textContent = tx(T.fail); return; }
        st.bau = made.cfg; save(); close(); done(made, name);
        return;
      }
      if (b.matches(".rnd")) { cfg = clean(random()); delete dlg.dataset.ready; panel(); preview(); return; }
      if (b.dataset.tab) { tab = b.dataset.tab; delete dlg.dataset.thumbs; panel(); dlg.querySelector(`[data-tab="${tab}"]`).focus(); return; }
      const { k, v } = b.dataset;
      if (b.hasAttribute("data-multi")) cfg.acc = cfg.acc.includes(v) ? cfg.acc.filter((x) => x !== v) : cfg.acc.concat(v);
      else cfg[k] = v;
      cfg = clean(cfg); delete dlg.dataset.ready;
      b.closest(".bau-grid, .bau-sw").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(k === "acc" ? cfg.acc.includes(x.dataset.v) : cfg[k] === x.dataset.v)));
      // Farben und Körper ändern auch die Bilder der anderen Kacheln
      if (!b.hasAttribute("data-multi")) thumbs();
      preview();
    });
    try { await load(); } catch (e) { if (dlg) dlg.querySelector(".bau-note").textContent = tx(T.fail); return; }
    if (!dlg) return;
    cfg = clean(st.bau);
    panel(); preview();
  }

  return { build, open, close, stand: STAND };
};
