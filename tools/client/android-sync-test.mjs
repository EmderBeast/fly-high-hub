// Synthetic app exports only. No live network, device or credentials.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const storage = () => {
  const values = new Map();
  return { getItem:k=>values.get(k) ?? null, setItem:(k,v)=>values.set(k,v), removeItem:k=>values.delete(k) };
};
const localStorage = storage(), sessionStorage = storage(), posts = [];
let fail = false, prompts = 0, saved = 0;
const window = {addEventListener() {}};
const fetch = async (path, req) => {
  assert.equal(path,"/api/client/konto/mobile");
  posts.push(JSON.parse(req.body));
  return {ok:!fail,status:fail?503:200,json:async()=>({ok:true,id:1})};
};
vm.runInNewContext(readFileSync(new URL("../../hub/android-sync.js",import.meta.url),"utf8"),
  {window,localStorage,sessionStorage,crypto,fetch});
const start = id => window.createAndroidSync({
  user:()=>id?{id}:null,ready:Promise.resolve(),open:()=>prompts++,render(){},saved:()=>saved++,de:()=>false
});
const cap = {src:"app",hfhcap:1,t:10,server:"omit",msgs:{"0901":"AAEC","3c01":"QQ==","FFFF":"omit"}};
const tick = () => new Promise(resolve=>setImmediate(resolve));
let sync = start("a");
sync.offer({...cap,src:"client"});
sync.offer({...cap,meta:{id:123}});
await tick();
assert.equal(prompts,0);
sync.offer(cap); await tick();
assert.equal(prompts,1);
sync=start("a"); await tick();
assert.match(sync.html(),/Save automatically/, "Reload before consent must preserve the choice");
assert.equal(posts.length,0);
sync.action("android-on"); await tick();
assert.equal(saved,1);
assert.deepEqual(posts[0].cap.msgs,{"0901":"AAEC","3C01":"QQ=="});
assert.ok(!JSON.stringify(posts).includes("omit"));
fail=true;
sync.offer({...cap,t:11}); await tick();
assert.match(sync.html(),/Retry/);
fail=false;
sync.action("android-retry"); await tick();
assert.equal(saved,2);
assert.equal(posts[2].game_uid,posts[0].game_uid);
sync.action("android-off");
sync.offer({...cap,t:12}); await tick();
assert.equal(posts.length,3);
sync=start(null); await tick();
sync.offer(cap); await tick();
sync=start("b"); await tick();
assert.equal(posts.length,3);
sync.action("android-on"); await tick();
assert.equal(posts[3].account,"b");
assert.notEqual(posts[3].game_uid,posts[0].game_uid);
fail=true;
sync.offer({...cap,t:15}); await tick();
sync=start(null); await tick();
assert.equal(posts.length,5,"no retry while sign-in status is unknown");
fail=false;
sync=start("b"); await tick();
assert.equal(posts.length,6,"resume the pending upload only for its owner");
assert.equal(posts[5].cap.t,15);
fail=true;
sync.offer({...cap,t:16}); await tick();
sync=start("a"); await tick();
assert.equal(posts.length,7);
assert.doesNotMatch(sync.html(),/Retry/);
// Exercise the actual handoff after both a rejected and a successful local import.
let accepted = false, offered = 0;
const api = {accountImport(){}, scanImport:()=>accepted, S:{prof:"mine"},toast(){}, locked:()=>false, switchLock:()=>false};
const HFH = {ccApi:()=>api};
const HFHKonto = {toScan:()=>({scan:{players:[]},info:{players:0}})};
const frame = {HFH, HFHKonto,parent:{HFHAccount:{android:{offer:()=>offered++}}}};
vm.runInNewContext(readFileSync(new URL("../../cc/kontotake.js",import.meta.url),"utf8"), {
  window:frame, HFH, HFHKonto, document:{documentElement:{lang:"de"},addEventListener(){}},
  location:{href:"https://test.invalid/cc/"},localStorage, URL, fetch:async()=>({ok:true,json:async()=>({})}),
  addEventListener(){},setTimeout(){},setInterval(){}, console:{warn(){}}
});
for (accepted of [false,true]) {
  localStorage.setItem("hfh:konto:cap",JSON.stringify(cap));
  await frame.HFHKontoTake.check();
  assert.equal(offered,Number(accepted),"Only successful imports can start archiving");
}
// An incoming mobile capture must not overwrite an open Windows profile.
const events = {};
const win = {id:"pc",game:{key:"gl:111",capId:8,capV:2}};
const phone = {id:"phone",game:{key:"gl:android-0123456789ab",capId:9,capV:2,pin:9}};
const accounts = {cur:"pc",list:[win,phone],data:{}};
const ui = {S:{accounts,prof:"mine",profiles:{mine:{}}},saveAccounts(){},locked:()=>false,switchLock:()=>false,
  accCur:()=>accounts.list.find(x=>x.id===accounts.cur),
  switchAccount(id){ accounts.cur=id; sim.kontenSwitched(); return true; }};
const sim = {ccApi:()=>ui};
const parent = {addEventListener:(k,fn)=>events[k]=fn,HFHAccount:{android:{profileKey:()=>phone.game.key}}};
const cc = {parent,HFH:sim,HFHKontoTake:{take:async()=>{}}};
const latest = {region:"gl",game_uid:"android-0123456789ab",instance:"Android",id:10,t:500};
const script = readFileSync(new URL("../../cc/konten.js",import.meta.url),"utf8");
vm.runInNewContext(script,{window:cc,HFH:sim,HFHKontoTake:cc.HFHKontoTake,localStorage,
  document:{addEventListener(){},createElement:()=>({}),head:{appendChild(){}},querySelector:()=>null},
  setInterval(){},setTimeout(){},addEventListener(){},fetch:async url=>({ok:true,
    json:async()=>url.endsWith("konten")?{caps:[{...latest}]}:{src:"client"}})});
cc.HFHKonten.beginAndroid(cap);
assert.equal(accounts.cur,"phone");
cc.HFHKonten.finishAndroid(true);
assert.equal(win.game.capId,8);
assert.ok(!phone.game.capId && !phone.game.pin);
events["android-saved"]({detail:{active:latest,sourceTime:cap.t}});
await tick();
assert.equal(phone.game.capId,10);
assert.equal(phone.game.capT,500);
latest.id=11;
await cc.HFHKonten.refresh(true);
assert.equal(phone.game.capId,11,"refresh loads newer captures after Android upload");
// A local-only import must survive switching profiles even with an older archive.
cc.HFHKonten.beginAndroid({...cap,t:600});
cc.HFHKonten.finishAndroid(true);
ui.switchAccount("pc"); ui.switchAccount("phone");
await cc.HFHKonten.refresh(true);
assert.equal(phone.game.capId,null,"do not restore an older archive over local changes");
assert.equal(phone.androidLocal,600);
latest.id=13;
events["android-saved"]({detail:{active:latest,sourceTime:600}});
await tick();
assert.equal(phone.game.capId,13,"associate a retry even after switching profiles");
assert.ok(!phone.androidLocal);
// A queued retry can finish before the CC frame registers its listener.
phone.androidLocal=650; phone.game.capId=null; latest.id=14;
localStorage.setItem("hfh:konto:active",JSON.stringify({...latest,sourceTime:650}));
await cc.HFHKonten.refresh(true);
assert.equal(phone.game.capId,14,"match confirmed archive on startup");
assert.ok(!phone.androidLocal);
// A Discord login reloads the iframe before the first guest capture is archived.
accounts.list.push({id:"guest", androidLocal:77});
accounts.cur="guest";
latest.game_uid="android-aaaaaaaaaaaa"; latest.id=12;
events["android-saved"]({detail:{active:latest,sourceTime:77}});
await tick();
assert.equal(ui.accCur().game?.capId,12,"guest profile linked after login");
assert.equal(accounts.list.length,3,"no duplicate profile after login");
console.log("Android sync OK: opt-in, inventory filter, retry, opt-out, guest login and account changes");
