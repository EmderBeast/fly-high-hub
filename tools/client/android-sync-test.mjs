// Synthetic app exports only. No live network, device or credentials.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const storage = () => {
  const values = new Map();
  return { getItem:k=>values.get(k) ?? null, setItem:(k,v)=>values.set(k,v), removeItem:k=>values.delete(k), keys:()=>[...values.keys()] };
};
const localStorage = storage(), sessionStorage = storage(), posts = [];
let fail = false, prompts = 0, saved = 0;
const window = {addEventListener() {}};
const fetch = async (path, req) => {
  assert.equal(path,"/api/client/konto/mobile");
  posts.push(JSON.parse(req.body));
  return {ok:!fail,status:fail?503:200,json:async()=>({ok:true,id:1})};
};
const panel = {classList:{contains:()=>true}, querySelector:()=>null}, document = {visibilityState:"visible",getElementById:()=>panel,addEventListener(){},removeEventListener(){}};
class MutationObserver { observe() {} disconnect() {} }
vm.runInNewContext(readFileSync(new URL("../../hub/android-sync.js",import.meta.url),"utf8"),
  {window,document,MutationObserver,localStorage,sessionStorage,crypto,fetch,setTimeout(){},clearTimeout(){}});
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
// The Hub's accounts did not answer when the page was opened, and do later (account.js calls again()): as if the page was opened then.
{
  let who = "b", n = posts.length;
  const late = () => window.createAndroidSync({user:()=>who?{id:who}:null,ready:Promise.resolve(),open:()=>prompts++,render(){},saved:()=>saved++,de:()=>false});
  sync = late(); await tick();                                  // b saves automatically, this one does not get through
  sync.offer({...cap,t:17}); await tick();
  assert.equal(posts.length,++n);
  fail = false; who = null;
  sync = late(); await tick();
  assert.equal(posts.length,n,"nobody is known yet: nothing is sent");
  sync.again(); await tick();
  assert.equal(posts.length,n,"still nobody known: nothing is sent, nothing is lost");
  who = "b"; sync.again(); await tick();
  assert.equal(posts.length,++n,"the account is known now: what was waiting is sent");
  assert.equal(posts[n-1].cap.t,17);
  sync.again(); await tick();
  assert.equal(posts.length,n,"and only once");
  fail = true; sync.offer({...cap,t:18}); await tick(); n++;
  fail = false; who = null; sync = late(); await tick();
  who = "c"; sync.again(); await tick();
  assert.equal(posts.length,n,"somebody else signed in meanwhile: never into that account");
  assert.doesNotMatch(sync.html(),/Retry/);
}
// Exercise the actual handoff after both a rejected and a successful local import.
let accepted = false, offered = 0;
const api = {accountImport(){}, scanImport:()=>accepted, S:{prof:"mine"},toast(){}, locked:()=>false, switchLock:()=>false};
const HFH = {ccApi:()=>api};
const HFHKonto = {toScan:()=>({scan:{players:[]},info:{players:0}})};
const frame = {HFH, HFHKonto,parent:{HFHAccount:{android:{offer:()=>offered++}}}};
vm.runInNewContext(readFileSync(new URL("../../cc/kontotake.js",import.meta.url),"utf8"), {
  window:frame, HFH, HFHKonto, document:{documentElement:{lang:"de"},addEventListener(){}},
  location:{href:"https://test.invalid/cc/"},localStorage, URL, fetch:async()=>({ok:true,json:async()=>({})}),
  addEventListener(){},setTimeout(){},setInterval(){}, console:{warn(){}}, HFHKlar:e=>e.message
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
const parent = {addEventListener:(k,fn)=>events[k]=fn};
const cc = {parent,HFH:sim,HFHKontoTake:{take:async()=>{},scan:async()=>({players:[]})}};
const latest = {region:"gl",game_uid:"android-0123456789ab",instance:"Android",id:10,t:500};
const script = readFileSync(new URL("../../cc/konten.js",import.meta.url),"utf8");
vm.runInNewContext(script,{window:cc,HFH:sim,HFHKontoTake:cc.HFHKontoTake,HFHKonto:{cardIds:()=>[]},localStorage,
  document:{addEventListener(){},createElement:()=>({}),head:{appendChild(){}},querySelector:()=>null},
  setInterval(){},setTimeout(){},addEventListener(){},fetch:async url=>({ok:true,
    json:async()=>url.endsWith("konten")?{caps:[{...latest}]}:{src:"client"}})});
cc.HFHKonten.beginAndroid(cap, {players: []});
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
cc.HFHKonten.beginAndroid({...cap,t:600}, {players: []});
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
// 24.12.2026, found with the app on an emulator: the account window came after every login in the game although nobody had signed in.
// It asks by itself once in 30 days per Hub account (or guest); in between the line only stands in the account window.
{
  const local = storage(), session = storage(), heard = {}, win = {addEventListener:(e,f)=>heard[e] = f};
  let now = 1000 * 864e5, user = null, opened = 0, timers = new Map(), nr = 0, watchers = new Set(), looks = new Set(), isOpen = false, conflict = null;
  const doc = {visibilityState:"visible", getElementById:id=>id === "acct" ? {classList:{contains:c=>c === "on" && isOpen}, querySelector:q=>q === "[data-c]" && conflict} : null,
    addEventListener:(e,f)=>e === "visibilitychange" && looks.add(f), removeEventListener:(e,f)=>looks.delete(f)};
  const changed = set => [...set].forEach(f=>f());
  const close = () => { isOpen = false; changed(watchers); };                                 // the player closes the window
  const see = visible => { doc.visibilityState = visible ? "visible" : "hidden"; changed(looks); };   // ... goes to the game and comes back
  class Watch { constructor(f) { this.f = f; } observe() { watchers.add(this.f); } disconnect() { watchers.delete(this.f); } }
  class Clock extends Date { static now() { return now; } }
  vm.runInNewContext(readFileSync(new URL("../../hub/android-sync.js",import.meta.url),"utf8"),
    {window:win, document:doc, MutationObserver:Watch, localStorage:local, sessionStorage:session, crypto, fetch, Date:Clock,
      setTimeout:(f,ms)=>{ timers.set(++nr, {f, at:now + ms}); return nr; }, clearTimeout:n=>timers.delete(n)});
  const page = async (de = false) => {   // the page is loaded (again): its window, timers and listeners are gone
    timers.clear(); watchers.clear(); looks.clear(); isOpen = false;
    const s = win.createAndroidSync({user:()=>user, ready:Promise.resolve(), open:()=>{ opened++; isOpen = true; changed(watchers); }, render(){}, saved(){}, de:()=>de});
    await tick();
    return s;
  };
  const count = () => { const n = opened; opened = 0; return n; };
  const later = (days = 0, seconds = 4) => {   // some seconds (and days) go by
    const end = now + seconds * 1000;
    for (const [n, t] of [...timers]) if (t.at <= end && timers.delete(n)) { now = t.at; t.f(); }
    now = end + days * 864e5;
  };
  let t = 100; const login = async hub => { hub.offer({...cap,t:t++}); await tick(); return count(); };         // a login in the game
  fail = false;
  let hub = await page();
  assert.equal(await login(hub), 1, "a guest sees the window for the first account");
  assert.match(hub.html(), /is loaded on this device, no login needed/, "the account is there, also without signing in");
  assert.doesNotMatch(hub.html(), /Sign in|capture is available/);
  assert.match((await page(true)).html(), /ist auf diesem Gerät geladen, auch ohne Anmeldung/);
  assert.equal(count(), 1, "the page was loaded again before anybody could read it: once more");
  later();
  assert.equal(await login(hub), 0, "not again after the next login in the game");
  hub = await page();
  assert.equal(count(), 0, "nor with the next visit");
  assert.match(hub.html(), /is loaded on this device/, "the line stays in the account window");

  user = {id:"c"}; hub = await page();
  assert.equal(count(), 1, "just signed in: the question comes at once");
  assert.match(hub.html(), /Save automatically/);
  later();
  assert.equal(await login(hub), 0, "closed without an answer: not again after every login in the game");
  session.removeItem("hfh:acct:android:pending"); hub = await page();   // the app was closed and opened again
  assert.match(hub.html(), /Auto-save future captures/, "the account window still offers it");
  later(31);
  assert.equal(await login(hub), 1, "but once more a month later");
  later(-400);
  assert.equal(await login(hub), 1, "a clock that was wrong does not silence it for a year");
  later();
  user = null; hub = await page(); await login(hub); later(); count();
  user = {id:"c"}; hub = await page();
  assert.equal(count(), 0, "this Hub account has closed the question a moment ago");
  assert.match(hub.html(), /Save automatically/, "... it stands in the account window");

  // the app hands over while the Hub is in the background: a window nobody has seen does not count
  later(40); see(false);
  assert.equal(await login(hub), 1);
  later();
  hub = await page();
  assert.equal(count(), 1, "nobody has seen the question: it comes back");
  later(); see(true); later(0, 1);
  hub = await page();
  assert.equal(count(), 1, "... also when the player was back for a second only");
  later(0, 2); see(false); later(); see(true); later(0, 2);
  hub = await page();
  assert.equal(count(), 1, "... or twice for two seconds");
  later();
  hub = await page();
  assert.equal(count(), 0);
  // the question which of two versions to keep took its place in the same window: this one was not seen
  later(40); see(false); assert.equal(await login(hub), 1);
  conflict = {}; see(true); later(0, 1); close(); hub = await page();
  assert.equal(count(), 1, "... whether it was answered");
  later(); conflict = null; hub = await page();
  assert.equal(count(), 1, "... or stood there");
  later();
  // ... but whoever closes the window has seen it, however fast, and goes straight back to the game
  later(40);
  assert.equal(await login(hub), 1);
  later(0, 1); assert.equal(await login(hub), 1); later(0, 1); close(); see(false);   // two logins in the game in a row
  hub = await page(); see(true);
  assert.equal(await login(hub), 0);
  later(29); assert.equal(await login(hub), 0);
  later(2); assert.equal(await login(hub), 1); later(0, 1); assert.equal(await login(hub), 1); close();
  assert.deepEqual([timers.size, watchers.size, looks.size], [0, 0, 0], "nothing is left waiting");

  // saving was on and the session has run out: the window says that nothing is saved any more
  later(31); assert.equal(await login(hub), 1);
  hub.action("android-on"); await tick(); later();
  let sent = posts.length;
  session.removeItem("hfh:acct:android:pending"); local.removeItem("hfh:acct:android::asked");
  user = null; hub = await page();
  assert.equal(count(), 0);
  assert.match(hub.html(), /is not being saved/, "the account window says it before the next login in the game, too");
  assert.equal(await login(hub), 1, "saving has stopped: said at once");
  assert.match(hub.html(), /loaded on this device\. It is not being saved to your Hub account right now: you are signed out/);
  later();
  assert.equal(await login(hub), 0);
  later(8);
  assert.equal(await login(hub), 1, "and once a week");
  later();
  // turned on once more in another tab: this one is not told that it is off for a moment, and keeps what is waiting
  const events = [], put = local.setItem, drop = local.removeItem;
  local.setItem = (k, v) => { events.push(k); put(k, v); }; local.removeItem = k => { events.push("-" + k); drop(k); };
  user = {id:"c"}; const other = await page(); other.action("android-on"); await tick(); count(); sent = posts.length;
  local.setItem = put; local.removeItem = drop;
  assert.ok(events.includes("hfh:acct:android:c") && !events.includes("-hfh:acct:android:c"));
  user = null; hub = await page(); await login(hub); later(); count();
  user = {id:"c"}; hub = await page();
  assert.deepEqual([posts.length, count()], [sent, 1], "signed in again: loaded while nobody was signed in, so it may be somebody else's: asked, not sent");
  hub = await page(); assert.equal(count(), 1, "... again when the page was gone before anybody could read it");
  later(); hub = await page(); assert.equal(count(), 0, "... but only once");
  assert.match(hub.html(), /loaded while you were not signed in.*from now on is saved automatically.*Save it, too.*Not this version/, "saving is on: only this one is in question");
  hub.action("android-skip");
  assert.match(hub.html(), /Saved to your Hub account automatically.*Turn off/, "... and saving stays on");
  assert.equal(posts.length, sent);
  user = null; hub = await page(); await login(hub); later(); count(); user = {id:"c"}; hub = await page();
  assert.equal(count(), 1, "the next one is a new question");
  hub.action("android-on"); await tick();
  assert.deepEqual([posts.length, posts.at(-1).account], [sent + 1, "c"]);
  // answered: the window that is closed afterwards (or the three seconds) must not touch what is being sent
  later(31); user = {id:"g"}; hub = await page(); await login(hub); sent = posts.length;
  hub.action("android-on"); close(); await tick(); later();
  assert.deepEqual([posts.length, session.getItem("hfh:acct:android:pending")], [sent + 1, null], "answered and closed at once: sent once");
  user = null; hub = await page(); await login(hub); later(); count(); user = {id:"g"}; hub = await page(); assert.equal(count(), 1);
  sent = posts.length; const next = login(hub); close(); later(); await next;
  assert.deepEqual([posts.length, session.getItem("hfh:acct:android:pending")], [sent + 1, null], "the next login in the game while the question is open: sent once");
  hub.action("android-off"); user = {id:"c"}; hub = await page(); hub.action("android-on"); await tick(); count(); sent = posts.length - 1;
  user = null; hub = await page(); count(); later(8);
  assert.equal(await login(hub), 1, "it has run out once more: said again");
  user = {id:"d"}; hub = await page();
  assert.deepEqual([posts.length, count()], [sent + 1, 1], "somebody else signs in: asked for that Hub account");
  assert.match(hub.html(), /Save automatically/);
  later();

  // two Hub accounts that both save from this phone: what one has closed or was told says nothing about the other
  hub.action("android-on"); await tick();
  user = null; hub = await page(); await login(hub); later(); count();
  user = {id:"c"}; hub = await page(); assert.equal(count(), 1); later();
  hub = await page(); assert.equal(count(), 0);
  user = {id:"d"}; hub = await page(); assert.equal(count(), 1, "the other one is asked, too"); hub.action("android-skip");
  user = {id:"c"}; hub = await page(); user = null; hub = await page(); later(8); assert.equal(await login(hub), 1); later();
  user = {id:"d"}; hub = await page(); count(); user = null; hub = await page();
  assert.equal(count(), 1, "it has run out for the other one: said at once, although the first one was told a moment ago");
  later();
  // turned on in the account window after the question was closed: that saving has stopped is news all the same
  user = {id:"q"}; hub = await page(); count(); assert.equal(await login(hub), 1); later(1);
  hub.action("android-on"); await tick();
  user = null; hub = await page(); count(); assert.equal(await login(hub), 1); later();

  // logged out on purpose: no reminder that saving has stopped, and what comes now belongs to nobody
  user = {id:"d"}; hub = await page(); count(); sent = posts.length;
  hub.reset(); user = null; hub = await page(); count(); later(60);
  assert.equal(await login(hub), 1);
  assert.match(hub.html(), /no login needed/);
  user = {id:"d"}; hub = await page();
  assert.deepEqual([posts.length, count()], [sent, 1]);

  // the Hub did not answer when the page started (no internet for a moment)
  hub.reset(); user = null; win.HFHAccount = {on:false}; hub = await page(); count(); later(60);
  assert.equal(await login(hub), 0, "a guest cannot sign in now: no window");
  user = {id:"d"}; delete win.HFHAccount; hub = await page(); hub.action("android-on"); await tick(); count();
  user = null; win.HFHAccount = {on:false}; hub = await page();
  assert.equal(await login(hub), 0, "saving was on: no window either, there is nothing to do about it now");
  assert.match(hub.html(), /or the Hub does not answer/, "... the account window says it");
  for (let i = 0; i < 3; i++) {   // the network comes and goes
    sent = posts.length;
    user = {id:"d"}; delete win.HFHAccount; hub = await page();
    assert.deepEqual([posts.length, count()], [sent, 1], "the Hub is back: asked for what was loaded meanwhile");
    assert.match(hub.html(), /loaded while you were not signed in/); later();
    user = null; win.HFHAccount = {on:false}; hub = await page(); later(1);
    assert.equal(await login(hub), 0);
  }
  user = {id:"d"}; delete win.HFHAccount; hub = await page(); hub.action("android-skip"); count();
  user = null; hub = await page();
  assert.equal(await login(hub), 1, "then the session has really run out: said at once");
  // loaded while signed in, the upload failed and then the session ran out: sent when the same account is back
  user = {id:"d"}; hub = await page(); fail = true; await login(hub); fail = false;
  user = null; hub = await page(); later(); count(); sent = posts.length;
  user = {id:"d"}; hub = await page();
  assert.deepEqual([posts.length, count()], [sent + 1, 0]);
  // whoever has closed the question is not asked again after every failure
  user = {id:"x"}; hub = await page(); count(); assert.equal(await login(hub), 1); later();
  for (let i = 0; i < 3; i++) {
    user = null; win.HFHAccount = {on:false}; hub = await page(); await login(hub); later(1); count();
    user = {id:"x"}; delete win.HFHAccount; hub = await page();
    assert.equal(count(), 0);
  }
  user = {id:"d"}; hub = await page(); user = null; hub = await page(); count();
  later(8); assert.equal(await login(hub), 1);
  // nobody wants to be reminded of an account they no longer use: it can be turned off without signing in
  assert.match(hub.html(), /data-a="android-off">Turn off/);
  hub.action("android-off");
  assert.match(hub.html(), /no login needed/);
  assert.doesNotMatch(hub.html(), /android-off/);
  assert.equal(await login(hub), 0); later(29); assert.equal(await login(hub), 0, "the window was open a moment ago");
  user = {id:"d"}; hub = await page(); count(); sent = posts.length; await login(hub);
  assert.equal(posts.length, sent, "off is off, also when signed in again");
  hub.action("android-on"); await tick();
  // who saved before this note existed is noted with the next visit
  const saver = "hfh:acct:android:on";
  user = {id:"d"}; local.removeItem(saver); hub = await page(); count();
  assert.equal(local.getItem(saver), "d");
  // another Hub account that never turned it on: nothing has stopped when its session runs out
  user = {id:"h"}; hub = await page(); count();
  user = null; hub = await page(); await login(hub); count();
  assert.match(hub.html(), /no login needed/);

  // the Hub account is deleted: nothing of it stays on the device, and the same Discord account is asked again
  const kept = u => local.keys().filter(k => k.startsWith("hfh:acct:android:" + u) || k.startsWith("hfh:acct:android:on"));
  user = {id:"d"}; hub = await page(); await login(hub); count();
  assert.equal(kept("d").length > 2, true);
  hub.reset(true);
  assert.deepEqual(kept("d"), []);
  user = {id:"e"}; hub = await page();
  assert.equal(await login(hub), 1); later();
  hub.reset(true);
  assert.deepEqual(kept("e"), [], "... nor that it was asked");
  assert.equal(await login(hub), 1);
  hub.reset(true); later();
  assert.deepEqual(kept("e"), [], "... also when the window stood there for less than three seconds");
  assert.equal(await login(hub), 1);
  hub.action("android-off");
  assert.match(hub.html(), /Not saved to your Hub account automatically.*Auto-save future captures/, "answered: the question is gone");
  hub = await page(); count();
  assert.equal(await login(hub), 0, "no thanks: never again");
  user = null; hub = await page(); await login(hub); count();
  user = {id:"e"}; hub = await page();
  assert.equal(count(), 0, "... also when the account was loaded as a guest");
  assert.match(hub.html(), /Not saved to your Hub account automatically/);

  // the session ends while the question waits in the background: nobody was asked
  user = {id:"f"}; hub = await page(); see(false); count();
  assert.equal(await login(hub), 1);
  later(); user = null; see(true); later();
  assert.equal(local.getItem("hfh:acct:android:f:asked"), null);

  // storage that is full must not stop the hand-over, and the answers count until the page is closed
  const works = local.setItem;
  user = null; later(60); local.setItem = () => { throw new Error("full"); };
  hub = await page();
  assert.equal(await login(hub), 1);
  assert.doesNotThrow(() => later());
  assert.equal(await login(hub), 0);
  user = {id:"i"}; hub = await page(); count(); sent = posts.length;
  hub.action("android-on"); await tick(); await login(hub);
  assert.equal(posts.length, sent, "no player ID and no room for the number of this device: it would be a new game account each time");
  assert.match(hub.html(), /did not work.*Retry/);
  hub.offer({...cap, t:t++, game_uid:"77"}); await tick();
  assert.equal(posts.length, sent + 1);
  hub.action("android-off");
  assert.equal(await login(hub), 0, "no thanks counts, too");
  local.setItem = works; hub.action("android-on"); await tick(); await login(hub);
  assert.equal(posts.length, sent + 2, "there is room again");
  // full once more: turned off stays turned off, also after the page was loaded again
  local.setItem = () => { throw new Error("full"); };
  hub.action("android-off"); hub = await page(); await login(hub); count();
  assert.equal(posts.length, sent + 2);
  // turned on without room for it, and off in another tab that has room again: this tab stops as well
  hub.action("android-on"); await tick(); await login(hub); assert.equal(posts.length, sent + 4);
  const k = "hfh:acct:android:i"; works(k, "off"); heard.storage({key:k}); await login(hub);
  assert.equal(posts.length, sent + 4);

  // a browser that blocks the storage: the account window asks for html() before it opens
  local.getItem = local.setItem = local.removeItem = () => { throw new Error("blocked"); };
  user = null; session.removeItem("hfh:acct:android:pending"); hub = await page();
  assert.equal(hub.html(), "");
  // ... and logging out or deleting the account goes on after reset(), the account is gone from the page
  for (const removed of [false, true]) {
    user = {id:"g"}; hub = await page(); await login(hub);
    assert.ok(session.getItem("hfh:acct:android:pending"));
    assert.doesNotThrow(() => hub.reset(removed));
    assert.equal(session.getItem("hfh:acct:android:pending"), null);
  }
  user = null; hub = await page(); count();
  assert.equal(await login(hub), 1); close();
  assert.equal(await login(hub), 0, "asked once while the page is open");
}
console.log("Android sync OK: opt-in, inventory filter, retry, opt-out, guest login, account changes, one question a month");
