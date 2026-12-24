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
  leer('kein japanischer Text auf den englischen Seiten', pages.filter(p => /[\u3040-\u30ff\u3400-\u9fff]/.test(text(html(p.path)))).map(p => `${p.path}: ${text(html(p.path)).match(/.{0,30}[\u3040-\u30ff\u3400-\u9fff].{0,20}/)}`));
}

// ---------- Gleiche Zahlen wie der Bot (discord/wissen.json) ----------
console.log('Gleiche Antwort wie der Bot');
{
  const W = JSON.parse(rd('discord/wissen.json')).hub.chunks, chunk = t => W.filter(c => c.kind === 'ranking' && c.title.startsWith(t) && !/all positions/.test(c.title)), P = new Map(X.players.map(p => [`${p.name}|${p.rarity}`, p]));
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
  const heute = process.env.SEITEN_HEUTE; process.env.SEITEN_HEUTE = '2099-01-01'; const neu = bau().out.get('sitemap.xml'); if (heute == null) delete process.env.SEITEN_HEUTE; else process.env.SEITEN_HEUTE = heute;
  const alt = JSON.parse(rd('tools/seiten/stand.json')), gleich = pages.filter(p => alt[p.path] && JSON.parse(out.get('tools/seiten/stand.json'))[p.path][0] === alt[p.path][0]).filter(p => neu.includes(`${SITE}/${p.path}</loc><lastmod>2099`));
  leer('das Datum in der Sitemap ändert sich nur mit dem Inhalt', gleich.map(p => p.path));
}

// ---------- Links und alte Adressen ----------
console.log('Links und alte Adressen');
{
  const src = rd('index.html'), PAGES = vm.runInNewContext('(' + src.match(/const PAGES = (\{[\s\S]*?\n\});/)[1] + ')'), tote = [], hubs = [], kinder = new Map();
  const RED = out.get('_redirects').split('\n').filter(l => l && !l.startsWith('#')).map(l => l.split(' ')), fest = new Map(RED.filter(r => !r[0].includes(':')).map(r => [r[0], r[1]]));
  const da = p => out.has(p.slice(1) + 'index.html') || (p.endsWith('/') ? has(p.slice(1) + 'index.html') : has(p.slice(1)) && fs.statSync(path.join(HUB, p)).isFile());
  const anker = (p, a) => (out.get(p.slice(1) + 'index.html') || (has(p.slice(1) + 'index.html') ? rd(p.slice(1) + 'index.html') : '')).includes(` id="${a}"`);
  const nrs = { player: new Set(X.players.map(p => String(p.id))), memory: new Set(X.memories.map(p => String(p.id))), bond: new Set(X.bonds.map(p => String(p.id))) }, gut = new Set();
  const zumHub = h => {   // Ziel in der Hülle: #wiki/player-1101, #cc/potentials/1101, #cc/lineup …
    const m = h.match(/^(\w+)\/(.+)$/); if (!m) return false; const [, app, s] = m; if (PAGES[app] && PAGES[app].includes(s)) return true;
    const a = s.match(/^(player|memory|bond)-(\d+)$/); if (a) return app === 'wiki' && nrs[a[1]].has(a[2]);
    if (app === 'wiki' && s.startsWith('school-')) return JSON.parse(rd('search/index.json')).some(e => e.h === h);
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
  // Weiterleitungen: Cloudflare Pages liest 2.000 feste und 100 mit Platzhalter, feste vor Platzhaltern, und nimmt sie auch dann, wenn dort eine Datei läge
  const falsch = RED.filter(r => r.length !== 3 || !/^30[12]$/.test(r[2]) || !/^\/[^\s]*$/.test(r[0]) || !r[1].startsWith('/')).map(r => r.join(' ')), wild = RED.filter(r => r[0].includes(':') || r[0].includes('*')), erste = RED.findIndex(r => r[0].includes(':'));
  ok(!falsch.length && RED.length - wild.length < 1900 && wild.length < 90, `Weiterleitungen: ${RED.length - wild.length} feste, ${wild.length} mit Platzhalter, unter den Grenzen von Cloudflare`, falsch);
  const fn = fs.readdirSync(path.join(HUB, 'functions')).filter(d => !d.startsWith('_'));
  leer('keine verdeckt eine Seite, einen Dienst oder eine andere Weiterleitung, jedes Ziel ist da', RED.flatMap(([a, z]) => { const r = [], o = a.split('/')[1]; if (!a.includes(':') && (da(a) || da(a.replace(/\/?$/, '/')))) r.push(`${a}: dort liegt eine Seite`); if (a.includes(':') && (has(o) || out.has(o + '/index.html'))) r.push(`${a}: verdeckt den Ordner ${o}`); if (fn.includes(o)) r.push(`${a}: gehört zu functions/`);
    if (!a.includes(':') && !da(z)) r.push(`${a} → ${z}: Ziel fehlt`); if (fest.has(z) || fest.has(z.replace(/\/$/, ''))) r.push(`${a} → ${z}: zwei Sprünge`); return r; }));
  ok(new Set(RED.map(r => r[0])).size === RED.length && erste > 0, 'keine Adresse steht doppelt');
  leer('jede Nummer aus dem Spiel führt auf ihre Seite (/players/5001)', ['player', 'memory', 'bond'].flatMap(k => ITEMS[k].filter(x => fest.get(`/${{ player: 'players', memory: 'memories', bond: 'bonds' }[k]}/${x.id}`) !== url(x)).map(x => `${k} ${x.id}`)));
  // Adressen bleiben: Was einmal in slugs.json auf main stand, darf nicht verschwinden oder anders heißen
  const stand = JSON.parse(rd('tools/seiten/slugs.json')); leer('keine vergebene Adresse hat sich geändert', Object.entries(stand).flatMap(([k, m]) => Object.entries(m).filter(([id, s]) => slugs[k][id] !== s).map(([id, s]) => `${k} ${id}: ${s} → ${slugs[k][id]}`)));
  leer('gültige, eindeutige Adressen', Object.values(slugs).flatMap(m => { const v = Object.values(m); return v.filter((s, i) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) || v.indexOf(s) !== i); }));
  const teilen = [...rd('tools/share/make.cjs').match(/const FEST = \{([\s\S]*?)\};/)[1].matchAll(/'([^']+)': '([^']+)'/g)].map(m => [m[1], m[2]]);
  leer(`die ${teilen.length} alten Teilen-Seiten (/wiki/players/ …) nennen Google die neue Seite und leiten weiter in den Hub`, teilen.filter(([a, z]) => { const h = rd(a + '/index.html'); return !out.has(z + '/index.html') || !h.includes(`<link rel="canonical" href="${SITE}/${z}/">`) || !h.includes(`url=/#${a}"`); }).map(x => x.join(' → ')));
}

// ---------- Automatik ----------
console.log('Automatik');
{
  const yml = rd('.github/workflows/discord.yml'), muster = yml.slice(yml.indexOf('paths:'), yml.indexOf('workflow_dispatch')).split('\n').map(l => l.match(/^\s+- (\S+)$/)).filter(Boolean).map(m => new RegExp('^' + m[1].replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '§').replace(/\*/g, '[^/]*').replace(/§/g, '.*') + '$'));
  const eigen = new Set(['img/og/index.json', 'cc/data']);   // entsteht erst hier / Ordner, dessen Dateien einzeln dabei sind
  leer('jede Datei, aus der die Seiten entstehen, startet den Neubau (discord.yml)', [...gelesen].filter(f => !eigen.has(f) && !muster.some(re => re.test(f) || re.test(f + '/x'))));
  const bauen = yml.slice(yml.indexOf("cat > /tmp/bauen.sh"), yml.indexOf('bash /tmp/bauen.sh'));
  ok(/node tools\/seiten\/build\.cjs\n[\s\S]*--bilder[\s\S]*node tools\/seiten\/bilder\.cjs\n\s*node tools\/seiten\/build\.cjs\n[\s\S]*git add \$\(node tools\/seiten\/build\.cjs --liste\)/.test(bauen), 'der Neubau malt fehlende Bilder und speichert alles, was entsteht');
  const noch = [...out].filter(([f, s]) => !has(f) || rd(f) !== s).length; if (noch) console.log(`  Hinweis: ${noch} Dateien auf der Platte sind älter als die Daten: node tools/seiten/build.cjs (nach dem Merge macht es discord.yml)`);
}
console.log(rot ? `\n${rot} rot` : `\nalles ok (${((Date.now() - T0) / 1000).toFixed(1)} s)`); process.exitCode = rot ? 1 : 0;
