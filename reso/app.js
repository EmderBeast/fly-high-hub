// Fly High Hub – "Resonance: reicht R2?" (#cc/resonance, #peak/resonance, 22.12.2026).
// Emder: „Viele wollen immer wissen, ob R2 bei den Charakteren ausreicht oder man R4 braucht, damit er gut ist, und wie gut die
// dann sind im Verhältnis zu anderen Charakteren.“ Dazu (Team-Videos, 22.12.): eine Skala je Resonanz-Stufe und das Warum.
// Daten: reso/data.js + reso/text.js (tools/reso/build.cjs aus den Messungen von tools/reso/cc.cjs und peak.cjs).
//   CC:   jede Karte ab SR im EIGENEN Bestteam (Tierliste), nur ihre Skill-Stufen sinken, R1 = 1/1/1/1 … R6 = alles max.
//   Peak: Karten, die ein Meta-Team wirklich einsetzt, Angriff und Abwehr getrennt, feste Leiter wie in den Team-Videos.
// Wörter und Grenzen der Skala sind dieselben wie im Video-Bauteil: Must / Worth it / Can wait.
(function () {
  'use strict';
  const R = window.RESO, TX = window.RESO_TXT || { gl: {}, jp: {} };
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  const lang = () => ls.get('hfh:lang', 'en') === 'de' ? 'de' : 'en';   // Englisch ist Standard, ES/FR/PT -> Englisch (wie pot/app.js)
  let de = lang() === 'de';
  const T = (d, e) => de ? d : e;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v, d = 1) => { const r = Math.round(v * 10 ** d) / 10 ** d; return (Number.isInteger(r) ? String(r) : r.toFixed(d)).replace('.', de ? ',' : '.'); };
  const pc = (v, d = 0) => num(v, d) + (de ? ' %' : '%');
  const sg = (v, d = 1) => { const r = Math.round(v * 10 ** d) / 10 ** d; return (r > 0 ? '+' : r < 0 ? '−' : '±') + num(Math.abs(r), d); };   // nach dem Runden: nie "−0"
  const tc = s => String(s || '').replace(/\b([A-Z][A-Z'’-]+)\b/g, w => w[0] + w.slice(1).toLowerCase());
  const TL_COL = { S: '#ff7f7f', A: '#ff9f7f', B: '#c97f34', C: '#e2bb45', D: '#ffff7f', E: '#dfff7f', F: '#bfff7f', L: '#b8c7d9' };   // wie die CC-Tierliste
  const SK = ['S1', 'S2', 'S3', 'S4'];
  const CH = id => R.chars[id] || { n: String(id), v: '', pos: '', rar: '', img: '' };
  const img = c => c.img ? '../cc/' + c.img : '';
  // Kurznamen wie in der Community: Nachname + Kürzel der Version (ScF = School Festival, SpF = Sports Festival …)
  const VAB = { 'winter sports': 'WS', 'winter break': 'WB', 'school festival': 'ScF', 'term-end': 'TE', 'fireworks festival': 'FF', 'sports festival': 'SpF', 'after-school': 'AS', 'blazing beach': 'BB', halloween: 'HW', 'school flag': 'Flag', 'kitagawa daiichi': 'Kitagawa Daiichi' };
  const nm = id => { const c = CH(id); return tc(c.n).split(' ').pop() + (c.v ? ' ' + (VAB[String(c.v).toLowerCase()] || c.v) : ''); };
  const nmR = id => { const c = CH(id); return nm(id) + (c.v ? '' : ' ' + c.rar); };
  const relIdx = id => window.hfhRelIdx ? window.hfhRelIdx(id) : id;

  // ---------------------------------------------------------------- Zustand
  let M = /^#peak/.test(location.hash) ? 'peak' : 'cc';
  const S = { reg: ls.get('hfhreso:reg', 'gl') === 'jp' ? 'jp' : 'gl', rar: 'all', pos: 'all', en: 'all', at: 0, q: '', open: new Set() };
  const stageName = r => r >= 6 ? T('R6 (max)', 'R6 (max)') : 'R' + r;
  // Die erste Karte ist R1. Jede weitere Kopie hebt einen Skill um eine Stufe, erst zwei sind eine Resonanz-Stufe (23.12.2026)
  const copies = r => 2 * r - 1, copTxt = r => r <= 1 ? T('1 Kopie', '1 copy') : T(`${copies(r)} Kopien insgesamt`, `${copies(r)} copies in total`);
  const CLS = () => [T('Kann warten', 'Can wait'), T('Lohnt sich', 'Worth it'), T('Pflicht', 'Must')];
  const clsTag = c => `<span class="gl c${c}"><i>${c === 2 ? '▲▲' : c === 1 ? '▲' : '–'}</i>${CLS()[c]}</span>`;
  const tierTag = t => `<span class="tr" style="background:${TL_COL[t] || '#b8c7d9'}">${t === 'L' ? 'Li' : t}</span>`;
  // Urteil in einem Satz
  const verdict = x => x.flat ? T('Resonanz fast egal', 'Resonance hardly matters') : x.en <= 1 ? T('R1 reicht', 'R1 is enough') : x.en === 2 ? T('R2 reicht', 'R2 is enough') : x.en === 3 ? T('Braucht R3', 'Needs R3')
    : x.en === 4 ? T('Braucht R4', 'Needs R4') : x.en === 5 ? T('Braucht R5', 'Needs R5') : T('Braucht alles (R6)', 'Needs everything (R6)');
  const list = () => M === 'peak' ? R.peak : R.cc[S.reg] || [];

  // ---------------------------------------------------------------- Texte: Skill und Resonanz-Effekt mit Zahlen
  const txt = (id, k) => { const g = (TX.gl[id] || {})[k]; if (!g) return null; const j = M === 'cc' && S.reg === 'jp' ? (TX.jp[id] || {})[k] : null; return { n: g.n, d: g.d, p: j || g.p }; };
  const pv = (p, lv) => { const a = String(p).split('/'); return a[Math.min(a.length, lv || a.length) - 1]; };
  const fill = (s, lv) => s ? String(s.d || '').replace(/\{(\d+)\}/g, (m, i) => s.p[i] == null ? m : pv(s.p[i], lv)).replace(/^\[Lv\.\d+\]:\s*/, '').replace(/\\n|\n/g, ' ') : '';
  // Was sich an einem Skill zwischen zwei Stufen ändert: die Zahlen, die je Stufe wachsen
  const lvDiff = (s, a, b) => !s ? '' : s.p.map((p, i) => i === 0 || !String(p).includes('/') ? null : pv(p, a) === pv(p, b) ? null : `${pv(p, a)} → ${pv(p, b)}`).filter(Boolean).join(', ');

  // ---------------------------------------------------------------- Skala (Zeile): sechs Stufen, Balken = Stärke, darunter Wert
  function scale(x) {
    const cells = x.lv.map((l, i) => {
      const cc = M === 'cc', h = cc ? Math.max(3, l.p) : Math.max(3, 100 + 2 * l.dw), isEn = l.R === x.en && !x.flat;
      const tip = cc ? `${stageName(l.R)}: ${pc(l.p)} ${T('des Scores mit max Skills', 'of the score with max skills')} · ${pc(l.v, 1)} ${T('des besten Teams', 'of the best team')}`
        : `${stageName(l.R)}: ${sg(l.dw)} ${T('Punkte Siegquote gegenüber max', 'win-rate points vs max')}`;
      return `<span class="st${isEn ? ' en' : ''}${S.at === l.R ? ' at' : ''}" title="${esc(tip)}"><span class="bw"><span class="b" style="height:${Math.min(100, h)}%"></span></span><span class="lb">R${l.R}</span>`
        + `<span class="vl">${cc ? pc(l.p) : (i === x.lv.length - 1 ? 'max' : sg(l.dw, 0))}</span>${cc ? tierTag(l.t) : ''}</span>`;
    }).join('');
    return `<span class="sc" role="img" aria-label="${esc(T('Stärke je Resonanz-Stufe', 'Strength per resonance step'))}">${cells}</span>`;
  }
  function rowHtml(x) {
    const c = CH(x.id), open = S.open.has(x.id);
    return `<article class="card r-${c.rar.toLowerCase()}${open ? ' open' : ''}" data-id="${x.id}">
      <button type="button" class="sum rsum" aria-expanded="${open}" aria-controls="d${x.id}">
        <span class="hd">${img(c) ? `<img src="${img(c)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}</span>
        <span class="nm"><b>${esc(tc(c.n))}</b><small>${c.v ? esc(c.v) + ' · ' : ''}<span class="rb">${c.rar}</span> ${c.pos}${c.gl ? '' : ' <span class="jp">JP</span>'}</small>
          <span class="vd e${x.flat ? 1 : x.en}"><i></i>${verdict(x)}</span></span>
        ${scale(x)}
        <span class="chev" aria-hidden="true">▾</span>
      </button>
      ${open ? `<div class="det" id="d${x.id}">${M === 'peak' ? detPeak(x) : detCC(x)}</div>` : ''}
    </article>`;
  }

  // ---------------------------------------------------------------- Warum je Stufe
  function gives(x, i) {
    const c = CH(x.id), l = x.lv[i], p = x.lv[i - 1], out = [];
    const eff = l.R === 2 || l.R === 4 ? txt(x.id, 'R' + l.R) : null;
    if (eff) out.push(`<p class="fx"><b>${T('Resonanz-Effekt', 'Resonance effect')} R${l.R}:</b> ${esc(fill(eff))}</p>`);
    else if (l.R === 3 || l.R === 5) out.push(`<p class="fx"><b>R${l.R}:</b> ${T(`+${R.resPct[c.rar] || 13} % auf alle Grundwerte dieser Karte (Serve, Block, Set, Quick, Power, Save, Receive).`, `+${R.resPct[c.rar] || 13}% on all basic stats of this card (Serve, Block, Set, Quick, Power, Save, Receive).`)}</p>`);
    else if (l.R >= 6) out.push(`<p class="fx"><b>R6:</b> ${T('Kein eigener Effekt. Es sind nur die letzten zwei Skill-Stufen.', 'No effect of its own. It is just the last two skill levels.')}</p>`);
    const ups = SK.map((k, n) => { const a = +p.sk[n], b = +l.sk[n]; if (!(b > a)) return null; const s = txt(x.id, k), d = lvDiff(s, a, b);
      return `<span title="${esc(fill(s, b))}">${k === 'S4' ? 'Ult' : k} ${s && s.n ? esc(tc(s.n)) + ' ' : ''}Lv ${a} → ${b}${d ? ` (${esc(d)})` : ''}</span>`; }).filter(Boolean);
    if (ups.length) out.push(`<p class="sx">${T('Dazu die Skill-Stufen', 'Plus the skill levels')}: ${ups.join(' · ')}</p>`);
    return out.join('');
  }
  // Geklärte Ursachen für Stufen, die Score kosten (Region:Karte:Stufe -> [Deutsch, Englisch]). Stand Simulator 4.63.322, je 300 Matches.
  // Was nur aus der Spieltabelle stammt und noch keinen Mitschnitt hat, steht ausdrücklich als "nicht belegt" im Text.
  const CAUSE = {
    'jp:2701:4': ['<b>Grund:</b> Kitas R4 gibt den Mitspielern nach jeder Ult 10 Ausdauer zurück (in echten Matches belegt). In seinem Bestteam spielt Sugawara (Winter Sports) zu, und dessen Careful Set gibt +150 % Power nur, solange der Angreifer unter 40 Ausdauer hat (Spieltabelle). Mit Kitas R4 bleibt der Hauptangreifer fast immer darüber. Der Verlust entsteht nur gegen Receive (−4,6 %) und Quick (−2,1 %) und nur neben Sugawara (Winter Sports). In Teams ohne ihn ändert R4 im Club Contest nichts.',
      '<b>Reason:</b> Kita\'s R4 gives team mates 10 Stamina back after every ultimate (seen in real matches). His best team has Sugawara (Winter Sports) as setter, whose Careful Set only gives +150% Power while the spiker is below 40 Stamina (game table). With Kita\'s R4 the main attacker stays above that almost all the time. The loss only shows against Receive (−4.6%) and Quick (−2.1%), and only next to Sugawara (Winter Sports). In teams without him R4 changes nothing in Club Contest.'],
    'jp:1507:4': ['<b>Grund, liegt am Simulator:</b> R4 macht aus einem verfehlten Block mindestens eine Berührung. Der Simulator lässt 43,5 % dieser Bälle danach zum Gegner zurückgehen, der neu angreift, und das kostet den Hauptangreifer Angriffe. Im Spiel bleibt es bei der Berührung: Echte Matches mit dem gleichen Effekt bei Tsukishima (Practice) SR zeigten 7 von 7 Blocks als berührt, keinen als gestoppt, und die Spieltabelle führt beide Effekte mit denselben Werten. Der Verlust kommt also nicht aus dem Spiel. Der Simulator ist hier noch unverändert. Er zeigt sich nur gegen Receive (−5,5 %).',
      '<b>Reason, a simulator issue:</b> R4 turns a missed block into at least a touch. The simulator then lets 43.5% of these balls go back to the opponent, who attacks again, and that costs the main attacker spikes. In the game the result stays a touch: real matches with the same effect on Tsukishima (Practice) SR showed 7 of 7 blocks as touched and none as stopped, and the game table lists both effects with the same values. So the loss does not come from the game. The simulator is still unchanged here. It only shows against Receive (−5.5%).'],
    'jp:5506:4': ['<b>Grund:</b> Mit R4 startet Konoha mit 4 [Spirited]. Sein S3 (+150 % Reflex und Spirit für die Abwehr eines Mitspielers) braucht aber weniger als 4 Stapel und fällt aus, solange er nicht selbst angreift (Spieltabelle). Dazu geht im Simulator das +50 % Power von Coach Washijo an Konoha statt an Bokuto. Dieser zweite Teil ist im Spiel noch nicht belegt. Der Verlust zeigt sich nur gegen Quick (−12,7 %). Mit angepasstem Team lohnt sich R4: Schlägt Konoha den ersten Angriff selbst und ist Yamiji der Coach, lag das Team mit max Skills im Test 1,8 % über diesem Bestteam.',
      '<b>Reason:</b> with R4 Konoha starts with 4 [Spirited]. His S3 (+150% Reflex and Spirit for a team mate\'s defense) needs fewer than 4 stacks and never fires while he does not attack himself (game table). On top of that the simulator gives Coach Washijo\'s +50% Power to Konoha instead of Bokuto. That second part is not proven in the game yet. The loss only shows against Quick (−12.7%). With an adapted team R4 is worth it: when Konoha takes the first attack himself and Yamiji is the coach, the team with max skills was 1.8% above this best team in the test.']
  };
  function measuredCC(x, i) {
    const l = x.lv[i], p = x.lv[i - 1], out = [], me = nm(x.id);
    out.push(T(`Gemessen: Sein Bestteam macht mit R${l.R} <b>${pc(l.p)}</b> seines Scores mit max Skills, mit R${p.R} sind es ${pc(p.p)} (${sg(l.g)} Punkte).`,
      `Measured: with R${l.R} his best team makes <b>${pc(l.p)}</b> of its score with max skills, with R${p.R} it is ${pc(p.p)} (${sg(l.g)} points).`));
    const dO = l.o - p.o, dM = l.m - p.m;
    if (Math.abs(dO) >= 1 || Math.abs(dM) >= 1) {
      const who = [];
      if (Math.abs(dO) >= 1) who.push(T(`${me} selbst ${sg(dO)} (seine eigenen Punkte: ${pc(p.o)} → ${pc(l.o)} des Team-Maximums)`, `${me} himself ${sg(dO)} (his own points: ${pc(p.o)} → ${pc(l.o)} of the team maximum)`));
      if (Math.abs(dM) >= 1) { const best = l.top.map(([id, v]) => [id, v - ((p.top.find(q => q[0] === id) || [0, 0])[1])]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
        who.push(T(`die Mitspieler ${sg(dM)}${best && Math.abs(best[1]) >= 0.5 ? ` (am meisten ${nm(best[0])} ${sg(best[1])})` : ''}`, `his team mates ${sg(dM)}${best && Math.abs(best[1]) >= 0.5 ? ` (most of it ${nm(best[0])} ${sg(best[1])})` : ''}`)); }
      out.push(T('Woher der Unterschied kommt: ', 'Where the difference comes from: ') + who.join(', ') + '.');
    }
    if (Math.abs(l.cr - p.cr) >= 5 && Math.min(l.tc, p.tc) >= 1) out.push(T(`Seine Krit-Quote: ${pc(p.cr)} → ${pc(l.cr)} der Ballkontakte.`, `His crit rate: ${pc(p.cr)} → ${pc(l.cr)} of his touches.`));
    if (Math.abs(l.u - p.u) >= Math.max(1, 0.15 * Math.max(l.u, p.u))) out.push(T(`Seine Ult-Einsätze je Match: ${num(p.u)} → ${num(l.u)}.`, `His ultimate plays per match: ${num(p.u)} → ${num(l.u)}.`));
    if (l.c === 2) out.push(T(`<b>Ohne R${l.R}</b> bleibt das Team bei ${pc(p.p)} seines Scores mit max Skills.`, `<b>Without R${l.R}</b> the team stays at ${pc(p.p)} of its score with max skills.`));
    else if (l.g <= -1 && Math.abs(l.g) >= 2 * Math.hypot(l.se, p.se)) { const k = CAUSE[S.reg + ':' + x.id + ':' + l.R];
      out.push(T(`<b>Achtung:</b> Diese Stufe kostet sein Team im Simulator Score (${sg(l.g)} Punkte).`, `<b>Careful:</b> in the simulator this step costs his team score (${sg(l.g)} points).`) + ' ' +
        (k ? T(k[0], k[1]) : T(`Der Effekt verschiebt den Ablauf des Matches (zum Beispiel die Team-Moral oder wer den Ball nimmt), und der Hauptangreifer punktet dadurch etwas weniger.`, `The effect shifts the flow of the match (for example team morale or who takes the ball), and the main attacker scores a little less because of it.`))); }
    else if (l.c === 0) out.push(Math.abs(l.g) < 2 * Math.hypot(l.se, p.se) ? T('Der Unterschied liegt im Rauschen der Messung.', 'The difference is within the noise of the measurement.') : T('Der Gewinn ist klein.', 'The gain is small.'));
    return out.map(t => `<p>${t}</p>`).join('');
  }
  const whyList = (x, measured) => `<ul class="why">${x.lv.map((l, i) => i === 0 ? '' : `<li class="c${l.c}"><h4>R${x.lv[i - 1].R} → ${stageName(l.R)} ${clsTag(l.c)}</h4>${gives(x, i)}${measured(x, i)}</li>`).join('')}</ul>`;

  // ---------------------------------------------------------------- Detail CC
  function answerCC(x) {
    const me = esc(nm(x.id)), l2 = x.lv.find(l => l.R === 2), l4 = x.lv.find(l => l.R === 4), l1 = x.lv[0];
    if (x.flat) {
      const l6 = x.lv[x.lv.length - 1], own = (l6.top || []).find(t => t[0] === x.id), top = (l6.top || []).find(t => t[0] !== x.id);
      const sh = own ? own[1] : 0, lead = top ? [esc(nm(top[0])), pc(top[1], 0)] : null;
      return T(`<b>Resonanz ist bei ${me} im CC fast egal.</b> Schon mit R1 macht sein Bestteam ${pc(l1.p, 1)} des Scores mit max Skills. Grund: Er kommt dort im Schnitt nur auf ${num(l6.tc)} Ballkontakte je Match und macht ${sh < 1 ? 'unter 1 %' : pc(sh, 0)} der Punkte${lead ? `, ${lead[0]} macht ${lead[1]}` : ''}. Seine Skill-Stufen ändern deshalb fast nichts.`,
        `<b>Resonance hardly matters for ${me} in CC.</b> Already with R1 his best team makes ${pc(l1.p, 1)} of its score with max skills. Reason: he only gets ${num(l6.tc)} ball touches per match there and scores ${sh < 1 ? 'under 1%' : pc(sh, 0)} of the points${lead ? `, ${lead[0]} scores ${lead[1]}` : ''}. So his skill levels change almost nothing.`);
    }
    const big = x.lv.slice(1).sort((a, b) => b.g - a.g)[0];
    const s24 = l2 && l4 ? T(` Mit R2 sind es ${pc(l2.p)} (${tierTag(l2.t)}), mit R4 ${pc(l4.p)} (${tierTag(l4.t)}).`, ` With R2 it is ${pc(l2.p)} (${tierTag(l2.t)}), with R4 ${pc(l4.p)} (${tierTag(l4.t)}).`) : '';
    const head = x.en <= 1 ? T(`<b>R1 reicht bei ${me}.</b> Sein Bestteam macht schon auf der Grundstufe ${pc(l1.p)} des Scores mit max Skills.`, `<b>R1 is enough for ${me}.</b> Already on the base step his best team makes ${pc(l1.p)} of its score with max skills.`)
      : x.en === 2 ? T(`<b>R2 reicht bei ${me}</b> (${copTxt(2)}). Ab R2 fehlen weniger als 5 % zum Maximum.`, `<b>R2 is enough for ${me}</b> (${copTxt(2)}). From R2 on less than 5% is missing to the maximum.`)
      : T(`<b>${me} braucht R${x.en}</b> (${copTxt(x.en)}). Erst ab R${x.en} fehlen weniger als 5 % zum Maximum.`, `<b>${me} needs R${x.en}</b> (${copTxt(x.en)}). Only from R${x.en} on less than 5% is missing to the maximum.`);
    const hi = x.lv.slice().sort((a, b) => b.p - a.p)[0];
    const over = hi.p >= 101 && hi.R < 6 ? T(` Auffällig: Mit R${hi.R} macht sein Team im Simulator sogar ${pc(hi.p, 1)}, also mehr als mit max Skills. Mehr Resonanz hilft seinem Team hier nicht.`, ` Notable: with R${hi.R} his team even makes ${pc(hi.p, 1)} in the simulator, more than with max skills. More resonance does not help his team here.`) : '';
    if (over) return head + over;
    return head + s24 + (big && big.g >= R.rule.cc.must ? T(` Der größte Sprung ist R${big.R} mit ${sg(big.g)} Punkten.`, ` The biggest jump is R${big.R} with ${sg(big.g)} points.`) : '');
  }
  function ordNote(x) {
    if (x.flat) return '';
    const sure = x.ord.map((o, i) => o[1] ? [i, o] : null).filter(Boolean);
    const seq = x.ord.map(o => o[0] === 'S4' ? 'Ult' : o[0]).join(' → ');
    // Welcher Skill eine Stufe steigt, lost das Spiel aus (Regeltext im Spiel: "The upgraded skills are random and cannot be specified")
    return `<p class="small muted"><b>${T('Welcher Skill steigt?', 'Which skill goes up?')}</b> ${T(`Das lost das Spiel aus, aussuchen kannst du ihn nicht. Für die Resonanz-Stufe zählt nur die Summe der Skill-Stufen, deshalb ist es fast egal. Gerechnet mit der günstigsten Reihenfolge: ${seq}.`,
      `The game picks it at random, you cannot choose. Only the sum of the skill levels counts for the resonance step, so it hardly matters. Calculated with the best order: ${seq}.`)}${sure.length ? T(` Einen messbaren Unterschied gab es nur bei ${sure.map(([i, o]) => `Kopie ${i + 2} (${o[0] === 'S4' ? 'Ult' : o[0]}, ${sg(o[1])} Punkte vor dem nächsten Skill)`).join(' und ')}.`,
      ` The only measurable difference was at ${sure.map(([i, o]) => `copy ${i + 2} (${o[0] === 'S4' ? 'Ult' : o[0]}, ${sg(o[1])} points ahead of the next skill)`).join(' and ')}.`) : ''}</p>`;
  }
  function detCC(x) {
    const rows = x.lv.map((l, i) => `<tr class="${l.R === x.en && !x.flat ? 'en' : ''}${S.at === l.R ? ' at' : ''}"><th>${stageName(l.R)}<small>${copies(l.R)} ${l.R > 1 ? T('Kopien', 'copies') : T('Kopie', 'copy')}</small></th><td>${l.sk.split('').join('/')}</td><td class="num"><b>${pc(l.p, 1)}</b></td><td class="num">${pc(l.v, 1)} ${tierTag(l.t)}</td>`
      + `<td class="num">#${l.rk} ${T('von', 'of')} ${l.of}</td><td class="num">${i ? sg(l.g) : '–'}</td><td>${i ? clsTag(l.c) : `<span class="muted">${T('Start', 'start')}</span>`}</td></tr>`).join('');
    return `<p class="ans">${answerCC(x)}</p>
      <div class="rtw"><table class="rt"><thead><tr><th>${T('Stufe', 'Step')}</th><th>${T('Skills S1/S2/S3/Ult', 'Skills S1/S2/S3/Ult')}</th><th class="num">${T('Sein Team (% von max)', 'His team (% of max)')}</th><th class="num">${T('gegen das beste Team', 'vs the best team')}</th>
        <th class="num">${T('Rang, alle auf dieser Stufe', 'Rank, all on this step')}</th><th class="num">${T('Gewinn', 'Gain')}</th><th>${T('Wie wichtig', 'How important')}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="box wide" style="margin-top:12px"><h3>${T('Warum? Was jede Stufe bringt', 'Why? What every step gives')}</h3>${x.flat ? `<p class="small muted">${T('Keine Stufe ändert den Score seines Bestteams messbar (alle Stufen liegen weniger als 1 % auseinander).', 'No step changes the score of his best team measurably (all steps are less than 1% apart).')}</p>` : whyList(x, measuredCC)}</div>
      ${ordNote(x)}
      <p class="small muted">${T(`So gemessen: sein eigenes Bestteam aus der Tierliste (Rang ${x.t === 'L' ? 'Libero' : x.t}, ${pc(x.v, 1)} des besten Teams), ${x.n} Matches je Stufe gegen Receive, Power, Quick und Block mit denselben Seeds. Nur seine Skill-Stufen sinken, alle Mitspieler bleiben max.`,
        `How it is measured: his own best team from the tier list (rank ${x.t === 'L' ? 'libero' : x.t}, ${pc(x.v, 1)} of the best team), ${x.n} matches per step against Receive, Power, Quick and Block on the same seeds. Only his skill levels go down, all team mates stay max.`)}</p>
      <div class="lnk"><a href="/#cc/tierlist" target="_top">${T('CC-Tierliste', 'CC tier list')} →</a><a href="/#cc/potentials/${x.id}" target="_top">${T('Potentials dieser Karte', 'Potentials of this card')} →</a><a href="/#wiki/player-${x.id}" target="_top">${T('Skills im Wiki', 'Skills in the wiki')} →</a></div>`;
  }
  // ---------------------------------------------------------------- Detail Peak
  function detPeak(x) {
    const me = esc(nm(x.id)), a = x.sides.a, d = x.sides.d, hd = (id, cls) => { const c = CH(id); return img(c) ? `<img class="${cls || ''}" src="${img(c)}" alt="${esc(tc(c.n))}" title="${esc(tc(c.n) + (c.v ? ' (' + c.v + ')' : ''))}" loading="lazy">` : ''; };
    const team = (q, lab) => q ? `<div class="pk-team"><b>${lab}</b> ${T(`Meta-Team Nr. ${q.rank} von ${q.of}`, `meta team no. ${q.rank} of ${q.of}`)}: ${q.start.map(id => hd(id, id === x.id ? 'me' : '')).join('')}${q.li ? ' Li ' + hd(q.li, q.li === x.id ? 'me' : '') : ''}${q.bench.some(id => id === x.id) ? ' ' + T('Bank', 'bench') + ' ' + hd(x.id, 'me') : ''}</div>` : '';
    const cell = (q, i) => q ? `<td class="num"><b>${pc(q.lv[i].w, 1)}</b>${i < q.lv.length - 1 ? ` <span class="muted">(${sg(q.lv[i].dw)} ± ${num(2 * q.lv[i].se)})</span>` : ''}</td>` : '<td class="num muted">–</td>';
    const rows = x.lv.map((l, i) => `<tr class="${l.R === x.en && !x.flat ? 'en' : ''}"><th>${stageName(l.R)}<small>${copies(l.R)} ${l.R > 1 ? T('Kopien', 'copies') : T('Kopie', 'copy')}</small></th><td>${l.sk.split('').join('/')}</td>${cell(a, i)}${cell(d, i)}<td class="num">${i ? sg(l.g) : '–'}</td><td>${i ? clsTag(l.c) : `<span class="muted">${T('Start', 'start')}</span>`}</td></tr>`).join('');
    const head = x.flat ? T(`<b>Resonanz ist bei ${me} in Peak fast egal.</b> Mit R1 liegt die Siegquote im Mittel nur ${num(-x.lv[0].dw)} Punkte unter max.`, `<b>Resonance hardly matters for ${me} in Peak.</b> With R1 the win rate is on average only ${num(-x.lv[0].dw)} points below max.`)
      : x.en <= 2 ? T(`<b>R${x.en} reicht bei ${me} in Peak</b> (${copTxt(x.en)}). Ab da liegt die Siegquote im Mittel höchstens 2,5 Punkte unter max.`, `<b>R${x.en} is enough for ${me} in Peak</b> (${copTxt(x.en)}). From there on the win rate is on average at most 2.5 points below max.`)
      : T(`<b>${me} braucht in Peak R${x.en}</b> (${copTxt(x.en)}). Mit R1 fehlen im Mittel ${num(-x.lv[0].dw)} Punkte Siegquote, erst ab R${x.en} höchstens 2,5.`, `<b>${me} needs R${x.en} in Peak</b> (${copTxt(x.en)}). With R1 the win rate is on average ${num(-x.lv[0].dw)} points lower, only from R${x.en} on at most 2.5.`);
    const measured = (y, i) => { const l = y.lv[i], out = [];
      const part = (q, lab) => q ? `${lab} ${pc(q.lv[i - 1].w, 1)} → ${pc(q.lv[i].w, 1)} (${sg(q.lv[i].g)})` : null;
      out.push(T('Gemessen, Siegquote seines Teams: ', 'Measured, win rate of his team: ') + [part(a, T('Angriff', 'attack')), part(d, T('Abwehr', 'defense'))].filter(Boolean).join(', ') + '. ' + T(`Im Mittel ${sg(l.g)} Punkte.`, `On average ${sg(l.g)} points.`));
      if (l.g <= -R.rule.peak.must) out.push(T(`<b>Achtung:</b> Diese Stufe kostet sein Team im Simulator Siegquote (${sg(l.g)} Punkte). Der Effekt verschiebt den Ablauf des Matches, das hilft diesem Team hier nicht.`, `<b>Careful:</b> in the simulator this step costs his team win rate (${sg(l.g)} points). The effect shifts the flow of the match, which does not help this team here.`));
      else if (l.c === 0) out.push(T('Unter 1,2 Punkten zählt als Rauschen.', 'Below 1.2 points counts as noise.'));
      return out.map(t => `<p>${t}</p>`).join(''); };
    return `<p class="ans">${head}</p>${team(a, T('Angriff:', 'Attack:'))}${team(d, T('Abwehr:', 'Defense:'))}
      <div class="rtw"><table class="rt"><thead><tr><th>${T('Stufe', 'Step')}</th><th>Skills S1/S2/S3/Ult</th><th class="num">${T('Siegquote Angriff', 'Win rate attack')}</th><th class="num">${T('Siegquote Abwehr', 'Win rate defense')}</th><th class="num">${T('Gewinn (Mittel)', 'Gain (average)')}</th><th>${T('Wie wichtig', 'How important')}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="box wide" style="margin-top:12px"><h3>${T('Warum? Was jede Stufe bringt', 'Why? What every step gives')}</h3>${whyList(x, measured)}</div>
      <p class="small muted">${T(`So gemessen: das beste Meta-Team, das ihn wirklich einsetzt, gegen die acht stärksten Teams der anderen Seite, ${(a || d).n} Matches je Stufe und Seite mit denselben Seeds. Nur seine Skill-Stufen sinken. In Klammern der Abstand zu max mit Unsicherheit.`,
        `How it is measured: the best meta team that really plays him against the eight strongest teams of the other side, ${(a || d).n} matches per step and side on the same seeds. Only his skill levels go down. In brackets the distance to max with its uncertainty.`)}</p>
      <div class="lnk"><a href="/#peak/meta" target="_top">Peak meta →</a><a href="/#peak/potentials/${x.id}" target="_top">${T('Potentials dieser Karte', 'Potentials of this card')} →</a><a href="/#wiki/player-${x.id}" target="_top">${T('Skills im Wiki', 'Skills in the wiki')} →</a></div>`;
  }

  // ---------------------------------------------------------------- Liste
  function filtered() {
    const q = S.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return list().filter(x => { const c = CH(x.id), h = (c.n + ' ' + c.v + ' ' + c.sch + ' ' + c.rar + ' ' + c.pos).toLowerCase();
      return (S.rar === 'all' || c.rar === S.rar) && (S.pos === 'all' || c.pos === S.pos || (S.pos === 'Li' && c.pos === 'L')) && q.every(w => h.includes(w))
        && (S.en === 'all' || (S.en === 'flat' ? x.flat : S.en === '5' ? !x.flat && x.en >= 5 : !x.flat && x.en === +S.en) ); });
  }
  function render() {
    const L = filtered(), at = M === 'cc' ? S.at : 0;
    let html = '';
    if (at) {
      // Vergleich auf einer Stufe: alle Karten auf dieser Stufe, nach Stärke, in den Rängen der Tierliste
      const val = x => (x.lv.find(l => l.R === at) || x.lv[x.lv.length - 1]);
      const s = L.slice().sort((a, b) => val(b).v - val(a).v);
      for (const t of 'SABCDEFL') { const g = s.filter(x => val(x).t === t); if (!g.length) continue;
        html += `<div class="tg">${tierTag(t)}<small>${T(`${g.length} Karten auf ${stageName(at)}`, `${g.length} cards on ${stageName(at)}`)}${t === 'L' ? T(' · Liberos stehen extra', ' · liberos stand apart') : ''}</small></div>` + g.map(rowHtml).join(''); }
    } else html = L.slice().sort((a, b) => relIdx(a.id) - relIdx(b.id)).map(rowHtml).join('');
    $('#list').innerHTML = html || (!list().length ? '' : `<p class="muted">${T('Keine Karte passt zu diesem Filter.', 'No card matches this filter.')}</p>`);
    shortBox();
    $('#count').textContent = T(`${L.length} von ${list().length} Karten`, `${L.length} of ${list().length} cards`) + (at ? '' : T(' · Reihenfolge nach Erscheinen', ' · in release order'));
  }
  // Kurz gesagt: welche Karten brauchen Resonanz überhaupt (die Antwort auf "reicht R2?" in drei Zeilen)
  function shortBox() {
    const L = list(), need = L.filter(x => !x.flat), flat = L.length - need.length;
    if (!L.length) { $('#short').innerHTML = `<h3>${T('Kurz gesagt', 'In short')} · Peak</h3><p>${T('Die Peak-Messung läuft gerade (2.400 Matches je Stufe und Seite). Die Zahlen erscheinen hier, sobald sie fertig ist.', 'The Peak measurement is running right now (2,400 matches per step and side). The numbers appear here as soon as it is done.')}</p>`; return; }
    const link = x => `<a href="#${M}/${x.id}" data-open="${x.id}">${esc(nmR(x.id))}</a>`;
    const grp = (f, by) => need.filter(f).sort(by || ((a, b) => relIdx(a.id) - relIdx(b.id))).map(link).join(', ');
    const rows = [[T('Braucht R4 oder mehr', 'Needs R4 or more'), grp(x => x.en >= 4), 4], [T('Braucht R3', 'Needs R3'), grp(x => x.en === 3), 3], [T('R2 reicht', 'R2 is enough'), grp(x => x.en === 2), 2], [T('R1 reicht', 'R1 is enough'), grp(x => x.en <= 1), 1]].filter(r => r[1]);
    const where = M === 'peak' ? 'Peak' : 'Club Contest ' + (S.reg === 'jp' ? 'JP' : 'Global');
    let h = `<h3>${T('Kurz gesagt', 'In short')} · ${where}</h3>`;
    h += `<p>${T(`Bei <b>${need.length} von ${L.length}</b> Karten ändern die Resonanz-Stufen das Ergebnis ihres Teams messbar:`, `For <b>${need.length} of ${L.length}</b> cards the resonance steps change the result of their team measurably:`)}</p>`;
    h += `<ul class="shortl">${rows.map(r => `<li><b>${r[0]}</b> <span class="muted">(${r[2] === 4 ? 'R4 = ' : ''}${copTxt(r[2])})</span>: ${r[1]}</li>`).join('')}</ul>`;
    if (flat) h += `<p class="small muted">${M === 'peak' ? T(`Bei den anderen ${flat} liegt R1 weniger als ${num(R.rule.peak.worth)} Punkte Siegquote unter max.`, `For the other ${flat} R1 is less than ${num(R.rule.peak.worth)} win-rate points below max.`)
      : T(`Bei den anderen ${flat} ist die Resonanz im CC fast egal (unter 1 % Score): In ihrem eigenen Bestteam machen Mitspieler die Punkte, sie selbst kommen kaum an den Ball. Der Grund steht bei jeder Karte.`, `For the other ${flat} resonance hardly matters in CC (under 1% score): in their own best team the team mates score and they hardly touch the ball. Every card shows the reason.`)}</p>`;
    $('#short').innerHTML = h;
  }
  const chip = (grp, v, lab, on, title) => `<button type="button" class="chip${on ? ' on' : ''}" data-${grp}="${v}" aria-pressed="${on}"${title ? ` title="${esc(title)}"` : ''}>${lab}</button>`;
  function chrome() {
    document.documentElement.lang = de ? 'de' : 'en'; document.body.dataset.rm = M;
    $$('.snav [data-tab]').forEach(b => { if (b.dataset.tab === M) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    $('.brand small').textContent = T('Reicht R2?', 'Is R2 enough?'); $$('[data-t="brand"],[data-t="nav"],[data-t="nav2"],[data-t="h1"]').forEach(e => { e.textContent = T('Resonanz', 'Resonance'); });
    $('#h1m').textContent = M === 'peak' ? 'Peak Challenge' : 'Club Contest';
    $('#lead').textContent = M === 'peak' ? T('Reicht R2 oder braucht die Karte R4? Für jede Karte, die ein Peak-Meta-Team wirklich einsetzt: die Siegquote ihres Teams auf jeder Resonanz-Stufe, Angriff und Abwehr getrennt, und warum.',
      'Is R2 enough or does the card need R4? For every card a Peak meta team really plays: the win rate of its team on every resonance step, attack and defense separately, and why.')
      : T('Reicht R2 oder braucht die Karte R4? Für jede Karte ab SR: wie stark ihr eigenes Bestteam auf jeder Resonanz-Stufe ist, wo sie damit gegenüber den anderen Karten steht, und warum.',
        'Is R2 enough or does the card need R4? For every card from SR up: how strong its own best team is on every resonance step, where that puts it compared with the other cards, and why.');
    $('[data-t="howT"]').textContent = T('So liest du die Seite (kurz erklärt)', 'How to read this page');
    const cm = R.rule.cc, pk = R.rule.peak;
    $('#howB').innerHTML = `<ul>
      <li>${T('<b>Resonanz-Stufe</b> = Summe deiner Skill-Stufen: R1 = 4 (alle vier Skills auf 1, die Grundstufe), R2 = 6, R3 = 8, R4 = 10, R5 = 12, R6 = 14 (alles max). Je zwei Skill-Stufen mehr sind eine Resonanz-Stufe.', '<b>Resonance step</b> = the sum of your skill levels: R1 = 4 (all four skills on 1, the base step), R2 = 6, R3 = 8, R4 = 10, R5 = 12, R6 = 14 (all max). Every two skill levels more are one resonance step.')}</li>
      <li>${T(`<b>Kopien</b>: Jede weitere Kopie der Karte hebt einen Skill um eine Stufe, also sind zwei Kopien eine Resonanz-Stufe. Insgesamt brauchst du ${[1, 2, 3, 4, 5].map(r => `R${r} = ${copies(r)}`).join(', ')} und für alles max ${copies(6)} Kopien.`, `<b>Copies</b>: every further copy of the card raises one skill by one level, so two copies are one resonance step. In total you need ${[1, 2, 3, 4, 5].map(r => `R${r} = ${copies(r)}`).join(', ')} and for all max ${copies(6)} copies.`)}</li>
      <li>${T('R2 und R4 schalten die beiden Resonanz-Effekte der Karte frei, R1, R3 und R5 geben Grundwerte in %.', 'R2 and R4 unlock the two resonance effects of the card; R1, R3 and R5 give basic stats in %.')}</li>
      <li>${M === 'peak' ? T(`<b>Balken</b>: Siegquote ihres Teams auf dieser Stufe, die Zahl darunter ist der Abstand zu max in Punkten (Mittel aus Angriff und Abwehr). Gold = ab hier reicht es (höchstens ${num(pk.enough)} Punkte unter max).`, `<b>Bars</b>: the win rate of its team on this step; the number below is the distance to max in points (average of attack and defense). Gold = enough from here (at most ${num(pk.enough)} points below max).`)
        : T(`<b>Balken</b>: Score ihres eigenen Bestteams auf dieser Stufe in % des Scores mit max Skills. Der Buchstabe ist der Tierlisten-Rang, den sie mit dieser Stufe hätte. Gold = ab hier reicht es (mindestens ${cm.enough} % von max).`, `<b>Bars</b>: the score of its own best team on this step in % of the score with max skills. The letter is the tier-list rank it would have on this step. Gold = enough from here (at least ${cm.enough}% of max).`)}</li>
      <li>${M === 'peak' ? T(`<b>Wie wichtig</b> eine Stufe ist (wie in den Team-Videos): Pflicht ab ${num(pk.must)} Punkten Siegquote, Lohnt sich ab ${num(pk.worth)}, darunter Kann warten (Rauschen).`, `<b>How important</b> a step is (as in the team videos): Must from ${num(pk.must)} win-rate points, Worth it from ${num(pk.worth)}, below that Can wait (noise).`)
        : T(`<b>Wie wichtig</b> eine Stufe ist: Pflicht ab ${num(cm.must)} % mehr Score, Lohnt sich ab ${num(cm.worth)} %, darunter Kann warten.`, `<b>How important</b> a step is: Must from ${num(cm.must)}% more score, Worth it from ${num(cm.worth)}%, below that Can wait.`)}</li>
      <li>${T('Jede Karte spielt nur in ihrem eigenen Team, nie in ein fremdes Bestteam getauscht. Nur ihre Skill-Stufen sinken, die Mitspieler bleiben max.', 'Every card only plays in its own team, never swapped into another best team. Only its skill levels go down; its team mates stay max.')}</li>
      ${M === 'cc' ? `<li>${T('<b>Auf einer Stufe vergleichen</b> stellt alle Karten auf dieselbe Stufe und reiht sie wie die Tierliste.', '<b>Compare on one step</b> puts every card on the same step and ranks them like the tier list.')}</li>` : ''}</ul>`;
    $('#q').placeholder = T('Suche: Name, Version, Schule …', 'Search: name, version, school …');
    $('#modeChips').innerHTML = chip('mode', 'cc', 'Club Contest', M === 'cc') + chip('mode', 'peak', 'Peak Challenge', M === 'peak');
    $('#regChips').innerHTML = M === 'cc' ? chip('reg', 'gl', 'Global', S.reg === 'gl') + chip('reg', 'jp', 'JP', S.reg === 'jp') : '';
    $('#rarChips').innerHTML = chip('rar', 'all', T('Alle', 'All'), S.rar === 'all') + ['SP', 'UR', 'SSR', 'SR'].map(r => chip('rar', r, r, S.rar === r)).join('');
    $('#posChips').innerHTML = chip('pos', 'all', T('Alle Positionen', 'All positions'), S.pos === 'all') + ['WS', 'MB', 'S', 'OP', 'Li'].map(r => chip('pos', r, r, S.pos === r)).join('');
    $('#enChips').innerHTML = `<span class="lab">${T('Urteil', 'Verdict')}:</span>` + [['all', T('Alle', 'All')], ['flat', T('fast egal', 'hardly matters')], ['1', T('R1 reicht', 'R1 is enough')], ['2', T('R2 reicht', 'R2 is enough')], ['3', T('braucht R3', 'needs R3')], ['4', T('braucht R4', 'needs R4')], ['5', T('braucht R5 oder mehr', 'needs R5 or more')]].map(([v, l]) => chip('en', v, l, S.en === v)).join('');
    $('#atChips').innerHTML = M === 'cc' ? `<span class="lab">${T('Auf einer Stufe vergleichen', 'Compare on one step')}:</span>` + chip('at', 0, T('aus', 'off'), !S.at) + [1, 2, 3, 4, 5, 6].map(r => chip('at', r, stageName(r), S.at === r, T('Alle Karten auf dieser Stufe, gereiht wie die Tierliste', 'All cards on this step, ranked like the tier list'))).join('') : '';
    $('#modeNote').innerHTML = M === 'peak' && !R.peak.length ? T('Peak hat noch kein eigenes Bestteam je Karte. Gemessen werden deshalb zuerst die Karten, die ein Peak-Meta-Team wirklich einsetzt.', 'Peak has no own best team per card yet. So the cards a Peak meta team really plays are measured first.') : M === 'peak' ? T(`Peak hat noch kein eigenes Bestteam je Karte. Hier stehen deshalb nur die ${R.peak.length} Karten, die ein Peak-Meta-Team wirklich einsetzt. Die anderen ${R.peakNone.length} folgen mit der neuen Peak-Tierliste, statt sie in ein fremdes Team zu setzen.`,
      `Peak has no own best team per card yet. So this lists only the ${R.peak.length} cards a Peak meta team really plays. The other ${R.peakNone.length} follow with the new Peak tier list instead of being put into a foreign team.`)
      : T('Die Zahlen gelten für Club Contest. In Peak kann dieselbe Karte ganz andere Stufen brauchen.', 'These numbers are for Club Contest. In Peak the same card can need very different steps.') + ` <a href="#peak" data-mode="peak">Peak →</a>`;
    $('#foot').textContent = T(`Stand ${R.date} · Simulator ${R.ver} · CC-Teams aus der Tierliste vom ${R.tierDate}.`, `As of ${R.date} · simulator ${R.ver} · CC teams from the tier list of ${R.tierDate}.`);
  }
  function setMode(m, push) {
    M = m === 'peak' ? 'peak' : 'cc'; S.open.clear(); S.en = 'all'; chrome(); render();
    if (push !== false) { const h = '#' + M; if (location.hash !== h) location.hash = h; }   // die Hülle liest die Unterseite aus dem Hash
  }
  function openCard(id) {
    if (M === 'cc' && !R.cc[S.reg].some(x => x.id === id) && R.cc.jp.some(x => x.id === id)) S.reg = 'jp';
    if (!list().some(x => x.id === id)) return;
    S.q = ''; $('#q').value = ''; S.rar = S.pos = S.en = 'all'; S.at = 0; S.open.add(id); chrome(); render();
    const el = document.querySelector(`article.card[data-id="${id}"]`); if (el) el.scrollIntoView({ block: 'start' });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-mode], .snav [data-tab]');
    if (b) { e.preventDefault(); const m = b.dataset.mode || b.dataset.tab; if (m !== M) setMode(m); else if (location.hash.slice(1).split('/')[0] !== M) location.hash = '#' + M; return; }   // die Hülle klickt den Knopf der Seite, die schon offen ist: aufgeklappte Karte behalten
    const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); openCard(+o.dataset.open); return; }
    const c = e.target.closest('.chip'); if (c) {
      for (const k of ['reg', 'rar', 'pos', 'en']) if (c.dataset[k] != null) { S[k] = c.dataset[k]; if (k === 'reg') { ls.set('hfhreso:reg', S.reg); S.open.clear(); } }
      if (c.dataset.at != null) S.at = +c.dataset.at;
      chrome(); render(); return; }
    const s = e.target.closest('.sum'); if (s) { const id = +s.closest('article').dataset.id; if (S.open.has(id)) S.open.delete(id); else S.open.add(id);
      const art = s.closest('article'), tmp = document.createElement('div'); tmp.innerHTML = rowHtml(list().find(x => x.id === id)); art.replaceWith(tmp.firstElementChild); }
  });
  $('#q').addEventListener('input', e => { S.q = e.target.value; render(); });
  addEventListener('hashchange', () => { const m = /^#peak/.test(location.hash) ? 'peak' : 'cc'; if (m !== M) setMode(m, false); });
  addEventListener('storage', e => { if (e.key === 'hfh:lang') { de = lang() === 'de'; chrome(); render(); } if (e.key === 'hfhreso:open' && e.newValue && e.storageArea === sessionStorage) { const id = fresh(); if (id) openCard(id); } });
  // Link auf eine Karte: Hub-Adresse #cc/resonance/<id> (die Hülle legt den Merker hfhreso:open ab), reso/?c=<id> oder reso/#cc/<id>
  const fresh = () => { const sv = ss.get('hfhreso:open'), m = /^(cc|peak)\|(\d+)\|(\d+)$/.exec(sv || ''); if (!m || Date.now() - +m[3] > 60000) return 0; ss.set('hfhreso:open', ''); if (m[1] !== M) setMode(m[1]); return +m[2]; };
  chrome(); render();
  const want = +((/[?&]c=(\d+)/.exec(location.search) || /#(?:cc|peak)\/(\d+)/.exec(location.hash) || [])[1]) || fresh();
  if (want) openCard(want);
})();
