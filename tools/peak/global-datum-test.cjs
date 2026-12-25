#!/usr/bin/env node
/* Neue Karten in Global zählen in Peak von selbst mit (24.12.2026). node tools/peak/global-datum-test.cjs [--root <Hub-Ordner>]   (braucht playwright, rund 25 s)
   Der Club Contest rückt den Global-Stand schon lange mit dem Release-Plan des Wikis vor, die Peak-Seite hielt ihn fest: Ab dem 6. Januar 2027 wäre Kita (Fireworks Festival) dort unter
   „Global“ weiter nicht wählbar gewesen, hätte „JP“ getragen und unter „Bald in Global“ noch als Nächster gestanden, und jedes Team mit ihm hätte mit den Japan-Werten gespielt.
   Die Seite steht dafür auf bestimmten Tagen (?gldate=…, dieselbe Prüfhilfe wie im Club Contest):
   - vorher, am Tag selbst vor und nach der Uhrzeit des Banners und danach: Auswahl, Tierliste, „JP“ im Inventar, „Bald in Global“ und der Server eines Matches
   - die Rechen-Worker von „Beste Potentials & Memories“ und Team Coach rechnen mit demselben Stand wie die Seite
   - ohne den Release-Plan des Wikis gelten die bekannten Termine, und kommt eine Karte vor ihrem Vordermann, zählt der noch nicht mit
   - ein Team ist immer das des Servers, für den es dort steht („Top Teams“, „Warum dieses Team?“, „Team zeigen“ in der Tierliste), egal wo der Schalter oben steht
   - ein Meta-Team, dessen Spieler (Start, Einwechslungen, Libero) und Coach inzwischen alle in Global sind, steht dort in der Liste, dieselbe Regel wie in tools/peak/global.cjs. Eine Karte auf
     der Bank, die es dort noch nicht gibt, fehlt nur unter „Global“. Das Team sagt, dass sein Wert noch aus Matches mit den Japan-Werten und der ganzen Bank stammt
   - „Bald in Global“ sagt „von heute“ nur, solange die Tausche in den drei besten Global-Teams von heute gemessen sind
   - die Werkzeuge in Node hängen nicht am Tag, an dem sie laufen */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), {HFH: N, M, ROOT, ok, ende} = require('./seite.cjs')();
const KITA = 5304, SUNA = 5305, TERU = 5306, KONOHA = 5506, KOMI = 5507, YAMA = 6102, STAND = N.GLOBAL_LAST;
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg'};
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, {'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
// was ein Worker aus den Quelltexten macht: keine Seite, die Spieldaten lädt er selbst
const worker = srcs => { const c = {console, importScripts() {}}; c.self = c; c.window = c; c.globalThis = c; vm.createContext(c); srcs.forEach(s => vm.runInContext(s, c)); return c.HFH; };
const feld = c => [...Object.values(c.team.slots).map(p => p.id), c.li, ...(c.team.subs || []).map(x => x.in)].filter(Boolean).map(Number), bank = c => (c.team.bench || []).filter(Boolean).map(p => +p.id);

(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done)); const b = await require('playwright').chromium.launch();
  // plan: diese Banner nach dem Daten-Stand statt der echten (false = die Datei fehlt). So bleibt die Prüfung dieselbe, wenn der echte Plan weitergeht
  // stand: der Daten-Stand (HFH.GLOBAL_LAST) ist schon bis zu dieser Karte weiter, und tools/peak/global.cjs hat danach alle Teams eingetragen, die damit gehen
  const seite = async (tag, {ls = {}, plan, stand, lang = 'de'} = {}) => {
    const c = await b.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block', locale: 'de-DE'}), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.setDefaultTimeout(20000);
    if (plan === false) await p.route('**/wiki/lib/release.js*', r => r.abort());
    else if (plan) await p.route('**/wiki/lib/release.js*', async r => r.fulfill({contentType: 'text/javascript', body: fs.readFileSync(path.join(ROOT, 'wiki/lib/release.js'), 'utf8') + `\n;(R => { const spaet = new Set(${JSON.stringify(N.SP_ORDER.slice(N.SP_ORDER.indexOf(STAND) + 1))}); R.gl = R.gl.filter(b => !(b.c || []).some(id => spaet.has(id))); for (const c of R.chars || []) if (spaet.has(c.id)) delete c.gl; R.gl.push(...${JSON.stringify(plan)}); })(HFH_REL);`}));
    if (stand) await p.route('**/peak/index.html*', async r => { const a = await r.fetch(), h = await a.text(), logik = '<script>/* Peak Challenge – page logic', alt = `HFH.GLOBAL_LAST = ${STAND};`; if (!h.includes(alt) || !h.includes(logik)) throw new Error('peak/index.html ist anders aufgebaut');
      await r.fulfill({response: a, body: h.replace(alt, `HFH.GLOBAL_LAST = ${stand};`).replace(logik, `<script>for (const c of [...PEAK_META.atk, ...PEAK_META.def]) { const da = id => !id || +id !== 2301 && HFH.SP_ORDER.indexOf(+id) <= HFH.SP_ORDER.indexOf(${stand}); if (!c.hist && [...Object.values(c.team.slots).map(p => p.id), c.li, ...(c.team.subs || []).map(x => x.in)].every(da)) { c.global = true; c.team.bench = (c.team.bench || []).filter(p => !p || da(p.id)); } }</script>${logik}`)}); });
    await c.addInitScript(ls => { try { for (const k in ls) localStorage.setItem(k, ls[k]); } catch (e) { /* leere Seite */ } }, {'hfh:lang': lang, 'peak.lang': JSON.stringify(lang), 'peak.runs': '20', ...ls});
    await p.goto(`http://127.0.0.1:${server.address().port}/peak/index.html?gldate=${tag}`, {waitUntil: 'load'});
    await p.waitForFunction(() => window.HFH && HFH.peakGearApi && document.querySelector('#view').children.length && !document.querySelector('#view .pk-laden')); return p;
  };
  const stand = p => p.evaluate(([k, s]) => [HFH.isGlobal(k), HFH.isGlobal(s), HFH.isGlobal(2301), HFH.GLOBAL_LAST], [KITA, SUNA]);
  const zeige = async (p, tab, pool) => { await p.evaluate(([tab, pool]) => { const A = HFH.peakGearApi; A.S.tab = tab; A.S.pool = pool; A.render(); }, [tab, pool]); await p.waitForFunction(() => !document.querySelector('#view .pk-laden')); };
  const kommend = p => p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = HFH.peakUp.html('de'); return [...d.querySelectorAll('.pk-up-list .pk-up-nm b')].map(x => x.textContent); });
  // „Warum dieses Team?“ unter „Top Teams“: das erste Angriffsteam aus Japan. Der Kasten im Fenster füllt sich beim Öffnen und misst dann, wer das Team trägt
  const warumJp = async (p, schalter) => { await zeige(p, 'meta', schalter); await p.click('#view .pk-upbtn'); await p.waitForSelector('#view .pk-up'); await zeige(p, 'match', schalter); await p.click('[data-prof="best"]'); await p.click('[data-bmode="atk"]'); await p.click('[data-bwhy^="japan:"]'); await p.click('#pmodal details.pk-why > summary');
    await p.waitForFunction(() => { const x = document.querySelector('#pmodal .pk-whyc span'); return x && /%/.test(x.textContent); }); const text = await p.textContent('#pmodal details.pk-why');
    // ein Gegner in so einem Fenster ist ein Knopf, wenn es seine Liste auf der Seite gibt: Er führt zu seiner Karte. Beim anderen Server steht er nur da, der gewählte Server bleibt
    const zahl = () => p.evaluate(() => [document.querySelectorAll('#pmodal .pk-muc').length, document.querySelectorAll('#pmodal [data-mujump]').length]), jp = await zahl(); await p.click('#pmodal .gw-x'); await p.waitForFunction(() => !document.querySelector('#pmodal').innerHTML);
    await p.click(`[data-bwhy^="${schalter}:"]`); await p.waitForSelector('#pmodal [data-mujump]');
    const ziel = await p.evaluate(() => { const b = document.querySelector('#pmodal [data-mujump]'), k = b.dataset.mujump; b.click(); const r = document.querySelector('#view .pk-row.pk-muflash'), S = HFH.peakGearApi.S; return [k, r && r.dataset.mukey, S.tab, S.pool]; });
    await p.waitForSelector('#view .pk-upbtn'); await p.waitForTimeout(500); ziel.push(await p.evaluate(() => { const r = document.querySelector('#view .pk-row.pk-muflash'), q = r && r.getBoundingClientRect(); return !!r && q.height > 0 && q.top >= 0 && q.top < innerHeight / 2; }));
    return [text, ziel, jp]; };
  // steht die Karte in der Auswahl für einen Feldplatz? null: es gibt sie nur gesperrt
  const wahl = async (p, id, pool) => { await zeige(p, 'match', pool); await p.click('#court [data-kind="slot"]'); await p.waitForSelector('#pmodal [data-pid]');
    const da = await p.evaluate(id => { const alle = document.querySelector('#pmodal [data-ppos="all"]'); if (alle) alle.click(); return !!document.querySelector(`#pmodal [data-pid="${id}"]`); }, id);
    await p.keyboard.press('Escape'); await p.evaluate(() => { const m = document.querySelector('#pmodal'); if (m.innerHTML) { HFH.peakGearApi.render(); m.innerHTML = ''; document.body.classList.remove('noscroll'); document.querySelector('#app').inert = false; } }); return da; };

  try {
    ok(STAND === 5303 && !N.isGlobal(KITA), `Werkzeuge in Node: bis ${STAND}, unabhängig vom Tag${STAND === 5303 ? '' : ' (der Daten-Stand im Kern ist weiter: Karten und Tage in diesem Test auf die nächste Karte stellen)'}`);
    for (const [tag, da, was, opt] of [['2026-12-24', false, 'heute'], ['2027-01-06T05:59Z', false, 'am 6. Januar, eine Minute vor dem Banner'], ['2027-01-06T06:01Z', true, 'am 6. Januar, eine Minute danach'],
      ['2027-01-10', true, 'ohne den Release-Plan des Wikis am 10. Januar', {plan: false}], ['2027-01-22', true, 'Terushima überholt Suna', {plan: [{s: '2027-01-20T06:00', c: [TERU]}]}]]) {
      const p = await seite(tag, opt), s = await stand(p), bis = opt && opt.plan ? TERU : da ? KITA : STAND; ok(s[0] === da && !s[1] && !s[2] && s[3] === bis, `${was}: Kita (Fireworks Festival) ${da ? 'ist' : 'ist noch nicht'} in Global (bis ${s[3]})`);
      const w = await p.evaluate(() => HFH.peakGear.workerSrc().srcs), H = worker(w); ok(JSON.stringify([H.isGlobal(KITA), H.isGlobal(SUNA), H.isGlobal(2301), H.GLOBAL_LAST]) === JSON.stringify(s), `${was}: der Rechen-Worker sieht es genauso (bis ${H.GLOBAL_LAST})`);
      if (bis === TERU) { const e = await kommend(p); ok(/RINTARO SUNA/.test(e[0]) && !e.some(x => /TERUSHIMA/.test(x)), `${was}: „Bald in Global“ beginnt weiter mit ${e[0]}, Terushima steht dort nicht mehr (${e.length} Karten)`);
        await zeige(p, 'meta', 'global'); await p.click('#view .pk-upbtn'); const z = await p.evaluate(ks => ks.map(k => { const punkt = () => [...document.querySelectorAll('.pk-tl-dot')].find(d => d.title === HFH_RAW.characters.find(c => c.id === k).name); punkt().click(); return [document.querySelector('.pk-tl-cur .pk-up-tag').textContent, punkt().classList.contains('fut'), [...document.querySelectorAll('.pk-tl [role="img"]')].filter(x => !x.closest('.pk-tl-strip, .pk-tl-cur')).map(x => x.getAttribute('aria-label') || x.title)]; }), [KITA, SUNA, TERU]);
        ok(z[0][0] === 'schon in Global' && !z[0][1] && z[1][0] === 'kommt als Nächstes' && z[1][1] && z[2][0] === 'Global ist hier' && !z[2][1] && z[2][2].length > 6 && !z[2][2].some(x => /SUNA \(Fire/i.test(x)), `${was}: im Zeitverlauf steht bei Kita „${z[0][0]}“, bei Suna „${z[1][0]}“, bei Terushima „${z[2][0]}“, ohne ein Team mit Suna`); }
      ok(!p.errs.length, `${was}: kein Fehler auf der Seite${p.errs.length ? ': ' + p.errs[0] : ''}`); await p.context().close();
    }
    // Kommt Komi (School Festival) vor Kuroo (School Flag), geht dessen bestes Abwehrteam erst ab Konoha (School Festival): Komi ist dann schon da
    { const p = await seite('2027-01-22', {plan: [{s: '2027-01-20T06:00', c: [KOMI]}]}), t = await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = HFH.peakUp.html('de'); return [...d.querySelectorAll('.pk-up-list .pk-up-c')].map(x => x.textContent.replace(/\s+/g, ' ')).find(x => /KUROO/.test(x)) || ''; }), ab = [...t.matchAll(/\(geht ab ([^)]*)\)/g)].map(m => m[1]);
      ok(ab.length && ab.every(x => /Konoha/.test(x)) && !p.errs.length, `Komi kommt vor Kuroo: Dessen beste Teams gehen ab ${ab.join(' und ab ')}`); await p.context().close(); }
    // Der Daten-Stand ist schon bei Komi, Kita und Konoha kommen in Global aber erst später: Wer Kita spielen lässt, steht bis dahin nur unter Japan, auch wenn das Team als Global-Team
    // gespeichert ist. Wer Konoha nur auf der Bank hat, geht in Global ohne ihn, in Japan mit ihm
    { const p = await seite('2027-01-10', {stand: KOMI, plan: [{s: '2027-01-06T06:00', c: [KOMI]}, {s: '2027-02-03T06:00', c: [KITA, KONOHA]}]}), s = await stand(p);
      const lies = async pool => { await zeige(p, 'meta', pool); return (await p.evaluate(() => [...PEAK_META.atk, ...PEAK_META.def].filter(c => !c.hist).map(c => ({global: c.global, jp: HFH.isJpTeam(c.team), li: c.li, team: c.team})))).map(c => ({...c, feld: feld(c), bank: bank(c)})); }, jp = await lies('japan'), gl = await lies('global');
      const kita = gl.filter(c => c.feld.includes(KITA)), mit = jp.map((c, i) => i).filter(i => jp[i].global && jp[i].bank.includes(KONOHA));
      ok(!s[0] && s[1] && s[3] === KOMI && kita.length && kita.every(c => c.global === false) && !p.errs.length, `Komi überholt Kita, und der Daten-Stand ist schon weiter: ${kita.length} Teams mit Kita stehen bis zu seinem Banner nur unter Japan`);
      ok(mit.length && mit.every(i => !gl[i].bank.includes(KONOHA) && !gl[i].jp), `… und ${mit.length} Global-Teams haben Konoha nur in Japan auf der Bank, in Global spielen sie ohne ihn und ohne Japan-Werte`); await p.context().close(); }
    const warum = [];   // beide Tage: Japan hat dieselben Teams, aber der Schalter steht einmal auf „Global“ und einmal auf „Japan“
    for (const [tag, da] of [['2026-12-24', false], ['2027-01-07', true]]) {
      const p = await seite(tag), t = `${tag}: `; ok(await wahl(p, KITA, 'global') === da, `${t}Auswahl unter „Global“ ${da ? 'mit' : 'ohne'} Kita`); ok(await wahl(p, KITA, 'japan') && !await wahl(p, SUNA, 'global'), `${t}unter „Japan“ gibt es ihn, und Suna fehlt in Global weiter`);
      // ein Global-Team mit Kita statt seines ersten Angreifers: auf welchem Server spielt es?
      const srv = await p.evaluate(id => { const M = HFH.peakGearApi.META, T = JSON.parse(JSON.stringify(M.atk.find(c => c.global && !c.hist).team)), k = Object.keys(T.slots)[0]; T.slots[k] = Object.assign({}, T.slots[k], {id}); return HFH.PVP.region(null, T, M.def.find(c => c.global && !c.hist).team); }, KITA);
      ok(srv === (da ? 'gl' : 'jp'), `${t}ein Match mit ihm und sonst nur Global-Karten spielt auf dem Server ${srv}`);
      await zeige(p, 'tier', 'global'); const tier = await p.evaluate(id => { const n = HFH.DATA.charById[id].name, li = [...document.querySelectorAll('#view .tl-why li')].find(x => x.querySelector('b').textContent === n); return li && li.textContent; }, KITA);
      ok(!!tier && /nur Japan/.test(tier) === !da, `${t}Tierliste: ${tier}`);
      await zeige(p, 'inv', 'japan'); await p.waitForSelector(`[data-aic="${KITA}"]`); ok(await p.evaluate(id => !!document.querySelector(`[data-aic="${id}"] .jp`), KITA) === !da, `${t}Inventar: Kita ${da ? 'ohne' : 'mit'} „JP“`);
      const erste = await kommend(p);
      ok(new RegExp(da ? '^SUNA|^RINTARO SUNA' : 'KITA').test(erste[0] || ''), `${t}„Bald in Global“ beginnt mit ${erste[0]} (${erste.length} Karten)`); ok(da !== erste.some(x => /KITA/.test(x)), `${t}Kita steht dort ${da ? 'nicht mehr' : 'noch'}`);
      warum.push(await warumJp(p, da ? 'japan' : 'global')); ok(!p.errs.length, `${t}kein Fehler auf der Seite${p.errs.length ? ': ' + p.errs[0] : ''}`); await p.context().close();
    }
    const [wg, wj] = warum, kurz = x => (/(?:Wer trägt das Team|Who carries the team)\s*(.*?)\)/.exec(x) || ['', x.slice(0, 200)])[1];
    ok(wg[0] === wj[0], `„Warum dieses Team?“ für Japan sagt mit beiden Schaltern dasselbe: ${kurz(wg[0])}${wg[0] === wj[0] ? '' : ') / ' + kurz(wj[0])})`);
    ok([wg, wj].every(([, z], i) => z[0] === z[1] && z[2] === 'meta' && z[3] === ['global', 'japan'][i] && z[4]), `ein Gegner in diesem Fenster führt zu seiner Karte in der Liste, auch wenn dort zuletzt „Bald in Global“ offen war (${wg[1]} und ${wj[1]})`);
    ok(wg[2][0] > 0 && wg[2][1] === 0 && wj[2][1] > 0, `bei einem Team des anderen Servers stehen die Gegner nur da, der gewählte Server bleibt (${wg[2]} und ${wj[2]})`);
    // Der Plan geht weiter, jede Woche eine Karte in der Reihenfolge der SP-Karten: Welche Meta-Teams gehen dann in Global?
    const O = N.SP_ORDER, tag = id => new Date(Date.parse('2027-01-13T06:00Z') + (O.indexOf(id) - O.indexOf(SUNA)) * 7 * 864e5).toISOString().slice(0, 16), plan = O.slice(O.indexOf(SUNA)).map(id => ({s: tag(id), c: [id]}));
    for (const [lang, bis] of [['de', KOMI], ['en', YAMA]]) {
      const frei = id => { const i = O.indexOf(id); return i < 0 ? !N.GL_MISSING[id] : i <= O.indexOf(bis); }, coach = c => !N.GL_MISSING_COACH[c.coach], wo = s => M[s].map((c, i) => i).filter(i => !M[s][i].hist && M[s][i].team && M[s][i].team.slots);
      const neu = s => wo(s).filter(i => { const c = M[s][i]; return !c.global && feld(c).every(frei) && coach(c); }), soll = s => wo(s).filter(i => M[s][i].global || neu(s).includes(i)), t = `${lang}, bis ${N.DATA.charById[bis].name}: `;
      const p = await seite(new Date(Date.parse(tag(bis) + 'Z') + 864e5).toISOString().slice(0, 10), {plan, lang}), ist = await p.evaluate(() => Object.fromEntries(['atk', 'def'].map(s => [s, PEAK_META[s].map((c, i) => c.global && !c.hist ? i : -1).filter(i => i >= 0)])));
      ok(neu('atk').length > 0 && neu('def').length > 0 && JSON.stringify(ist) === JSON.stringify({atk: soll('atk'), def: soll('def')}), `${t}unter „Global“ zählen ${ist.atk.length} Angriffsteams (${neu('atk').length} neue) und ${ist.def.length} Verteidigungen (${neu('def').length} neue)`);
      // je Reihe: ihr Team, ob sie sagt, woher ihr Wert kommt, und welche Karten sie dabei nennt. nurBank: was in Global noch fehlt, aber nur auf der Bank sitzt
      const satz = {de: /Neu in Global möglich\. Der Wert stammt noch aus Matches mit den Japan-Werten\.(?: Auf der Bank saß dort auch (.*?), in Global noch nicht erschienen\.)?/, en: /Newly possible in Global\. The value still comes from matches with the Japanese values\.(?: (.*?) was on the bench there too, not out in Global yet\.)?/}[lang];
      const zeilen = async pool => { await zeige(p, 'meta', pool); return (await p.evaluate(() => [...document.querySelectorAll('.pk-two .pk-row')].map(r => [r.dataset.mukey, r.textContent]))).map(([k, text]) => { const m = satz.exec(text); return [k, !!m, m && m[1] || '']; }); };
      const gl = await zeilen('global'), jp = await zeilen('japan'), sollK = [...neu('atk').map(i => 'a' + i), ...neu('def').map(i => 'd' + i)], team = k => M[k[0] === 'a' ? 'atk' : 'def'][+k.slice(1)], nurBank = c => bank(c).filter(x => !frei(x)).map(x => N.shortName(N.DATA.charById[x].name)).join(', ');
      ok(gl.filter(x => x[1]).every(x => x[2] === nurBank(team(x[0]))) && (bis !== KOMI || gl.some(x => x[2])), `${t}und nennen, wer nur in Japan auf der Bank saß (${[...new Set(gl.map(x => x[2]).filter(Boolean))].join('; ') || 'niemand'})`);
      const baenke = pool => p.evaluate(([pool, ks]) => { HFH.peakGearApi.S.pool = pool; return ks.map(k => PEAK_META[k[0] === 'a' ? 'atk' : 'def'][+k.slice(1)].team).map(T => [(T.bench || []).filter(Boolean).map(q => +q.id), HFH.isJpTeam(T)]); }, [pool, sollK]), bg = await baenke('global'), bj = await baenke('japan');
      ok(sollK.every((k, i) => JSON.stringify(bg[i][0]) === JSON.stringify(bank(team(k)).filter(frei)) && !bg[i][1] && JSON.stringify(bj[i][0]) === JSON.stringify(bank(team(k)))), `${t}unter „Global“ stehen alle ${sollK.length} neuen Teams ohne die fehlenden Karten da, unter „Japan“ mit ganzer Bank`);
      // Ein Team des anderen Servers als der Schalter oben (nur bis Komi, dann fehlt den Japan-Teams auf der Bank noch Yamaguchi): „Top Teams“ und „Team zeigen“ in der Tierliste hängen
      // am Server, der dort steht. Beides zweimal auf je einer frischen Seite, der Schalter einmal auf „Global“ und einmal auf „Japan“
      if (bis === KOMI) {
        const andere = async schalter => {
          const q = await seite(new Date(Date.parse(tag(bis) + 'Z') + 864e5).toISOString().slice(0, 10), {plan, lang}); await zeige(q, 'match', schalter); await q.click('[data-prof="best"]');
          const top = await q.evaluate(() => { const S = HFH.peakGearApi.S, out = [], ids = l => (l || []).filter(Boolean).map(x => +x.id); for (const m of ['atk', 'def']) { document.querySelector(`[data-bmode="${m}"]`).click();
            for (const k of [...document.querySelectorAll('[data-best]:not([disabled])')].map(x => x.dataset.best)) { document.querySelector(`[data-best="${k}"]`).click(); const T = m === 'atk' ? S.mine : S.opp; out.push([m, k, ids(Object.values(T.slots)), ids(T.bench)]); } } return out; });
          await zeige(q, 'tier', schalter); const liste = await q.evaluate(() => { const P = HFH.PEAK_TIER, x = P.list.find(e => e.d && e.d.pool === 'jp' && document.querySelector(`[data-tlc="${e.id}"]`)); document.querySelector(`[data-tlc="${x.id}"]`).click(); document.querySelector(`[data-tlteam="def"][data-tlid="${x.id}"]`).click();
            return [P.teams.jp.def[x.d.rank - 1], x.d.occ, [...document.querySelectorAll('#pmodal .lu-bench .lu-p')].map(y => y.title)]; });
          const errs = q.errs; await q.context().close(); return {top, liste, errs};
        };
        const [g, j] = [await andere('global'), await andere('japan')], jpBank = g.top.filter(x => x[1].startsWith('japan') && x[3].some(y => !frei(y)));
        ok(JSON.stringify(g.top) === JSON.stringify(j.top) && jpBank.length > 0 && g.top.filter(x => x[1].startsWith('global')).every(x => [...x[2], ...x[3]].every(frei)),
          `${t}„Top Teams“: jeder Reiter lädt das Team seines Servers, egal wo der Schalter steht (${g.top.length} Reiter, ${jpBank.length} Japan-Teams mit einer Karte auf der Bank, die in Global fehlt; unterschiedlich: ${g.top.filter((x, i) => JSON.stringify(x) !== JSON.stringify(j.top[i])).map(x => x[0] + ' ' + x[1]).join(', ') || 'keiner'})`);
        const roh = M.def[g.liste[0]], ein = (roh.team.subs || []).map(x => +x.in), soll = bank(roh).filter(x => !ein.includes(x) && x !== g.liste[1]).map(x => N.DATA.charById[x].name);
        ok(bank(roh).some(x => !frei(x)) && soll.every(n => g.liste[2].includes(n)) && JSON.stringify(g.liste) === JSON.stringify(j.liste), `${t}Tierliste, „Team zeigen“: Die Japan-Verteidigung ${g.liste[0]} hat unter „Global“ dieselbe Bank wie unter „Japan“ (${g.liste[2].length} und ${j.liste[2].length} Karten, erwartet mindestens ${soll.length})`);
        ok(!g.errs.length && !j.errs.length, `${t}dabei kein Fehler auf der Seite${[...g.errs, ...j.errs][0] || ''}`);
      }
      ok((bis !== YAMA || gl.some(x => x[1])) && gl.every(x => x[1] === sollK.includes(x[0])) && !jp.some(x => x[1]), `${t}genau die neuen Teams sagen unter „Global“, woher ihr Wert kommt (${gl.filter(x => x[1]).map(x => x[0]).join(', ') || 'unter den gezeigten ist keines'}), unter „Japan“ steht nichts`);
      // „Neue Teams für Global“: die 8 besten Japan-Teams je Seite, die noch nicht gehen, jedes mit der letzten Karte, die fehlt
      const cell = {}; for (const r of M.res) cell[r[0] + ':' + r[1]] = r[2]; const A = wo('atk'), V = wo('def'), sig = c => Object.values(c.end).map(Number).sort((x, y) => x - y).join() + '|' + (c.liOrig || c.li) + '|' + (c.subs || 0);
      const uniq = l => { const da = new Set(); return l.filter(c => !da.has(sig(c)) && da.add(sig(c))); }, top = [...uniq(A.map(i => [M.atk[i], V.reduce((x, j) => x + cell[i + ':' + j], 0)]).sort((x, y) => y[1] - x[1]).map(x => x[0])).slice(0, 8), ...uniq(V.map(j => [M.def[j], A.reduce((x, i) => x + cell[i + ':' + j], 0)]).sort((x, y) => x[1] - y[1]).map(x => x[0])).slice(0, 8)];
      const fehlt = c => feld(c).filter(x => !frei(x)).sort((x, y) => O.indexOf(y) - O.indexOf(x))[0], offen = top.filter(c => !c.global && fehlt(c) && O.includes(fehlt(c)) && coach(c));
      const da = await p.evaluate(lang => { const d = document.createElement('div'); d.innerHTML = HFH.peakUp.html(lang); return {ab: [...d.querySelectorAll('.pk-up-from > b')].map(x => x.textContent), text: d.textContent}; }, lang);
      ok(JSON.stringify(da.ab.slice().sort()) === JSON.stringify(offen.map(c => N.shortName(N.DATA.charById[fehlt(c)].name)).sort()), `${t}„Neue Teams für Global“ nennt für ${da.ab.length} Teams die letzte fehlende Karte (${da.ab.join(', ')})`);
      ok(/von diesem Tag|of that day/.test(da.text) && !/von heute|today's/.test(da.text), `${t}die Tausche sind nicht in den besten Teams von heute gemessen, und die Seite sagt das`);
      ok(!p.errs.length, `${lang}: kein Fehler auf der Seite${p.errs.length ? ': ' + p.errs[0] : ''}`); await p.context().close();
    }
  } finally { await b.close(); server.close(); }
  ende();
})().catch(e => { console.error(e); process.exit(2); });
