// Inarizaki + Itachiyama "Winter Break" debuff team (Emder 17.12.2026, builder screenshot + YouTube video eZWOMxTxh6g by Python).
// Same method as ../lib.js (Nekoma): JP pool, full builds, every cheer at 6 stars, the 8 strongest JP teams of the other side.
const L = require(__dirname + '/../lib.js');
const {HFH, D, M, clone} = L;
const find = (id) => { for (const x of [...M.atk, ...M.def]) for (const p of [...Object.values(x.team.slots), x.team.libero, ...(x.team.bench || [])]) if (p && p.id === id) return clone(p); return null; };
const B = (id) => clone(M.builds[id] || find(id));
const SK = {S1: 3, S2: 3, S3: 3, S4: 5};
const quickPot = () => ({set4: 'Sharp Sense', set2: 'Rapid Quick Attack', I: 'Quick', II: 'Strength', IV: 'Spirit', VI: 'AtkTech', lvl: 12, rolls: {Strength: 30, AtkTech: 6, QuickPct: 6, QuickFlat: 6}});
const P = {sakusa: 5604, atsumu: 5602, suna: 5305, osamu: 5603, kita: 5304, tendo: 5601, komori: 5605};
const BUILD = {
  5604: () => B(5604), 5602: () => B(5602), 5304: () => B(5304), 5601: () => B(5601), 5605: () => B(5605),
  5305: () => ({id: 5305, lv: 80, skill: clone(SK), memory: {id: 225305, lv: 5}, pot: quickPot()}),
  5603: () => ({id: 5603, lv: 80, skill: clone(SK), memory: {id: 255603, lv: 5}, pot: quickPot()}),
};
const build = (id) => (BUILD[id] ? BUILD[id]() : B(id));
const coachOf = (id) => { const src = [...M.atk, ...M.def].find((x) => x.team.coach && x.team.coach.id === id); const c = clone((src || M.atk[0]).team.coach); c.id = id; return c; };
// the lineup of the screenshot: 1 Sakusa, 2 Atsumu, 3 Suna, 4 Osamu, 5 Kita, 6 Tendo, libero Komori, bench Kunimi SpF, Aone BB, Yamaguchi HW
function shot() {
  const c = coachOf(7); c.target = 5603;
  return {slots: {1: build(5604), 2: build(5602), 3: build(5305), 4: build(5603), 5: build(5304), 6: build(5601)}, libero: build(5605),
    bench: [build(5401), build(5203), build(6102)], liberoFor: 'MB', setterSlot: 'auto', attackPolicy: 'smart', priority: [], opening: [], attackRest: null,
    blockLead: null, subs: [], coach: c, bondStar: 5, specialty: 'quick', collLv: 5, collLvs: {}, concedeFirst: false, concedeSpikes: 'rand', finisher: null, finishPoint: 1};
}
const slotOf = (t, id) => { if (t.libero && t.libero.id === id) return 'L'; for (const s in t.slots) if (t.slots[s].id === id) return s; return null; };
const get = (t, id) => (t.libero && t.libero.id === id ? t.libero : Object.values(t.slots).find((p) => p.id === id) || (t.bench || []).find((p) => p.id === id));
module.exports = Object.assign({}, L, {P, build, B, find, coachOf, shot, get, slotOf, SK});
