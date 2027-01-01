import assert from "node:assert/strict";
import { fakeD1, sha256 } from "./d1.mjs";
import { access, deny, supported } from "../../chat-api/access.js";
const { db,raw } = fakeD1({slow:false});
const env = { ACCOUNTS_DB: db, HFH_ACCESS:"enabled" };
raw.exec("CREATE TABLE st_ledger(uid,pts); CREATE TABLE st_status(uid); CREATE TABLE sessions(th,uid,expires); CREATE TABLE users(id); CREATE TABLE client_tokens(id,uid,th,seen); INSERT INTO users VALUES('a'); INSERT INTO st_ledger VALUES('a',100),('a',-51),('b',900);");
const token = "example-test".repeat(3);
raw.prepare("INSERT INTO sessions VALUES(?,?,?)").run(await sha256("sample"),"a",Date.now()+60000);
raw.prepare("INSERT INTO client_tokens VALUES(?,?,?,?)").run(1,"a",await sha256(token),Date.now());
const req = (headers={},p="client/board") => new Request("https://example.test/api/"+p,{headers});
const cookie = {cookie:"hfh_s=sample"};
const client = version => req({authorization:"Bearer "+token,"x-hfh-version":version});
for (const path of ["client/tests","client/access","client/link/start","acct/login","client/simdata","client/logout","client/devices/revoke","client/status"]) assert.equal(await deny(req({},path),env),null);
assert.equal(await deny(req(),{}),null);
const prod = headers => Object.assign(new Request("https://fly-high-hub.pages.dev/api/client/board",{headers}),{cf:{}});
const live = {ACCOUNTS_DB:db};
assert.equal((await deny(prod(),live)).status,403);
assert.equal((await access(prod(),live)).active,true);
assert.equal(await deny(prod(),{...live,HFH_ACCESS:"disabled"}),null);
assert.equal(await deny(Object.assign(req(),{cf:{}}),live),null);
assert.equal((await deny(req(),env)).status,403);
assert.equal((await access(req(cookie),env)).reason,"client");
raw.exec("INSERT INTO st_status VALUES('a')");
assert.equal((await access(req(cookie),env)).points,49);
import {onRequest as ccData} from "../../functions/pot/data.js.js";
import {onRequest as peakData} from "../../functions/peak/peak-pot-data.js.js";
const datasets = [[ccData,"pot/data.js"], [peakData,"peak/peak-pot-data.js"]];
const dataRequest = ([serve,path],headers) => serve({env,request:new Request("https://example.test/"+path+"?v=3",{headers}),next:()=>new Response("recommendations")});
for (const pair of datasets) {
  for (const headers of [{},cookie]) {
    const blocked = await dataRequest(pair, headers);
    assert.equal(blocked.status,403);
    assert.equal(await blocked.text(),"");
  }
}
for(const key of ["client.private_global","client.private_jp"]) {
  assert.equal((await access(req(cookie),env)).features[key],false);
  assert.equal((await access(req(),env)).features,undefined);
}
assert.equal((await deny(prod(cookie),live)).status,403);
assert.equal((await deny(client("1.2.77"),env)).status,403);
raw.exec("INSERT INTO st_ledger VALUES('a',1)");
for (const pair of datasets) {
  const allowed = await dataRequest(pair,cookie);
  assert.equal(allowed.headers.get("cache-control"),"private, no-store");
  assert.equal(await allowed.text(),"recommendations");
}
assert.equal(await deny(req(cookie),env),null);
assert.equal(await deny(prod(cookie),live),null);
for (const version of ["","1.2.76","1.2.75","1.2.77-dev","x","1.2.7"]) assert.equal((await deny(client(version),env)).status,426);
for (const version of ["1.2.77","1.2.100","2.0.0"]) assert.equal(await deny(client(version),env),null);
assert.equal(supported(null),false);
import {manage,onRequest} from "../../functions/access-admin.js";
import {page} from "../../chat-api/access-page.js";
raw.exec("ALTER TABLE users ADD COLUMN name TEXT");
const id="1".repeat(18), uid="d"+id;
raw.prepare("INSERT INTO users VALUES(?,?)").run(uid,"Example");
assert.equal((await onRequest({request:req(cookie),env})).status,403);
assert.equal((await onRequest({request:req(),env})).status,403);
import {discordAccess} from "../../chat-api/access-rules.js";
assert.deepEqual((await discordAccess(db)).channels,[]);
const defaults={action:"save",id:"*",rev:0,goal:80,flags:{"client.wars":false,"hud.cc_score":true}};
assert.equal((await manage(db,{...defaults,goal:-1})).status,400);
assert.equal((await manage(db,{...defaults,flags:{"client.settings":false}})).status,400);
assert.deepEqual((await access(req(cookie),env)).topMods,["cc_ukai","exercise","deals"]);
for(const topMods of [["exercise","exercise"],["bogus"],["cc_ukai","hud","score","exercise"],null])
  assert.equal((await manage(db,{...defaults,topMods})).status,400);
defaults.topMods=["deals","exercise","cc_ukai"];
assert.equal((await manage(db,defaults)).status,200);
assert.deepEqual((await access(req(cookie),env)).topMods,defaults.topMods);
assert.equal((await manage(db,defaults)).status,409);
assert.equal((await access(req(cookie),env)).goal,80);
assert.equal((await deny(req(cookie),env)).status,403);
raw.prepare("UPDATE sessions SET uid=?").run(uid);
const save={action:"save",id,rev:0,exempt:true,flags:{"client.wars":true,"hub.peak":false,"hud.clock":false}};
const saved=await (await manage(db,save)).json();
assert.equal(saved.list.length,1);
import {videoAllowed,recordRoles} from "../../chat-api/video-access.js";
// Nobody reports the Discord roles yet: the points (here an exemption) decide, a visitor without account stays out
assert.equal(await videoAllowed(req(cookie),env),true);
assert.equal(await videoAllowed(req(),env),false);
assert(await recordRoles(db,[]));
assert.equal(await videoAllowed(req(cookie),env),false);
import {onRequest as videoPage} from "../../functions/v/[id].js";
const watch=headers=>videoPage({request:req(headers),params:{id:"test"},env});
const deniedPage=await watch(cookie);
assert.equal(deniedPage.status,403);
assert.match(await deniedPage.text(),/Sim Access/);
assert.match(await (await watch({})).text(),/Sign in with Discord/);
for (const part of ["clip.mp4","clip.ts","index.m3u8"]){
  const r=await videoFile({request:new Request("https://example.test/wiki/vid/"+part,{headers:{...cookie,range:"bytes=0-8"}}),env});
  assert.equal(r.status,403);assert.equal(await r.text(),"");
}
assert(await recordRoles(db,[id]));
assert.equal((await watch(cookie)).status,302);
assert.equal(await videoAllowed(req(cookie),env),true);
import {onRequest as videoFile} from "../../functions/wiki/vid/[[path]].js";
for(const path of ["x.mp4","x/f.m3u8","x/1.ts","dc/x/1.mp4"]){
 const request=new Request("https://example.test/wiki/vid/"+path,{headers:{Range:"bytes=0-4"}});
 assert.equal((await videoFile({request,env})).status,403);
}
raw.prepare("INSERT INTO st_ledger VALUES(?,?)").run(uid,299);
assert.deepEqual((await discordAccess(db)).beta,[]);
raw.prepare("INSERT INTO st_ledger VALUES(?,?)").run(uid,1);
assert.deepEqual((await discordAccess(db)).beta,[id]);
raw.prepare("DELETE FROM st_ledger WHERE uid=?").run(uid);
assert.equal(await videoAllowed(req(),env),false);
assert(await recordRoles(db,[]));
assert.equal(await videoAllowed(req(cookie),env),false);
raw.exec("UPDATE sim_access_role SET until_ms=1");   // report too old
assert.equal(await videoAllowed(req(cookie),env),true);
assert.deepEqual(await discordAccess(db),{goal:80,channels:[id],bot:[id],beta:[],next:""});
assert.equal(await deny(req(cookie),env),null);
const state=await access(req(cookie),env);
assert.equal(state.points,0);
assert.equal(state.features["hud.clock"],false);
assert.equal(state.features["hud.cc_score"],true);
assert.equal(state.features["client.private_jp"],true);
const route=path=>page({request:new Request("https://example.test/"+path,{headers:cookie}),env,next:()=>new Response("passed")}).then(x=>x.text());
assert.equal(await route("cc/"),"passed");
assert.match(await route("peak/"),/unavailable/);
assert.equal((await manage(db,{...save,rev:1,exempt:false,flags:{"hub.cc":true,"discord.bot":true}})).status,200);
assert.equal(await route("cc/"),"passed");
assert.equal((await deny(req(cookie),env)).status,403);
assert.equal((await access(req(cookie),env)).open,false);
assert.equal(await videoAllowed(req(cookie),env),false);   // no report and not enough points
assert.deepEqual(await discordAccess(db),{goal:80,channels:[],bot:[id],beta:[],next:""});
raw.prepare("DELETE FROM users WHERE id=?").run(uid);
assert.equal(raw.prepare("SELECT count(*) n FROM access_rules WHERE uid=?").get(uid).n,0);
raw.exec("DELETE FROM sessions");
assert.equal((await deny(req(cookie),env)).status,403);
// pages the gate builds itself carry the same rules as every file
const { landing } = await import("../../chat-api/access-page.js");
const lock = landing({reason:"login",features:{}});
for (const [k,v] of [["x-frame-options","SAMEORIGIN"],["referrer-policy","strict-origin-when-cross-origin"],["x-content-type-options","nosniff"],["content-security-policy","frame-ancestors 'self'; base-uri 'self'; object-src 'none'"]]) assert.equal(lock.headers.get(k),v);
const hard = /^\/\*\n((?:  .+\n)+)/m.exec((await import("node:fs")).readFileSync(new URL("../../_headers",import.meta.url),"utf8"))[1];
for (const k of ["content-security-policy","x-frame-options","referrer-policy"]) assert.equal(new RegExp("^  "+k+": (.+)$","im").exec(hard)[1],lock.headers.get(k));
raw.close();
console.log("Access checks passed");
