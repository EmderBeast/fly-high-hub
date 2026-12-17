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
  const SCREENS = null;
  // places on the screen, measured on 1920x1080 (LDPlayer, Emder's CC script ccmatch.py + his screenshots 15.12.); the game scales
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
