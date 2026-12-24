// Team-Bild auf der echten Seite (cc/teamshot.js, Emder 24.12.2026). Die Bahnen der Pfeile rechnet tools/cc/teambild-plan-test.cjs für alle Fälle nach, hier geht es um das fertige Bild:
//   1. Spielfeld: Jeder Bankspieler zeigt seine Resonanz, jeder Spieler auf Feld und Bank seine Memory mit der Stufe (wer keine trägt, nichts), und sie verdeckt nichts. Karten, Nummern, Köpfe und Schilder stehen genau dort, wo der Plan sie erwartet, am PC wie am Handy. Die Karten stehen nicht weiter auseinander als in der Aufstellung der Seite
//   2. Pfeile und Schilder ändern an den Karten und Nummern kein Pixel, die Namen in den Schildern sind ganz zu lesen
//   3. Durchschnitt, höchster und niedrigster Score stehen immer im Bild, mit Zahl der Matches und dem Gegner, gegen den gerechnet wurde (auch wenn ein Skript den Gegner wechselt, ohne die Seite neu zu zeichnen)
//   4. Unter dem Namen steht, was es in der Region noch nicht gibt (Karten und Memories, mit Datum aus dem Release-Plan), sonst nichts. „Beste Teams“ nennen, ob mit perfekten oder durchschnittlichen Potentials gerechnet ist, aber nur solange Potentials und Coach die des Originals sind
//   5. Kästen: Specialty über den Wechseln links, Libero-Wechsel über dem Angriff rechts, beide Spalten enden auf gleicher Höhe, mit 0 bis 4 Wechseln und jeder Auswahl
//   6. Ein Memory-Bild, das nicht lädt, lässt nicht das ganze Team-Bild scheitern: Dort steht dann das Zeichen der Art
//   7. Pfeile und Liste zeigen genau die Wechsel, die der Simulator macht: unmögliche fehlen, nach dem vierten ist Schluss
// Run: node tools/cc/teambild-test.cjs [hub-root]   (braucht playwright). Ohne private Daten.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  const open = async (lang, phone, fehlt) => {
    const c = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1400, height: 1000 }, isMobile: !!phone, hasTouch: !!phone, locale: { de: 'de-DE', fr: 'fr-FR' }[lang] || 'en-US', serviceWorkers: 'block' }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e.message || e)));
    await p.addInitScript(l => { try { localStorage.setItem('hfh:lang', l); localStorage.setItem('hfh-cc-sim-v1:tutOff', 'true'); localStorage.setItem('hfh-cc-sim-v1:prof', '"best"'); } catch (e) { /* ohne Speicher */ } }, lang);
    if (fehlt) await p.route(fehlt, r => r.fulfill({ status: 404, body: '' }));
    await p.goto(BASE + '/cc/index.html#lineup', { waitUntil: 'load' }); await p.waitForFunction(() => window.HFH && HFH.ccApi && window.HFH_TEAMSHOT && document.querySelector('#court .bslot') && document.querySelector('#court .tshot-w'), null, { timeout: 60000 }); await p.waitForTimeout(600);
    // vier Wechsel, davon zwei nacheinander auf demselben Platz (aus den Karten des ersten Bestteams); die Bilder entstehen hier nicht, das Bild wird vor dem Abfotografieren gelesen
    await p.evaluate(() => {
      const a = HFH.ccApi(), T = a.S.team, B = T.bench.filter(Boolean).map(x => x.id); a.S.runs = 6;
      window.SUBS = [{ afterRally: 1, out: T.slots[6].id, in: B[0] }, { afterRally: 2, out: B[0], in: B[1] }, { afterRally: 4, out: T.slots[3].id, in: B[2] }, { afterRally: 11, out: T.slots[1].id, in: B[3] }];
      window.withSubs = n => { T.subs = SUBS.slice(0, n); a.renderAll(); };
      window.htmlToImage = { toPng: async el => { window.MEMS = [...el.querySelectorAll('.tsc-m')].map(m => { const i = m.querySelector('img'); return !!i && i.complete && i.naturalWidth > 100; }); return 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; }, toBlob: async el => {
        const x = (q, r) => [...(r || el).querySelectorAll(q)], t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : '', cols = x('.ts-grid > .ts-col').filter(c => c.children.length);
        window.SHOT = { score: x('.ts-s b').map(t), head: t(el.querySelector('.ts-sch span')), cols: cols.map(c => [...c.children].map(e => e.dataset.c)), ends: cols.map(c => c.lastElementChild.getBoundingClientRect().bottom), wide: el.scrollWidth, spec: x('.ts-spec b').map(t), grow: x('.ts-grow').map(e => e.getBoundingClientRect().height), title: t(el.querySelector('.ts-head b')), later: t(el.querySelector('.ts-new')) };
        return new Blob(['x'], { type: 'image/png' }); } };
    });
    return p;
  };
  // 1 und 2: das Spielfeld
  const measure = p => p.evaluate(() => {
    const out = [];
    for (let n = 0; n <= 4; n++) {
      const T0 = HFH.ccApi().S.team, D = HFH.DATA, all = Object.values(T0.slots).concat(T0.libero, T0.bench).filter(Boolean); T0.bench.forEach((x, i) => { if (x) x.R = 1 + i % 6; });   // jede Stufe einmal
      all.forEach((x, i) => { const m = Object.values(D.memById).filter(q => q.pos === D.charById[x.id].pos); x.memory = x === T0.slots[2] || x === T0.bench[4] ? null : { id: m[(i * 7) % m.length].id, lv: 1 + i % 5 }; });
      withSubs(n); const s = HFH_TEAMSHOT.stage({}), o = s.stage.getBoundingClientRect(), P = s.plan, box = e => { const r = e.getBoundingClientRect(); return { l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top }; };
      const off = [], far = (a, b2, w) => { if (Math.abs(a - b2) > 1.2) off.push(`${n} Wechsel: ${w} ${a.toFixed(1)} statt ${b2.toFixed(1)}`); };
      for (const [k, q] of Object.entries(P.slots)) {
        const e = s.stage.querySelector(k === 'L' ? '.bslot[data-kind="libero"]' : `.bslot[data-kind="slot"][data-idx="${k}"]`), m = s.stage.querySelector('.pnum.p' + k); if (!e) { off.push(`${n} Wechsel: Karte ${k} fehlt`); continue; }
        const r = box(e); far((r.l + r.r) / 2, q.x, 'Karte ' + k + ' x'); far(r.t, q.y, 'Karte ' + k + ' y'); far(r.r - r.l, 165, 'Breite'); far(r.b - r.t, 235, 'Höhe'); if (m) { const v = box(m); far((v.l + v.r) / 2, q.x, 'Nummer ' + k + ' x'); far(v.t, q.y + 235, 'Nummer ' + k + ' y'); }
      }
      const heads = [...s.stage.querySelectorAll('.bdot')], pills = [...s.stage.querySelectorAll('.tsc-pill')];
      if (heads.length !== P.rows.length) off.push(`${n} Wechsel: ${heads.length} Köpfe`); heads.forEach((e, i) => { const r = box(e); far((r.t + r.b) / 2, P.rows[i].y, 'Kopf y'); far((r.l + r.r) / 2, 1191, 'Kopf x'); });
      if (pills.length !== n) off.push(`${n} Wechsel: ${pills.length} Schilder`);
      const T = HFH.ccApi().S.team, want = P.rows.map(r => 'R' + T.bench.find(x => x && x.id === r.id).R), have = heads.map(e => (e.querySelector('.tsc-r') || {}).textContent); if (String(want) !== String(have)) off.push(`${n} Wechsel: Resonanz der Bank ${have} statt ${want}`);
      // Memory: richtiges Bild und richtige Stufe, neben Position, Specialties, Seltenheit, Rating, Namen und „Libero rein“, auf der Bank neben Schild und Kopf (mit Resonanz)
      const hit = (a, b2) => a.l < b2.r - .5 && b2.l < a.r - .5 && a.t < b2.b - .5 && b2.t < a.b - .5, tiles = [...s.stage.querySelectorAll(':scope > .tsc-m')], lay = [...s.stage.querySelectorAll('.bslot')].map(box);
      const mem = (e, pl, where, near) => {
        const m = pl.memory; if (!e !== !m) { off.push(`${n} Wechsel: Memory ${where} ${m ? 'fehlt' : 'zu viel'}`); return; } if (!e) return;
        const src = (e.querySelector('img') || { getAttribute: () => '' }).getAttribute('src'), tier = e.querySelector('b').textContent, r = box(e), un = near.find(x => hit(r, x));
        if (!src.includes(`/${m.id}-`) || tier !== ['I', 'II', 'III', 'IV', 'V'][m.lv - 1]) off.push(`${n} Wechsel: Memory ${where} zeigt ${src} ${tier}`); if (un) off.push(`${n} Wechsel: Memory ${where} verdeckt etwas`); if (r.r > 1244 || r.b > P.H) off.push('Memory außerhalb');
      };
      for (const k of Object.keys(P.slots)) { const e = s.stage.querySelector(k === 'L' ? '.bslot[data-kind="libero"]' : `.bslot[data-kind="slot"][data-idx="${k}"]`); if (e) mem(e.querySelector('.tsc-m'), k === 'L' ? T0.libero : T0.slots[k], k, [...e.querySelectorAll('.posi, .specs img, .tl, .nm, .lv, .repf')].map(box)); }
      const strip = s.stage.querySelector('.bslot .repf'); if (strip && [...strip.parentElement.querySelectorAll('.specs img, .posi, .tl')].some(x => hit(box(strip), box(x)))) off.push(`${n} Wechsel: „Libero rein“ verdeckt etwas`);
      let ti = 0; P.rows.forEach((r, i) => { const pl = T0.bench.find(x => x && x.id === r.id), e = pl.memory ? tiles[ti++] : null, h = heads[i]; mem(e, pl, 'Bank ' + i, [h, h.querySelector('.tsc-r')].map(box).concat(pills.map(box), lay)); if (e && Math.abs((box(e).t + box(e).b) / 2 - r.y) > 1) off.push(`${n} Wechsel: Memory der Bank in der falschen Zeile`); }); if (ti !== tiles.length) off.push(`${n} Wechsel: ${tiles.length} Memories auf der Bank`);
      const cut = pills.flatMap(e => [...e.children].filter(x => x.scrollWidth > x.clientWidth || parseFloat(getComputedStyle(x).fontSize) < 10.5).map(x => x.textContent));
      const tl = [...s.stage.querySelectorAll('.bs-tr, .bs-wh, .ls-line')].map(box), r = Math.max(...tl.map(x => x.r)), bot = Math.max(...tl.map(x => x.b)), zoom = +getComputedStyle(s.stage.querySelector('.bs-tl')).zoom;
      out.push({ n, off, cut, r, bot, zoom, limit: P.slots[1].x - 82.5 + 4, svg: !!s.stage.querySelector('.tsc-arr'), empty: s.stage.querySelectorAll('.ls-btn, .bs-rot, .tshot-w, .memf, .sel').length }); s.root.remove();
    }
    const q = i => document.querySelector(`#court .bfield:not(.x) .bslot[data-kind="slot"][data-idx="${i}"]`).getBoundingClientRect(), k1 = q(1), k6 = q(6), k2 = q(2);
    return { out, page: [(k6.left - k1.left) / k1.width, (k2.top - k1.top) / k1.height], left: document.querySelectorAll('.tsc-root').length };
  });
  for (const [lang, phone] of [['en', false], ['de', true], ['fr', false]]) {
    const p = await open(lang, phone), m = await measure(p), who = `${lang}${phone ? ', Handy' : ', PC'}`, off = m.out.flatMap(x => x.off);
    ok(!off.length, `${who}: Karten, Nummern, Köpfe und Schilder stehen wie geplant, Resonanz an jedem Bankspieler, Memory mit Stufe bei jedem, der eine trägt, bei 0 bis 4 Wechseln${off.length ? ': ' + off.slice(0, 4).join('; ') : ''}`);
    ok(m.out.every(x => !x.cut.length), `${who}: alle Namen in den Schildern ganz zu lesen${m.out.flatMap(x => x.cut).join(', ')}`);
    ok(m.out.every(x => x.r <= x.limit && x.bot <= (x.n ? 240 : 250) && x.zoom >= .6 && x.svg === x.n > 0 && !x.empty) && !m.left, `${who}: Team-Rating, Rad und Specialties enden vor der ersten Karte (${m.out.map(x => x.r.toFixed(0) + '/' + x.limit.toFixed(0)).join(', ')}), keine Knöpfe im Bild`);
    if (!phone) ok(218 / 165 <= m.page[0] + .02 && 237 / 235 <= m.page[1] + .02, `${who}: Karten nicht weiter auseinander als auf der Seite (quer ${(218 / 165).toFixed(2)} zu ${m.page[0].toFixed(2)} Kartenbreiten, Reihen ${(237 / 235).toFixed(2)} zu ${m.page[1].toFixed(2)} Kartenhöhen)`);
    if (lang === 'en') {
      await p.evaluate(() => { withSubs(4); const s = window.ST = HFH_TEAMSHOT.stage({}); s.root.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;width:1244px'; }); await p.waitForTimeout(700);
      const clip = { x: 0, y: 0, width: 1244, height: await p.evaluate(() => Math.floor(ST.plan.H)) }, with4 = await p.screenshot({ clip });
      await p.evaluate(() => { ST.stage.querySelectorAll('.tsc-arr, .tsc-pill, .tsc-lk').forEach(x => { x.style.visibility = 'hidden'; }); }); const none = await p.screenshot({ clip });
      const d = await p.evaluate(async ([a, c]) => {
        const px = async s => { const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g; };
        const A = await px(a), C = await px(c), diff = (x, y, w, h) => { const u = A.getImageData(x, y, w, h).data, v = C.getImageData(x, y, w, h).data; const hit = []; for (let i = 0; i < u.length; i += 4) if (Math.abs(u[i] - v[i]) + Math.abs(u[i + 1] - v[i + 1]) + Math.abs(u[i + 2] - v[i + 2]) > 30) hit.push([i / 4 % w, Math.floor(i / 4 / w)]); return hit; };
        // Kartenform: von der Mitte aus gemessen oben 5 + 0,34 je px, unten 230 − 0,3 je px, 77 px zu jeder Seite
        const card = Object.values(ST.plan.slots).reduce((n, q) => n + diff(Math.round(q.x - 82), Math.round(q.y), 165, 235).filter(([x, y]) => { const o2 = Math.abs(x - 82); return o2 <= 76 && y >= Math.min(5 + o2 * .34, 15) + 1 && y <= 230 - o2 * .3 - 1; }).length, 0);
        const num = Object.entries(ST.plan.slots).filter(([k]) => k !== 'L').reduce((n, [, q]) => n + diff(Math.round(q.x - 11), Math.round(q.y + 235), 22, 22).length, 0), all = diff(0, 0, A.canvas.width, A.canvas.height).length; ST.root.remove(); return { card, num, all };
      }, [with4.toString('base64'), none.toString('base64')]);
      ok(d.card === 0 && d.num === 0 && d.all > 20000, `${who}: Pfeile und Schilder ändern kein Pixel an Karten (${d.card}) und Nummern (${d.num}), gezeichnet sind ${d.all.toLocaleString('de-DE')} Pixel`);
    }
    // 3: Score und Gegner
    const s = await p.evaluate(async () => {
      const a = HFH.ccApi(), S = a.S, de = document.documentElement.lang === 'de', num = t => parseFloat(t.replace(/\s/g, '').replace(de ? ',' : '§', '.')), res = {}, T = HFH_TEAMSHOT;
      const near = () => { const R = S.result, v = SHOT.score.map(num); return v.length === 3 && [R.avg, R.max, R.min].every((x, i) => Math.abs(v[i] - x / 1e6) < .06) && v[1] >= v[0] && v[0] >= v[2] && SHOT.head.includes(String(R.N)); };
      withSubs(3); const worn = Object.values(S.team.slots).concat(S.team.libero, S.team.bench).filter(x => x && x.memory).length, none = Object.fromEntries(T.parts.map(k => [k, false]));
      for (const [k, o] of [['alles', {}], ['Quick share', T.quick], ['nur Aufstellung', { ...none, court: true }]]) { S.result = null; S.resultKey = null; window.SHOT = null; window.MEMS = []; await T.build(o); res[k] = near(); if (o.court) res.mems = (res.mems || []).concat(MEMS.length === worn && MEMS.every(Boolean)); }
      // läuft beim Klick noch die Simulation der Aufstellung davor, gehört deren Ergebnis nicht ins Bild
      S.runs = 40; S.result = null; S.resultKey = null; a.runSim('auto'); const busy = S.running; withSubs(2); await T.build({}); res.busy = busy && near() && !a.isStale(); S.runs = 6; S.result = null;
      // ein Skript wechselt den Gegner, ohne die Seite neu zu zeichnen
      res.opp = []; for (const o of ['power', 'quick', 'block', 'receive']) { S.cc.oppSpecialty = o; await T.build({}); const n = o[0].toUpperCase() + o.slice(1); res.opp.push(S.result.meta.opp === o && SHOT.head.includes(n) && SHOT.spec[1] === n); }
      // unvollständig: kein Score, aber ein Bild ohne Fehler; ohne Score (Discord-Bilder) wird nicht simuliert
      const keep = S.team.slots[4]; S.team.slots[4] = null; a.renderAll(); S.result = null; await T.build({}); res.open = !SHOT.score.length && SHOT.head.length > 5; S.team.slots[4] = keep; a.renderAll(); S.result = null; S.resultKey = null; await T.build({ ...T.quick, score: false, noScore: true }); res.quiet = !S.result && !SHOT.head; res.worn = worn; return res;
    });
    ok(s.alles && s['Quick share'] && s['nur Aufstellung'], `${who}: Durchschnitt, höchster und niedrigster Score stimmen mit dem Ergebnis überein (alles ${s.alles}, Quick share ${s['Quick share']}, nur Aufstellung ${s['nur Aufstellung']})`);
    ok(s.worn > 8 && String(s.mems) === 'true,true', `${who}: die Bilder aller ${s.worn} Memories sind geladen, bevor das Spielfeld fotografiert wird`);
    ok(s.busy, `${who}: wird die Aufstellung während einer laufenden Simulation geändert, zeigt das Bild trotzdem den Score der neuen`);
    ok(s.opp.every(Boolean), `${who}: im Bild steht der Gegner der Simulation, auch nach einem Wechsel per Skript (${s.opp})`);
    ok(s.open && s.quiet, `${who}: unvollständiges Team ohne Fehler, ohne Score wird nicht gerechnet`);
    // 4: noch nicht erschienen, Potentials
    const z = await p.evaluate(async () => {
      const a = HFH.ccApi(), S = a.S, T = S.team, k = HFH_TEAMSHOT, o = { ...k.quick }, plan = HFH_REL.chars, reg = S.cc.region, gl = HFH.isGlobal, nm = id => HFH.shortName(HFH.DATA.charById[id].name), year = new Date().getFullYear() + 1, out = {}, m = T.slots[2], all = [...Object.values(T.slots), T.libero, ...T.bench].filter(Boolean), worn = all.map(q => q.memory); all.forEach(q => { q.memory = null; });   // die Memories hat Teil 1 gewürfelt
      const [A, B] = [T.slots[1].id, T.bench.find(Boolean).id], keep = plan.slice(), M = Object.values(HFH.DATA.memById).find(x => HFH.DATA.charById[x.id % 10000] && !all.some(q => q.id === x.id % 10000)), C = M.id % 10000;
      const put = (id, jp, glob) => { const i = plan.findIndex(c => c.id === id), c = { ...(plan[i] || { id }), jp, gl: glob }; if (i < 0) plan.push(c); else plan[i] = c; }, shot = async r => { S.cc.region = r; S.result = null; S.resultKey = null; a.renderAll(); await k.build(o); return SHOT.later; };
      out.heute = [await shot('gl'), all.some(q => !gl(q.id))]; out.gear = SHOT.head;
      put(A, year + '-01-08', null); put(B, '2025-01-01', null); put(C, year + '-02-05', year + '-06-03'); m.memory = { id: M.id, lv: 5 }; out.jp = await shot('jp'); HFH.isGlobal = id => ![A, C].includes(id) && gl(id); out.gl = await shot('gl'); await k.build({ ...o, score: false, noScore: true }); out.fest = SHOT.later; HFH.isGlobal = gl;
      plan.splice(0, plan.length, ...keep); all.forEach((q, i) => { q.memory = worn[i]; });
      const P1 = T.slots[1], pot = P1.pot, coach = T.coach; P1.pot = null; await shot(reg); out.eigen = [SHOT.head]; P1.pot = pot; T.coach = { ...coach, lv: 1 }; await shot(reg); out.eigen.push(SHOT.head); T.coach = coach; await shot(reg); out.wieder = SHOT.head; S.cc.region = reg; S.result = null; a.renderAll(); return { ...out, A: nm(A), C: nm(C), year };
    });
    const de = lang === 'de', day = (d, m) => new Date(z.year, m, d).toLocaleDateString(de ? 'de-DE' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' }), mem = de ? 'Memory' : 'memory', has = x => z.jp.includes(x);
    ok(z.heute[1] ? z.heute[0] : !z.heute[0], `${who}: ${z.heute[1] ? 'was es in Global noch nicht gibt, steht da' : 'gibt es alle Karten schon, steht nichts da'}`);
    ok(z.jp.startsWith(de ? 'Noch nicht in Japan:' : 'Not out yet in Japan:') && has(`${z.A} (${day(8, 0)})`) && has(`${z.C} (${mem}, ${day(5, 1)})`) && z.jp.split('(').length === 3, `${who}: „${z.jp}“`);
    ok(z.gl.startsWith(de ? 'Noch nicht in Global:' : 'Not out yet in Global:') && z.gl.includes(z.A) && !z.gl.includes(z.A + ' (') && z.gl.includes(`${z.C} (${mem}, ${day(3, 5)})`), `${who}: ohne Termin nur der Name („${z.gl}“)`); ok(!z.fest, `${who}: die festen Bilder für Discord nennen es nicht, sie bleiben auch nach dem Termin stehen`);
    ok(z.gear.includes(de ? 'durchschnittliche Potentials, durchschnittlicher Coach' : 'average potentials, average coach'), `${who}: „${z.gear}“`);
    ok(z.wieder.includes('Potentials') || z.wieder.includes('potentials'), `${who}: andere Wechsel ändern daran nichts`); ok(z.eigen.every(x => x.length > 5 && !/potentials/i.test(x)), `${who}: mit eigenen Potentials oder eigenem Coach steht es nicht mehr da („${z.eigen.join('“, „')}“)`);
    // 5: Kästen
    const g = await p.evaluate(async () => {
      const T = HFH_TEAMSHOT, all = ['spec', 'subs', 'libero', 'attack', 'serve', 'coach', 'cheer', 'bonds'], bad = []; let n = 0, four = null;
      for (let k = 0; k <= 4; k++) { withSubs(k); for (const set of [all, ['spec', 'subs', 'libero', 'attack'], ['subs', 'libero', 'coach'], ['spec', 'subs'], ['attack'], ['libero', 'attack'], ['spec', 'subs', 'libero', 'attack', 'coach', 'cheer'], ['serve', 'bonds'], ['subs', 'attack', 'bonds']]) {
        const o = { court: false, arrows: false, score: false }; all.forEach(x => { o[x] = set.includes(x); }); await T.build(o); n++; const s = SHOT, flat = s.cols.flat(), at = x => s.cols.findIndex(c => c.includes(x)), first = (x, y) => at(x) !== at(y) || flat.indexOf(x) < flat.indexOf(y);
        if (flat.length !== set.length || s.wide > 1280 || (s.ends.length === 2 && Math.abs(s.ends[0] - s.ends[1]) > 1)) bad.push(`${k} Wechsel, ${set}: ${JSON.stringify(s.cols)} ${s.ends.map(Math.round)}`);
        if (set.includes('spec') && set.includes('attack') && (at('spec') !== 0 || at('subs') !== 0 || at('attack') !== 1 || !first('spec', 'subs') || !first('libero', 'attack'))) bad.push(`${k} Wechsel, Reihenfolge ${JSON.stringify(s.cols)}`);
        if (k === 4 && set.length === 4) four = s.cols; } }
      return { bad, n, four };
    });
    ok(!g.bad.length, `${who}: ${g.n} Auswahlen, beide Spalten enden gleich, Specialty über Wechsel, Libero-Wechsel über Angriff${g.bad.length ? ': ' + g.bad.slice(0, 3).join(' | ') : ''}`);
    ok(JSON.stringify(g.four) === '[["spec","subs"],["libero","attack"]]', `${who}: mit vier Wechseln genau wie in der Skizze (${JSON.stringify(g.four)})`);
    ok(!p.errs.length, `${who}: keine Skriptfehler${p.errs.length ? ': ' + p.errs.slice(0, 3).join(' | ') : ''}`); await p.context().close();
  }
  // 7: 300 zufällige Wechsel-Listen, auch unmögliche und mehr als vier. Ein Match je Liste sagt, welche der Simulator wirklich macht
  {
    const p = await open('en', false), r = await p.evaluate(() => {
      const a = HFH.ccApi(), S = a.S, D = HFH.DATA, T = JSON.parse(JSON.stringify(S.team)), ids = () => [...Object.values(T.slots), T.libero, ...T.bench].filter(Boolean).map(x => x.id), li = Object.values(D.charById).filter(c => c.pos === 'Li' && !ids().includes(c.id)).slice(0, 2);
      let z = 7; const rnd = n => (z = (z * 48271) % 2147483647) % n; T.bench = T.bench.filter(Boolean).slice(0, 4).concat(li.map(c => ({ ...T.libero, id: c.id, memory: null }))); T.autoSwitch = false; T.serveSub = null;
      const all = ids(), bad = []; let n = 0, much = 0, none = 0;
      for (let i = 0; i < 300; i++) {
        T.liberoFor = ['MB', 'OP', 'off'][i % 3]; T.subs = Array.from({ length: 1 + rnd(7) }, () => ({ afterRally: 1 + rnd(3), out: all[rnd(all.length)], in: all[rnd(all.length)] }));
        if (i % 4 === 0) { const st = [1, 2, 3, 4, 5, 6].map(k => T.slots[k].id), be = T.bench.slice(0, 4).map(x => x.id); T.subs = T.subs.slice(0, 1).concat(be.map((x, k) => ({ afterRally: 1 + k % 3, out: st[(i + k) % 6], in: x })), { afterRally: 3, out: be[0], in: st[(i + 5) % 6] }); }
        T.subs = T.subs.filter(x => x.in !== x.out);
        const sim = new HFH.Sim(D, JSON.parse(JSON.stringify(T)), S.cc, 1000 + i, {}); sim.run(); if (sim.rally < 5) continue; n++;
        const txt = (r, o2, i2) => `${r}: ${i2} für ${o2}`, real = [...sim.subsDone].map(x => txt(x.afterRally, x.out, x.in)).sort(), P = HFH_TEAMSHOT.plan(T, true), ours = P.ev.map(e => txt(e.n, e.out, e.inn)).sort();
        much += T.subs.length > 4; none += real.length < T.subs.length; if (String(real) !== String(ours)) bad.push(`${JSON.stringify(T.subs.map(x => txt(x.afterRally, x.out, x.in)))}: Simulator ${JSON.stringify(real)}, Bild ${JSON.stringify(ours)}`);
      }
      return { n, much, none, bad: bad.length, eg: bad[0] };
    });
    ok(r.n > 250 && r.much > 60 && r.none > 100 && !r.bad, `Pfeile zeigen genau die Wechsel, die der Simulator macht (${r.n} Listen, ${r.much} mit mehr als vier, ${r.none} mit unmöglichen)${r.bad ? `: ${r.bad} falsch, z. B. ${r.eg}` : ''}`); await p.context().close();
  }
  // 6: mit der echten Bildfunktion, alle Memory-Bilder fehlen
  {
    const p = await open('en', false, /\/img\/2\d{5}-/), r = await p.evaluate(async () => {
      const T = HFH_TEAMSHOT, s = T.stage({}); await new Promise(k => setTimeout(k, 800)); const m = [...s.stage.querySelectorAll('.tsc-m')], leer = m.length > 8 && m.every(x => !x.querySelector('img') && x.querySelector('svg')); s.root.remove();
      delete window.htmlToImage; try { const q = await T.build({ ...Object.fromEntries(T.parts.map(k => [k, false])), court: true, arrows: true }); return { leer, kb: Math.round(q.blob.size / 1024) }; } catch (e) { return { leer, bad: String(e && e.message || e && e.type || e) }; }
    });
    ok(r.leer && r.kb > 200, `fehlen die Memory-Bilder, steht dort das Zeichen der Art, und das Team-Bild entsteht trotzdem (${r.kb ? r.kb + ' KB' : r.bad})`); await p.context().close();
  }
  await b.close(); server.close(); console.log(fail ? `${fail} FAIL` : 'alles in Ordnung'); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL ' + (e.stack || e)); process.exit(1); });
