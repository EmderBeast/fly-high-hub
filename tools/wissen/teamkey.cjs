// Kurzer Schlüssel eines Teams: wer wo steht, für wen der Libero kommt, wer wann wechselt, wer angreift, welcher Coach. Ändert sich davon etwas, passt eine alte Messung
// nicht mehr dazu. Skills, Memorys, Potentials und Cheers zählen nicht mit: Eine andere Zusatzwertung verschiebt einen Verlust kaum, und das Wissen des Bots soll
// deswegen keine Antwort verlieren.
// Benutzt von tools/reso/ersatz.cjs (misst) und tools/wissen/ersatz.cjs (prüft, ob die Messung noch zum Team auf der Seite gehört).
'use strict';
const SKIP = new Set(['cheer', 'collLv', 'collLvs', 'bondStar', 'rating']);
module.exports = t => require('crypto').createHash('sha1').update(JSON.stringify(t, (k, v) => (SKIP.has(k) ? undefined : v && v.id && v.skill ? v.id : v))).digest('hex').slice(0, 8);
