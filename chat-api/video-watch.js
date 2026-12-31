// Watching a free video (video-free.js) without access to the Hub: /v/<id> and /p/<tab> then play it themselves instead of sending
// people to the Hub, which would only show them "Help the sim".
import {active,access} from "./access.js";
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export async function hubOpen(request,env,feature="hub.home") {
  if(!active(env,request))return true;
  try{const s=await access(request,env);return s.features?.[feature] ?? !!s.open;}catch{return false;}
}
export const guides = [["beginner-2026-12-13-v2","Beginner start guide"],["cc-guide-4.63.298-v2","Club Contest guide"],["peak-guide-2026-12-13-v2","Peak guide"],["f2p-2026-12-13","F2P guide"]];
export const watch = ({title,video,img}) => `<main style="max-width:960px;margin:0 auto"><h1 style="font-size:1.4em">${esc(title)}</h1>
<video controls playsinline preload="metadata" poster="${esc(img)}" src="${esc(video)}" style="width:100%;aspect-ratio:16/9;background:#000;border-radius:12px"></video>
<p>Fly High Hub by Emder. Your own matches unlock the simulators, a phone is enough: <a style="color:#ffb545" href="/client/tests/">Help the Sim</a></p>
<p>More guides: ${guides.map(([id,t])=>`<a style="color:#ffb545" href="/v/${id}">${t}</a>`).join(" · ")}</p></main>`;
