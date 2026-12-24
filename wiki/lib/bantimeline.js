/* Banner-Zeitplan als Bild (22.12.2026, Emder): eigenes Design im Hub-Look, eine Zeile je Monat mit den Kartenbildern,
   neue Karten und Rebanner zusammen; feste Termine aus den Spieldateien, Schätzungen (Japan-Datum + Abstand) gestrichelt. Wird beim Klick aus
   HFH_REL (lib/release.js) gezeichnet, ist also immer auf dem Stand der Seite. Wird erst bei Bedarf geladen. */
(function (root) {
  const day = (s) => String(s || "").slice(0, 10);
  const utc = (s) => Date.parse(day(s) + "T12:00Z");
  const plus = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);

  // rel = HFH_REL, today = "JJJJ-MM-TT", lag = Tage Global hinter Japan
  function model(rel, today, lag) {
    const byStart = (l) => l.slice().sort((a, b) => day(a.s) < day(b.s) ? -1 : day(a.s) > day(b.s) ? 1 : a.id - b.id);
    // Banner aufteilen: erstes Banner eines Charakters = neu, jedes weitere = Rebanner
    const split = (list) => {
      const seen = new Set(), out = [];
      byStart(list).forEach((b) => {
        if (b.kind === "SP") b.c.forEach((id) => out.push({ d: day(b.s), e: day(b.e || b.s), id, re: seen.has(id) }));
        else if (b.kind === "SP-Auswahl") out.push({ d: day(b.s), e: day(b.e || b.s), id: 0, re: true, select: true });
        if (b.kind === "SP" || b.kind === "UR") b.c.forEach((id) => seen.add(id));
      });
      return out;
    };
    const gl = split(rel.gl).filter((x) => x.e >= today);
    const sure = { neu: gl.filter((x) => !x.re), re: gl.filter((x) => x.re) };
    const last = gl.reduce((m, x) => x.d > m ? x.d : m, today);
    // Schätzung: nur nach dem letzten bekannten Global-Termin
    const known = new Set();
    rel.gl.forEach((b) => { if (b.kind === "SP") b.c.forEach((id) => known.add(id)); });
    const jp = split(rel.jp).filter((x) => !x.select).map((x) => ({ d: plus(x.d, lag), id: x.id, re: x.re })).filter((x) => x.d > last);
    // UR-Karten, die Global noch nie auf einem Banner hatte (Takeru Nakashima): erstes normales UR-Banner in Japan + Abstand
    const inGl = new Set();
    rel.gl.forEach((b) => b.c.forEach((id) => inGl.add(id)));
    byStart(rel.jp).filter((b) => b.kind === "UR").forEach((b) => b.c.forEach((id) => {
      const d = plus(b.s, lag);
      if (!inGl.has(id) && d > last) { inGl.add(id); jp.push({ d, id, re: false }); }
    }));
    const est = { neu: jp.filter((x) => !x.re && !known.has(x.id)).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0), re: jp.filter((x) => x.re) };
    return { sure, est, lag, today, made: rel.made };
  }

  const TXT = {
    en: { kicker: "HAIKYU!! FLY HIGH · GLOBAL", title: "WHO'S COMING", ver: "as of {d}", neu: "NEW", re: "BACK", select: "ALL SP", selectSub: "SP Select", sure: "Solid frame: date from the game files", est: "Dashed frame, ≈ date: estimate (Japan + {lag} days), can change", foot: "Fan-made, not official", file: "banner-timeline" },
    de: { kicker: "HAIKYU!! FLY HIGH · GLOBAL", title: "WER KOMMT WANN", ver: "Stand {d}", neu: "NEU", re: "ZURÜCK", select: "ALLE SP", selectSub: "SP-Auswahl", sure: "Fester Rahmen: Datum aus den Spieldateien", est: "Gestrichelt, ≈ Datum: Schätzung (Japan + {lag} Tage), kann sich ändern", foot: "Von Fans, nicht offiziell", file: "banner-zeitplan" },
    es: { kicker: "HAIKYU!! FLY HIGH · GLOBAL", title: "QUIÉN LLEGA", ver: "al {d}", neu: "NUEVO", re: "VUELVE", select: "TODOS SP", selectSub: "Selección SP", sure: "Marco continuo: fecha de los archivos del juego", est: "Marco discontinuo, ≈ fecha: estimación (Japón + {lag} días)", foot: "Hecho por fans, no oficial", file: "calendario-banners" },
    fr: { kicker: "HAIKYU!! FLY HIGH · GLOBAL", title: "QUI ARRIVE QUAND", ver: "au {d}", neu: "NOUVEAU", re: "RETOUR", select: "TOUS SP", selectSub: "Sélection SP", sure: "Cadre plein : date des fichiers du jeu", est: "Cadre en pointillés, ≈ date : estimation (Japon + {lag} jours)", foot: "Fait par des fans, non officiel", file: "calendrier-bannieres" },
    pt: { kicker: "HAIKYU!! FLY HIGH · GLOBAL", title: "QUEM VEM QUANDO", ver: "em {d}", neu: "NOVO", re: "VOLTA", select: "TODOS SP", selectSub: "Seleção SP", sure: "Moldura contínua: data dos arquivos do jogo", est: "Moldura tracejada, ≈ data: estimativa (Japão + {lag} dias)", foot: "Feito por fãs, não oficial", file: "calendario-banners" } };

  const titleCase = (s) => String(s).toLowerCase().replace(/(^|[\s-])(\S)/g, (m, a, b) => a + b.toUpperCase());

  // Modell -> eine Liste je Monat, nach Datum
  function months(m) {
    const all = [["sure", true], ["est", false]].flatMap(([k, sure]) => m[k].neu.concat(m[k].re).map((x) => Object.assign({ sure }, x)));
    all.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.re - b.re);
    const out = [];
    all.forEach((x) => {
      const key = x.d.slice(0, 7);
      if (!out.length || out[out.length - 1].key !== key) out.push({ key, items: [] });
      out[out.length - 1].items.push(x);
    });
    return out;
  }

  // o = { lang, locale, names(id) -> "NAME (Set)", rarity(id), photo(id) -> URL, ui(name) -> URL }
  async function draw(m, o) {
    const t = TXT[o.lang] || TXT.en;
    const W = 1200, PAD = 32, RAIL = 112, COLS = 6, GAP = 14;
    const CW = (W - PAD * 2 - RAIL - GAP * (COLS - 1)) / COLS, CH = Math.round(CW * 1.42), TEXT = 96, ROW = CH + TEXT, HEAD = 250, FOOT = 80, MGAP = 30;
    const F = (w, s, i) => `${i ? "italic " : ""}${w} ${s}px "Libre Franklin", "Lato", system-ui, sans-serif`;
    try { await Promise.all([F(900, 40, true), F(800, 24), F(600, 18)].map((f) => document.fonts.load(f))); } catch (e) {}
    const info = (id) => {
      const full = o.names(id) || String(id), a = full.match(/^(.*?)\s*[(（](.*)[)）]\s*$/);
      const n = titleCase(a ? a[1] : full).split(" ");
      return { last: n.length > 1 ? n[n.length - 1] : n[0], first: n.slice(0, -1).join(" "), set: a ? titleCase(a[2]) : (o.rarity(id) || "") };
    };
    const list = months(m);
    const load = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
    const ids = [...new Set(list.flatMap((g) => g.items.map((x) => x.id)).filter(Boolean))];
    const pics = {}, bgs = {};
    await Promise.all(ids.map(async (id) => { pics[id] = await load(o.photo(id)); }));
    await Promise.all(["SP", "UR", "SSR"].map(async (r) => { bgs[r] = await load(o.ui("card_" + r)); }));

    const lines = (g) => Math.ceil(g.items.length / COLS);
    const total = HEAD + list.reduce((a, g) => a + lines(g) * ROW + MGAP, 0) + FOOT;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = total;
    const g = cv.getContext("2d");
    const text = (s, x, y, font, color, max, align) => { g.font = font; g.fillStyle = color; g.textAlign = align || "left"; g.textBaseline = "alphabetic"; g.fillText(s, x, y, max); };
    // Schrift verkleinern statt stauchen
    const fit = (s, x, y, w, size, weight, color, align) => { let n = size; g.font = F(weight, n); while (n > 11 && g.measureText(s).width > w) g.font = F(weight, --n); text(s, x, y, g.font, color, undefined, align); };
    const box = (x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
    const fmt = (d, opt) => new Date(utc(d)).toLocaleDateString(o.locale, Object.assign({ timeZone: "UTC" }, opt));

    const bg = g.createLinearGradient(0, 0, W, total);
    bg.addColorStop(0, "#25253c"); bg.addColorStop(.35, "#14141c"); bg.addColorStop(1, "#0b0b0f");
    g.fillStyle = bg; g.fillRect(0, 0, W, total);
    // schräge Streifen im Kopf
    g.save(); g.beginPath(); g.rect(0, 0, W, HEAD); g.clip();
    g.fillStyle = "rgba(99,212,226,.07)";
    for (let x = 640; x < W + 300; x += 90) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 42, 0); g.lineTo(x - 88, HEAD); g.lineTo(x - 130, HEAD); g.fill(); }
    g.restore();
    text(t.kicker, PAD, 62, F(800, 24), "#63d4e2", W - PAD * 2);
    fit(t.title, PAD - 4, 142, W - PAD * 2, 82, "italic 900", "#ffffff");
    g.fillStyle = "#ff9d3c"; g.fillRect(PAD, 162, 150, 8);
    text(t.ver.replace("{d}", fmt(m.today, { day: "numeric", month: "long", year: "numeric" })), W - PAD, 62, F(700, 22), "#c9c9d6", 420, "right");
    // Legende
    const frame = (x, y, w, h, r, sure, color) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = color; g.lineWidth = 4; if (!sure) g.setLineDash([12, 8]); g.stroke(); g.restore(); };
    frame(PAD + 2, 194, 30, 34, 6, true, "#63d4e2"); text(t.sure, PAD + 46, 218, F(600, 19), "#c9c9d6", 420);
    frame(PAD + 502, 194, 30, 34, 6, false, "#a0a0b2"); text(t.est.replace("{lag}", m.lag), PAD + 546, 218, F(600, 19), "#c9c9d6", W - PAD * 2 - 546);

    const card = (it, x, y) => {
      const inf = it.id ? info(it.id) : null, r = it.id ? (o.rarity(it.id) || "SP") : "SP", im = pics[it.id];
      g.save(); g.beginPath(); g.roundRect(x, y, CW, CH, 14); g.clip();
      g.fillStyle = "#23233a"; g.fillRect(x, y, CW, CH);
      if (bgs[r]) g.drawImage(bgs[r], x, y, CW, CH);
      if (im) { const k = Math.max(CW / im.width, CH / im.height); g.drawImage(im, x + (CW - im.width * k) / 2, y, im.width * k, im.height * k); }
      if (it.select) { text(t.select, x + CW / 2, y + CH / 2 + 14, F(900, 38, true), "#ffffff", CW - 16, "center"); }
      const sh = g.createLinearGradient(0, y + CH - 70, 0, y + CH);
      sh.addColorStop(0, "rgba(11,11,15,0)"); sh.addColorStop(1, "rgba(11,11,15,.92)");
      g.fillStyle = sh; g.fillRect(x, y + CH - 70, CW, 70);
      g.restore();
      frame(x, y, CW, CH, 14, it.sure, it.re ? "#63d4e2" : "#ff9d3c");
      // Datum unten auf der Karte
      text((it.sure ? "" : "≈ ") + fmt(it.d, { day: "numeric", month: "short" }), x + CW / 2, y + CH - 14, F(900, 28, true), "#ffffff", CW - 14, "center");
      // Neu oder Rebanner
      const tag = it.re ? t.re : t.neu;
      g.font = F(900, 17); const tw = g.measureText(tag).width + 22;
      box(x + CW - tw + 6, y - 9, tw, 30, 8, it.re ? "#63d4e2" : "#ff9d3c");
      text(tag, x + CW - tw / 2 + 6, y + 12, F(900, 17), "#181822", tw - 8, "center");
      const cx = x + CW / 2;
      if (!inf) { fit(t.selectSub, cx, y + CH + 46, CW, 24, 900, "#ffffff", "center"); return; }
      fit(inf.first, cx, y + CH + 24, CW, 17, 600, "#c9c9d6", "center");
      fit(inf.last.toUpperCase(), cx, y + CH + 51, CW, 26, 900, "#ffffff", "center");
      fit(inf.set, cx, y + CH + 75, CW, 17, 700, it.re ? "#63d4e2" : "#ffb45e", "center");
    };

    let y = HEAD;
    list.forEach((mo) => {
      const h = lines(mo) * ROW;
      g.fillStyle = "#2c2c40"; g.fillRect(PAD, y + 2, W - PAD * 2, 2);
      text(fmt(mo.key + "-01", { month: "short" }).replace(".", "").toUpperCase(), PAD, y + 80, F(900, 42, true), "#ffffff", RAIL - 14);
      text(mo.key.slice(0, 4), PAD + 3, y + 108, F(700, 20), "#a0a0b2");
      mo.items.forEach((it, i) => card(it, PAD + RAIL + (i % COLS) * (CW + GAP), y + 22 + Math.floor(i / COLS) * ROW));
      y += h + MGAP;
    });
    text("fly-high-hub.pages.dev", PAD, total - 30, F(900, 28, true), "#63d4e2");
    text(t.foot, W - PAD, total - 32, F(600, 19), "#a0a0b2", 500, "right");
    return { canvas: cv, file: `hfh-${t.file}-${m.today}.png` };
  }

  const api = { model, months, draw };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.HFH_BANTL = api;
})(typeof window !== "undefined" ? window : globalThis);
