import { access, active, goal } from "./access.js";
const headers = {"content-type":"text/html; charset=utf-8","cache-control":"private, no-store","vary":"Cookie, Authorization","x-content-type-options":"nosniff"};
export function landing(state) {
  const has = Number.isSafeInteger(state.points), n = has ? state.points : 0;
  const title = state.reason === "login" ? "Sign in with Discord" : state.reason === "client" ? "Connect your Windows client" :
    has ? (goal-n)+" more "+(goal-n===1?"point":"points")+" to unlock the Hub" : "Could not check your points";
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Help the sim · Fly High Hub</title>
<style>*{box-sizing:border-box}body{margin:0;background:#10111a;color:#fff;font:16px/1.5 system-ui}main{max-width:820px;margin:6vh auto;padding:20px}section{border:1px solid #ffc359;border-radius:20px;background:#221e25;padding:clamp(16px,4vw,36px);margin:24px 0}strong{font-size:21px;font-style:italic}b{color:#ffc359}h1{font-size:clamp(24px,5vw,36px);line-height:1.15}p{color:#d0d1dc}progress{width:100%;accent-color:#ffc359}nav{display:flex;flex-wrap:wrap;gap:10px}a,button{font:inherit;font-weight:650;border:1px solid #545366;border-radius:10px;background:#282938;padding:10px 14px;text-decoration:none;color:white;cursor:pointer}a:hover,button:hover{border-color:#ffc359}.primary{color:#241b18;background:#ffc359}footer{margin-top:24px}footer a{border:none;background:none;padding:0;text-decoration:underline}</style>
<main><strong><b>▰</b> Fly High Hub</strong><section><b>HELP THE SIM</b><h1>${title}</h1>
${has ? '<strong>'+n+' / '+goal+'</strong> confirmed points<progress aria-label="Confirmed points" max="'+goal+'" value="'+Math.min(goal,n)+'"></progress>' : ""}
<p>Use the same Discord account here and in the Windows client. In Help the sim, turn on “Join the rewards” and complete open tests. The Hub unlocks at 50 confirmed points across all weeks.</p>
<nav>${state.reason==="login"?'<a class="primary" href="/api/acct/login">Sign in with Discord</a>':""}<a class="primary" href="/client/tests/">Help the sim →</a><a href="/">Check again</a></nav></section>
<h2>Free access</h2><nav><a href="/client/download/">Download client</a><a href="/wiki/#teambuilder">Team Builder</a><a href="/wiki/#exercising">Exercising Questions</a></nav>
<footer><a href="/legal/">Privacy</a> · <a href="/status/">Service status</a>${has?' <button id="leave">Sign out</button>':""}</footer></main>
<script src="/hub/free.js"></script></html>`,{headers});
}
export async function page({request,env,next}) {
  if (!active(env)) return next();
  const wiki = new URL(request.url).pathname.startsWith("/wiki/");
  let state;
  try { state = await access(request,env); } catch { state = {reason:"offline"}; }
  if (!state.open && !wiki) return landing(state);
  const original = await next();
  const h = new Headers(original.headers);
  h.set("cache-control","private, no-store");
  if (state.open) return new Response(original.body,{status:original.status,headers:h});
  const html = await original.text();
  if (!html.includes("<head>")) return landing(state);
  h.delete("content-length"); h.delete("etag"); h.delete("content-encoding");
  return new Response(html.replace("<head>",'<head><script src="/hub/free.js"></script>'),{headers:h});
}
