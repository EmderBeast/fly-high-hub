import { sessionUid, tokenUid } from "./token.js";

import { defaultMods, goal, readRules, decide } from "./access-rules.js";
export { goal };
export const minimum = "1.2.77";
// Stable 1.2.77 is available. Keep local and preview deployments opt-in.
export function active(env, request) {
  if (env?.HFH_ACCESS === "disabled") return false;
  return env?.HFH_ACCESS === "enabled" ||
    (!!request?.cf && new URL(request.url).hostname === "fly-high-hub.pages.dev");
}
export function supported(value) {
  if (!/^(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})$/.test(value || "")) return false;
  const min = minimum.split(".").map(Number);
  for (const [i,n] of value.split(".").map(Number).entries()) if (n !== min[i]) return n > min[i];
  return true;
}
export async function access(request, env) {
  const db = env.ACCOUNTS_DB;
  const client = request.headers.has("authorization");
  const base = { active: active(env, request), minimum, goal, open:false };
  const uid = client ? await tokenUid(request, db) : await sessionUid(request, db);
  const {global,person} = await readRules(db,uid);
  base.goal = global.goal ?? goal;
  base.topMods = global.topMods ?? defaultMods;
  if (!uid) return { ...base, reason:"login" };
  if (client && !supported(request.headers.get("x-hfh-version"))) return { ...base, reason:"update" };
  const row = await db.prepare("SELECT EXISTS(SELECT 1 FROM st_status WHERE uid=?1) AS used, COALESCE((SELECT SUM(pts) FROM st_ledger WHERE uid=?1),0) AS points").bind(uid).first();
  const points = Math.max(0, row.points);
  return { ...base, points, ...decide(global,person,points,!!row.used) };
}
export function protectedPath(request) {
  if (["OPTIONS","DELETE"].includes(request.method)) return false;
  const path = decodeURIComponent(new URL(request.url).pathname).replace(/\/+/g,"/");
  return /^\/api\/(chat|com|stats|share|client\/(board|coach|chat|duel|social|people|review|wars|profile))($|\/)/i.test(path);
}
export function reply(body,status=200) {
  return Response.json(body,{status,headers:{"cache-control":"private, no-store","vary":"Authorization, Cookie, X-HFH-Version"}});
}
export async function deny(request,env) {
  if (!active(env, request) || !protectedPath(request)) return null;
  const decision = await access(request,env);
  const [,area,item] = decodeURIComponent(new URL(request.url).pathname).toLowerCase().replace(/\/+/g,"/").split("/").slice(1);
  const feature = area==="client" ? "client."+({board:"wars",coach:"ccopt",duel:"social",people:"chat",profile:"social"}[item] || item)
    : ({chat:"client.chat",com:"hub.com",stats:"client.stats",share:"hub.cc"}[area]);
  const ok = decision.features?.[feature] ?? decision.open;
  if (!ok && decision.open) decision.reason="restricted";
  return ok ? null : reply({...decision,error:decision.reason},decision.reason === "update" ? 426 : 403);
}
