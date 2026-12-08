/* Peak Challenge – why a bench player of a meta team sits there although he never plays (12.11.2026, wish of the user).
 * The bench of a meta team comes from the team search; in a defense nobody comes in (no sub plan), in an attack only who
 * is in the sub plan. For every bench player who never plays, the reason:
 * - a skill that works from the bench (its text says "on the bench", "not on the court" or "in the formation", and he has it
 *   unlocked), with the measured effect: the team with him on the bench against without him, against the top 5 of the other
 *   side of its server, 40 matches each, the same seeds (points per set, set to 5);
 * - an effect from the bench the measure finds although no text says so (at least 0.15 points per set);
 * - in a defense: he came in by a sub in the attack team the defense was made from, the defense does not sub;
 * - otherwise: no effect from the bench, the spot may stay free.
 * Plus a note when he does not exist in Global yet (a Global team).
 * HFH.peakBenchWhy(c, id) returns the line in the page's language; the numbers come from WHY below (side|index of the
 * meta list → {src, d: {id: points per set}}), worked out on 12.11.2026 with the engine of the page. */
(function (root) {
'use strict';
const HFH = root.HFH; if (!HFH) return;
const WHY = {"atk|0":{"src":"best_all_sp_block_r_s_block.json","d":{"6102":0.095}},"atk|1":{"src":"best_all_sp_block_s_block.json","d":{"6102":0.29}},"atk|2":{"src":"best_all_sp_power_r_s_power.json","d":{"6102":0.08}},"atk|3":{"src":"best_all_sp_power_s_power.json","d":{"6102":0.235}},"atk|4":{"src":"best_all_sp_quick_r_s_quick.json","d":{"6102":0.095,"5203":0.03}},"atk|5":{"src":"best_all_sp_quick_s_quick.json","d":{"6102":0.375}},"atk|6":{"src":"best_all_v2_s.json","d":{"6102":0.1,"5203":0.14}},"atk|7":{"src":"best_all_v2d_s.json","d":{"6102":0.02}},"atk|8":{"src":"best_all_v3_block_s_block.json","d":{"6102":0.21,"1705":0}},"atk|9":{"src":"best_all_v4_receive_s_receive.json","d":{"5903":0,"6102":0.285}},"atk|10":{"src":"best_all_v6_receive_r_s_receive.json","d":{"6102":0.155}},"atk|11":{"src":"best_all_v6_receive_s_receive.json","d":{"6102":0.155,"5203":0.065}},"atk|12":{"src":"best_all_v7_receive_s_receive.json","d":{"6102":0.375,"5203":0.195}},"atk|15":{"src":"best_allx5_v4_receiveb_k1_s_receive.json","d":{"6102":0.125}},"atk|16":{"src":"best_allx6_v4_receiveb_k2_s_receive.json","d":{"6102":0.055}},"atk|17":{"src":"best_allx6_v4_receiveb_k3_s_receive.json","d":{"6102":0.195}},"atk|18":{"src":"best_allx7_v4_receive_s_receive.json","d":{"6102":0.13,"1307":0}},"atk|19":{"src":"best_allx_v4_receiveb_k1_s_receive.json","d":{"5903":0,"6102":0.005}},"atk|20":{"src":"best_allx_v4_receiveb_k2_s_receive.json","d":{"5903":0,"6102":0.015}},"atk|21":{"src":"best_allx_v4_receiveb_k3_s_receive.json","d":{"5903":0,"6102":0.14}},"atk|22":{"src":"best_futa_v2a_futa_sc.json","d":{"5203":0.055}},"atk|24":{"src":"best_futa_v3_block_futa_s_blockc.json","d":{"5401":0.055,"5203":0.165}},"atk|25":{"src":"best_futa_v3_power_futa_s_powerc.json","d":{"5401":0.225,"5203":0.38}},"atk|26":{"src":"best_futa_v3_quick_futa_s_quickc.json","d":{"5102":0.135}},"atk|27":{"src":"best_futa_v3_receive_futa_s_receivec.json","d":{"5102":0.06}},"atk|28":{"src":"best_g_sp_block_g_s_block.json","d":{"5102":0.175}},"atk|29":{"src":"best_g_sp_power_g_s_power.json","d":{"5102":0.04}},"atk|30":{"src":"best_g_sp_power_r_g_s_power.json","d":{"5102":0.04,"1105":0}},"atk|31":{"src":"best_g_sp_quick_g_s_quick.json","d":{"5102":0.075}},"atk|32":{"src":"best_g_sp_receive_g_s_receive.json","d":{"5102":0.14}},"atk|33":{"src":"final2_gl_block.json","d":{"5102":0.265,"5203":0.09}},"atk|34":{"src":"final2_gl_power.json","d":{"5401":0.11,"5203":0.04,"2701":0}},"atk|35":{"src":"final2_gl_receive.json","d":{"5102":0.11,"5203":0.18}},"atk|36":{"src":"final2_jp_block.json","d":{"5102":0.07,"6102":0.065,"5401":0.095,"5203":0.115}},"atk|37":{"src":"final2_jp_block_v1.json","d":{"5102":0.11,"6102":0.1}},"atk|38":{"src":"final2_jp_power.json","d":{"5401":-0.08,"6102":0.18}},"atk|39":{"src":"final2_jp_quick.json","d":{"5102":0.11,"6102":0.225,"5507":0}},"atk|40":{"src":"final2_jp_receive.json","d":{"6102":0.03,"5203":-0.035}},"atk|41":{"src":"final_all_bench.json","d":{"6102":0.22,"5203":-0.265}},"atk|42":{"src":"final_all_bench_436.json","d":{"6102":0.135,"5203":0.25}},"atk|44":{"src":"final_all_sp_block.json","d":{"6102":0.16}},"atk|45":{"src":"final_all_sp_block_r.json","d":{"5102":0.11,"6102":0.3}},"atk|46":{"src":"final_all_sp_power.json","d":{"6102":0.14}},"atk|47":{"src":"final_all_sp_quick.json","d":{"6102":0,"5203":0.175}},"atk|48":{"src":"final_all_sp_quick_r.json","d":{"6102":0.05,"5507":0.025}},"atk|49":{"src":"final_all_v5_receive.json","d":{"6102":0.175,"5203":-0.07}},"atk|50":{"src":"final_g_bench.json","d":{"5203":0.1}},"def|0":{"src":"best_all_sp_block_r_s_block.json","d":{"6001":0,"5801":0,"5802":0,"2711":0,"6102":0.21}},"def|1":{"src":"best_all_sp_block_s_block.json","d":{"5506":0,"5802":0,"2711":0,"6102":0.26}},"def|2":{"src":"best_all_sp_power_s_power.json","d":{"5102":0.165,"5506":0,"6001":0,"1508":0,"6102":0.14}},"def|3":{"src":"best_all_sp_quick_r_s_quick.json","d":{"5206":0,"5102":-0.005,"5304":0,"5003":0,"6102":0.12,"5203":-0.155}},"def|4":{"src":"best_all_v2_s.json","d":{"5102":0.065,"5506":0,"5401":0.115,"5206":0,"6102":0.15,"5203":0.01}},"def|5":{"src":"best_all_v2d_s.json","d":{"5102":0.125,"5506":0,"5401":0.165,"5206":0,"6102":0.18}},"def|6":{"src":"best_all_v3_block_s_block.json","d":{"5102":0.08,"5506":0,"5401":0.09,"5206":0,"6102":0.135,"1705":0}},"def|7":{"src":"best_all_v4_receive_s_receive.json","d":{"5102":0.09,"5506":0,"5401":0.09,"5206":0,"5903":0,"6102":0.28}},"def|8":{"src":"best_all_v6_receive_r_s_receive.json","d":{"1105":0,"5102":0.055,"5104":0,"6102":0.225}},"def|9":{"src":"best_all_v7_receive_s_receive.json","d":{"5206":0,"5102":0.29,"5506":0,"5401":0.16,"6102":0.46,"5203":0.185}},"def|10":{"src":"best_allk_kar_v4_receive_s_receive.json","d":{"5401":0.045,"5506":0,"5206":0,"5502":0}},"def|11":{"src":"best_allk_nek_v4_receive_s_receive.json","d":{"5401":0.075,"5206":0,"1608":0}},"def|12":{"src":"best_allx5_v4_receiveb_k1_s_receive.json","d":{"5701":0,"5102":0.01,"5506":0,"5401":0.005,"6102":0.14}},"def|13":{"src":"best_allx6_v4_receiveb_k2_s_receive.json","d":{"5206":0,"5102":0.145,"5506":0,"5401":0.195,"6102":0.11}},"def|14":{"src":"best_allx6_v4_receiveb_k3_s_receive.json","d":{"5104":0,"5102":0.075,"5506":0,"5202":0,"6102":0.03}},"def|15":{"src":"best_allx_v4_receiveb_k2_s_receive.json","d":{"5202":0,"5506":0,"5401":-0.005,"5206":0,"5903":0,"6102":-0.095}},"def|16":{"src":"best_allx_v4_receiveb_k3_s_receive.json","d":{"5401":0.135,"5506":0,"5102":0.055,"5206":0,"5903":0,"6102":0.245}},"def|17":{"src":"best_futa_v2a_futa_sc.json","d":{"5401":0.085,"5102":0.12,"5502":0,"5503":0,"5203":0.01}},"def|18":{"src":"best_futa_v2b_futa_s.json","d":{"5802":0,"5402":0,"5102":0.11}},"def|19":{"src":"best_futa_v3_block_futa_s_blockc.json","d":{"5102":0.115,"2707":0,"5601":0,"1110":0,"5401":0.05,"5203":-0.01}},"def|20":{"src":"best_g_sp_block_g_s_block.json","d":{"5401":0.08,"1212":0,"1202":0,"5902":0,"5102":0.08}},"def|21":{"src":"final2_gl_block.json","d":{"5401":-0.03,"5601":0,"5902":0,"1108":0,"5102":0.055,"5203":0.07}},"def|22":{"src":"final2_gl_power.json","d":{"5102":0.115,"1605":0,"5401":0.045,"5203":0.085,"2701":0}},"def|23":{"src":"final2_jp_block.json","d":{"1108":0,"5802":0,"5102":0.035,"6102":0.01,"5401":0,"5203":-0.18}},"def|24":{"src":"final2_jp_power.json","d":{"5802":0,"5401":0.095,"6102":0.135}},"def|25":{"src":"final_all_mem_pot.json","d":{"5206":0,"5506":0,"1705":0,"5401":0.06}},"def|26":{"src":"final_g_bench.json","d":{"5401":0.06,"5502":0,"5503":0,"5203":-0.145}}};
const RX = /on the bench|not on (?:the )?court|in the formation|from the bench/i;
// bench effects the engine has although the text does not say so: Sugawara (After-School) S3 ("when he first enters the game"
// counts from the bench at kick-off), Kita (SSR) R2 (any player's non-critical receive counts)
const EXTRA = {5102: ['S3'], 2701: ['R2']};
const T = {
  skill: ['Spielt nicht, wirkt aber von der Bank ({0}): {1} Punkte pro Satz', 'Does not play, but works from the bench ({0}): {1} points per set', 'Ne joue pas, mais agit depuis le banc ({0}) : {1} points par set', 'No juega, pero actúa desde el banquillo ({0}): {1} puntos por set', 'Não joga, mas age do banco ({0}): {1} pontos por set'],
  small: ['Spielt nicht. Sein Bank-Skill ({0}) bringt hier kaum etwas ({1} Punkte pro Satz)', 'Does not play. His bench skill ({0}) adds hardly anything here ({1} points per set)', 'Ne joue pas. Sa skill de banc ({0}) n’apporte presque rien ici ({1} points par set)', 'No juega. Su skill de banquillo ({0}) aporta muy poco aquí ({1} puntos por set)', 'Não joga. A skill de banco dele ({0}) quase não ajuda aqui ({1} pontos por set)'],
  meas: ['Spielt nicht, wirkt aber von der Bank: {0} Punkte pro Satz', 'Does not play, but works from the bench: {0} points per set', 'Ne joue pas, mais agit depuis le banc : {0} points par set', 'No juega, pero actúa desde el banquillo: {0} puntos por set', 'Não joga, mas age do banco: {0} pontos por set'],
  atk: ['Spielt nicht: Im Angriffsteam, aus dem diese Verteidigung stammt, kam er per Wechsel. Die Verteidigung wechselt nicht, hier bringt er nichts', 'Does not play: he came in by a sub in the attack team this defense was made from. The defense does not sub, here he adds nothing', 'Ne joue pas : il entrait par remplacement dans l’équipe d’attaque d’origine. La défense ne remplace pas, ici il n’apporte rien', 'No juega: entraba por cambio en el equipo de ataque del que sale esta defensa. La defensa no cambia, aquí no aporta nada', 'Não joga: entrava por substituição no time de ataque de onde vem esta defesa. A defesa não substitui, aqui ele não ajuda'],
  none: ['Spielt nicht und wirkt nicht von der Bank ({0} Punkte pro Satz). Der Platz kann frei bleiben', 'Does not play and has no effect from the bench ({0} points per set). The spot may stay free', 'Ne joue pas et n’agit pas depuis le banc ({0} points par set). La place peut rester libre', 'No juega y no actúa desde el banquillo ({0} puntos por set). El puesto puede quedar libre', 'Não joga e não age do banco ({0} pontos por set). A vaga pode ficar livre'],
  plain: ['Spielt nicht und wirkt nicht von der Bank. Der Platz kann frei bleiben', 'Does not play and has no effect from the bench. The spot may stay free', 'Ne joue pas et n’agit pas depuis le banc. La place peut rester libre', 'No juega y no actúa desde el banquillo. El puesto puede quedar libre', 'Não joga e não age do banco. A vaga pode ficar livre'],
  noGlob: ['gibt es in Global noch nicht', 'not in Global yet', 'pas encore en Global', 'aún no está en Global', 'ainda não está no Global']
};
const LI = {de: 0, en: 1, fr: 2, es: 3, pt: 4}, LOC = ['de-DE', 'en-US', 'fr-FR', 'es-ES', 'pt-BR'];
const lang = () => { try { const v = JSON.parse(localStorage.getItem('peak.lang') || 'null'); if (v && LI[v] != null) return LI[v]; } catch (e) { /* no storage */ } const l = (document.documentElement.lang || 'de').slice(0, 2); return LI[l] != null ? LI[l] : 0; };
const tx = (k, ...a) => { let s = T[k][lang()]; a.forEach((v, i) => { s = s.split('{' + i + '}').join(String(v)); }); return s; };
const num = v => (v >= 0 ? '+' : '−') + (Math.round(Math.abs(v) * 100) / 100).toLocaleString(LOC[lang()], {minimumFractionDigits: 2, maximumFractionDigits: 2});
let D = null;
const data = () => D || (D = root.HFH_RAW ? HFH.loadData(root.HFH_RAW) : null);
// the skills of his that work from the bench and that he has unlocked (S1–S4 with a level, R2/R4 with the resonance)
function benchSkills(c, p) {
  const out = [], sk = (p && p.skill) || {}, res = HFH.resFromSkills ? HFH.resFromSkills(c, sk) : 5;
  for (const [k, s] of Object.entries(c.skills || {})) {
    if (!s || !s.desc || !RX.test(s.desc)) continue;
    if (/^R\d$/.test(k) ? res < +k[1] : (sk[k] != null && +sk[k] <= 0)) continue;
    out.push(k);
  }
  for (const k of EXTRA[c.id] || []) if (!out.includes(k)) out.push(k);
  return out;
}
function keyOf(c) {
  const M = root.PEAK_META; if (!M) return null;
  for (const side of ['atk', 'def']) { const i = M[side].indexOf(c); if (i >= 0) return side + '|' + i; }
  for (const side of ['atk', 'def']) { const i = M[side].findIndex(x => x.src === c.src && JSON.stringify(x.start) === JSON.stringify(c.start) && x.li === c.li); if (i >= 0) return side + '|' + i; }
  return null;
}
// long reasons wrap under the name; the bench panel lists one player per row when it shows reasons
try { const st = document.createElement('style'); st.textContent = '.pk-bkp{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}.pk-bkt small{line-height:1.35;white-space:normal}'; (document.head || document.documentElement).appendChild(st); } catch (e) { /* no DOM */ }
HFH.peakBenchWhy = function (c, id) {
  try {
    const DD = data(), ch = DD && DD.charById[+id]; if (!ch) return null;
    const k = keyOf(c), w = k && WHY[k] && (!WHY[k].src || WHY[k].src === c.src) ? WHY[k] : null, d = w && w.d[id] != null ? +w.d[id] : null;
    const p = ((c.team && c.team.bench) || []).find(q => q && +q.id === +id);
    const sks = benchSkills(ch, p), side = k ? k.split('|')[0] : null;
    const fromAtk = side === 'def' && c.end && Object.values(c.end).map(Number).includes(+id);
    let s;
    if (d === 0 && !sks.length) s = fromAtk ? tx('atk') : tx('plain');
    else if (sks.length) s = d != null && d >= 0.1 ? tx('skill', sks.join(', '), num(d)) : d != null ? tx('small', sks.join(', '), num(d)) : tx('skill', sks.join(', '), '?');
    else if (d != null && d >= 0.15) s = tx('meas', num(d));
    else if (fromAtk) s = tx('atk');
    else s = d != null ? tx('none', num(d)) : tx('plain');
    if (c.global && HFH.isGlobal && !HFH.isGlobal(+id)) s += ' · ' + tx('noGlob');
    return s;
  } catch (e) { return null; }
};
})(typeof window !== 'undefined' ? window : globalThis);
