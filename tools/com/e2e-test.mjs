// Community von Anfang bis Ende im Browser (17.12.2026): zwei erfundene Nutzer, echter Server-Teil (functions/api/com) auf node:sqlite.
// A fragt im CC-Simulator um Hilfe (mit Konto), B öffnet den Beitrag über die Hülle im Simulator, baut um und schickt einen Vorschlag,
// A sieht die Zahl oben in der Leiste, öffnet den Vorschlag und kopiert ihn in den eigenen Account. Dazu Kommentare (Beitrag und Video).
// Aufruf: node --no-warnings tools/com/e2e-test.mjs [--keep]   (braucht playwright; --keep lässt den Server für Bilder laufen)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
import { onRequest } from '../../functions/api/com/[[path]].js';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'com-shots'); fs.mkdirSync(SHOTS, { recursive: true });

// ---- D1-Nachbau und zwei Sitzungen
const raw = new DatabaseSync(':memory:');
const stmt = (sql, args = []) => ({ bind: (...a) => stmt(sql, a), first: async () => raw.prepare(sql).get(...args) ?? null, all: async () => ({ results: raw.prepare(sql).all(...args) }),
  run: async () => { const r = raw.prepare(sql).run(...args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; } });
const db = { prepare: sql => stmt(sql), batch: async list => { const out = []; for (const s of list) out.push(await s.run()); return out; } };
raw.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT, avatar TEXT); CREATE TABLE sessions (th TEXT PRIMARY KEY, uid TEXT, created INTEGER, expires INTEGER)`);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
const TOK = { a: 'a'.repeat(30), b: 'b'.repeat(30) }, NAME = { a: 'Asker', b: 'Helper' };
for (const u of ['a', 'b']) { raw.prepare(`INSERT INTO users VALUES (?, ?, '')`).run('d' + u, NAME[u]); raw.prepare(`INSERT INTO sessions VALUES (?, ?, 0, ?)`).run(await sha(TOK[u]), 'd' + u, Date.now() + 1e7); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const server = http.createServer(async (q, r) => {
  const url = new URL(q.url, 'http://' + q.headers.host);
  if (url.pathname.startsWith('/api/')) {
    const who = Object.keys(TOK).find(u => (q.headers.cookie || '').includes('hfh_s=' + TOK[u]));
    if (url.pathname === '/api/acct/me') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ on: true, user: who ? { id: 'd' + who, name: NAME[who], avatar: '' } : null })); }
    if (url.pathname.startsWith('/api/com/')) {
      const chunks = []; for await (const c of q) chunks.push(c);
      const req = new Request(url.href, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(chunks) });
      const res = await onRequest({ request: req, env: { ACCOUNTS_DB: db }, params: { path: url.pathname.slice(9).split('/').filter(Boolean) } });
      r.writeHead(res.status, Object.fromEntries(res.headers)); return r.end(Buffer.from(await res.arrayBuffer()));
    }
    r.writeHead(url.pathname === '/api/client/konten' ? 401 : 404, { 'content-type': 'application/json' }); return r.end('{"error":"off"}');
  }
  let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise(k => server.listen(+process.env.PORT || 0, '127.0.0.1', k)); const BASE = `http://127.0.0.1:${server.address().port}`;
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

const b = await chromium.launch(), errs = [];
async function user(u, w = 1400, h = 900) {
  const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-US' });
  await c.addCookies([{ name: 'hfh_s', value: TOK[u], url: BASE }]);
  await c.addInitScript(() => { try { localStorage.setItem('hfh-cc-sim-v1:tutOff', 'true'); localStorage.setItem('hfh:lang', 'en'); localStorage.setItem('hfh:tour:off', '1'); } catch (e) {} });
  const p = await c.newPage(); p.on('pageerror', e => errs.push(u + ': ' + (e.message || e)));
  return p;
}
const ccFrame = async p => { const h = await p.waitForSelector('main iframe.on[src*="cc/"]', { timeout: 30000 }); const f = await h.contentFrame(); await f.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && window.HFHComTake && document.querySelector('.teamtabs'), null, { timeout: 60000 }); return f; };
const st = f => f.evaluate(() => { const A = HFH.ccApi(), S = A.S; return { accs: S.accounts.list.map(a => ({ id: a.id, name: a.name, com: !!a.com, cur: a.id === S.accounts.cur })), tabs: S.teams.map(t => t.name), cur: S.cur,
  ids: [1, 2, 3, 4, 5, 6].map(i => S.team.slots[i] ? S.team.slots[i].id : 0), subs: (S.team.subs || []).filter(x => x && x.out && x.in).length, roster: Object.keys(S.roster).length, lv: S.team.slots[1] ? S.team.slots[1].lv : 0 }; });

// ---- A: Team aufstellen und um Hilfe fragen
const A = await user('a');
await A.goto(BASE + '/cc/index.html#lineup'); await A.waitForFunction(() => window.HFH && HFH.ccApi && HFH.ccApi().S && window.HFHComTake && document.querySelector('.tshot-w .com-b'), null, { timeout: 60000 });
await A.evaluate(() => { const s = document.getElementById('tutSkip'); if (s) s.click(); });
const team = await A.evaluate(() => {
  const X = HFH.ccApi(), S = X.S, D = X.D(), by = {}; D.characters.forEach(c => { (by[c.pos] = by[c.pos] || []).push(c.id); });
  const mk = (id, lv) => { const p = X.newPlayer(id); p.lv = lv; p.fresh = false; return p; };
  const T = S.team, ids = [by.S[0], by.WS[0], by.MB[0], by.OP[0], by.WS[1], by.MB[1]];
  ids.forEach((id, i) => { T.slots[i + 1] = mk(id, 77); }); T.libero = mk(by.Li[0], 77); T.bench = [mk(by.WS[2], 66), mk(by.MB[2], 66)];
  [by.WS[3], by.OP[1], by.S[1]].forEach(id => { S.roster[id] = mk(id, 55); });   // weitere Karten nur im Inventar
  X.syncRoster(); X.save(); X.renderAll(); return { ids, bench: [by.WS[2], by.MB[2]], extra: by.WS[3] };
});
await A.click('.tshot-w .com-b'); await A.waitForSelector('.com-dlg #comT');
await A.fill('#comT', 'Stuck at 250M, what can I change?'); await A.fill('#comB', 'Global CC. I own more cards, see my inventory.');
await A.screenshot({ path: path.join(SHOTS, '1-ask.png') });
await A.click('.com-dlg [data-go]'); await A.waitForSelector('.com-dlg [data-see]', { timeout: 15000 });
const posts = raw.prepare(`SELECT id, kind, mode, length(snap) AS n, heads FROM com_posts`).all();
ok(posts.length === 1 && posts[0].kind === 'help' && posts[0].mode === 'cc' && posts[0].n > 500, `A: Hilfe-Beitrag gespeichert, Konto als gzip dabei (${posts[0] && posts[0].n} Bytes)`);
const H = JSON.parse(posts[0].heads);
ok(H.court.length === 6 && H.libero && H.bench.length === 2 && H.notes.includes('No subs set'), 'Übersicht: 6 Feldspieler, Libero, Bank, Hinweis „No subs set“');
const PID = posts[0].id;

// ---- B: Community-Seite, Beitrag öffnen, kommentieren, im Simulator helfen
const B = await user('b');
await B.goto(BASE + '/#com/feed'); const cf = await (await B.waitForSelector('main iframe.on')).contentFrame();
await cf.waitForSelector('.post'); await B.waitForTimeout(1500); await B.screenshot({ path: path.join(SHOTS, '2-feed.png') });
ok((await cf.textContent('.post h3')) === 'Stuck at 250M, what can I change?' && /Help wanted/.test(await cf.textContent('.post .meta')), 'B: Beitrag steht in der Community-Liste (Help wanted, CC)');
await cf.click('.post'); await cf.waitForSelector('[data-sim]');
await cf.fill('#coms textarea', 'Try the libero for your MB.'); await cf.click('#coms .hc-btn'); await cf.waitForSelector('#coms .hc-c');
ok(/Try the libero/.test(await cf.textContent('#coms .hc-list')), 'B: Kommentar steht unter dem Beitrag');
await B.screenshot({ path: path.join(SHOTS, '3-post.png'), fullPage: false });
await cf.click('[data-sim]');
await B.waitForFunction(() => location.hash === '#cc/lineup', null, { timeout: 15000 });
const bf = await ccFrame(B); await bf.waitForSelector('#court > .com-bar', { timeout: 30000 });
let s = await st(bf);
ok(s.accs.length === 2 && s.accs[1].com && s.accs[1].cur && /Asker/.test(s.accs[1].name), `B: Beitrag als eigener Account offen (${s.accs.map(a => a.name || 'My account').join(' | ')})`);
ok(JSON.stringify(s.ids) === JSON.stringify(team.ids) && s.lv === 77, 'B: Aufstellung und Level wie beim Fragenden');
ok(s.roster >= 12, `B: sieht das ganze Inventar des Fragenden (${s.roster} Karten)`);
ok(/whole account/.test(await bf.textContent('.com-bar')), 'B: Leiste erklärt, dass das ganze Konto sichtbar ist');
// umbauen: Karte aus dem Inventar auf Platz 2, dazu ein Wechsel
await bf.evaluate(extra => { const X = HFH.ccApi(), S = X.S, T = S.team; const out = T.slots[2]; T.slots[2] = X.clone(S.roster[extra]); T.bench[0] = out;
  T.subs = [{ out: T.slots[5].id, in: T.bench[1].id, afterRally: 3 }]; T.liberoFor = 'MB'; X.syncRoster(); X.save(); X.renderAll(); }, team.extra);
await B.screenshot({ path: path.join(SHOTS, '4-help.png') });
await bf.click('.com-bar [data-cb="sug"]'); await bf.waitForSelector('.com-dlg #comB'); await bf.fill('.com-dlg #comB', 'Swapped your WS and added a sub after rally 3.');
await bf.click('.com-dlg [data-go]'); await bf.waitForFunction(() => /Sent/.test(document.querySelector('.com-dlg h2').textContent), null, { timeout: 15000 });
const sg = raw.prepare(`SELECT id, heads, seen FROM com_sugs`).all();
ok(sg.length === 1 && JSON.parse(sg[0].heads).notes.some(n => /^After rally 3: /.test(n)) && JSON.parse(sg[0].heads).court.find(x => x.s === 2).i === team.extra, 'B: Vorschlag gespeichert (neuer Spieler auf Platz 2, Wechsel nach Rally 3)');
await bf.click('.com-dlg [data-x]'); await bf.click('.com-bar [data-cb="x"]'); await B.waitForTimeout(600);
s = await st(bf); ok(s.accs.length === 1 && !s.accs[0].com, 'B: Schließen bringt den eigenen Account zurück, der Hilfe-Account ist weg');

// ---- A: Zahl in der Leiste, Vorschlag ansehen und übernehmen
await A.goto(BASE + '/#wiki/home'); await A.waitForSelector('#comBtn:not([hidden])', { timeout: 20000 });
ok((await A.textContent('#comN')) === '2', 'A: oben in der Leiste steht 🤝 2 (Vorschlag + Kommentar)');
await A.screenshot({ path: path.join(SHOTS, '5-badge.png'), clip: { x: 0, y: 0, width: 1400, height: 120 } });
await A.click('#comBtn'); const af = await (await A.waitForSelector('main iframe.on[src*="com/"]', { timeout: 20000 })).contentFrame();
await af.waitForSelector('.inbox [data-opensug]'); await A.screenshot({ path: path.join(SHOTS, '6-inbox.png') });
ok(/Suggestion from\s+Helper/.test(await af.textContent('.inbox')), 'A: „Neu für dich“ zeigt den Vorschlag von Helper');
await af.click('.inbox [data-open]'); await af.waitForSelector('.sug'); await A.screenshot({ path: path.join(SHOTS, '7-sug.png'), fullPage: false });
ok(/After rally 3/.test(await af.textContent('.sug')) && /new/.test(await af.textContent('.sug .meta')), 'A: Vorschlag im Beitrag mit Wechsel-Text und Marke „new“');
await af.click('.sug [data-opensug]'); await A.waitForFunction(() => location.hash === '#cc/lineup', null, { timeout: 15000 });
const a2 = await ccFrame(A); await a2.waitForSelector('#court > .com-bar [data-cb="copy"]', { timeout: 30000 });
s = await st(a2);
ok(s.accs.some(x => x.com && x.cur && /Helper/.test(x.name)) && s.ids[1] === team.extra && s.subs === 1, 'A: Vorschlag im Simulator offen (neuer Spieler, 1 Wechsel)');
await A.screenshot({ path: path.join(SHOTS, '8-suggestion-open.png') });
await a2.click('.com-bar [data-cb="copy"]'); await A.waitForTimeout(800); s = await st(a2);
ok(s.accs.find(x => x.cur) && !s.accs.find(x => x.cur).com && /Helper/.test(s.tabs[s.cur]) && s.ids[1] === team.extra && s.subs === 1, `A: als Team in den eigenen Account kopiert (Tab „${s.tabs[s.cur]}“)`);
ok(raw.prepare(`SELECT seen FROM com_sugs`).get().seen === 1, 'Vorschlag gilt als gesehen');

// ---- Peak: A teilt sein Peak-Team, B öffnet es (eigener Speicherbereich), schickt einen Vorschlag, A übernimmt ihn
const pkFrame = async p => { const h = await p.waitForSelector('main iframe.on[src*="peak/"]', { timeout: 30000 }); return h.contentFrame(); };
await A.goto(BASE + '/#peak/lineup'); let pa = await pkFrame(A);
await pa.waitForSelector('#court .bstage .com-b', { timeout: 60000 });
const mineA = await pa.evaluate(() => localStorage.getItem('peak.mine'));
await pa.click('#court .bstage .com-b'); await pa.waitForSelector('.com-dlg #comT'); await pa.fill('.com-dlg #comT', 'My Peak attack team'); await pa.click('.com-dlg [data-k="team"]');
await A.screenshot({ path: path.join(SHOTS, '10-peak-share.png') });
await pa.click('.com-dlg [data-go]'); await pa.waitForSelector('.com-dlg [data-see]', { timeout: 15000 });
const pp = raw.prepare(`SELECT id, kind, mode, heads FROM com_posts WHERE mode = 'peak'`).all();
ok(pp.length === 1 && pp[0].kind === 'team' && JSON.parse(pp[0].heads).court.length === 6, 'A: Peak-Team geteilt (6 Feldspieler in der Übersicht)');
await B.goto(BASE + '/#com/feed/' + pp[0].id); const bc = await (await B.waitForSelector('main iframe.on[src*="com/"]')).contentFrame();
await bc.waitForSelector('[data-sim]'); ok(/My Peak attack team/.test(await bc.textContent('h1')), 'B: Link #com/feed/<id> öffnet den Beitrag direkt');
await B.evaluate(m => { const o = JSON.parse(m); o.n = 'B own team'; localStorage.setItem('peak.mine', JSON.stringify(o)); }, mineA);
await bc.click('[data-sim]'); await B.waitForFunction(() => location.hash === '#peak/lineup', null, { timeout: 15000 });
await B.waitForFunction(() => !!localStorage.getItem('peakh:on'), null, { timeout: 30000 });
let pb = await pkFrame(B); await pb.waitForSelector('#comHost .com-bar [data-cb="sug"]', { timeout: 60000 });
ok(await B.evaluate(m => JSON.parse(localStorage.getItem('peakh.mine')).t.slots[1].id === JSON.parse(m).t.slots[1].id, mineA), 'B: Peak-Team von A im eigenen Speicherbereich geöffnet');
ok(await B.evaluate(() => JSON.parse(localStorage.getItem('peak.mine')).n === 'B own team'), 'B: eigenes Peak-Team unberührt');
await B.screenshot({ path: path.join(SHOTS, '11-peak-help.png') });
await pb.click('#comHost [data-cb="sug"]'); await pb.waitForSelector('.com-dlg #comB'); await pb.click('.com-dlg [data-go]');
await pb.waitForFunction(() => /Sent/.test(document.querySelector('.com-dlg h2').textContent), null, { timeout: 15000 });
const ps = raw.prepare(`SELECT id FROM com_sugs WHERE post = ?`).all(pp[0].id); ok(ps.length === 1, 'B: Peak-Vorschlag gespeichert');
await pb.click('.com-dlg [data-x]'); await pb.click('#comHost [data-cb="x"]');
await B.waitForFunction(() => !localStorage.getItem('peakh:on') && !Object.keys(localStorage).some(k => k.startsWith('peakh.')), null, { timeout: 15000 });
ok(await B.evaluate(() => JSON.parse(localStorage.getItem('peak.mine')).n === 'B own team'), 'B: Schließen räumt den fremden Speicherbereich weg, das eigene Team ist noch da');
await A.goto(BASE + '/#com/feed/' + pp[0].id); const ac = await (await A.waitForSelector('main iframe.on[src*="com/"]')).contentFrame();
await ac.waitForSelector('.sug [data-opensug]'); await ac.click('.sug [data-opensug]');
await A.waitForFunction(() => !!localStorage.getItem('peakh:on'), null, { timeout: 30000 });
pa = await pkFrame(A); await pa.waitForSelector('#comHost .com-bar [data-cb="copy"]', { timeout: 60000 });
await pa.click('#comHost [data-cb="copy"]'); ok(/Replace my current Peak team/.test(await pa.textContent('#comHost [data-cb="copy"]')), 'A: Übernehmen fragt erst nach');
await pa.click('#comHost [data-cb="copy"]');
await A.waitForFunction(() => !localStorage.getItem('peakh:on') && /Helper/.test(JSON.parse(localStorage.getItem('peak.mine')).n), null, { timeout: 15000 });
ok(true, 'A: Vorschlag ist jetzt sein Peak-Team („💡 Helper“)');

// ---- Kommentar unter einem Video
await B.goto(BASE + '/#wiki/videos'); const wv = await (await B.waitForSelector('main iframe.on[src*="wiki/"]')).contentFrame();
await wv.waitForSelector('.vidCom[open] textarea', { timeout: 30000 });
const vid = await wv.getAttribute('.vidCom[open]', 'data-vcom');
await wv.fill('.vidCom[open] textarea', 'Nice video, thanks!'); await wv.click('.vidCom[open] .hc-btn'); await wv.waitForSelector('.vidCom[open] .hc-c');
ok(raw.prepare(`SELECT COUNT(*) AS n FROM com_comments WHERE target = ?`).get('v:' + vid).n === 1, `B: Kommentar unter dem Video „${vid}“ gespeichert`);
await wv.locator('.vidCom[open]').scrollIntoViewIfNeeded(); await B.screenshot({ path: path.join(SHOTS, '12-video-comments.png') });

// ---- Kommentare unter einem Video (Wiki), Handy-Ansicht der Community
const V = await user('b', 390, 800);
await V.goto(BASE + '/#com/feed'); const vf = await (await V.waitForSelector('main iframe.on')).contentFrame(); await vf.waitForSelector('.post'); await V.waitForTimeout(1500); await V.screenshot({ path: path.join(SHOTS, '9-feed-phone.png') });
ok(await vf.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Handy: Community-Liste ohne Querscrollen');
ok(!errs.length, 'keine JavaScript-Fehler' + (errs.length ? ': ' + errs.slice(0, 4).join(' | ') : ''));
console.log(fail ? `\n${fail} Prüfung(en) fehlgeschlagen` : '\nalles ok', '· Bilder:', SHOTS);
if (process.argv.includes('--keep')) { console.log('Server läuft weiter:', BASE); await new Promise(() => {}); }
await b.close(); server.close(); process.exit(fail ? 1 : 0);
