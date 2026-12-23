const L=require(__dirname+'/lib.js');const {D,clone}=L;const fs=require('fs');const o=require(__dirname+'/out/oA.json');
const SLOT={5801:4,5701:1,5802:5,5005:2,5702:3,6001:6};const get=(t,id)=>id===5303?t.libero:t.slots[SLOT[id]];
const V=[];const cur={};const b=L.team();for(const id of [5801,5701,5802,5005,5702,6001,5303])cur[id]=get(b,id).memory?.id;
V.push({key:'B:base300',team:b,side:'d',per:300,seed:9000});V.push({key:'B:base150',team:L.team(),side:'d',per:150,seed:9000});
for(const id of [5801,5701,5802,5005,5702,6001,5303]){
 const sc={};for(const [k,v] of Object.entries(o)){const p=k.split(':');if(p[0]==='m'&&+p[1]===id&&p[2]!=='none')sc[p[2]]=Math.max(sc[p[2]]||0,v);}
 const top=Object.entries(sc).sort((a,b)=>b[1]-a[1]).slice(0,5).map(x=>+x[0]);
 const cands=[...new Set([cur[id],...top,...(id===5303?[245903,245101,245507,241711]:[])])].filter(Boolean);
 const per=id===5303?300:150;
 for(const m of cands)for(const lv of [1,5]){if(m===cur[id]&&lv===5&&id!==5303){}const t=L.team();get(t,id).memory={id:m,lv};V.push({key:`B:${id}:${m}:${lv}`,team:t,side:'d',per,seed:9000});}
 const t=L.team();get(t,id).memory=null;V.push({key:`B:${id}:none:0`,team:t,side:'d',per,seed:9000});
}
fs.writeFileSync(__dirname+'/out/vB.json',JSON.stringify(V));
console.log(V.length,V.reduce((s,v)=>s+v.per*8,0));
