const L=require(__dirname+'/lib.js');const {D,M,clone}=L;const fs=require('fs');
const P={kenma:5801,korai:5701,lev:5802,yama:5005,hiru:5702,kuroo:6001};const SLOT={5801:1,5701:2,5802:3,5005:4,5702:5,6001:6};
const V=[];const add=(key,team,side,per,extra)=>V.push(Object.assign({key,team,side,per,seed:5000},extra||{}));
const base=L.team();
for(const s of ['a','d']){add(s+':base',base,s,300,{po:true});const t=L.team();t._cc={liberoSlotFirst:'5'};add(s+':li=hiru',t,s,300,{po:true});}
// specialties (defense)
for(const sp of ['receive','power','quick','block']){const t=L.team();t.specialty=sp;add('d:spec='+sp,t,'d',150,{po:true});}
{const t=L.team();t.autoSwitch=true;add('d:autoswitch',t,'d',150,{po:true});}
// memory screen (defense)
const get=(t,id)=>id===5303?t.libero:t.slots[SLOT[id]];
for(const id of [...Object.values(P),5303]){const pos=D.charById[id].pos;
 {const t=L.team();get(t,id).memory=null;add(`m:${id}:none`,t,'d',30);}
 for(const m of D.memories.filter(m=>m.pos===pos))for(const lv of [1,5]){const t=L.team();get(t,id).memory={id:m.id,lv};add(`m:${id}:${m.id}:${lv}`,t,'d',30);}}
// resonance
for(const id of [...Object.values(P),5303])for(const [nm,sk] of [['R1',{S1:1,S2:1,S3:1,S4:1}],['R2',{S1:1,S2:1,S3:1,S4:3}],['R4',{S1:2,S2:2,S3:2,S4:4}]]){const t=L.team();get(t,id).skill=sk;add(`r:${id}:${nm}`,t,'d',150);}
// potentials
for(const id of [...Object.values(P),5303]){const t=L.team();get(t,id).pot=null;add(`p:${id}:none`,t,'d',150);
 const t2=L.team();const p=get(t2,id).pot;p.lvl=6;add(`p:${id}:lvl6`,t2,'d',150);}
// bonds
for(const b of [1,3]){const t=L.team();t.bondStar=b;add('b:star'+b,t,'d',150);}
// libero choice + budget
const LIS=D.characters.filter(c=>c.pos==='Li').map(c=>c.id);
for(const li of LIS){if(li===5303)continue;const b=M.builds[li];const t=L.team();t.libero=b?clone(b):Object.assign(clone(base.libero),{id:li,memory:null});
 add(`li:${li}:R6`,t,'d',60);const t2=clone(t);t2.libero.skill={S1:1,S2:1,S3:1,S4:1};add(`li:${li}:R1`,t2,'d',60);}
{const t=L.team();t.libero.skill={S1:1,S2:1,S3:1,S4:1};add('li:5303:R1',t,'d',60);}
for(const id of Object.values(P)){const pos=D.charById[id].pos;for(const c of D.characters.filter(c=>c.pos===pos&&c.id!==id&&M.builds[c.id])){if(Object.values(P).includes(c.id))continue;
 const t=L.team();t.slots[SLOT[id]]=clone(M.builds[c.id]);add(`bud:${id}:${c.id}`,t,'d',30);}}
fs.writeFileSync(__dirname+'/out/vA.json',JSON.stringify(V));
const cnt={};for(const v of V){const k=v.key.split(':')[0];cnt[k]=(cnt[k]||0)+1;}console.log(V.length,cnt,'matches',V.reduce((s,v)=>s+v.per*8,0));
