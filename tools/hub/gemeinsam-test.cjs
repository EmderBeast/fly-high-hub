// Was CC und Peak beide brauchen, liegt nur einmal im Repo (23.12.2026, zuerst die 3D-Dateien in /3d/). Aufruf:
//   node tools/hub/gemeinsam-test.cjs [Hub-Ordner]      (ohne npm-Pakete, ohne Browser, wenige Sekunden)
// 1. keine Datei über 50 KB liegt mit gleichem Inhalt in cc/ und in peak/
// 2. jede Adresse, die der 3D-Zeichner laden kann (alle Modelle, Halle, Bewegungen), gibt es; CC und Peak nehmen dieselbe,
//    sonst lädt ein Browser alles zweimal. Ebenso jede Datei, die die CC-Seite erst bei Bedarf holt (HFH.lazy), und jedes
//    ausgelagerte Bild (img/x/<Prüfsumme>) beider Seiten
// 3. _redirects: Cloudflare nimmt jede Zeile an, jedes Ziel gibt es, keine Regel verdeckt eine vorhandene Datei oder zeigt
//    auf eine andere Regel; die alten 3D-Adressen kommen an der neuen Datei an
// 4. _headers: für ein Modell gilt genau eine Cache-Regel, mindestens 7 Tage
// 5. sw.js: ein Modell kommt beim zweiten Mal aus dem Cache; Halle und Bewegungen (kein ?r=… im Namen) fragen das Netz und
//    kommen ohne Netz aus dem Cache
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), HOST = 'https://hub.test', MAX = 50 * 1024;
let bad = 0;
const ok = (name, list) => { const l = [].concat(list || []).filter(Boolean); console.log((l.length ? 'FEHLER ' : 'ok     ') + name); l.slice(0, 12).forEach(x => console.log('         ' + x)); if (l.length > 12) console.log(`         … und ${l.length - 12} weitere`); if (l.length) bad++; };
const read = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return null; } };
const isFile = p => { try { return fs.statSync(path.join(ROOT, p)).isFile(); } catch (e) { return false; } };
const isDir = p => { try { return fs.statSync(path.join(ROOT, p)).isDirectory(); } catch (e) { return false; } };
const mb = n => (n / 1e6).toFixed(1) + ' MB';

// ---------------------------------------------------------------- 1. doppelte Dateien
const files = d => { const out = []; const w = p => { for (const e of fs.readdirSync(path.join(ROOT, p), {withFileTypes: true})) if (e.name !== '.git' && e.name !== 'node_modules') e.isDirectory() ? w((p ? p + '/' : '') + e.name) : out.push((p ? p + '/' : '') + e.name); }; if (isDir(d)) w(d); return out; };
{
  const sum = new Map();
  for (const f of files('cc')) if (fs.statSync(path.join(ROOT, f)).size > MAX) sum.set(crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex'), f);
  const twice = []; let n = 0;
  for (const f of files('peak')) { const s = fs.statSync(path.join(ROOT, f)).size; if (s <= MAX) continue; const h = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex'); if (sum.has(h)) { twice.push(`${sum.get(h)} = ${f} (${mb(s)})`); n += s; } }
  ok('keine Datei über 50 KB doppelt in cc/ und peak/' + (n ? ` (jetzt ${twice.length}, ${mb(n)})` : ''), twice);
}

// ---------------------------------------------------------------- _redirects lesen (Regeln: developers.cloudflare.com/pages/configuration/redirects)
const redirectsText = read('_redirects'), rules = [], broken = [];
(redirectsText || '').split('\n').forEach((line, i) => {
  if (!line.trim() || /^\s*#/.test(line)) return;
  const t = line.trim().split(/\s+/), at = `Zeile ${i + 1}: ${line.trim()}`;
  if (t.length < 2 || t.length > 3) return broken.push(at + ' (genau zwei oder drei Angaben, Kommentare nur in eigener Zeile)');
  if (line.length > 1000) broken.push(at.slice(0, 80) + '… (höchstens 1.000 Zeichen je Zeile)');
  const r = {from: t[0], to: t[1], code: +(t[2] || 302), at, dyn: /\*|:[A-Za-z]/.test(t[0])};
  if (!/^\//.test(r.from) || (r.from.match(/\*/g) || []).length > 1) broken.push(at + ' (Quelle beginnt mit / und hat höchstens einen Stern)');
  if (![200, 301, 302, 303, 307, 308].includes(r.code)) broken.push(at + ' (Code)');
  if (rules.some(x => x.from === r.from)) broken.push(at + ' (Quelle steht zweimal da)');
  if (!r.dyn && rules.some(x => x.dyn)) broken.push(at + ' (feste Regeln gehören vor die mit * oder :name, sonst zählen sie bei Cloudflare zu den 100 Platzhalter-Regeln)');
  const names = []; r.re = new RegExp('^' + r.from.split('*').map(x => x.replace(/[-/\\^$+?.()|[\]{}]/g, '\\$&').replace(/:([A-Za-z]\w*)/g, (m, n) => { names.push(n); return '([^/]+)'; })).join('(.*)') + '$');
  if (r.from.includes('*')) names.splice((r.from.split('*')[0].match(/:[A-Za-z]\w*/g) || []).length, 0, 'splat');
  r.go = p => { const m = r.re.exec(p); return m ? r.to.replace(/:([A-Za-z]\w*)/g, (x, n) => names.includes(n) ? m[names.indexOf(n) + 1] : x) : null; };
  rules.push(r);
});
const hit = p => rules.find(r => !r.dyn && r.from === p) || rules.find(r => r.dyn && r.re.test(p));
// so liefert Cloudflare Pages eine Adresse aus: Datei, Ordner mit index.html, Name ohne .html oder eine Function ([id] = ein Teil, [[path]] = Rest)
const fns = files('functions').filter(f => /\.js$/.test(f)).map(f => new RegExp('^' + f.slice(9, -3).replace(/\/index$/, '').split('/').map(x => /^\[\[/.test(x) ? '.*' : /^\[/.test(x) ? '[^/]+' : x.replace(/[-.]/g, '\\$&')).join('/') + '$'));
const served = p => { p = decodeURIComponent(p.replace(/[?#].*$/, '')); const s = p.replace(/^\//, ''); return isFile(s) || isFile(s.replace(/\/?$/, s ? '/' : '') + 'index.html') || isFile(s + '.html') || fns.some(r => r.test(p)); };

// ---------------------------------------------------------------- 2. Adressen des 3D-Zeichners und der nachgeladenen Teile
const addr = (base, u) => new URL(u, HOST + base).href.slice(HOST.length);
const miss = u => { const p = u.replace(/\?.*$/, ''); const r = hit(p); return r ? `${u}: geht über eine Weiterleitung (${r.at})` : !isFile(p.slice(1)) ? `${u}: gibt es nicht` : null; };
function urls3d(file, base) {
  // Datei wie im Browser ausführen (ohne Grafik) und nachsehen, was sie laden würde
  const src = read(file); if (src == null) return {err: [file + ' fehlt']};
  const asked = [], box = {console, atob: s => Buffer.from(s, 'base64').toString('binary'), fetch: u => { asked.push(u); return new Promise(() => {}); }}; box.window = box;
  const err = []; let G = null;
  try { vm.runInNewContext(src, box, {filename: file}); G = box.HFH.M3D_GLB; box.HFH.P3D.rig.anim.clips('receive'); } catch (e) { err.push(`${file}: ${e.message}`); }
  const models = new Map();
  if (G) G.ids.forEach((id, i) => { const f = G.files[G.at[i]], u = addr(base, G.base + f + (G.rev && G.rev[f] ? '?r=' + G.rev[f] : '')); models.set(u, (models.get(u) || []).concat(id)); });
  const h = /\bHALL = \{base: '([^']*)', id: (\d+)/.exec(src);
  if (!models.size) err.push(file + ': keine Modelle gefunden (HFH.M3D_GLB)');
  if (asked.length !== 1) err.push(`${file}: Bewegungen: genau eine Adresse erwartet, bekommen: ${asked.join(', ') || 'keine'}`);
  if (!h) err.push(file + ': Adresse der Halle nicht gefunden (const HALL = {base: …, id: …)');
  return {err, models, rest: [...asked.map(u => addr(base, u)), ...(h ? [addr(base, h[1] + 'h' + h[2] + '.json')] : [])]};
}
const page = read('cc/index.html') || '', lazy = (/HFH\.lazy = \(function \(\) \{ const files = \{([^}]*)\}/.exec(page) || [])[1] || '';
const parts = [...lazy.matchAll(/(\w+): '([^']+)'/g)].map(m => [m[1], m[2]]), p3 = parts.find(x => x[0] === 'P3D');
ok(`CC-Seite: jede Datei, die sie bei Bedarf holt, gibt es (${parts.length})`, parts.length ? parts.map(([, f]) => miss(addr('/cc/', f))) : 'cc/index.html: Liste der Dateien in HFH.lazy nicht gefunden');
const cc = urls3d(p3 ? 'cc/' + p3[1] : 'cc/data/play3d.*.js', '/cc/'), pk = urls3d('peak/peak-3d.js', '/peak/');
for (const [n, d] of [['CC', cc], ['Peak', pk]]) {
  const l = [...(d.err || [])];
  for (const [u, ids] of d.models || []) {
    const m = miss(u); if (m) { l.push(m); continue; }
    let js = null; try { js = JSON.parse(read(u.slice(1).replace(/\?.*$/, ''))); } catch (e) { l.push(`${u}: kein JSON`); continue; }
    const no = ids.filter(id => !js.m || !js.m[id]); if (no.length) l.push(`${u}: Modell fehlt darin: ${no.join(', ')}`);
  }
  l.push(...(d.rest || []).map(miss));
  ok(`${n}: alle Adressen des 3D-Zeichners gibt es (${d.models ? d.models.size : 0} Modell-Dateien, Bewegungen, Halle)`, l);
}
{ const a = [...(cc.models || new Map()).keys(), ...(cc.rest || [])].sort(), b = [...(pk.models || new Map()).keys(), ...(pk.rest || [])].sort();
  ok('CC und Peak laden dieselben 3D-Adressen', !a.length ? 'keine Adressen' : [...a.filter(x => !b.includes(x)).map(x => 'nur CC: ' + x), ...b.filter(x => !a.includes(x)).map(x => 'nur Peak: ' + x)]); }

{ // ausgelagerte Bilder: Adressen in Skripten gelten ab der Seite, in .css-Dateien ab der Datei
  const l = [], seen = new Set();
  for (const app of ['cc', 'peak']) for (const f of files(app).filter(x => /\.(html|js|css)$/.test(x))) for (const m of read(f).matchAll(/[\w./-]*img\/x\/[0-9a-f]{12}\.\w+/g)) {
    const u = addr(/\.css$/.test(f) ? '/' + f : `/${app}/`, m[0]); if (!seen.has(u + app)) { seen.add(u + app); const e = miss(u); if (e) l.push(`${f}: ${e}`); } }
  ok(`jedes ausgelagerte Bild beider Seiten gibt es (${seen.size} Adressen)`, seen.size ? l : 'keine gefunden'); }

// ---------------------------------------------------------------- 3. _redirects
{
  const l = [...broken], fix = rules.filter(r => !r.dyn).length, dyn = rules.length - fix;
  if (redirectsText == null) l.push('_redirects fehlt');
  if (fix > 2000 || dyn > 100) l.push(`zu viele Regeln: ${fix} feste (höchstens 2.000), ${dyn} mit Platzhalter (höchstens 100)`);
  const all = rules.length ? files('').map(f => '/' + f) : [];
  for (const r of rules) {
    const hidden = all.find(f => r.re.test(f)); if (hidden) l.push(`${r.at}: verdeckt die vorhandene Datei ${hidden}`);
    if (/^https?:\/\//.test(r.to)) continue;                                   // fremde Seite: hier nicht prüfbar
    if (!r.to.startsWith('/')) { l.push(r.at + ': Ziel muss mit / oder https:// beginnen'); continue; }
    const dir = r.to.replace(/[?#].*$/, '').split(/:[A-Za-z]/)[0];                // bei :splat und :name zählt der feste Teil davor
    if (dir !== r.to.replace(/[?#].*$/, '')) { if (!files(dir.replace(/^\/|\/[^/]*$/g, '')).some(f => ('/' + f).startsWith(dir)) && !served(dir)) l.push(`${r.at}: unter ${dir} liegt nichts`); }
    else if (!served(r.to)) l.push(`${r.at}: das Ziel gibt es nicht`);
    const next = !r.dyn && hit(r.to.replace(/[?#].*$/, '')) || r.dyn && hit(dir + 'x'); if (next) l.push(`${r.at}: Ziel wird gleich weitergeleitet (${next.at})`);
  }
  ok(`_redirects: ${fix} feste und ${dyn} Platzhalter-Regeln, jedes Ziel gibt es`, l);
  const old = []; for (const app of ['cc', 'peak']) for (const f of ['models/m00.json', 'models/m24.json', 'hall/h1001.json', 'anim/clips.json']) old.push(`/${app}/${f}`);
  ok('alte 3D-Adressen kommen an der neuen Datei an', old.map(p => { const r = hit(p), to = r && r.go(p); return !to ? `${p}: keine Weiterleitung` : miss(to) ? `${p} → ${miss(to)}` : r.code !== 301 ? `${p}: ${r.code} statt 301` : null; }));
}

// ---------------------------------------------------------------- 4. _headers
{
  const H = []; let cur = null;
  for (const line of (read('_headers') || '').split('\n')) { if (!line.trim() || /^\s*#/.test(line)) continue; if (/^\S/.test(line)) H.push(cur = {pat: line.trim(), h: []}); else if (cur) cur.h.push(line.trim()); }
  const re = pat => new RegExp('^' + pat.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
  const u = [...(cc.models || new Map()).keys()][0], p = (u || '').replace(/\?.*$/, ''), l = H.filter(x => re(x.pat).test(p)).flatMap(x => x.h.filter(h => /^cache-control:/i.test(h)).map(h => x.pat + ' ' + h));
  const age = +((l[0] || '').match(/max-age=(\d+)/) || [])[1] || 0;
  ok(`_headers: ${p || 'Modell'} bleibt mindestens 7 Tage im Browser, genau eine Cache-Regel`, l.length !== 1 ? `${l.length} Regeln: ${l.join(' | ') || 'keine'}` : age < 604800 ? l[0] : null);
}

// ---------------------------------------------------------------- 5. Service Worker
(async () => {
  const on = {}, store = new Map(), net = []; let online = true;
  const reply = u => ({ok: true, status: 200, type: 'basic', url: u, headers: new Headers({'content-length': '1000'}), clone() { return this; }});
  const cache = {match: async r => store.get(r.url || r), put: async (r, x) => { store.set(r.url || r, x); }, keys: async () => [...store.keys()], delete: async k => store.delete(k)};
  const self = {addEventListener: (t, f) => { on[t] = f; }, skipWaiting: () => {}, clients: {claim: () => {}}};
  try { vm.runInNewContext(read('sw.js') || '', {self, location: {origin: HOST}, caches: {open: async () => cache, match: cache.match, keys: async () => [], delete: async () => {}}, URL, Response, Promise, setTimeout, console,
    fetch: async r => { net.push(r.url); if (!online) throw new TypeError('offline'); return reply(r.url); }}, {filename: 'sw.js'}); } catch (e) { return ok('sw.js läuft', e.message), done(); }
  const ask = async p => { let res = null; const jobs = [], n = net.length; on.fetch({request: {method: 'GET', url: HOST + p, mode: 'cors', cache: 'default', headers: new Headers()}, respondWith: x => { res = x; }, waitUntil: x => jobs.push(x)});
    const r = await Promise.resolve(res).catch(() => null); await Promise.all(jobs); await new Promise(z => setTimeout(z, 0)); return {ok: !!r, net: net.length - n}; };
  const m = [...(cc.models || new Map()).keys()], l = [];
  for (const u of m.slice(0, 3)) { const a = await ask(u), b = await ask(u); if (!a.ok || a.net !== 1 || !b.ok || b.net !== 0) l.push(`${u}: ${a.net} und ${b.net} Anfragen ans Netz (soll 1 und 0)`); }
  if (m[0]) { const a = await ask(m[0].replace(/\?.*$/, '') + '?r=99'); if (a.net !== 1) l.push('ein Modell mit neuer Nummer (?r=99) muss neu aus dem Netz kommen'); }
  ok('sw.js: Modelle beim zweiten Mal aus dem Cache, mit neuer Nummer aus dem Netz', m.length ? l : 'keine Modelle');
  const o = [];
  for (const u of cc.rest || []) { await ask(u); const a = await ask(u); online = false; const b = await ask(u); online = true; if (a.net !== 1) o.push(`${u}: fragt online nicht nach (Änderungen kämen nicht an)`); if (!b.ok) o.push(`${u}: ohne Netz weg`); }
  ok('sw.js: Halle und Bewegungen fragen das Netz und gehen offline', o);
  done();
})();
function done() { console.log(bad ? `\n${bad} Prüfung(en) rot` : '\nAlles gemeinsam, alles da.'); process.exit(bad ? 1 : 0); }
