/* Fly High Hub – Team gegen Team im CC-Simulator (23.12.2026).
   Zwei Teams spielen abwechselnd gegen denselben Boss. Der Kasten über dem Ergebnis zeigt Abstand, Streuung und woran es liegt.
   Aufruf: HFH.duell([{name, team, open}, …], {boss, back}), z. B. aus cc/scantake.js („Zwei Karten vergleichen“). Gerechnet wird mit dem Motor und den
   Regeln der Seite (HFH.Sim, S.cc), aber neben dem offenen Reiter: Team, Ergebnis und Einstellungen dort bleiben, wie sie sind.
   Test: tools/me/vergleich-test.cjs */
(function () {
  'use strict';
  const FIRST = 100, MORE = 500;   // Matches je Team: erst schnell, auf Wunsch genauer
  const de = () => (HFH.LANG || document.documentElement.lang || 'de').slice(0, 2) === 'de', T = (d, e) => de() ? d : e;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const num = (v, n = 1) => v.toLocaleString(HFH.LOC ? HFH.LOC() : 'de-DE', {maximumFractionDigits: n}), mio = v => num(v / 1e6) + T('\u00a0Mio.', 'M'), pc = v => num(100 * v, v < 0.0995 ? 1 : 0) + T('\u00a0%', '%');
  const css = document.createElement('style');
  css.textContent = `#duel { margin: 14px 0; scroll-margin-top: 12px } #duel:empty, .app:not([data-tab="lineup"]) #duel { display: none } .dl-h { display: flex; align-items: flex-start; gap: 10px } .dl-h h2 { flex: 1; margin: 0 } .dl-h p { margin: 2px 0 0 }
.dl-r { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 5px 12px; align-items: center; width: 100%; margin-top: 12px; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer }
.dl-r > b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 15px } .dl-r > strong { font-size: 17px; font-variant-numeric: tabular-nums } .dl-r > strong small { margin-left: 7px; color: var(--good); font-size: 13px }
.dl-r:hover > b { text-decoration: underline; text-underline-offset: 3px } .dl-f { display: flex; gap: 3px; grid-column: 1 / -1 } .dl-f img { width: 30px; height: 30px; border-radius: 50%; background: var(--surface-2); object-fit: cover }
.dl-b { grid-column: 1 / -1; height: 9px; border-radius: 5px; background: rgba(255, 255, 255, .08); overflow: hidden } .dl-b i { display: block; height: 100%; border-radius: 5px; background: var(--ink-3); transition: width .2s } .dl-r.w .dl-b i { background: var(--accent) }
.dl-v { margin: 14px 0 0; font-size: 15px; line-height: 1.45 } .dl-t { width: 100%; margin-top: 10px; border-collapse: collapse; table-layout: fixed; font-size: 14px } .dl-t th { white-space: normal; background: none; letter-spacing: 0; text-transform: none; vertical-align: bottom } .dl-t th:first-child { width: 42% } .dl-t th, .dl-t td { padding: 7px 8px; border-top: 1px solid var(--line); text-align: right; font-variant-numeric: tabular-nums } .dl-t :first-child { text-align: left; padding-left: 0; font-weight: 400 }
.dl-t thead th { border: 0; padding-top: 0; color: var(--ink-3); font-size: 12px } .dl-t .w { font-weight: 700; color: var(--accent) } .dl-e.busy { opacity: .55 } .dl-a { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px } @media (max-width: 600px) { .dl-a .btn { flex: 1 1 100%; min-height: 44px } }`;
  document.head.append(css);

  let D = null, timer = 0;
  const host = () => { let el = document.getElementById('duel'); if (!el) { const r = document.getElementById('results'); el = document.createElement('section'); el.id = 'duel'; el.setAttribute('data-noi18n', ''); r.parentNode.insertBefore(el, r); el.addEventListener('click', click); } return el; };
  const mean = l => l.reduce((a, b) => a + b, 0) / (l.length || 1);
  // Streuung des Mittelwerts, relativ: so weit kann er allein durch Zufall daneben liegen (95 von 100 Fällen)
  const spread = l => { const m = mean(l); return l.length < 2 || !m ? 1 : 1.96 * Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / (l.length - 1) / l.length) / m; };

  // Der Kasten bleibt im Bild, solange gerechnet wird und niemand selbst scrollt oder tippt: Lädt der Simulator gerade erst, öffnet die Hülle seine Seite
  // auf langsamen Geräten nach der Übergabe und stellt sie dabei nach oben
  ['wheel', 'touchmove', 'pointerdown', 'keydown'].forEach(e => addEventListener(e, () => { if (D) D.hands = true; }, {capture: true, passive: true}));
  function show(d, first) {
    if (!first && (d.hands || performance.now() - d.shown < 700)) return;
    const r = host().getBoundingClientRect(); d.shown = performance.now();
    if (first || r.top < -60 || r.top > innerHeight * 0.7) host().scrollIntoView({behavior: 'smooth', block: 'start'});
  }

  function start(teams, opt) {
    clearTimeout(timer); if (!teams.length) { D = null; return document.getElementById('duel') && host().replaceChildren(); }
    const A = HFH.ccApi(), copy = o => JSON.parse(JSON.stringify(o));
    D = {A, opt: opt || {}, cc: copy(A.S.cc), goal: FIRST, n: 0, side: teams.map(t => ({name: t.name, open: t.open, sim: copy(A.simTeamOf(t.team)), ids: [1, 2, 3, 4, 5, 6].map(p => (t.team.slots[p] || {}).id).concat((t.team.libero || {}).id).filter(Boolean),
      sc: [], rallies: 0, awake: 0, hits: 0, dmg: 0, per: {}, counter: false}))};
    frame(D); show(D, true); step(D);
  }
  // Immer ein Match je Team im Wechsel: beide sind gleich weit, und man sieht den Abstand sofort
  function step(d) {
    const t0 = performance.now();
    while (d === D && d.n < d.goal && performance.now() - t0 < 60) {
      for (const s of d.side) {
        const r = new HFH.Sim(d.A.D(), JSON.parse(JSON.stringify(s.sim)), d.cc, 1000 + d.n * 7919, {log: false}).run();
        s.sc.push(r.score); s.rallies += r.rallies; s.awake += (r.morale || {}).awakenings || 0; s.counter = !!r.counterSpec; if (r.spikes) { s.hits += r.spikes.n; s.dmg += r.spikes.sum; }
        for (const p of r.per) { const q = s.per[p.id] = s.per[p.id] || {name: p.short, v: 0}; q.v += p.power; }
      }
      d.n++;
    }
    if (d !== D) return;
    tick(d); if (d.n < d.goal) { show(d); timer = setTimeout(step, 0, d); } else finish(d);
  }

  function verdict(d) {
    const [a, b] = d.side, x = mean(a.sc) / mean(b.sc), W = x >= 1 ? a : b, gap = Math.max(x, 1 / x) - 1, err = Math.hypot(spread(a.sc), spread(b.sc));
    return gap < err ? {W: null, text: T(`<b>Praktisch gleich stark.</b> Der Abstand (${pc(gap)}) kann Zufall sein: Bei ${d.n} Matches je Team schwankt er um ±${pc(err)}.`, `<b>Practically equal.</b> The gap (${pc(gap)}) may be chance: with ${d.n} matches per team it varies by ±${pc(err)}.`)}
      : {W, text: T(`<b>${esc(W.name)}</b> ist gegen diesen Boss <b>${pc(gap)}</b> stärker (Zufall: ±${pc(err)}).`, `<b>${esc(W.name)}</b> is <b>${pc(gap)}</b> stronger against this boss (chance: ±${pc(err)}).`)};
  }
  // Woran es liegt: wer die Punkte macht, wie stark und wie oft angegriffen wird, ob die Aufstellung den Boss kontert. Nur Zeilen, in denen sich die Teams unterscheiden
  function why(d) {
    const [a, b] = d.side, n = d.n, top = s => Object.entries(s.per).sort((p, q) => q[1].v - p[1].v)[0], A1 = top(a), B1 = top(b), rows = [];
    const add = (label, x, y, f, min) => { if (Math.abs(x - y) > min) rows.push([label, f(x), f(y), x > y ? 0 : 1]); };
    if (A1[0] === B1[0]) add(T(`${esc(A1[1].name)} (Hauptangreifer)`, `${esc(A1[1].name)} (main attacker)`), A1[1].v / n, B1[1].v / n, mio, 5e5);
    else rows.push([T('Hauptangreifer', 'Main attacker'), `${esc(A1[1].name)} ${mio(A1[1].v / n)}`, `${esc(B1[1].name)} ${mio(B1[1].v / n)}`, A1[1].v > B1[1].v ? 0 : 1]);
    add(T('Alle anderen zusammen', 'Everyone else'), mean(a.sc) - A1[1].v / n, mean(b.sc) - B1[1].v / n, mio, 5e5);
    const hit = s => s.hits ? s.dmg / s.hits : 0; add(T('Punkte je Angriff', 'Score per attack'), hit(a), hit(b), mio, 0.03 * hit(a));
    add(T('Angriffe je Match', 'Attacks per match'), a.hits / n, b.hits / n, v => num(v), 0.6);
    add(T('Ballwechsel je Match', 'Rallies per match'), a.rallies / n, b.rallies / n, v => num(v), 0.4);
    add(T('Awakenings je Match', 'Awakenings per match'), a.awake / n, b.awake / n, v => num(v), 0.15);
    if (a.counter !== b.counter) rows.push([T('Kontert den Boss', 'Counters the boss'), a.counter ? T('ja', 'yes') : T('nein', 'no'), b.counter ? T('ja', 'yes') : T('nein', 'no'), a.counter ? 0 : 1]);
    return rows;
  }
  // Das Gerüst steht einmal. Beim Rechnen ändern sich nur Zahlen und Balken, sonst wäre ein Knopf beim Loslassen der Maus schon ein anderer
  function frame(d) {
    host().innerHTML = `<div class="panel"><div class="dl-h"><div style="flex:1;min-width:0"><h2>${T('Team gegen Team', 'Team vs team')}</h2><p class="muted small">${d.opt.boss ? esc(d.opt.boss) + ' · ' : ''}<span class="dl-p"></span></p></div>
        <button type="button" class="btn small ghost" data-dl="x" aria-label="${T('Vergleich schließen', 'Close the comparison')}">✕</button></div>
      ${d.side.map((s, i) => `<button type="button" class="dl-r" data-dl="${i}" title="${T('Team öffnen', 'Open team')}"><b>${esc(s.name)}</b><strong></strong>
      <span class="dl-f" aria-hidden="true">${s.ids.map(id => `<img src="../wiki/img/head/${id}.webp" alt="" width="30" height="30">`).join('')}</span><span class="dl-b"><i></i></span></button>`).join('')}
      <div class="dl-e" aria-live="polite"></div></div>`;
  }
  function tick(d) {
    const el = host(), done = d.n >= d.goal, av = d.side.map(s => mean(s.sc)), max = Math.max(...av, 1), W = done ? verdict(d).W : null;
    el.querySelector('.dl-p').textContent = done ? T(`${d.n} Matches je Team`, `${d.n} matches per team`) : T(`Match ${d.n} von ${d.goal} …`, `match ${d.n} of ${d.goal} …`);
    el.querySelectorAll('.dl-r').forEach((r, i) => {
      r.classList.toggle('w', av[i] === max); r.querySelector('i').style.width = 100 * av[i] / max + '%';
      r.querySelector('strong').innerHTML = mio(av[i]) + (W === d.side[i] ? `<small>+${pc(max / Math.min(...av) - 1)}</small>` : '');
    });
    el.querySelector('.dl-e').classList.toggle('busy', !done);
  }
  function finish(d) {
    const el = host().querySelector('.dl-e'), rows = why(d), had = el.contains(document.activeElement);
    el.innerHTML = `<p class="dl-v">${verdict(d).text}</p>
      ${rows.length ? `<table class="dl-t"><thead><tr><th scope="col">${T('Woran es liegt', 'Why')}</th>${d.side.map(s => `<th scope="col">${esc(s.name)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td class="${r[3] === 0 ? 'w' : ''}">${r[1]}</td><td class="${r[3] === 1 ? 'w' : ''}">${r[2]}</td></tr>`).join('')}</tbody></table>` : ''}
      <div class="dl-a">${d.goal < MORE ? `<button type="button" class="btn small" data-dl="more">${T(`Genauer rechnen (${MORE} Matches)`, `More precise (${MORE} matches)`)}</button>` : ''}${d.opt.back ? `<a class="btn small ghost" href="/#${esc(d.opt.back)}" target="_top">${T('Zurück zum Vergleich', 'Back to the comparison')}</a>` : ''}</div>`;
    d.shown = 0; show(d);
    if (had) (el.querySelector('.dl-a > *') || host().querySelector('[data-dl]')).focus({preventScroll: true});
  }
  function click(e) {
    const b = e.target.closest('[data-dl]'); if (!b || !D) return; const k = b.dataset.dl;
    if (k === 'x') start([]); else if (k === 'more') { b.disabled = true; D.goal = MORE; step(D); } else if (D.side[k].open) D.side[k].open();
  }
  HFH.duell = start;
  HFH.duellState = () => D && {n: D.n, done: D.n >= D.goal, side: D.side.map(s => ({name: s.name, avg: mean(s.sc)}))};
})();
