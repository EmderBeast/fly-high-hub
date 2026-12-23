const {HFH,D,M,CHEER}=require(__dirname+'/../harness9.js')();
const clone=o=>JSON.parse(JSON.stringify(o));
{const S=HFH.Sim;HFH.Sim=class extends S{constructor(D,t,cc,...a){super(D,t,Object.assign({},cc,(t&&t._cc)||{}),...a);}};}
const B=id=>clone(M.builds[id]);
const kur=D.coaches.find(c=>/kurosu/i.test(c.name));
const coach=Object.assign(clone(M.atk.find(x=>x.team.coach&&x.team.coach.id===3)?.team.coach||M.atk[0].team.coach),{id:kur.id});
const yaku={id:5303,lv:80,skill:{S1:3,S2:3,S3:3,S4:5},memory:{id:245303,lv:5},pot:{set4:"Assist Receive",set2:"Supreme Receive",I:"Receive",II:"Strength",IV:"Spirit",VI:"Receive",lvl:12,rolls:{Spirit:30,DefTech:6,ReceivePct:6,ReceiveFlat:6}}};
function team(){return noKuMem({slots:{1:B(5701),2:B(5005),3:B(5702),4:B(5801),5:B(5802),6:B(6001)},libero:clone(yaku),bench:[],liberoFor:'MB',setterSlot:'auto',attackPolicy:'smart',priority:[],opening:[],attackRest:null,blockLead:null,subs:[],coach:clone(coach),bondStar:5,specialty:'power',collLv:5,collLvs:{},concedeFirst:false,concedeSpikes:'rand',finisher:null,finishPoint:1});}
// Kuroo wears no memory: his receive drops below Lev's, so the libero takes him instead of Lev (23.12.2026)
function noKuMem(t){t.slots[6].memory=null;return t;}
const topOf=(side,n)=>{const ok=x=>!x.hist;const cell={};for(const r of M.res)cell[r[0]+':'+r[1]]=r[2];
 const ai=M.atk.map((x,i)=>i).filter(i=>ok(M.atk[i])),dj=M.def.map((x,j)=>j).filter(j=>ok(M.def[j]));
 return side==='a'?dj.map(j=>({i:j,v:1-ai.reduce((s,i)=>s+(cell[i+':'+j]||0),0)/ai.length})).sort((x,y)=>y.v-x.v).slice(0,n).map(x=>M.def[x.i].team)
 :ai.map(i=>({i,v:dj.reduce((s,j)=>s+(cell[i+':'+j]||0),0)/dj.length})).sort((x,y)=>y.v-x.v).slice(0,n).map(x=>M.atk[x.i].team);};
const wc=t=>Object.assign({},t,{cheer:CHEER});
const rate=T=>{let c=0;for(const p of [...Object.values(T.slots),T.libero].filter(Boolean))c+=HFH.rating(p,{collLv:5}).total;return c+HFH.bondRating(T).total+HFH.cheerRating(CHEER,T)+(HFH.coachRating(T.coach)||0)+HFH.schoolRating(T).total;};
function evalT(t,side,per,seed,cc,perOpp){const po=[];const opps=topOf(side==='a'?'a':'d',8);let w=0,n=0;const rt=rate(t);
 const R=Object.assign({},M.rules,cc?{cc}:{});
 for(const o of opps){const ro=rate(o);const A=side==='a'?rt:ro,Bv=side==='a'?ro:rt;if(A>=Bv*1.15){w+=side==='a'?per:0;n+=per;continue;}
  const r=side==='a'?HFH.pvpSeries(D,wc(t),wc(o),per,R,seed):HFH.pvpSeries(D,wc(o),wc(t),per,R,seed);w+=r.wins;n+=r.n;po.push(side==='a'?r.wins/r.n:1-r.wins/r.n);}
 const v=side==='a'?w/n:1-w/n;return perOpp?{v,po}:v;}
module.exports={HFH,D,M,CHEER,team,evalT,clone,kur,rate,topOf,wc};
