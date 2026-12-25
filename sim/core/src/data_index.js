(function (root) {
'use strict';
const HFH = root.HFH;
HFH.loadData = function (D) {
  D.charById = {}; for (const c of D.characters) D.charById[c.id] = c;
  D.memById = {}; for (const m of D.memories) D.memById[m.id] = m;
  D.bondById = {}; for (const b of D.bonds) D.bondById[b.id] = b;
  HFH.DATA = D; return D;
};
// release order of SP characters (JP/TW). Global data state: up to Yaku (Fireworks Festival) (23.12.2026); on the page it moves on by date (below).
HFH.SP_ORDER = [5001, 5003, 5101, 5102, 5201, 5202, 5203, 5301, 5302, 5401, 5402, 5501, 5502, 5503, 5504, 5601, 5602, 5603, 5701, 5702, 5801, 5802, 5004, 5005, 5901, 5902, 5903, 5103, 5104, 5204, 5205, 5206, 5303, 5304, 5305, 5306, 6001, 6002, 5505, 5506, 5507, 6101, 6102, 5604, 5605, 5703, 5704];
HFH.GLOBAL_LAST = 5303;
// 4.63.294 (10.12.2026): on the page, Global moves forward on its own along the release plan of the wiki. The hub loads
// wiki/lib/release.js (window.HFH_REL, made from the game tables cardlotteryconfig/lotterypoolconfig) before this script; every SP
// character whose first Global banner has started counts as released, and HFH.GLOBAL_LAST becomes the last of them in
// HFH.SP_ORDER. Banner times are in UTC (the tables' clock, Berlin = +1 h). Without the wiki file (the CC page on its own) the dates
// below are used, as known from the release plan of 26.11.2026. HFH.GLOBAL_LAST never goes below the value above (the state the
// team search and the "Soon in Global" data were computed for: HFH.GLOBAL_LAST_DATA). Node (tools, team search) keeps that value,
// so their results do not depend on the day they run.
HFH.GLOBAL_LAST_DATA = HFH.GLOBAL_LAST;
// 24.12.2026: a card without SP can be missing in Global as well. Takeru Nakashima (UR, 2301) never had a Global banner (wiki/lib/release.js: five in Japan, and Global's "Ultra Select Recruit"
// has the other eleven UR), so he, his memory and the collection bond he shares with Hinata (Jazz) count as Japan only until the plan has a Global banner with him that has started.
// The same for the two coaches Global's tables do not have (Norimune Kurosu 7, Ittetsu Takeda 8, as HFH_COACH_JP in the wiki); nothing moves them on, take them off by hand.
HFH.GL_MISSING = {2301: 1};
HFH.GL_MISSING_COACH = {7: 1, 8: 1};
HFH.GL_RELEASE = {5205: '2026-12-09T06:00', 5206: '2026-12-23T06:00', 5303: '2026-12-23T06:00', 5304: '2027-01-06T06:00'};
// start of the first Global banner of every SP character: from the wiki's release plan when there is one, else HFH.GL_RELEASE
HFH.glReleaseDates = function (rel) {
  const out = Object.assign({}, HFH.GL_RELEASE);
  if (rel && Array.isArray(rel.gl)) {
    const sp = new Set(HFH.SP_ORDER), first = {};
    for (const b of rel.gl) for (const id of b.c || []) if (sp.has(id) && b.s && (!first[id] || b.s < first[id])) first[id] = b.s;
    for (const c of rel.chars || []) if (sp.has(c.id) && c.gl && !first[c.id]) first[c.id] = c.gl + 'T06:00';
    Object.assign(out, first);
  }
  return out;
};
const started = (s, t) => !!s && Date.parse(s.length <= 10 ? s + 'T06:00Z' : s + 'Z') <= t;
// the last SP character (in HFH.SP_ORDER) that is out in Global at the time t (ms), never before HFH.GLOBAL_LAST_DATA
HFH.globalLastAt = function (t, rel) {
  const dates = HFH.glReleaseDates(rel), ORDER = HFH.SP_ORDER;
  let k = ORDER.indexOf(HFH.GLOBAL_LAST_DATA);
  ORDER.forEach((id, i) => { if (i > k && started(dates[id], t)) k = i; });
  return ORDER[Math.max(0, k)];
};
// the cards Global still misses at the time t (ms) although HFH.GLOBAL_LAST is further on: those of HFH.GL_MISSING, and every SP character
// a later one has overtaken. Global does not always keep to the order of Japan (Kageyama (Jazz) came two weeks before Hinata (Jazz)).
// Up to the data state (HFH.GLOBAL_LAST_DATA) only a card counts as overtaken whose first Global banner is known and still ahead
HFH.glMissingAt = function (t, rel) {
  const out = Object.assign({}, HFH.GL_MISSING), dates = HFH.glReleaseDates(rel), ORDER = HFH.SP_ORDER;
  for (const b of (rel && rel.gl) || []) if (b.s && Date.parse(b.s + 'Z') <= t) for (const id of b.c || []) delete out[id];
  const k = ORDER.indexOf(HFH.GLOBAL_LAST_DATA), on = ORDER.map(id => started(dates[id], t)), n = on.lastIndexOf(true);
  ORDER.forEach((id, i) => { if (i < n && !on[i] && (dates[id] || i > k)) out[id] = 1; });
  return out;
};
if (typeof document !== 'undefined') {
  // ?gldate=2027-01-10 shows the page as on that day (to check the step ahead of time)
  let t = Date.now();
  try { const q = new URLSearchParams(location.search).get('gldate'); if (q && !isNaN(Date.parse(q))) t = Date.parse(q); } catch (e) {}
  try { HFH.GLOBAL_LAST = HFH.globalLastAt(t, root.HFH_REL); HFH.GL_MISSING = HFH.glMissingAt(t, root.HFH_REL); } catch (e) {}
  HFH.GLOBAL_FROM_PLAN = !!(root.HFH_REL && root.HFH_REL.gl);
}
// order of the player bank on hfh-builder (all 163 cards, with 'Load Low Rarity Players' on), read on 30.10.2026
HFH.BUILDER_ORDER = [5001,5003,5101,5102,5201,5202,5203,5301,5302,5401,5402,5501,5502,5503,5504,5601,5602,5603,5701,5702,5801,5802,5004,5005,5901,5902,5903,5103,5104,5204,5205,5206,5303,5304,5305,5306,6001,6002,5505,5506,5507,6101,6102,5604,5605,5703,5704,2301,1601,1301,1201,1704,2707,2711,2605,2606,2510,2513,1109,1110,1139,1101,1103,1104,1105,1111,1605,1608,1610,1603,1604,1614,1231,1204,1216,1305,1331,1303,1311,1507,1506,1527,1503,1705,1707,1711,1702,2201,2701,2710,2704,2715,2705,1140,1131,1102,1133,1134,1135,1141,1112,1106,1234,1202,1203,1206,1207,1212,1213,1246,1335,1333,1341,1304,1302,1306,1307,1309,1537,1536,1557,1501,1502,1533,1512,1612,1703,2203,2204,2702,3202,1142,1136,1107,1108,1312,1513,1508,1511,1712,2202,2207,2205,2211,2713,2714,1404,1401,1403,1405,1409,1410,1412,2001,2021,3101,3205,3206,3106,3105,3103,3104,3102,3201,3210,3203,3212];
// 17.12.2026: characters with a banner date re-sorted by release (Global first by Global date, then JP-only by JP date), wiki/lib/relorder.js
if (typeof window !== 'undefined' && window.hfhRelOrder) HFH.BUILDER_ORDER = window.hfhRelOrder(HFH.BUILDER_ORDER);
HFH.isGlobal = function (id) { return !(HFH.GL_MISSING && HFH.GL_MISSING[id]) && HFH.SP_ORDER.indexOf(id) <= HFH.SP_ORDER.indexOf(HFH.GLOBAL_LAST); };
// 4.63.245 (26.11.2026): values per game version. The JP update of 26.11.2026 changed cards that Global already has; Global
// (1.1.9) still has the old values. data/hfh_data.json carries the Global values of those cards, HFH.JP_VALUES the JP ones
// (skill params per slot, training steps of +280 instead of +250). Cards Global does not have yet carry their JP values in the data.
// Source: JP tables before/after the update (skilllist.SkillIntroNumber, train), not tested in the game.
HFH.JP_VALUES = {
  chars: {
    5201: {S3: ["1/2/3", "1.5", "84", "2", "2.25", "180", "2", "30/50/70", "3", "20"], S4: ["1/2/3/4/5", "280/300/320/340/360", "0.75", "30", "2"]},
    5204: {S3: ["1/2/3", "50/55/60", "50", "8", "1", "3.5", "120"], S4: ["1/2/3/4/5", "300/315/330/345/360"]}
  },
  train: {5103: 280, 5602: 280, 5902: 280, 6102: 280}
};
// 4.63.264: what the Global tables (dump of 29.11.2026) hold for cards whose data entry carries the JP values; used for every
// team that plays in Global (regionData below). Shirabu (Blazing Beach): skilllist 5205101/301/401; his S1 counter stops at 99 stacks
// (99 x 0.5 = 49.5 % Set), his S2 has 8 net crossings of cooldown. Kita (Fireworks) and Kageyama (Jazz) have no Power specialty.
HFH.GL_VALUES = {
  chars: {5205: {S1: ["1/2/3", "10", "0.5", "40/49.5/49.5", "10", "200", "3", "15"], S3: ["1/2/3", "110", "150", "2", "5/7/10", "600", "25", "1200", "40"], S4: ["1/2/3/4/5", "250/265/280/295/310", "150", "4"]}},
  cd: {5205: {S2: 8}}, noSpec: {5304: 'Power', 5902: 'Power'}
};
// a team plays with the JP values when the rule region says 'jp', or (region 'auto') when one of its players is not in Global yet. Every other team plays with
// the Global values, also with 'auto' (4.63.325): up to 4.63.324 'auto' left the data as they are, so Shirabu (Blazing Beach), in Global since 09.12.2026, had his
// JP values and Kageyama (Jazz) the Power specialty Global does not give him. The pages always name the server; the Discord bot and the tools do not.
HFH.isJpTeam = function (team) {
  if (!team) return false; const ps = [...Object.values(team.slots || {}), team.libero, ...(team.bench || [])];
  return ps.some(q => q && q.id && !HFH.isGlobal(q.id));
};
// region 'gl' with cc.jpUS: Global, but Ushijima and Shirabu (Blazing Beach) and their bond 1242 play with the JP values
const JPD = new WeakMap();
// 4.63.291 (09.12.2026): region 'glf' ("Global Zukunft"): every card with the values of the Global tables (dump of 02.12.2026, they
// already hold all SP cards up to Yamaguchi (Halloween) 6102), only the cards Global's tables do not have yet (5604, 5605, 5703,
// 5704) with their JP values. Like 'gl', plus what the Global tables hold for cards whose data entry carries the JP values.
// 4.63.323: memory 226102 (Yamaguchi, Halloween) left the list, its serve power was 90/105/120/135/150 % all along (only the text said
// 80/110/140/170/200)
HFH.GLF_VALUES = {mems: {}};
HFH.regionData = function (D, team, cc) {
  const r = cc && cc.region, glf = r === 'glf', named = glf || r === 'gl' || r === 'global', jp = r === 'jp' || (!named && HFH.isJpTeam(team));
  if ((!jp && !named && !team) || !D || !D.charById) return D; // no server named and no team to tell it from
  const us = !!(cc && cc.jpUS), key = jp ? 'jp' : glf ? 'glf' : us ? 'glUS' : 'gl';
  let by = JPD.get(D); if (!by) JPD.set(D, by = {});
  if (by[key]) return by[key];
  const J = by[key] = Object.create(D); Object.defineProperty(J, 'characters', {get: () => D.characters.map(c => J.charById[c.id] || c)}); J.jp = jp; J.oldUS = key === 'gl' || key === 'glf'; J.glTab = !jp; J.glf = glf; J.charById = Object.assign({}, D.charById);
  const own = id => { const c = J.charById[id]; return c && (c === D.charById[id] ? J.charById[id] = Object.assign({}, c, {skills: Object.assign({}, c.skills)}) : c); };
  const put = (id, sl, o) => { const n = own(id); if (n && n.skills[sl]) n.skills[sl] = Object.assign({}, n.skills[sl], o); };
  const vals = (id, v) => { for (const sl of Object.keys(v)) put(id, sl, {params: v[sl]}); };
  if (jp) { for (const id of Object.keys(HFH.JP_VALUES.chars)) vals(id, HFH.JP_VALUES.chars[id]); return J; }
  const G = HFH.GL_VALUES;
  if (glf) { J.memById = Object.assign({}, D.memById); for (const id of Object.keys(HFH.GLF_VALUES.mems)) if (J.memById[id]) J.memById[id] = Object.assign({}, J.memById[id], {params: HFH.GLF_VALUES.mems[id]}); }
  if (us && !glf) vals(5204, HFH.JP_VALUES.chars[5204]);
  else {
    for (const id of Object.keys(G.chars)) vals(id, G.chars[id]);
    for (const id of Object.keys(G.cd)) for (const sl of Object.keys(G.cd[id])) put(id, sl, {cd: G.cd[id][sl]});
  }
  for (const id of Object.keys(G.noSpec)) { const n = own(id); if (n) n.specialty = n.specialty.filter(x => x !== G.noSpec[id]); }
  return J;
};
})(typeof window !== 'undefined' ? window : globalThis);
