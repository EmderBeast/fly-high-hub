// Offline, synthetic teams only. Run with node tools/cc/teamgear-test.cjs
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch(process.env.HFH_CHROME?{channel:'chrome'}:{});
 try {
 const p=await b.newPage({serviceWorkers:'block',viewport:{width:390,height:844},isMobile:true});
 const root=path.resolve(__dirname,'../..');
 await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   if(u.hostname!=='localhost')return r.abort();
   if(u.pathname.startsWith('/api/'))return r.fulfill({json:{}});
   let f=path.resolve(root,'.'+decodeURIComponent(u.pathname));
   if(!f.startsWith(root+path.sep))return r.abort();
   if(fs.statSync(f,{throwIfNoEntry:false})?.isDirectory())f=path.join(f,'index.html');
   return fs.existsSync(f)?r.fulfill({path:f}):r.abort();
 });
 await p.goto('http://localhost/cc/');
 await p.waitForFunction(()=>window.HFH?.ccApi);
 await p.evaluate(()=>{
 const A=HFH.ccApi(), t=A.emptyTeam(),ids=Object.keys(HFH.POT_GUIDE.chars);
 for(const [i,pos] of ['S','WS','MB','OP','WS','MB'].entries()){
 const id=ids.find(x=>A.ch(x)?.pos===pos && !A.teamMembers(t).some(p=>p.id==x));
 if(!id)throw Error(pos+' '+[...new Set(ids.map(x=>A.ch(x)?.pos))]);
 t.slots[i+1]=A.newPlayer(+id);
 }
 A.S.teams[A.S.cur].team=A.S.team=t;
 const pieces=A.potSlotsFromPreset(A.guidePresets(t.slots[1].id)[0].raw).map((x,i)=>({...x,uid:'u'+i,rolls:x.subs,slot:HFH.POT_SLOTS[i]}));
 HFH.ccApi=()=>({...A,rcPieces:()=>pieces,aiOwnMems:()=>new Map([[210001,3]]),memCopies:()=>1});
 A.setNav('rcalc');
});
 const box=p.locator('#teamGear');
 assert.ok(await box.locator('select option').count()>1);
 for(const peak of [false,true]) {
   const result=await p.evaluate(async peak=>{
     const A=HFH.ccApi(),before=JSON.stringify(A.S.team);
     const {base,results:[own,ideal]}=await HFHTeamGear.solve(A,A.S.team,peak,()=>{});
     const ids=own.players.flatMap(p=>p.pot.used);
     return [Number.isFinite(base+own.value+ideal.value),ids.length,new Set(ids).size,
       own.players.filter(p=>p.memory).length,before===JSON.stringify(A.S.team),
       ideal.players.every(p=>p.pot?.slots.length===6 && p.memory?.lv===5),
       own.players.every((p,i)=>p.R===ideal.players[i].R && JSON.stringify(p.skill)===JSON.stringify(ideal.players[i].skill))];
   },peak);
   assert.deepEqual(result,[true,6,6,1,true,true,true]);
   console.log(peak?'Peak OK':'CC OK');
 }
 await box.locator('button.primary').click();
 await box.locator('details').first().waitFor({timeout:30000});
 assert.ok(await box.evaluate(el=>el.clientWidth>=el.scrollWidth));
 await box.locator('button').nth(1).click();
 assert.equal(await box.locator('details').count(),0);
 await box.locator('select').selectOption({index:1});
 assert.ok(await box.locator('button.primary').isDisabled());
 console.log('Mobile UI and lineup switch OK');
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
