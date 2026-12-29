// Equipment scope for one inventory search. Never mutate a saved card or a shared seed.
const qtGearNames = HFH.LANG === 'de' ? {
  own: 'Mein Inventar', avg: 'Durchschnitt', perfect: 'Perfekt'
} : {own: 'My inventory', avg: 'Average', perfect: 'Perfect'};
const qtGearHelp = HFH.LANG === 'de' ? {
  own: 'Eigene Coaches, Memories und Potentials. Freie und getragene Teile werden für dieses Team neu verteilt. Fehlende Teile bleiben leer.',
  avg: 'Deine Karten mit durchschnittlichen Coach-Passiven und Potential-Nebenwerten. Memories wie im Inventar.',
  perfect: 'Deine Karten mit idealem Coach, Guide-Potentials und passender Memory auf Stufe V.'
} : {
  own: 'Your coaches, memories and potentials. Equipped and spare pieces are reassigned for this team. Missing slots stay empty.',
  avg: 'Your cards with average coach passives and potential substats. Memories come from your inventory.',
  perfect: 'Your cards with ideal coach stats, guide potentials and matching tier V memories.'
};
function qtGear(mode, made, current) {
  const pool = mode === 'own' ? [...new Map(aiPiecesRC().filter(p => p.uid && p.set).map(p => [p.uid, p])).values()] : [];
  const mems = aiOwnMems(), builds = new Map(), singles = new Map();
  for (const p of current.values()) {
    const m = p.memory;
    if (m && m.id && !mems.has(+m.id)) mems.set(+m.id, +m.lv || 1);
  }
  function pieces(id, used) {
    if (!pool.length) return [];
    if (!builds.has(id)) builds.set(id, aiBuilds(id, pool));
    const fit = builds.get(id).find(b => b.pieces.length === 6 && b.pieces.every(p => p && !used.has(p.uid)));
    if (fit) return fit.pieces;
    if (!singles.has(id)) {
      const bySlot = new Map(HFH.POT_SLOTS.map(s => [s, []]));
      for (const p of pool) if (bySlot.has(p.slot)) bySlot.get(p.slot).push({p, score: rcScoreVal(id, p)});
      singles.set(id, [...bySlot.values()].map(l => l.sort((a,b) => b.score-a.score).map(x => x.p)));
    }
    return singles.get(id).map(list => list.find(p => !used.has(p.uid))).filter(Boolean);
  }
  return T => {
    const used = new Set(), copies = new Map(), on = new Set(impPlaying(T));
    const rank = p => p.id === +T.attackRest ? 2 : on.has(p.id) ? 1 : 0;
    const players = teamMembers(T).slice().sort((a,b) => rank(b)-rank(a));
    for (const p of players) {
      const orig = made.get(p.id);
      if (mode === 'own') {
        const chosen = pieces(p.id, used);
        chosen.forEach(q => used.add(q.uid));
        p.pot = aiPotOf(chosen);
      }
      if (mode === 'perfect') continue;
      const eq = orig.memory, id = [eq && eq.id, ownMemId(p.id), ownMemOf(p.id)].find(m =>
        m && mems.has(+m) && (copies.get(+m) || 0) < memCopies(+m));
      p.memory = id ? Object.assign(eq && +eq.id === +id ? clone(eq) : {}, {id:+id, lv:mems.get(+id)}) : null;
      if (id) copies.set(+id, (copies.get(+id) || 0)+1);
    }
  };
}

function qtTransfer(T) {
  const pool = new Map(aiPiecesRC().map(p=>[p.uid,p]));
  const card = p => ({
    id:+p.id,
    pieces:(p.pot?.slots || []).filter(x=>x && x.set).map(x=>{
      const {slot,set,lv,main,rolls} = pool.get(x.uid);
      return {slot,set,lv,main,rolls:rolls||{}};
    }),
    memory:p.memory?.id ? {id:+p.memory.id,tier:+p.memory.lv} : null
  });
  const c=T.coach, sl=S.cheer?.slots || [];
  return 'HFH-TEAM-1:'+JSON.stringify({
    court:[1,2,3,4,5,6].map(i=>card(T.slots[i])),
    bench:(T.bench||[]).filter(Boolean).map(card),
    libero:T.libero ? card(T.libero) : null, lf:T.liberoFor||'MB',
    coach:c?.id ? {id:+c.id,level:+c.level,rarity:+c.lv,pas:(c.pas||[]).filter(Boolean).map(({pos,t,v})=>({pos,t,v}))} : null,
    cheers:sl.length===3 && sl.every(Boolean) ? sl.slice() : []
  });
}
function qtGearDetails(T, mode) {
  const de = HFH.LANG === 'de';
  const byId = new Map(mode === 'own' ? aiPiecesRC().map(p => [p.uid,p]) : []);
  const rows = teamMembers(T).map(p => {
    const slots = (p.pot && p.pot.slots) || [], memory = p.memory && D.memById[p.memory.id];
    const pieces = slots.map((piece,i) => {
      if (!piece) return '';
      const q = byId.get(piece.uid), source = q && q.char && ch(q.char);
      const from = !q ? '' : source ? (q.char === p.id ? ' ✓' : ' ← '+HFH.shortName(source.name)) : (de ? ' ← Inventar' : ' ← Inventory');
      return '<li>'+esc(HFH.POT_SLOTS[i]+' · '+piece.set+' +'+piece.lv+from)+'</li>';
    }).join('');
    return '<details><summary>'+esc(HFH.shortName(ch(p.id).name)+' · '+slots.filter(Boolean).length+'/6'+
      (memory ? ' · '+memory.name+' · T'+p.memory.lv : ''))+'</summary><ul>'+pieces+'</ul></details>';
  });
  return '<details id="qtParts" style="padding:10px 0;line-height:1.75"><summary>'+
    (de ? 'Potentials und Memories pro Spieler' : 'Potentials and memories per player')+'</summary>'+rows.join('')+'</details>';
}
