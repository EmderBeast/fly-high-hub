from pathlib import Path

def equipment(s):
    """Apply the inventory modes before hashing the lazy UI chunk."""
    if 'const qtGearNames =' in s:
        return s
    def sub(a,b):
        nonlocal s
        if s.count(a)!=1:
            raise ValueError('CC equipment hook changed: '+a[:70])
        s=s.replace(a,b)
    def span(a,z,b):
        start=s.index(a)
        sub(s[start:s.index(z,start)],b)
    sub('if (qtNr()) for (const c of vChars())','if (qtPrefs().nr === true) for (const c of vChars())')
    sub('function qtCtx(ids, spec = S.cc.oppSpecialty) {',Path(__file__).with_name('cc_equipment.js').read_text(encoding='utf8')+'\nfunction qtCtx(ids, spec = S.cc.oppSpecialty, mode = "own") {')
    span('  // nobody has set it up: the gear','  // its part in its own best team',"""  const current = aiChars(), gear = qtGear(mode, made, current);
  const mk = id => {
    if (!made.has(id)) {
      const r = current.get(id) || roster[id], p = r ? clone(r) : newPlayer(id);
      if (!r || cardBare(r)) bare.add(id);
      delete p.fresh;
      fixRes(p);
      if (mode === 'own') p.pot = aiPotOf([]);
      else {
        const ideal = impFull(id), guide = guidePresets(id)[0];
        if (guide) ideal.pot.slots = potSlotsFromPreset(guide.raw);
        p.pot = mode === 'avg' ? HFH.avgPotOf(id, ideal.pot) : ideal.pot;
        if (mode === 'perfect') p.memory = ideal.memory;
      }
      made.set(id,p);
    }
    return clone(made.get(id)); };
""")
    span('  // your saved coaches, of each kind','  return {R, opp, own:',"""  const home = invTeam(), hc = home && home.coach, kinds = new Map();
  for (const c of [...(invAway() ? invProf().coaches || [] : S.coaches || []), hc]) {
    if (!c || !c.id || !coachOf(c)) continue;
    const prev = kinds.get(+c.id);
    if (!prev || HFH.coachRating(c) > HFH.coachRating(prev)) kinds.set(+c.id,c);
  }
  const std = HFH.BEST_COACH[jp ? 'jp' : 'g'][opp];
  const coaches = mode === 'own' ? [...kinds.values()].map(c => Object.assign(coachData(c), c.uid ? {uid:c.uid} : {}))
    : vCoaches().map(c => {
        const coach = Object.assign(coachData(std), {id:c.id});
        return mode === 'avg' ? HFH.avgCoachOf(coach) : coach;
      });
  const first = +(mode === 'own' && hc ? hc.id : std.id);
  coaches.sort((a,b) => (+b.id === first) - (+a.id === first));
""")
    sub('coaches, lentCoach: !saved.length','coaches, mode, gear, lentCoach: false')
    span('  const k = X.lentCoach && T.coach','  try { aiFix(T);',"""  if (teamMembers(T).some(p => !X.own.has(p.id))) return null;
  const k = T.coach && X.coaches.find(c => +c.id === +T.coach.id) || X.coaches[0];
  T.coach = k ? Object.assign(clone(k), {target: +T.attackRest || 'random'}) : {id:null, target:'random'};
""")
    sub('as = p => p && cardBare(p) ? X.mk(p.id) : p; X.lent = X.lentCoach || teamMembers(T).some(cardBare);','as = p => p && X.own.has(p.id) ? X.mk(p.id) : null; X.lent = X.mode !== "own";')
    sub('X.mk(p.id) && X.bare.has(p.id) ? p : X.mk(p.id)','X.mk(p.id)')
    sub('const at = Q.n, r = await spRun(L.map(c =>','for (const c of L) if (!c.s.length) X.gear(c.T);\n    const at = Q.n, r = await spRun(L.map(c =>')
    sub('L = [Q.best.T, base];','L = [Q.best.T, base]; X.gear(base);')
    sub("let Q = null, ids = [], found = null, note = '', since = 0;", """let Q = null, ids = [], found = null, note = '', since = 0, mode = 'own';
  const selector = () => '<label class="qt-equipment">' + (HFH.LANG === 'de' ? 'Ausrüstung' : 'Equipment') +
    '<select id="qtGear" class="btn" style="margin:6px;max-width:95%">' +
    Object.entries(qtGearNames).map(([v,n]) => '<option style="color:#fff;background:#20212f" value="'+v+'"'+(mode===v?' selected':'')+'>'+esc(n)+'</option>').join('') +
    '</select></label><p class="small muted">'+esc(qtGearHelp[mode])+'</p>';""")
    sub('JSON.stringify([reg, spec, ids.slice()', 'JSON.stringify([reg, spec, mode, aiPiecesRC(), [...aiOwnMems()], aiOwn().memN, invTeam(), ids.slice()')
    sub('invAway() ? 0 : S.coaches]);','invAway() ? invProf().coaches : S.coaches]);')
    sub("id=\"qtNr\" ${qtNr() ?", "id=\"qtNr\" ${qtPrefs().nr === true ?")
    sub("${esc(note)}</p>${body}", "${esc(note)}</p>${body.includes('id=\"qtBar\"') ? '<b>'+esc(qtGearNames[mode])+'</b>' : selector()}${body}")
    sub("    on('#qtNr', e =>", """    on('#qtGear', e => {
      mode = e.target.value;
      Q = found = null; note = ''; first(); $d('#qtGear').focus();
    }, 'change');
    on('#qtNr', e =>""")
    sub("qtCtx(ids, spec); me", "qtCtx(ids, spec, mode); me")
    sub("${nrBox()}<p class=\"small muted\">${esc(qt('bare'))}</p>", "${nrBox()}")
    span("    const build = top.length ? qt('first'",'    page(`<p class="qt-res"',"""    const build = bare ? (HFH.LANG === 'de' ? 'Karten mit Startwerten' : 'Cards with starting stats') + ' · ' + bare : '';
    const as = mode === 'own' && !Q.X.coaches.length ? (HFH.LANG === 'de' ? 'Kein eigener Coach hinterlegt. Ohne Coach berechnet.' : 'No saved coach. Calculated without a coach.') : '';
""")
    sub("qt('avg', r.n, vs) + (bare ? ', ' + qt(bare === teamMembers(r.T).length ? 'full' : 'part') : '')", "qt('avg', r.n, vs)")
    sub("name = `${qt('tab')} · ${sn}`, solo = Q.X.lentCoach || !qtMine(T)", "name = `${qt('tab')} · ${sn} · ${qtGearNames[mode]}`, solo = mode !== 'own' || !qtMine(T)")
    sub('const lng = () => `<button type="button" class="btn ghost" id="qtLong"', 'const lng = () => mode !== "own" ? "" : `<button type="button" class="btn ghost" id="qtLong"')
    sub("if (!(o && o.long) && ((o && o.start) || !(store.get('btLong', false) && homeTeam() && !validate().length))) return qtDlg", "if (!(o && o.long)) return qtDlg")
    sub('${team(r.T)}${jpBox()}', '${team(r.T)}${qtGearDetails(r.T, mode)}${jpBox()}')
    sub("${btn('qtMore',", """${mode === 'own' ? '<button type="button" class="btn ghost" id="qtApply">'+(HFH.LANG==='de'?'Für Client kopieren':'Copy for client')+'</button>' : ''}${btn('qtMore',""")
    sub("    on('#qtNr', e =>", """    on('#qtApply', async e => {
      if (!found || mode!=='own') return;
      const b=e.currentTarget, de=HFH.LANG==='de';
      try {
        await navigator.clipboard.writeText(qtTransfer(found.T));
        b.textContent=de?'Kopiert · Team Coach → Hub-Import':'Copied · Team Coach → Hub import';
      } catch (_) { b.textContent=de?'Kopieren fehlgeschlagen':'Copy failed'; }
    });
    on('#qtNr', e =>""")
    sub("U.subs = U.subs.filter(x => !it(x)); U.bench = U.bench.map(p => p && p.id === +s.in ? null : p);", "U.subs = U.subs.filter(x => !it(x));")
    sub("  const [a, b] = r.map(x => aiMean(x.scores)), sum = Object.entries(r[0].per)", """  // Keep the bench, equipment and seeds unchanged. Remove only redundant independent swaps.
  let winner = Q.best.T;
  for (let i=(winner.subs||[]).length-1; i>=0; --i) {
    const move=winner.subs[i];
    if (winner.subs.some((s,j)=>j!==i && (+s.out===+move.in || +s.in===+move.out))) continue;
    const trial=clone(winner);
    trial.subs.splice(i,1);
    const check=await spRun([{team:simTeamOf(trial),from:9000,to:9000+N,per:true}], Q.cc, ()=>{}, ()=>Q.stop);
    if (!check) throw QT_STOP;
    const scores=check[0].scores;
    if (scores.length===N && scores.every((v,k)=>v===r[0].scores[k])) {
      winner=trial;
      r[0]=check[0];
    }
  }
  const [a, b] = r.map(x => aiMean(x.scores)), sum = Object.entries(r[0].per)""")
    sub("return {T: Q.best.T, a, b, n: N,", "return {T: winner, a, b, n: N,")
    return s
