#!/usr/bin/env node
// Team-Bild für den Club Contest aus der Kommandozeile (24.12.2026): ein Team hinein, ein PNG heraus, immer in derselben Fassung. Gezeichnet
// wird es von cc/teamshot.js, also genau so, wie „Team herunterladen“ auf der Seite es macht: Feld wie auf der Seite, Wechsel-Pfeile außen
// herum, Resonanz und Memory bei jedem Spieler, Durchschnitt, höchster und niedrigster Score, dazu alles, was es in der Region noch nicht gibt.
//
//   node tools/cc/teambild.cjs --team team.json --boss receive --region jp --titel "CC Receive boss · Yamaguchi (Halloween)" --aus bild.png
//   node tools/cc/teambild.cjs --best b_g_r --sprache de --aus receive-global.png
//
//   --team <datei>     das Team als JSON: der Text aus „Speichern“ im CC-Sim ({name, team, cc}), {"team": …} oder das Team selbst
//     --pfad a.b.c     nimmt aus der Datei nur dieses Stück (zum Beispiel receive.heute.team)
//   --best <reiter>    statt --team eines der acht fertigen Teams: b_g_r, b_g_p, b_g_q, b_g_b (Global) oder b_jp_r … b_jp_b (Japan)
//     --potentials perfekt|normal   womit sie rechnen (Standard perfekt, wie die Zahlen in Discord und in den Videos). Die Seite selbst startet mit normal. Es steht im Bild
//   --boss <art>       Specialty des Gegners: receive, power, quick, block oder none (keine). Fehlt sie, gilt die aus der Datei
//   --region gl|jp     mit den Werten welches Servers gerechnet wird. glf = das künftige Global. Fehlt sie, gilt die aus der Datei
//   --matches <n>      wie viele Matches simuliert werden, 10 bis 3000 wie auf der Seite (Standard 600). Höchster und niedrigster Score hängen davon ab: vergleichbar sind nur Bilder mit gleich vielen
//   --titel "…"        Überschrift (Standard: der Name aus der Datei)          --sprache de|en   (Standard en)
//   --aus <datei.png>  Ziel (Standard team.png im aktuellen Ordner)
//   --mit coach,cheer  weitere Kästen: coach, cheer, bonds, serve. Ohne den Schalter sieht jedes Bild gleich aus, bitte nur auf Wunsch
//   --hub <ordner>     ein anderer Hub-Ordner oder die Adresse einer Seite (Standard: dieses Repo). Liegt eine teamshot.js neben diesem Skript, gilt sie statt der des Hubs
//
// Das Team spielt wie unter „Beste Teams“: Level, Skills, Potentials, Memories und Coach aus der Datei, alle Cheers und Sammlungs-Bonds voll.
// Peak-Teams gehen damit nicht: Die Peak-Seite hat noch kein Team-Bild. Braucht playwright (Cloud: NODE_PATH=/opt/node22/lib/node_modules).
'use strict';
const fs = require('fs'), http = require('http'), path = require('path');
const args = process.argv.slice(2), KNOWN = ['team', 'pfad', 'best', 'potentials', 'boss', 'region', 'matches', 'titel', 'sprache', 'aus', 'mit', 'hub'], OPPS = ['receive', 'power', 'quick', 'block', 'none'], EXTRA = ['coach', 'cheer', 'bonds', 'serve'];
const stop = m => { console.error('Fehler: ' + m + '\nAlle Schalter stehen oben in ' + path.basename(__filename)); process.exit(1); };
const O = {}; for (let i = 0; i < args.length; i += 2) { const k = args[i].replace(/^--/, ''); if (!args[i].startsWith('--') || !KNOWN.includes(k)) stop(`„${args[i]}“ kenne ich nicht`); if (args[i + 1] === undefined || args[i + 1].startsWith('--')) stop(`${args[i]} braucht einen Wert`); O[k] = args[i + 1]; }
if (!O.team === !O.best) stop('entweder --team <datei> oder --best <reiter>'); if (O.best && !/^b_(g|jp)_[rpqb]$/.test(O.best)) stop('--best kennt b_g_r, b_g_p, b_g_q, b_g_b und b_jp_r, b_jp_p, b_jp_q, b_jp_b');
let file = {}, team = null;
if (O.team) {
  try { file = JSON.parse(fs.readFileSync(O.team, 'utf8')); } catch (e) { stop(`${O.team} lässt sich nicht lesen (${e.message})`); }
  for (const k of (O.pfad || '').split('.').filter(Boolean)) { file = file && file[k]; if (file == null) stop(`in ${O.team} gibt es „${O.pfad}“ nicht`); }
  team = file.slots ? file : file.team; if (!team || !team.slots) stop(`in ${O.team} steht kein Team (slots fehlt)`);
}
const last = (O.best || '').slice(-1), SPEC = { r: 'receive', p: 'power', q: 'quick', b: 'block' }, CC = file.cc || {}, boss = (O.boss || SPEC[last] || CC.oppSpecialty || '').toLowerCase(), region = (O.region || (O.best ? (O.best[2] === 'g' ? 'gl' : 'jp') : CC.region) || '').toLowerCase();
if (!OPPS.includes(boss)) stop(`--boss fehlt oder ist falsch („${boss}“), möglich sind ${OPPS.join(', ')}`); if (!['gl', 'jp', 'glf'].includes(region)) stop(`--region fehlt oder ist falsch („${region}“), möglich sind gl, jp und glf`);
const runs = +(O.matches || 600), lang = O.sprache || 'en', out = path.resolve(O.aus || 'team.png'), mit = (O.mit || '').split(',').filter(Boolean), pots = O.potentials || 'perfekt';
if (!(runs >= 10 && runs <= 3000 && Number.isInteger(runs))) stop('--matches muss eine ganze Zahl von 10 bis 3000 sein'); if (!['de', 'en'].includes(lang)) stop('--sprache kennt de und en'); if (mit.some(k => !EXTRA.includes(k))) stop('--mit kennt ' + EXTRA.join(', ')); if (!/\.png$/i.test(out)) stop('--aus muss auf .png enden'); if (!['perfekt', 'normal'].includes(pots) || (O.potentials && !O.best)) stop('--potentials kennt perfekt und normal und gilt nur mit --best');

const web = /^https?:/.test(O.hub || ''), ROOT = web ? '' : path.resolve(O.hub || path.join(__dirname, '..', '..')), own = path.join(__dirname, 'teamshot.js');
if (!web && !fs.existsSync(path.join(ROOT, 'cc/index.html'))) stop(`${ROOT} ist kein Hub-Ordner, bitte mit --hub angeben (git clone --depth 1 https://github.com/EmderBeast/fly-high-hub)`);
let chromium; for (const m of ['playwright', '/opt/node22/lib/node_modules/playwright']) try { chromium = chromium || require(m).chromium; } catch (e) { /* der nächste Ort */ } if (!chromium) stop('playwright fehlt');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

(async () => {
  if (!web) await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = web ? O.hub.replace(/\/+$/, '') : `http://127.0.0.1:${server.address().port}`, b = await chromium.launch();
  try {
    const c = await b.newContext({ viewport: { width: 1400, height: 1000 }, locale: lang === 'de' ? 'de-DE' : 'en-US', serviceWorkers: 'block' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
    if (fs.existsSync(own)) await p.route('**/cc/teamshot.js*', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(own) }));
    await p.addInitScript(([l, v, g]) => { const set = (k, x) => localStorage.setItem(k, x); set('hfh:lang', l); set('hfh-cc-sim-v1:tutOff', 'true'); set('hfh-cc-sim-v1:gameVer', JSON.stringify(v)); set('hfh-cc-sim-v1:prof', '"best"'); set('hfh-cc-sim-v1:bestPot', g); set('hfh-cc-sim-v1:bestCoach', g); }, [lang, region === 'jp' ? 'jp' : 'gl', pots === 'perfekt' ? '"perfect"' : '"avg"']);
    await p.goto(BASE + '/cc/index.html#lineup', { waitUntil: 'load', timeout: 90000 });
    await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi() && window.HFH_TEAMSHOT && window.HFH_REL && document.querySelector('#court .bslot'), null, { timeout: 60000 }); await p.waitForTimeout(600);
    const r = await p.evaluate(async ({ team, best, boss, was, region, runs, title, mit }) => {
      const a = HFH.ccApi(), S = a.S; for (let i = 0; i < 1200 && S.running; i++) await new Promise(k => setTimeout(k, 50));   // die Seite rechnet beim Öffnen selbst schon einmal
      if (best) { const i = S.teams.findIndex(t => t.fixed === best || t.name === best); if (i < 0) return { bad: `„${best}“ gibt es auf dieser Seite nicht` }; a.switchTeam(i); }
      else {
        // migrateTeam lässt still weg, was nicht geht. Hier soll es auffallen, deshalb zählt vorher und nachher
        const ids = X => [...Object.values(X.slots), X.libero, ...(X.bench || [])].filter(x => x && x.id).map(x => +x.id), subs = X => (X.subs || []).filter(x => x && x.in && x.out), was = ids(team), no = was.filter(id => !HFH.DATA.charById[id]), twice = was.filter((id, i) => was.indexOf(id) !== i);
        if (no.length) return { bad: 'unbekannte Karten: ' + no.join(', ') }; if (twice.length) return { bad: 'doppelt im Team: ' + twice.join(', ') };
        const lost = subs(team).filter(x => !was.includes(+x.in) || !was.includes(+x.out)); if (lost.length) return { bad: 'ein Wechsel nennt Karten, die nicht im Team stehen: ' + lost.map(x => `${x.in} für ${x.out}`).join(', ') };
        const T = a.migrateTeam(team) || team;
        if (![1, 2, 3, 4, 5, 6].every(i => T.slots[i] && T.slots[i].id)) return { bad: 'auf dem Feld fehlt ein Spieler' }; a.fixMems(T); S.team = T; S.teams[S.cur] = Object.assign({}, S.teams[S.cur], { name: title || 'Team', team: T, pm: '' });   // bleibt ein Reiter von „Beste Teams“ (volle Cheers und Bonds), aber mit eigenen Potentials
      }
      const T = S.team; if (title || !best) S.teamName = title || 'Team';
      if (was && was !== boss && T.specialty && T.specialty !== 'auto' && !T.specLock) T.specialty = 'auto';   // wie setOpp auf der Seite: Eine feste Specialty gilt nur gegen den Gegner, für den sie gewählt wurde
      S.cc.mode = 'cc'; S.cc.oppWeek = false; S.oppBack = null; S.cc.oppSpecialty = boss; S.cc.region = region; S.result = null; S.resultKey = null; S.runs = runs; a.renderAll();
      const o = { court: true, arrows: true, score: true, spec: true, subs: true, libero: true, attack: true, serve: false, coach: false, cheer: false, bonds: false }; for (const k of mit) o[k] = true;
      const q = await HFH_TEAMSHOT.build(o), R = S.result; if (!R || !R.avg) return { bad: 'die Simulation hat kein Ergebnis geliefert' };   // build simuliert, solange das Ergebnis nicht zur Aufstellung gehört
      const png = await new Promise(k => { const f = new FileReader(); f.onload = () => k(f.result.split(',')[1]); f.readAsDataURL(q.blob); }), nm = x => HFH.shortName(HFH.DATA.charById[x.id].name);
      return { png, name: S.teamName, N: R.N, avg: R.avg, max: R.max, min: R.min, opp: R.meta.opp, spec: R.meta.specialty, region: S.cc.region, ver: HFH.VERSION, gear: best ? S.teams[S.cur].pm + '/' + S.teams[S.cur].cm : '', bare: Object.values(T.slots).concat(T.libero, T.bench).filter(x => x && !x.memory).map(nm),
        later: HFH_TEAMSHOT.later ? HFH_TEAMSHOT.later().list.map(x => nm(x) + (x.mem ? ' (Memory)' : '') + (x.d ? ' ab ' + x.d : ' ohne Termin')) : null };
    }, { team, best: O.best || '', boss, was: SPEC[last] || (CC.oppSpecialty || '').toLowerCase(), region, runs, title: O.titel || file.name || '', mit });
    if (r.bad) throw new Error(r.bad); if (r.N !== runs || r.opp !== boss || r.region !== region) throw new Error(`gerechnet wurde etwas anderes: ${r.N} Matches gegen ${r.opp}, Region ${r.region}`);
    const png = Buffer.from(r.png, 'base64'); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, png); const M = v => (v / 1e6).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    console.log(`${out} (${png.readUInt32BE(16)}×${png.readUInt32BE(20)})\n„${r.name}“ gegen ${boss}, Region ${region}, ${r.N} Matches, Simulator ${r.ver}${r.gear ? `, Potentials/Coach ${r.gear}` : ''}, gespielt mit ${r.spec ? r.spec[0].toUpperCase() + r.spec.slice(1) : 'keiner Specialty'}\nDurchschnitt ${M(r.avg)} Mio., höchster ${M(r.max)}, niedrigster ${M(r.min)}`);
    if (r.later && r.later.length) console.log('Noch nicht erschienen: ' + r.later.join(', ')); if (r.bare.length) console.log('Ohne Memory: ' + r.bare.join(', ')); if (errs.length) console.log('Skriptfehler auf der Seite: ' + errs.slice(0, 3).join(' | '));
  } finally { await b.close(); server.close(); }
})().catch(e => stop(e.message.split('\n')[0]));
