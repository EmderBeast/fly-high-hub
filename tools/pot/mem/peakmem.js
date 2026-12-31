// 20.12.2026 (Emder: build link per character with the best memory, why, and memories that are almost as good): Peak memory test.
// Setup per card = the one of the Peak potential guide (tools/peak/pot/peakpot.js contexts(): the best attack / defense meta team
// that really plays the card against the top 5 of the other side, else the card on its position's spot in the best meta team).
// Every memory of the card's position (not R; Global cards only Global memories) at Tier 5 and Tier 1, plus no memory.
// Two rounds like ccmem.cjs: all variants with NS1 seeds per opponent, the best TOP per tier again with NS2 seeds.
// Value = point difference per set from his team's view (Quick Win counts 5:0), paired seeds; [memory, distance to the best, SE].
// usage: node tools/pot/mem/peakmem.js <shard> <shards> [NS1] [NS2] [out.json]   (ONLY=id,id); merge the shards with mkmem.cjs
const fs = require('fs'), path = require('path');
process.chdir(path.join(__dirname, '..', '..', 'peak', 'pot'));
const P = require('../../peak/pot/peakpot.js');
const {contexts, D, M, HFH} = P;
const [shard, shards, NS1, NS2] = [+(process.argv[2] || 0), +(process.argv[3] || 1), +(process.argv[4] || 4), +(process.argv[5] || 16)];
const OUT = process.argv[6] || path.join(__dirname, 'peak-mem' + shard + '.json');
const ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
const ROLES = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'peak', 'pot', 'roles.json'), 'utf8'));
const TOP = 6;
const clone = o => JSON.parse(JSON.stringify(o));
const CHEER = HFH.cheerTeam(HFH.cheerMax());
const wc = t => Object.assign({}, t, {cheer: CHEER});
const meOf = (t, id) => (t.libero && t.libero.id === id && t.libero) || Object.values(t.slots).find(p => p && p.id === id) || (t.bench || []).find(p => p && p.id === id);
const members = t => [...Object.values(t.slots), t.libero, ...(t.bench || [])].filter(Boolean);
const rate = T => { let s = 0; for (const p of [...Object.values(T.slots), T.libero].filter(Boolean)) s += HFH.rating(p, {collLv: 5}).total; return s + HFH.bondRating(T).total + HFH.cheerRating(CHEER, T) + (HFH.coachRating(T.coach) || 0) + HFH.schoolRating(T).total; };
const memCharCache = {};
const memChar = m => { if (m.id in memCharCache) return memCharCache[m.id]; const n = m.name.toUpperCase(); let best = null;
  for (const c of D.characters) { const cn = c.name.toUpperCase(); if (n.includes(cn) && (!best || cn.length > best.name.length)) best = c; }
  return (memCharCache[m.id] = best); };
const memGlobal = m => { const c = memChar(m); return !c || HFH.isGlobal(c.id); };
// per-match point differences for one memory variant, fixed order: context, opponent, seed
function play(ctx, c, mem, seeds) {
  const out = [];
  for (const x of ctx) {
    const t = clone(x.team); meOf(t, c.id).memory = mem ? {id: mem.id, lv: mem.lv} : null; const T = wc(t), rt = rate(t);
    for (const o of x.opp) {
      const O = wc(o), ro = rate(o), qa = x.side === 'a' ? rt >= ro * 1.15 : ro >= rt * 1.15;
      for (const seed of seeds) {
        if (qa) { out.push(x.side === 'a' ? 5 : -5); continue; }
        const r = x.side === 'a' ? new HFH.PvP(D, T, O, M.rules, seed).run() : new HFH.PvP(D, O, T, M.rules, seed).run();
        const d = r.score[0] - r.score[1]; out.push(x.side === 'a' ? d : -d);
      }
    }
  }
  return out;
}
const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const seOf = (a, b) => { const d = a.map((v, i) => v - b[i]), m = mean(d); return Math.sqrt(d.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, d.length - 1) / d.length); };
const r3 = v => Math.round(v * 1000) / 1000;
const key = v => v ? v.id + ':' + v.lv : 'none';
function test(c) {
  const {gl, ctx} = contexts(c); if (!ctx.length) throw new Error('no team');
  const cur = (meOf(ctx[0].team, c.id) || {}).memory || null;
  const pool = D.memories.filter(m => m.pos === c.pos && m.rarity !== 'R' && (!gl || memGlobal(m))).map(m => m.id);
  const vars = [null]; for (const id of pool) for (const lv of [5, 1]) vars.push({id, lv});
  if (cur && !vars.some(v => key(v) === key(cur))) vars.push(cur);
  const s1 = Array.from({length: NS1}, (_, i) => 1000 + i * 7919), a1 = vars.map(v => mean(play(ctx, c, v, s1)));
  const pick = new Set(['none', key(cur)]);
  for (const lv of [5, 1]) vars.map((v, i) => ({v, i})).filter(x => x.v && x.v.lv === lv).sort((p, q) => a1[q.i] - a1[p.i]).slice(0, TOP).forEach(x => { pick.add(x.v.id + ':5'); pick.add(x.v.id + ':1'); });
  const vars2 = vars.filter(v => pick.has(key(v))), s2 = Array.from({length: NS2}, (_, i) => 1000 + i * 7919), a2 = vars2.map(v => play(ctx, c, v, s2));
  const tier = lv => { const L = vars2.map((v, i) => ({v, i})).filter(x => x.v && x.v.lv === lv).sort((p, q) => mean(a2[q.i]) - mean(a2[p.i])); if (!L.length) return [];
    const top = L[0].i; return L.map(x => [x.v.id, r3(mean(a2[x.i]) - mean(a2[top])), r3(x.i === top ? 0 : seOf(a2[x.i], a2[top]))]); };
  const t5 = tier(5), t1 = tier(1), ni = vars2.findIndex(v => !v), bi = lv => vars2.findIndex(v => v && v.lv === lv && v.id === (lv === 5 ? t5 : t1)[0][0]);
  const worn = {}; for (const x of ctx) for (const p of members(x.team)) if (p.id !== c.id && p.memory) (worn[p.memory.id] = worn[p.memory.id] || []).includes(p.id) || worn[p.memory.id].push(p.id);
  return {id: c.id, n: c.name, eng: HFH.VERSION, gl, sd: ctx.map(x => x.side).join(''), own: ctx.every(x => x.own), cur, N: [NS1, NS2], m: a2[0].length, t5, t1,
    none5: t5.length ? [r3(mean(a2[ni]) - mean(a2[bi(5)])), r3(seOf(a2[ni], a2[bi(5)]))] : null, none1: t1.length ? [r3(mean(a2[ni]) - mean(a2[bi(1)])), r3(seOf(a2[ni], a2[bi(1)]))] : null,
    worn, r1: vars.map((v, i) => v ? [v.id, v.lv, r3(a1[i] - Math.max(...a1))] : null).filter(Boolean)};
}
const chars = D.characters.filter((c, i) => (ONLY ? ONLY.includes(c.id) : i % shards === shard) && (ROLES[c.id] || ONLY));
const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const t0 = Date.now(); let k = 0;
for (const c of chars) {
  if (out[c.id] && !ONLY) continue;
  const t1 = Date.now();
  try { out[c.id] = test(c); } catch (e) { out[c.id] = {id: c.id, n: c.name, error: e.message}; }
  fs.writeFileSync(OUT, JSON.stringify(out));
  const o = out[c.id];
  console.log(`${++k}/${chars.length} ${c.id} ${c.name} [${o.sd || ''}${o.own ? ' own' : ' spot'}] T5 ${o.t5 ? o.t5.slice(0, 3).map(x => x[0] + ' ' + x[1]).join(', ') : o.error} | none ${o.none5 ? o.none5[0] : ''} (${((Date.now() - t1) / 1000).toFixed(0)} s, ${((Date.now() - t0) / 60000).toFixed(1)} min)`);
}
console.log('done');
