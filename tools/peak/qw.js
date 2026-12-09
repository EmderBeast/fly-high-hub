const {HFH,D,M,CHEER}=require('./harness9.js')();
const R=T=>{let c=0;for(const p of [...Object.values(T.slots),T.libero].filter(Boolean))c+=HFH.rating(p,{collLv:5}).total;return c+HFH.bondRating(T).total+HFH.cheerRating(CHEER,T)+(HFH.coachRating(T.coach)||0)+HFH.schoolRating(T).total};
const ra=M.atk.map(t=>R(t.team)),rd=M.def.map(t=>R(t.team));
console.log('atk',Math.min(...ra)|0,Math.max(...ra)|0,'def',Math.min(...rd)|0,Math.max(...rd)|0);
let q=0,n=0,qw=[];for(const [a,d,w] of M.res){n++;if(ra[a]>=1.15*rd[d]){q++;qw.push(w)}}
console.log('pairs',n,'quickwin pairs',q,'avg sim win there',(qw.reduce((x,y)=>x+y,0)/qw.length).toFixed(3));
