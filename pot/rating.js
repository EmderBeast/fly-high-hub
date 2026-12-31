// „Was kostet weniger als das Maximum?“ (25.12.2026, Emder: „bezieht er auch die Ratings überhaupt mit in Betracht?“, „nicht nur in dem Video, sondern bei allem“)
// Kleine Tabelle auf den Seiten Potentials (pot/) und Resonance (reso/): was Potentials unter +12, Memories auf Stufe 1, SSR-Memories und weniger Resonanz das Team-Rating
// kosten und was das im Match ausmacht, für Club Contest und Peak getrennt. Zahlen: window.HFH_RATING aus pot/rating-data.js, gemessen von tools/pot/rating.cjs.
(function (root) {
  'use strict';
  const NAME = {
    p9: ['Potentials auf +9 statt +12', 'Potentials at +9 instead of +12'], p6: ['Potentials auf +6 statt +12', 'Potentials at +6 instead of +12'],
    m1: ['Memories auf Stufe 1 statt 5', 'Memories at tier 1 instead of 5'], ssr: ['Beste SSR-Memory statt SP oder UR', 'Best SSR memory instead of SP or UR'],
    r4: ['Resonanz 4 statt 6', 'Resonance 4 instead of 6'], r2: ['Resonanz 2 statt 6', 'Resonance 2 instead of 6']
  };
  // mode "cc" | "peak", de = Deutsch, sonst Englisch
  function html(mode, de) {
    const R = root.HFH_RATING, peak = mode === 'peak', X = R && (peak ? R.peak : R.cc); if (!X) return '';
    const T = (d, e) => de ? d : e, num = v => String(Math.abs(v).toFixed(1)).replace('.', de ? ',' : '.'), sg = v => (v <= -0.05 ? '−' : v >= 0.05 ? '+' : '±') + num(v), pc = de ? ' %' : '%';
    const cell = (r, unit) => `<td><b>${sg(r[1])}${unit}</b><small>${sg(r[2])} ${T('bis', 'to')} ${sg(r[3])}</small></td>`, one = (peak ? X.atk : X).rows;
    const body = Object.keys(NAME).map(k => `<tr><th scope="row">${NAME[k][de ? 0 : 1]}</th><td>${sg(peak ? (one[k][0] + X.def.rows[k][0]) / 2 : one[k][0])}${pc}</td>${peak ? cell(one[k], '') + cell(X.def.rows[k], '') : cell(one[k], pc)}</tr>`).join('');
    const col = t => `<th scope="col">${t}</th>`;
    return `<p>${T('Dasselbe Team in denselben Matches, nur eine Sache ist bei allen Spielern niedriger. Links steht, was das am Team-Rating ändert, rechts, was es im Match kostet.',
      'The same team in the same matches, only one thing is lower on every player. On the left you see what it changes in the team rating, on the right what it costs in the match.')}</p>
      <table class="rt"><thead><tr>${col(T('Bei allen Spielern', 'On every player'))}${col('Rating')}${peak ? col(T('Siegquote im Angriff', 'Win rate attacking')) + col(T('Siegquote in der Abwehr', 'Win rate defending')) : col('Score')}</tr></thead><tbody>${body}</tbody></table>
      <p>${peak ? T('<b>Das Rating selbst zählt in Peak nur für den Quick Win:</b> Wer angreift und mindestens 115 % vom Rating der Abwehr hat, gewinnt ohne Match. In allen anderen Matches entscheiden die Werte und Skills.',
        '<b>In Peak the rating itself only counts for the Quick Win:</b> an attacker with at least 115% of the defense’s rating wins without a match. In every other match the stats and skills decide.')
        : T('<b>Das Rating selbst bringt im Club Contest keine Punkte.</b> Der Score entsteht aus den Werten und Skills dahinter. Zwei Teams mit gleichem Rating können darum weit auseinander liegen.',
          '<b>The rating itself gives no points in Club Contest.</b> The score comes from the stats and skills behind it. So two teams with the same rating can be far apart.')}</p>
      <p class="muted small">${peak ? T(`Siegquote in Punkten. Gemessen mit Simulator ${R.ver}: je drei der besten Angriffs- und Abwehrteams von Global und Japan, ${X.n} Matches je Team und Zeile. Kleine Zahlen: von welchem Team am wenigsten bis am meisten.`,
        `Win rate in points. Measured with simulator ${R.ver}: three of the best attack and defense teams each from Global and Japan, ${X.n} matches per team and row. Small numbers: from the team that loses least to the one that loses most.`)
        : T(`Gemessen mit Simulator ${R.ver}: die ${X.teams} besten Teams von Global und Japan, ${X.n} Matches je Team und Zeile. Kleine Zahlen: von welchem Team am wenigsten bis am meisten.`,
          `Measured with simulator ${R.ver}: the ${X.teams} best teams of Global and Japan, ${X.n} matches per team and row. Small numbers: from the team that loses least to the one that loses most.`)}</p>`;
  }
  root.HFHRating = {html, title: de => de ? 'Was kostet weniger als das Maximum?' : 'What do lower levels cost?'};
})(typeof window !== 'undefined' ? window : globalThis);
