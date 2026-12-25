// CC-Sim: Spielkonten, Mitschnitte je Konto und die Aufstellungen aus dem Spiel als Team-Tabs (cc/konten.js, 17.12.2026).
// Run: node tools/cc/konten-test.cjs [hub-root]   (braucht playwright). Ohne private Daten: zwei erfundene Spielkonten mit
// je zwei Mitschnitten (Protobuf hier gebaut), /api/client/konten und /api/client/konto?id=N werden im Browser nachgestellt.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

// ---- kleiner Protobuf-Schreiber ----
const vint = v => { v = BigInt(v); const o = []; do { let b = Number(v & 127n); v >>= 7n; if (v) b |= 128; o.push(b); } while (v); return Buffer.from(o); };
const fv = (n, v) => Buffer.concat([vint((n << 3) | 0), vint(v)]);
const fb = (n, buf) => Buffer.concat([vint((n << 3) | 2), vint(buf.length), buf]);
const INST = id => 1500000000000000000n + BigInt(id);            // Instanz-ID einer Karte = erfundene große Zahl + Charakter-ID
// cards: [id, level]; lineups: [{n, name, court[6], libero, bench[], coach (conf), use (fight type)}]
function capOf(cards, lineups, t) {
  const m0901 = Buffer.concat(cards.map(([id, lv]) => fb(1, fb(1, Buffer.concat([fv(1, INST(id)), fv(3, id), fv(4, lv), fv(6, 5)])))));
  const coaches = [...new Set(lineups.map(l => l.coach).filter(Boolean))];
  const m5501 = Buffer.concat(coaches.map(c => fb(1, Buffer.concat([fv(1, 1600000000000000000n + BigInt(c)), fv(2, c), fv(3, 15)]))));
  const m0B01 = Buffer.concat([
    ...lineups.map(l => fb(1, Buffer.concat([fv(1, l.n), fb(3, Buffer.concat([...l.court, l.libero, ...l.bench, ...Array(6 - l.bench.length).fill(0)].map(id => vint(id ? INST(id) : 0)))), ...(l.coach ? [fv(12, 1600000000000000000n + BigInt(l.coach))] : [])]))),
    ...lineups.map(l => fb(3, Buffer.concat([fv(1, l.n), fb(2, Buffer.from(l.name, 'utf8'))]))),
    ...lineups.filter(l => l.use).map(l => fb(4, Buffer.concat([fv(1, l.use), fv(2, l.n)])))]);
  return { hfhcap: 1, src: 'client', t, msgs: { '0901': m0901.toString('base64'), '5501': m5501.toString('base64'), '0B01': m0B01.toString('base64') } };
}

(async () => {
  await new Promise(k => server.listen(0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
  const capmap = JSON.parse(fs.readFileSync(path.join(ROOT, 'scan/data/capmap.json'), 'utf8'));
  const b = await chromium.launch(process.env.HFH_CHROME ? {channel:"chrome"} : {}), c = await b.newContext({ viewport: { width: 1400, height: 900 }, locale: 'en-US' });
  const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
  await p.addInitScript(() => { try { localStorage.setItem('hfh-cc-sim-v1:tutOff', 'true'); localStorage.setItem('hfh:lang', 'en'); } catch (e) {} });

  // Karten der Seite: je Position genug für zwei Aufstellungen
  await p.goto(BASE + '/cc/index.html#lineup', { waitUntil: 'load' });
  await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && window.HFHKonten, null, { timeout: 60000 });
  const pos = await p.evaluate(() => { const D = HFH.ccApi().D(), o = {}; D.characters.forEach(x => { (o[x.pos] = o[x.pos] || []).push(x.id); }); return o; });
  const cn = await p.evaluate(() => HFH.ccApi().D().coaches.map(x => String(x.name).toLowerCase().replace(/[^a-z]/g, '')));
  const coachConf = []; for (const k of Object.keys(capmap.coach).map(Number)) { const n = String(capmap.coach[k][0]).toLowerCase().replace(/[^a-z]/g, ''); if (cn.includes(n) && !coachConf.some(x => capmap.coach[x][0] === capmap.coach[k][0])) coachConf.push(k); if (coachConf.length === 2) break; }
  const P = k => pos[k], li = P('Li'), ws = P('WS'), mb = P('MB'), st = P('S'), op = P('OP');
  const A1 = { n: 0, name: 'Main', court: [st[0], ws[0], mb[0], op[0], ws[1], mb[1]], libero: li[0], bench: [ws[2], mb[2], st[1]], coach: coachConf[0], use: 2 };
  const A2 = { n: 1, name: 'SiTest', court: [st[1], ws[2], mb[2], op[1], ws[3], mb[3]], libero: li[1], bench: [ws[0]], coach: coachConf[1], use: 7 };
  const A3 = { n: 2, name: 'CC', court: [st[0], ws[3], mb[1], op[0], ws[0], mb[2]], libero: li[0], bench: [ws[1], mb[0]], coach: coachConf[0], use: 9 };
  const A4 = { n: 3, name: 'Attack', court: [st[1], ws[1], mb[0], op[1], ws[2], mb[3]], libero: li[1], bench: [], use: 15 };
  const A3b = Object.assign({}, A3, { court: [st[0], ws[4], mb[1], op[0], ws[0], mb[2]] });   // im Spiel geändert
  const cards = [...new Set([A1, A2, A3, A4, A3b].flatMap(l => [...l.court, l.libero, ...l.bench]))].map(id => [id, 80]);
  const B1 = { n: 0, name: 'Zweit', court: [st[2], ws[5], mb[4], op[2], ws[6], mb[5]], libero: li[2], bench: [], use: 9 };
  const cardsB = [...B1.court, B1.libero].map(id => [id, 60]);
  const NOW = Date.now();
  const CAPS = { 11: capOf(cards, [A1, A2, A3, A4], NOW - 86400e3), 12: capOf(cards, [A1, A2, A3b, A4], NOW - 3600e3), 21: capOf(cardsB, [B1], NOW - 7200e3) };
  // legendary potentials, for each player his own: they tell whose account it is when it was filled before 24.12.2026
  const legendary = Object.keys(capmap.spec).filter(k => capmap.spec[k][2] === 4), attrs = Object.keys(capmap.attr);
  const pots = who => Buffer.concat(Array.from({ length: 50 }, (_, i) => fb(1, Buffer.concat([fv(1, 1700000000000000000n + BigInt(who * 100 + i)), fv(2, legendary[i]), fv(3, 12),
    ...[0, 1, 2, 3].map(k => fb(8, Buffer.concat([fv(1, attrs[(i + k * who) % attrs.length]), fv(2, (i * who + k) % 5)])))])))).toString('base64');
  for (const [id, who] of [[11, 1], [12, 1], [21, 2]]) CAPS[id].msgs['1801'] = pots(who);
  // Android WebView handoff with the real account parser, in an isolated browser.
  const mobile = await b.newPage({ viewport: {width:390,height:844}, isMobile:true, serviceWorkers:'block' });
  mobile.on('pageerror', e => errs.push(String(e.message || e)));
  const uploads = [];
  await mobile.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== BASE) return route.abort();
    if (url.pathname === '/api/client/konto/mobile') {
      uploads.push(req.postDataJSON());
      return route.fulfill({ json:{ok:true,id:uploads.length,t:NOW+uploads.length} });
    }
    if (url.pathname === '/api/client/konto') return route.fulfill({json:uploads[+url.searchParams.get('id') - 1].cap});
    if (url.pathname.startsWith('/api/')) {
      const caps = uploads.map((x,i) => ({id:i+1,game_uid:x.game_uid,region:x.region,instance:'Android',t:NOW+i+1})).reverse();
      return route.fulfill({json:{on:true,user:{id:'demo',name:'Demo'},items:[],backups:[],rev:0,caps}});
    }
    return route.continue();
  });
  await mobile.goto(BASE + '/#cc/inventory', {waitUntil:'domcontentloaded'});
  await mobile.waitForFunction(() => window.HFHAccount?.user);
  const simulator = async () => {
    await mobile.waitForFunction(() => Array.from(window.frames).some(f => {
      try { return !!f.HFHKontoTake; } catch { return false; }
    }));
    const f = mobile.frame({url: /\/cc\//});
    await f.waitForFunction(() => window.HFHKontoTake && window.HFH?.ccApi?.().S);
    return f;
  };
  const frame = await simulator();
  await frame.evaluate(() => {
    const A = HFH.ccApi();
    A.accCur().game = {key:'gl:1001',instance:'Windows',capId:11,capV:2};
    A.saveAccounts();
  });
  for (const [index, fixture] of [CAPS[11],CAPS[12]].entries()) {
    await mobile.evaluate(cap => {
      const data = JSON.stringify({...cap,src:'app',server:'omit'});
      localStorage.setItem('hfh:konto:cap',data);
      localStorage.setItem('hfh:konto:cap:peak',data);
    }, fixture);
    if (!index) {
      const allow = mobile.locator('[data-a="android-on"]');
      await allow.waitFor();
      ok(!uploads.length, 'Android waits for consent');
      await allow.click();
    }
    await frame.waitForFunction(id => HFH.ccApi().accCur().game?.capId === id, index+1);
    const result = await frame.evaluate(() => {
      const A = HFH.ccApi();
      return {cards:A.S.profiles.mine.own.chars.length, teams:A.S.teams.filter(x=>x.game).length,
        windows:A.S.accounts.list.find(x=>x.game?.key==='gl:1001')?.game.capId, count:A.S.accounts.list.length};
    });
    ok(result.cards===cards.length && result.teams===4, 'Android imports all players and four lineups');
    ok(result.windows===11 && result.count===2, 'Android keeps Windows profile intact');
    ok(uploads.length===index+1 && uploads[index].account==='demo' && !JSON.stringify(uploads[index]).includes('omit') &&
      Object.entries(fixture.msgs).every(([k,v])=>uploads[index].cap.msgs[k]===v), 'Android archives only inventory data');
  }
  // 24.12.2026: since 2.7.0 the app says whose account it is. The player keeps his account and the team he has made, also when the Hub is opened again.
  // The account is from before a.cards, and the app was installed again as well: only its potentials say whose it is. The entry that the simulator made for
  // him because the PC client saves him, too, has never been opened and gives way
  await frame.evaluate(() => {
    const A = HFH.ccApi(), t = A.S.teams.find(x => x.game);
    A.S.profiles.mine.teams.push({name:'My own', team:A.clone(t.team)}); A.save();
    delete A.accCur().cards;
    A.S.accounts.list.push({id:'g3', name:'LDPlayer', game:{key:'gl:4711', instance:'LDPlayer', capId:null, capT:0}}); A.S.accounts.data.g3 = A.newAccountProfile(); A.saveAccounts();
    for (const k of Object.keys(localStorage)) if (/^hfh:acct:android:.+:slot$/.test(k)) localStorage.removeItem(k);
  });
  // ... and then somebody else's capture was loaded into it by hand, as on /client/accounts/
  await mobile.evaluate(cap => localStorage.setItem('hfh:konto:cap', JSON.stringify(cap)), {...CAPS[21], meta:{id:21, region:'gl', game_uid:'2002'}});
  ok(await frame.waitForFunction(n => HFH.ccApi().S.profiles.mine.own.chars.length === n, cardsB.length, {timeout:15000}).catch(() => null), 'a capture loaded by hand goes into the account that is open');
  const before = uploads[1].game_uid;
  for (const again of [false, true]) {
    if (again) await mobile.reload({waitUntil:'domcontentloaded'});
    const cc = await simulator();
    await mobile.evaluate(cap => localStorage.setItem('hfh:konto:cap', JSON.stringify({...cap,src:'app',game_uid:'4711'})), {...CAPS[11], t:NOW+(again ? 2e6 : 1e6)});
    await cc.waitForFunction(id => HFH.ccApi().accCur().game?.capId === id, again ? 4 : 3);
    const r = await cc.evaluate(() => { const A = HFH.ccApi(), a = A.accCur(); return {key:a.game.key, own:A.S.teams.some(x => x.name === 'My own'), count:A.S.accounts.list.length}; });
    ok(/^android-/.test(before) && uploads.at(-1).game_uid === '4711' && r.key === 'gl:4711', 'the updated app: saved under the number of the player' + (again ? ', opened again' : ''));
    ok(r.own && r.count === 2, '... in the account he had, with his own team');
    const all = await cc.waitForFunction(n => HFH.kontenRow(HFH.ccApi().accCur(), true).split('<option value').length === n + 1, uploads.length, {timeout:15000}).catch(() => null);   // the list comes after the upload
    ok(all, '... and the menu offers the versions from before the update, too');
  }
  const other = await simulator();
  await other.evaluate(() => { const A = HFH.ccApi(); delete A.accCur().cards; A.saveAccounts(); });
  await mobile.evaluate(cap => localStorage.setItem('hfh:konto:cap', JSON.stringify({...cap,src:'app'})), {...CAPS[21], t:NOW+3e6});
  await other.waitForFunction(() => HFH.ccApi().S.accounts.list.length === 3 && HFH.ccApi().accCur().cards, null, {timeout:15000}).catch(() => null);
  const two = await other.evaluate(() => { const A = HFH.ccApi(); return {own:A.S.teams.some(x => x.name === 'My own'), count:A.S.accounts.list.length, first:A.S.accounts.list.some(a => a.game?.key === 'gl:4711')}; });
  ok(!two.own && two.count === 3 && two.first, 'somebody else on this phone gets an account of his own');
  // The PC client saves him, too, and his account is from before a.cards: the capture that is in it tells them
  const had = await other.waitForFunction(() => { const a = HFH.ccApi().accCur(); return a.game?.capId && String(a.cards); }).then(h => h.jsonValue());
  uploads.push({region:'gl', game_uid:'2002', cap:{...CAPS[21], t:NOW+4e6}}); await other.evaluate(() => { delete HFH.ccApi().accCur().cards; });
  const same = await other.waitForFunction(() => { const A = HFH.ccApi(), a = A.accCur(), done = a.game.key === 'gl:2002' && a.cards; if (!done) HFHKonten.refresh(true); return done && {cards:String(a.cards), count:A.S.accounts.list.length}; }, null, {timeout:30000, polling:300}).then(h => h.jsonValue()).catch(() => null);
  ok(had.split(',').length > 4 && same?.cards === had && same.count === 3, 'an account from before the cards were noted: the capture that is in it tells whose it is');
  await mobile.close();
  if (process.env.HFH_ANDROID_ONLY) {
    ok(!errs.length, 'Android: no browser errors' + (errs.length ? ' '+errs.join(' | ') : ''));
    await b.close(); server.close(); process.exit(fail ? 1 : 0);
  }
  let LIST = [{ id: 11, region: 'gl', game_uid: '1001', instance: 'LD-Main', name: 'Emder', t: NOW - 86400e3, size: 1 }, { id: 21, region: 'gl', game_uid: '2002', instance: 'WCYgarch', name: 'WCYGREN', t: NOW - 7200e3, size: 1 }];
  let loggedIn = false;
  await p.route('**/api/client/konten', r => loggedIn ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ caps: LIST.slice().sort((x, y) => y.t - x.t) }) }) : r.fulfill({ status: 401, contentType: 'application/json', body: '{"error":"login"}' }));
  await p.route('**/api/client/konto?id=*', r => { const id = +new URL(r.request().url()).searchParams.get('id'); return CAPS[id] ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CAPS[id]) }) : r.fulfill({ status: 404, body: '{}' }); });

  const open = async () => {
    await p.goto('about:blank'); await p.goto(BASE + '/cc/index.html#lineup', { waitUntil: 'load' });
    await p.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && window.HFHKonten && document.querySelector('.teamtabs'), null, { timeout: 60000 });
    await p.waitForTimeout(2500); await p.evaluate(() => { const s = document.getElementById('tutSkip'); if (s) s.click(); });
  };
  const state = () => p.evaluate(() => { const A = HFH.ccApi(), S = A.S; const ids = T => [1, 2, 3, 4, 5, 6].map(i => T.slots[i] ? T.slots[i].id : 0);
    return { prof: S.prof, accs: S.accounts.list.map(a => ({ name: a.name, game: a.game ? a.game.key : '', cap: a.game ? a.game.capId : 0, cur: a.id === S.accounts.cur })),
      tabs: S.teams.map(t => ({ name: t.name, game: !!t.game, ids: ids(t.team), li: t.team.libero ? t.team.libero.id : 0, bench: (t.team.bench || []).filter(Boolean).map(x => x.id), coach: t.team.coach && t.team.coach.id || 0, lf: t.team.liberoFor })),
      cur: S.cur, own: (S.profiles.mine.own && S.profiles.mine.own.chars || []).length }; });

  // 1) nicht eingeloggt: alles wie bisher, vier leere Teams, Libero-Wechsel aus
  await open(); let s = await state();
  ok(s.accs.length === 1 && !s.accs[0].game && s.tabs.length === 4 && s.tabs.every(t => !t.game), 'ohne Login: ein Account, vier eigene Teams');
  ok(s.tabs.every(t => t.lf === 'off'), 'neue Teams: Libero-Wechsel steht auf Aus');

  // 2) eingeloggt, zwei Spielkonten: der neueste Mitschnitt des ersten kommt von selbst, das zweite steht zur Auswahl
  // Davor hat er auf „Meine Karten“ sechs Karten angetippt, und ein älterer Stand des Hubs hat ihm dafür Spieler mit Standardwerten in den Kader gelegt. Sein Konto kommt trotzdem in „Mein Account“ (24.12.2026)
  // Angetippt hat er, was zu WCYGREN gehört. Passt die Liste zu einem anderen Spielkonto oder zu keinem, darf ein Login sie nicht ersetzen (25.12.2026: 34 von 34 Karten waren weg)
  { const nurA = cards.map(x => x[0]).filter(id => !cardsB.some(y => y[0] === id)), leer = await p.evaluate(() => JSON.stringify(Object.entries(localStorage))), B = cardsB.map(x => x[0]); loggedIn = true;
    for (const [was, ids, soll] of [['zum älteren der beiden Spielkonten', nurA.slice(0, 8), 'gl:1001'], ['zu keinem', nurA.slice(0, 4).concat(B.slice(0, 4)), '']]) {
      await p.evaluate(ids => { localStorage.clear(); localStorage.setItem('hfh:own', JSON.stringify({ v: 1, t: 1, chars: ids })); }, ids); await open();
      const r = await p.evaluate(() => { const A = HFH.ccApi(); return { list: A.S.accounts.list.map(a => [a.id, a.game ? a.game.key : '']), cur: A.S.accounts.cur, own: [...A.ownIds(A.S.profiles.mine)], hub: JSON.parse(localStorage.getItem('hfh:own')).chars }; });
      ok(r.cur === 'a1' && r.list.find(a => a[0] === 'a1')[1] === soll && ['gl:1001', 'gl:2002'].every(k => r.list.some(a => a[1] === k)) && ids.every(id => r.own.includes(id) && r.hub.includes(id)), `die angetippten Karten gehören ${was}: „Mein Account“ ist ${soll || 'weiter ohne Spielkonto'}, keine der ${ids.length} ist weg (${r.list.map(a => a.join('=')).join(', ')})`); }
    loggedIn = false; await p.evaluate(x => { localStorage.clear(); for (const [k, v] of JSON.parse(x)) localStorage.setItem(k, v); }, leer); await open(); }
  const getippt = cardsB.slice(0, 6).map(x => x[0]);
  await p.evaluate(ids => { const A = HFH.ccApi(), R = A.S.profiles.mine.roster; ids.forEach(id => { R[id] = A.PL(id); }); A.save(); localStorage.setItem('hfh:own', JSON.stringify({ v: 1, t: 1, chars: ids })); }, getippt);
  loggedIn = true; await open(); s = await state();
  const hub = () => p.evaluate(() => { const o = JSON.parse(localStorage.getItem('hfh:own')), A = HFH.ccApi(); return { chars: o.chars, acc: o.acc, cur: A.S.accounts.cur, sim: [...A.ownIds(A.S.profiles.mine)] }; }), sortiert = l => l.map(Number).sort((x, y) => x - y).join();
  { const h = await hub(), soll = sortiert((s.accs.find(a => a.cur).game === 'gl:2002' ? cardsB : cards).map(x => x[0])); ok(h.cur === 'a1' && h.acc === 'a1' && sortiert(h.chars) === soll && sortiert(h.sim) === soll, `das Konto aus dem Spiel ersetzt die sechs angetippten Karten, im Simulator und auf „Meine Karten“ (${h.sim.length} Karten, Account ${h.cur})`); }
  ok(s.accs.length === 2 && s.accs.every(a => a.game), `zwei Spielkonten als Accounts: ${s.accs.map(a => a.name).join(', ')}`);
  const curA = s.accs.find(a => a.cur);
  ok(curA && curA.cap && s.own > 0, `aktiver Account „${curA && curA.name}“: Mitschnitt ${curA && curA.cap} übernommen (${s.own} Karten)`);
  // welches Konto zuerst aktiv ist, hängt an der Reihenfolge (neuestes zuerst): hier WCYGREN (2 h alt) vor Emder (1 Tag alt)
  const wantFirst = curA.game === 'gl:2002' ? [B1] : [A1, A2, A3, A4];
  ok(s.tabs.filter(t => t.game).length === wantFirst.length && s.tabs.filter(t => t.game).every((t, i) => t.name === wantFirst[i].name), `Team-Tabs heißen wie im Spiel: ${s.tabs.filter(t => t.game).map(t => t.name).join(', ')}`);

  // 3) auf das andere Spielkonto wechseln: dessen neuester Mitschnitt und seine Teams
  await p.evaluate(() => { const A = HFH.ccApi(); const o = A.S.accounts.list.find(a => a.game && a.game.key === 'gl:1001'); A.switchAccount(o.id); });
  await p.waitForTimeout(2500); s = await state();
  const em = s.accs.find(a => a.cur);
  ok(em.game === 'gl:1001' && em.cap === 11, 'Wechsel auf „Emder“: Mitschnitt 11 geladen');
  { const h = await hub(), alt = await p.evaluate(() => { const A = HFH.ccApi(); return A.S.accounts.data.a1.own.chars; }); ok(h.acc === h.cur && h.cur !== 'a1' && sortiert(h.chars) === sortiert(cards.map(x => x[0])) && sortiert(alt) === sortiert(cardsB.map(x => x[0])), `„Meine Karten“ zeigt jetzt die ${h.chars.length} von „Emder“, die ${alt.length} des anderen Kontos sind dort geblieben`); }
  const g = s.tabs.filter(t => t.game);
  ok(g.length === 4 && ['Main', 'SiTest', 'CC', 'Attack'].every((n, i) => g[i].name === n), 'vier Tabs: Main, SiTest, CC, Attack');
  ok(JSON.stringify(g[0].ids) === JSON.stringify(A1.court) && g[0].li === A1.libero && JSON.stringify(g[0].bench) === JSON.stringify(A1.bench), 'Aufstellung „Main“ 1:1 (Feld, Libero, Bank)');
  ok(g[0].coach > 0 && g[1].coach > 0 && g[0].coach !== g[1].coach && g[3].coach === 0, 'Coach je Aufstellung wie im Spiel (Attack ohne Coach)');
  ok(s.tabs[s.cur].name === 'CC', 'geöffnet ist die Aufstellung, die im Spiel für Club Contest gewählt ist');
  ok(s.tabs.length === 4, 'leere Standard-Teams sind weg, „+“ legt eigene an');

  // 4) eigenes Team dazu, dann „Main“ ändern und zurücksetzen
  await p.click('#ttAdd'); await p.waitForTimeout(400);
  await p.evaluate(() => { const A = HFH.ccApi(); A.switchTeam(0); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; const a = S.team.slots[2]; S.team.slots[2] = S.team.slots[5]; S.team.slots[5] = a; A.save(); A.renderAll(); });
  s = await state(); ok(JSON.stringify(s.tabs[0].ids) !== JSON.stringify(A1.court), '„Main“ von Hand geändert');
  await p.click('.tt.on'); await p.waitForSelector('#ttGameRes'); await p.click('#ttGameRes');
  const q = await p.evaluate(() => document.querySelector('.tt.edit.ask .tt-q').textContent);
  ok(/Load the original\?/.test(q), 'Rückfrage „Load the original?“');
  await p.click('#ttGameY'); await p.waitForTimeout(400); s = await state();
  ok(JSON.stringify(s.tabs[0].ids) === JSON.stringify(A1.court), 'zurückgesetzt: wieder die Aufstellung aus dem Spiel');
  ok(s.tabs.length === 5 && !s.tabs[4].game, 'das eigene Team bleibt daneben stehen');

  // 5) neuer Mitschnitt (CC im Spiel geändert): unveränderter Tab zieht mit; älteren wieder auswählen
  LIST.push({ id: 12, region: 'gl', game_uid: '1001', instance: 'LD-Main', name: 'Emder', t: NOW - 3600e3, size: 1 });
  await open(); s = await state();
  ok(s.accs.find(a => a.cur).cap === 12 && JSON.stringify(s.tabs[2].ids) === JSON.stringify(A3b.court), 'neuer Mitschnitt 12 von selbst: Tab „CC“ hat die neue Aufstellung');
  await p.click('#accBtn'); await p.waitForSelector('#accCap');
  const opts = await p.evaluate(() => [...document.querySelectorAll('#accCap option')].length);
  ok(opts === 2, 'Account-Menü: Auswahl mit neuestem und älterem Mitschnitt');
  const menu = await p.evaluate(() => document.querySelector('.acc-menu').innerText);
  ok(/WCYGREN/.test(menu) && /Emder/.test(menu), 'beide Spielkonten stehen im Menü');
  await p.screenshot({ path: path.join(require('os').tmpdir(), 'konten-menu.png') });
  await p.selectOption('#accCap', '11'); await p.waitForTimeout(2500); s = await state();
  ok(s.accs.find(a => a.cur).cap === 11 && JSON.stringify(s.tabs[2].ids) === JSON.stringify(A3.court), 'älterer Mitschnitt 11 gewählt: Tab „CC“ wieder wie damals');
  await open(); s = await state();
  ok(s.accs.find(a => a.cur).cap === 11, 'der gewählte ältere Mitschnitt bleibt nach dem Neuladen (angeheftet)');

  // 5b) offen ist ein gemessenes Team aus „Für dich“ (solo, cc/scantake.js): Sein Coach geht nicht auf Aufstellungen über, zu denen der Mitschnitt keinen nennt
  const fremd = await p.evaluate(() => { const A = HFH.ccApi(), S = A.S; A.deleteTeam(S.teams.findIndex(t => t.name === 'Attack')); const T = A.clone(S.team); T.coach = { id: A.D().coaches[0].id, target: 'random', level: 15, pas: [] };
    S.teams.push({ name: 'Gemessen', team: T, solo: 1 }); A.switchTeam(S.teams.length - 1); return S.team.coach.id; });
  await p.click('#accBtn'); await p.waitForSelector('#accCap'); await p.selectOption('#accCap', ''); await p.waitForTimeout(2500); s = await state();
  const neu = s.tabs.find(t => t.name === 'Attack');
  ok(fremd > 0 && s.accs.find(a => a.cur).cap === 12 && neu && neu.game && neu.coach === 0 && s.tabs[s.cur].name === 'Gemessen', `gemessenes Team offen, „Attack“ kommt neu: ohne den fremden Coach (${neu && neu.coach}), offen bleibt „${s.tabs[s.cur].name}“`);

  // 6) ohne Wechsel simulieren: Warnung
  await p.evaluate(() => { const A = HFH.ccApi(); A.switchTeam(0); }); await p.waitForTimeout(300);
  await p.click('#sbSim'); await p.waitForFunction(() => HFH.ccApi().S.result && !HFH.ccApi().S.running, null, { timeout: 120000 }); await p.waitForTimeout(300);
  const w = await p.evaluate(() => { const e = document.getElementById('subWarn'); return e ? e.innerText : ''; });
  ok(/no substitutions set/i.test(w), 'Simulieren ohne Wechsel: Warnung über dem Ergebnis');
  const tiles = await p.evaluate(() => [...document.querySelectorAll('#results .tiles:not(.acts) .tile .k')].filter(e => e.offsetParent).map(e => e.textContent.trim()));
  ok(JSON.stringify(tiles.slice(0, 4)) === JSON.stringify(['Avg. score', 'Highest score', 'Lowest score', 'Rallies per match']) && !tiles.includes('Specialty'), `Kacheln: ${tiles.join(' | ')}`);
  await p.screenshot({ path: path.join(require('os').tmpdir(), 'konten-result.png'), fullPage: false });

  ok(!errs.length, 'keine JavaScript-Fehler' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); server.close();
  console.log(fail ? `\n${fail} Prüfung(en) fehlgeschlagen` : '\nalles ok');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
