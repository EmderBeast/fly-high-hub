// Kurzer Schlüssel eines Teams: wer wo steht, für wen der Libero kommt, wer wann wechselt, welcher Coach. Ändert sich davon etwas, passt eine alte Messung nicht mehr dazu.
// Memorys und Potentials zählen nicht mit: Eine andere Zusatzwertung verschiebt einen Verlust kaum, und das Wissen des Bots soll deswegen keine Antwort verlieren.
// Benutzt von tools/reso/ersatz.cjs (misst) und tools/wissen/ersatz.cjs (prüft, ob die Messung noch zum Team auf der Seite gehört).
'use strict';
module.exports = t => require('crypto').createHash('sha1').update(JSON.stringify([
  Object.keys(t.slots).sort((a, b) => a - b).map(k => [+k, t.slots[k] ? t.slots[k].id : 0]), t.libero ? t.libero.id : 0, t.liberoFor || '', (t.bench || []).filter(Boolean).map(p => p.id).sort(),
  (t.subs || []).map(s => [s.afterRally, s.out, s.in]), t.coach ? [+t.coach.id, +t.coach.target || 0] : 0, t.concedeFirst ? 1 : 0,
])).digest('hex').slice(0, 8);
