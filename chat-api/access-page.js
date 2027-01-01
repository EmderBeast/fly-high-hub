import { access, active } from "./access.js";
import { guides } from "./video-watch.js";
// Pages built here do not pass through _headers, so they carry the same rules themselves.
export const shield = {"content-security-policy":"frame-ancestors 'self'; base-uri 'self'; object-src 'none'","x-frame-options":"SAMEORIGIN","referrer-policy":"strict-origin-when-cross-origin","x-content-type-options":"nosniff"};
const headers = {"content-type":"text/html; charset=utf-8","cache-control":"private, no-store","vary":"Cookie, Authorization",...shield};
export function landing(state) {
  const goal = state.goal ?? 50;
  const destinations = {home:["/","Home"],cc:["/cc/","CC"],peak:["/peak/","Peak"],wiki:["/wiki/#players","Wiki"],me:["/me/","My cards"],pot:["/pot/","Potentials"],reso:["/reso/","Resonance"],scan:["/scan/","Scan"],com:["/com/","Community"],meta:["/client/meta/","Meta"],review:["/client/review/","Review"]};
  const links = Object.entries(destinations).filter(([k])=>state.features?.["hub."+k]).map(([, [url,label]])=>'<a href="'+url+'">'+label+'</a>').join("");
  const has = Number.isSafeInteger(state.points), n = has ? state.points : 0;
  const title = state.reason === "restricted" ? "This section is unavailable" : state.reason === "login" ? "Sign in with Discord" : state.reason === "client" ? "Connect your Windows client or Android app" :
    has && n<goal ? (goal-n)+" more "+(goal-n===1?"point":"points")+" to unlock the Hub" : "Could not check your points";
  const locked = Object.entries(destinations).filter(([k])=>!state.features?.["hub."+k]).map(([k,[,label]])=>{
    const why = state.denied?.includes("hub."+k) ? "Ask the owner for access" : title;
    return '<button disabled title="'+why+'">🔒 '+label+'<small>'+why+'</small></button>';
  }).join("");
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Help the sim · Fly High Hub</title>
<style>*{box-sizing:border-box}body{margin:0;background:#10111a;color:#fff;font:16px/1.5 system-ui}main{max-width:820px;margin:6vh auto;padding:20px}section{border:1px solid #ffc359;border-radius:20px;background:#221e25;padding:clamp(16px,4vw,36px);margin:24px 0}strong{font-size:21px;font-style:italic}b{color:#ffc359}h1{font-size:clamp(24px,5vw,36px);line-height:1.15}p{color:#d0d1dc}progress{width:100%;accent-color:#ffc359}nav{display:flex;flex-wrap:wrap;gap:10px}a,button{font:inherit;font-weight:650;border:1px solid #545366;border-radius:10px;background:#282938;padding:10px 14px;text-decoration:none;color:white;cursor:pointer}a:hover,button:hover{border-color:#ffc359}.primary{color:#241b18;background:#ffc359}section h2{font-size:19px;margin:24px 0 0}ol{color:#d0d1dc;padding-left:20px}li{margin:6px 0}a.text{border:none;background:none;padding:0;text-decoration:underline}footer{margin-top:24px}footer a{border:none;background:none;padding:0;text-decoration:underline}.locked{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}.locked button{font:600 15px system-ui;background:#1a1b24;border:1px solid #373846;color:#b1b1c2;padding:12px;border-radius:10px;text-align:left}.locked small{display:block;font:13px system-ui;color:#aaaabc;margin-top:6px}</style>
<main><strong><b>▰</b> Fly High Hub</strong><section><b>HELP THE SIM</b><h1>${title}</h1>
${has ? '<strong>'+n+' / '+goal+'</strong> confirmed points<progress aria-label="Confirmed points" max="'+goal+'" value="'+Math.min(goal,n)+'"></progress>' : ""}
<p>Use the same Discord account here and in the Windows client or the Android app (one of them is enough). In Help the sim, turn on “Join the rewards” and complete open tests. The Hub unlocks at ${goal} confirmed points across all weeks.</p>
<nav>${state.reason==="login"?'<a class="primary" href="/api/acct/login">Sign in with Discord</a>':""}<a class="primary" href="/client/tests/">See open tests</a><a href="/">Check again</a></nav>
<h2>Only a phone? That is enough</h2><ol><li>Install the <a class="text" href="/client/download/#android">Fly High Hub app</a> (Android, Global server).</li><li>In the app open <i>Me → gear → Make the simulator better</i>. Press <i>Connect my Hub account</i>, switch on <i>Send matches anonymously</i> and keep <i>Join the rewards</i> on.</li><li>Play one of the open tests in the game. The app sends the match itself.</li></ol></section>
${links ? "<h2>Available to you</h2><nav>"+links+"</nav>" : ""}
<h2>Free access</h2><nav><a href="/client/download/">Download client or app</a><a href="/wiki/#teambuilder">Team Builder</a><a href="/wiki/#exercising">Exercising Questions</a></nav>
<h2>Video guides</h2><nav>${guides.map(([id,t])=>'<a href="/v/'+id+'">▶ '+t+'</a>').join("")}</nav>
${locked ? '<h2>Locked</h2><div class="locked">'+locked+'</div>' : ''}
<footer><a href="/legal/">Privacy</a> · <a href="/status/">Service status</a>${has?' <button id="leave">Sign out</button>':""}</footer></main>
<script src="/hub/free.js"></script></html>`,{headers});
}
export async function page({request,env,next}) {
  if (!active(env, request)) return next();
  const wiki = /^\/wiki(?:\/|$)/.test(new URL(request.url).pathname);
  let state;
  try { state = await access(request,env); } catch { state = {reason:"offline"}; }
  const parts = new URL(request.url).pathname.split("/").filter(Boolean);
  const feature = "hub." + (parts[0]==="client" ? parts[1] : parts[0] || "home");
  const permitted = state.features?.[feature] ?? state.open;
  if (!permitted && !wiki) return landing(state.open || state.denied?.includes(feature) ? {...state,reason:"restricted"} : state);
  const original = await next();
  const h = new Headers(original.headers);
  h.set("cache-control","private, no-store");
  if (permitted) return new Response(original.body,{status:original.status,headers:h});
  const html = await original.text();
  if (!html.includes("<head>")) return landing(state);
  h.delete("content-length"); h.delete("etag"); h.delete("content-encoding");
  return new Response(html.replace("<head>",'<head><script src="/hub/free.js"></script>'),{headers:h});
}

// The CC and Peak simulators also load these files independently of the guide.
export async function potentialData({request, env, next}) {
  if (!active(env, request)) return next();
  const headers = {"cache-control":"private, no-store", vary:"Cookie, Authorization", "x-content-type-options":"nosniff"};
  let state;
  try { state = await access(request, env); }
  catch { return new Response(null, {status:503, headers}); }
  const uses = new URL(request.url).pathname.startsWith("/peak/") ? ["peak","pot"] : ["cc","peak","pot"];
  if (!uses.some(k => state.features?.["hub."+k] ?? state.open)) return new Response(null, {status:403, headers});
  const file = await next();
  const h = new Headers(file.headers);
  for (const [k,v] of Object.entries(headers)) h.set(k,v);
  return new Response(file.body, {status:file.status, headers:h});
}
