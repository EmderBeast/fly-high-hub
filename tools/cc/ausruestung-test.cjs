'use strict';
const cards=[5903,2705,1105,1507,1204,1110,1216,1112,1533,1246,1234,1309];
require('./uebergabe.cjs')(require('playwright').chromium,({open,ready,ok}) =>
 ['own','avg','perfect'].map(mode=>async()=>{
  const {p,c}=await open({'hfh:own':{v:1,t:1,chars:cards}});
  p.on('console',m=>{ if(m.type()==='error' && !m.text().includes('Failed to load')) console.log(m.text().slice(0,200)); });
  await ready(p);
  await p.waitForTimeout(500);
  await p.evaluate(ids=>{
    const A=HFH.ccApi(),S=A.S, pr=S.profiles.mine;
    for(const id of ids){const q=A.PL(id); q.lv=71; q.memory=null; q.pot=null; S.roster[id]=q;}
    pr.roster=S.roster;
    const coach={uid:'test-coach',id:A.D().coaches[0].id,lv:3,level:9,pas:[]};
    S.coaches.push(coach);
    const g=ids.map(id=>A.guidePresets(id)[0]).find(x=>x && x.raw);
    pr.pots={list:HFH.POT_SLOTS.map((slot,j)=>({uid:'test-'+j,slot:HFH.POT_SLOTS[j],set:g.raw.set4,lv:12,main:g.raw[slot],rolls:{}}))};
    A.save(); A.renderAll();
  },cards);
  await p.locator('#court [data-ttbest]').first().click();
  await p.waitForSelector('#qtGear');
  ok(await p.inputValue('#qtGear')==='own',mode+' defaults to inventory');
  if(mode!=='own')await p.selectOption('#qtGear',mode);
  await p.waitForTimeout(420);await p.click('#qtGo');
  await p.waitForSelector('#qtMore',{timeout:60000});
  ok(await p.inputValue('#qtGear')===mode,mode+' proof mode');
  ok(await p.locator('#qtParts details').count()>=6, mode+' equipment breakdown');
  if(mode==='own'){
    // only the owner of the Hub has a client that reads such a plan
    ok(!(await p.locator('#qtApply').count()),'guests get no copy button');
    await p.evaluate(()=>{window.HFHAccount={user:{owner:true}};});
    await p.selectOption('#qtGear','avg'); await p.selectOption('#qtGear','own');
    await p.waitForTimeout(410);await p.click('#qtGo');await p.waitForSelector('#qtApply',{timeout:60000});
    await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:s=>window.transfer=s}}));
    await p.waitForTimeout(410);await p.click('#qtApply');
    const text=await p.evaluate(()=>window.transfer);
    const plan=JSON.parse(text.slice(11));
    ok(text.startsWith('HFH-TEAM-1:')&&!/test-|uid|account/i.test(text)&&plan.court.length===6&&plan.coach.level===9&&[...plan.court,...plan.bench,plan.libero].filter(Boolean).flatMap(x=>x.pieces).length===6,'anonymous import');

    await p.selectOption('#qtGear','avg');
    ok(!(await p.locator('#qtTake,#qtLast,#qtParts,#qtApply').count()),'no inventory score in preview');
    await p.selectOption('#qtGear','own');
    await p.waitForTimeout(410);await p.click('#qtGo');await p.waitForSelector('#qtMore',{timeout:60000});
  }
  await p.waitForTimeout(410);await p.click('#qtTake');
  await p.waitForFunction(()=>/^Start team/.test(HFH.ccApi().S.teams[HFH.ccApi().S.cur].name));
  const r=await p.evaluate(()=>{
    const A=HFH.ccApi(), S=A.S,T=S.team, ps=[...Object.values(T.slots),...T.bench,T.libero].filter(Boolean);
    return {coach:T.coach.level,avg:!!T.coach.avg,levels:ps.map(p=>p.lv),pieces:ps.flatMap(p=>(p.pot?.slots||[]).filter(Boolean).map(pc=>pc.uid)), stock:S.profiles.mine.pots.list.length, coaches:S.coaches.length};
  });
  ok(r.levels.every(l=>l===71)&&r.stock===6&&r.coaches===1,mode+' saved account unchanged');
  if(mode==='own')ok(r.coach===9&&r.pieces.length===6&&new Set(r.pieces).size===6&&r.pieces.every(uid=>/^test-/.test(uid)), 'own coach and unique real pieces '+JSON.stringify(r));
  else ok(r.coach===15 && r.pieces.length>6 && r.avg===(mode==='avg'),mode+' preview '+JSON.stringify([r.coach,r.pieces.length,r.avg]));
  await c.close();
 }));
