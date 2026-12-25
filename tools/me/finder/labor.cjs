/* Werkstatt der Teamsuche (me/finder*.js), gemeinsame Teile: Simulator und Karten laden, Zufallskonten, bekannte Bestteams, Arbeit auf Worker verteilen.
   Wie man ein neues Modell baut, steht in LIESMICH.md. Alles hier läuft nur beim Bauen, die Seite lädt davon nichts. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), vm = require('vm'), { Worker } = require('worker_threads');
const R = require('../../reso/lib.cjs'), F = require('../../../me/finder-kern.js'), S = require('../../../me/sparen.js');
// In Peak spielen drei N-Karten in gemessenen Teams mit, allen voran Libero Toobetsu
const PEAK = process.env.SPIEL === 'peak', PEAK_N = [3102, 3203, 3212], ROOT = R.ROOT, REGIONEN = ['gl', 'jp'], klon = o => JSON.parse(JSON.stringify(o));

const g = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'me/data.js'), 'utf8'), { window: g, self: g });
const daten = g.HFHME, cards = daten.cards;
// Alle Karten außer N, nach Nummer: Das ist die Platznummer im Modell. Neue Karten kommen irgendwo dazwischen, darum steht die Liste im Paket (M.ids)
const ids = Object.keys(cards).map(Number).filter(id => cards[id][1] !== 'N' || PEAK && PEAK_N.includes(id)).sort((a, b) => a - b), n = ids.length;
const K = F.tabelle(cards, ids, PEAK), O = F.plan(n), nr = id => K.ix.has(+id) ? K.ix.get(+id) : -1;
const inGlobal = S.zaehlt(daten, 'gl', new Set(ids), new Date()), erschienen = id => inGlobal.has(id), da = reg => ids.map((id, i) => i).filter(i => reg === 'jp' || erschienen(ids[i]));

let sim = null;
const motor = () => { if (!sim) sim = PEAK ? require('./peak.cjs').motor() : R.loadCC(); return sim; };   // {HFH, D, TIER2, PTEAM}, aus cc/index.html = derselbe Kern wie sim/core

// ---------------------------------------------------------------- Zufallskonten: vom Anfänger bis zum vollen Konto. lv = Skill-Klasse je Karte (0 = eine Kopie, 5 = voll)
function konto(rnd, reg) {
  const u = rnd(), reich = u * u, frisch = rnd(), own = [], lv = new Uint8Array(n), wurf = a => { let q = rnd(); for (let i = 0; i < a.length; i++) { q -= a[i]; if (q < 0) return i; } return a.length - 1; };
  const p = { SP: .08 + .75 * reich, UR: .12 + .8 * reich, SSR: .3 + .65 * Math.sqrt(rnd()), SR: .75 + .25 * rnd(), R: 1 }, hier = new Set(da(reg));
  for (let i = 0; i < n; i++) {
    const r = K.rar[i]; if (!hier.has(i)) continue; if (rnd() < p[r]) own.push(i);
    lv[i] = r === 'SP' || r === 'UR' ? frisch < .45 ? wurf([.8, .1, .05, .03, .01, .01]) : frisch < .75 ? wurf([.35, .2, .15, .15, .05, .1]) : 5 : r === 'SSR' ? frisch < .75 ? wurf([.15, .2, .25, .2, .1, .1]) : 5 : r === 'SR' ? wurf([.05, .1, .2, .15, .1, .4]) : 5;
  }
  return { own, lv };
}
const voll = reg => ({ own: da(reg), lv: new Uint8Array(n).fill(5) });

// ---------------------------------------------------------------- Die bekannten Bestteams als Team x mit Platznummern: das eigene Bestteam je Karte und Boss (HFH.PTEAM)
// und die acht festen Reiter der CC-Seite (BEST_B_…). Je Boss und Hauptangreifer nur verschiedene
function alsX(t, sp) {
  if (!t || !t.libero || [1, 2, 3, 4, 5, 6].some(k => !t.slots[k])) return null;
  const s = [1, 2, 3, 4, 5, 6].map(k => t.slots[k].id), e = s.slice(), r = [1, 1, 1, 1, 1, 1]; let z = [];
  for (const u of (t.subs || []).slice().sort((a, b) => a.afterRally - b.afterRally)) {
    const k = e.indexOf(u.out), b = Math.max(1, Math.min(4, u.afterRally)); if (k < 0) return null;
    if (e[k] === s[k]) { e[k] = u.in; r[k] = b; } else if (!z.length && b > r[k]) { z = [k, nr(e[k]), b]; e[k] = u.in; } else return null;
  }
  const m = t.attackRest || (t.priority || [])[0] || (t.opening || [])[0], f = t.finisher && K.macher.includes(nr(t.finisher)) ? Math.min(2, +t.finishPoint || 1) : 0;
  const x = { b: F.BOSS.indexOf(sp), m: nr(m), s: s.map(nr), e: e.map(nr), r, li: nr(t.libero.id), lf: Math.max(0, F.LF.indexOf(t.liberoFor || 'off')), x: [], g: 0, z, f, a: t.concedeFirst ? 1 : 0 };
  x.x = bank().filter(i => (t.bench || []).some(p => p && p.id === ids[i]) && !x.e.includes(i) && x.z[1] !== i);
  return e.includes(m) && ![x.m, x.li, ...x.s, ...x.e].some(i => i < 0) && new Set(x.s).size === 6 && new Set(x.e).size === 6 ? x : null;
}
let fest = null;
const reiter = reg => { if (!fest) fest = [...fs.readFileSync(path.join(ROOT, 'cc/index.html'), 'utf8').matchAll(/^const BEST_B_(G|JP)_([RPQB]) = (\{.*\});\s*$/gm)].map(q => ({ reg: q[1] === 'G' ? 'gl' : 'jp', sp: F.BOSS.find(b => b[0].toUpperCase() === q[2]), t: JSON.parse(q[3]) })); return fest.filter(q => q.reg === reg); };
function bekannte(reg) {
  if (PEAK) return require('./peak.cjs').bekannte(reg);
  const C = motor(), P = C.PTEAM[reg].T, out = [], schon = new Set(); let weg = 0;
  const rein = (id, t, sp) => { const x = alsX(t, sp); if (!x) { weg++; return; } const k = F.schluessel(x); if (!schon.has(k)) { schon.add(k); out.push({ x, id }); } };
  for (const q of reiter(reg)) rein(q.t.attackRest || 0, q.t, q.sp);
  for (const id of Object.keys(P)) for (const sp of Object.keys(P[id])) rein(+id, R.ptTeam(C, reg, +id, sp), sp);
  return Object.assign(out, { weg });
}
// Diese Karten helfen allein von der Bank aus (gemessen: gleiche Startwerte mit und ohne sie, tools/me/finder/LIESMICH.md)
const BANK = [5401, 6102, 5203, 6001, 5102], bank = () => BANK.map(nr).filter(i => i >= 0);

// Teilt Aufgaben auf Worker auf: datei wird je Worker einmal gestartet (workerData = extra), bekommt je Nachricht eine Aufgabe und antwortet mit dem Ergebnis
function verteile(datei, extra, aufgaben, { worker = +process.env.WORKER || Math.max(1, os.cpus().length), fertig = () => {} } = {}) {
  return new Promise((ja, nein) => {
    let k = 0, offen = aufgaben.length; if (!offen) return ja();
    for (let i = 0; i < Math.min(worker, aufgaben.length); i++) {
      const w = new Worker(datei, { workerData: extra }), weiter = () => { if (k < aufgaben.length) w.postMessage(aufgaben[k++]); else w.terminate(); };
      w.on('error', nein); w.on('message', o => { fertig(o); if (!--offen) ja(); weiter(); }); weiter();
    }
  });
}

// ---------------------------------------------------------------- Womit die Schritte 1 bis 4 rechnen: Ausrüstung und Modell aus dem Arbeitsordner
// {M, W}: M wie das fertige Paket (ids, pots, aus, haupt, pas, cheer), W je Region die Gewichte. Fehlt dort noch ein Modell, zählen die Gewichte aus
// me/finder-modell.js, auf die heutige Kartenliste übertragen: Eine neue Karte beginnt dann bei null, wie eine durchschnittliche
const WUERFE = t => ({ Strength: 30, AtkTech: 6, [t + 'Pct']: 6, [t + 'Flat']: 6 }), satz = (set4, set2, I, II) => ({ set4, set2, I, II, IV: 'Receive', VI: I, lvl: 12, rolls: WUERFE(I) });
const POT = {
  P1: satz('Status EnH.', 'Morale Surge', 'Power', 'Strength'), P2: satz('Power Rise', 'Morale Surge', 'Power', 'Strength'), P3: satz('Power Vibe', 'Morale Surge', 'Power', 'Strength'),
  Q1: satz('Rapid Quick Attack', 'Morale Surge', 'Quick', 'Strength'), Q2: satz('Sharp Sense', 'Rapid Quick Attack', 'Quick', 'Strength'), Q3: satz('Sharp Sense', 'Morale Surge', 'Quick', 'Strength'), Q4: satz('Rapid Quick Attack', 'Sharp Sense', 'Quick', 'Quick')
};
// Coach-Angebote (Coach 1 = Schnellangriff, alle anderen) wie in den bekannten Bestteams, [Position ('' = die des Hauptangreifers), Art, Werte]
const PAS = { quick: [['', 'r9', [11, 5, 2]], ['', 'r10', [11, 13]], ['S', 'r3', [11, 11]], ['S', 'r4', [11]], ['MB', 'r4', [11]]], sonst: [['', 'r9', [11, 5, 2]], ['', 'r10', [11, 13]], ['S', 'r3', [11, 11]], ['S', 'r4', [11]], ['Li', 'r5', [11, 11]]] };
const lies = (dir, f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f))); } catch (e) { return null; } };
// Merkmale des Schätzmodells im Kern: Kommt eine Art dazu oder ändert sich ihre Größe, liest die Seite die alten Gewichte an der falschen Stelle
const form = () => crypto.createHash('sha1').update(JSON.stringify([O.size, O.arten, F.plan(7)])).digest('hex').slice(0, 12);

function arbeitspaket(dir) {
  if (PEAK) return require('./peak.cjs').arbeitspaket(dir);
  const aus = lies(dir, 'ausruestung.json'); if (!aus || !aus.rollen) throw new Error('ausruestung.json fehlt in ' + dir + ': erst Schritt 1');
  const pots = [], wo = new Map(), pot = p => { const k = JSON.stringify(p); if (!wo.has(k)) { wo.set(k, pots.length); pots.push(p); } return wo.get(k); };
  const rollen = {}, haupt = {}, W = {}, C = motor(), f = path.join(dir, 'modell.f32');
  let w = fs.existsSync(f) ? new Float32Array(new Uint8Array(fs.readFileSync(f)).buffer) : null; if (!w || w.length !== O.size) { const M = require(path.join(ROOT, 'me/finder-modell.js')); w = M.form === form() ? uebertragen(M) : new Float32Array(O.size); }   // andere Merkmale: Das Modell lernt von null an
  for (const reg of REGIONEN) {
    // Karten, die es in dieser Region noch nicht gibt, bekommen die Werte aus Japan: Sobald sie erscheinen, kann die Suche sie nehmen
    rollen[reg] = aus.rollen[reg].map((o, i) => { const q = Object.keys(o).length ? o : aus.rollen.jp[i], v = {}; for (const r in q) if (r === 'B' || r === 'L' || JSON.stringify(q[r]) !== JSON.stringify(q.B)) v[r] = [pot(q[r].pot), q[r].mem || 0]; return v; });
    haupt[reg] = {}; W[reg] = Float32Array.from(w).fill(-9, O.g, O.g + n * 12);   // -9 = diese Fassung gibt es nicht
    ids.forEach((id, i) => { if (K.pos[i] > 2) return; haupt[reg][id] = [0, 1, 2, 3].map(b => {
      // höchstens drei Fassungen, und nur solche, die höchstens 8 % schwächer sind als die beste
      const t = aus.haupt[`${reg}|${id}|${b}`] || aus.haupt[`jp|${id}|${b}`] || [erste(i)], nah = t.filter(v => v.d > t[0].d - .08).slice(0, 3);
      nah.forEach((v, j) => { W[reg][O.g + (i * 4 + b) * 3 + j] = v.d; }); return nah.map(v => [pot(POT[v.pot]), v.mem || 0, v.coach]);
    }); });
  }
  return { M: { ids, bank: bank().map(i => ids[i]), pots, aus: rollen, haupt, pas: PAS, cheer: R.ptTeam(C, 'gl', Object.keys(C.PTEAM.gl.T)[0], 'power').cheer }, W };
}
// Die erste Fassung ist der Nullpunkt, gegen den alle anderen gemessen werden
const erste = i => ({ pot: K.pos[i] === 2 ? 'Q1' : 'P1', mem: MEM[F.POS[K.pos[i]]][0], coach: K.pos[i] === 2 ? 1 : 5, d: 0 });
// Memorys, mit denen Hauptangreifer in den Bestteams beider Regionen punkten
const MEM = { WS: [215201, 215701, 215004, 215703, 215104, 211608, 215505, 215306], OP: [255204, 255603, 255401, 255503, 256002, 251216, 251503], MB: [225001, 225301, 225702, 225802, 222710, 220001, 225901, 226101] };
// Gibt es die Memory in dieser Region? 215201 gehört zur Karte 5201: Memorys von SP-Karten gibt es erst mit der Karte
const memDa = (reg, id) => { const s = String(id), i = nr(+(s[2] + s.slice(3))); return reg === 'jp' || s[2] < '5' || i < 0 || erschienen(ids[i]); };
// Gewichte eines fertigen Pakets auf die heutige Kartenliste umsetzen
function uebertragen(M) {
  const alt = F.gewichte(M, 'gl'), A = F.plan(M.ids.length), w = new Float32Array(O.size), neu = M.ids.map(nr), k = A.n; if (A.arten.length !== O.arten.length) throw new Error('me/finder-modell.js passt nicht zum Kern');
  const arten = Object.keys(A).filter(q => q !== 'n' && q !== 'size' && q !== 'arten');
  for (const q of arten) {
    const [a, z] = A.arten[arten.indexOf(q)], len = z - a;
    if (len === k * k) { for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) if (neu[i] >= 0 && neu[j] >= 0) w[O[q] + neu[i] * n + neu[j]] = alt[a + i * k + j]; } // Paare
    else if (q === 'c' || q === 'l') { const s = len / k / 2; for (let r = 0; r < 2; r++) for (let i = 0; i < k; i++) if (neu[i] >= 0) for (let j = 0; j < s; j++) w[O[q] + (r * n + neu[i]) * s + j] = alt[a + (r * k + i) * s + j]; }
    else if (['m', 'ml', 'mb', 'pe', 'cb', 'cs', 'ls', 'ps', 'csr', 'li', 'll', 'lb', 'bx', 'ci', 'lx', 'tm', 'te', 'ts'].includes(q)) { const s = len / k; for (let i = 0; i < k; i++) if (neu[i] >= 0) for (let j = 0; j < s; j++) w[O[q] + neu[i] * s + j] = alt[a + i * s + j]; }
    else if (q !== 'g') for (let j = 0; j < len; j++) w[O[q] + j] = alt[a + j];
  }
  return w;
}

const kern = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'sim/core/manifest.json'))).version;   // Stand des Rechenkerns
const ordner = p => { const d = path.resolve(p || path.join(os.tmpdir(), 'hfh-finder')); fs.mkdirSync(d, { recursive: true }); return d; };
const name = i => { const c = cards[ids[i]]; return c ? c[0] : '?'; };
module.exports = { PEAK, DATEI: PEAK ? 'me/finder-peak-modell.js' : 'me/finder-modell.js', alsX, ROOT, R, F, K, O, REGIONEN, ids, n, nr, cards, daten, da, konto, voll, bekannte, bank, BANK, motor, verteile, ordner, lies, arbeitspaket, uebertragen, form, erste, POT, MEM, memDa, kern, name, klon };
