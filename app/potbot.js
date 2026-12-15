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
  const SHOT_W = 1600;   // screenshots are scaled to this width; all places are shares (0..1) of the screen
  function shot() {
    checkStop();
    const url = B.shot(SHOT_W);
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
    const r = B.tap(x, y);
    log(`tap ${x.toFixed(3)},${y.toFixed(3)} ${why || ''} -> ${r}`);
    if (r === 'stopped') throw new Stop(T('Gestoppt.', 'Stopped.'));
    if (r !== 'ok') throw new Unsure(T('Tippen ging nicht: ', 'Tap failed: ') + r);
    await human(0.7, 1.5);
  }
  async function swipe(x1, y1, x2, y2, ms) {
    checkStop();
    const r = B.swipe(x1, y1, x2, y2, ms || 450);
    if (r !== 'ok') throw new Unsure(T('Wischen ging nicht: ', 'Swipe failed: ') + r);
    await human(0.8, 1.4);
  }
  // wait until one of the phrases is on screen (in box); returns {img, R, hit, phrase}
  async function waitFor(phrases, box, timeout, min) {
    const end = Date.now() + (timeout || 12000);
    for (;;) {
      const img = await shot(), R = await read(img, box);
      for (const p of [].concat(phrases)) { const hit = findIn(R, p, min); if (hit) return {img, R, hit, phrase: p}; }
      if (Date.now() > end) return null;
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

  // places on the screen, measured on 1920x1080 (LDPlayer, Emre's CC script ccmatch.py + his screenshots 15.12.); the game scales
  // with the screen height: 'l' = kept from the left edge, 'r' = from the right edge, 'c' = from the middle (windows)
  function G(anchor, x, y) {
    const a = info.w && info.h ? Math.max(info.w, info.h) / Math.min(info.w, info.h) : 16 / 9;
    const fx = anchor === 'l' ? (x / 1080) / a : anchor === 'r' ? 1 - ((1920 - x) / 1080) / a : 0.5 + ((x - 960) / 1080) / a;
    return [fx, y / 1080];
  }
  const GB = (anchor, x0, y0, x1, y1) => { const [a, b] = G(anchor, x0, y0), [c, d] = G(anchor, x1, y1); return [a, b, c, d]; };

  // ------------------------------------------------------------ Ukai buff (CC match): the buff window "Your Side Buffs"
  // Left column = the players on court (portraits), right = "Effect Info" of the chosen one. Ukai's bonus shows as
  // "Skill Cooldown Reduction / Source: KEISHIN UKAI" on the player who got it. Re-roll = restart the match (menu top right ->
  // "Confirmation" -> "Restart"), as in Emre's ccmatch.py.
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
  // portraits in the left column against the round head pictures of the Hub (wiki/img/head/<card>.webp); measured on Emre's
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
    back: G('l', 70, 58), title: GB('l', 90, 20, 760, 100), home: G('r', 1416, 700),
    leftName: GB('c', 240, 80, 860, 140), grid: GB('c', 1130, 100, 1810, 860), gridSwipe: [G('c', 1470, 700), G('c', 1470, 300)],
    potBtn: G('l', 104, 740),
    // wheel on "Player Potential": top, right, lower right, bottom, left, upper left (slot numbers checked by the window's name)
    wheel: [[1444, 170], [1670, 396], [1590, 576], [1436, 630], [1212, 396], [1280, 244]].map(([x, y]) => G('c', x, y)),
    popup: GB('c', 560, 60, 1520, 900), popClose: G('c', 1760, 1020),
    tabs: [1208, 1332, 1462, 1588, 1710, 1838].map(x => G('r', x, 166)), list: GB('r', 1150, 230, 1910, 860),
  };
  let wheelMap = null;   // slot index -> wheel place, learnt on the way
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
  async function title() { const img = await shot(); return {img, R: await read(img, PZ.title, {psm: '11'})}; }
  async function toManage() {
    for (let i = 0; i < 8; i++) {
      checkStop();
      const {img, R} = await title();
      if (/manage\s*players/i.test(R.text)) return;
      if (/player\s*potential|potential\s*inventory/i.test(R.text)) { await tap(...PZ.back, 'back'); continue; }
      const full = await read(img, null);
      if (findIn(full, 'Player', 0.9) && findIn(full, 'Challenge', 0.8)) { await tapText('Player', GB('r', 1250, 600, 1600, 800), 'home Player'); continue; }
      if (i < 5) await tap(...PZ.back, 'back'); else break;
    }
    throw new Unsure(T('„Manage Players“ nicht erreicht. Bitte im Spiel auf den Startbildschirm gehen.', 'Did not reach "Manage Players". Please go to the home screen in the game.'));
  }
  async function leftNameIs(who) { const img = await shot(), R = await read(img, PZ.leftName, {psm: '7'}); log('left name: ' + R.text); return sameName(R.text, who.name); }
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
  async function toPotential(who) {
    await pickPlayer(who);
    await tap(...PZ.potBtn, 'Potential');
    if (!(await waitFor(['Player Potential'], PZ.title, 8000, 0.75))) throw new Unsure(T('„Player Potential“ ging nicht auf.', '"Player Potential" did not open.'));
    if (!(await leftNameIs(who))) throw new Unsure(T('Falscher Spieler auf „Player Potential“.', 'Wrong player on "Player Potential".'));
  }
  // the piece window: name (set + roman slot), +level, "Main Stats" (1 line), "Sub Stats" (4 lines), "Set Effect". The window sits right
  // (Player Potential) or left (Inventory): find "Main Stats" in a wide read, then read a tight box around it.
  const GSTAT = {Quick: 'Quick Attack', Power: 'Power Attack', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness',
    Reflex: 'Reflex', Strength: 'Strength', Spirit: 'Spirit', AtkTech: 'Attack Technique', DefTech: 'Defense Technique', Stamina: 'Stamina'};
  const SETS = ['Status EnH.', 'Morale Surge', 'Power Vibe', 'Power Rise', 'Rapid Quick Attack', 'Sharp Sense', 'Precise Set', 'Precise Block', 'Block Movement',
    'Assist Receive', 'Forceful Guard', 'Supreme Receive', 'Precise Serve', 'Setter Dump', 'Strong Serve', 'Swift Save', 'Sturdy Save'];
  const STAT_RE = new RegExp('(' + Object.values(GSTAT).sort((x, y) => y.length - x.length).join('|') + ')\\W{0,4}\\+\\s?([\\d.,]+)\\s*(%?)', 'i');
  async function readPiece(img) {
    const wide = await read(img, PZ.popup, {psm: '11'});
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
  async function openWheel(k) {
    await tap(...PZ.wheel[k], 'wheel ' + k);
    const img = await shot(), P = await readPiece(img);
    return {img, P};
  }
  async function closePopup() { await tap(...PZ.popClose, 'close'); }
  // find the wheel place of a slot: the learnt map, else the usual order, else try each (an empty slot opens the inventory: back)
  async function wheelOf(slot) {
    const si = ROMAN.indexOf(slot);
    wheelMap = wheelMap || {};
    const order = [wheelMap[si] != null ? wheelMap[si] : si, ...[0, 1, 2, 3, 4, 5].filter(k => k !== (wheelMap[si] != null ? wheelMap[si] : si))];
    for (const k of order) {
      const w = await openWheel(k);
      if (/potential\s*inventory/i.test((await title()).R.text)) {   // empty slot: went to the inventory
        const tabOn = await activeTab();
        if (tabOn != null) wheelMap[tabOn] = k;
        if (tabOn === si) return {k, empty: true};
        await tap(...PZ.back, 'back'); continue;
      }
      // a worn piece: the window does not show the slot reliably (roman numeral), so trust the usual order of the wheel
      // (I top, then clockwise) and check the piece itself by its stats
      if (w.P.found) { wheelMap[si] = k; return {k, empty: false, win: w}; }
      await closePopup();
    }
    throw new Unsure(T(`Slot ${slot} am Rad nicht gefunden.`, `Slot ${slot} not found on the wheel.`));
  }
  // which slot tab is active in the inventory (the active one is orange): brightest orange under the tabs
  async function activeTab() {
    const img = await shot(), c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0);
    let best = null;
    PZ.tabs.forEach(([fx, fy], i) => { const d = g.getImageData(Math.round(fx * img.width) - 20, Math.round(fy * img.height) - 8, 40, 16).data; let o = 0; for (let p = 0; p < d.length; p += 4) if (d[p] > 225 && d[p + 1] > 160 && d[p + 1] < 228 && d[p + 2] > 80 && d[p + 2] < 180 && d[p] - d[p + 2] > 70) o++; if (!best || o > best.o) best = {i, o}; });
    return best && best.o > 40 ? best.i : null;
  }
  // a button of the piece window ("Unequip" / "Equip"; never "MAX"): exact word in the lower part of the window
  async function tapButton(img, word) {
    const R = await read(img, PZ.popup, {psm: '11'});
    const h = R.words.filter(w => clean(w.text) === clean(word)).sort((a, b) => b.box[1] - a.box[1])[0];
    if (!h) return false;
    await tap(...mid(h.box), word); return true;
  }

  const SCREENS = {
    async takeOff(st) {
      await toPotential(st.who);
      const at = await wheelOf(st.slot);
      if (at.empty) { await tap(...PZ.back, 'back'); return; }   // already empty
      const sc = pieceScore(at.win.P, st.piece);
      log('off check ' + JSON.stringify(sc) + ' ' + at.win.P.text.replace(/\n/g, ' / '));
      if (!sc.ok) { await closePopup(); throw new Unsure(T(`Bei ${st.who.short} steckt in Slot ${st.slot} nicht das erwartete Teil.`, `${st.who.short} does not wear the expected piece in slot ${st.slot}.`)); }
      if (!(await tapButton(at.img, 'Unequip'))) { await closePopup(); throw new Unsure(T('„Unequip“ nicht gefunden.', '"Unequip" not found.')); }
      await human(0.8, 1.4);
    },
    async equip(st) {
      await toPotential(st.who);
      let at = await wheelOf(st.slot);
      if (!at.empty) {
        const sc = pieceScore(at.win.P, st.piece);
        if (sc.sure) { await closePopup(); return; }   // already worn
        if (!(await tapButton(at.win.img, 'Unequip'))) { await closePopup(); throw new Unsure(T('„Unequip“ nicht gefunden.', '"Unequip" not found.')); }
        await human(0.8, 1.4);
        at = await wheelOf(st.slot);
        if (!at.empty) throw new Unsure(T('Slot wurde nicht frei.', 'The slot did not become empty.'));
      }
      // inventory with this slot's tab: tap the tiles one by one, read the window, equip the one that matches
      if ((await activeTab()) !== ROMAN.indexOf(st.slot)) await tap(...PZ.tabs[ROMAN.indexOf(st.slot)], 'tab ' + st.slot);
      const [lx0, ly0, lx1, ly1] = PZ.list, cols = 3, rows = 3, seen = new Set();
      for (let page = 0; page < 30; page++) {
        let fresh = 0;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const x = lx0 + (c + 0.5) * (lx1 - lx0) / cols, y = ly0 + (r + 0.5) * (ly1 - ly0) / rows;
          await tap(x, y, `tile ${page}.${r}.${c}`);
          const img = await shot(), P = await readPiece(img);
          if (!P.found) continue;   // no tile there
          const key = P.text; if (seen.has(key)) { await closePopup(); continue; } seen.add(key); fresh++;
          const sc = pieceScore(P, st.piece);
          log('tile ' + JSON.stringify(sc) + ' ' + P.text.replace(/\n/g, ' / '));
          if (sc.sure && !P.equipped && (await tapButton(img, 'Equip'))) {
            await human(0.8, 1.4);
            await tap(...PZ.back, 'back');
            const chk = await wheelOf(st.slot);
            if (chk.empty) throw new Unsure(T('Anlegen hat nicht geklappt.', 'Equipping did not work.'));
            const ok = pieceScore(chk.win.P, st.piece); await closePopup();
            if (!ok.ok) throw new Unsure(T('Nach dem Anlegen steckt ein anderes Teil im Slot.', 'After equipping another piece is in the slot.'));
            return;
          }
          await closePopup();
        }
        if (!fresh) break;
        await swipe((lx0 + lx1) / 2, ly1 - 0.05, (lx0 + lx1) / 2, ly0 + 0.05, 700);
      }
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
      while (!B.gameFront()) { checkStop(); if (Date.now() > until) throw new Unsure(T('Spiel kam nicht nach vorne.', 'The game did not come to the front.')); await sleep(1000); }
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
    let plan = null;
    try { plan = JSON.parse(B.plan() || 'null'); } catch (e) { /* none */ }
    if (plan && plan.job === 'ukai') return ukaiRun(plan);
    if (plan && plan.job === 'selftest') { window.__pb = {read, readPiece, pieceScore, PZ, UK, shot, activeTab, findIn, leftNameIs, sameName}; return; }
    const rep = {v: 1, start: Date.now(), total: plan && plan.steps ? plan.steps.length : 0, done: 0, ok: false, steps: []};
    const end = line => { rep.end = Date.now(); rep.line = line; try { B.finish(JSON.stringify(rep), line); } catch (e) { /* gone */ } };
    if (!plan || !plan.steps || !plan.steps.length) return end(T('Kein Plan.', 'No plan.'));
    if (!info.gestures || !info.shots) return end(T('Dieses Gerät kann nicht tippen oder keine Bildschirmfotos machen.', 'This device cannot tap or take screenshots.'));
    try {
      status(T('Warte auf das Spiel …', 'Waiting for the game …'));
      const until = Date.now() + 120000;
      while (!B.gameFront()) { checkStop(); if (Date.now() > until) throw new Unsure(T('Spiel kam nicht nach vorne.', 'The game did not come to the front.')); await sleep(1000); }
      status(T('Texterkennung lädt …', 'Loading text recognition …'));
      await ocrReady();
      for (let i = 0; i < plan.steps.length; i++) {
        checkStop();
        const st = plan.steps[i];
        status(`${i + 1}/${plan.steps.length}: ${stepTxt(st)}`);
        await doStep(st);
        rep.done = i + 1; rep.steps.push({i, ok: true, txt: stepTxt(st)});
      }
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
