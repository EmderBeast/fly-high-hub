// Stimmen die festen Seiten? (24.12.2026)   node tools/seiten/seiten-test.cjs   (ohne Browser, rund 3 s; mit Browser: seiten-fenster-test.cjs)
// Prüft, was tools/seiten/build.cjs aus den jetzigen Daten baut, nicht was auf der Platte liegt: Ändert ein anderer PR eine Karte, bleibt dieser Test grün, und
// discord.yml baut die Seiten nach dem Merge neu. Rot wird er, wenn eine Karte keine Seite hat, eine Zahl fehlt oder dem Bot widerspricht, ein Link oder eine alte
// Adresse ins Leere geht, Titel, Text oder Bild für Google und Discord fehlen oder die Automatik eine Quelle nicht kennt.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const HUB = path.join(__dirname, '..', '..'), rd = f => fs.readFileSync(path.join(HUB, f), 'utf8'), has = f => fs.existsSync(path.join(HUB, f));
let rot = 0;
const T0 = Date.now(), ok = (c, was, mehr = []) => { console.log((c ? '  ok   ' : '  ROT  ') + was + (c ? '' : [mehr].flat().slice(0, 8).map(x => '\n         ' + String(x).slice(0, 260)).join(''))); if (!c) rot++; };
const leer = (was, a) => ok(!a.length, was + (a.length ? ` (${a.length} falsch)` : ''), a);

// Zweiter und dritter Lauf mit den Daten von morgen (morgen.cjs), gestartet am Ende dieser Datei: Die Zusätze hängen beim Lesen an der echten Datei
const MORGEN = process.env.SEITEN_MORGEN ? require('./morgen.cjs')[process.env.SEITEN_MORGEN] : null;
if (MORGEN) {
  const lies = fs.readFileSync, gibt = fs.existsSync, rel = f => path.relative(HUB, path.resolve(String(f))).split(path.sep).join('/'); process.env.SEITEN_HEUTE = MORGEN.heute;
  fs.readFileSync = function (f) { const r = lies.apply(this, arguments), plus = MORGEN.dateien[rel(f)]; return !plus ? r : typeof plus === 'string' ? r + plus : plus(String(r)); }; fs.existsSync = f => MORGEN.bilder.includes(rel(f)) || gibt(f);
}
// Welche Dateien liest der Bau? Vor dem Laden mitschreiben, damit auch die Bausteine aus tools/wissen zählen
const gelesen = new Set(), echt = {};
for (const k of ['readFileSync', 'readdirSync']) { echt[k] = fs[k]; fs[k] = function (f) { const r = path.relative(HUB, path.resolve(String(f))); if (r && !r.startsWith('..')) gelesen.add(r.split(path.sep).join('/')); return echt[k].apply(this, arguments); }; }
const { bau } = require('./build.cjs'), B = bau(); Object.assign(fs, echt);
const { X, out, pages, ITEMS, url, slugs, fehlt } = B, SITE = 'https://fly-high-hub.pages.dev';
const html = p => out.get(p.replace(/^\//, '') + 'index.html'), text = h => X.plain(h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

// ---------- Hat alles eine Seite? Gezählt an der Suche des Hubs, nicht an den eigenen Daten ----------
console.log('Vollständig');
{
  const such = JSON.parse(rd('search/index.json')), art = such.map(e => e.h.match(/^wiki\/(player|memory|bond|school|coach|collection)-(.+)$/)).filter(Boolean), ohne = [];
  for (const [h, k, id] of art) {
    const da = k === 'coach' ? html('coaches/').includes(` id="c${id}"`) : k === 'collection' ? html('collections/').includes(` id="c${id}"`)
      : k === 'school' ? !!html(`schools/${id}/`) : ITEMS[k].some(x => String(x.id) === id) && html(url({ kind: k, id: +id })).includes(`href="/#${h}"`);
    if (!da) ohne.push(h);
  }
  leer(`jeder Artikel des Wikis (${art.length}) hat eine Seite und führt zurück in den Hub`, ohne);
  const c = { console }; c.window = c; vm.createContext(c); vm.runInContext(rd('wiki/lib/hfh-data.js'), c); const roh = c.HFH_RAW, weg = [], zahl = [];
  // jede Zahl aus der Spieltabelle steht auf der Seite, auch die von Memories, Bonds und Coaches
  const werte = (desc, params, h, wo) => { const lv = String(desc).match(/^\s*\[LV\.\s*\{(\d+)\}/i); for (const m of String(desc).matchAll(/\{(\d+)\}/g)) { const v = params && params[+m[1]]; if (v == null || (lv && +lv[1] === +m[1])) continue; if (!h.includes(`<b>${X.esc(v)}`)) zahl.push(`${wo}: ${v}`); } };
  for (const p of roh.characters) { const h = html(url({ kind: 'player', id: p.id })); if (!h) { weg.push(p.name); continue; } for (const [k, s] of Object.entries(p.skills || {})) if (s && s.desc) werte(s.desc, s.params, h, `${p.name} ${k}`); }
  for (const m of roh.memories) werte(m.desc, m.params, html(url({ kind: 'memory', id: m.id })), m.name);
  for (const b of roh.bonds) werte(b.desc, b.params, html(url({ kind: 'bond', id: b.id })), b.name);
  for (const x of roh.coaches) werte(x.desc, x.params, html('coaches/'), x.name);
  leer(`alle ${roh.characters.length} Karten der Spieldaten`, weg); leer('alle Werte der Skills, Resonanzen, Memories, Bonds und Coaches', zahl);
  const nie = pages.filter(p => /\b(undefined|NaN|null|Infinity)\b|\[object |\{\d+\}/.test(text(html(p.path)))).map(p => `${p.path}: ${text(html(p.path)).match(/.{30}(\bundefined|\bNaN|\bnull\b|\bInfinity|\[object |\{\d+\}).{20}/)}`);
  leer('nirgends steht undefined, NaN oder ein leerer Platzhalter', nie);
  // was in Japan anders ist, steht im Hub in HFH_JPCHG (wiki/lib/wiki.js), je Karte, Memory und Bond
  const w = {}; w.window = w; vm.createContext(w); try { vm.runInContext(rd('wiki/lib/wiki.js'), w); } catch (e) {} const J = w.HFH_JPCHG, art3 = [['chars', 'player'], ['mems', 'memory'], ['bonds', 'bond']];
  leer(`was in Japan geändert ist, steht dabei (${art3.map(([k]) => Object.keys(J[k]).length).join(' + ')})`, art3.flatMap(([k, kind]) => Object.keys(J[k]).filter(id => !/<b>(Changed in )?Japan( since [^<]*)?:<\/b>/.test(html(url({ kind, id: +id })))).map(id => `${kind} ${id}`)));
  // Safari liest „2026-12-09Z“ nicht: jeder Zeitpunkt braucht Tag, Uhrzeit und Zone
  leer('jeder Zeitpunkt für die Marken „in 3 Tagen“ ist vollständig', pages.flatMap(p => [...html(p.path).matchAll(/ data-[se]="([^"]*)"/g)].map(m => m[1]).filter(s => s && !/^\d{4}-\d\d-\d\dT\d\d:\d\d(Z|\+09:00)$/.test(s)).slice(0, 1).map(s => `${p.path}: ${s}`)));
  const satz = p => text(html(p.path).replace(/<\/(h\d|p|li|td|th|div)>/g, '$& · '));   // Überschrift und Absatz sind zwei Sätze
  leer('kein Satz behauptet, dass etwas schon läuft (der Bau kennt den Tag nicht, an dem jemand liest)', pages.filter(p => /Global since|\bcurrently\b|right now/i.test(satz(p))).map(p => `${p.path}: ${satz(p).match(/.{0,30}(Global since|currently|right now).{0,20}/i)}`));
  leer('kein Satz mit einer Lücke (zwei Punkte, leere Klammer, „with .“)', pages.flatMap(p => { const h = html(p.path); return [h.match(/<meta name="description" content="([^"]*)">/)[1], ...[...h.matchAll(/<p[^>]*class="(?:h-lead|h-cp)"[^>]*>([\s\S]*?)<\/p>/g)].map(m => m[1])].map(t => X.plain(t.replace(/<[^>]+>/g, '')).trim()).filter(t => /(^|[^.])\.\.($|[^.])|\(\s*\)|[?:,;]\s*[.,;]|\s[.,;:](\s|$)|\b(with|by|for|and|of|to)\s*(\.|$)|  /.test(t)).slice(0, 1).map(t => `${p.path}: ${t}`); }));
  leer('kein japanischer Text auf den englischen Seiten', pages.filter(p => /[\u3040-\u30ff\u3400-\u9fff]/.test(text(html(p.path)))).map(p => `${p.path}: ${text(html(p.path)).match(/.{0,30}[\u3040-\u30ff\u3400-\u9fff].{0,20}/)}`));
}

// ---------- Gleiche Zahlen wie der Bot (discord/wissen.json) ----------
console.log('Gleiche Antwort wie der Bot');
{
  // Frisch aus denselben Bausteinen wie discord/wissen.json. Die Datei selbst darf in einem PR älter sein als die Tierliste, discord.yml baut sie nach dem Merge
  const wi = require('../wissen/wiki.cjs')(HUB), cc = require('../wissen/cc.cjs')(HUB, wi.release), ex = require('../wissen/extra.cjs')(HUB, wi.release);
  const W = [...require('../wissen/rang.cjs').rankings({ cards: new Map(X.D.characters.map(c => [c.id, { name: ex.nm(c.id), rarity: c.rarity, pos: c.pos }])), release: wi.release, made: wi.relMade, cc: cc.tierData, peak: ex.tierData, verdict: () => '' }), ...ex.chunks], chunk = t => W.filter(c => c.kind === 'ranking' && c.title.startsWith(t) && !/all positions/.test(c.title)), P = new Map(X.players.map(p => [`${p.name}|${p.rarity}`, p]));
  const falsch = []; let n = 0;
  for (const c of chunk('CC ranking')) for (const l of c.text.split('\n')) {
    const reg = /^Global: /.test(l) ? 'gl' : /^Japan \(/.test(l) ? 'jp' : ''; if (!reg) continue;
    for (const m of l.replace(/^[^:]*: /, '').split('; ')) {
      const t = m.match(/^(.+?) \((SP|UR|SSR|SR)[^)]*\)(?: ([SABCDEF]))? (\d+(?:\.\d+)?)/), p = t && P.get(`${t[1]}|${t[2]}`); if (!t || !p) { falsch.push(`nicht verstanden: ${m}`); continue; }
      n++; const h = html(url(p)).replace(/\u00a0/g, ' '), v = String(+t[4]);
      if (!h.includes(`<b>${reg === 'gl' ? 'Global' : 'Japan'}</b> ${v} % of the best team`) || (t[3] && !h.includes(`<span class="pg-line"><span class="pg-rank t${t[3]}">${t[3]}</span><span><b>${reg === 'gl' ? 'Global' : 'Japan'}</b>`))) falsch.push(`${m} fehlt auf ${url(p)}`);
    }
  }
  leer(`Club Contest: ${n} Stufen und Prozentwerte`, n > 200 ? falsch : [`nur ${n} Werte gelesen`, ...falsch]);
  const fp = []; let k = 0;
  for (const c of chunk('Peak ranking')) for (const l of c.text.split('\n').filter(x => x.startsWith('- '))) {
    const t = l.match(/^- (.+?) \((SP|UR|SSR|SR|R|N)[^)]*\): (.+)$/), p = t && P.get(`${t[1]}|${t[2]}`); if (!p) { fp.push(`nicht verstanden: ${l}`); continue; }
    const h = html(url(p));
    for (const [, s, st, v] of t[3].matchAll(/(attack|defense) ([SABCDEF]) ([+-][\d.]+)/g)) { k++; const z = (+v > 0 ? '+' : +v < 0 ? '−' : '±') + Math.abs(+v); if (!h.includes(`<span class="pg-rank t${st}">${st}</span><span><b>${s === 'attack' ? 'Attack' : 'Defense'}</b> ${z} points`)) fp.push(`${p.name}: ${s} ${st} ${v}`); }
  }
  leer(`Peak Challenge: ${k} Stufen und Punkte`, k > 200 ? fp : [`nur ${k} Werte gelesen`, ...fp]);
  // Neue Bestteams seit der Rechnung der Liste: dieselben Angaben wie Bot und CC-Seite, sonst passt „100,4 % des besten Teams“ nicht zu /best-teams/
  const seit = cc.since || {}, ohne = [], glatt = f => html(f).replace(/<[^>]+>/g, '').replace(/\u00a0/g, ' ');
  for (const [reg, name] of [['gl', 'Global'], ['jp', 'Japan']]) {
    const N = seit[reg], lang = `new best teams on ${name === 'Japan' ? 'the Japanese server' : name}`, kurz = `${name}: compared with the best teams before`;
    for (const f of ['tier-list/club-contest/', ...(reg === 'gl' ? ['tier-list/'] : [])]) if (glatt(f).includes(lang) !== !!N || (N && !glatt(f).includes(`${N.from} to ${N.to} % stronger`))) ohne.push(`${f}: Hinweis zu ${name} ${N ? 'fehlt' : 'zu viel'}`);
    for (const p of X.players) { const soll = !!(N && p.cc[reg]); if (glatt(url(p)).includes(kurz) !== soll) ohne.push(`${url(p)}: Hinweis zu ${name} ${soll ? 'fehlt' : 'zu viel'}`); }
  }
  leer(`Neuere Bestteams als die Tierliste (${Object.keys(seit).join(', ') || 'keine'}): Hinweis an jeder Prozentzahl`, ohne);
  const bt = html('best-teams/'), reihe = id => { const s = bt.slice(bt.indexOf(`<section class="pg-sec" id="${id}">`)); return s.slice(0, s.indexOf('<section class="pg-sec"', 9) > 0 ? s.indexOf('<section class="pg-sec"', 9) : undefined).split('Defense teams').map(x => [...x.matchAll(/<h4>No\. (\d+)<\/h4>/g)].map(m => +m[1]).join()); };
  leer('Beste Peak-Teams: je Region und Seite die Plätze 1, 2 und 3', ['peak-global', 'peak-japan'].flatMap(id => reihe(id).filter(r => r !== '1,2,3').map(r => `${id}: ${r}`)));
  const jpTop = W.filter(c => c.kind === 'peak-team').flatMap(c => [...c.text.matchAll(/JP (attack|defense) team #([123])\b/g)].map(() => c)).length; ok(jpTop >= 6, 'der Bot kennt dieselben sechs Japan-Teams');
  // Ein Bond wirkt nur, solange alle Karten zugleich auf dem Feld stehen
  const probe = { slots: [1, 2, 3, 4, 5, 6].map(id => ({ s: id, id })), li: { id: 7 }, subs: [{ in: 8, out: 1, after: 1 }, { in: 9, out: 2, after: 1 }, { in: 10, out: 9, after: 4 }], bench: [11] }, zus = ids => X.together(probe, ids);
  ok(zus([1, 2]) && zus([8, 9]) && zus([3, 10]) && zus([4, 7]) && !zus([1, 8]) && !zus([2, 9]) && !zus([9, 10]) && !zus([1, 11]), 'Teams bei einem Bond: nur wenn alle Karten einmal zusammen auf dem Feld stehen');
  const lib = X.players.filter(p => p.cc.gl && p.cc.gl.t === 'L').length; ok(lib > 5, `Liberos haben ihre eigene Reihe (${lib})`);
}

// ---------- Google und Discord: Titel, Text, Bild ----------
console.log('Für Google und Discord');
{
  const titel = new Map(), beschr = new Map(), f = [], bild = [], lang = [];
  for (const p of pages) {
    const h = html(p.path), g = re => { const m = h.match(re); return m ? X.plain(m[1]) : ''; }, t = g(/<title>([^<]*)<\/title>/), d = g(/<meta name="description" content="([^"]*)">/), im = g(/<meta property="og:image" content="([^"]*)">/);
    if ((h.match(/<h1[ >]/g) || []).length !== 1) f.push(`${p.path}: nicht genau eine Hauptüberschrift`);
    if (g(/<link rel="canonical" href="([^"]*)">/) !== `${SITE}/${p.path}` || g(/<meta property="og:url" content="([^"]*)">/) !== `${SITE}/${p.path}`) f.push(`${p.path}: canonical oder og:url falsch`);
    if (!/^<!DOCTYPE html>\n<html lang="en"/.test(h) || !/<meta name="viewport"/.test(h) || !g(/<meta property="og:title" content="([^"]*)">/) || !g(/<meta property="og:description" content="([\s\S]*?)">/)) f.push(`${p.path}: Kopf unvollständig`);
    if (t.length < 15 || t.length > 110 || d.length < 45 || d.length > 230) lang.push(`${p.path}: Titel ${t.length}, Beschreibung ${d.length} Zeichen`);
    if (titel.has(t)) f.push(`${p.path}: gleicher Titel wie ${titel.get(t)}`); titel.set(t, p.path); if (beschr.has(d)) f.push(`${p.path}: gleiche Beschreibung wie ${beschr.get(d)}`); beschr.set(d, p.path);
    const file = decodeURIComponent(im.replace(SITE + '/', '').split('?')[0]); if (!im.startsWith(SITE + '/') || !has(file)) bild.push(`${p.path}: ${im}`);
    for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch (e) { f.push(`${p.path}: Angaben für Google kaputt`); }
    if (/<script(?![^>]*(src=|ld\+json))[^>]*>|\son[a-z]+="|\sstyle="/.test(h)) f.push(`${p.path}: Skript oder Stil mitten in der Seite (Schutz-Regel)`);
    if (h.length > 400e3) f.push(`${p.path}: ${Math.round(h.length / 1024)} KB`);
  }
  leer(`${pages.length} Seiten: eigener Titel, eigene Beschreibung, eine Hauptüberschrift, richtige Adresse, kein Skript im Text`, f); leer('Titel und Beschreibung passen in die Vorschau', lang); leer('jedes Vorschaubild liegt auf der Platte', bild);
  if (fehlt.length) console.log(`  Hinweis: ${fehlt.length} Vorschaubilder fehlen noch oder sind älter als die Daten, dort steht so lange das Bild aus dem Spiel (discord.yml malt sie nach dem Merge)`);
  const map = out.get('sitemap.xml'), locs = [...map.matchAll(/<loc>([^<]+)<\/loc><lastmod>(\d{4}-\d\d-\d\d)<\/lastmod>/g)].map(m => m[1].replace(SITE + '/', ''));
  leer(`Sitemap: ${locs.length} Adressen, jede Seite genau einmal`, [...pages.filter(p => locs.filter(l => l === p.path).length !== 1).map(p => p.path), ...locs.filter(l => !out.has(l + 'index.html') && !has(l + 'index.html'))]);
  const am = t => { const heute = process.env.SEITEN_HEUTE; process.env.SEITEN_HEUTE = t; const r = bau().out; if (heute == null) delete process.env.SEITEN_HEUTE; else process.env.SEITEN_HEUTE = heute; return r; };
  // Noch einmal bauen, ein paar Jahrzehnte später und auf dem Stand von eben: Ein neues Datum bekommt nur, was anders aussieht
  const lies = fs.readFileSync, st = path.join(HUB, 'tools', 'seiten', 'stand.json'); fs.readFileSync = function (f) { return path.resolve(String(f)) === st ? out.get('tools/seiten/stand.json') : lies.apply(this, arguments); };
  const neu = am('2099-01-01'); fs.readFileSync = lies; const tag = (o, p) => (o.get('sitemap.xml').match(new RegExp(`${SITE}/${p.path}</loc><lastmod>([^<]*)`)) || [])[1], anders = pages.filter(p => neu.get(p.path + 'index.html') !== out.get(p.path + 'index.html'));
  leer(`das Datum in der Sitemap ändert sich nur mit dem Inhalt (${pages.length - anders.length} Seiten bleiben gleich)`, pages.filter(p => tag(neu, p) !== (anders.includes(p) ? '2099-01-01' : tag(out, p))).map(p => `${p.path}: ${tag(out, p)} → ${tag(neu, p)}`));
  // Release-Plan: „kommt“ und „schon da“ am Bautag. Als erschienen zählt nur ein Termin aus den Spieldaten, eine Schätzung ist auch nach ihrem Tag noch keine Karte
  const plan = X.players.filter(p => p.rel && (p.rel.gl || p.rel.glEst)), nachTag = (s, n) => new Date(Date.parse(s.slice(0, 10)) + n * 864e5).toISOString().slice(0, 10), spaet = [...new Set(plan.filter(p => p.rel.gl).map(p => p.rel.gl.slice(0, 10)))].sort().slice(-3), schaetz = plan.filter(p => !p.rel.gl).map(p => p.rel.glEst).sort()[0], daneben = [];
  const tage = [...new Set([...spaet, ...(schaetz ? [nachTag(schaetz, 1)] : []), '2099-01-01'])];
  for (const t of tage) {
    const h = am(t).get('release-plan/index.html'), d = h.match(/<meta name="description" content="([^"]*)">/)[1], k = h.indexOf('id="out"'), kommt = h.slice(0, k), da = h.slice(k), in_ = (x, p) => x.includes(`<a href="${url(p)}">`);
    for (const p of plan) { const raus = !!p.rel.gl && p.rel.gl.slice(0, 10) <= t; if (in_(kommt, p) === raus || in_(da, p) !== raus) daneben.push(`am ${t} steht ${p.name} (${p.rel.gl || 'geschätzt ' + p.rel.glEst}) auf der falschen Seite`); if ((raus || (p.rel.gl || p.rel.glEst).slice(0, 10) <= t) && d.includes(X.esc(p.name) + ': ')) daneben.push(`am ${t} nennt die Beschreibung ${p.name} noch als Nächstes`); }
  }
  leer(`der Release-Plan trennt richtig, was kommt und was da ist (geprüft für ${tage.join(', ')})`, daneben);
}

// ---------- Links und alte Adressen ----------
console.log('Links und alte Adressen');
{
  const src = rd('index.html'), PAGES = vm.runInNewContext('(' + src.match(/const PAGES = (\{[\s\S]*?\n\});/)[1] + ')'), tote = [], hubs = [], kinder = new Map();
  const CF = require('./cloudflare.cjs')(out.get('_redirects')), fest = CF.fest;
  const da = p => out.has(p.slice(1) + 'index.html') || (p.endsWith('/') ? has(p.slice(1) + 'index.html') : has(p.slice(1)) && ((MORGEN && MORGEN.bilder.includes(p.slice(1))) || fs.statSync(path.join(HUB, p)).isFile()));
  const anker = (p, a) => (out.get(p.slice(1) + 'index.html') || (has(p.slice(1) + 'index.html') ? rd(p.slice(1) + 'index.html') : '')).includes(` id="${a}"`);
  const nrs = { player: new Set(X.players.map(p => String(p.id))), memory: new Set(X.memories.map(p => String(p.id))), bond: new Set(X.bonds.map(p => String(p.id))) }, gut = new Set();
  const zumHub = h => {   // Ziel in der Hülle: #wiki/player-1101, #cc/potentials/1101, #me/compare/1101, #cc/lineup …
    const m = h.match(/^(\w+)\/(.+)$/); if (!m) return false; const [, app, s] = m; if (PAGES[app] && PAGES[app].includes(s)) return true;
    const a = s.match(/^(player|memory|bond)-(\d+)$/); if (a) return app === 'wiki' && nrs[a[1]].has(a[2]);
    if (app === 'wiki' && s.startsWith('school-')) return JSON.parse(rd('search/index.json')).some(e => e.h === h);
    const cmp = s.match(/^compare\/(\d+)$/); if (cmp) return app === 'me' && PAGES.me.includes('compare') && nrs.player.has(cmp[1]);
    const pot = s.match(/^potentials\/(\d+)$/); return !!pot && (app === 'cc' || app === 'peak') && nrs.player.has(pot[1]);
  };
  for (const p of pages) {
    const h = html(p.path), hin = new Set(); kinder.set('/' + p.path, hin);
    for (const [, u0] of h.matchAll(/ (?:href|src|action)="([^"]*)"/g)) {
      const u = X.plain(u0); if (/^https?:/.test(u)) { if (!u.startsWith(SITE + '/')) { if (!new RegExp(`href="${u0.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*rel="noopener"`).test(h)) tote.push(`${p.path}: fremder Link ohne rel ${u}`); } continue; }
      const key = u.startsWith('#') ? '/' + p.path + u : u; if (gut.has(key)) { if (key.endsWith('/') || key.includes('/#')) hin.add(key.split('#')[0]); continue; }
      const [q, a] = key.split('#'), z = q.split('?')[0];
      if (z === '/' && a) { if (!zumHub(decodeURIComponent(a))) { hubs.push(`${p.path}: /#${a}`); continue; } } else if (!da(z) || (a && !anker(z, a))) { tote.push(`${p.path}: ${key}${fest.has(z) ? ' (Weiterleitung statt Ziel)' : ''}`); continue; }
      gut.add(key); hin.add(z);
    }
  }
  leer('jeder Link und jedes Bild auf den Seiten führt zu etwas, das es gibt', tote); leer('jeder Weg in den Hub trifft eine echte Hub-Seite', hubs);
  // von der Startseite aus: Fußzeile des Wikis (FEST) und die Links ohne Skript in index.html
  const start = [...src.slice(src.indexOf('<noscript>')).matchAll(/href="(\/[a-z-]+\/)"/g)].map(m => m[1]), fuss = JSON.parse(rd('wiki/lib/wiki.js').match(/const FEST = (\[[^\]]*\])/)[1]).map(p => `/${p}/`);
  leer('Fußzeile der Startseite und die Links ohne Skript führen auf feste Seiten', [...start, ...fuss].filter(p => !out.has(p.slice(1) + 'index.html')));
  for (const [wer, von] of [['Startseite', start], ['Fußzeile', fuss]]) { const seen = new Set(von), q = [...von]; while (q.length) for (const n of kinder.get(q.pop()) || []) if (!seen.has(n) && kinder.has(n)) { seen.add(n); q.push(n); } leer(`über die ${wer} erreicht man alle Seiten`, pages.filter(p => !seen.has('/' + p.path)).map(p => p.path)); }
  // Weiterleitungen, gelesen wie von Cloudflare (cloudflare.cjs). Sie gelten auch dann, wenn dort eine Datei läge
  leer('Cloudflare nimmt jede Weiterleitung an', CF.weg); ok(fest.size < 1900 && CF.beweglich.length < 90, `Weiterleitungen: ${fest.size} feste, ${CF.beweglich.length} mit Platzhalter, mit Abstand zu den Grenzen`);
  const fn = fs.readdirSync(path.join(HUB, 'functions')).filter(d => !d.startsWith('_')), wild = [...out.get('_redirects').matchAll(/^\/([^\s/]+)\/\* /gm)].map(m => m[1]);
  // A file route protects that path, not sibling assets. Keep namespaces with middleware
  // or parameter routes reserved, and check top-level files as well as subdirectories.
  const collides = a => {
    const [, first, second] = a.split('/');
    if (!second && fn.includes(first + '.js')) return true;
    if (!fn.includes(first)) return false;
    const entries = fs.readdirSync(path.join(HUB, 'functions', first));
    return !second || entries.some(e => e.startsWith('_middleware') || e.includes('[') ||
      e === second || e === second + '.js' || e === second + '.ts');
  };
  ok(collides('/peak/peak-pot-data.js') && collides('/pot/data.js') && collides('/peak') &&
    !collides('/peak/img/card.png'), 'Datenzugriff und Bildpfade sind getrennt');
  leer('keine verdeckt eine Seite oder einen Dienst, jedes Ziel ist da', [...[...fest].flatMap(([a, [z, c]]) => [da(a) || da(a.replace(/\/?$/, '/')) ? `${a}: dort liegt eine Seite` : '', !da(z) ? `${a} → ${z}: Ziel fehlt` : '', c !== 301 && c !== 302 ? `${a}: ${c}` : '', collides(a) ? `${a}: gehört zu functions/` : '']), ...wild.map(o => (has(o) || out.has(o + '/index.html') || fn.includes(o) ? `/${o}/*: verdeckt einen Ordner` : ''))].filter(Boolean));
  const weit = p => { let n = 0; for (let z; n < 4 && (z = CF.ziel(p)); n++) p = z[0]; return [p, n]; }, arten = { player: 'players', memory: 'memories', bond: 'bonds' };
  const eigene = out.get('_redirects').split('# --- Feste Seiten (')[1].split('# --- Ende')[0].split('\n').filter(l => l.startsWith('/')).map(l => l.split(' ')[0]);   // andere Abschnitte gehören anderen Werkzeugen
  leer('was man rät oder abkürzt, kommt an, mit und ohne Schrägstrich am Ende', [...eigene, ...wild.flatMap(o => [`/${o}/`, ...(o === 'character' || o === 'characters' || o === 'player' ? [url(X.players[0]).replace('/players/', `/${o}/`), `/${o}/${X.players[0].id}`] : [])])].flatMap(a => [a.replace(/\/$/, ''), a.replace(/\/?$/, '/')]).map(a => [a, ...weit(a)]).filter(([, z, n]) => !n || n > 2 || !(da(z) || da(z + '/'))).map(x => x.join(' → ')));
  leer('jede Nummer aus dem Spiel führt auf ihre Seite (/players/5001)', Object.entries(arten).flatMap(([k, d]) => ITEMS[k].filter(x => [`/${d}/${x.id}`, `/${d}/${x.id}/`].some(a => (CF.ziel(a) || [])[0] !== url(x))).map(x => `${k} ${x.id}`)));
  // Adressen bleiben: Was einmal in slugs.json auf main stand, darf nicht verschwinden oder anders heißen
  const stand = JSON.parse(rd('tools/seiten/slugs.json')); leer('keine vergebene Adresse hat sich geändert', Object.entries(stand).flatMap(([k, m]) => Object.entries(m).filter(([id, s]) => slugs[k][id] !== s).map(([id, s]) => `${k} ${id}: ${s} → ${slugs[k][id]}`)));
  const probe = require('./adressen.cjs')({ ...X, banners: [...X.banners, { kind: 'banner', id: '', name: '新しい祭り', runs: { gl: [], jp: [{ id: 9999, s: '2099-01-01T12:00' }] } }] }, slugs);
  ok(probe.slugs.banner.jp9999 === 'banner-jp9999', 'auch ein Name ohne lateinische Buchstaben ergibt eine Adresse', probe.slugs.banner.jp9999);
  const M = require('./bilder.cjs').merken, m1 = M && M({ a: '1', b: '1', c: '1' }, { a: '2', b: '2', d: '2' }, new Set(['a'])); ok(M && JSON.stringify(m1) === '{"a":"2","b":"1"}', 'Vorschaubilder: nur wirklich gemalte gelten als neu', JSON.stringify(m1));
  leer('gültige, eindeutige Adressen', Object.values(slugs).flatMap(m => { const v = Object.values(m); return v.filter((s, i) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) || v.indexOf(s) !== i); }));
  const teilen = [...rd('tools/share/make.cjs').match(/const FEST = \{([\s\S]*?)\};/)[1].matchAll(/'([^']+)': '([^']+)'/g)].map(m => [m[1], m[2]]);
  leer(`die ${teilen.length} alten Teilen-Seiten (/wiki/players/ …) nennen Google die neue Seite und leiten weiter in den Hub`, teilen.filter(([a, z]) => { const h = rd(a + '/index.html'); return !out.has(z + '/index.html') || !h.includes(`<link rel="canonical" href="${SITE}/${z}/">`) || !h.includes(`url=/#${a}"`); }).map(x => x.join(' → ')));
}

// ---------- Automatik ----------
console.log('Automatik');
{
  const yml = rd('.github/workflows/discord.yml'), muster = yml.slice(yml.indexOf('paths:'), yml.indexOf('workflow_dispatch')).split('\n').map(l => l.match(/^\s+- (\S+)$/)).filter(Boolean).map(m => new RegExp('^' + m[1].replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '§').replace(/\*/g, '[^/]*').replace(/§/g, '.*') + '$'));
  const eigen = new Set(['img/og/index.json', 'cc/data', '_redirects']);   // entsteht erst hier / Ordner, dessen Dateien einzeln dabei sind / der Bau schreibt darin nur seine eigenen Abschnitte neu
  leer('jede Datei, aus der die Seiten entstehen, startet den Neubau (discord.yml)', [...gelesen].filter(f => !eigen.has(f) && !muster.some(re => re.test(f) || re.test(f + '/x'))));
  const bauen = yml.slice(yml.indexOf("cat > /tmp/bauen.sh"), yml.indexOf('bash /tmp/bauen.sh'));
  ok(/node tools\/seiten\/build\.cjs\n[\s\S]*--bilder[\s\S]*node tools\/seiten\/bilder\.cjs[\s\S]*node tools\/seiten\/build\.cjs\n[\s\S]*seiten-test\.cjs[\s\S]*git add \$\(node tools\/seiten\/build\.cjs --liste\)/.test(bauen), 'der Neubau malt fehlende Bilder, prüft das Ergebnis und speichert alles, was entsteht');
  ok(/if bash \/tmp\/seiten\.sh; then/.test(bauen) && /if: always\(\)[\s\S]{0,200}seiten-rot/.test(yml), 'ein Fehler in den festen Seiten hält Bot, Suche und Kalender nicht auf, wird aber gemeldet');
  const noch = [...out].filter(([f, s]) => !has(f) || rd(f) !== s).length; if (noch) console.log(`  Hinweis: ${noch} Dateien auf der Platte sind älter als die Daten: node tools/seiten/build.cjs (nach dem Merge macht es discord.yml)`);
}
if (MORGEN && MORGEN.pruef) { console.log('Zusätze von morgen'); MORGEN.pruef(B, ok, require('./cloudflare.cjs')(out.get('_redirects'))); }
// ---------- Die Daten von morgen: noch einmal alles, mit Bannern ohne Karte, vielen Codes, langen Namen (viel) und ohne Codes und Termine (leer) ----------
if (!MORGEN) {
  console.log('Mit den Daten von morgen (morgen.cjs)');
  for (const wie of ['viel', 'leer']) { const r = require('child_process').spawnSync(process.execPath, [__filename], { env: { ...process.env, SEITEN_MORGEN: wie }, encoding: 'utf8' }), aus = `${r.stdout}\n${r.stderr}`.split('\n'), i = aus.findIndex(l => /ROT|Error:/.test(l)); ok(r.status === 0, `der Neubau hält nicht an und alle Prüfungen bleiben grün: ${wie}`, i < 0 ? aus.slice(-8) : aus.slice(i, i + 12).map(l => l.trim())); }
}
console.log(rot ? `\n${rot} rot` : `\nalles ok (${((Date.now() - T0) / 1000).toFixed(1)} s)`); process.exitCode = rot ? 1 : 0;
