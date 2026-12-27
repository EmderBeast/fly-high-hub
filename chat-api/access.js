import { sessionUid, tokenUid } from "./token.js";

export const goal = 50;
export const minimum = "1.2.76";
// Switch only after the stable download and its signature have been verified.
export const active = env => env?.HFH_ACCESS === "enabled";
export function supported(value) {
  if (!/^(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})$/.test(value || "")) return false;
  const min = minimum.split(".").map(Number);
  for (const [i,n] of value.split(".").map(Number).entries()) if (n !== min[i]) return n > min[i];
  return true;
}
export async function access(request, env) {
  const db = env.ACCOUNTS_DB;
  const client = request.headers.has("authorization");
  const base = { active: active(env), minimum, goal, open:false };
  const uid = client ? await tokenUid(request, db) : await sessionUid(request, db);
  if (!uid) return { ...base, reason:"login" };
  if (client && !supported(request.headers.get("x-hfh-version"))) return { ...base, reason:"update" };
  const row = await db.prepare("SELECT EXISTS(SELECT 1 FROM st_status WHERE uid=?1) AS used, COALESCE((SELECT SUM(pts) FROM st_ledger WHERE uid=?1),0) AS points").bind(uid).first();
  const points = Math.max(0, row.points);
  const reason = !row.used ? "client" : points < goal ? "points" : "";
  return { ...base, points, reason, open:!reason };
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
  if (!active(env) || !protectedPath(request)) return null;
  const decision = await access(request,env);
  return decision.open ? null : reply({...decision,error:decision.reason},decision.reason === "update" ? 426 : 403);
}
