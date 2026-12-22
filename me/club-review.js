// Club-only CC summary. Load only on demand and discard it when the dialog closes.
(() => {
  let active, catalog;
  function lookup() {
    if (!catalog) catalog = Promise.all([
      fetch('/scan/data/capmap.json').then(r=>r.json()),
      window.POT_MEM || new Promise((ok,fail)=>{
        const script=document.createElement('script');
        script.onload=()=>ok(window.POT_MEM);
        script.onerror=fail;
        script.src='/pot/mem-data.js';
        document.head.append(script);
      })
    ]).catch(()=>{catalog=null;return [{},null];});
    return catalog;
  }
  window.clubReview = async ({ref,account,region,week,player,T,name,esc,mine,refresh})=>{
    active?.close();
    const dialog=document.createElement('dialog');
    active=dialog;
    dialog.className='club-review';
    dialog.setAttribute('aria-labelledby','cr-title');
    dialog.innerHTML='<header><b id="cr-title"></b><button type="button" class="btn sm" data-close>'+T('Schließen','Close')+'</button></header><p class="small club-open">'+T('Sichtbar für alle, die diese Club-Nummer für die Woche angeben. Der Hub prüft die Mitgliedschaft im Club nicht.','Visible to everyone who enters this club number for the week. The Hub does not check club membership.')+'</p><article>…</article>';
    dialog.querySelector('b').textContent=player+' · CC · '+week;
    const main=dialog.querySelector('article');
    const card=id=>id ? esc(name(id)) : '—';
    const fmt=n=>n==null?'—':n.toLocaleString(T('de-DE','en-US'));
    let timer;
    dialog.onclose=()=>{clearInterval(timer); dialog.remove(); if(active===dialog)active=null;};
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    document.body.append(dialog);
    dialog.showModal();
    const url='/api/client/board?'+new URLSearchParams({kind:'cc',region,week,scope:'club',review:ref});
    const headers={'X-HFH-Account':account};
    try {
      const r=await fetch(url,{headers,cache:'no-store'});
      if (!r.ok) throw Error();
      const {value,tactics:t,replay,subs}=await r.json();
      const [map,mem]=t?await lookup():[{},null];
      if (!dialog.open) return;
      const swaps = list=>list.map(([n,a,b])=>'<li>'+T('Nach Ballwechsel ','After rally ')+n+' · '+card(a)+' → '+card(b)+'</li>').join('');
      let html='<div class="cr-value">'+fmt(value)+' CC</div>';
      if (t) {
        const [coach,level]=t.coach;
        const stats=['Quick','Power','Set','Block','Receive','Serve','Save',null,null,'Awareness','Strength','AtkTech','Reflex','Spirit','DefTech'];
        const stat=k=>{
          const index=map.attr?.[k]?.[1];
          return (stats[index%200] || '#'+k)+(index>=9?'%':'');
        };
        html+='<h3>'+T('Startaufstellung','Starting lineup')+'</h3><div class="cr-court">'+
          [4,3,2,5,6,1].map(n=>'<div><small>P'+n+'</small> '+card(t.court[n-1])+'</div>').join('')+'</div>'+
          '<p>Libero · '+card(t.libero)+(t.libero?' ('+esc(t.role)+')':'')+'<br>'+T('Bank','Bench')+' · '+(t.bench.map(card).join(', ')||'—')+
          '<br>Coach · '+(coach?esc(map.coach?.[coach]?.[0] || '#'+coach)+(level?' Lv. '+level:''):'—')+'</p>'+
          '<details><summary>'+T('Skills, Memories und Potentials','Skills, memories and potentials')+'</summary>'+
          t.gear.map(([id,lv,m,ml,pots,skills])=>{
            const memory=mem?.m?.[map.mem?.[m]];
            return '<section><b>'+card(id)+' · Lv. '+(lv||'—')+'</b><br>S1–4 · '+(skills.some(Boolean)?skills.join(' / '):T('Nicht aufgezeichnet','Not recorded'))+
              '<br>Memory · '+(m?esc(memory?memory[0]+' ('+memory[1]+')':'#'+m)+(ml?' Lv. '+ml:''):'—')+
              '<br>Potentials · '+(pots===null?T('Nicht aufgezeichnet','Not recorded'):pots.map(([conf,l,main,rolls=[]])=>{
                const spec=map.spec?.[conf];
                return (spec?['I','II','III','IV','V','VI'][spec[1]]+' '+esc(spec[0]):'#'+conf)+' +'+l+
                  (main?' · '+stat(main):'')+(rolls.length?' ('+rolls.map(([k,n])=>stat(k)+' ×'+(n+1)).join(', ')+')':'');
              }).join('<br>')||'—')+'</section>';
          }).join('')+'</details>';
      }
      html+='<h3>'+T('Wechsel','Substitutions')+'</h3><ul>'+(swaps(subs)||'<li>—</li>')+'</ul>';
      if (replay) html+='<h3>'+T('Replay der Ballwechsel','Rally replay')+'</h3><div class="cr-controls">'+
        '<button class="btn sm" data-back>−1</button><button class="btn sm" data-play></button><button class="btn sm" data-next>+1</button>'+
        '<input type="range" min="0" max="'+(replay.length-1)+'" value="0" aria-label="'+T('Ballwechsel','Rally')+'"></div><section data-rally></section>';
      if (mine) html+='<button type="button" class="btn sm" data-hide>'+T('Freigabe zurückziehen','Stop sharing')+'</button>';
      main.innerHTML=html;
      if (mine) main.querySelector('[data-hide]').onclick=async e=>{
        const button=e.currentTarget;
        button.disabled=true;
        try {
          const res=await fetch(url,{method:'DELETE',headers});
          if(!res.ok) throw Error();
          dialog.close(); refresh();
        } catch { button.disabled=false; button.textContent=T('Erneut versuchen','Retry'); }
      };
      if (!replay) return;
      const slider=main.querySelector('input'), back=main.querySelector('[data-back]'), next=main.querySelector('[data-next]'), play=main.querySelector('[data-play]');
      const stop=()=>{clearInterval(timer);timer=null;play.textContent=T('Abspielen','Play');};
      function render(i) {
        slider.value=i;
        back.disabled=i===0; next.disabled=i===replay.length-1;
        if(next.disabled)stop();
        const [n,us,points,server,spikes,blocks,awake,events=[]]=replay[i];
        const action=['',T('Aufschlag','Serve'),T('Annahme','Receive'),T('Rettung','Save'),
          T('Zuspiel','Set'),T('Angriff','Spike'),'Block',T('Abwehr','Dig'),T('Abwehr','Dig')];
        const flow=events.length?'<ol>'+events.map(([id,kind,ult,crit])=>'<li>'+action[kind]+' · '+
          (id?card(id):T('Gegner','Opponent'))+(ult?' · Ult':'')+(crit?' · Crit':'')+'</li>').join('')+'</ol>':'';
        const change=swaps(subs.filter(s=>s[0]===n));
        main.querySelector('[data-rally]').innerHTML='<b>'+T('Ballwechsel ','Rally ')+n+' · '+(us===null?'—':us?T('Gewonnen','Won'):T('Verloren','Lost'))+
          '</b> · '+fmt(points)+' CC'+(awake?' · '+T('Erwachen','Awakening'):'')+
          '<br>'+T('Aufschlag','Serve')+' · '+card(server)+'<br>'+T('Angriff','Spike')+' · '+(spikes.map(card).join(' → ')||'—')+
          '<br>Block · '+(blocks.map(card).join(' → ')||'—')+flow+(change?'<ul>'+change+'</ul>':'');
      }
      slider.oninput=()=>render(+slider.value);
      back.onclick=()=>render(+slider.value-1);
      next.onclick=()=>render(+slider.value+1);
      play.disabled=replay.length===1;
      play.onclick=()=>{
        if(timer)return stop();
        if(next.disabled)render(0);
        play.textContent='Pause';
        timer=setInterval(()=>render(+slider.value+1),2200);
      };
      stop(); render(0);
    } catch { main.textContent=T('Diese Freigabe ist nicht mehr verfügbar.','This shared review is no longer available.'); }
  };
})();
