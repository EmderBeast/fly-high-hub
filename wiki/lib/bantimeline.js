/* Banner-Zeitplan als Bild (22.12.2026, Emder: Vorlage „Timeline Prediction“): neue Banner links, Rebanner rechts,
   oben die Termine aus den Spieldateien, darunter die Schätzung (Japan-Datum + Abstand). Wird beim Klick aus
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
    const est = { neu: jp.filter((x) => !x.re && !known.has(x.id)), re: jp.filter((x) => x.re) };
    return { sure, est, lag, today, made: rel.made };
  }

  const TXT = {
    en: { title: "BANNER TIMELINE", note: ["NOT OFFICIAL. The top part comes from the game files,", "the bottom part is an estimate: Japan release date", "+ {lag} days. Dates can still change."], ver: "As of {d}", neu: "NEW BANNER", re: "REBANNER", sure: "CONFIRMED (game files)", est: "ESTIMATED (Japan order)", red: "Red date = 1 week after the one before", select: "SP Select (all SP)", file: "banner-timeline" },
    de: { title: "BANNER-ZEITPLAN", note: ["NICHT OFFIZIELL. Oben die Termine aus den", "Spieldateien, unten eine Schätzung: Japan-Datum", "+ {lag} Tage. Termine können sich ändern."], ver: "Stand {d}", neu: "NEUE BANNER", re: "REBANNER", sure: "SICHER (Spieldateien)", est: "GESCHÄTZT (Japan-Reihenfolge)", red: "Rotes Datum = 1 Woche nach dem vorigen", select: "SP-Auswahl (alle SP)", file: "banner-zeitplan" },
    es: { title: "CALENDARIO DE BANNERS", note: ["NO OFICIAL. Arriba, las fechas de los archivos del", "juego; abajo, una estimación: fecha de Japón", "+ {lag} días. Las fechas pueden cambiar."], ver: "Actualizado {d}", neu: "BANNER NUEVO", re: "REPOSICIÓN", sure: "CONFIRMADO (archivos del juego)", est: "ESTIMADO (orden de Japón)", red: "Fecha roja = 1 semana tras la anterior", select: "Selección SP (todos)", file: "calendario-banners" },
    fr: { title: "CALENDRIER DES BANNIÈRES", note: ["NON OFFICIEL. En haut, les dates des fichiers du", "jeu ; en bas, une estimation : date du Japon", "+ {lag} jours. Les dates peuvent changer."], ver: "Au {d}", neu: "NOUVELLE BANNIÈRE", re: "REDIFFUSION", sure: "CONFIRMÉ (fichiers du jeu)", est: "ESTIMÉ (ordre du Japon)", red: "Date rouge = 1 semaine après la précédente", select: "Sélection SP (tous)", file: "calendrier-bannieres" },
    pt: { title: "CALENDÁRIO DE BANNERS", note: ["NÃO OFICIAL. Em cima, as datas dos arquivos do", "jogo; embaixo, uma estimativa: data do Japão", "+ {lag} dias. As datas podem mudar."], ver: "Atualizado em {d}", neu: "BANNER NOVO", re: "REPRISE", sure: "CONFIRMADO (arquivos do jogo)", est: "ESTIMADO (ordem do Japão)", red: "Data vermelha = 1 semana depois da anterior", select: "Seleção SP (todos)", file: "calendario-banners" } };

  const titleCase = (s) => String(s).toLowerCase().replace(/(^|[\s-])(\S)/g, (m, a, b) => a + b.toUpperCase());

  // o = { lang, locale, names(id) -> "NAME (Set)", head(id) -> URL }
  async function draw(m, o) {
    const t = TXT[o.lang] || TXT.en;
    const W = 1200, H = 64, DW = 170, NW = 360, SW = 250, RW = W - DW - NW - SW, RD = 170;
    const F = (w, s) => `${w} ${s}px "Libre Franklin", "Lato", system-ui, sans-serif`;
    try { await Promise.all([document.fonts.load(F(800, 30)), document.fonts.load(F(600, 24))]); } catch (e) {}
    const info = (id) => {
      const full = o.names(id) || String(id), a = full.match(/^(.*?)\s*[(（](.*)[)）]\s*$/);
      const nm = titleCase(a ? a[1] : full).split(" ");
      return { first: nm.length > 1 ? nm[nm.length - 1] : nm[0], full: nm.join(" "), set: a ? titleCase(a[2]) : "" };
    };
    const ids = [...new Set([m.sure.neu, m.sure.re, m.est.neu, m.est.re].flat().map((x) => x.id).filter(Boolean))];
    const pics = {};
    await Promise.all(ids.map((id) => new Promise((res) => { const im = new Image(); im.onload = () => { pics[id] = im; res(); }; im.onerror = () => res(); im.src = o.head(id); })));
    // gleicher Vorname zweimal (z. B. zwei Miya) stört nicht, weil Bild und Set daneben stehen
    const name = (id) => info(id).full;

    // Höhen: beide Spalten dicht, rechts nach Datum neben links eingehängt
    const layout = (part) => {
      const neu = part.neu.map((x, i) => Object.assign({}, x, { y: i * H }));
      let prev = -H;
      const re = part.re.map((x) => {
        let y = 0;
        neu.forEach((n) => { if (n.d < x.d) y = n.y + H / 2; else if (n.d === x.d) y = n.y; });
        y = Math.max(y, prev + H); prev = y;
        return Object.assign({}, x, { y });
      });
      const h = Math.max(H, ...neu.map((x) => x.y + H), ...re.map((x) => x.y + H));
      return { neu, re, h };
    };
    const A = layout(m.sure), B = layout(m.est);
    const HEAD = 210, COL = 74, SEC = 62, hasEst = m.est.neu.length + m.est.re.length > 0;
    const total = HEAD + COL + SEC + A.h + (hasEst ? SEC + B.h : 0) + 56;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = total;
    const g = cv.getContext("2d");
    const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const text = (s, x, y, font, color, max, align) => { g.font = font; g.fillStyle = color; g.textAlign = align || "center"; g.textBaseline = "middle"; g.fillText(s, x, y, max); };
    rect(0, 0, W, total, "#0b1c27");

    // Kopf
    const split = DW + NW + SW;
    rect(0, 0, split, HEAD, "#14303f");
    text("HAIKYU!! FLY HIGH", split / 2, 62, F(900, 58), "#ffffff", split - 40);
    text(t.title, split / 2, 126, F(800, 40), "#ffffff", split - 40);
    text("fly-high-hub.pages.dev", split / 2, 178, F(700, 28), "#9fd3dc", split - 40);
    const rc = split + RW / 2;
    t.note.forEach((l, i) => text(l.replace("{lag}", m.lag), rc, 36 + i * 30, F(600, 19), i ? "#eaf6f8" : "#ff9d7a", RW - 24));
    const fmt = (d, opt) => new Date(utc(d)).toLocaleDateString(o.locale, Object.assign({ timeZone: "UTC" }, opt));
    rect(split, 146, RW, HEAD - 146, "#000000");
    text(t.ver.replace("{d}", fmt(m.today, { day: "numeric", month: "short", year: "numeric" })), rc, 178, F(800, 26), "#ffffff", RW - 20);

    rect(0, HEAD, split, COL, "#e7a05a"); rect(split, HEAD, RW, COL, "#e57e33");
    text(t.neu, split / 2, HEAD + COL / 2, F(900, 36), "#ffffff", split - 30);
    text(t.re, rc, HEAD + COL / 2, F(900, 36), "#ffffff", RW - 30);

    // Datum, das eine Woche nach dem vorigen neuen Banner liegt
    const red = new Set(); let pd = "";
    m.sure.neu.concat(m.est.neu).forEach((x) => { if (pd && utc(x.d) - utc(pd) === 7 * 864e5) red.add(x.d); pd = x.d; });

    const head = (id, cx, cy) => {
      const im = pics[id]; if (!im) return;
      g.save(); g.beginPath(); g.arc(cx, cy, 27, 0, 7); g.clip();
      g.fillStyle = "#dfeef2"; g.fillRect(cx - 27, cy - 27, 54, 54);
      const k = 54 / Math.min(im.width, im.height);
      g.drawImage(im, cx - im.width * k / 2, cy - im.height * k / 2, im.width * k, im.height * k);
      g.restore();
    };
    const dcell = (x, y, w, d, isRed) => { rect(x, y, w, H, "#f2eee4"); text(fmt(d, { month: "short", day: "numeric" }), x + w / 2, y + H / 2, F(800, 30), isRed ? "#d03a22" : "#111111", w - 14); };
    const ncell = (x, y, w, r, color) => {
      rect(x, y, w, H, color);
      if (r.select) { text(t.select, x + w / 2, y + H / 2, F(800, 26), "#ffffff", w - 20); return; }
      head(r.id, x + 36, y + H / 2);
      text(name(r.id), x + 36 + w / 2, y + H / 2, F(800, 27), "#ffffff", w - 88);
    };
    const line = (x, y, w) => rect(x, y, w, 1, "rgba(0,0,0,.45)");

    let y = HEAD + COL;
    const section = (label, sub, L, est) => {
      rect(0, y, W, SEC, "#000000");
      text(label, W / 2, y + SEC / 2, F(900, 32), "#ffffff", W - 420);
      if (sub) text(sub, W - 16, y + SEC / 2, F(600, 17), "#ff7a5c", 250, "right");
      y += SEC;
      L.neu.forEach((r) => { dcell(0, y + r.y, DW, r.d, red.has(r.d)); ncell(DW, y + r.y, NW, r, est ? "#8d6bd0" : "#9a72e0"); line(0, y + r.y + H - 1, DW + NW); });
      // gleiche Sets untereinander zu einem Feld zusammenfassen
      for (let i = 0; i < L.neu.length;) {
        const set = info(L.neu[i].id).set; let j = i + 1;
        while (j < L.neu.length && info(L.neu[j].id).set === set) j++;
        const top = y + L.neu[i].y, h = (j - i) * H;
        rect(DW + NW, top, SW, h, "#4f8fd8"); line(DW + NW, top + h - 1, SW);
        const words = set.split(" "), rows = [""];
        g.font = F(800, 29);
        words.forEach((w) => { const k = rows.length - 1, c = rows[k] ? rows[k] + " " + w : w; if (rows[k] && g.measureText(c).width > SW - 24) rows.push(w); else rows[k] = c; });
        const show = h < rows.length * 34 ? [set] : rows;
        show.forEach((s, k) => text(s, DW + NW + SW / 2, top + h / 2 + (k - (show.length - 1) / 2) * 34, F(800, 29), "#ffffff", SW - 16));
        i = j;
      }
      L.re.forEach((r) => { dcell(split, y + r.y, RD, r.d, false); ncell(split + RD, y + r.y, RW - RD, r, est ? "#8d6bd0" : "#9a72e0"); line(split, y + r.y + H - 1, RW); });
      y += L.h;
    };
    section(t.sure, "", A, false);
    if (hasEst) section(t.est, "* " + t.red, B, true);
    text("fly-high-hub.pages.dev", W / 2, total - 28, F(700, 24), "#9fd3dc", W - 40);
    return { canvas: cv, file: `hfh-${t.file}-${m.today}.png` };
  }

  const api = { model, draw };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.HFH_BANTL = api;
})(typeof window !== "undefined" ? window : globalThis);
