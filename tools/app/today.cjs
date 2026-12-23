#!/usr/bin/env node
// Baut app/today.json: was die Seite „Heute“ der Android-App aus dem Hub braucht, damit neue Banner, endende Events und
// Geschenkcodes ohne App-Update erscheinen (23.12.2026). Quellen: wiki/lib/release.js, events.js, codes.js und für Kartennamen
// hfh-data.js und tr-game.js, nur Global, weil die App nur Global kennt. Gebaut wird die Datei von selbst in .github/workflows/discord.yml, sobald sich eine Quelle ändert.
//   node tools/app/today.cjs
// Die App prüft jeden Eintrag und rechnet ohne die Datei mit ihrem eingebauten Stand weiter (HubLists.java, assets/hud/remind.js).
// Ändert sich das Format so, dass ältere Apps es falsch lesen würden: v erhöhen, dann ignorieren sie die Datei.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const SKIP = new Set(['expire', 'update', 'pre']), NEVER = '2090';             // kein Ende eines Events oder nur zu kaufen; was erst nach 2090 endet, endet nie
const LABEL = { luck: ['Lucky Gacha', 'Lucky Gacha'], sp: ['SP-Event', 'SP event'] };   // deren Name sagt allein nicht, was endet
const COPY_AT = 200, SP_TICKET = 318, SP = new Set([13, 16]);                   // SP- und SP-Auswahl-Banner: sichere Kopie beim 200. Zug, Gegenstand 318 = SP-Ticket

/** die Quelldateien sind Browser-Skripte, die window.HFH_… setzen */
function sources(read = (f) => fs.readFileSync(path.join(ROOT, 'wiki/lib', f), 'utf8')) {
  const box = { window: {} };
  vm.createContext(box);
  for (const f of ['release.js', 'events.js', 'codes.js', 'hfh-data.js', 'tr-game.js']) vm.runInContext(read(f), box, { filename: f });
  const w = box.window, cards = w.HFH_RAW.characters.map((c) => ({ id: c.id, n: { en: c.name, de: (w.HFH_GTR[c.name] || {}).de } }));
  return JSON.parse(JSON.stringify({ rel: w.HFH_REL, ev: w.HFH_EVENTS, codes: w.HFH_CODES, cards }));
}
const two = (n) => { const de = (n && (n.de || n.en)) || '', en = (n && (n.en || n.de)) || ''; return de && en ? { de, en } : null; };
/** „MORISUKE YAKU (Feuerwerksfestival)“ -> „Morisuke Yaku (Feuerwerksfestival)“ */
const calm = (s) => s.replace(/\p{Lu}[\p{Lu}'’-]+/gu, (w) => w[0] + w.slice(1).toLowerCase());
/** „2027-01-06T05:59“ -> „2027-01-06_05:59:59“ wie in den Spieltabellen; nur ein Datum = der Reset um 06:00 UTC */
function stamp(s, end) {
  const m = /^(\d{4}-\d\d-\d\d)(?:T(\d\d:\d\d))?$/.exec(s || '');
  return m ? `${m[1]}_${m[2] || '06:00'}:${end && m[2] && m[2].endsWith('9') ? '59' : '00'}` : null;
}

/** Name je Karte; vier haben im Release-Plan nur einen japanischen, die heißen wie auf ihrer Seite im Wiki */
const names = ({ rel, cards }) => Object.fromEntries([...cards, ...rel.chars].map((c) => [c.id, two(c.n)]).filter((x) => x[1]));

function build({ rel, ev, codes, cards }) {
  const made = [rel.made, ev.made, codes.date].filter(Boolean).sort().pop(), from = [rel.made, ev.made].sort()[0];   // was davor endete, braucht niemand mehr
  const who = names({ rel, cards });
  const span = (x) => { const s = stamp(x.s), e = stamp(x.e, true); return s && e && s < e && e.slice(0, 10) >= from ? { s, e } : null; };
  const banners = [], events = [];
  for (const b of rel.gl) {
    const n = two(b.name), t = span(b);
    if (!n || !t) continue;
    const c = (b.c || []).map((id) => who[id]), out = { id: b.id, t: b.t, n };
    if (c.length && c.length <= 3 && c.every(Boolean)) out.who = { de: c.map((x) => calm(x.de)).join(', '), en: c.map((x) => calm(x.en)).join(', ') };   // ein Auswahl-Banner hat 27 Karten, da reicht sein Name
    Object.assign(out, t);
    if (SP.has(b.t)) Object.assign(out, { ticket: SP_TICKET, copy: COPY_AT });
    banners.push(out);
  }
  for (const e of ev.gl) {
    const n = two(e.n), t = span(e), label = LABEL[e.k];
    if (SKIP.has(e.k) || !n || !t || t.e > NEVER) continue;
    events.push({ k: e.k, n: label ? { de: `${label[0]}: ${calm(n.de)}`, en: `${label[1]}: ${calm(n.en)}` } : n, ...t });
  }
  const order = (a, b) => (a.e < b.e ? -1 : a.e > b.e ? 1 : a.s < b.s ? -1 : a.s > b.s ? 1 : 0);
  return { v: 1, made, banners: banners.sort(order), events: events.sort(order), codes: codes.new.filter((c) => c[1]).slice(0, 20).map((c) => c.slice(0, 4)) };
}
/** eine Zeile je Eintrag, damit man im Git sieht, was sich geändert hat */
const text = (d) => `{"v":${d.v},"made":${JSON.stringify(d.made)},\n` + ['banners', 'events', 'codes'].map((k) => `"${k}":[\n${d[k].map((x) => JSON.stringify(x)).join(',\n')}\n]`).join(',\n') + '}\n';

module.exports = { build, sources, names, text, calm, stamp };
if (require.main === module) {
  const d = build(sources()), out = text(d);
  fs.writeFileSync(path.join(ROOT, 'app/today.json'), out);
  console.log(`app/today.json: ${d.banners.length} Banner, ${d.events.length} Events, ${d.codes.length} Codes, ${out.length} Zeichen`);
}
