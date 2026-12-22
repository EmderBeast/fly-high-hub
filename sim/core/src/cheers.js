/* Team Cheer: the cheers of the Global version with values seen in the game (stars = the level the values belong to) and helpers for the UI.
 * a = Active Stats (count towards the collection "Stat Buff" for every player),
 * d = [basic stats, Team Morale] given when the cheer is deployed ("when entering a match").
 * The engine part (HFH.applyCheer) lives in support.js.
 */
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {};
const C = (id, name, r, stars, a, d, own) => ({id, name, r, stars, a, d, own: own !== false});
HFH.CHEERS = [
  C('kiyoko-sport', 'Kiyoko Shimizu (Sportswear)', 'gold', 6, {Power: 39, Serve: 38}, [53, 6]),
  C('yachi-uni', 'Hitoka Yachi (Uniform)', 'gold', 6, {Receive: 39, Save: 38}, [53, 6]),
  C('aoba', 'Aoba Johsai Cheer Squad', 'gold', 6, {Set: 39, Serve: 38}, [53, 6]),
  C('shira', 'Shiratorizawa Cheer Squad', 'gold', 6, {Power: 39, Block: 38}, [53, 6]),
  C('date', 'Date Kogyo Cheer Squad', 'gold', 6, {Power: 39, Block: 38}, [53, 6]),
  C('takinoue', 'Yusuke Takinoue', 'gold', 6, {Quick: 39, Set: 38}, [53, 6]),
  C('shimada', 'Makoto Shimada', 'gold', 6, {Set: 39, Save: 38}, [53, 6]),
  C('yachi-cheer', 'Hitoka Yachi (Cheerleader)', 'gold', 6, {Quick: 39, Receive: 38}, [53, 6]),
  C('saeko-cap', 'Saeko Tanaka (Cheer Captain)', 'gold', 4, {Power: 34, Receive: 34}, [47, 5]),
  C('karasuno', 'Karasuno Cheer Squad', 'gold', 4, {Quick: 34, Save: 34}, [47, 5]),
  C('inarizaki', 'Inarizaki Cheer Squad', 'gold', 4, {Set: 34, Serve: 34}, [47, 5]),
  C('fukurodani', 'Fukurodani Cheer Squad', 'gold', 4, {Quick: 34, Block: 34}, [47, 5]),
  C('yachi-winter', 'Hitoka Yachi (Winterwear)', 'gold', 4, {Quick: 34, Receive: 34}, [47, 5]),
  C('saeko-spring', 'Saeko Tanaka (Springwear)', 'gold', 4, {Power: 35, Set: 35}, [47, 5]),
  C('kiyoko-cap', 'Kiyoko Shimizu (Cheer Captain)', 'gold', 4, {Quick: 35, Receive: 35}, [47, 5]),
  C('kiyoko-uni', 'Kiyoko Shimizu (Uniform)', 'gold', 3, {Quick: 30, Serve: 30}, [42, 4.5]),
  C('yachi-sport', 'Hitoka Yachi (Sportswear)', 'gold', 2, {Receive: 26, Serve: 26}, [36, 4]),
  C('johzenji', 'Johzenji Cheer Squad', 'gold', 2, {Quick: 26, Save: 26}, [36, 4]),
  C('akiteru', 'Akiteru Tsukishima', 'purple', 6, {Block: 29, Receive: 29}, [39, 5]),
  C('amanai', 'Kanoka Amanai', 'purple', 6, {Quick: 29, Set: 29}, [39, 5]),
  C('michimiya', 'Yui Michimiya', 'purple', 6, {Power: 29, Serve: 29}, [39, 5]),
  C('tashiro', 'Hidemi Tashiro', 'purple', 6, {Quick: 29, Block: 29}, [39, 5]),
  C('uchizawa', 'Hidenori Uchizawa', 'purple', 6, {Save: 29, Receive: 29}, [39, 5]),
  C('mori', 'Yukinari Mori', 'purple', 6, {Quick: 29, Save: 29}, [39, 5]),
  C('akane', 'Akane Yamamoto', 'purple', 6, {Quick: 29, Receive: 29}, [39, 5]),
  C('alisa', 'Alisa Haiba', 'purple', 6, {Power: 29, Save: 29}, [39, 5]),
  C('nekoma', 'Nekoma Cheer Squad', 'gold', 1, {Block: 11, Receive: 10}, [15, 3], false)
];
// values per star [[active 1, active 2], [deploy basic, deploy morale]]; est = estimated, not seen in the game yet
HFH.CHEER_STARS = {
  gold: {1: [[11, 10], [15, 3]], 2: [[26, 26], [36, 4]], 3: [[30, 30], [42, 4.5]], 4: [[34, 34], [47, 5]], 5: [[37, 36], [50, 5.5]], 6: [[39, 38], [53, 6]], est: [1, 5]},
  purple: {1: [[8, 8], [11, 2.5]], 2: [[20, 20], [27, 3.5]], 3: [[23, 23], [31, 4]], 4: [[26, 26], [35, 4]], 5: [[28, 27], [37, 4.5]], 6: [[29, 29], [39, 5]], est: [1, 2, 3, 4, 5]}
};
HFH.cheerInfo = id => HFH.CHEERS.find(c => c.id === id);
// Exact values per star step from the game table supportstarupconf (19.12.2026, Emder: hub Team Rating 9 895 below the game).
// The game sends each cheer as star_id = cheer * 100 + star * 10 + step (0x2501; steps 0..5 per star, top x60). Row = step
// (00..05, 10..15, ..., 50..55, 60): [active 1, active 2, deployed basic stats, deployed Team Morale]; the active stats in the
// order of HFH.CHEERS (same stat ids as the table). Cheers with the same numbers share one list (of: cheer -> list).
HFH.CHEER_STEPS = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 14, 15, 20, 21, 22, 23, 24, 25, 30, 31, 32, 33, 34, 35, 40, 41, 42, 43, 44, 45, 50, 51, 52, 53, 54, 55, 60];
HFH.CHEER_SID = {rows: [[[11,10,15,3],[12,11,17,3],[14,12,18,3],[15,14,20,3],[16,15,22,3],[18,16,23,3],[19,18,25,3.5],[20,19,26,3.5],[20,20,27,3.5],[21,20,29,3.5],[22,21,30,3.5],[22,22,31,3.5],[23,22,32,4],[24,23,33,4],[24,24,34,4],[25,24,35,4],[26,25,35,4],[26,26,36,4],[27,26,37,4.5],[28,27,38,4.5],[28,28,39,4.5],[29,28,40,4.5],[30,29,41,4.5],[30,30,42,4.5],[31,30,43,5],[32,31,44,5],[32,32,45,5],[33,32,46,5],[34,33,46,5],[34,34,47,5],[35,34,48,5.5],[36,35,49,5.5],[36,36,50,5.5],[37,36,51,5.5],[38,37,51,5.5],[38,38,52,5.5],[39,38,53,6]],[[11,10,15,3],[12,11,17,3],[14,12,18,3],[15,14,20,3],[16,15,22,3],[18,16,23,3],[19,18,25,3.5],[20,19,26,3.5],[20,20,27,3.5],[21,20,29,3.5],[22,21,30,3.5],[22,22,31,3.5],[23,22,32,4],[24,23,33,4],[24,24,35,4],[25,24,35,4],[26,25,35,4],[26,26,36,4],[27,26,37,4.5],[28,27,38,4.5],[28,28,39,4.5],[29,28,40,4.5],[30,29,41,4.5],[30,30,42,4.5],[31,30,43,5],[32,31,44,5],[32,32,45,5],[33,32,46,5],[35,33,46,5],[35,35,47,5],[35,35,48,5.5],[36,35,49,5.5],[36,36,50,5.5],[37,36,51,5.5],[38,37,51,5.5],[38,38,52,5.5],[39,38,53,6]],[[11,10,15,2],[12,11,17,3],[14,12,18,3],[15,14,20,3],[16,15,22,3],[18,16,23,3],[19,18,25,3.5],[20,19,26,3.5],[20,20,27,3.5],[21,20,29,3.5],[22,21,30,3.5],[22,22,31,3.5],[23,22,32,4],[24,23,33,4],[24,24,34,4],[25,24,35,4],[26,25,35,4],[26,26,36,4],[27,26,37,4.5],[28,27,38,4.5],[28,28,39,4.5],[29,28,40,4.5],[30,29,41,4.5],[30,30,42,4.5],[31,30,43,5],[32,31,44,5],[32,32,45,5],[33,32,46,5],[34,33,46,5],[34,34,47,5],[35,34,48,5.5],[36,35,49,5.5],[36,36,50,5.5],[37,36,51,5.5],[38,37,51,5.5],[38,38,52,5.5],[39,38,53,6]],[[8,7,11,2],[9,8,12,2],[10,9,14,2],[11,10,15,2],[12,11,16,2],[13,12,18,2],[14,13,19,2.5],[15,14,20,2.5],[15,15,20,2.5],[16,15,21,2.5],[16,16,22,2.5],[17,16,22,2.5],[17,17,23,3],[18,17,24,3],[18,18,24,3],[19,18,25,3],[19,19,26,3],[20,19,26,3],[20,20,27,3.5],[21,20,28,3.5],[21,21,28,3.5],[22,21,29,3.5],[22,22,30,3.5],[23,22,30,3.5],[23,23,31,4],[24,23,32,4],[24,24,32,4],[25,24,33,4],[25,25,34,4],[26,25,34,4],[26,26,35,4.5],[27,26,36,4.5],[27,27,36,4.5],[28,27,37,4.5],[28,28,38,4.5],[29,28,38,4.5],[29,29,39,5]]],
  of: {'kiyoko-sport': 0, 'yachi-uni': 0, 'aoba': 0, 'shira': 0, 'date': 0, 'takinoue': 0, 'shimada': 0, 'yachi-cheer': 1, 'saeko-cap': 0, 'karasuno': 0, 'inarizaki': 0, 'fukurodani': 0, 'yachi-winter': 0, 'saeko-spring': 1, 'kiyoko-cap': 1, 'kiyoko-uni': 2, 'yachi-sport': 0, 'johzenji': 0, 'akiteru': 3, 'amanai': 3, 'michimiya': 3, 'tashiro': 3, 'uchizawa': 3, 'mori': 3, 'akane': 3, 'alisa': 3, 'nekoma': 0}};
// a cheer's values from the game's star_id (false when the table does not know it)
HFH.cheerSetSid = function (c, sid) {
  const T = HFH.CHEER_SID, g = T.of[c.id], i = HFH.CHEER_STEPS.indexOf(+sid % 100), e = g != null && i >= 0 ? T.rows[g][i] : null;
  if (!e) return false;
  const inf = HFH.cheerInfo(c.id), keys = Object.keys((inf && inf.a) || c.a), a = {};
  a[keys[0]] = e[0]; if (keys[1]) a[keys[1]] = e[1];
  c.a = a; c.d = [e[2], e[3]]; c.sid = +sid; c.stars = Math.max(1, Math.floor((+sid % 100) / 10));
  return true;
};
// a fresh start: no cheer owned, every cheer at 1 star, nothing deployed
HFH.cheerDefault = () => ({on: true, list: HFH.CHEERS.map(c => { const t = HFH.CHEER_STARS[c.r][1], k = Object.keys(c.a), a = {}; a[k[0]] = t[0][0]; if (k[1]) a[k[1]] = t[0][1]; return {id: c.id, own: false, stars: 1, a, d: t[1].slice()}; }), slots: [null, null, null]});
// a player's state of 30.10.2026: 26 of 27 cheers owned with the stars and values above, Kiyoko Shimizu (Sportswear),
// Shiratorizawa and Date Kogyo Cheer Squad deployed, Rating Bonus 16180 (read in game)
HFH.CHEER_MINE = {slots: ['kiyoko-sport', 'shira', 'date'], rb: 16180};
HFH.cheerMine = () => ({on: true, rb: HFH.CHEER_MINE.rb, list: HFH.CHEERS.map(c => ({id: c.id, own: !!c.own, stars: c.stars, a: Object.assign({}, c.a), d: c.d.slice()})), slots: HFH.CHEER_MINE.slots.slice()});
// a stored state without any owned cheer (the old "fresh start" default, also what "Mein Stand" loaded up to 4.31)
// 4.63.93: the cheers of "Beste Teams" (the user, 10.11.2026: "alle cheers auf maximum da es ja das beste team ist"): every cheer
// collected at 6 stars, three gold ones deployed (all gold give the same at 6 stars: +53 basic stats, +6 morale)
HFH.cheerMax = () => { const st = HFH.cheerDefault(); for (const c of st.list) { c.own = true; HFH.cheerSetStars(c, 6); } st.slots = HFH.CHEER_MINE.slots.slice(); return st; };
HFH.cheerEmpty = st => !st || !Array.isArray(st.list) || !st.list.some(c => c && c.own);
HFH.cheerNormalize = function (st) {
  const def = HFH.cheerDefault();
  if (!st || !Array.isArray(st.list)) return def;
  const by = {}; for (const c of st.list) if (c && c.id) by[c.id] = c;
  def.on = st.on !== false; def.rb = +st.rb > 0 ? Math.round(+st.rb) : 0;
  for (const c of def.list) {
    const o = by[c.id]; if (!o) continue;
    c.own = !!o.own; c.stars = +o.stars || c.stars;
    for (const k of Object.keys(c.a)) if (o.a && o.a[k] != null) c.a[k] = +o.a[k] || 0;
    if (Array.isArray(o.d)) c.d = [+o.d[0] || 0, +o.d[1] || 0];
    if (+o.sid > 0 && HFH.cheerSetSid(c, +o.sid)) continue;
    // 19.12.2026: the account import up to 4.63.308 set the stars of the game but kept the 1-star values (Rating Bonus about
    // 11 900 too low on a fully built account): such a cheer gets the values of its stars again
    const one = HFH.CHEER_STARS[(HFH.cheerInfo(c.id) || {}).r], t1 = one && one[1];
    if (t1 && c.stars > 1 && c.d[0] === t1[1][0] && c.d[1] === t1[1][1] && Object.values(c.a).every((v, i) => v === t1[0][i])) HFH.cheerSetStars(c, c.stars);
  }
  def.slots = [0, 1, 2].map(i => { const id = (st.slots || [])[i]; return id && def.list.some(c => c.id === id && c.own) ? id : null; });
  return def;
};
HFH.cheerSetStars = function (c, n) {
  const inf = HFH.cheerInfo(c.id); c.stars = n; delete c.sid;   // stars set by hand: the game's star step no longer holds
  const keys = Object.keys(c.a);
  if (inf && n === inf.stars) { for (const k of keys) c.a[k] = inf.a[k]; c.d = inf.d.slice(); return; }
  const t = inf && HFH.CHEER_STARS[inf.r][n]; if (!t) return;
  c.a[keys[0]] = t[0][0]; if (keys[1]) c.a[keys[1]] = t[0][1];
  c.d = [t[1][0], t[1][1]];
};
// what the engine needs: {buff: {Stat: n}, deploy: [{id, basic, morale}]}
HFH.cheerTeam = function (st) {
  if (!st || st.on === false) return null;
  const buff = {}; for (const s of HFH.C.STATS) buff[s] = 0;
  for (const c of st.list) if (c.own) for (const [k, v] of Object.entries(c.a)) buff[k] = (buff[k] || 0) + (+v || 0);
  const deploy = (st.slots || []).map(id => st.list.find(c => c.id === id && c.own)).filter(Boolean).map(c => ({id: c.id, basic: +c.d[0] || 0, morale: +c.d[1] || 0}));
  return {buff, deploy};
};
})(typeof window !== 'undefined' ? window : globalThis);
