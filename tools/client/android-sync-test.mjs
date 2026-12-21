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
sync=start("a"); await tick();
assert.equal(posts.length,5);
assert.doesNotMatch(sync.html(),/Retry/);
// Exercise the actual handoff after both a rejected and a successful local import.
let accepted = false, offered = 0;
const api = {accountImport(){}, scanImport:()=>accepted, S:{prof:"mine"},toast(){}};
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
console.log("Android sync OK: opt-in, inventory filter, retry, opt-out, guest login and account changes");
