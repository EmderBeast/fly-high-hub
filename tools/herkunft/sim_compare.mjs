// Verified effects (captures, checked by verify_tests.py / verify_status.py of the private server repo) against what the CC simulator
// does with the same line-ups: same source, stat and value, then how long it lasts and how often it stacks. An effect that cannot be
// paired automatically stays "not compared", it never counts as a match. sim-review.json holds the hand check of every difference.
//   node tools/herkunft/sim_compare.mjs gl=sum-gl.json jp=sum-jp.json   -> wiki/lib/herkunft-checks.js
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'), RUNS=2;
function load(file){ const h=fs.readFileSync(file,'utf8'), a=h.indexOf('// ---- engine.js'), z=h.indexOf('// ---- art.js');
  const m=h.match(/<script type="application\/json" id="hfh-data">([\s\S]*?)<\/script>/); globalThis.self=globalThis; globalThis.window=globalThis; globalThis.HFH={}; (0,eval)(h.slice(a,z)); return HFH.loadData(JSON.parse(m[1])); }
const D=load(ROOT+'/cc/index.html'), REVIEW=JSON.parse(fs.readFileSync(ROOT+'/tools/herkunft/sim-review.json','utf8'));
const scan=fs.readFileSync(ROOT+'/client/tests/scan.cjs','utf8'); const MEM=JSON.parse(scan.match(/const MEMORY = (\{.*?\});/)[1]);
const STAT={0:'Quick',1:'Power',2:'Set',3:'Block',4:'Receive',5:'Serve',6:'Save',9:'Awareness',10:'Strength',11:'AtkTech',12:'Reflex',13:'Spirit',14:'DefTech'};
const GROUPS={Basic:[0,1,2,3,4,5,6],BlockPowerQuick:[0,1,3],PowerQuick:[0,1],BlockQuick:[0,3],BlockPowerQuick2:[1,3],PowerBlock:[1,3]};
const inv=Object.fromEntries(Object.entries(STAT).map(([k,v])=>[v,+k])); const SEC=new Set([9,10,11,12,13,14]);
const ids=s=>(Array.isArray(s)?s:[s]).flatMap(x=>GROUPS[x]||(x in inv?[inv[x]]:[]));
for(const id of Object.keys(HFH.BONDS)){const f=HFH.BONDS[id]; HFH.BONDS[id]=function(w,...a){ if(w.curSrc&&w.curSrc.kind==='bond') w.curSrc.bid=+id; return f.call(this,w,...a); };}
const rec=new Map();
const srcKey=s=>!s?null:s.kind==='mem'&&s.p&&s.p.memory?'m'+s.p.memory.id:s.kind==='bond'?'b'+s.bid:s.p&&(s.kind==='kit'||!s.kind)?'c'+s.p.id:null;
const note=(sim,src,key,stat,val,mode,o)=>{ const k=srcKey(src); if(!k||typeof val!=='number'||!val) return; const st=stat==='PB'?['PB']:[...new Set(ids(stat))].sort((a,b)=>a-b); if(!st.length) return;
  const slot=src.kind==='kit'&&src.p&&src.p._lastSlot&&key!=='bonus'&&key!=='aura'&&key!=='skill'?src.p._lastSlot:'';
  const id=[k,key.replace(/:.*/,''),st.join(','),val.toFixed(3),mode,o.max||1,JSON.stringify(o.dur||0),!!o.own,slot].join('|'); let r=rec.get(id); if(!r) rec.set(id,r={k,key,st:st.join(','),val:+val.toFixed(3),mode,max:o.max||1,dur:o.dur||null,own:!!o.own,slot,n:0}); r.n++; };
const P=HFH.Sim.prototype, ab=P.addBuff, au=P.aura; let deep=0;
P.addBuff=function(p,key,stat,val,o){ o=o||{}; note(this,o.from||this.curSrc,String(key),stat,val,o.mode||'pct',o); return ab.call(this,p,key,stat,val,o); };
P.aura=function(d){ const r=au.call(this,d); const v=d.val; if(typeof v==='function') d.val=(...a)=>{const x=v.apply(d,a); note(this,d.from,'aura',d.stat,x,d.mode||'pct',{dur:null}); return x;}; else note(this,d.from,'aura',d.stat,v,d.mode||'pct',{dur:null}); return r; };
const ea=P.explainAct; P.explainAct=function(a,p,...z){ for(const L of [a.bonus,a.critBonus]) if(L) L.forEach((b,i)=>{ if(b&&typeof b.pct==='number') note(this,L._src?L._src[i]:null,'bonus','PB',b.pct,'pct',{dur:{touch:1}}); });
  if(a.skill||a.sk||a.pct) note(this,{kind:'kit',p},'skill','PB',(a.pct||100)-100,'pct',{dur:{touch:1}}); return ea.call(this,a,p,...z); };
const cfg=c=>{ if(!c||!D.charById[c[0]%50000]) return null; const L=c[2]; const x={id:c[0]%50000,lv:80,stars:6,R:[4,6,8,10,12].filter(n=>c[1]>=n).length,skill:{S1:L[0]||1,S2:L[1]||1,S3:L[2]||1,S4:L[3]||1}}; if(MEM[c[3]]) x.memory={id:+MEM[c[3]],lv:Math.max(1,Math.min(5,c[4]||1)),level:80}; return x; };
function compare(S){ rec.clear(); let runs=0,errs=0,ex='';
for(const t of S.teams){ const C=t.cards.map(cfg); if(C.slice(0,6).some(x=>!x)) continue; const slots={}; for(let i=0;i<6;i++) slots[i+1]=C[i]; const star={}; for(const b of t.bonds) star[String(b).slice(0,4)]=Math.max(1,+String(b).slice(4)||5);
  for(let r=0;r<+RUNS;r++){ try{ new HFH.Sim(D,{slots,libero:C[6]||undefined,bench:C.slice(7).filter(Boolean),liberoFor:'MB',coach:{id:1,lv:3},bondStars:star},{},77+r,{explain:true,slotTrack:true}).run(); runs++; }catch(e){ errs++; ex=ex||String(e.stack).slice(0,300); } } }
const R=[...rec.values()], by={}; for(const r of R) (by[r.k]=by[r.k]||[]).push(r);
const durT=t=>t.time===2||t.time===1||!t.time?'match':t.time===3?`turn${t.tv}`:t.time===6?`nc${t.tv}`:`t${t.time}:${t.tv}`;
const durS=d=>!d?'match':Object.entries(d).map(([a,b])=>a+b).join('+');
const eqv=(a,b)=>a===b||/^nc[12]$/.test(a)&&b==='touch1'||a==='turn1'&&b==='match';
const res={}; const tot={ok:0,diff:0,open:0};
for(const [k,x] of Object.entries(S.keys)){ const src=k.split(':')[0], L=by[src]||[]; const q={ok:[],diff:[],open:[]}; const part=k.split(':')[1]||''; const LL=L.filter(r=>!r.slot||r.slot===part);
  for(const t of x.rows){ if(t.val==null||t.st.some(s=>!(s in STAT))){ q.open.push({b:t.b,why:'value depends on something else'}); continue; }
    const st=t.st.slice().sort((a,b)=>a-b).join(','), sec=t.st.every(s=>SEC.has(s)); const pct=t.type===6||t.mt===2||sec; const val=pct?t.val*100:t.val;
    let c;
    if(t.type===6){ c=LL.filter(r=>r.st==='PB'&&Math.abs(r.val-val)<.02);
      if(!c.length&&src[0]==='c'){ const sk=D.charById[+src.slice(1)]?.skills[k.split(':')[1]]; const nums=new Set((sk?.params||[]).flatMap(p=>String(p).split('/').map(Number))); if(nums.has(+(100+val).toFixed(2))&&t.ov!==1){ q.ok.push({b:t.b,how:'power'}); continue; } } }
    else c=LL.filter(r=>r.mode===(pct?'pct':'flat')&&Math.abs(r.val-val)<.02&&t.st.every(s=>r.st.split(',').includes(String(s))));
    if(!c.length){ q.open.push({b:t.b,st,val,type:t.type,dur:durT(t)}); continue; }
    const chk=r=>{const is=[]; const many=['bonus','aura'].includes(r.key)&&L.some(y=>y.st===r.st&&y.val>r.val+.01&&Math.abs(y.val/r.val-Math.round(y.val/r.val))<.001); if((t.lim||1)!==r.max&&!many&&!(t.lim>=99&&r.max>=99)&&!(r.key==='aura')) is.push(`stacks ${r.max} in the sim, ${t.lim} in the match data`); if(t.type!==6&&!eqv(durT(t),durS(r.dur))) is.push(`lasts ${durS(r.dur)} in the sim, ${durT(t)} in the match data`); return is;};
    const best=c.map(r=>[r,chk(r)]).sort((a,b)=>a[1].length-b[1].length)[0];
    const same=(REVIEW.same[k]||[]).includes(t.b), skip=(REVIEW.unpaired[k]||[]).includes(t.b);
    if(skip){ q.open.push({b:t.b,why:'paired wrongly'}); continue; }
    (best[1].length&&!same?q.diff:q.ok).push({b:t.b,st,val,sim:best[0].key,iss:best[1]}); }
  res[k]=q; tot.ok+=q.ok.length; tot.diff+=q.diff.length; tot.open+=q.open.length; }
return {res,runs,errs,ex}; }
// status per test: d = verified, simulator differs; m = verified, simulator the same; v = verified, not (fully) compared; s = seen, not verified yet
// rel: cards, bonds and memories that are not on Global yet (date) or have no date there (0); the page leaves them out of the Global count
const rel={}; for(const i of JSON.parse(fs.readFileSync(ROOT+'/client/tests/list.json','utf8')).items) if(i.g!=='') rel[i.k.split(':')[0]]=i.g||0;
const out={v:'',sim:HFH.VERSION,d:REVIEW.differs,rel}; let bad=0;
for(const arg of process.argv.slice(2)){ const [srv,file]=arg.split('='), S=JSON.parse(fs.readFileSync(file,'utf8')), {res,runs,errs,ex}=compare(S), K=out[srv]={n:S.matches,k:{}}, cnt={};
  for(const [k,x] of Object.entries(S.keys)){ const q=res[k], full=x.yes>0&&x.seen>=x.parts, dif=REVIEW.differs[k];
    for(const y of q.diff) if(!dif){ bad++; console.log('NOT REVIEWED',srv,k,y.b,y.sim,y.iss.join('; ')); }
    const c=!full?'s':dif?'d':q.ok.length&&!q.open.length&&!q.diff.length?'m':'v'; cnt[c]=(cnt[c]||0)+1;
    K.k[k]=[c,x.yes,x.last,Math.min(x.seen,x.parts),x.parts,q.ok.length,q.ok.length+q.open.length+q.diff.length]; if(x.last>out.v) out.v=x.last; }
  console.log(srv,'matches',S.matches,'simulations',runs,'errors',errs,ex,JSON.stringify(cnt)); if(errs) bad++; }
if(process.env.JSON_OUT) fs.writeFileSync(process.env.JSON_OUT,JSON.stringify(out)); else fs.writeFileSync(ROOT+'/wiki/lib/herkunft-checks.js','/* Checked captures per test: written by tools/herkunft/sim_compare.mjs, do not edit by hand */\nwindow.HFH_CHK='+JSON.stringify(out)+';\n');
process.exit(bad?1:0);
