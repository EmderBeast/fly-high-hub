#!/usr/bin/env node
/* „Für dich“, „Banner-Wert“ und „Worauf sparen?“ zeigen für dasselbe Konto dieselben Zahlen (23.12.2026). node tools/me/seiten-gleich-test.cjs
   Anlass: Der Plan kannte Karten, die ein Team aus Japan vollständig machen, die Übersicht nicht: dort stand „keine Karte hilft dir“, im Plan +78 %.
   Und die Zeile „Worauf sparen?“ auf der Übersicht nannte für Peak ein Mittel, in dem ein fehlendes Team als 0 % zählte („+30“ statt „erstes Team“). */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('UEBERSPRUNGEN: Playwright fehlt'); process.exit(0); }
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), S = require(path.join(ROOT, 'me', 'sparen.js'));
const w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'me', 'data.js'), 'utf8'), w); const D = w.HFHME;
// Stichtag aus den Daten, damit immer Banner anstehen (siehe jp-skala-test.cjs)
const NOW = new Date(Math.max(...D.rel.gl.filter(b => b[2] === 'SP').map(b => Date.parse(b[0] + 'Z'))) - 14 * 864e5);
let bad = 0, plaene = 0, raete = 0, funde = 0, vergleiche = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok     ' : 'FEHLER ') + t); };
const cc = r => [...new Set([...r[5], ...r[6], r[7]].filter(Boolean))], pk = t => [...new Set([...t.s, ...(t.e || []), ...(t.bench || []), t.li].filter(Boolean))];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };

// Konten, denen zu einem Team genau eine Karte fehlt, deren Banner feststeht: Sie steht im Plan und auf „Banner-Wert“
const bald = new Set(S.upcoming(D, 'gl', NOW).filter(c => !c.est).map(c => c.id)), ohne = (ids, team) => { const weg = team.find(id => bald.has(id)); return [...ids, ...team].filter(id => id !== weg); };
const GL = D.cc.gl.filter(x => x[1] !== 'L'), schwach = GL[Math.floor(GL.length * 0.6)], KONTEN = [], best = (a, wert) => a.sort((x, y) => wert(y) - wert(x))[0];
const J = best(D.cc.jp.filter(x => x[1] !== 'L' && x[5].some(id => bald.has(id))), x => x[2]); if (J) KONTEN.push(['eine Karte fehlt zu einem Team aus Japan', ohne(cc(schwach), J[5].concat(cc(J)))]);
// Für jeden Platz ist ein Ersatz gemessen. Ohne Team steht eine Seite darum nur noch da, wenn auf einem Platz wirklich niemand spielen kann: Hier hat das Konto nur ein Abwehr-Team, und
// eine Karte, deren Banner feststeht, macht den Angriff erst möglich
const halb = D.peak.def.filter(t => t.g === 1).flatMap(t => [pk(t), t.s.concat(t.li)]).map(ids => ids.filter(id => !bald.has(id)))
  .find(O => { const u = S.overview(D, 'gl', new Set(O), NOW); return u.def.best && !u.atk.best && u.atk.gains.some(x => bald.has(x.id)); });
if (halb) KONTEN.push(['Abwehr da, für den Angriff fehlt noch jedes Team', halb]);
const da = new Map(D.rel.chars.map(x => [x[0], x[1]])), T0 = NOW.toISOString(); KONTEN.push(['alle Karten, die es in Global gibt', Object.keys(D.cards).map(Number).filter(id => !da.has(id) || da.get(id) && da.get(id) <= T0)]);
KONTEN.push(['nur ein Team aus Global', cc(GL[0])], ['noch kein Team', cc(GL[0]).slice(0, 4)]);

const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const pz = v => { const r = Math.abs(v) >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100; return r; };
(async () => {
  await new Promise(f => srv.listen(0, '127.0.0.1', f)); const base = 'http://127.0.0.1:' + srv.address().port, b = await chromium.launch();
  try {
    await Promise.all(KONTEN.map(async ([was, O]) => {
      const c = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
      await p.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.abort()); await p.clock.setFixedTime(NOW); await p.goto(base + '/legal/');
      await p.evaluate(o => { localStorage.setItem('hfh:lang', 'en'); localStorage.setItem('hfh:own', JSON.stringify({ chars: o })); localStorage.setItem('hfh:konto:res', JSON.stringify({ t: Date.now(), res: { diamonds: 300000, spTickets: 0, pity: 0 } })); }, O);
      const seite = async h => { await p.goto(base + '/me/index.html#' + h); await p.waitForFunction(h => { const e = document.querySelector('#pg-' + h); return e && e.innerText.length > 300; }, h); return p.evaluate(h => { const e = document.querySelector('#pg-' + h); return { text: e.innerText.replace(/\s+/g, ' '), plan: e._save ? JSON.parse(JSON.stringify(e._save)) : null, ov: e._plan ? JSON.parse(JSON.stringify(e._plan)) : null,
        meta: [...e.querySelectorAll('.box')].map(x => x.innerText.replace(/\s+/g, ' ')).map(x => [x.match(/([\d.]+)% (?:holds|wins)/), x.match(/best meta team: ([\d.]+)%/)]).filter(x => x[0] && x[1]).map(x => [+x[0][1], +x[1][1]]),
        rat: [...e.querySelectorAll('.ban')].map(x => ({ karten: [...x.querySelectorAll('.li')].map(y => [y.querySelector('.t b').lastChild.textContent.trim(), /^owned/.test(y.querySelector('.v').innerText)]), art: (x.querySelector('.rat') || {}).className || '', t: (x.querySelector('.rat') || {}).innerText || '' })),
        karten: [...e.querySelectorAll('.ban .li')].map(x => ({ name: x.querySelector('.t b').lastChild.textContent.trim(), v: x.querySelector('.v').innerText.replace(/\s+/g, ' '), t: x.querySelector('.t small').innerText })) }; }, h); };
      const plan = await seite('save'), ich = await seite('for-you'), ban = await seite('banners'), R = plan.plan, mies = [], zahl = s => (s.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
      if (Math.abs(ich.ov.base - R.cc.now.v) > 0.001) mies.push(`heute ${ich.ov.base} und ${R.cc.now.v}`);
      let n = 0;
      for (const k of ban.karten) { const x = R.cands.find(y => D.cards[y.id][0] === k.name); if (!x) continue; n++;
        const soll = x.cc >= 1 ? pz(R.cc.now.v > 0 ? x.cc : x.ccRow.v) : 0, ist = /measured yet/.test(k.v) ? 0 : zahl(k.v)[0] || 0; if (Math.abs(soll - ist) > 0.051) mies.push(`${k.name}: Banner-Wert ${k.v}, Plan ${soll}`);
        for (const [s, lab, d, row] of [['def', 'defense', x.pDef, x.pDefRow], ['atk', 'attack', x.pAtk, x.pAtkRow]]) { const m = k.t.match(new RegExp('Peak ' + lab + ' \\+?([\\d.]+)%( \\(first team)?')), will = d >= 1 ? pz(R.peak.now[s].v > 0 ? d : row.sc) : 0; if (Math.abs((m ? +m[1] : 0) - will) > 0.051 || m && !!m[2] !== !(R.peak.now[s].v > 0)) mies.push(`${k.name}: ${lab} ${m && m[0]}, Plan ${will}`); } }
      // „Warten oder ziehen?“ an jedem Banner sagt dasselbe wie der Plan. Danach: Eine Karte, mit der die Teamsuche ein stärkeres Team fand, ist nie „Warten“
      const imPlan = new Map([['CC', R.cc.plan], ['Peak', R.peak.plan]].flatMap(([t, q]) => q.pick.map(id => [D.cards[id][0] + '|' + t, 1]))), leer = [];
      for (const q of ban.rat) { const neu = q.karten.filter(k => !k[1]).map(k => k[0]), geplant = neu.filter(k => imPlan.has(k + '|CC') || imPlan.has(k + '|Peak')), auswahl = q.karten.length > 5; if (auswahl) continue; if (q.t) raete++;
        if (!neu.length ? !/already own/.test(q.t) : geplant.length ? !(/ ja$/.test(q.art) && geplant.every(k => q.t.includes(k)) && ['CC', 'Peak'].every(t => geplant.some(k => imPlan.has(k + '|' + t)) === new RegExp('for [^.]*' + t).test(q.t.split('.').slice(0, 2).join('.')))) : q.t && !/^Wait\./.test(q.t)) mies.push(`Rat „${q.t}“ für ${neu.join(', ')}, im Plan: ${geplant.join(', ')}`); else if (neu.length && !geplant.length && q.t) leer.push(neu[0]); }
      // „Mehr bringt dir Y (CC …)“ steht nur da, wo Y oder der ganze Plan auf derselben Seite mehr bringt als die Karten dieses Banners
      const wert = { CC: x => x.cc, Peak: x => (x.pDef + x.pAtk) / 2 }, von = n => R.cands.find(x => D.cards[x.id][0] === n);
      for (const q of ban.rat) { const m = /You gain more from (.*?)\. ?(?:For|See|$)/.exec(q.t.replace(/\s+/g, ' ')); if (!m) continue; vergleiche++;
        for (const [, name, t] of m[1].matchAll(/(?:^| and )(.*?) \((CC and Peak|CC|Peak),/g)) for (const T of t.split(' and ')) { const x = Math.max(0, ...q.karten.filter(k => !k[1]).map(k => von(k[0])).filter(Boolean).map(wert[T])), P = T === 'CC' ? R.cc.plan : R.peak.plan;
          if (!von(name) || !imPlan.has(name + '|' + T) || Math.max(wert[T](von(name)), P.d) <= x) mies.push(`„${m[1]}“: ${name} bringt in ${T} nicht mehr als ${q.karten.map(k => k[0]).join(', ')} (${x})`); } }
      // Die Teamsuche zählt nur mit denselben Karten und nur über dem Messfehler
      if (leer.length) { const id = +Object.keys(D.cards).find(i => D.cards[i][0] === leer[0]), ver = (/HFH\.VERSION = '([\d.]+)'/.exec(fs.readFileSync(path.join(ROOT, 'sim/core/src/changelog.js'), 'utf8')) || [])[1];
        const marke = await p.evaluate(async () => { const G = HFHMeFinder.gewinn; let a; HFHMeFinder.gewinn = (...x) => { a = x; return G(...x); }; location.hash = 'save'; await new Promise(f => setTimeout(f, 300)); location.hash = 'banners'; for (let i = 0; i < 50 && !a; i++) await new Promise(f => setTimeout(f, 100)); return a && HFHMeFinder.stempel(a[2], a[3], a[3].size ? 'konto' : 'kopie'); });
        for (const [m, g, soll] of [[marke, .02, true], ['anders', .02, false], [marke, .3, false]]) {
          await p.evaluate(([id, ver, marke, g]) => localStorage.setItem('hfhme:finder', JSON.stringify({ v: 1, gl: { p: { sig: 'x', ver, neuK: { marke, L: [{ id, d: .254, g }] } } } })), [id, ver, m, g]); await p.goto(base + '/legal/');
          const q = (await seite('banners')).rat.find(q => q.karten.length <= 5 && q.karten.some(k => k[0] === leer[0])); funde++; if (soll !== (/^Can be worth it/.test(q.t) && q.t.includes(`${leer[0]} (CC: +25 %)`))) mies.push(`Fund der Teamsuche (${soll ? 'gilt' : m === marke ? 'im Messfehler' : 'andere Karten'}): „${q.t}“`); } }
      // die eine Zeile auf der Übersicht
      const zeile = (ich.text.match(/What to save for\? CC: (.*?) · Peak: (.*?) Full plan/) || []).slice(1);
      if (zeile.length !== 2) mies.push('die Zeile „What to save for?“ fehlt');
      else {
        const [zc, zp] = zeile, pc = R.cc.plan, pp = R.peak.plan; if (pc.pick.length || pp.pick.length) plaene++;
        if (pc.pick.length && !zahl(zc.replace(/^[^(]*/, '')).some(v => Math.abs(v - pz(R.cc.now.v > 0 ? pc.d : pc.v)) < 0.051)) mies.push(`CC ${zc}`);
        if (!pc.pick.length && zc !== 'save') mies.push(`CC ${zc}`);
        for (const [s, lab] of [['def', 'defense'], ['atk', 'attack']]) { const d = pp[s] - R.peak.now[s].v; if (!pp.pick.length || d < 0.05) { if (zp.includes(lab)) mies.push(`Peak ${zp}`); continue; }
          const m = zp.match(new RegExp(lab + '(?:: first team,)? \\+?([\\d.]+)')), neu = !(R.peak.now[s].v > 0); if (!m || Math.abs(+m[1] - pz(neu ? pp[s] : d)) > 0.051 || neu !== /first team/.test(m[0])) mies.push(`Peak ${lab}: „${zp}“, Plan ${pp[s]} statt ${R.peak.now[s].v}`); }
      }
      // „bestes Team der Meta“ steht nur dort, wo es stärker ist als das eigene
      for (const [eig, top] of ich.meta) if (!(top > eig)) mies.push(`bestes Meta-Team ${top} %, das eigene hat ${eig} %`);
      if (/undefined|NaN|null/.test(ich.text + ban.text)) mies.push('undefined auf der Seite');
      ok(!mies.length && !errs.length && n > 0, `${was}: ${n} Banner-Karten und die Zeile „${zeile.join(' · ').slice(0, 110)}“ wie im Plan ${mies.slice(0, 4).join(' | ')}${errs.slice(0, 2).join(' | ')}`); await c.close();
    }));
    ok(KONTEN.length === 5 && plaene >= 2, `alle fünf Konten ließen sich aus den Daten bauen (${KONTEN.length}), ${plaene} davon mit einem Plan`);
    ok(raete > 10 && funde > 0 && vergleiche > 0, `„Warten oder ziehen?“ stimmt an ${raete} Bannern mit dem Plan überein, ${vergleiche}-mal stimmt „Mehr bringt dir …“, ${funde} Fälle mit einem Fund der Teamsuche`);
  } finally { await b.close(); srv.close(); }
  console.log(bad ? `\n${bad} Fehler` : '\nAlles ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
