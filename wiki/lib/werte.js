/* Erzeugt von tools/wiki/leicht.cjs aus lib/engine.js, nicht von Hand ändern: die kleinen Rechnungen des Wikis.
   Der Motor selbst lädt erst, wenn die Team-Wertung gebraucht wird (motor() in lib/builder.js). */
(function (root) {
"use strict";
const HFH = root.HFH = root.HFH || {}, STATS = ["Serve","Block","Set","Quick","Power","Save","Receive"], baseStatsOf = function (t, lv, raw, star) {
  const out = {};
  if (!t) { for (const s of STATS) out[s] = 1000; return out; }
  const w = [20, 40, 60, 70, 80];
  const map = {Serve: [3, 18], Block: [6, 21], Set: [7, 22], Quick: [4, 19], Power: [5, 20], Save: [9, 24], Receive: [8, 23]};
  lv = Math.max(1, Math.min(80, Math.round(+lv) || 80));   // Lv. 1 to 80, also without stars (an imported team can hold anything)
  if (star != null && +star >= 2) {
    const need = HFH.RANK_CAPS ? HFH.RANK_CAPS.filter(c => lv > c).length : 0;
    const s = Math.max(0, Math.min(t.length - 1, Math.max(need, Math.round(+star) - 2)));
    for (const [g, [r, a]] of Object.entries(map)) { const e = t[s][r] + (t[s][a] || 0) * lv; out[g] = raw ? e / 1e4 : Math.floor(e / 1e4); }
    return out;
  }
  for (const [g, [r, a]] of Object.entries(map)) {
    let e = t[0][r] + (t[0][a] || 0), s = 0;
    for (let o = 2; o <= lv; o++) {
      if (w.includes(o) && t[s + 1]) { s += 1; const n = t[s]; e = n[r] + (n[a] || 0) * o; }
      else e += t[s][a] || 0;
    }
    out[g] = raw ? e / 1e4 : Math.floor(e / 1e4);
  }
  return out;
}, BASE_MEMO = new WeakMap(), DEF = {block: true, receive: true, save: true};
HFH.COACH = {base:{1:29,2:36,3:42},lvAdd:{1:[0,9,17,26,34,42,51,59,68,76,84,93,101,110,118],2:[0,10,20,30,41,51,61,71,81,92,102,112,122,132,143]},basic:(L, r) => { L = Math.max(1, Math.min(15, Math.round(+L) || 15)); r = [1, 2, 3].includes(+r) ? +r : 3;
    return HFH.COACH.base[r] + (r === 3 ? 12 * (L - 1) : HFH.COACH.lvAdd[r][L - 1]); },force:{1:600,2:1000,3:2000},paF:{r:[4,1,[2000,2284,2570,2856,3142,3428,3714,4000]],o:[3,1,[1000,1142,1285,1428,1571,1714,1857,2000]],p:[3,1,[700,800,900,1000]],b:[35,1,[600]],r1:[6,2,[2000,2284,2570,2856,3142,3714,4000,4000]],r2:[20,5,[2000,2284,2570,2856,3142,3428,3714,4000]],r8:[20,5,[2000,2284,2570,2856,3142,3428,3714,4000]],o1:[4,2,[1000,1142,1285,1428,1571,1714,1857,2000]],o2:[15,5,[1000,1142,1285,1428,1571,1714,1857,2000]],o8:[15,5,[1000,1142,1285,1428,1571,1714,1857,2000]]}};
HFH.COACH_PA = [{id:"r1",t:"r",max:[20,2],txt:"When performing Block, increases DEF Technique by {0}%, lasting for {1} net crossings; when Block result is PERFECT, removes all debuffs from self"},{id:"r2",t:"r",max:[55,4],txt:"When Block result is BAD, increases your side's back row players' Receive power by {0}% of their Receive stat, lasting for {1} net crossings"},{id:"r3",t:"r",max:[11,11],txt:"When performing Set, increases your side's next spiking player's ATK Technique by {0}% and Power/Quick ATK stat by {1}%"},{id:"r4",t:"r",max:[11],txt:"When casting skills, recovers {0} Stamina"},{id:"r5",t:"r",max:[11,11],txt:"When performing Receive, increases your side's next spiking player's ATK Technique by {0}% and Strength by {1}%"},{id:"r6",t:"r",max:[11,4,6],txt:"When performing Receive or Set, increases Basic Stats by {0}%, lasting for {1} net crossings, and increases your Team Morale by {2}"},{id:"r7",t:"r",max:[11,11],txt:"Increases Basic Stats by {0}%; when your side is behind, additionally increases Basic Stats by {1}%"},{id:"r8",t:"r",max:[55,50],txt:"When stamina is above {1} points, increases Spike power by {0}% of Power/Quick ATK stat",low:[1]},{id:"r9",t:"r",max:[11,5,2],txt:"When the ball crosses the net, increases Power/Quick ATK stat by {0}%, up to {1} stacks, lasting {2} rounds"},{id:"r10",t:"r",max:[11,13],txt:"Increases ATK Technique by {0}%; when scoring with Spike or Setter Dump, recovers {1} Stamina"},{id:"o1",t:"o",max:[18,2],txt:"When performing Block, increases DEF Technique by {0}%, lasting for {1} net crossings"},{id:"o2",t:"o",max:[50,2],txt:"When Block result is BAD, increases your side's back row players' Receive power by {0}% of their Receive stat, lasting for {1} net crossings"},{id:"o3",t:"o",max:[10],txt:"When performing Set, increases your side's next spiking player's ATK Technique by {0}%"},{id:"o4",t:"o",max:[10],txt:"When casting Ultimate skills, recovers {0} Stamina"},{id:"o5",t:"o",max:[10],txt:"When performing Receive, increases your side's next spiking player's ATK Technique by {0}%"},{id:"o6",t:"o",max:[10,2],txt:"When performing Receive or Set, increases Basic Stats by {0}%, lasting for {1} net crossings"},{id:"o7",t:"o",max:[10],txt:"When your side is behind, increases Basic Stats by {0}%"},{id:"o8",t:"o",max:[50,90],txt:"When stamina is above {1} points, increases Spike power by {0}% of Power/Quick ATK stat",low:[1]},{id:"o9",t:"o",max:[10,4,1],txt:"When the ball crosses the net, increases Power/Quick ATK stat by {0}%, up to {1} stacks, lasting {2} rounds"},{id:"o10",t:"o",max:[10],txt:"Increases Attack Technique by {0}%"},{id:"pSave",t:"p",max:[6],stat:"Save",txt:"Increases Save stat by {0}%"},{id:"pBlock",t:"p",max:[6],stat:"Block",txt:"Increases Block stat by {0}%"},{id:"pSet",t:"p",max:[6],stat:"Set",txt:"Increases Set stat by {0}%"},{id:"pServe",t:"p",max:[6],stat:"Serve",txt:"Increases Serve stat by {0}%"},{id:"pReceive",t:"p",max:[6],stat:"Receive",txt:"Increases Receive stat by {0}%"},{id:"pPowerQuick",t:"p",max:[6],stat:"PowerQuick",txt:"Increases Power/Quick Attack stat by {0}%"},{id:"bSave",t:"b",max:[35],stat:"Save",txt:"Increases Save stat by {0}"},{id:"bBlock",t:"b",max:[35],stat:"Block",txt:"Increases Block stat by {0}"},{id:"bSet",t:"b",max:[35],stat:"Set",txt:"Increases Set stat by {0}"},{id:"bServe",t:"b",max:[35],stat:"Serve",txt:"Increases Serve stat by {0}"},{id:"bReceive",t:"b",max:[35],stat:"Receive",txt:"Increases Receive stat by {0}"},{id:"bPowerQuick",t:"b",max:[35],stat:"PowerQuick",txt:"Increases Power/Quick Attack stat by {0}"}];
HFH.MEM_ATTR = [[[[54668,49914,42784,40407,38030],[2760,2520,2160,2040,1920]],[[57037,52077,44637,42157,39678],[3561,3252,2787,2632,2478]],[[71853,65605,56233,53109,49985],[4470,4081,3498,3304,3109]],[[94876,86626,74251,70126,66001],[5556,5073,4348,4107,3865]],[[123137,112429,96368,91014,85661],[6749,6162,5282,4988,4695]]],[[[46329,42300,36257,34243,32229],[2339,2136,1831,1729,1627]],[[48336,44133,37828,35727,33625],[3018,2756,2362,2231,2100]],[[60893,55598,47655,45008,42360],[3788,3458,2964,2800,2635]],[[80404,73412,62925,59429,55933],[4708,4299,3685,3480,3275]],[[104353,95279,81668,77131,72594],[5719,5222,4476,4227,3979]]],[[[39262,35848,30727,29020,27313],[1982,1810,1551,1465,1379]],[[40963,37401,32058,30277,28496],[2558,2335,2002,1891,1779]],[[51604,47117,40386,38142,35898],[3210,2931,2512,2373,2233]],[[68139,62214,53326,50363,47401],[3990,3643,3123,2949,2776]],[[88435,80745,69210,65365,61520],[4847,4426,3793,3583,3372]]],[[[60135,54906,47062,44448,41833],[3036,2772,2376,2244,2112]],[[62740,57285,49101,46373,43645],[3918,3577,3066,2896,2725]],[[79039,72166,61856,58420,54983],[4917,4489,3848,3634,3420]],[[104364,95289,81676,77139,72601],[6111,5580,4783,4517,4251]],[[135451,123672,106005,100116,94227],[7424,6778,5810,5487,5164]]],[[[69155,63142,54122,51115,48108],[3492,3188,2733,2581,2429]],[[72151,65877,56466,53329,50192],[4505,4113,3526,3330,3134]],[[90895,82991,71135,67183,63231],[5654,5162,4425,4179,3933]],[[120019,109582,93928,88709,83491],[7028,6417,5500,5195,4889]],[[155768,142223,121906,115133,108361],[8537,7795,6681,6310,5939]]],[[[60135,54906,54906,47062,44448,41833],[3036,3036,2772,2376,2244,2112]],[[62740,57285,57285,49101,46373,43645],[3918,3918,3577,3066,2896,2725]],[[79039,72166,72166,61856,58420,54983],[4917,4917,4489,3848,3634,3420]],[[104364,95289,95289,81676,77139,72601],[6111,6111,5580,4783,4517,4251]],[[135451,123672,123672,106005,100116,94227],[7424,7424,6778,5810,5487,5164]]]];
HFH.MEM_BANDS = [[0,69.155,3.492],[20,72.151,4.505],[40,90.895,5.654],[60,120.019,7.028],[70,155.768,8.537]];
HFH.MEM_OF = {210001:"0:0042013",210002:"1:0042013",210003:"1:0042013",210004:"1:0042013",210005:"2:0042013",210006:"2:0042013",211103:"0:0042013",211105:"0:0042013",211204:"0:0042013",211506:"0:0042013",211604:"0:0042013",211608:"0:0042013",211704:"3:0042013",212201:"0:0042013",212301:"4:0042013",212510:"4:0042013",212605:"3:0042013",212701:"0:0042013",212704:"0:0042103",212705:"0:0042013",215004:"4:0042013",215005:"4:0042013",215104:"4:0040213",215201:"4:0042013",215206:"4:0023041",215304:"4:0023041",215306:"4:0023041",215502:"4:0023041",215504:"4:0042013",215505:"4:0021403",215604:"4:0042013",215701:"4:0042013",215703:"4:0021403",220001:"0:0040213",220002:"1:0040213",220003:"1:0040213",220004:"1:0040213",220005:"2:0040213",220006:"2:0040213",221110:"0:0040213",221111:"0:0040213",221301:"3:0040213",221311:"0:0040213",221331:"0:0040213",221507:"0:0040213",221605:"0:0040213",221702:"0:0040213",222606:"5:1250304",222710:"0:0040213",225001:"4:0021034",225103:"4:1120304",225203:"4:1120304",225301:"4:0020134",225302:"4:2230014",225305:"4:0040132",225601:"4:0040213",225702:"4:1120304",225802:"4:0020134",225901:"4:0040132",226001:"4:2230014",226101:"4:0020134",226102:"4:1321004",230001:"0:2201304",230002:"1:2201304",230003:"1:2201304",230004:"1:2201304",230005:"2:2201304",230006:"2:2201304",231109:"3:2201304",231139:"0:2201304",231201:"3:2201304",231231:"0:2201304",231305:"0:2201304",231527:"0:2201304",231603:"0:2201304",231610:"0:2201304",231705:"0:2201304",232707:"3:2201304",235003:"4:2203014",235102:"4:2201304",235202:"4:2201304",235205:"4:1203204",235402:"4:2200314",235501:"4:2201304",235602:"4:2201304",235704:"4:2201304",235801:"4:2203014",235902:"4:1203204",240001:"0:2214030",240002:"1:2214030",240003:"1:2214030",240004:"1:2214030",240005:"2:2214030",240006:"2:2214030",241104:"0:2214030",241303:"0:2214030",241614:"0:2214030",241711:"0:2214030",242513:"4:2204031",242715:"0:2214030",245101:"4:2214030",245303:"4:2204031",245507:"4:2214030",245605:"4:2204031",245903:"4:2204031",250001:"0:0041023",250002:"1:0041023",250003:"1:0041023",250004:"1:0041023",250005:"2:0041023",250006:"2:0041023",251101:"0:0041023",251216:"0:0041023",251503:"0:0041023",251601:"3:0041023",251707:"0:0041023",252711:"3:0041023",255204:"4:0021403",255401:"4:0042013",255503:"4:0021403",255506:"4:0041023",255603:"4:0001423",256002:"4:0023041"};
HFH.MEM_STATS = ["Quick","Power","Set","Block","Receive","Serve","Save"];
HFH.PA_POS = ["WS","MB","S","OP","Li"];
HFH.POT_SEC = ["Awareness","Reflex","Strength","Spirit","AtkTech","DefTech"];
HFH.POT_SETS = ["Status EnH.","Morale Surge","Power Vibe","Power Rise","Precise Serve","Precise Set","Setter Dump","Rapid Quick Attack","Sharp Sense","Awareness EnH.","Precise Block","Block Movement","Assist Receive","Supreme Receive","Forceful Guard"];
HFH.RANK_CAPS = [20,40,60,70];
HFH.SKILL_DEF = {S1:3,S2:3,S3:3,S4:5};
HFH.SKILL_LOW = {S1:2,S2:2,S3:2,S4:3};
HFH.baseStats = function (id, lv, raw, star) {
  const t = HFH.DATA.stages[id]; if (!t) return baseStatsOf(t, lv, raw, star);
  let m = BASE_MEMO.get(t); if (!m) BASE_MEMO.set(t, m = new Map());
  const k = lv + '|' + !!raw + '|' + star; let o = m.get(k); if (!o) m.set(k, o = baseStatsOf(t, lv, raw, star));
  return Object.assign({}, o);
};
HFH.coachBasic = c => +(c && c.basic) > 0 ? +c.basic : HFH.COACH.basic(HFH.coachLevel(c), HFH.coachRarity(c));
HFH.coachLevel = c => Math.max(1, Math.min(15, Math.round(+(c && c.level) || 15)));
HFH.coachPAs = c => (c && Array.isArray(c.pas) ? c.pas : []).slice(0, Math.floor(HFH.coachLevel(c) / 3)).filter(x => x && x.t && HFH.paById(x.t) && HFH.PA_POS.includes(x.pos));
HFH.coachRarity = c => [1, 2, 3].includes(+(c && c.lv)) ? +c.lv : 3;
HFH.coachRating = c => !c || !c.id ? 0 : (+c.rating > 0 ? +c.rating : HFH.coachRatingEst(c));
HFH.coachRatingEst = c => !c || !c.id ? 0 : 42 * HFH.coachBasic(c) + HFH.COACH.force[HFH.coachRarity(c)] + HFH.coachPAs(c).reduce((a, pa) => a + HFH.paForce(pa), 0);
HFH.loadData = function (D) {
  D.charById = {}; for (const c of D.characters) D.charById[c.id] = c;
  D.memById = {}; for (const m of D.memories) D.memById[m.id] = m;
  D.bondById = {}; for (const b of D.bonds) D.bondById[b.id] = b;
  HFH.DATA = D; return D;
};
HFH.lowCard = ch => !!ch && (ch.rarity === 'N' || ch.rarity === 'R');
HFH.memLevelF = function (level) {
  const L = level == null || level === '' || isNaN(+level) ? 80 : Math.max(1, Math.min(80, Math.round(+level)));
  const at = l => { let b = HFH.MEM_BANDS[0]; for (const x of HFH.MEM_BANDS) if (l >= x[0]) b = x; return b[1] + l * b[2]; };
  return at(L) / at(80);
};
HFH.memStats = function (m, level, D, unbroken) {
  const out = {}; if (!m) return out;
  const L = level == null || level === '' || isNaN(+level) ? 80 : Math.max(1, Math.min(80, Math.round(+level)));
  const of = HFH.MEM_OF[m.id];
  if (of) {
    const [t, rung] = of.split(':'), [start, growth] = HFH.MEM_ATTR[+t][[20, 40, 60, 70].filter(x => L > x || (L === x && !unbroken)).length];
    HFH.MEM_STATS.forEach((st, i) => { const r = +rung[i]; out[st] = (start[r] + L * growth[r]) / 1000; });
    return out;
  }
  D = D || HFH.DATA;
  const vals = D.memBase[m.baseRarity] || D.memBase[m.rarity], order = D.memBase[m.order], mf = HFH.memLevelF(L);
  if (vals && order) order.forEach((st, i) => { for (const k of st === 'PowerQuick' ? ['Power', 'Quick'] : [st]) out[k] = (vals[i] || 0) * mf; });
  return out;
};
HFH.paById = id => HFH.COACH_PA.find(x => x.id === id);
HFH.paForce = pa => { const d = HFH.paById(pa && pa.t); if (!d) return 0;
  const [lo, st, f] = HFH.COACH.paF[d.id] || HFH.COACH.paF[d.t], v = HFH.paVals(pa)[0];
  return f[Math.max(0, Math.min(f.length - 1, Math.floor((v - lo) / st + 1e-6)))]; };
HFH.paVals = pa => { const d = HFH.paById(pa && pa.t); if (!d) return []; return d.max.map((m, i) => { const v = pa.v && pa.v[i] != null && pa.v[i] !== '' ? +pa.v[i] : m; return isFinite(v) ? v : m; }); };
HFH.skillMaxOf = ch => HFH.lowCard(ch) ? HFH.SKILL_LOW : HFH.SKILL_DEF;
})(window);
