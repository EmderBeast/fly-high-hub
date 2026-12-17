// Potential-Umbau in der App (15.12.2026): das "Gehirn" des automatischen Umbaus.
// Läuft nur in Emders Fassung der Android-App "Fly High Hub" in einer unsichtbaren WebView ihrer Bedienungshilfe (PotBot.java),
// die als window.HFHBot nur Tippen, Wischen, Zurück und Bildschirmfotos anbietet. Es wird nie ein Paket gesendet oder verändert.
// Der Plan kommt aus dem Potential-Planer (cc/potplan.js, botPlan): Schritte {op: 'off'|'equip', who, slot, piece, from}.
// Regeln: nur tippen, wenn der Bildschirm sicher erkannt ist; nach jedem Schritt am Bildschirm prüfen; bei Zweifel anhalten
// statt raten; STOP (HFHBot.stopped) wird vor jeder Aktion geprüft; menschliches Tempo.
(function () {
  'use strict';
  const B = window.HFHBot;
  if (!B) return;   // normal browser: nothing to do
  let info = {};
  try { info = JSON.parse(B.info()); } catch (e) { /* defaults */ }
  const de = (info.lang || 'de') === 'de';
  const T = (d, e) => de ? d : e;

  class Stop extends Error {}
  class Unsure extends Error {}
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const human = (lo, hi) => sleep((lo || 0.6) * 1000 + Math.random() * ((hi || 1.5) - (lo || 0.6)) * 1000);
  const checkStop = () => { if (B.stopped()) throw new Stop(T('Gestoppt.', 'Stopped.')); };
  const status = s => { try { B.status(s); } catch (e) { /* gone */ } };
  const log = s => { try { B.log(String(s)); } catch (e) { /* gone */ } };

  // ------------------------------------------------------------ eyes: screenshot + text recognition (Tesseract.js from scan/ocr)
  const SHOT_W = Math.round(900 * Math.max(16 / 9, info.w && info.h ? Math.max(info.w, info.h) / Math.min(info.w, info.h) : 0));   // always 900 lines, so text is equally big at 16:9 (1600) and 20:9 (2000); live test 17.12.
  // screenshots are scaled to this width; all places are shares (0..1) of the screen
  async function shot() {
    checkStop();
    const url = await B.shot(SHOT_W);
    if (!url) throw new Unsure(T('Kein Bildschirmfoto möglich.', 'No screenshot possible.'));
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Unsure('image')); i.src = url; });
  }
  let worker = null, loading = null;
  function ocrReady() {
    if (worker) return Promise.resolve(worker);
    if (loading) return loading;
    loading = new Promise((res, rej) => {
      const go = () => window.Tesseract.createWorker('eng', 1, {workerPath: '/scan/ocr/worker.min.js', corePath: '/scan/ocr/', langPath: '/scan/ocr', cacheMethod: 'write'})
        .then(w => { worker = w; res(w); }, rej);
      if (window.Tesseract) return go();
      const s = document.createElement('script'); s.src = '/scan/ocr/tesseract.min.js'; s.onload = go; s.onerror = () => rej(new Error('Tesseract')); document.head.appendChild(s);
    });
    loading.catch(() => { loading = null; });
    return loading;
  }
  // box = [x0, y0, x1, y1] as shares of the picture; scale enlarges small text; result words carry their box as shares too
  async function read(img, box, opt) {
    opt = opt || {};
    const [x0, y0, x1, y1] = box || [0, 0, 1, 1], W = img.width, H = img.height;
    const X0 = Math.round(x0 * W), Y0 = Math.round(y0 * H), cw = Math.max(1, Math.round((x1 - x0) * W)), ch = Math.max(1, Math.round((y1 - y0) * H));
    const f = opt.scale || 2, c = document.createElement('canvas'); c.width = cw * f; c.height = ch * f;
    const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, X0, Y0, cw, ch, 0, 0, c.width, c.height);
    if (opt.gray !== false) {
      const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) { const v = Math.round(0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]); p[i] = p[i + 1] = p[i + 2] = opt.invert ? 255 - v : v; }
      g.putImageData(d, 0, 0);
    }
    const w = await ocrReady();
    await w.setParameters({tessedit_char_whitelist: opt.chars || '', tessedit_pageseg_mode: opt.psm || '11'});
    const r = await w.recognize(c, {}, {text: true, blocks: true});
    const words = [];
    for (const b of r.data.blocks || []) for (const pa of b.paragraphs || []) for (const l of pa.lines || []) for (const wd of l.words || []) {
      if (!wd.text || !wd.text.trim()) continue;
      words.push({text: wd.text.trim(), conf: wd.confidence, line: l.text.trim(),
        box: [x0 + wd.bbox.x0 / f / W, y0 + wd.bbox.y0 / f / H, x0 + wd.bbox.x1 / f / W, y0 + wd.bbox.y1 / f / H]});
    }
    return {text: (r.data.text || '').replace(/[ \t]+/g, ' ').trim(), words};
  }
  const clean = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  function lev(a, b) { const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n); let prev = Array.from({length: n + 1}, (_, j) => j); for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; }
  const like = (a, b) => { a = clean(a); b = clean(b); if (!a || !b) return 0; return 1 - lev(a, b) / Math.max(a.length, b.length); };
  // a phrase (one or more words) in the recognised words: the best run of neighbouring words, with its box
  function findIn(R, phrase, min) {
    const want = clean(phrase), ws = R.words; let best = null;
    for (let i = 0; i < ws.length; i++) {
      let txt = '';
      for (let j = i; j < Math.min(ws.length, i + 5); j++) {
        txt += ws[j].text; const v = like(txt, want);
        if (!best || v > best.v) best = {v, box: [Math.min(...ws.slice(i, j + 1).map(w => w.box[0])), Math.min(...ws.slice(i, j + 1).map(w => w.box[1])), Math.max(...ws.slice(i, j + 1).map(w => w.box[2])), Math.max(...ws.slice(i, j + 1).map(w => w.box[3]))]};
        if (clean(txt).length >= want.length + 3) break;
      }
    }
    return best && best.v >= (min || 0.8) ? best : null;
  }
  const mid = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];

  // ------------------------------------------------------------ hands
  const inPanel = (x, y) => { const p = info.panel || []; return p.length === 4 && x >= p[0] && x <= p[2] && y >= p[1] && y <= p[3]; };
  async function tap(x, y, why) {
    checkStop();
    if (inPanel(x, y)) throw new Unsure(T('Ziel liegt unter dem STOP-Feld.', 'Target is under the STOP panel.'));
    const r = await B.tap(x, y);
    log(`tap ${x.toFixed(3)},${y.toFixed(3)} ${why || ''} -> ${r}`);
    if (r === 'stopped') throw new Stop(T('Gestoppt.', 'Stopped.'));
    if (r !== 'ok') throw new Unsure(T('Tippen ging nicht: ', 'Tap failed: ') + r);
    await human(0.7, 1.5);
  }
  async function swipe(x1, y1, x2, y2, ms) {
    checkStop();
    const r = await B.swipe(x1, y1, x2, y2, ms || 450);
    if (r !== 'ok') throw new Unsure(T('Wischen ging nicht: ', 'Swipe failed: ') + r);
    await human(0.8, 1.4);
  }
  // wait until one of the phrases is on screen (in box); returns {img, R, hit, phrase}
  async function waitFor(phrases, box, timeout, min, opt) {
    const end = Date.now() + (timeout || 12000);
    for (let look = 1; ; look++) {   // a busy device needs seconds per picture: always look at least 3 times
      const img = await shot(), R = await read(img, box, opt);
      for (const p of [].concat(phrases)) { const hit = findIn(R, p, min); if (hit) return {img, R, hit, phrase: p}; }
      if (Date.now() > end && look >= 3) return null;
      await sleep(700);
    }
  }
  async function tapText(phrase, box, why) {
    const f = await waitFor(phrase, box, 8000);
    if (!f) throw new Unsure(T(`„${phrase}“ nicht gefunden.`, `"${phrase}" not found.`));
    const [x, y] = mid(f.hit.box); await tap(x, y, why || phrase);
    return f;
  }

  // ------------------------------------------------------------ the game's screens (filled from the exploration on WCYgarch)
  // Ablauf und Merkmale kommen aus D:\HFH\ccopt-recon\potentials\ablauf.md (CC-Coach-Thread). Bis sie eingebaut sind, tippt der
  // Umbau gar nichts und meldet das.

  // places on the screen, measured on 1920x1080 (LDPlayer, Emder's CC script ccmatch.py + his screenshots 15.12.); the game scales
  // with the screen height: 'l' = kept from the left edge, 'r' = from the right edge, 'c' = from the middle (windows)
  function G(anchor, x, y) {
    const a = info.w && info.h ? Math.max(info.w, info.h) / Math.min(info.w, info.h) : 16 / 9;
    const fx = anchor === 'l' ? (x / 1080) / a : anchor === 'r' ? 1 - ((1920 - x) / 1080) / a : 0.5 + ((x - 960) / 1080) / a;
    return [fx, y / 1080];
  }
  const GB = (anchor, x0, y0, x1, y1) => { const [a, b] = G(anchor, x0, y0), [c, d] = G(anchor, x1, y1); return [a, b, c, d]; };
  // On wide screens the menus keep a margin left and right: 70 px (of 1080 lines) at 20:9, none at 16:9 (measured 17.12. on WCYgarch,
  // log-lauf7/koordinaten.md). Between the two it is NOT measured: straight line. Only for the menus, the match screen (UK) is not measured.
  function E(anchor, x, y) {
    const a = info.w && info.h ? Math.max(info.w, info.h) / Math.min(info.w, info.h) : 16 / 9;
    const m = 70 * Math.min(1, Math.max(0, (a - 16 / 9) / (20 / 9 - 16 / 9)));
    return G(anchor, anchor === 'l' ? x + m : anchor === 'r' ? x - m : x, y);
  }
  const EB = (anchor, x0, y0, x1, y1) => { const [a, b] = E(anchor, x0, y0), [c, d] = E(anchor, x1, y1); return [a, b, c, d]; };

  // ------------------------------------------------------------ Ukai buff (CC match): the buff window "Your Side Buffs"
  // Left column = the players on court (portraits), right = "Effect Info" of the chosen one. Ukai's bonus shows as
  // "Skill Cooldown Reduction / Source: KEISHIN UKAI" on the player who got it. Re-roll = restart the match (menu top right ->
  // "Confirmation" -> "Restart"), as in Emder's ccmatch.py.
  const UK = {
    open: G('l', 68, 66), close: G('c', 1595, 104), menu: G('r', 1880, 66),
    list: GB('c', 414, 223, 1478, 1022), tabs: GB('c', 420, 170, 1000, 250),
    col: [333, 448, 565, 681, 797, 913].map(y => G('c', 250, y)), colR: 39 / 1080,
  };
  // the CC line-up from the account capture in this app (localStorage hfh:konto:cap, "Konto jetzt lesen"): position 1-6 -> card id
  async function ccLineup() {
    let cap = null; try { cap = JSON.parse(localStorage.getItem('hfh:konto:cap') || 'null'); } catch (e) { /* none */ }
    if (!cap || !cap.msgs || !cap.msgs['0B01'] || !cap.msgs['0901']) return null;
    if (!window.HFHKonto) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/scan/konto.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const K = window.HFHKonto, b64 = x => { const bin = atob(x), o = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) o[i] = bin.charCodeAt(i); return o.length && o[0] === 0 ? o.subarray(1) : o; };
    const P = x => K.parse(x), num = (f, n) => { const x = f.find(y => y[0] === n && y[1] === 0); return x ? Number(x[2]) : 0; };
    const big = (f, n) => { const x = f.find(y => y[0] === n && y[1] === 0); return x ? String(x[2]) : '0'; };
    const subs = (f, n) => f.filter(y => y[0] === n && y[1] === 2).map(y => P(y[2]));
    const ints = (f, n) => { const out = []; for (const y of f) { if (y[0] !== n) continue; if (y[1] === 0) out.push(String(y[2])); else if (y[1] === 2) { let p = 0; const buf = y[2]; while (p < buf.length) { let v = 0n, sh = 0n, c; do { c = buf[p++]; v |= BigInt(c & 127) << sh; sh += 7n; } while (c & 128); out.push(String(v)); } } } return out; };
    const conf = new Map();
    for (const ci of subs(P(b64(cap.msgs['0901'])), 1)) { const c = subs(ci, 1)[0]; if (c) conf.set(big(c, 1), num(c, 3)); }
    const t = P(b64(cap.msgs['0B01']));
    const chosen = subs(t, 4).map(x => [num(x, 1), num(x, 2)]).find(x => x[0] === 9);   // FIGHT_ASSOC_BOSS = club contest
    const form = subs(t, 1).find(f => num(f, 1) === (chosen ? chosen[1] : 0));
    if (!form) return null;
    const ids = ints(form, 3), who = i => (i && i !== '0' ? conf.get(i) || null : null);
    return {court: ids.slice(0, 6).map(who), li: who(ids[6]), bench: ids.slice(7, 13).map(who).filter(Boolean), t: cap.t || 0};
  }
  // portraits in the left column against the round head pictures of the Hub (wiki/img/head/<card>.webp); measured on Emder's
  // screenshots: the right card wins with error 4-12 against 10-17 for the next of all 167 heads
  const S = 48, headCache = new Map();
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(src)); i.src = src; });
  function px48(draw) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', {willReadFrequently: true}); draw(g); return g.getImageData(0, 0, S, S).data; }
  async function headVariants(id) {
    if (headCache.has(id)) return headCache.get(id);
    let out = [];
    try {
      const h = await loadImg(`/wiki/img/head/${id}.webp`);
      for (const sc of [0.9, 1.0, 1.1, 1.2]) for (const dx of [-3, 0, 3]) for (const dy of [-4, 0, 4]) out.push(px48(g => {
        g.fillStyle = 'rgb(128,128,160)'; g.fillRect(0, 0, S, S);
        const w = Math.round(sc * S), hh = Math.round(h.height * w / h.width); g.drawImage(h, Math.round((S - w) / 2 + dx), dy, w, hh);
      }));
    } catch (e) { log('head ' + id + ' ' + e.message); }
    headCache.set(id, out); return out;
  }
  const MASK = (() => { const m = []; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if ((x - S / 2 + 0.5) ** 2 + (y - S / 2 + 0.5) ** 2 < (S * 0.42) ** 2) m.push((y * S + x) * 4); return m; })();
  function err(a, b) { const e = MASK.map(i => (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3).sort((x, y) => x - y); const n = Math.floor(e.length * 0.72); let s = 0; for (let i = 0; i < n; i++) s += e[i]; return s / n; }
  async function columnCards(img, cands) {
    const W = img.width, H = img.height, r = UK.colR * H, out = [];
    for (const [fx, fy] of UK.col) {
      const p = px48(g => g.drawImage(img, fx * W - r, fy * H - r, 2 * r, 2 * r, 0, 0, S, S));
      let best = null;
      for (const id of cands) for (const v of await headVariants(id)) { const e = err(p, v); if (!best || e < best.e) best = {id, e}; }
      out.push(best);
    }
    return out;
  }
  async function bufWindowOpen(timeout) { return !!(await waitFor(['Your Side Buffs', 'Side Buffs'], UK.tabs, timeout || 2500, 0.7)); }
  async function openBuffs() {
    for (let i = 0; i < 25; i++) {
      checkStop();
      if (await bufWindowOpen(1200)) return true;
      await tap(...UK.open, 'buff window');
      if (await bufWindowOpen(2500)) return true;
      await sleep(1500);
    }
    throw new Unsure(T('Buff-Fenster ging nicht auf (ist ein CC-Match offen?).', 'The buff window did not open (is a CC match open?).'));
  }
  // is Ukai's bonus on the player at portrait index k? scrolls the effect list (max 10 pages) like ccmatch.py
  async function ukaiOn(k) {
    await tap(...UK.col[k], 'portrait ' + (k + 1));
    let lastTxt = '';
    for (let page = 0; page < 10; page++) {
      const img = await shot(), R = await read(img, UK.list);
      if (findIn(R, 'KEISHIN UKAI', 0.75) || (/UKAI/i.test(R.text) && /cooldown/i.test(R.text))) return true;
      if (R.text === lastTxt) break; lastTxt = R.text;
      const [x0, y0, x1, y1] = UK.list, cx = (x0 + x1) / 2;
      await swipe(cx, y0 + (y1 - y0) * 0.8, cx, y0 + (y1 - y0) * 0.35, 500);
    }
    return false;
  }
  async function restartMatch() {
    await tap(...UK.close, 'close buffs'); await human(0.6, 1.0);
    await tap(...UK.menu, 'menu');
    if (!(await waitFor(['Confirmation'], null, 6000, 0.75))) throw new Unsure(T('„Confirmation“ kam nicht.', '"Confirmation" did not show.'));
    await tapText('Restart', null, 'restart');
    await sleep(4000);
  }
  const UKAI = {
    lineup: null, idx: null,
    async prepare(pos, plan) {
      this.lineup = plan && plan.testLineup ? plan.testLineup : await ccLineup();
      if (!this.lineup || !this.lineup.court[pos - 1]) throw new Unsure(T('Keine CC-Aufstellung bekannt: erst in der App „Konto jetzt lesen“.', 'No CC line-up known: first "Read account now" in the app.'));
      return this.lineup.court[pos - 1];
    },
    // true = Ukai is on the wanted player, false = elsewhere
    async check(pos) {
      await openBuffs();
      const want = this.lineup.court[pos - 1], cands = [...new Set([...this.lineup.court, this.lineup.li, ...this.lineup.bench].filter(Boolean))];
      const img = await shot(), col = await columnCards(img, cands);
      log('column ' + JSON.stringify(col));
      let k = col.findIndex(c => c && c.id === want && c.e < 22);
      if (k < 0) throw new Unsure(T(`Spieler auf Position ${pos} steht nicht in der Leiste (Libero getauscht oder Aufstellung geändert?).`, `The player on position ${pos} is not in the column (libero swap or line-up changed?).`));
      return ukaiOn(k);
    },
    reroll: restartMatch,
  };

  // ------------------------------------------------------------ potential screens (D:\HFH\ccopt-recon\potentials\ablauf.md, 1920x1080)
  // Weg: Home -> "Player" -> "Manage Players" (Raster rechts, Name des gewählten Spielers links oben) -> "Potential" -> "Player Potential"
  // (Rad mit 6 Slots). Teil antippen -> Fenster (Name = Set + römischer Slot, +Stufe, Main Stats, 4 Sub Stats) -> "Unequip" (kostenlos, ohne
  // Rückfrage). Leeren Slot antippen -> "Potential Inventory" mit diesem Slot-Reiter -> Kachel antippen -> gleiches Fenster -> "Equip".
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  const PZ = {
    back: E('l', 70, 58), title: EB('l', 125, 32, 480, 90), home: E('r', 1416, 700),
    leftName: GB('c', 240, 80, 860, 140), leftTight: GB('c', 255, 92, 830, 132), grid: GB('c', 1130, 100, 1810, 860), gridSwipe: [G('c', 1470, 700), G('c', 1470, 300)],
    potBtn: G('c', 104, 740),
    homeRow1: EB('r', 1360, 735, 1880, 780), homeRow2: EB('r', 1215, 990, 1860, 1040), homePlayer: E('r', 1420, 720),
    // wheel on "Player Potential", slot I-VI: top, then COUNTER-clockwise (upper left, left, bottom, lower right, right); from potbot.py
    wheel: [[1446, 168], [1283, 244], [1214, 401], [1438, 635], [1590, 571], [1664, 425]].map(([x, y]) => G('c', x, y)),
    // free spots that close the piece window: on "Player Potential" / in "Potential Inventory" (under "Owned")
    popup: GB('c', 560, 60, 1520, 1070), popClose: G('c', 1817, 322), invClose: E('r', 1308, 1042),
    invPopup: EB('r', 24, 36, 1278, 1074), cols: [1244, 1434, 1625, 1814], rows: [318, 518, 719],
    tabs: [1208, 1332, 1462, 1588, 1710, 1838].map(x => E('r', x, 166)), list: EB('r', 1150, 230, 1910, 860),
  };
  const baseName = n => String(n || '').replace(/\s*\(.*$/, '');
  // longest common piece of two cleaned texts (grid names are cut on both sides)
  function common(a, b) { a = clean(a); b = clean(b); let best = 0; for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) { let k = 0; while (a[i + k] && a[i + k] === b[j + k]) k++; if (k > best) best = k; } return best; }
  // "SHOYO HINATA (YUKIGAOKA)" read as "[SHOYO HINATAVUKI CAC KA)": base name must be there, the variant close enough
  function sameName(txt, name) {
    const t = clean(txt), b = clean(baseName(name)), v = clean((String(name).match(/\(([^)]*)\)/) || [])[1] || '');
    if (!t || !b) return false;
    const ib = t.indexOf(b.slice(0, Math.max(4, b.length - 2)));
    const baseOk = ib >= 0 || like(t.slice(0, b.length + 2), b) >= 0.8;
    if (!baseOk) return false;
    if (!v) return t.length <= b.length + 4;
    const rest = t.slice((ib >= 0 ? ib : 0) + b.length);
    return like(rest.slice(0, v.length + 2), v) >= 0.55 || common(rest, v) >= Math.min(4, v.length);
  }
  // the outlined title is read differently at every picture size ("Potential Inventory" gives nothing at 1600x900 with the first
  // reading, live test 17.12.): several readings, the first with a known title counts
  const TITLES = /manage\s*players|player\W*\s*potential|potential\s*inventory/i;
  async function readTitle(img) {
    let first = null;
    for (const o of [{psm: '11'}, {psm: '7', scale: 3}, {psm: '7', scale: 2}, {psm: '11', scale: 3}]) { const R = await read(img, PZ.title, o); if (TITLES.test(R.text)) return R; first = first || R; }
    return first;
  }
  async function title() { const img = await shot(); return {img, R: await readTitle(img)}; }
  async function toManage() {
    for (let i = 0; i < 8; i++) {
      checkStop();
      const {img, R} = await title();
      if (/manage\s*players/i.test(R.text)) return;
      if (/player\s*potential|potential\s*inventory/i.test(R.text)) { await tap(...PZ.back, 'back'); await sleep(1500); continue; }
      // home screen: its two label rows, each read as one line (reading the whole colourful picture finds nothing)
      const row1 = await read(img, PZ.homeRow1, {psm: '7', scale: 3}), row2 = await read(img, PZ.homeRow2, {psm: '7', scale: 3});
      log('home? ' + row1.text + ' | ' + row2.text);
      if (['Player', 'Team', 'Club'].filter(x => findIn(row1, x, 0.8)).length >= 2 && (findIn(row2, 'Inventory', 0.8) || findIn(row2, 'Gallery', 0.8))) { await tap(...PZ.homePlayer, 'home Player'); await waitFor(['Manage Players'], PZ.title, 15000, 0.75); continue; }   // wait, never tap twice into a page that is just opening
      // unknown page: it may still be fading in, so look again before going back
      if (i % 2 === 0) await sleep(1500); else await tap(...PZ.back, 'back');
    }
    throw new Unsure(T('„Manage Players“ nicht erreicht. Bitte im Spiel auf den Startbildschirm gehen.', 'Did not reach "Manage Players". Please go to the home screen in the game.'));
  }
  // the outlined name is read differently at every size: several readings of the same picture, one full match is enough
  // (base name AND variant must fit, so another card of the same player does not pass)
  async function leftNameIs(who) {
    for (let i = 0; i < 2; i++) {   // the page fades in slowly: look twice
      const img = await shot(), seen = [];
      for (const [box, scale] of [[PZ.leftTight, 2], [PZ.leftName, 1.5], [PZ.leftName, 2], [PZ.leftTight, 3], [PZ.leftName, 1]]) {
        const R = await read(img, box, {psm: '7', scale}); seen.push(R.text.replace(/\n/g, ' '));
        if (sameName(R.text, who.name)) { log('left name ok: ' + R.text); return true; }
      }
      log('left name no: ' + seen.join(' || ')); if (!i) await sleep(1200);
    }
    return false;
  }
  // choose the player in the grid of "Manage Players": names are cut, so match a long common piece, then check the full name left
  async function pickPlayer(who) {
    await toManage();
    if (await leftNameIs(who)) return;
    for (let i = 0; i < 4; i++) await swipe(PZ.gridSwipe[1][0], PZ.gridSwipe[1][1], PZ.gridSwipe[0][0], PZ.gridSwipe[0][1], 250);   // to the top
    const tried = new Set(), want = baseName(who.name), need = Math.min(6, clean(want).length - 1);
    let last = '';
    for (let page = 0; page < 70; page++) {
      const img = await shot(), R = await read(img, PZ.grid);
      const lines = [...new Set(R.words.map(w => w.line))];
      const hits = R.words.map(w => ({w, k: common(w.line, want)})).filter(h => h.k >= need && !tried.has(clean(h.w.line) + '|' + page)).sort((a, b) => b.k - a.k);
      for (const h of hits.slice(0, 3)) {
        tried.add(clean(h.w.line) + '|' + page);
        await tap(...mid(h.w.box), 'grid ' + h.w.line);
        if (await leftNameIs(who)) return;
      }
      const sig = lines.join('|');
      if (sig === last) break; last = sig;
      await swipe(PZ.gridSwipe[0][0], PZ.gridSwipe[0][1], PZ.gridSwipe[1][0], PZ.gridSwipe[1][1], 600);
    }
    throw new Unsure(T(`Spieler ${who.name} nicht gefunden.`, `Player ${who.name} not found.`));
  }
  // On "Player Potential" the arrows at the bottom go to the previous / next player of the list (the grid names are a running text
  // and cannot be read reliably, see the live test 16.12.). Like Emder's potbot.py: step through until the name on the left fits.
  const ARROW = {prev: G('c', 130, 948), next: G('c', 1860, 948)};   // from potbot.py 1.20
  async function nameNow(img) { img = img || await shot(); return (await read(img, PZ.leftTight, {psm: '7', scale: 2})).text; }
  // cheap look at the name strip without text recognition: 48x8 grey thumbnail, to see that the page changed
  function sig(img, box) {
    const [x0, y0, x1, y1] = box, c = document.createElement('canvas'); c.width = 48; c.height = 8;
    const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, x0 * img.width, y0 * img.height, (x1 - x0) * img.width, (y1 - y0) * img.height, 0, 0, 48, 8);
    const p = g.getImageData(0, 0, 48, 8).data, out = new Uint8Array(384);
    for (let i = 0; i < 384; i++) out[i] = (p[i * 4] * 299 + p[i * 4 + 1] * 587 + p[i * 4 + 2] * 114) / 1000;
    return out;
  }
  const sigDiff = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]); return d / a.length; };
  // Filter of "Manage Players": Filter -> Rarity -> one rarity (recon 17.12., 1920x1080). The arrows on "Player Potential" follow
  // the filter, so with SP only ~11 steps instead of over 1000. It resets itself on the home screen; we reset it anyway (Deploy).
  const RF = {btn: G('c', 1640, 962), rarity: G('c', 1580, 807), deploy: G('c', 1580, 567), count: GB('c', 1240, 945, 1330, 987),
    menu: GB('c', 1485, 866, 1625, 910) /* row "Position" */, line: {psm: '7', scale: 3}, sub: GB('c', 1255, 872, 1450, 920),
    opt: {N: 535, R: 594, SR: 653, SSR: 714, UR: 773, SP: 833}};
  const RAR = {1: 'N', 2: 'R', 3: 'SR', 4: 'SSR', 5: 'UR', 6: 'SP', N: 'N', R: 'R', SR: 'SR', SSR: 'SSR', UR: 'UR', SP: 'SP'};
  let rarSet = null;
  async function ownedCount() { const img = await shot(); const R = await read(img, RF.count, {psm: '7', scale: 3, chars: '0123456789'}); return parseInt(R.text, 10) || 0; }
  // Wait for what is on the screen, never for a fixed time: on a busy device the menu needs over a second, and blind taps then
  // went into the page behind it (live test 17.12., 1194 -> 1194).
  async function openFilter() {
    for (let t = 0; t < 2; t++) {
      await tap(...RF.btn, 'filter');
      if (await waitFor(['Position'], RF.menu, 3000, 0.75, RF.line)) return;
    }
    throw new Unsure('filter menu did not open');
  }
  async function countWhen(ok, ms) {
    const end = Date.now() + ms; let n = await ownedCount();
    for (let look = 1; !ok(n) && (look < 3 || Date.now() < end); look++) { await sleep(400); n = await ownedCount(); }
    return n;
  }
  async function setRarity(r) {
    const key = RAR[String(r || '').toUpperCase()] || RAR[r];
    if (!key) return false;
    for (let t = 0; t < 2; t++) {   // second try from the full list: a filter left over from a stopped run shows no change
      const before = await ownedCount();
      await openFilter();
      await tap(...RF.rarity, 'rarity');
      if (!(await waitFor(['High to Low'], RF.sub, 3000, 0.75))) { log('rarity list did not open'); await clearRarity(); continue; }
      await tap(...G('c', 1300, RF.opt[key]), 'rarity ' + key);
      const good = n => n > 0 && before > 0 && n < before, after = await countWhen(good, 4000);
      log(`rarity filter ${key}: ${before} -> ${after}`);
      if (good(after)) { rarSet = key; return true; }
      await clearRarity();
    }
    return false;
  }
  async function clearRarity() {
    const before = await ownedCount();
    // the menu may still be open from a try that failed: then "Filter" would only close it
    if (!(findIn(await read(await shot(), RF.menu, RF.line), 'Position', 0.75))) await openFilter();
    await tap(...RF.deploy, 'Deploy');
    const after = await countWhen(n => n > before || (!rarSet && n > 0), 4000);
    log(`rarity filter off: ${before} -> ${after}`);
    rarSet = null;
  }
  async function toPotential(who) {
    const here = await title();
    const want = RAR[String(who.rarity || '').toUpperCase()] || RAR[who.rarity];
    if (!/player\s*potential/i.test(here.R.text) || (want && rarSet !== want)) {
      await toManage();
      if (want && rarSet !== want) { try { if (!(await setRarity(want))) log('rarity filter not set, all players'); } catch (e) { if (e instanceof Stop) throw e; log('rarity filter: ' + e.message); } }
      await tap(...PZ.potBtn, 'Potential');
      // a tap while the list is still rebuilding gets lost: once more, but only if "Manage Players" is surely still there
      if (!(await waitFor(['Player Potential'], PZ.title, 5000, 0.75)) && /manage\s*players/i.test((await title()).R.text)) await tap(...PZ.potBtn, 'Potential again');
    }
    if (!(await waitFor(['Player Potential'], PZ.title, 10000, 0.75))) throw new Unsure(T('„Player Potential“ ging nicht auf.', '"Player Potential" did not open.'));
    const bn = clean(baseName(who.name)), need = Math.min(6, bn.length - 1), t0 = Date.now();
    let firstSig = null, img = await shot();
    for (let i = 0; i < 1500; i++) {
      checkStop();
      // one reading per step; only a likely hit gets the careful check of base name + variant
      let now = await nameNow(img);
      if (clean(now).length < 6) { await sleep(300); img = await shot(); now = await nameNow(img); }   // still fading in
      const s = sig(img, PZ.leftName);
      if (common(now, bn) >= need && await leftNameIs(who)) { log(`player ${who.name} after ${i} steps, ${Math.round((Date.now() - t0) / 1000)} s`); return; }
      if (firstSig == null) firstSig = s; else if (i > 3 && sigDiff(s, firstSig) < 3) break;   // once round the whole list
      if (i % 10 === 0) status(T(`Suche ${who.short} … (${i})`, `Looking for ${who.short} … (${i})`));
      await tap(...ARROW.next, 'next player');
      // wait until the name strip changed (no text recognition, ~0.2 s per look), then a short pause for the fade
      const tw = Date.now(); let chg = false;
      while (Date.now() - tw < 4000) { await sleep(200); img = await shot(); if (sigDiff(sig(img, PZ.leftName), s) >= 6) { chg = true; break; } }
      if (!chg) log('page did not change, tap again');
    }
    throw new Unsure(T(`Spieler ${who.name} nicht gefunden.`, `Player ${who.name} not found.`));
  }
  // the piece window: name (set + roman slot), +level, "Main Stats" (1 line), "Sub Stats" (4 lines), "Set Effect". The window sits right
  // (Player Potential) or left (Inventory): find "Main Stats" in a wide read, then read a tight box around it.
  const GSTAT = {Quick: 'Quick Attack', Power: 'Power Attack', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness',
    Reflex: 'Reflex', Strength: 'Strength', Spirit: 'Spirit', AtkTech: 'Attack Technique', DefTech: 'Defense Technique', Stamina: 'Stamina'};
  const SETS = ['Status EnH.', 'Morale Surge', 'Power Vibe', 'Power Rise', 'Rapid Quick Attack', 'Sharp Sense', 'Precise Set', 'Precise Block', 'Block Movement',
    'Assist Receive', 'Forceful Guard', 'Supreme Receive', 'Precise Serve', 'Setter Dump', 'Strong Serve', 'Swift Save', 'Sturdy Save'];
  const STAT_RE = new RegExp('(' + Object.values(GSTAT).sort((x, y) => y.length - x.length).join('|') + ')\\W{0,4}\\+\\s?([\\d.,]+)\\s*(%?)', 'i');
  async function readPiece(img, box, opt) {
    const wide = await read(img, box || PZ.popup, opt || {psm: '11'});
    const txt = wide.words.map(w => w.text).join(' ');
    const out = {found: false, text: txt, stats: [], subs: [], main: null, set: null, lines: [txt]};
    const iM = txt.search(/main\s*stats/i);
    if (iM < 0) return out;
    out.found = true;
    const head = txt.slice(0, iM), iS = txt.search(/sub\s*stats/i), iE = txt.search(/set\s*e?ffect/i);
    // set name: the best known set name in the head (the slot's roman numeral after it is too small to read reliably)
    const hw = head.split(/\s+/);
    for (const st of SETS) { const n = st.split(' ').length; for (let i = 0; i + n <= hw.length; i++) { const v = like(hw.slice(i, i + n).join(' '), st); if (v >= 0.75 && (!out.set || v > out.setV)) { out.set = st; out.setV = v; } } }
    const lv = head.match(/\+\s?(\d{1,2})\b/); if (lv) out.lv = +lv[1];
    const grab = (a, b, n) => { const res = []; const re = new RegExp(STAT_RE.source, 'ig'); const part = txt.slice(a, b < 0 ? undefined : b); let m; while ((m = re.exec(part)) && res.length < n) res.push({name: m[1], val: parseFloat(m[2].replace(',', '.')), pct: !!m[3]});
      // psm 11 sometimes puts the value before the name ("+24 Receive"): take those from what is left
      const rest = part.replace(re, ' '), rv = new RegExp('\\+\\s?([\\d.,]+)\\s*(%?)\\s+(' + Object.values(GSTAT).sort((x, y) => y.length - x.length).join('|') + ')\\b', 'ig');
      while ((m = rv.exec(rest)) && res.length < n) res.push({name: m[3], val: parseFloat(m[1].replace(',', '.')), pct: !!m[2]});
      return res; };
    out.main = grab(iM, iS > iM ? iS : -1, 1)[0] || null;
    if (iS > iM) out.subs = grab(iS, iE > iS ? iE : -1, 4);
    out.equipped = wide.words.some(w => !/^un/i.test(w.text) && like(w.text, 'Equipped') >= 0.7);
    return out;
  }
  const valOk = (a, b) => Math.abs(a - b) <= Math.max(0.6, Math.abs(b) * 0.02);
  const statOk = (s, want) => s && like(s.name, GSTAT[want.stat.replace(/(Flat|Pct)$/, '')] || want.name) >= 0.8 && (/Pct$/.test(want.stat) === s.pct) && valOk(s.val, want.val);
  // how sure is it the planned piece? set + main stat (its value follows from the level) + the 4 sub stats (3 of 4 if OCR missed one)
  function pieceScore(P, want) {
    const r = {set: !!P.set && P.set === want.set, main: statOk(P.main, want.main), lv: P.lv == null || P.lv === want.lv};
    r.subs = want.subs.filter(w => P.subs.some(s => statOk(s, w))).length;
    r.ok = r.set && r.main && r.lv && r.subs >= Math.min(want.subs.length, 3);
    r.sure = r.ok && r.subs === want.subs.length;
    return r;
  }
  // Not surely the planned piece after one reading? Look again with other settings before giving up: the app's pictures are JPEG, and
  // there one reading lost a "+" and read "%" as "Be" (live test 17.12.). Every reading must pass pieceScore on its own, nothing is mixed.
  async function pieceCheck(P, want, box) {
    let sc = pieceScore(P, want);
    for (const opt of [{psm: '4', scale: 2}, {psm: '4', scale: 3}, {psm: '11', scale: 2.5}]) {
      if (sc.sure || !((sc.set || sc.main) && P.found)) break;   // sure, or plainly another piece
      const Q = await readPiece(await shot(), box, opt); if (!Q.found) continue;
      const s2 = pieceScore(Q, want);
      if (s2.sure || (s2.ok && !sc.ok) || (s2.ok === sc.ok && s2.subs > sc.subs)) { sc = s2; P = Q; }
    }
    return {sc, P};
  }
  // taps a place and waits for what opens (slow devices need seconds): the piece window, or the inventory (empty slot)
  async function openWheel(k) {
    for (let t = 0; t < 2; t++) {
      // second tap only if this is surely still "Player Potential": in the open inventory wheel I lies on tab III (live test 17.12.)
      if (t && !/player\W*\s*potential/i.test((await title()).R.text)) return null;
      await tap(...PZ.wheel[k], 'wheel ' + ROMAN[k]);
      const end = Date.now() + 6000; let look = 0;
      do {
        const img = await shot();
        if (/potential\s*inventory/i.test((await readTitle(img)).text)) return {img, inv: true};
        const P = await readPiece(img); if (P.found) return {img, P};
        await sleep(400);
      } while (Date.now() < end || ++look < 3);
    }
    return null;
  }
  async function closePopup() { await tap(...PZ.popClose, 'close'); }
  async function closeInv() { await tap(...PZ.invClose, 'close inv'); }
  // slot I-VI = PZ.wheel in that order (checked on WCYgarch 16.12.); an empty slot opens the inventory with its tab
  async function wheelOf(slot) {
    const k = ROMAN.indexOf(slot), w = await openWheel(k);
    if (!w) throw new Unsure(T(`Slot ${slot} am Rad ließ sich nicht öffnen.`, `Slot ${slot} on the wheel did not open.`));
    if (!w.inv) return {k, empty: false, win: w};
    await human(0.8, 1.2);
    const tabOn = await activeTab();
    if (tabOn != null && tabOn !== k) throw new Unsure(T(`Rad und Reiter passen nicht zusammen (Slot ${slot}).`, `Wheel and tab do not match (slot ${slot}).`));
    return {k, empty: true};
  }
  // which slot tab is active in the inventory (the active one is orange): brightest orange under the tabs
  async function activeTab() {
    const img = await shot(), c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0);
    let best = null;
    PZ.tabs.forEach(([fx, fy], i) => { const d = g.getImageData(Math.round(fx * img.width) - 20, Math.round(fy * img.height) - 8, 40, 16).data; let o = 0; for (let p = 0; p < d.length; p += 4) if (d[p] > 225 && d[p + 1] > 160 && d[p + 1] < 228 && d[p + 2] > 80 && d[p + 2] < 180 && d[p] - d[p + 2] > 70) o++; if (!best || o > best.o) best = {i, o}; });
    return best && best.o > 40 ? best.i : null;
  }
  // the red button of the piece window ("Unequip" / "Equip"; "MAX" next to it is grey and never a candidate). Tesseract skips
  // text on round buttons, so: find the red area by colour, then read only the white word inside it.
  async function redButton(img, box) {
    const W = img.width, H = img.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0);
    const st = Math.max(2, Math.round(H / 270)), X0 = Math.round(box[0] * W), Y0 = Math.round(box[1] * H), nx = Math.floor((box[2] - box[0]) * W / st), ny = Math.floor((box[3] - box[1]) * H / st);
    const d = g.getImageData(0, 0, W, H).data, red = new Uint8Array(nx * ny);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const p = ((Y0 + y * st) * W + X0 + x * st) * 4; if (d[p] > 160 && d[p + 1] < 110 && d[p + 2] < 130 && d[p] - d[p + 1] > 80 && d[p + 2] > d[p + 1]) red[y * nx + x] = 1; }
    const out = [];
    for (let i = 0; i < red.length; i++) {
      if (red[i] !== 1) continue;
      const q = [i]; red[i] = 2; let x0 = nx, x1 = 0, y0 = ny, y1 = 0, n = 0;
      while (q.length) { const j = q.pop(), x = j % nx, y = (j - x) / nx; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, v = y + b; if (u >= 0 && v >= 0 && u < nx && v < ny && red[v * nx + u] === 1) { red[v * nx + u] = 2; q.push(v * nx + u); } } }
      const w = (x1 - x0 + 1) * st * 1080 / H, h = (y1 - y0 + 1) * st * 1080 / H;   // button: about 160 x 56 on 1080 lines
      if (w > 110 && w < 230 && h > 38 && h < 80 && n > (x1 - x0) * (y1 - y0) * 0.45) out.push([X0 + x0 * st, Y0 + y0 * st, X0 + x1 * st, Y0 + y1 * st]);
    }
    const res = [], w = out.length ? await ocrReady() : null;
    for (const [x0, y0, x1, y1] of out) {
      const ix = (x1 - x0) * 0.1, iy = (y1 - y0) * 0.14, cw = x1 - x0 - 2 * ix, ch = y1 - y0 - 2 * iy, f = 3, pad = 30;
      const k = document.createElement('canvas'); k.width = Math.round(cw * f + 2 * pad); k.height = Math.round(ch * f + 2 * pad);
      const kg = k.getContext('2d', {willReadFrequently: true}); kg.drawImage(img, x0 + ix, y0 + iy, cw, ch, pad, pad, cw * f, ch * f);
      const kd = kg.getImageData(0, 0, k.width, k.height), e = kd.data;   // white word -> black on white
      for (let i = 0; i < e.length; i += 4) { const v = e[i + 3] < 200 ? 255 : 255 - Math.min(e[i], e[i + 1], e[i + 2]); e[i] = e[i + 1] = e[i + 2] = v; e[i + 3] = 255; }
      kg.putImageData(kd, 0, 0);
      await w.setParameters({tessedit_char_whitelist: '', tessedit_pageseg_mode: '7'});
      const t = clean((await w.recognize(k)).data.text);
      const word = t[0] === 'U' && lev(t, 'UNEQUIP') <= 1 ? 'Unequip' : t[0] === 'E' && lev(t, 'EQUIP') <= 1 ? 'Equip' : null;
      res.push({text: t, word, box: [x0 / W, y0 / H, x1 / W, y1 / H]});
    }
    return res;
  }
  async function tapButton(img, word, box) {
    const all = await redButton(img, box || PZ.popup), hits = all.filter(b => b.word === word);
    log('red buttons ' + JSON.stringify(all));
    if (hits.length !== 1) return false;   // none or not clear which one: never guess
    await tap(...mid(hits[0].box), word); return true;
  }

  // Filter in "Potential Inventory": only this set and Legendary (Emder's potbot.py 1.20, live 11./12.11.; 1920x1080). Fewer tiles =
  // fewer windows to read. If anything does not look as expected: close the filter and read all tiles instead (slower, still safe).
  const FZ = {open: E('r', 1722, 952), up: [G('c', 984, 384), G('c', 984, 780)], reset: G('c', 329, 870), setTap: G('c', 548, 355),
    selBox: GB('c', 840, 816, 1200, 924), setReset: G('c', 1226, 871), setList: GB('c', 360, 240, 1572, 792), setScroll: [G('c', 960, 672), G('c', 960, 360)],
    setOk: G('c', 1459, 871), setX: G('c', 1552, 179), ok: G('c', 1439, 870), x: G('c', 1675, 167), btn: EB('r', 1600, 914, 1840, 930), legendary: G('c', 916, 510), names: GB('c', 655, 240, 985, 765), dlg: GB('c', 240, 100, 1700, 1000)};
  // the outlined title "Filter Potential" is not readable (live test 17.12.): the dialog is known by these two texts instead
  const FDLG = ['Tap to Select', 'Main Stats'];
  async function setFilter(set) {
    try {
      await tap(...FZ.open, 'Filter Potential');
      if (!(await waitFor(FDLG, FZ.dlg, 6000, 0.75))) throw new Unsure('filter');
      await swipe(FZ.up[0][0], FZ.up[0][1], FZ.up[1][0], FZ.up[1][1], 400);
      await tap(...FZ.reset, 'filter reset');
      // the tap can get lost right after the reset (live run 8, 17.12.): go on only when the set list shows "Selected: n"
      let sel = {text: ''};
      for (let i = 0; i < 2 && !/select/i.test(sel.text); i++) {
        await tap(...FZ.setTap, 'Tap to Select');
        for (let k = 0; k < 4 && !/select/i.test(sel.text); k++) { if (k) await sleep(400); sel = await read(await shot(), FZ.selBox, {psm: '7'}); }
      }
      if (!/select/i.test(sel.text)) throw new Unsure('set list');
      const n0 = +((sel.text.match(/(\d+)/) || [])[1] || 0);
      if (n0 > 0) await tap(...FZ.setReset, 'set reset');
      let hit = null;
      // 17 sets, about 1.5 per swipe; white names on dark labels: no single reading finds all of them, so try three
      for (let i = 0; i < 14 && !hit; i++) {
        const img = await shot();
        for (const psm of ['4', '11', '6']) { hit = findIn(await read(img, FZ.names, {psm}), set, 0.8); if (hit) break; }
        if (hit) await tap(...mid(hit.box), 'set ' + set); else await swipe(FZ.setScroll[0][0], FZ.setScroll[0][1], FZ.setScroll[1][0], FZ.setScroll[1][1], 500);
      }
      sel = await read(await shot(), FZ.selBox, {psm: '7'});
      if (!hit || !/1/.test(sel.text)) { await tap(...FZ.setX, 'set X'); throw new Unsure('set'); }
      await tap(...FZ.setOk, 'set OK');
      if (!(await waitFor(FDLG, FZ.dlg, 4000, 0.75))) throw new Unsure('filter 2');
      await tap(...FZ.legendary, 'Legendary');
      await tap(...FZ.ok, 'filter OK');
      log('filter set ' + set);
      return true;
    } catch (e) {
      if (e instanceof Stop) throw e;
      log('filter skipped: ' + (e && e.message));
      if (await waitFor(FDLG, FZ.dlg, 1500, 0.75)) await tap(...FZ.x, 'filter X');
      // never tap tiles while a dialog may still be open: the inventory tabs must be visible again
      if ((await activeTab()) == null) throw new Unsure(T('Der Filter ließ sich nicht schließen.', 'The filter could not be closed.'));
      return false;
    }
  }
  // the button "Filter Potential" is red while a filter is active and teal without one (screenshots of run 6): true / false / null = not clear
  function filterOn(img) {
    const W = img.width, H = img.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0);
    const [x0, y0, x1, y1] = FZ.btn, w = Math.round((x1 - x0) * W), h = Math.round((y1 - y0) * H);
    const d = g.getImageData(Math.round(x0 * W), Math.round(y0 * H), w, h).data; let red = 0, teal = 0;
    for (let p = 0; p < d.length; p += 4) { if (d[p] - d[p + 1] > 60) red++; else if (d[p + 1] - d[p] > 60) teal++; }
    return red > w * h * 0.7 ? true : teal > w * h * 0.7 ? false : null;
  }
  // after equipping: take the filter out again (open -> Reset -> OK), so the player finds the full inventory.
  // A filter that stays on does no harm, so that is only logged; an open dialog is not safe to go on with: false.
  async function resetFilter() {
    try {
      let open = null;
      for (let i = 0; i < 2 && !open; i++) { await tap(...FZ.open, 'Filter Potential'); open = await waitFor(FDLG, FZ.dlg, 6000, 0.75); }
      if (!open) throw new Unsure('filter');
      await tap(...FZ.reset, 'filter reset');
      await tap(...FZ.ok, 'filter OK');
      let on = null;
      for (let i = 0; i < 4 && on !== false; i++) { if (i) await sleep(700); on = filterOn(await shot()); }
      if (on !== false) throw new Unsure(on ? 'still on' : 'button not seen');
      log('filter cleared');
      return true;
    } catch (e) {
      if (e instanceof Stop) throw e;
      log('filter not cleared: ' + (e && e.message));
      if (await waitFor(FDLG, FZ.dlg, 1500, 0.75)) await tap(...FZ.x, 'filter X');
      return (await activeTab()) != null;
    }
  }

  // rows of tiles as they stand now: after scrolling they are shifted, a fixed place can lie between two rows.
  // Tiles (Legendary: yellow/orange) against the pale blue background, looked at in a strip of the first column.
  function tileRows(img) {
    const W = img.width, H = img.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0);
    const u = H / 1080, x0 = Math.round(E('r', PZ.cols[0] - 70, 0)[0] * W), n = Math.round(140 * u);
    const y0 = Math.round(PZ.list[1] * H), y1 = Math.round(PZ.list[3] * H) + Math.round(20 * u), out = [];
    const d = g.getImageData(x0, y0, n, y1 - y0).data; let a = -1;
    for (let y = 0; y <= y1 - y0; y++) {
      let k = 0; if (y < y1 - y0) for (let x = 0; x < n; x++) { const q = (y * n + x) * 4; if (d[q] - d[q + 2] > 60) k++; }
      const on = k > n * 0.3;
      if (on && a < 0) a = y;
      if (!on && a >= 0) { if (y - a > 80 * u) out.push((y0 + (a + y) / 2) / H); a = -1; }
    }
    return out;
  }
  const pieceKey = P => JSON.stringify([P.set, P.lv, P.main && P.main.val, P.subs.map(s => [s.name.toLowerCase(), s.val, s.pct])]);

  const SCREENS = {
    async takeOff(st) {
      await toPotential(st.who);
      const at = await wheelOf(st.slot);
      if (at.empty) { await tap(...PZ.back, 'back'); return; }   // already empty
      const {sc, P} = await pieceCheck(at.win.P, st.piece);
      log('off check ' + JSON.stringify(sc) + ' ' + P.text.replace(/\n/g, ' / '));
      if (!sc.ok) { await closePopup(); throw new Unsure(T(`Bei ${st.who.short} steckt in Slot ${st.slot} nicht das erwartete Teil.`, `${st.who.short} does not wear the expected piece in slot ${st.slot}.`)); }
      if (!(await tapButton(at.win.img, 'Unequip'))) { await closePopup(); throw new Unsure(T('„Unequip“ nicht gefunden.', '"Unequip" not found.')); }
      await human(0.8, 1.4);
      if (!(await wheelOf(st.slot)).empty) { await closePopup(); throw new Unsure(T('Slot wurde nicht frei.', 'The slot did not become empty.')); }
      await tap(...PZ.back, 'back');
    },
    async equip(st) {
      await toPotential(st.who);
      let at = await wheelOf(st.slot);
      if (!at.empty) {
        const {sc} = await pieceCheck(at.win.P, st.piece);
        if (sc.sure) { await closePopup(); return; }   // already worn
        if (!(await tapButton(at.win.img, 'Unequip'))) { await closePopup(); throw new Unsure(T('„Unequip“ nicht gefunden.', '"Unequip" not found.')); }
        await human(0.8, 1.4);
        at = await wheelOf(st.slot);
        if (!at.empty) throw new Unsure(T('Slot wurde nicht frei.', 'The slot did not become empty.'));
      }
      // inventory with this slot's tab: tap the tiles one by one, read the window, equip the one that matches
      if ((await activeTab()) !== ROMAN.indexOf(st.slot)) await tap(...PZ.tabs[ROMAN.indexOf(st.slot)], 'tab ' + st.slot);
      const filtered = await setFilter(st.piece.set);
      const seen = new Set(); let stale = 0;
      for (let page = 0; page < 60; page++) {
        let fresh = 0;
        const found = tileRows(await shot()), rows = found.length ? found : PZ.rows.map(y => y / 1080);
        log('rows ' + rows.map(y => Math.round(y * 1080)).join(' '));
        for (let r = 0; r < rows.length; r++) for (let c = 0; c < PZ.cols.length; c++) {
          const x = E('r', PZ.cols[c], 0)[0], y = rows[r];
          await tap(x, y, `tile ${page}.${r}.${c}`);
          let img = null, P = null, look = 0; const until = Date.now() + 4000;
          do { img = await shot(); P = await readPiece(img, PZ.invPopup); if (!P.found) await sleep(300); } while (!P.found && (Date.now() < until || ++look < 2));
          if (!P.found) continue;   // no tile there
          const key = pieceKey(P); if (seen.has(key)) { await closeInv(); continue; } seen.add(key); fresh++;
          const re = await pieceCheck(P, st.piece, PZ.invPopup), sc = re.sc; P = Object.assign(re.P, {equipped: P.equipped || re.P.equipped});
          log('tile ' + JSON.stringify(sc) + ' ' + P.text.replace(/\n/g, ' / '));
          if (sc.sure && !P.equipped && (await tapButton(img, 'Equip', PZ.invPopup))) {
            await human(0.8, 1.4);
            if (filtered && !(await resetFilter())) throw new Unsure(T('Teil angelegt, aber der Filter ließ sich nicht schließen.', 'Piece equipped, but the filter could not be closed.'));
            await tap(...PZ.back, 'back');
            if (!(await waitFor(['Player Potential'], PZ.title, 8000, 0.75))) throw new Unsure(T('Zurück zu „Player Potential“ ging nicht.', 'Could not go back to "Player Potential".'));
            const chk = await wheelOf(st.slot);
            if (chk.empty) throw new Unsure(T('Anlegen hat nicht geklappt.', 'Equipping did not work.'));
            const ok = (await pieceCheck(chk.win.P, st.piece)).sc; await closePopup();
            if (!ok.ok) throw new Unsure(T('Nach dem Anlegen steckt ein anderes Teil im Slot.', 'After equipping another piece is in the slot.'));
            return;
          }
          await closeInv();
        }
        // equal pieces exist, so only two pages without anything new mean the end of the list
        stale = fresh ? 0 : stale + 1; if (stale >= 2) break;
        // the list only moves when the swipe starts ON a tile, never between two (live test 17.12.); slow = no coasting
        const sx = E('r', PZ.cols[1], 0)[0], sy = rows[rows.length - 1];
        await swipe(sx, sy, sx, Math.max(sy - 400 / 1080, 0.2), 1500);
      }
      if (filtered) await resetFilter();
      throw new Unsure(T(`Teil ${st.piece.set} ${st.slot} +${st.piece.lv} nicht im Inventar gefunden.`, `Piece ${st.piece.set} ${st.slot} +${st.piece.lv} not found in the inventory.`));
    },
  };
  async function doStep(st) {
    if (!SCREENS) throw new Unsure(T('Die Potential-Bildschirme des Spiels sind noch nicht eingebaut. Es wurde nichts getippt.',
      'The game\'s potential screens are not built in yet. Nothing was tapped.'));
    if (st.op === 'off') return SCREENS.takeOff(st);
    if (st.op === 'equip') return SCREENS.equip(st);
    throw new Unsure('op ' + st.op);
  }
  const stepTxt = st => st.op === 'off'
    ? T(`Bei ${st.who.short} Slot ${st.slot} abnehmen`, `Take off slot ${st.slot} on ${st.who.short}`)
    : T(`${st.who.short}: Slot ${st.slot} ${st.piece.set} +${st.piece.lv} anlegen`, `${st.who.short}: equip slot ${st.slot} ${st.piece.set} +${st.piece.lv}`);

  // ------------------------------------------------------------ Ukai buff search: re-roll until the bonus is on plan.pos, then stay
  async function ukaiRun(plan, end) {
    const rep = {v: 1, job: 'ukai', pos: plan.pos, start: Date.now(), tries: 0, ok: false};
    const fin = line => { rep.end = Date.now(); rep.line = line; try { B.finish(JSON.stringify(rep), line); } catch (e) { /* gone */ } };
    try {
      status(T('Warte auf das Spiel …', 'Waiting for the game …'));
      const until = Date.now() + 120000;
      while (!(await B.gameFront())) { checkStop(); if (Date.now() > until) throw new Unsure(T('Spiel kam nicht nach vorne.', 'The game did not come to the front.')); await sleep(1000); }
      await ocrReady();
      const card = await UKAI.prepare(plan.pos, plan);
      rep.card = card;
      for (let i = 0; i < (plan.max || 40); i++) {
        checkStop();
        status(T(`Ukai: Versuch ${i + 1} · prüfe Position ${plan.pos}`, `Ukai: try ${i + 1} · checking position ${plan.pos}`));
        if (await UKAI.check(plan.pos)) {
          rep.ok = true; rep.tries = i;
          const line = T(`Ukai-Buff liegt auf Position ${plan.pos} (nach ${i} Mal neu würfeln). Fenster bleibt offen.`, `Ukai buff is on position ${plan.pos} (after ${i} re-rolls). The window stays open.`);
          B.notify(T('Ukai-Buff gefunden!', 'Ukai buff found!'), line);
          return fin(line);
        }
        status(T(`Ukai nicht auf Position ${plan.pos} · Neustart ${i + 1}`, `Ukai not on position ${plan.pos} · restart ${i + 1}`));
        await UKAI.reroll();
        rep.tries = i + 1;
      }
      throw new Unsure(T('Nach vielen Versuchen nicht gefunden.', 'Not found after many tries.'));
    } catch (e) {
      rep.error = e && e.message ? e.message : String(e);
      fin(e instanceof Stop ? T(`Ukai-Suche gestoppt nach ${rep.tries} Versuchen.`, `Ukai search stopped after ${rep.tries} tries.`) : T('Ukai-Suche angehalten: ', 'Ukai search stopped: ') + rep.error);
    }
  }

  // ------------------------------------------------------------ the run
  async function main() {
    // The app hands out the plan only after onPageFinished, and this script runs before that: ask again until it is there.
    // Without this the real app got "no plan", its finish() was dropped too and the run hung at "startet …" (live test 17.12.).
    let plan = null;
    for (let i = 0; i < 80 && !plan; i++) {
      try { plan = JSON.parse(B.plan() || 'null'); } catch (e) { /* none */ }
      if (!plan) await sleep(250);
    }
    if (plan && plan.job === 'ukai') return ukaiRun(plan);
    if (plan && plan.job === 'selftest') { window.__pb = {readTitle, redButton, read, readPiece, pieceScore, pieceCheck, PZ, UK, shot, activeTab, tileRows, filterOn, findIn, leftNameIs, sameName, sig, sigDiff, nameNow, ownedCount, RF}; return; }
    const rep = {v: 1, start: Date.now(), total: plan && plan.steps ? plan.steps.length : 0, done: 0, ok: false, steps: []};
    const end = line => { rep.end = Date.now(); rep.line = line; try { B.finish(JSON.stringify(rep), line); } catch (e) { /* gone */ } };
    if (!plan || !plan.steps || !plan.steps.length) return end(T('Kein Plan.', 'No plan.'));
    if (!info.gestures || !info.shots) return end(T('Dieses Gerät kann nicht tippen oder keine Bildschirmfotos machen.', 'This device cannot tap or take screenshots.'));
    try {
      status(T('Warte auf das Spiel …', 'Waiting for the game …'));
      const until = Date.now() + 120000;
      while (!(await B.gameFront())) { checkStop(); if (Date.now() > until) throw new Unsure(T('Spiel kam nicht nach vorne.', 'The game did not come to the front.')); await sleep(1000); }
      status(T('Texterkennung lädt …', 'Loading text recognition …'));
      await ocrReady();
      for (let i = 0; i < plan.steps.length; i++) {
        checkStop();
        const st = plan.steps[i];
        status(`${i + 1}/${plan.steps.length}: ${stepTxt(st)}`);
        await doStep(st);
        rep.done = i + 1; rep.steps.push({i, ok: true, txt: stepTxt(st)});
      }
      if (rarSet) { try { await toManage(); await clearRarity(); } catch (e) { log('rarity reset: ' + e.message); } }
      rep.ok = true;
      end(T(`Fertig: alle ${rep.total} Schritte umgebaut.`, `Done: all ${rep.total} steps rebuilt.`));
    } catch (e) {
      const why = e && e.message ? e.message : String(e);
      log('stop: ' + why + (e && e.stack ? ' ' + e.stack : ''));
      rep.error = why; rep.stopped = e instanceof Stop;
      if (rep.done < rep.total) rep.steps.push({i: rep.done, ok: false, txt: stepTxt(plan.steps[rep.done]), why});
      end(e instanceof Stop
        ? T(`Gestoppt nach ${rep.done} von ${rep.total} Schritten.`, `Stopped after ${rep.done} of ${rep.total} steps.`)
        : T(`Angehalten bei Schritt ${rep.done + 1} von ${rep.total}: ${why}`, `Stopped at step ${rep.done + 1} of ${rep.total}: ${why}`));
    }
  }
  main();
})();
