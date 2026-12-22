// Read-only lineup planner. Use the same seeds for every alternative in a comparison.
(() => {
  const T = (a,b) => (HFH.LANG || document.documentElement.lang).startsWith('de') ? a : b;
  const esc = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const files = new Map();
  function load(url, frame=false) {
    if (!files.has(url)) files.set(url, new Promise((ok,fail) => {
      const el = document.createElement(frame ? 'iframe' : 'script');
      el.hidden = true;
      el.onload = () => frame && !el.contentWindow.teamGearMatch ? fail(Error('Peak')) : ok(el);
      el.onerror = fail;
      el.src = url;
      document.body.append(el);
    }).catch(e => { files.delete(url); throw e; }));
    return files.get(url);
  }
  function guide(p, peak) {
    if (peak) {
      const g = PEAK_POT.chars[p.id];
      return g && {...g,two:g.b2};
    }
    const c = POTP.chars.find(c => +c.id === +p.id), b = c?.b || {};
    const g = (p.R < 2 && b.r0) || (p.R < 4 && b.r2) || b.r4;
    return g ? {...c,...g} : HFH.POT_GUIDE.chars[p.id];
  }
  function targets(A,g) {
    const top = [...g.subs].sort((a,b)=>b[1]-a[1]).slice(0,4);
    const rolls = Object.fromEntries(top.map(([k],i)=>[k,i ? 6 : 30]));
    const group = HFH.POT_GUIDE.groups[g.two] || [];
    return [...new Set([g.s4,...(g.f4||[]).map(x=>x[0])])].slice(0,3).map(set4=>{
      const set2 = group.find(x=>x!==set4) || set4;
      const slots = A.potSlotsFromPreset({...g,set4,set2,lvl:12,rolls});
      const {sets,buff} = A.potCalc(slots);
      return {slots,sets,set4,set2,buff};
    });
  }
  function actual(A,p,g,pool) {
    const builds = g ? A.aiBuilds(p.id,pool,g).map(x=>x.pieces) : [];
    const weights = Object.fromEntries((g?.subs || []).filter(x=>x[1]>0));
    const best = new Map();
    for (const piece of pool) {
      const v = g ? A.aiPieceVal(g,weights,piece) : piece.lv;
      if (!best.has(piece.slot) || best.get(piece.slot).v < v) best.set(piece.slot,{v,piece});
    }
    builds.push([...best.values()].map(x=>x.piece));
    const worn = pool.filter(x=>+x.char===+p.id);
    if (worn.length) builds.unshift(HFH.POT_SLOTS.map(k=>worn.find(x=>x.slot===k)).filter(Boolean));
    const distinct = new Map(builds.map(items=>[JSON.stringify(items.map(x=>x.uid).sort()),items]));
    return [...distinct.values()].map(pieces=>({...A.aiPotOf(pieces),used:pieces.map(x=>x.uid)}));
  }
  function memories(A,p,peak,own,stock) {
    const m = (peak ? POT_MEM.p : POT_MEM.c)[p.id];
    const byId = A.D().memById;
    const ids = [...(m?.t5 || []),...(m?.t1 || [])].map(x=>+x[0]);
    if (own) {
      if (p.memory) ids.unshift(+p.memory.id);
      for (const id of stock.keys()) if (byId[id]?.pos===A.ch(p.id).pos) ids.push(id);
    }
    return [...new Set(ids)].filter(id=>byId[id] && (!own || stock.get(id)?.count && byId[id].pos===A.ch(p.id).pos))
      .slice(0,4).map(id=>({id,lv:own ? stock.get(id).lv : 5}));
  }
  // Reserve scarce slots across the lineup before testing alternatives for individual players.
  function allocate(A,players,pool,guides) {
    const assigned = players.map(()=>[]), taken = new Set();
    for (const slot of HFH.POT_SLOTS) {
      const pieces = pool.filter(x=>x.slot===slot);
      const edges = [];
      guides.forEach((g,i)=>{
        const weights = Object.fromEntries((g?.subs||[]).filter(x=>x[1]>0));
        const scale = Math.max(0.00001,...Object.values(weights));
        for (const x of pieces) {
          const value = g ? A.aiPieceVal(g,weights,x)/scale : 0;
          const bonus = g && (g.s4===x.set || HFH.POT_GUIDE.groups[g.two]?.includes(x.set)) ? 5 : 0;
          edges.push({x,i,v:value+bonus+(+x.char===+players[i].id?1:0)});
        }
      });
      const filled = new Set();
      for (const {x,i} of edges.sort((a,b)=>b.v-a.v)) {
        if (filled.has(i) || taken.has(x.uid)) continue;
        assigned[i].push(x);
        filled.add(i);
        taken.add(x.uid);
      }
    }
    return {assigned,free:pool.filter(x=>!taken.has(x.uid))};
  }
  async function solve(A,source,peak,progress) {
    const team = A.clone(source), cc = A.clone(A.S.cc);
    const pool = [...new Map(A.rcPieces().map(x=>[x.uid,x])).values()];
    const stock = new Map([...A.aiOwnMems()].map(([id,lv])=>[id,{lv,count:A.memCopies(id)}]));
    A.teamMembers(team).forEach(p=>A.fixRes(p));
    const [, ,frame] = await Promise.all([load(peak?'/peak/peak-pot-data.js':'/pot/data.js'),
      load('/pot/mem-data.js'),peak && load('/peak/?teamgear',true)]);
    const baseline = A.clone(A.simTeamOf(team));
    let last = performance.now();
    async function score(t,n,offset=0) {
      let sum = 0;
      for (let i=0;i<n;i++) {
        if (performance.now()-last>45) {
          await new Promise(resolve=>setTimeout(resolve,0));
          progress();
          last = performance.now();
        }
        const seed = 1000+(i+offset)*7919;
        sum += peak ? frame.contentWindow.teamGearMatch(A.clone(t),i,seed)
          : new HFH.Sim(A.D(),A.clone(t),cc,seed,{}).run().score;
      }
      if (!Number.isFinite(sum)) throw Error('score');
      return sum/n;
    }
    const results = [];
    for (const own of [true,false]) {
      if (own && !stock.size && !pool.length) { results.push(null); continue; }
      const t = A.clone(baseline), players = A.teamMembers(t);
      const guides = players.map(p=>guide(p,peak));
      let {assigned,free} = own ? allocate(A,players,pool,guides) : {};
      const ideals = guides.map(g=>!own && g ? targets(A,g) : []);
      players.forEach((p,i)=>{
        p.pot = own ? A.aiPotOf(assigned[i]) : ideals[i][0] || null;
        p.memory = memories(A,p,peak,own,stock)[0] || null;
        if (own && p.memory) stock.get(p.memory.id).count--;
      });
      for (const [i,p] of players.entries()) {
        progress((own ? T('Inventar','Inventory') : T('Wunschset','Ideal'))+' · '+(i+1)+' / '+players.length);
        if (own && p.memory) stock.get(p.memory.id).count++;
        if (own) free = free.concat(assigned[i]);
        const pots = own ? actual(A,p,guides[i],free) : ideals[i];
        if (own && !pots.some(x=>x.used.length===assigned[i].length && assigned[i].every(y=>x.used.includes(y.uid))))
          pots.unshift({...p.pot,used:assigned[i].map(x=>x.uid)});
        const mems = memories(A,p,peak,own,stock);
        // Keep every skill, resonance level, coach and substitution in the simulated lineup.
        async function choose(key,options) {
          let best = -Infinity, choice = null;
          for (const x of options) {
            p[key] = x;
            const value = options.length===1 ? 0 : await score(t,6);
            if (value>best) { best=value; choice=x; }
          }
          p[key] = choice;
        }
        p.memory = mems[0] || null;
        await choose('pot',pots);
        await choose('memory',mems);
        if (own) {
          const used = new Set(p.pot.used);
          free = free.filter(x=>!used.has(x.uid));
          if (p.memory) stock.get(p.memory.id).count--;
        }
      }
      // Verify the complete build with fresh seeds, separate from the candidate search.
      results.push({players,value:await score(t,30,100)});
    }
    return {results,base:await score(baseline,30,100)};
  }
  function mount(el) {
    if (!el) return;
    const A = HFH.ccApi(), S = A.S;
    el.innerHTML = '<h3>'+T('Teamvergleich','Lineup comparison')+'</h3><div class="tg-row"><select aria-label="Lineup">'+
      S.teams.map((x,i)=>'<option value="'+i+'" '+(i===S.cur?'selected':'')+'>'+(i+1)+' · '+esc(x.name)+'</option>').join('')+
      '</select><button class="chip on" aria-pressed="true">CC</button><button class="chip" aria-pressed="false">Peak</button></div>'+
      '<p></p><button class="btn primary">'+T('Potentials & Memories berechnen','Find potentials & memories')+'</button> <small role="status"></small><div class="tg-out"></div>';
    const [cc,pk,go] = el.querySelectorAll('button'), select = el.querySelector('select');
    const status = el.querySelector('small'), out = el.querySelector('.tg-out');
    let peak=false, version=0;
    const current = ()=> +select.value===S.cur ? S.team : S.teams[+select.value].team;
    function reset() {
      version++;
      const team = current(), full = Object.values(team.slots).filter(Boolean).length===6;
      el.querySelector('p').textContent = full ? A.teamMembers(team).map(p=>HFH.shortName(A.ch(p.id).name)).join(' · ')
        : T('Besetze zuerst alle sechs Feldpositionen.','Fill all six court positions first.');
      go.disabled = !full;
      out.replaceChildren();
      status.textContent='';
      for (const b of [pk,cc]) {
        const on = (b===pk)===peak;
        b.classList.toggle('on',on);
        b.setAttribute('aria-pressed',String(on));
      }
    }
    select.onchange=reset;
    cc.onclick=()=>{ peak=false; reset(); };
    pk.onclick=()=>{ peak=true; reset(); };
    reset();
    go.onclick=async()=>{
      const v=++version;
      const progress=s=>{
        if (v!==version || !el.isConnected) throw Error('cancelled');
        if (s) status.textContent=s;
      };
      go.disabled=true;
      out.replaceChildren();
      try {
        progress(T('Lädt …','Loading …'));
        const {results,base}=await solve(A,current(),peak,progress);
        progress();
        const fmt=x=>x.toLocaleString(undefined,{maximumFractionDigits:2});
        const card=p=>{
          const m=p.memory, slots=p.pot?.slots || [];
          const pieces=slots.map((s,i)=>s ? '<div>'+HFH.POT_SLOTS[i]+' · '+esc(s.set)+' +'+Number(s.lv)+' · '+
            esc(s.main || (i===0?HFH.setStat(s.set):HFH.POT_FIXED[HFH.POT_SLOTS[i]]))+
            '<br>'+esc(Object.entries(s.subs||{}).map(([k,v])=>k+' ×'+v).join(', '))+'</div>' : '').join('');
          return '<details><summary>'+esc(A.ch(p.id).name)+' · R'+Number(p.R||0)+' · S1–4 '+esc(Object.values(p.skill).join('/'))+
            '<br><b>'+(m?esc(A.D().memById[m.id].name)+' T'+m.lv:'—')+'</b><br>'+
            esc([...new Set(slots.filter(Boolean).map(s=>s.set))].map(k=>[k,slots.filter(s=>s?.set===k).length])
              .filter(([,n])=>n>=2).map(([k,n])=>n+'× '+k).join(' + ') || (pieces?T('Einzelteile','Pieces'):'—'))+'</summary>'+pieces+'</details>';
        };
        out.innerHTML='<p>'+ (peak ? T('Peak · Punktedifferenz gegen drei Meta-Teams','Peak · point margin against three meta teams') :
          T('CC · Score gegen den gewählten Gegner','CC · score against selected opponent'))+' · '+T('Aktuell ','Current ')+fmt(base)+'</p>'+
          '<div class="tg-grid">'+results.map((r,i)=>'<section><h4>'+(i?T('Wunschset','Ideal target'):T('Dein Inventar','Your inventory'))+'</h4>'+
          (r?'<strong>'+fmt(r.value)+' ('+(r.value>base?'+':'')+fmt(r.value-base)+')</strong>'+(r.value<base?'<p>'+T('Aktuelle Ausrüstung war im Vergleich stärker.','Current equipment performed better.')+'</p>':'')+r.players.map(card).join(''):
          T('Importiere dein Inventar im Team Coach.','Import inventory in Team Coach.'))+'</section>').join('')+'</div>'+
          '<p>'+T('Schätzung aus 30 Spielen je Variante. Die Suche prüft Kandidaten pro Spieler in Aufstellungsreihenfolge. Auch angelegte Teile können wechseln. Fehlende Daten erscheinen als —. Deine Aufstellung bleibt unverändert.',
          'Estimate from 30 games per build. Candidates are tested in lineup order. Equipped pieces may move. Missing data appears as —. Your lineup stays unchanged.')+'</p>';
        status.textContent='';
      } catch(e) {
        if (v===version && el.isConnected) {
          status.textContent=T('Berechnung fehlgeschlagen. Bitte erneut versuchen.','Calculation failed. Please retry.');
          console.warn('Team gear',e);
        }
      } finally { if (v===version) go.disabled=false; }
    };
  }
  window.HFHTeamGear={mount,solve};
})();
