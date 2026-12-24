// Potential-Planer (13.12.2026): the Potential-Rechner's result as a rebuild plan for the game, and a check in the simulator.
// Eigenständiges Zusatzskript wie kontotake.js. It reads the result of "Ganzes Team, kein Teil doppelt" (or "Teams nach Rating")
// and adds two things under it:
// 1) "Umbau im Spiel, Schritt für Schritt": player by player which piece goes where, and from whom it comes (inventory or another
//    player). The order is chosen so that most pieces are already back in the inventory when they are needed: a player whose
//    pieces are replaced goes first, then the one who gets them. Where a piece is still on someone who keeps wearing something in
//    that slot, the plan says to take it off him first. The page never sends anything to Garena: you rebuild in the game yourself.
// 2) "Im Simulator prüfen": the team now against the team with the planned pieces, the same seeds for both (paired, like
//    "Simulate 2000": 1000 + i * 7919), so the difference is the pieces and not luck. Shows Δ % of the average score, a 95 % range,
//    in how many matches the plan scores more, and the change of every planned player's own points.
// Needs in cc/index.html in HFH.ccApi: rcRes, rcPieces, aiPotOf, simTeam, S, D (keep them on CC updates from hfh-sim-repo) and the
// script tag potplan.js next to kontotake.js.
(function () {
  'use strict';
  const api = () => { try { return window.HFH && HFH.ccApi ? HFH.ccApi() : null; } catch (e) { return null; } };
  const de = () => (window.HFH && HFH.LANG ? HFH.LANG : 'de').slice(0, 2) === 'de';
  const T = (d, e) => de() ? d : e;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const LOC = () => de() ? 'de-DE' : 'en-US';
  const num = (v, d) => (+v).toLocaleString(LOC(), {minimumFractionDigits: d || 0, maximumFractionDigits: d || 0});
  const pct = v => (v < 0 ? '−' : '+') + num(Math.abs(v), 1) + (de() ? ' %' : '%');
  const STAT = {Power: 'Power Attack', Quick: 'Quick Attack', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Reflex: 'Reflex', Strength: 'Strength', Spirit: 'Spirit', AtkTech: 'Attack Tech', DefTech: 'Defense Tech', Stamina: 'Stamina'};
  const statName = k => { const m = String(k).match(/^(\w+?)(Flat|Pct)$/); return m ? (STAT[m[1]] || m[1]) + (m[2] === 'Pct' ? ' %' : '') : STAT[k] || k; };
  const valTxt = (k, v) => /Flat$/.test(k) ? '+' + num(Math.round(v)) : '+' + num(Math.floor(v * 100 + 1e-6) / 100, 2).replace(/[,.]00$/, '') + (de() ? ' %' : '%');
  const short = (A, id) => { const c = A.ch(id); return c ? HFH.shortName(c.name) : '#' + id; };
  const SLOTS = () => HFH.POT_SLOTS || ['I', 'II', 'III', 'IV', 'V', 'VI'];

  // ------------------------------------------------------------ the plan
  // snap = the pieces as they were when the result was calculated (before any "Anziehen" here): that is the state in the game.
  let snap = null, lastRes = null, simRes = null, simBusy = false;
  function takeSnap(A, R) {
    if (R === lastRes && snap) return snap;
    lastRes = R; simRes = null;
    snap = {res: R, pieces: (A.rcPieces() || []).map(p => Object.assign({}, p))};
    return snap;
  }
  const bySlot = list => { const o = {}; for (const p of list) if (p && p.slot) o[p.slot] = p; return o; };

  // {players: [{id, moves: [{slot, piece, from, fromDone, takeOff, replaces, nextOwner, emptyAfter}]}], nMoves, nOff, untouched}
  function makePlan(A, R, pieces) {
    const keep = new Set((R.keep || []).map(Number));
    const wear = {}; for (const p of pieces) if (p.src === 'eq' && p.char != null) (wear[p.char] = wear[p.char] || {})[p.slot] = p;
    const target = {}; R.ids.forEach((id, i) => { if (!keep.has(id) && R.cfg[i]) target[id] = bySlot(R.cfg[i].pick || []); });
    // every planned move: player `to` gets `piece` into `slot`
    const moves = [];
    for (const id of R.ids) {
      if (!target[id]) continue;
      for (const s of SLOTS()) {
        const t = target[id][s], c = (wear[id] || {})[s];
        if (!t || (c && c.uid === t.uid)) continue;
        moves.push({to: id, slot: s, piece: t, from: t.src === 'eq' && t.char != null && t.char !== id ? t.char : null, replaces: c || null});
      }
    }
    const replacing = new Set(moves.map(m => m.to + '|' + m.slot)), takenBy = new Map(moves.map(m => [m.piece.uid, m.to]));
    // order of the players: always next the one who needs the fewest pieces still worn by a player not done yet (ties: the
    // calculator's order). Pieces of a player done before him are back in the inventory by then.
    const todo = [...new Set(moves.map(m => m.to))], done = new Set(), order = [];
    const blocked = id => moves.filter(m => m.to === id && m.from != null && replacing.has(m.from + '|' + m.slot) && !done.has(m.from)).length;
    while (todo.length) {
      let bi = 0, bv = Infinity;
      todo.forEach((id, i) => { const v = blocked(id); if (v < bv) { bv = v; bi = i; } });
      const id = todo.splice(bi, 1)[0]; order.push(id);
      // pieces this player wears in the slots he changes: taken off on the way (replaced -> inventory)
      done.add(id);
    }
    const doneAt = new Map(order.map((id, i) => [id, i]));
    let nOff = 0;
    const players = order.map((id, i) => ({id, moves: moves.filter(m => m.to === id).sort((a, b) => SLOTS().indexOf(a.slot) - SLOTS().indexOf(b.slot)).map(m => {
      const x = Object.assign({}, m);
      if (m.from != null) {
        // the wearer was already rebuilt in this slot: the piece lies in the inventory now; otherwise take it off him first
        x.fromDone = replacing.has(m.from + '|' + m.slot) && doneAt.has(m.from) && doneAt.get(m.from) < i;
        x.takeOff = !x.fromDone; if (x.takeOff) nOff++;
        x.laterFix = x.takeOff && replacing.has(m.from + '|' + m.slot);     // he gets a new piece in that slot later in the plan
        x.emptyAfter = x.takeOff && !x.laterFix;                            // he stays without a piece there
      }
      if (m.replaces) x.nextOwner = takenBy.get(m.replaces.uid) || null;  // the old piece goes to the inventory, someone takes it later
      return x;
    })}));
    const untouched = R.ids.filter(id => !keep.has(id) && !players.some(p => p.id === id));
    return {players, nMoves: moves.length, nOff, untouched, keep: [...keep]};
  }

  function pieceHtml(p) {
    const st = HFH.potPieceStats(p), [mk, mv] = st[0], icon = HFH.POTIMG && HFH.POTIMG.icon ? HFH.POTIMG.icon[p.set] : '';
    const subs = st.slice(1).map(([k, v]) => `<span>${esc(statName(k))} ${valTxt(k, v)} <i>(${Math.round(v / HFH.potSubBase(k))}×)</i></span>`).join('');
    return `<span class="pp-pc"><span class="pp-set">${icon ? `<img src="${icon}" alt="">` : ''}${esc(p.set)}</span><small>+${p.lv}</small> <b>${esc(statName(mk))} ${valTxt(mk, mv)}</b><span class="pp-subs">${subs}</span></span>`;
  }
  const pieceTxt = p => { const st = HFH.potPieceStats(p); return `${p.set} +${p.lv}, ${statName(st[0][0])} ${valTxt(st[0][0], st[0][1])}` + (st.length > 1 ? ' (' + st.slice(1).map(([k, v]) => `${statName(k)} ${Math.round(v / HFH.potSubBase(k))}×`).join(', ') + ')' : ''); };
  const fromTxt = (A, m, html) => {
    const b = s => html ? `<b>${esc(s)}</b>` : s;
    if (m.from == null) return m.piece.src === 'locked' ? T('aus dem Inventar (gesperrt)', 'from the inventory (locked)') : T('aus dem Inventar', 'from the inventory');
    if (m.fromDone) return T(`aus dem Inventar (lag vorher bei ${b(short(A, m.from))})`, `from the inventory (was on ${b(short(A, m.from))} before)`);
    return T(`von ${b(short(A, m.from))}`, `from ${b(short(A, m.from))}`);
  };

  function planHtml(A, P) {
    if (!P.nMoves) return `<p class="pp-note">${T('Alle Spieler tragen schon die besten Teile. Im Spiel musst du nichts umbauen.', 'Every player already wears the best pieces. Nothing to rebuild in the game.')}</p>`;
    let step = 0;
    const li = P.players.map(pl => {
      const c = A.ch(pl.id), rows = pl.moves.map(m => {
        const pre = m.takeOff ? `<li class="pp-off"><span class="pp-n">${++step}.</span><span>${T(`Bei <b>${esc(short(A, m.from))}</b> Slot ${m.slot} abnehmen`, `On <b>${esc(short(A, m.from))}</b> take off slot ${m.slot}`)}${m.emptyAfter ? ` <em class="pp-warn">${T('(er hat danach dort kein Teil)', '(he has no piece there afterwards)')}</em>` : m.laterFix ? ` <small class="muted">${T('(bekommt später im Plan ein neues)', '(gets a new one later in the plan)')}</small>` : ''}</span></li>` : '';
        const old = m.replaces ? `<small class="muted pp-old">${T('Sein altes Teil geht ins Inventar', 'His old piece goes to the inventory')}${m.nextOwner ? T(`, später bekommt es ${esc(short(A, m.nextOwner))}`, `, later ${esc(short(A, m.nextOwner))} gets it`) : ''}.</small>` : '';
        return pre + `<li><span class="pp-n">${++step}.</span><span><b>Slot ${m.slot}</b> ${T('anlegen', 'equip')} ${fromTxt(A, m, true)}: ${pieceHtml(m.piece)} ${old}</span></li>`;
      }).join('');
      return `<li class="pp-pl"><div class="pp-h"><span class="rh">${HFH.ART && c ? HFH.ART.head(c) : ''}</span><b>${esc(c ? c.name : pl.id)}</b><small class="muted">${pl.moves.length === 1 ? T('1 Teil', '1 piece') : T(`${pl.moves.length} Teile`, `${pl.moves.length} pieces`)}</small></div><ol class="pp-steps">${rows}</ol></li>`;
    }).join('');
    const sum = T(`${P.nMoves} Teile bei ${P.players.length} Spielern, ${P.nOff ? `${P.nOff}× vorher abnehmen` : 'nichts vorher abnehmen'}.`,
      `${P.nMoves} pieces on ${P.players.length} players, ${P.nOff ? `take off first ${P.nOff}×` : 'nothing to take off first'}.`);
    return `<p class="pp-note">${sum} ${T('Der Reihe nach im Spiel umbauen (Spieler → Potentials → Slot → Teil wählen). Die Seite schickt nichts an Garena.', 'Rebuild in the game in this order (player → potentials → slot → choose the piece). The page sends nothing to Garena.')}</p>
      <ol class="pp-list">${li}</ol>
      ${P.untouched.length ? `<p class="pp-note">${T('Bleiben wie sie sind', 'Stay as they are')}: ${esc(P.untouched.map(id => short(A, id)).join(', '))}</p>` : ''}
      <p class="pp-note">${T('Der Plan geht vom Stand beim Tippen auf „Berechnen“ aus. Erst im Spiel umbauen, danach hier „Alle anziehen“, dann stimmen Seite und Spiel wieder überein.', 'The plan starts from the state when you tapped “Calculate”. Rebuild in the game first, then “Equip all” here, so the page and the game match again.')}</p>`;
  }
  function planText(A, P) {
    let step = 0; const out = [T('Potential-Umbau (Fly High Hub)', 'Potential rebuild (Fly High Hub)')];
    for (const pl of P.players) {
      out.push('', `${A.ch(pl.id) ? A.ch(pl.id).name : pl.id}:`);
      for (const m of pl.moves) {
        if (m.takeOff) out.push(`${++step}. ` + T(`Bei ${short(A, m.from)} Slot ${m.slot} abnehmen`, `On ${short(A, m.from)} take off slot ${m.slot}`) + (m.emptyAfter ? T(' (danach dort leer)', ' (empty there afterwards)') : ''));
        out.push(`${++step}. Slot ${m.slot} ${T('anlegen', 'equip')} ${fromTxt(A, m, false)}: ${pieceTxt(m.piece)}`);
      }
    }
    return out.join('\n');
  }

  // ------------------------------------------------------------ automatic rebuild in the app (15.12.2026)
  // Only in Emder's build of the Android app "Fly High Hub": it provides window.HFHApp. The app shows a ban-risk note and a
  // preview, then its accessibility service taps the plan in the game (app/potbot.html is its brain). Nothing is sent to Garena.
  const appInfo = () => { try { return window.HFHApp && HFHApp.info ? JSON.parse(HFHApp.info()) : null; } catch (e) { return null; } };
  function botPiece(p) {
    const st = HFH.potPieceStats(p);
    return {set: p.set, slot: p.slot, lv: p.lv, lock: !!p.lock, main: {stat: st[0][0], name: statName(st[0][0]), val: st[0][1], txt: valTxt(st[0][0], st[0][1])},
      subs: st.slice(1).map(([k, v]) => ({stat: k, name: statName(k), val: v, txt: valTxt(k, v), rolls: Math.round(v / HFH.potSubBase(k))}))};
  }
  const who = (A, id) => { const c = A.ch(id); return {id, name: c ? c.name : '#' + id, short: c ? HFH.shortName(c.name) : '#' + id, rarity: c ? c.rarity : '', pos: c ? c.pos : ''}; };
  function botPlan(A, P) {
    const steps = [];
    for (const pl of P.players) for (const m of pl.moves) {
      if (m.takeOff) steps.push({op: 'off', who: who(A, m.from), slot: m.slot, piece: botPiece(m.piece), emptyAfter: !!m.emptyAfter});
      steps.push({op: 'equip', who: who(A, pl.id), slot: m.slot, piece: botPiece(m.piece), from: m.from == null ? (m.piece.src === 'locked' ? 'locked' : 'inv') : (m.fromDone ? 'inv' : 'char'),
        replaces: m.replaces ? botPiece(m.replaces) : null});
    }
    return {v: 1, made: Date.now(), lang: de() ? 'de' : 'en', text: planText(A, P), steps};
  }
  function lastBotHtml() {
    let r = null; try { r = JSON.parse(localStorage.getItem('hfh:potbot:last') || 'null'); } catch (e) { /* none */ }
    if (!r || !r.line) return '';
    const when = r.end ? new Date(r.end).toLocaleString(LOC(), {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}) : '';
    return `<p class="pp-note pp-bot-last"><b>${T('Letzter Umbau in der App', 'Last rebuild in the app')}${when ? ' (' + esc(when) + ')' : ''}:</b> ${esc(r.line)}${r.ok ? ' ' + T('Danach in der App „Konto jetzt lesen“, dann stimmt die Seite wieder.', 'Then “Read account now” in the app so the page matches again.') : ''}</p>`;
  }

  // ------------------------------------------------------------ the check in the simulator
  const members = t => [...Object.values(t.slots || {}), t.libero, ...(t.bench || [])].filter(Boolean);
  function teamsFor(A, R, pieces) {
    const base = JSON.parse(JSON.stringify(A.simTeam())), now = JSON.parse(JSON.stringify(base)), nu = JSON.parse(JSON.stringify(base));
    const keep = new Set((R.keep || []).map(Number)), eqOf = id => pieces.filter(p => p.src === 'eq' && p.char === id);
    const tgt = new Map(); R.ids.forEach((id, i) => { if (!keep.has(id) && R.cfg[i]) tgt.set(id, (R.cfg[i].pick || []).filter(Boolean)); });
    const taken = new Set([...tgt.values()].flat().map(p => p.uid));
    const changed = [];
    const set = (t, fn) => members(t).forEach(fn);
    set(now, m => { const e = eqOf(m.id); if (e.length && (tgt.has(m.id) || e.some(p => taken.has(p.uid)))) m.pot = JSON.parse(JSON.stringify(A.aiPotOf(e))); });
    set(nu, m => {
      if (tgt.has(m.id)) { m.pot = JSON.parse(JSON.stringify(A.aiPotOf(tgt.get(m.id)))); if (!changed.includes(m.id)) changed.push(m.id); return; }
      const e = eqOf(m.id); if (e.some(p => taken.has(p.uid))) { m.pot = JSON.parse(JSON.stringify(A.aiPotOf(e.filter(p => !taken.has(p.uid))))); if (!changed.includes(m.id)) changed.push(m.id); }
    });
    const inTeam = new Set(members(base).map(m => m.id));
    return {now, nu, changed, outside: R.ids.filter(id => tgt.has(id) && !inTeam.has(id))};
  }
  function runCheck(A, R, pieces, n, prog) {
    return new Promise((ok, no) => {
      let tm; try { tm = teamsFor(A, R, pieces); } catch (e) { no(e); return; }
      const D = typeof A.D === 'function' ? A.D() : A.D, cc = JSON.parse(JSON.stringify(A.S.cc || {}));
      const a = [], b = [], per = {}; let i = 0;
      const step = () => {
        try {
          const end = Math.min(n, i + 20);
          for (; i < end; i++) {
            const seed = 1000 + i * 7919;
            const r0 = new HFH.Sim(D, JSON.parse(JSON.stringify(tm.now)), cc, seed, {}).run();
            const r1 = new HFH.Sim(D, JSON.parse(JSON.stringify(tm.nu)), cc, seed, {}).run();
            a.push(r0.score); b.push(r1.score);
            for (const [k, r] of [[0, r0], [1, r1]]) for (const x of r.per || []) { const q = per[x.id] = per[x.id] || [0, 0]; q[k] += x.power || 0; }
          }
        } catch (e) { no(e); return; }
        prog(i / n);
        if (i < n) setTimeout(step, 0); else ok({n, a, b, per, changed: tm.changed, outside: tm.outside});
      };
      setTimeout(step, 0);
    });
  }
  function checkHtml(A, X) {
    const n = X.n, m0 = X.a.reduce((s, v) => s + v, 0) / n, m1 = X.b.reduce((s, v) => s + v, 0) / n;
    const d = X.b.map((v, i) => v - X.a[i]), md = d.reduce((s, v) => s + v, 0) / n;
    const sd = Math.sqrt(d.reduce((s, v) => s + (v - md) * (v - md), 0) / Math.max(1, n - 1)), ci = 1.96 * sd / Math.sqrt(n);
    const dp = m0 ? md / m0 * 100 : 0, cp = m0 ? ci / m0 * 100 : 0, wins = d.filter(v => v > 0).length, ties = d.filter(v => v === 0).length;
    const sure = Math.abs(dp) > cp;
    const verdict = !sure ? T('Kein sicherer Unterschied: Der Plan ist im Rahmen der Streuung gleich gut wie jetzt.', 'No sure difference: within the spread the plan is as good as now.')
      : dp > 0 ? T('Der Plan ist sicher besser (der ganze 95-%-Bereich liegt über null).', 'The plan is surely better (the whole 95% range is above zero).')
      : T('Achtung: Der Plan ist im Simulator schlechter. Das Ziel „Fürs Rating“ setzt keine Match-Werte, nimm „Für den Score“.', 'Careful: the plan is worse in the simulator. The goal “For the rating” does not aim at match values, use “For the score”.');
    const rows = X.changed.filter(id => X.per[id]).map(id => { const [p0, p1] = X.per[id]; const dd = (p1 - p0) / n; return {id, p0: p0 / n, dd, rel: p0 ? (p1 - p0) / p0 * 100 : 0}; }).sort((x, y) => y.dd - x.dd);
    const fmtM = (v, d) => num(v / 1e6, d || 1) + T(' Mio.', 'M');
    return `<div class="pp-res"><div class="rc-sum"><span>${T('Durchschnittlicher Score', 'Average score')}</span><span class="num">${fmtM(m0)}</span><span class="rc-arr" aria-hidden="true">→</span><b class="num rc-new">${fmtM(m1)}</b><small class="${sure && dp > 0 ? 'up' : 'eq'}">${pct(dp)}</small></div>
      <p class="pp-note">${T(`${num(n)} Matches je Variante mit denselben Seeds (gepaart). Δ ${pct(dp)}, 95-%-Bereich ${pct(dp - cp)} bis ${pct(dp + cp)}. In ${num(wins)} von ${num(n)} Matches holt der Plan mehr${ties ? `, ${num(ties)}× gleich` : ''}.`,
        `${num(n)} matches per variant with the same seeds (paired). Δ ${pct(dp)}, 95% range ${pct(dp - cp)} to ${pct(dp + cp)}. The plan scores more in ${num(wins)} of ${num(n)} matches${ties ? `, ${num(ties)}× equal` : ''}.`)} <b>${verdict}</b></p>
      ${rows.length ? `<table class="rc-tab pp-tab"><thead><tr><th>${T('Spieler', 'Player')}</th><th>${T('Punkte jetzt', 'Points now')}</th><th>${T('Änderung', 'Change')}</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(short(A, r.id))}</td><td class="num">${fmtM(r.p0)}</td><td class="num ${r.dd >= 0 ? 'up' : 'down'}">${r.dd >= 0 ? '+' : '−'}${fmtM(Math.abs(r.dd), 2)} (${pct(r.rel)})</td></tr>`).join('')}</tbody></table>
      <p class="pp-note">${T('Punkte = eigener Anteil am Score pro Match. Ein Spieler kann auch dazugewinnen, ohne selbst Teile zu bekommen (z. B. mehr Zuspiele oder Moral), oder verlieren, wenn er Teile abgibt.', 'Points = his own share of the score per match. A player can also gain without new pieces himself (more sets or morale, say), or lose when he gives pieces away.')}</p>` : ''}
      ${X.outside.length ? `<p class="pp-note">${T('Nicht im aktuellen Team und darum nicht im Match', 'Not in the current team, so not in the match')}: ${esc(X.outside.map(id => short(A, id)).join(', '))}.</p>` : ''}</div>`;
  }

  // ------------------------------------------------------------ into the page
  function sectionHtml(A, R, P) {
    const sim = R.mode === 'team', app = appInfo();
    return `<section class="pp scard" data-noi18n><h3>${T('Umbau im Spiel, Schritt für Schritt', 'Rebuild in the game, step by step')}</h3>
      ${planHtml(A, P)}
      ${P.nMoves ? `<div class="row">${app && app.potbot ? `<button type="button" class="btn small primary" id="ppBot">${T('In der App automatisch umbauen', 'Rebuild automatically in the app')}</button>` : ''}<button type="button" class="btn small ghost" id="ppCopy">${T('Plan als Text kopieren', 'Copy the plan as text')}</button></div>` : ''}
      ${app && app.potbot ? lastBotHtml() : ''}
      ${sim ? `<h3>${T('Im Simulator prüfen', 'Check in the simulator')}</h3>
      <p class="pp-note">${T('Dein aktuelles Team mit den Teilen von jetzt gegen dasselbe Team mit dem Plan. Gleiche Regeln und Gegner wie „Simulieren“.', 'Your current team with today’s pieces against the same team with the plan. Same rules and opponent as “Simulate”.')}</p>
      <div class="row pp-run"><button type="button" class="btn small primary" data-ppn="500" ${simBusy ? 'disabled' : ''}>${T('500 Matches (schnell)', '500 matches (quick)')}</button><button type="button" class="btn small" data-ppn="2000" ${simBusy ? 'disabled' : ''}>${T('2000 Matches (genau)', '2000 matches (exact)')}</button><span class="pp-prog" aria-hidden="true"><i></i></span></div>
      <div id="ppSim" aria-live="polite">${simRes ? checkHtml(A, simRes) : ''}</div>` : ''}
    </section>`;
  }
  function bind(A, R, P, sec) {
    const bot = sec.querySelector('#ppBot'); if (bot) bot.addEventListener('click', () => {
      try { HFHApp.potUmbau(JSON.stringify(botPlan(A, P))); } catch (e) { A.toast(T('App-Umbau ging nicht', 'App rebuild failed'), HFHKlar(e)); }
    });
    const cp = sec.querySelector('#ppCopy'); if (cp) cp.addEventListener('click', () => {
      const txt = planText(A, P);
      navigator.clipboard.writeText(txt).then(() => A.toast(T('Plan kopiert', 'Plan copied')), () => { const ta = document.createElement('textarea'); ta.className = 'io field'; ta.value = txt; ta.readOnly = true; cp.parentNode.after(ta); ta.select(); });
    });
    sec.querySelectorAll('[data-ppn]').forEach(b => b.addEventListener('click', () => {
      if (simBusy) return; simBusy = true; const n = +b.dataset.ppn;
      sec.querySelectorAll('[data-ppn]').forEach(x => { x.disabled = true; }); b.textContent = T('Rechnet …', 'Calculating …');
      const bar = sec.querySelector('.pp-prog i');
      runCheck(A, R, snap.pieces, n, f => { if (bar) bar.style.width = Math.round(f * 100) + '%'; })
        .then(x => { simRes = x; }, e => { console.warn('potplan', e); A.toast(T('Prüfung ging nicht', 'Check failed'), HFHKlar(e)); })
        .finally(() => { simBusy = false; draw(true); const o = document.getElementById('ppSim'); if (o) o.scrollIntoView({behavior: 'smooth', block: 'nearest'}); });
    }));
  }
  function draw(force) {
    const out = document.getElementById('rcOut'), A = api(); if (!out || !A || !A.rcRes) return;
    const R = A.rcRes();
    const ok = R && R.mode !== 'single' && R.ids && R.ids.length && out.querySelector('.pglist, .rc-team');
    const old = out.querySelector('section.pp');
    if (!ok) { if (old) old.remove(); return; }
    if (old && !force && old.dataset.res === String(resN(R))) return;
    takeSnap(A, R);
    const P = makePlan(A, R, snap.pieces);
    const box = document.createElement('div'); box.innerHTML = sectionHtml(A, R, P);
    const sec = box.firstElementChild; sec.dataset.res = String(resN(R));
    if (old) old.replaceWith(sec); else { const bot = out.querySelector('.rc-bot'); if (bot) bot.before(sec); else out.appendChild(sec); }
    bind(A, R, P, sec);
  }
  window.addEventListener('hfh-potbot', () => draw(true));
  const ids = new WeakMap(); let idN = 0;
  const resN = R => { if (!ids.has(R)) ids.set(R, ++idN); return ids.get(R); };

  const css = document.createElement('style');
  css.textContent = `.pp { margin-top: 14px; display: grid; gap: 8px; }
.pp h3 { margin: 4px 0 0; font-size: 15px; }
.pp-note { margin: 0; font-size: 13px; line-height: 1.45; color: var(--ink-2); }
.pp-note b { color: var(--ink); }
.pp-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.pp-pl { border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; background: var(--surface-2); }
.pp-h { display: flex; align-items: center; gap: 8px; }
.pp-h .rh { width: 26px; height: 26px; border-radius: 50%; overflow: hidden; flex: none; }
.pp-h .rh img, .pp-h .rh svg { width: 100%; height: 100%; object-fit: cover; }
.pp-steps { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 6px; font-size: 13.5px; }
.pp-steps li { display: flex; gap: 6px; align-items: baseline; }
.pp-n { min-width: 2.2em; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.pp-off span { color: var(--ink-2); }
.pp-warn { color: var(--warn, #c77700); font-style: normal; }
.pp-pc { display: inline; }
.pp-set { display: inline-flex; align-items: center; gap: 3px; font-weight: 600; }
.pp-set img { width: 18px; height: 18px; }
.pp-subs { display: inline; color: var(--ink-3); font-size: 12.5px; }
.pp-subs span { margin-left: 6px; }
.pp-subs i { font-style: normal; }
.pp-old { display: block; }
.pp-run { align-items: center; gap: 8px; flex-wrap: wrap; }
.pp-prog { flex: 1; min-width: 80px; height: 4px; border-radius: 2px; background: var(--line); overflow: hidden; }
.pp-prog i { display: block; height: 100%; width: 0; background: var(--accent); }
.pp-tab td.up { color: var(--good, #2a8a3e); } .pp-tab td.down { color: var(--bad, #c0392b); }`;
  document.head.appendChild(css);

  let queued = false;
  const mo = new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; try { draw(false); } catch (e) { console.warn('potplan', e); } }); });
  const start = () => mo.observe(document.body, {childList: true, subtree: true});
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
  window.HFHPotPlan = {makePlan: (R, pieces) => makePlan(api(), R, pieces), runCheck: (n, prog) => { const A = api(), R = A.rcRes(); takeSnap(A, R); return runCheck(A, R, snap.pieces, n, prog || (() => {})); }, planText: () => { const A = api(), R = A.rcRes(); takeSnap(A, R); return planText(A, makePlan(A, R, snap.pieces)); }};
})();
