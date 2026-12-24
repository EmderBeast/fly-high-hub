#!/usr/bin/env node
// Wöchentlicher Meta-Bericht (15.12.2026, Seite #me/meta). Vergleicht den Stand im Repo mit dem Stand vor 7 Tagen
// (git show <rev>:<pfad>, deshalb im GitHub-Workflow checkout mit fetch-depth: 0) und schreibt
//   me/reports/<datum>.json  +  me/reports/index.json  (+ discord/meta.json für einen Discord-Post)
// Inhalt: CC-Tierliste (neue Karten, Rang-Änderungen), CC-Bestteams je Boss, Peak-Tierliste, Simulator-Änderungen,
// Banner diese/nächste Woche, neue Codes, neue Videos, Neu im Hub.
// Aufruf: node tools/me/meta-report.cjs [--days 7] [--date YYYY-MM-DD]   (DISCORD_META_WEBHOOK gesetzt -> Post direkt)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm');
const L = require('./lib.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const DAYS = +arg('days', 7);
const today = arg('date', new Date().toISOString().slice(0, 10));
const since = new Date(new Date(today + 'T12:00Z') - DAYS * 864e5).toISOString().slice(0, 10);

const now = p => { try { return fs.readFileSync(path.join(ROOT, p), 'utf8'); } catch (e) { return null; } };
let REV = null;
try { REV = cp.execSync(`git -C "${ROOT}" rev-list -1 --before="${since}T23:59:59Z" HEAD`, { encoding: 'utf8' }).trim() || null; } catch (e) { REV = null; }
const old = p => { if (!REV) return null; try { return cp.execSync(`git -C "${ROOT}" show ${REV}:${p}`, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; } };
const r1 = v => Math.round(v * 10) / 10, f1 = (v, de) => String(r1(v)).replace('.', de ? ',' : '.');
const sign = (v, de) => (v > 0 ? '+' : '') + f1(v, de);

// ---- Stände laden
const seite = require('../cc-seite.cjs'), C1 = L.cc(seite(now) || ''), oldCC = seite(old), C0 = oldCC ? L.cc(oldCC) : null;
const short = L.shortNamer(C1.vcode, C1.given), NM = {}; C1.chars.forEach(c => { NM[c.id] = short(c.name); });
const nm = id => NM[id] || String(id);
const peakFiles = get => { const f = {}; L.PEAK_FILES.forEach(x => { const t = get('peak/' + x); if (t) f[x] = t; }); return f; };
const peakPage = get => require('../peak-seite.cjs')(f => get('peak/' + f));
const P1 = L.peak(peakPage(now) || '', peakFiles(now)), oldPk = peakPage(old), P0 = oldPk ? L.peak(oldPk, peakFiles(old)) : null;

const S = [];   // Abschnitte
const sec = (id, ico, de, en) => { const s = { id, ico, title: { de, en }, items: [] }; S.push(s); return s; };
const it = (s, de, en) => s.items.push({ de, en });

// ---- CC-Tierliste (eigenes Bestteam je Karte)
{
  const s = sec('cc-tier', '🥇', 'CC-Tierliste', 'CC tier list');
  const t1 = C1.tier2 || {}, t0 = (C0 && C0.tier2) || null;
  if (t0 && t0.date !== t1.date) it(s, `Neu berechnet: Stand **${t1.date}** (Simulator ${t1.ver}), vorher ${t0.date}.`, `Recalculated: as of **${t1.date}** (simulator ${t1.ver}), before ${t0.date}.`);
  for (const reg of ['gl', 'jp']) {
    const R = reg === 'gl' ? 'Global' : 'JP', a = t1[reg] || [], b = t0 ? (t0[reg] || []) : [];
    const ob = new Map(b.map(x => [x.id, x]));
    if (t0) {
      a.filter(x => !ob.has(x.id) && x.t !== 'L').forEach(x => it(s, `${R}: **${nm(x.id)}** neu in der Liste – Rang **${x.t}** (Beitrag ${f1(x.b, 1)} %).`, `${R}: **${nm(x.id)}** new on the list – tier **${x.t}** (contribution ${f1(x.b)}%).`));
      const ORD = 'SABCDEF';
      a.forEach(x => { const o = ob.get(x.id); if (!o || o.t === x.t || x.t === 'L') return; const up = ORD.indexOf(x.t) < ORD.indexOf(o.t);
        it(s, `${R}: **${nm(x.id)}** ${up ? '⬆' : '⬇'} ${o.t} → **${x.t}** (Beitrag ${f1(o.b, 1)} → ${f1(x.b, 1)} %).`, `${R}: **${nm(x.id)}** ${up ? '⬆' : '⬇'} ${o.t} → **${x.t}** (contribution ${f1(o.b)} → ${f1(x.b)}%).`); });
    }
  }
  if (!s.items.length) { const top = (t1.gl || []).filter(x => x.t === 'S').map(x => nm(x.id)).join(', '); it(s, `Keine Änderung. Rang S in Global: ${top}.`, `No change. Tier S in Global: ${top}.`); }
}
// ---- CC-Bestteams je Boss
{
  const s = sec('cc-best', '🏐', 'CC-Bestteams', 'CC best teams');
  const TAB = { b_g_r: 'Global · Receive', b_g_p: 'Global · Power', b_g_q: 'Global · Quick', b_g_b: 'Global · Block', b_jp_r: 'JP · Receive', b_jp_p: 'JP · Power', b_jp_q: 'JP · Quick', b_jp_b: 'JP · Block' };
  const A1 = (C1.bestAvg && C1.bestAvg.tabs) || {}, A0 = (C0 && C0.bestAvg && C0.bestAvg.tabs) || {}, davor = JSON.parse(now('tools/me/teams.json') || '{}').davor || {};
  // Um wie viel stärker ist das neue Team? Nur Punkte mit denselben Regeln lassen sich vergleichen: die gemeinsame Messung der zwei Teams (anteil) oder beide Stände mit derselben Simulator-Fassung
  const mehr = k => { const a = A1[k], b = A0[k], x = a && b ? L.anteil(C1, k, b.v, davor) : 1; return x !== null ? 100 * (1 / x - 1) : C1.bestAvg.ver === C0.bestAvg.ver && b.avg ? 100 * (a.avg / b.avg - 1) : 0; }, neu = new Set();
  for (const k of Object.keys(TAB)) {
    const t1 = C1.best[k], t0 = C0 && C0.best[k]; if (!t1) continue;
    const s1 = new Set(t1.s), s0 = t0 ? new Set(t0.s) : null;
    const inn = s0 ? t1.s.filter(id => !s0.has(id)) : [], out = s0 ? t0.s.filter(id => !s1.has(id)) : [];
    const d = mehr(k);
    if (inn.length || out.length) neu.add(/^b_jp/.test(k) ? 'jp' : 'gl');
    if (inn.length || out.length) it(s, `${TAB[k]}: neu **${inn.map(nm).join(', ')}** für ${out.map(nm).join(', ')}${Math.abs(d) >= 0.5 ? ` (Score ${sign(d, 1)} %)` : ''}.`, `${TAB[k]}: **${inn.map(nm).join(', ')}** in for ${out.map(nm).join(', ')}${Math.abs(d) >= 0.5 ? ` (score ${sign(d)}%)` : ''}.`);
  }
  // Wie viel stärker sie sind, steht auf der CC-Seite (TL3_NEW), gemessen mit denselben Regeln: mehr als die Teams, mit denen die Tierliste gerechnet ist. Waren vor einer Woche schon neuere da,
  // passt die Spanne nicht zu diesem Bericht
  for (const [reg, N] of Object.entries(C1.tl3.neu)) if (neu.has(reg) && Object.entries(N.avg || {}).every(([k, [v]]) => A0[k] && A0[k].v <= v)) it(s, `${reg === 'gl' ? 'Global' : 'Japan'}: Die neuen Teams machen **${N.from} bis ${N.to} %** mehr Punkte als die davor.`, `${reg === 'gl' ? 'Global' : 'Japan'}: the new teams score **${N.from} to ${N.to}%** more than the ones before.`);
  if (!s.items.length) it(s, 'Alle acht Bestteams unverändert.', 'All eight best teams unchanged.');
}
// ---- Peak-Tierliste
{
  const s = sec('peak', '⛰️', 'Peak', 'Peak');
  const t1 = P1 && P1.tier, t0 = P0 && P0.tier;
  if (t1 && t0 && t1.date !== t0.date) {
    it(s, `Peak-Tierliste neu: Stand **${t1.date}** (vorher ${t0.date}).`, `New Peak tier list: as of **${t1.date}** (before ${t0.date}).`);
    const cut = t1.cut || {}, tier = v => { for (const k of ['S', 'A', 'B', 'C', 'D', 'E']) if (v >= cut[k]) return k; return 'F'; };
    const ob = new Map((t0.list || []).map(x => [x.id, x]));
    (t1.list || []).forEach(x => { const o = ob.get(x.id); if (!o) return; for (const side of ['d', 'a']) { const v1 = x[side] && x[side].v, v0 = o[side] && o[side].v; if (v1 == null || v0 == null || v1 < 0 || v0 < 0) continue;
      const a = tier(v1), b = tier(v0); if (a !== b && ('SAB'.includes(a) || 'SAB'.includes(b))) it(s, `**${nm(x.id)}** ${side === 'd' ? 'Abwehr' : 'Angriff'}: ${b} → **${a}**.`, `**${nm(x.id)}** ${side === 'd' ? 'defense' : 'attack'}: ${b} → **${a}**.`); } });
  }
  if (P1) {
    // wie die Meta-Liste der Peak-Seite: ohne die Teams früherer Zeiten (hist, Ansicht „Meta im Zeitverlauf“), Global = nur Global-Teams, Japan = alle.
    // Bis 24.12.2026 zählten die alten Teams als Gegner mit, dann „hält“ die beste Abwehr zu viel (Global 79 statt 69 %)
    const M = P1.meta, win = {}; (M.res || []).forEach(r => { win[r[0] + ':' + r[1]] = r[2]; });
    for (const g of [true, false]) {
      const heute = l => l.map((x, i) => i).filter(i => !l[i].hist && (!g || l[i].global)), A = heute(M.atk);
      const b = heute(M.def).map(j => ({ d: M.def[j], sc: 1 - A.reduce((x, i) => x + (win[i + ':' + j] || 0), 0) / A.length })).sort((a, b) => b.sc - a.sc)[0], wer = b && Object.values(b.d.team.slots).map(p => nm(p.id)).join(', ');
      if (b) it(s, `Beste Abwehr ${g ? 'Global' : 'JP'}: ${wer} (hält ${f1(b.sc * 100, 1)} %).`, `Best ${g ? 'Global' : 'JP'} defense: ${wer} (holds ${f1(b.sc * 100)}%).`);
    }
  }
}
// ---- Simulator-Änderungen
{
  const s = sec('sim', '🛠️', 'Simulator', 'Simulator');
  const cl = (() => { const f = fs.readdirSync(path.join(ROOT, 'cc', 'data')).find(x => /^changelog\./.test(x)); if (!f) return []; const ctx = { HFH: {} }; try { vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'cc', 'data', f), 'utf8'), ctx); } catch (e) {} return ctx.HFH.CHANGELOG || []; })();
  const toIso = d => { const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(d || ''); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
  cl.filter(e => toIso(e.date) > since).forEach(e => { const n = Math.max((e.de || []).length, (e.en || []).length); const cut = t => t.length > 240 ? t.slice(0, t.lastIndexOf(' ', 230)) + ' …' : t;
    for (let i = 0; i < n && i < 1; i++) it(s, `**${e.v}**: ${cut((e.de || [])[i] || (e.en || [])[i] || '')}`, `**${e.v}**: ${cut((e.en || [])[i] || (e.de || [])[i] || '')}`); });
  if (!s.items.length) it(s, `Keine neue Version (CC-Simulator ${C1.version}).`, `No new version (CC simulator ${C1.version}).`);
}
// ---- Banner
{
  const s = sec('banners', '🎴', 'Banner', 'Banners');
  const REL = L.wikiVar(now('wiki/lib/release.js') || '', 'HFH_REL') || { gl: [] };
  const end = new Date(new Date(today + 'T12:00Z').getTime() + 8 * 864e5).toISOString().slice(0, 10);
  const nmB = b => (b.name && b.name.en) || b.kind, nmBd = b => (b.name && b.name.de) || nmB(b);
  (REL.gl || []).filter(b => b.s.slice(0, 10) <= today && b.e.slice(0, 10) >= today).forEach(b => it(s, `Läuft (Global): **${nmBd(b)}** mit ${(b.c || []).map(nm).join(', ')} – bis ${b.e.slice(0, 10)}.`, `Live (Global): **${nmB(b)}** with ${(b.c || []).map(nm).join(', ')} – until ${b.e.slice(0, 10)}.`));
  (REL.gl || []).filter(b => b.s.slice(0, 10) > today && b.s.slice(0, 10) <= end).forEach(b => it(s, `Kommt (Global) am ${b.s.slice(0, 10)}: **${nmBd(b)}** mit ${(b.c || []).map(nm).join(', ')}.`, `Coming (Global) on ${b.s.slice(0, 10)}: **${nmB(b)}** with ${(b.c || []).map(nm).join(', ')}.`));
  (REL.jp || []).filter(b => b.s.slice(0, 10) > since && b.s.slice(0, 10) <= today && b.kind === 'SP').forEach(b => it(s, `Neu in JP: **${nmBd(b)}** mit ${(b.c || []).map(nm).join(', ')}.`, `New in JP: **${nmB(b)}** with ${(b.c || []).map(nm).join(', ')}.`));
}
// ---- Codes, Videos, Neu im Hub
{
  const s = sec('codes', '🎁', 'Codes', 'Codes');
  const CO = L.wikiVar(now('wiki/lib/codes.js') || '', 'HFH_CODES') || { new: [] };
  (CO.new || []).filter(c => c[3] > since).forEach(c => it(s, `Neuer Code **${c[0]}** (${c[2]}× ${c[1]}).`, `New code **${c[0]}** (${c[2]}× ${c[1]}).`));
  const v = sec('videos', '🎬', 'Neue Videos', 'New videos');
  const VM = L.wikiVar(now('wiki/lib/vidmeta.js') || '', 'HFH_VIDMETA') || {};
  const vids = Object.entries(VM).filter(([, m]) => m.d > since);
  if (vids.length) it(v, `${vids.length} neue Erklärvideos, z. B. ${vids.slice(0, 4).map(([id]) => id.replace(/-\d{4}-\d{2}-\d{2}.*$/, '')).join(', ')}.`, `${vids.length} new explainer videos, e.g. ${vids.slice(0, 4).map(([id]) => id.replace(/-\d{4}-\d{2}-\d{2}.*$/, '')).join(', ')}.`);
  const h = sec('hub', '✨', 'Neu im Hub', 'New in the Hub');
  const W = now('wiki/lib/wiki.js') || '', i0 = W.indexOf('const HUBNEWS = [');
  if (i0 > 0) { const blk = W.slice(i0, W.indexOf('];', i0)); for (const m of blk.matchAll(/\["(\d{4}-\d{2}-\d{2})", "((?:[^"\\]|\\.)*)", "((?:[^"\\]|\\.)*)"\]/g)) if (m[1] > since) it(h, JSON.parse('"' + m[2] + '"'), JSON.parse('"' + m[3] + '"')); }
}

// ---- je Abschnitt höchstens CAP Punkte (Rest als „… und N weitere“, ganze Liste auf den jeweiligen Seiten)
const CAP = { peak: 10, sim: 8, hub: 6, 'cc-tier': 14 };
S.forEach(s => { const c = CAP[s.id] || 12; if (s.items.length > c) { const n = s.items.length - c; s.items = s.items.slice(0, c); it(s, `… und ${n} weitere.`, `… and ${n} more.`); } });

// ---- Kurzfassung
const top = S.filter(s => ['cc-tier', 'cc-best', 'banners'].includes(s.id)).map(s => s.items[0]).filter(Boolean);
const rep = { date: today, since, base: REV ? REV.slice(0, 7) : null, sim: [C0 ? C0.version : C1.version, C1.version],
  tldr: { de: top.map(x => x.de).join(' '), en: top.map(x => x.en).join(' ') }, sections: S.filter(s => s.items.length) };
const dir = path.join(ROOT, 'me', 'reports'); fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, today + '.json'), JSON.stringify(rep, null, 1));
const idx = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')); } catch (e) { return { list: [] }; } })();
idx.list = [{ date: today, file: today + '.json' }].concat((idx.list || []).filter(x => x.date !== today)).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 104);
fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(idx, null, 1));
console.log('me/reports/' + today + '.json', rep.sections.map(s => s.id + ':' + s.items.length).join(' '), 'base', rep.base);

// ---- Discord (Englisch, Embed); nur mit Webhook (Secret DISCORD_META_WEBHOOK im Repo)
const md = s => s.replace(/\*\*/g, '**');
const embed = { title: `📰 Weekly meta report – ${today}`, url: 'https://fly-high-hub.pages.dev/me/meta/', color: 0x36b3c6,
  description: rep.sections.map(s => `**${s.ico} ${s.title.en}**\n` + s.items.slice(0, 5).map(x => '• ' + md(x.en)).join('\n')).join('\n\n').slice(0, 3900),
  footer: { text: 'Fly High Hub · fly-high-hub.pages.dev' } };
fs.mkdirSync(path.join(ROOT, 'discord'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'discord', 'meta.json'), JSON.stringify(require('../discord/ref.cjs').tag({ date: today, embeds: [embed] }, "discord"), null, 1));
const hook = process.env.DISCORD_META_WEBHOOK;
if (hook && /^https:\/\/(discord|discordapp)\.com\/api\/webhooks\//.test(hook)) {
  fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'Fly High Hub', embeds: [embed] }) })
    .then(r => console.log('Discord', r.status)).catch(e => { console.error('Discord', e.message); process.exitCode = 1; });
}
