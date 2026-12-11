/* Peak Challenge – N-Libero in den Meta-Teams (12.11.2026).
 * Wish of the user: where the libero does not matter, the meta team gets an N libero. For every team shown in the meta lists
 * the match engine played the team with its libero and with KEIGO TOOBETSU (N, the only N libero; Lv 80, skills max, with the
 * old libero's memory and potentials) against the top 5 of the other side in the team's pool, 450 matches each, same seeds.
 * s: 1 = swapped (the team loses less than 0.3 points per set and less than 3 % win rate without its libero).
 * The ranking of the meta lists stays the one computed with the old liberos (that is why only teams where it does not matter
 * are swapped). Keyed by the team's content like peak-why.js; c.liOrig keeps the old libero, c.liTest the test.
 * Must load before PEAK_META is set: it waits for "window.PEAK_META = ..." and changes the teams right then.
 */
(function (root) {
'use strict';
const N = 3212, SKILL = {"S1": 2, "S2": 2, "S3": 2, "S4": 3};
const LI = {"def|5302,5501,5701,5702,5801,5802|1104|0|1":{"o":1104,"dw":0,"dd":0,"n":450,"s":1},"def|5501,5602,5701,5702,5801,5802|2513|0|1":{"o":2513,"dw":0.002,"dd":0,"n":450,"s":1},"def|5402,5501,5701,5702,5801,5802|1207|0|1":{"o":1207,"dw":0.018,"dd":0.049,"n":450,"s":1},"def|5501,5502,5602,5701,5702,5801|5903|0|4":{"o":5903,"dw":0.047,"dd":0.147,"n":450,"s":0},"atk|5501,5602,5701,5702,5801,5802|1207|4|1":{"o":1207,"dw":0.011,"dd":0.062,"n":450,"s":1},"atk|5302,5501,5701,5702,5801,5802|1513|4|1":{"o":1513,"dw":0,"dd":0,"n":450,"s":1},"atk|5302,5402,5501,5701,5702,5801|1207|3|1":{"o":1207,"dw":0.011,"dd":0.084,"n":450,"s":1},"atk|5501,5502,5602,5701,5702,5801|5903|3|4":{"o":5903,"dw":0.011,"dd":0.031,"n":450,"s":1},"def|5102,5501,5505,5506,5601,5702|5507|0|7":{"o":5507,"dw":0.289,"dd":1.98,"n":450,"s":0},"def|2711,5501,5505,5506,5601,5702|5507|0|7":{"o":5507,"dw":0.282,"dd":1.802,"n":450,"s":0},"atk|5102,5501,5505,5506,5601,5702|5507|1|7":{"o":5507,"dw":0.227,"dd":1.644,"n":450,"s":0},"atk|5401,5501,5505,5601,5602,5702|5507|4|7":{"o":5507,"dw":0.104,"dd":0.929,"n":450,"s":0},"atk|5401,5501,5505,5506,5601,5702|5507|3|7":{"o":5507,"dw":0.229,"dd":1.762,"n":450,"s":0},"def|5302,5501,5701,5702,5801,5802|1513|0|1":{"o":1513,"dw":0,"dd":0,"n":450,"s":1},"def|5501,5602,5701,5702,5801,5802|1207|0|1":{"o":1207,"dw":0.007,"dd":0.02,"n":450,"s":1},"def|5302,5402,5501,5701,5702,5801|1207|0|1":{"o":1207,"dw":0.004,"dd":0.016,"n":450,"s":1},"atk|5302,5501,5701,5702,5801,5802|1104|2|1":{"o":1104,"dw":0,"dd":0,"n":450,"s":1},"atk|5501,5602,5701,5702,5801,5802|2513|4|1":{"o":2513,"dw":-0.033,"dd":-0.167,"n":450,"s":1},"atk|5501,5602,5701,5702,5801,5802|1207|3|1":{"o":1207,"dw":0.024,"dd":0.109,"n":450,"s":1},"atk|5402,5501,5701,5702,5801,5802|1207|4|1":{"o":1207,"dw":0,"dd":0.04,"n":450,"s":1},"def|5302,5401,5501,5505,5602,5702|5903|0|7":{"o":5903,"dw":0.26,"dd":1.753,"n":450,"s":0},"def|5302,5401,5501,5505,5506,5702|5507|0|7":{"o":5507,"dw":0.282,"dd":1.693,"n":450,"s":0},"def|5401,5501,5505,5506,5601,5702|5507|0|5":{"o":5507,"dw":0.249,"dd":1.758,"n":450,"s":0},"atk|5401,5501,5505,5506,5601,5702|5507|4|5":{"o":5507,"dw":0.182,"dd":1.376,"n":450,"s":0},"atk|2711,5501,5505,5506,5601,5702|5507|2|7":{"o":5507,"dw":0.213,"dd":1.647,"n":450,"s":0},"atk|5302,5401,5501,5505,5506,5702|5507|3|7":{"o":5507,"dw":0.22,"dd":1.402,"n":450,"s":0}};
const sig = (side, c) => side + '|' + Object.values(c.end).map(Number).sort((a, b) => a - b).join(',') + '|' + c.li + '|' + (c.subs || 0) + '|' + c.coach;
function adjust(M) {
  if (!M || M.__liN) return; M.__liN = true;
  for (const side of ['atk', 'def']) for (const c of M[side] || []) {
    const t = LI[sig(side, c)]; if (!t || !c.team || !c.team.libero || +c.li !== +t.o) continue;
    c.liTest = t;
    if (!t.s) continue;
    const old = c.team.libero;
    c.liOrig = c.li; c.li = N; c.liName = 'Toobetsu';
    c.team.libero = {id: N, lv: 80, skill: Object.assign({}, SKILL), memory: old.memory || null, pot: old.pot || null};
  }
}
root.PEAK_LI_N = {id: N, teams: LI, adjust};
if (root.PEAK_META) adjust(root.PEAK_META);
else {
  try {
    Object.defineProperty(root, 'PEAK_META', {configurable: true, enumerable: true, get: () => undefined,
      set: v => { try { adjust(v); } catch (e) { /* leave the data as it is */ } Object.defineProperty(root, 'PEAK_META', {value: v, writable: true, configurable: true, enumerable: true}); }});
  } catch (e) { /* the page sets PEAK_META some other way: no swap */ }
}
})(typeof window !== 'undefined' ? window : globalThis);
