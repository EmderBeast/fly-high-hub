// compare lineup specialties of meta teams against the pool's top 5 of the other side (paired seeds)
const {HFH,D,M,CHEER}=require('./harness9.js')();
const wc=t=>Object.assign({},t,{cheer:CHEER}),clone=o=>JSON.parse(JSON.stringify(o));
const [side,idx,opps,N]=[process.argv[2],+process.argv[3],process.argv[4].split(',').map(Number),+(process.argv[5]||200)];
const t0=(side==='a'?M.atk:M.def)[idx].team;
const tags=id=>(D.charById[id].specialty||[]).map(x=>x.toLowerCase());
const cnt=(t,k)=>[...Object.values(t.slots),...(k==='receive'&&t.libero?[t.libero]:[])].filter(p=>tags(p.id).includes(k)).length;
const spec=t=>new HFH.Sim(D,clone(wc(t)),{oppSpecialty:'none'},1).specialty;
for(const k of ['auto','receive','power','quick','block']){ if(k!=='auto'&&cnt(t0,k)<(k==='receive'?5:4))continue;
 const t=clone(t0);t.specialty=k;let w=0,n=0;
 for(const o of opps){const ot=(side==='a'?M.def:M.atk)[o].team;const r=side==='a'?HFH.pvpSeries(D,wc(t),wc(ot),N,M.rules,1000):HFH.pvpSeries(D,wc(ot),wc(t),N,M.rules,1000);w+=side==='a'?r.wins:r.n-r.wins;n+=r.n}
 console.log(side,idx,k,'->',spec(t),(w/n*100).toFixed(1)+' %');}
