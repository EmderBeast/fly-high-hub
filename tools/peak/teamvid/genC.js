const L=require(__dirname+'/lib.js');const {D,M,clone}=L;const fs=require('fs');const o=require(__dirname+'/out/oA.json');
const SLOT={5801:4,5701:1,5802:5,5005:2,5702:3,6001:6};
const V=[];const add=(k,t,per)=>V.push({key:k,team:t,side:'d',per,seed:5000});
add('C:base150',L.team(),150);
for(const id of [5801,5701,5802,5005,5702,6001]){const sc=Object.entries(o).filter(([k])=>k.startsWith('bud:'+id+':')).sort((a,b)=>b[1]-a[1]).slice(0,3);
 for(const [k] of sc){const c=+k.split(':')[2];const t=L.team();t.slots[SLOT[id]]=clone(M.builds[c]);add(`C:bud:${id}:${c}`,t,150);}}
for(const li of [5507,5101,5903,1104,5605,5303]){const t=L.team();if(li!==5303)t.libero=M.builds[li]?clone(M.builds[li]):Object.assign(clone(t.libero),{id:li,memory:{id:+('24'+li),lv:5}});add(`C:li:${li}:R6`,t,150);const t2=clone(t);t2.libero.skill={S1:1,S2:1,S3:1,S4:1};add(`C:li:${li}:R1`,t2,150);}
// Global version (no Kuroo Flag): Kuroo FF in slot 6
{const t=L.team();t.slots[6]=clone(M.builds[5302]);add('C:glob:kurooFF',t,150);const t2=clone(t);t2.libero=Object.assign(clone(t2.libero),{id:5101,memory:{id:245101,lv:5}});add('C:glob:kurooFF+noyaAS',t2,150);}
fs.writeFileSync(__dirname+'/out/vC.json',JSON.stringify(V));console.log(V.length,V.map(v=>v.key).join(' '));
