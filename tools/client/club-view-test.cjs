const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{let b=await chromium.launch({...(process.env.HFH_CHROME?{channel:'chrome'}:{}),headless:true});try{
const p=await b.newPage({serviceWorkers:'block',locale:'de-DE',viewport:{width:1440,height:960},isMobile:false});p.setDefaultTimeout(7500);
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
let query, shared=true;
await p.route('**/*',r=>{let u=new URL(r.request().url()),root=path.resolve(__dirname,'../..'),s=u.pathname,f=path.resolve(root,'.'+decodeURIComponent(s));if(u.hostname!=='localhost'||f!==root&&!f.startsWith(root+path.sep)||/\\[.]/.test(f))return r.abort();
if(s==='/api/client/board'){
 query=u.searchParams;
 if (query.has('review')) {
   if (r.request().method()==='DELETE') {shared=false;return r.fulfill({json:{ok:true}});}
   const ids=[1101,1102,1103,1104,1105,1106,1107];
   return r.fulfill({json:{value:924000000,subs:[[1,1102,1107]],
     tactics:{court:ids.slice(0,6),bench:[1107],libero:0,role:'off',coach:[1,3],
       gear:ids.map(id=>[id,80,3,5,id===1101?[[3010110,12,1000,[[1009,2]]]]:null,[2,3,2,3]])},
     replay:[[1,true,200000,1102,[1102],[],false,[[1103,4,false,false],[1102,5,true,true],[0,6,false,false]]],[2,false,210000,0,[],[1103],true]]}});
 }

 const monday=new Date(Date.now()-6*3600000);
 monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
 const week=monday.toISOString().slice(0,10);
 const history=Array.from({length:12},(_,i)=>({week:new Date(Date.parse(week)-i*604800000).toISOString().slice(0,10),value:924000000-i*1000000}));
 return r.fulfill({json:{joined:true,week:query.get('week')==='now'?week:query.get('week'),selected:'1',accounts:[{id:'1',name:'Demo',history}],at:Date.now(),standing:{regionRank:17,regionTotal:400,total:2,rank:2,best:1100000000},rows:[{rank:1,name:'Team A',value:1100000000,cos:{},regionRank:5},{rank:2,mine:true,review:shared?'fixture':null,name:'Demo',value:924000000,previous:923000000,cos:{},regionRank:17}]}});
}
if(s.startsWith('/api/'))return r.fulfill({json:{on:true,user:{id:'a',name:'Demo'},items:[],backups:[],rev:0,caps:[]}});
if(fs.statSync(f,{throwIfNoEntry:false})?.isDirectory())f=path.join(f,'index.html'); if(!fs.existsSync(f)||f.endsWith('.mp4'))return r.abort();return r.fulfill({path:f});});
await p.addInitScript(()=>localStorage.setItem('hfh:lang','de'));await p.goto('http://localhost/#me/club');await p.frameLocator('iframe[src*=\"me/\"]').locator('#pg-club .club-metrics').first().waitFor();const f=p.frames().find(f=>f.url().includes('/me/'));
const assert=require('node:assert/strict');
const club=f.locator('#pg-club');
await club.locator('.club-metrics').waitFor();
assert.match(await club.innerText(),/#17 \/ 400/);
for (const [width,height] of [[1280,720],[1920,1080],[2560,1440],[715,940],[390,844]]){
 await p.setViewportSize({width,height});
 await p.waitForTimeout(250);
 console.log(width,await club.evaluate(el=>[el.clientWidth,el.scrollWidth]),'Club comparison');
 if(process.env.HFH_VISUAL) await p.screenshot({path:'ranking'+width+'.png'});
 assert.ok(await club.evaluate(el=>el.clientWidth>=el.scrollWidth));
 const region=club.locator('tbody tr').last();
 assert.match(await region.innerText(),/#17/);
}
const detail=club.locator('[data-review]');
for(const width of [390,1280,1920,2560]) {
 await p.setViewportSize({width,height:width===390?844:width*9/16});
 await detail.click();
 const dialog=f.locator('dialog.club-review');
 await dialog.locator('[data-rally]').waitFor();
 assert.equal(await dialog.locator('.cr-court div').count(),6);
 assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth));
 await dialog.locator('summary').click();
 assert.match(await dialog.innerText(),/Precise Serve.*Quick.*Reflex% ×3/);
 await dialog.locator('summary').click();
 await dialog.locator('[data-next]').click();
 assert.match(await dialog.locator('[data-rally]').innerText(),/210.000/);
 await dialog.locator('[data-back]').click();
 assert.match(await dialog.locator('[data-rally]').innerText(),/200.000/);
 assert.equal(await dialog.locator('[data-rally] ol li').count(),3);
 assert.match(await dialog.locator('[data-rally] ol').innerText(),/Zuspiel.*Angriff.*Ult.*Crit.*Gegner/s);
 if(process.env.HFH_VISUAL)await p.screenshot({path:'replay'+width+'.png'});
 if(width===390) {
   await dialog.locator('[data-play]').click();
   await dialog.locator('[data-next]:disabled').waitFor();
   assert.match(await dialog.locator('[data-rally]').innerText(),/210.000/);
 }
 if(width===2560) {
   await dialog.locator('[data-hide]').click();
   await detail.waitFor({state:'detached'});
   assert.equal(shared,false);
 } else await dialog.locator('[data-close]').click();
}
console.log('CC review, tactic details, playback and revocation OK');
const oldWeek=await club.locator('#lbWeek option').nth(10).getAttribute('value');
await club.locator('#lbWeek').selectOption(oldWeek);
await club.locator('.club-week[aria-pressed=true][data-week="'+oldWeek+'"]').waitFor();
const download=p.waitForEvent('download');
await club.locator('[data-lb-csv]').click();
const csv=fs.readFileSync(await (await download).path(),'utf8');
assert.ok(csv.includes('Region rank')&&csv.includes('"2";"17";"Demo"'));
await club.locator('[data-club-region]').click();
await f.locator('#pg-leaderboard tbody').waitFor();
assert.ok(!query.has('scope')&&query.get('week')===oldWeek);
assert.deepEqual(errors,[]);
console.log('Weekly navigation and regional CSV OK');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})