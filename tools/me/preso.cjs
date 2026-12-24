// Peak-Resonanz (Sparplan, 15.12.2026): je Peak-Meta-Team (Top N je Seite/Region) und Spieler die Sieg-/Haltequote mit
// Grund-Skills (alle 1) statt Meta-Build gegen die 5 stärksten Gegner. Peak-Sim wie im Discord-Bot (tools/peak-holen.cjs + peak-meta-li.js),
// Ordner per PW=<sim/peak>. Aufruf: node preso.cjs <defense|attack> <gl|jp> <topN> <spiele> <teil> <teile>; danach reso-merge.cjs.
// Peak-Resonanz: je Meta-Team (Top je Seite/Region) und Feldspieler+Libero: Sieg-/Haltequote mit Skills alle 1 statt Build, gegen Top-5-Gegner
const fs=require('fs'),vm=require('vm'),path=require('path');const W=process.env.PW||'/tmp/sv/ph/sim/peak';
const c={console};c.window=c;c.globalThis=c;c.navigator={};vm.createContext(c);
for(const f of JSON.parse(fs.readFileSync(W+'/files.json')))vm.runInContext(fs.readFileSync(path.join(W,f),'utf8'),c,{filename:f});
const H=c.HFH,M=c.PEAK_META,D=H.loadData(c.HFH_RAW);const clone=o=>JSON.parse(JSON.stringify(o));
const [,,side,region,topN,N,part,parts]=process.argv;const n=+N;
function ranked(side,region){const okA=i=>!M.atk[i].hist&&(region==='jp'||M.atk[i].global),okD=i=>!M.def[i].hist&&(region==='jp'||M.def[i].global);const sc={};
 for(const [a,d,w] of M.res||[]){if(!M.atk[a]||!M.def[d]||!okA(a)||!okD(d))continue;const k=side==='attack'?a:d,v=side==='attack'?w:1-w;(sc[k]=sc[k]||[]).push(v);}
 return Object.entries(sc).map(([i,v])=>[+i,v.reduce((x,y)=>x+y,0)/v.length]).filter(([i])=>region==='jp'?!(side==='attack'?M.atk[i]:M.def[i]).global:(side==='attack'?M.atk[i]:M.def[i]).global).sort((x,y)=>y[1]-x[1]);}
function wr(T,opps,seed){let w=0,k=0;for(const o of opps){const r=side==='attack'?H.pvpSeries(D,T,o,n,M.rules,seed):H.pvpSeries(D,o,T,n,M.rules,seed);w+=side==='attack'?r.wins:r.n-r.wins;k+=r.n;}return w/k;}
const mine=ranked(side,region).slice(0,+topN).filter((x,i)=>i%+parts==+part),other=ranked(side==='attack'?'defense':'attack',region);
const list=side==='attack'?M.atk:M.def,oList=side==='attack'?M.def:M.atk;const opps=other.slice(0,5).map(([i])=>clone(oList[i].team));
const out={};let t0=Date.now();const done=new Set();for(const f of fs.readdirSync('/tmp/sv'))if(f.startsWith('plog_'+side+'_'+region+'_'))for(const l of fs.readFileSync('/tmp/sv/'+f,'utf8').split('\n')){const m=l.match(/^\w+ \w+ (\d+) /);if(m)done.add(+m[1]);}
for(const [i] of mine){if(done.has(i))continue;const T=clone(list[i].team);const base=wr(T,opps,5000);const m={};
 const ps=[...Object.values(T.slots),T.libero,...(T.bench||[])].filter(Boolean);
 for(const p of ps){if(m[p.id]!=null)continue;const ch=D.charById[p.id];if(!ch)continue;const X=clone(T);const sk={};for(const k of ['S1','S2','S3','S4'])if(ch.skills[k])sk[k]=1;
  for(const q of [...Object.values(X.slots),X.libero,...(X.bench||[])])if(q&&q.id===p.id)q.skill=sk;
  m[p.id]=Math.round(1000*(base-wr(X,opps,5000)))/10;}
 const L=list[i];const sig=[1,2,3,4,5,6].map(k=>L.start&&L.start[k]?+L.start[k]:0).join(',')+'|'+(L.li?+L.li:0);out[sig]={i,base:Math.round(base*1000)/10,m};process.stderr.write(side+' '+region+' '+i+' '+((Date.now()-t0)/1000|0)+'s '+JSON.stringify(out[sig])+'\n');}
fs.writeFileSync(`/tmp/sv/pout_${side}_${region}_${part}.json`,JSON.stringify(out));
