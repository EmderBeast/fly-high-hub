// Ansicht je Test (01.01.2027, Emder): Wer einen Test antippt, sieht die Aufstellung, die Wechsel und in einfachen Worten, was geprüft
// wird, warum, und woran man es erkennt. Kartennamen, Positionen und Texte kommen aus guide.json (tools/tests/guide.cjs); die Regeln
// der Aufstellung sind dieselben wie im HFH Client (jede Figur nur einmal, Libero nicht auf dem Feld, :out-Tests mit Bank-Karte).
// Ein Platz ohne bestimmte Karte ist "beliebig"; kennt der Hub die eigenen Karten (wiki/lib/besitz.js), steht eine davon als Vorschlag da.
window.HFHTestView = (() => {
  'use strict';
  const { esc, get, of } = HFHSeite;
  // Rotation wie im Spiel: 1 = hinten rechts; gegenüber stehen 1-4, 2-5, 3-6
  const SLOTS = [['4', 'OP'], ['3', 'MB'], ['2', 'WS'], ['5', 'WS'], ['6', 'MB'], ['1', 'S']];
  const POS = { S: 'Setter', OP: 'Opposite', WS: 'Wing spiker', MB: 'Middle blocker', Li: 'Libero' };
  const RARITY = { N: 1, R: 2, SR: 3, SSR: 4, UR: 5, SP: 6 };
  let G = null, dlg = null;

  const card = id => { const c = of(G.cards, String(id)); return c ? { id: +id, name: c[0], pos: c[1], rarity: c[2] } : { id: +id, name: 'Card ' + id, pos: '', rarity: 'SSR' }; };
  const person = id => card(id).name.split(' (')[0];
  const owned = () => { try { return window.HFHBesitz ? HFHBesitz.liste().alle : new Set(); } catch (e) { return new Set(); } };

  // Eine eigene Karte für einen beliebigen Platz: passende Position, Figur noch nicht im Team, höchste Seltenheit
  function spare(pos, used, mine) {
    const c = [...mine].filter(id => of(G.cards, String(id))).map(card).filter(x => x.pos === pos && !used.has(person(x.id)))
      .sort((a, b) => (RARITY[b.rarity] || 0) - (RARITY[a.rarity] || 0) || a.id - b.id)[0];
    if (c) used.add(person(c.id));
    return c || null;
  }

  // Wer steht wo? need = Karten, die aufs Feld müssen (die erste ist die Testkarte), bench = Karten auf der Bank
  function lineup(need, bench, mine) {
    const court = {}, used = new Set([...need, ...bench].map(person)); let libero = null;
    for (const id of need) {
      const c = card(id);
      if (c.pos === 'Li') { if (!libero) libero = { c }; continue; }
      const free = SLOTS.find(([s, p]) => p === c.pos && !court[s]) || SLOTS.find(([s]) => !court[s]);
      if (free) court[free[0]] = { c, other: free[1] !== c.pos };
    }
    for (const [s, p] of SLOTS) if (!court[s]) court[s] = { any: p, c: spare(p, used, mine) };
    if (!libero) libero = { any: 'Li', c: spare('Li', used, mine) };
    return { court, libero, used };
  }

  const face = c => {
    const inner = c && window.HFH_GP ? HFH_GP.bench({ c: { id: c.id, rarity: c.rarity, pos: c.pos === 'Li' ? 'Li' : c.pos }, alt: '<span class="tv-ini">' + esc(c.name.slice(0, 2)) + '</span>' }) : '';
    return `<span class="bdot gp${c ? '' : ' empty'}">${inner}</span>`;
  };
  function place(p, mine, extra, mark) {
    const own = p.c && mine.size && !mine.has(p.c.id) && !p.any;
    const name = p.any ? `<b class="tv-any">Any ${esc(POS[p.any].toLowerCase())}</b>${p.c ? `<small>e.g. ${esc(p.c.name)}</small>` : ''}`
      : `<b>${esc(p.c.name)}</b><small>${esc(p.c.rarity)}${p.other ? ' · not its own position' : ''}${own ? ' · not in My Cards' : ''}</small>`;
    return `<div class="tv-p${p.any ? ' any' : ''}${mark ? ' mark' : ''}">${face(p.c)}${name}${extra || ''}</div>`;
  }
  const subRow = (from, mine, to, label) => `<div class="tv-sub">${place(from, mine)}<span class="tv-arrow" aria-label="comes in for">→<small>${esc(label)}</small></span>${place(to, mine, '', true)}</div>`;

  function court(L, mine, opt = {}) {
    const row = ids => ids.map(s => place(L.court[s], mine, (opt.note || {})[s], opt.mark === s)).join('');
    return `<div class="tv-court"><div class="tv-net">Net</div><div class="tv-row">${row(['4', '3', '2'])}</div><div class="tv-row">${row(['5', '6', '1'])}</div></div>
      <div class="tv-lib"><span class="sub">Libero</span>${place(L.libero, mine)}</div>`;
  }

  const texts = it => {
    const head = it.k.split(':')[0], out = [];
    if (head[0] === 'b') { const b = of(G.bonds, head.slice(1)); if (b) out.push([b[0], b[1]]); }
    else if (head[0] === 'm') { const m = of(G.mems, head.slice(1)); if (m) out.push([m[0], m[2]]); }
    else if (it.p) { const s = of(G.parts, `${it.c}:${it.p}`); if (s) out.push([s[0] || `Resonance ${it.p.slice(1)}`, s[1]]); }
    if (it.mem) { const m = of(G.mems, String(it.mem)); if (m) out.push([m[0], m[2]]); }
    return out;
  };

  const ASK = {
    s: 'Does this skill do in the real game what its text says?',
    r: 'Does this resonance do in the real game what its text says?',
    m: 'Does this memory do in the real game what its text says?',
    b: 'Does this bond do in the real game what its text says?',
    n: 'Does this effect reach the players on the court while the card only sits on the bench?',
    u: 'Does the effect stay or end once the card has left the court?',
    l: 'Does the effect stay or end while the libero has taken the card\'s place?',
  };

  // Ein Test: ctx = { have, need, imp, where, cc }
  function testHtml(it, ctx) {
    const mine = owned(), head = it.k.split(':')[0], partners = it.cs && it.cs.length ? it.cs : it.c ? [it.c] : [];   // c = 0: eine Memory, die jede Karte ihrer Position tragen kann
    const when = of(G.when, it.k), helper = when && when.court && !when.court.some(id => partners.includes(id)) ? (when.court.find(id => mine.has(id)) || when.court[0]) : null;
    const bench = it.t === 'n' ? [it.c] : [];
    const L = lineup([...(bench.length ? [] : partners), ...(helper ? [helper] : [])], bench, mine);
    const slotOf = id => Object.keys(L.court).find(s => L.court[s].c && !L.court[s].any && L.court[s].c.id === id);
    const steps = [], subs = []; let mark = '', note = {};
    const memId = head[0] === 'm' ? head.slice(1) : it.mem ? String(it.mem) : '', mem = memId && of(G.mems, memId);
    const wearer = !it.c && mem ? Object.keys(L.court).find(s => L.court[s].any === mem[1]) : null;
    const main = it.c ? slotOf(it.c) : wearer;
    const who = it.c ? card(it.c).name : mem && POS[mem[1]] ? `any ${POS[mem[1]].toLowerCase()}` : 'one player';
    if (mem && main) note[main] = `<small class="tv-need">Memory: ${esc(mem[0])}</small>`;
    const reso = /^R(\d)/.exec(it.p || '');
    if (reso && main) note[main] = (note[main] || '') + `<small class="tv-need">Resonance ${reso[1]}</small>`;

    if (bench.length) {
      subs.push(`<div class="tv-bench"><span class="sub">Bench, the whole match</span>${place({ c: card(it.c) }, mine, mem ? `<small class="tv-need">Memory: ${esc(mem[0])}</small>` : reso ? `<small class="tv-need">Resonance ${reso[1]}</small>` : '', true)}</div>`);
      steps.push(`Put ${esc(card(it.c).name)} on the bench and do not swap it in. Switch automatic substitutions of this line-up off.`);
    } else if (!it.c) {
      steps.push(`Start your usual team.`);
    } else {
      steps.push(partners.length > 1 ? `Start ${partners.map(id => esc(card(id).name)).join(', ')} together.` : `Start ${esc(card(it.c).name)}.`);
    }
    if (reso) steps.push(`Switch Resonance ${reso[1]} on for ${esc(card(it.c).name)}${reso[1] === '2' ? ' (its four skill levels must add up to 6 or more)' : reso[1] === '4' ? ' (its four skill levels must add up to 10 or more)' : ''}.`);
    if (mem) steps.push(`Give ${esc(who)} the memory ${esc(mem[0])}.`);
    if (helper) steps.push(`Also start ${esc(card(helper).name)}. ${esc(when.en)}`);
    else if (when) steps.push(esc(when.en));

    if (it.t === 'u') {
      // Wer geht: bei einem Bond der erste Partner, der nicht Libero ist, der Zuspieler zuletzt (wie im Client)
      const out = partners.filter(id => card(id).pos !== 'Li').sort((a, b) => (card(a).pos === 'S') - (card(b).pos === 'S'))[0];
      const s = slotOf(out);
      if (s) {
        const pos = card(out).pos, sub = { any: pos, c: spare(pos, L.used, mine) };
        mark = s;
        subs.push(`<h3>Substitution</h3>${subRow(sub, mine, L.court[s], 'after the effect has shown')}`);
        steps.push(`Play until the effect has shown. Then swap ${esc(card(out).name)} out for a bench player (not the libero) and leave it out.`);
        steps.push('Play at least one more rally.');
      }
    } else if (it.t === 'l') {
      const target = partners.find(id => slotOf(id)), s = target && slotOf(target);
      if (s) {
        const pos = card(target).pos;
        mark = s;
        subs.push(`<h3>Libero swap</h3>${subRow(L.libero, mine, L.court[s], 'after the effect has shown')}`);
        steps.push(`In the line-up set “Switch Libero” to “Sub Back Row ${esc(pos)}”, so the libero takes ${esc(card(target).name)}'s place in the back row.`);
        steps.push('The effect has to show before the libero comes in. Then play at least one more rally.');
      }
    } else if (!bench.length && partners.some(id => card(id).pos === 'MB')) {
      steps.push('Check “Switch Libero”: the libero should not take the place of the card you are testing.');
    }
    steps.push(it.cc ? 'Play a Club Contest match. A friend match is too short for this one.'
      : it.wh === 'cc' || it.wh === 'bc' ? 'Best in Club Contest (a try uses one of your plays of the day).'
        : it.wh === 'f' ? 'Play a match against a friend.' : 'Play a match against a friend or in Club Contest.');
    steps.push('Record the match with the HFH Client or the Fly High Hub app, with the match timer running. A match with a stopped timer does not count.');

    const t = texts(it), marks = [...new Set(t.flatMap(x => String(x[1]).match(/\[[^\]]{2,40}\]/g) || []))].filter(x => !/^\[lv/i.test(x));
    return `<h2>${esc(it.nm)}</h2><p class="sub">${esc(it.ti)}${it.p && it.t !== 'r' ? ' · ' + esc(it.p) : ''} · ${esc(ctx.where)}</p>
      ${ctx.cc ? `<p class="note">${esc(ctx.cc)}</p>` : ''}
      ${court(L, mine, { note, mark })}${subs.join('')}
      <h3>What is tested</h3><p>${esc(ASK[it.t] || ASK.s)}</p>${t.map(([n, x]) => `<blockquote><b>${esc(n)}</b><br>${esc(x)}</blockquote>`).join('')}
      <h3>Why</h3><p>The simulator has to calculate this the way the game does. ${ctx.have >= ctx.need ? `It is already confirmed by ${ctx.need} matches.` : ctx.have ? `So far ${ctx.have} of the ${ctx.need} matches needed have shown it.` : `No real match has shown it yet, ${ctx.need} are needed.`}${ctx.imp ? ' ' + esc(ctx.imp) : ''}</p>
      <h3>What you do</h3><ol>${steps.map(x => `<li>${x}</li>`).join('')}</ol>
      ${it.how ? `<p class="sub">${esc(it.how)}</p>` : ''}
      <h3>How you know it happened</h3><p>${marks.length ? `Watch for ${marks.slice(0, 4).map(esc).join(', ')} or the skill name popping up.` : 'Watch for the name of the skill popping up or the numbers changing.'} Some effects show nothing on screen. That is fine: the check reads your recording, and the result appears on this page under “Your last matches”.</p>
      ${mine.size ? '' : '<p class="sub">Tick your cards in <a href="/me/">My Cards</a>, then the open places suggest players you own.</p>'}`;
  }

  // Eines der zehn nützlichsten Matches: alle seine Karten zusammen auf dem Feld
  function matchHtml(m, ctx) {
    const mine = owned(), L = lineup(m.cards, [], mine);
    return `<h2>${esc(m.text)}</h2><p class="sub">${esc(m.why)}</p>${ctx.cc ? `<p class="note">${esc(ctx.cc)}</p>` : ''}${court(L, mine)}
      <h3>What you do</h3><ol><li>Start these cards together. A card you do not have: leave it out, the others still help.</li><li>Play one normal Club Contest match with Auto on. No substitutions needed.</li>
      <li>Record it with the HFH Client or the Fly High Hub app, with the match timer running.</li></ol>`;
  }

  async function open(make) {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'testview';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.tv-x')) dlg.close(); });
    }
    const show = html => { dlg.innerHTML = `<div class="tv"><button type="button" class="tv-x" aria-label="Close">✕</button>${html}</div>`; dlg.scrollTop = 0; };
    if (!G) {
      show('<p>Loading …</p>'); if (!dlg.open) dlg.showModal();
      const r = await get('/client/tests/guide.json', { cache: 'no-cache', frist: 60e3 });
      if (!r.ok || !r.data || !r.data.cards) { show('<p>Could not load the line-up. Please try again.</p>'); return; }
      G = r.data;
    }
    try { show(make()); } catch (e) { console.warn('test view', e); show('<p>This one cannot be shown.</p>'); }
    if (!dlg.open) dlg.showModal();
  }
  return { test: (it, ctx) => open(() => testHtml(it, ctx)), match: (m, ctx) => open(() => matchHtml(m, ctx)) };
})();
