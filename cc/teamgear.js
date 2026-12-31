// "Best potentials & memories for this team" in the CC simulator (22.12.2026, second version of the same day).
// The first version tried three 4-sets and four memories per player with 6 matches each; one CC match scatters by about 12 %,
// so chance picked the winner. This file is now only the CC side of the shared calculation in ../hub/teamfit.js (the same one
// the Peak page uses through peak/peak-gear.js) and its display ../hub/teamfit-ui.js:
// - the open team as the simulator plays it (subs, coach, cheers, the chosen opponent and rules), read-only
// - general builds: the card pages' guide for the player's resonance (pot/data.js), the guide's memory (pot/mem-data.js)
// - inventory: the pieces and memories of the Team Coach (HFH.ccApi: rcPieces, aiOwnMems, memCopies, aiPotOf)
// - matches on workers with the page's own engine (the script part "engine.js … art.js" and the data block, like the page's pool)
// Needs HFH.ccApi (keep on CC updates from hfh-sim-repo), the mount point <div id="teamGear"> at the top of the Potential-Rechner
// and the tags teamgear.js / teamgear.css next to potplan.js. The team itself is never changed.
(() => {
  const files = new Map();
  const load = url => {
    if (!files.has(url)) files.set(url, new Promise((ok, fail) => {
      const css = /\.css(\?|$)/.test(url), el = document.createElement(css ? 'link' : 'script');
      el.onload = () => ok(el); el.onerror = () => { files.delete(url); fail(new Error(url)); };
      if (css) { el.rel = 'stylesheet'; el.href = url; } else el.src = url;
      document.head.append(el);
    }));
    return files.get(url);
  };
  const lang = () => String((window.HFH && HFH.LANG) || document.documentElement.lang || 'en').startsWith('de') ? 'de' : 'en';
  const T = (d, e) => lang() === 'de' ? d : e;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const clone = o => JSON.parse(JSON.stringify(o));
  const api = () => HFH.ccApi();
  const full = t => !!t && [1, 2, 3, 4, 5, 6].every(i => t.slots && t.slots[i]);
  // the page's engine and data for a worker (same cut as the page's own pool: spEngineSrc)
  // HFH.workerState: what the page knows about new Global releases; an older copy of the page from the service worker's cache does not have it yet
  function workerSrc() {
    const sc = [...document.scripts].find(s => !s.type && s.textContent.indexOf('// ---- engine.js') >= 0), data = document.getElementById('hfh-data');
    if (!sc || !data) return null;
    const t = sc.textContent, a = t.indexOf('// ---- engine.js'), z = t.indexOf('// ---- art.js');
    return a >= 0 && z > a ? {srcs: [t.slice(a, z), HFH.workerState ? HFH.workerState() : ''], dataJson: data.textContent} : null;
  }
  // the card pages' build for a player at his resonance, as a preset the engine reads
  function guidePot(p) {
    const G = window.POTP, c = G && G.chars.find(x => +x.id === +p.id), b = (c && c.b) || {}, R = +p.R || 0;
    const g = (R < 2 ? b.r0 : R < 4 ? b.r2 : null) || b.r4;   // ohne eigenen Aufbau für seine Resonanz gilt der normale, wie auf der Seite „Potentials“
    if (!g || !g.s4) { const pr = api().guidePresets(p.id)[0]; return pr ? clone(pr.raw) : null; }
    const top = (g.subs || []).slice().sort((x, y) => y[1] - x[1]).slice(0, 4).map(x => x[0]), rolls = {}; top.forEach((k, i) => { rolls[k] = i ? 6 : 30; });
    const grp = (G.groups || {})[g.two] || [], out = {set4: g.s4, set2: grp.find(x => x !== g.s4) || grp[0] || g.s4, II: g.II, IV: g.IV, VI: g.VI, lvl: 12, rolls};
    if (g.I) out.I = g.I;
    return out;
  }
  // a memory is "Global" when the character it shows is (like the memory test of the card pages)
  const memChar = (() => { const m = {}; return (D, x) => { if (x.id in m) return m[x.id]; const n = x.name.toUpperCase(); let best = null;
    for (const c of D.characters) { const cn = c.name.toUpperCase(); if (n.includes(cn) && (!best || cn.length > best.name.length)) best = c; } return (m[x.id] = best); }; })();
  function makeEnv() {
    const A = api(), S = A.S, D = A.D(), src = clone(S.team);
    A.teamMembers(src).forEach(p => A.fixRes(p));
    const team = clone(A.simTeamOf(src));
    const glOnly = HFH.isGlobal ? A.teamMembers(src).every(p => HFH.isGlobal(p.id)) : false;
    const memOk = m => m.rarity !== 'R' && (!glOnly || !memChar(D, m) || HFH.isGlobal(memChar(D, m).id));
    const fixed = A.isFixedTab && A.isFixedTab(S.teams[S.cur]);
    let inv = null;
    if (!fixed) {
      const pieces = [...new Map(A.rcPieces().filter(x => x && x.uid && x.set && HFH.POT_SLOTS.includes(x.slot)).map(x => [x.uid, x])).values()];
      const mems = new Map([...A.aiOwnMems()].filter(([id]) => D.memById[id]).map(([id, lv]) => [+id, {lv: +lv || 1, n: A.memCopies(id)}]));
      if (pieces.length || mems.size) inv = {pieces, mems, potOf: ps => A.aiPotOf(ps)};
    }
    return {mode: 'cc', unit: '%', HFH, D, worker: workerSrc, job: {cc: clone(S.cc)}, team, qw: null,
      guidePot, guideMem: p => (((window.POT_MEM || {}).c || {})[p.id] || {t5: []}).t5.map(x => +x[0]).filter(id => D.memById[id] && memOk(D.memById[id])),
      mems: p => D.memories.filter(m => m.pos === A.ch(p.id).pos && memOk(m)).map(m => m.id), inv};
  }
  let ctl = null;
  function controller() {
    if (ctl) return ctl;
    const A = api();
    ctl = HFHTeamFitUI.create({
      mode: 'cc', lang, sides: null, apply: null,
      ready: () => full(api().S.team) ? null : T('Besetze zuerst alle sechs Feldpositionen.', 'Fill all six court positions first.'),
      teamKey: () => JSON.stringify([api().simTeamOf(api().S.team), api().S.cc]),
      teamLine: () => { const a = api(), t = a.S.team; return esc((a.S.teamName || '') + ': ') + a.teamMembers(t).map(p => esc(HFH.shortName(a.ch(p.id).name))).join(' · ') + ' · ' + T('gegen den Gegner und die Regeln, die du im Simulator eingestellt hast', 'against the opponent and rules you set in the simulator'); },
      nPlayers: () => Math.min(9, api().teamMembers(api().S.team).length),
      hasInv: () => { const a = api(); try { return !(a.isFixedTab && a.isFixedTab(a.S.teams[a.S.cur])) && (a.rcPieces().length > 0 || a.aiOwnMems().size > 0); } catch (e) { return false; } },
      invHint: () => T('Für „aus deinem Inventar“ brauchst du deine Teile und Memories im Team Coach (Konto aus dem HFH Client oder von Hand). Ohne sie rechnet die Seite nur „allgemein“.', 'For “from your inventory” the Team Coach needs your pieces and memories (account from the HFH Client or entered by hand). Without them the page only calculates “in general”.'),
      load: () => Promise.all([load('/pot/data.js'), load('/pot/mem-data.js')]),
      makeEnv: async () => makeEnv(),
      name: id => { const c = A.ch(id); return c ? HFH.shortName(c.name) : String(id); },
      memName: id => { const m = A.D().memById[id]; return m ? m.name : String(id); },
      head: id => { const c = A.ch(id); try { return c && HFH.ART && HFH.ART.head ? `<span class="tf-head">${HFH.ART.head(c)}</span>` : ''; } catch (e) { return ''; } },
      opponents: () => T('Gegner und Regeln wie im Simulator eingestellt', 'opponent and rules as set in the simulator')
    });
    return ctl;
  }
  function mount(el) {
    if (!el) return;
    el.classList.add('tf'); el.setAttribute('data-noi18n', '');
    Promise.all([load('/hub/teamfit.css?v=1'), load('/hub/teamfit.js?v=3'), load('/hub/teamfit-ui.js?v=2')]).then(() => { if (el.isConnected) controller().attach(el); }, () => {
      el.textContent = T('Der Rechner konnte nicht geladen werden. Bitte Seite neu laden.', 'The calculator could not be loaded. Please reload the page.'); });
  }
  window.HFHTeamGear = {mount, makeEnv, controller};
})();
