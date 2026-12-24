/* Reihenfolge der Charaktere nach Erscheinen (Emder 17.12.2026):
   je Seltenheit (SP, UR, SSR, SR, R, N) zuerst alle Charaktere mit Global-Termin nach Global-Datum,
   danach die nur-JP-Charaktere nach JP-Datum. Daten aus wiki/lib/release.js (window.HFH_REL.chars).
   Karten ohne Banner-Datum (SSR/SR/R/N, Event-UR) behalten ihren Platz aus der hfh-builder-Liste.
   Laden NACH release.js. Nutzung: hfhRelOrder(liste) -> neu sortierte Kopie, hfhRelIdx(id) -> Platz. */
(function (root) {
  'use strict';
  // Spielerbank von hfh-builder (alle Karten, Low Rarity an), Stand 30.10.2026 = Grundreihenfolge
  const BASE = [5001,5003,5101,5102,5201,5202,5203,5301,5302,5401,5402,5501,5502,5503,5504,5601,5602,5603,5701,5702,5801,5802,5004,5005,5901,5902,5903,5103,5104,5204,5205,5206,5303,5304,5305,5306,6001,6002,5505,5506,5507,6101,6102,5604,5605,5703,5704,2301,1601,1301,1201,1704,2707,2711,2605,2606,2510,2513,1109,1110,1139,1101,1103,1104,1105,1111,1605,1608,1610,1603,1604,1614,1231,1204,1216,1305,1331,1303,1311,1507,1506,1527,1503,1705,1707,1711,1702,2201,2701,2710,2704,2715,2705,1140,1131,1102,1133,1134,1135,1141,1112,1106,1234,1202,1203,1206,1207,1212,1213,1246,1335,1333,1341,1304,1302,1306,1307,1309,1537,1536,1557,1501,1502,1533,1512,1612,1703,2203,2204,2702,3202,1142,1136,1107,1108,1312,1513,1508,1511,1712,2202,2207,2205,2211,2713,2714,1404,1401,1403,1405,1409,1410,1412,2001,2021,3101,3205,3206,3106,3105,3103,3104,3102,3201,3210,3203,3212];
  const RARS = ['SP', 'UR', 'SSR', 'SR', 'R', 'N'];
  function relInfo() {
    const R = root.HFH_REL, m = {};
    if (R && Array.isArray(R.chars)) R.chars.forEach((c) => { if (c && (c.gl || c.jp)) m[c.id] = c; });
    return m;
  }
  // Vergleich zweier Charaktere mit Datum: Global zuerst (nach Global-Datum, bei Gleichstand JP-Datum), dann nur-JP nach JP-Datum
  function cmpRel(a, b) {
    const ag = a.gl ? 0 : 1, bg = b.gl ? 0 : 1;
    if (ag !== bg) return ag - bg;
    const ad = (ag === 0 ? a.gl : a.jp) || '', bd = (bg === 0 ? b.gl : b.jp) || '';
    if (ad !== bd) return ad < bd ? -1 : 1;
    const aj = a.jp || '9', bj = b.jp || '9';
    return aj < bj ? -1 : aj > bj ? 1 : 0;
  }
  // Sortiert nur die Charaktere mit Datum neu, und zwar auf den Plätzen, die ihre Seltenheit in der Liste schon hat.
  // Alles ohne Datum bleibt, wo es war. So bleibt die Gruppierung nach Seltenheit erhalten.
  function hfhRelOrder(list) {
    const src = (list || BASE).slice(), rel = relInfo(), idx = new Map(src.map((id, i) => [id, i]));
    RARS.concat(['?']).forEach((r) => {
      const slots = [], ids = [];
      src.forEach((id, i) => { const c = rel[id]; if (c && (c.r || '?') === r) { slots.push(i); ids.push(id); } });
      if (ids.length < 2) return;
      ids.sort((a, b) => cmpRel(rel[a], rel[b]) || idx.get(a) - idx.get(b));
      slots.forEach((s, k) => { src[s] = ids[k]; });
    });
    return src;
  }
  let IDX = null;
  function hfhRelIdx(id) {
    if (!IDX) { IDX = {}; hfhRelOrder(BASE).forEach((x, i) => { IDX[x] = i; }); }
    const i = IDX[id]; return i == null ? 9999 : i;
  }
  // Gibt es die Karte in Global schon? Aus dem Release-Plan: ab dem Start ihres ersten Global-Banners. Wer im Plan gar nicht vorkommt, ist eine Grundkarte und war von Anfang an dabei.
  // Ohne Plan null, dann gilt der Merker der Seite. Dieselbe Regel wie im Rechenkern (HFH.isGlobal, geprüft in tools/cc/nur-global-test.cjs).
  function hfhInGlobal(id, t) {
    const R = root.HFH_REL; if (!R || !Array.isArray(R.chars) || !Array.isArray(R.gl)) return null;
    return !R.chars.some((c) => c.id === +id) || R.gl.some((b) => b.s && Date.parse(b.s + 'Z') <= (t || Date.now()) && (b.c || []).includes(+id));
  }
  root.hfhInGlobal = hfhInGlobal;
  root.hfhRelOrder = hfhRelOrder;
  root.hfhRelIdx = hfhRelIdx;
  root.hfhRelCmp = cmpRel;
  if (typeof module !== 'undefined' && module.exports) module.exports = {hfhRelOrder, hfhRelIdx, hfhInGlobal, BASE};
})(typeof window !== 'undefined' ? window : globalThis);
