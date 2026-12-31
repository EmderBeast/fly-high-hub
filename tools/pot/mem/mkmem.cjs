// 20.12.2026: builds pot/mem-data.js (window.POT_MEM) from the memory tests (ccmem.cjs -> cc-mem.json, peakmem.js -> peak-mem*.json)
// for the Potentials page (section "Memory", row summary) and the build preview pictures (/b/<cc|peak>/<id>, img/build/).
// Per card and mode: kind (own team / fixed role / Peak meta team or spot), best memories at Tier 5 and Tier 1 as
// [memory id, distance to the best, standard error] (best first, at most 8), no memory [distance, SE], and who else in the
// team wears a listed memory. m: name parts, rarity and the effect text at Tier 5 and Tier 1 of every memory used.
// usage: node tools/pot/mem/mkmem.cjs <cc-mem.json> <peak-mem.json|peak-mem0.json,peak-mem1.json,…> [<engine version>] [<card,card,…>]
// The engine version comes from the measurement itself (field eng), the third argument is only for older files without it.
// The fourth argument lists cards that were measured again on purpose with another engine (5505,…): they keep their own version (field v), every other mix is an error.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const CC = read(process.argv[2]), PK = Object.assign({}, ...String(process.argv[3] || '').split(',').filter(Boolean).map(read));
const html = fs.readFileSync(path.join(ROOT, 'cc', 'index.html'), 'utf8');
const a = html.indexOf('id="hfh-data">') + 'id="hfh-data">'.length;
const D = JSON.parse(html.slice(a, html.indexOf('</script>', a)));
const EXTRA = new Set(String(process.argv[5] || '').split(',').filter(Boolean)), engOf = x => x.eng || process.argv[4];
const engine = (set, what) => { const v = [...new Set(Object.values(set).filter(x => !x.error && !EXTRA.has(String(x.id))).map(engOf))];
  if (v.length !== 1 || !v[0]) throw new Error(`${what}: measured with ${v.map(x => x || 'an unknown version').join(' and ')}, one version is needed`); return v[0]; };
const ver = engine(CC, 'CC'), pver = engine(PK, 'Peak');
const memById = new Map(D.memories.map(m => [m.id, m])), used = new Set();
const KEEP = 8;
// the effect with the numbers of one tier: "{0}" -> the tier's value of params[0]
const fill = (m, lv) => String(m.desc || '').replace(/\{(\d+)\}/g, (x, i) => { const p = String(m.params[+i] == null ? '' : m.params[+i]).split('/'); return p[Math.min(lv, p.length) - 1]; }).replace(/\\n/g, '\n').trim();
function pack(o, peak) {
  if (!o || o.error || !o.t5 || !o.t5.length) return null;
  const t5 = o.t5.slice(0, KEEP), t1 = (o.t1 || []).slice(0, KEEP);
  for (const x of [...t5, ...t1]) used.add(x[0]);
  if (o.cur) used.add(o.cur.id);
  const w = {}; for (const x of [...t5, ...t1]) if (o.worn && o.worn[x[0]]) w[x[0]] = o.worn[x[0]];
  const r = {k: peak ? (o.own ? 'meta' : 'spot') : o.kind, t5, t1, n5: o.none5, n1: o.none1};
  if (peak) r.sd = o.sd;
  if (engOf(o) !== (peak ? pver : ver)) r.v = engOf(o);
  if (Object.keys(w).length) r.w = w;
  return r;
}
const out = {date: new Date().toISOString().slice(0, 10).split('-').reverse().join('.'), cc: {ver, N: Object.values(CC).find(x => x.N) ? Object.values(CC).find(x => x.N).N : null}, pk: {ver: pver, N: Object.values(PK).find(x => x.N) ? Object.values(PK).find(x => x.N).N : null}, c: {}, p: {}, m: {}};
for (const id in CC) { const p = pack(CC[id], false); if (p) out.c[id] = p; }
for (const id in PK) { const p = pack(PK[id], true); if (p) out.p[id] = p; }
// memory: [effect name, character part (or position), rarity, position, effect at Tier 5, effect at Tier 1]
for (const id of used) { const m = memById.get(+id); if (!m) continue; const i = m.name.indexOf(': ');
  out.m[id] = [i > 0 ? m.name.slice(0, i) : m.name, i > 0 ? m.name.slice(i + 2) : '', m.rarity, m.pos, fill(m, 5), fill(m, 1)]; }
const txt = `// Erzeugt von tools/pot/mem/mkmem.cjs aus den Memory-Tests (ccmem.cjs, peakmem.js), ${out.date}. Nicht von Hand ändern.\nwindow.POT_MEM = ${JSON.stringify(out)};\n`;
fs.writeFileSync(path.join(ROOT, 'pot', 'mem-data.js'), txt);
console.log('pot/mem-data.js', (txt.length / 1024).toFixed(0), 'KB, CC', Object.keys(out.c).length, 'Peak', Object.keys(out.p).length, 'memories', Object.keys(out.m).length);
const tie = require('../rolle.cjs').run(true).mem.length; if (tie) console.log(`${tie} Listen: bei Gleichstand entscheidet die Rolle (tools/pot/rolle.cjs)`);
