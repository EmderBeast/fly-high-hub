import {active,access} from "./access.js";
import {sessionUid,noTable} from "./token.js";
export async function videoAllowed(request,env) {
  if(!active(env,request))return true;
  const db=env.ACCOUNTS_DB;
  const uid=await sessionUid(request,db);
  if(!uid || request.headers.has("authorization"))return false;
  // While the bot reports who holds the Discord role ('*' marks a fresh report), the role counts too. Without a report nobody would
  // have it, not even with enough points, so then the points alone decide.
  const now=Date.now(), until=async id=>(await db.prepare("SELECT until_ms FROM sim_access_role WHERE uid=?1").bind(id).first().catch(noTable()))?.until_ms>now;
  if(await until("*") && !await until(uid))return false;
  return (await access(request,env)).features?.["discord.channels"]===true;
}
// Only called by the authenticated Discord sync. Each complete snapshot replaces the previous one.
export async function recordRoles(db,ids) {
  if(!Array.isArray(ids)||ids.length>2500||ids.some(x=>typeof x!=="string"||!/^[1-9][0-9]{16,19}$/.test(x)))return false;
  await db.prepare("CREATE TABLE IF NOT EXISTS sim_access_role(uid TEXT PRIMARY KEY,until_ms INTEGER NOT NULL)").run();
  await db.batch([db.prepare("DELETE FROM sim_access_role"),db.prepare("INSERT INTO sim_access_role SELECT DISTINCT 'd'||value,?1 FROM json_each(?2) UNION SELECT '*',?1").bind(Date.now()+900000,JSON.stringify(ids))]);
  return true;
}
