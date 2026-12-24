/* Fly High Hub – gemeinsame Bausteine für Resonanz-Daten und Skill-Texte (23.12.2026).
   Die Seite „Reicht R2?“ (reso/app.js) und „Zwei Karten vergleichen“ (me/vergleich.js) lesen dieselben Dateien (reso/data.js, reso/text.js) und
   sollen dieselben Wörter und dieselben Zahlen im Skilltext zeigen. Nur reine Funktionen, keine Anzeige: so prüft sie auch ein Test in node. */
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.HFHReso = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const SK = ['S1', 'S2', 'S3', 'S4'];
  const tc = s => String(s || '').replace(/\b([A-Z][A-Z'’-]+)\b/g, w => w[0] + w.slice(1).toLowerCase());
  // Kurznamen wie in der Community: Nachname + Kürzel der Version (ScF = School Festival, SpF = Sports Festival …)
  const VAB = { 'winter sports': 'WS', 'winter break': 'WB', 'school festival': 'ScF', 'term-end': 'TE', 'fireworks festival': 'FF', 'sports festival': 'SpF', 'after-school': 'AS', 'blazing beach': 'BB', halloween: 'HW', 'school flag': 'Flag', 'kitagawa daiichi': 'Kitagawa Daiichi' };
  const short = c => tc(c.n).split(' ').pop() + (c.v ? ' ' + (VAB[String(c.v).toLowerCase()] || c.v) : '');
  // Kopien der Karte für einen Skill-Stand "3115": die erste Karte bringt überall Stufe 1, jede weitere +1 Skill-Stufe (R2 = 3, R4 = 7, alles max = 11 Kopien)
  const copies = sk => { const d = [...String(sk)].filter(x => x !== '-').map(Number); return d.reduce((a, b) => a + b, 0) - d.length + 1; };
  // Urteil in einem Satz; x = Eintrag aus RESO.cc[…] oder RESO.peak, T = Sprachwahl der Seite
  const verdict = (x, T) => x.flat ? T('Resonanz fast egal', 'Resonance hardly matters') : x.en <= 1 ? T('R1 reicht', 'R1 is enough') : x.en === 2 ? T('R2 reicht', 'R2 is enough') : x.en === 3 ? T('Braucht R3', 'Needs R3')
    : x.en === 4 ? T('Braucht R4', 'Needs R4') : x.en === 5 ? T('Braucht R5', 'Needs R5') : T('Braucht alles (R6)', 'Needs everything (R6)');

  // ---- Texte: Skill und Resonanz-Effekt mit Zahlen. TX = window.RESO_TXT, jp = JP-Zahlen nehmen, wo sie abweichen
  const text = (TX, id, k, jp) => { const g = (TX.gl[id] || {})[k]; if (!g) return null; const j = jp ? (TX.jp[id] || {})[k] : null; return { n: g.n, d: g.d, p: j || g.p }; };
  const pv = (p, lv) => { const a = String(p).split('/'); return a[Math.min(a.length, lv || a.length) - 1]; };
  // mark(zahl) rahmt die eingesetzten Zahlen ein (die Vergleichsseite macht sie fett); ohne mark kommt der reine Text
  const fill = (s, lv, mark) => s ? String(s.d || '').replace(/^\[Lv\.\{0\}\]:\s*/, '').replace(/\{(\d+)\}/g, (m, i) => s.p[i] == null ? m : mark ? mark(pv(s.p[i], lv)) : pv(s.p[i], lv)).replace(/^\[Lv\.\d+\]:\s*/, '').replace(/\\n|\n/g, ' ') : '';
  // Was sich an einem Skill zwischen zwei Stufen ändert: die Zahlen, die je Stufe wachsen
  const lvDiff = (s, a, b) => !s ? '' : s.p.map((p, i) => i === 0 || !String(p).includes('/') ? null : pv(p, a) === pv(p, b) ? null : `${pv(p, a)} → ${pv(p, b)}`).filter(Boolean).join(', ');

  return { SK, VAB, tc, short, copies, verdict, text, pv, fill, lvDiff };
});
