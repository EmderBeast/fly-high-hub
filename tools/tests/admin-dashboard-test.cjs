const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');

(async () => {
  const {onRequest, dashboard} = await import('../../functions/admin.js');
  const request = new Request("https://hub.test/admin");
  let reads = 0;
  const db = {prepare(sql) {
    assert.match(sql,/FROM sessions/);
    reads++;
    return {bind:()=>({first:async()=>({uid:"support",expires:Date.now()+60000})})};
  }};
  const env = {ACCOUNTS_DB:db,CLIENT_ADMINS:"support",CAP_ADMINS:"support"};
  for (const [req,code] of [[request,403],[new Request(request,{headers:{cookie:"hfh_s=test"}}),403],[new Request(request,{method:"POST"}),405]]) {
    const r = await onRequest({request:req,env});
    assert.equal(r.status,code);
    assert.match(r.headers.get("cache-control"),/no-store/);
    assert.doesNotMatch(await r.text(),/st_proofs|client\/review/);
  }
  assert.equal(reads,1);
  assert.match(dashboard(null),/nicht verfügbar/);
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const p = await browser.newPage();
    await p.setContent(dashboard({waiting:7,unclear:12}));
    assert.match(await p.locator(".bar").innerText(),/7 noch ungeprüft · 12 zurückgestellt/);
    const paths = await p.locator("section a").evaluateAll(links=>links.map(a=>a.getAttribute("href").split("#")[0]));
    assert.equal(new Set(paths).size,10);
    for(const url of paths) assert.ok(fs.existsSync(url==="/access-admin"?"functions/access-admin.js":"."+url+"index.html"),url);
    for(const width of [320,390,1440]){
      await p.setViewportSize({width,height:800});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
  } finally {await browser.close();}
  console.log("Admin dashboard OK");
})().catch(err=>{console.error(err);process.exitCode=1;});
