import {sessionUid,isAdmin,noTable} from "../chat-api/token.js";
import {reply} from "../chat-api/access.js";
import {readRules,valid,keys,goal,mods,defaultMods} from "../chat-api/access-rules.js";
import {adminHTML} from "../chat-api/access-ui.js";

export async function manage(db, body) {
  const personal = body?.id !== "*";
  if (!body || (personal && (typeof body.id !== "string" || !/^[1-9][0-9]{16,19}$/.test(body.id)))) return reply({error:"Discord-ID prüfen."},400);
  const subject = personal ? "d"+body.id : "*";
  const user = personal ? await db.prepare("SELECT name FROM users WHERE id=?1").bind(subject).first() : null;
  if (personal && !user) return reply({error:"Dieses Konto muss sich zuerst einmal im Hub anmelden."},404);
  if (body.action === "save") {
    if (!valid(body,personal)) return reply({error:"Ungültige Eingabe."},400);
    const order = personal ? undefined : body.topMods ?? (await readRules(db,subject)).global.topMods ?? defaultMods;
    const config = JSON.stringify(personal ? {exempt:body.exempt,flags:body.flags} : {goal:body.goal,flags:body.flags,topMods:order});
    await db.prepare("CREATE TABLE IF NOT EXISTS access_rules(uid TEXT PRIMARY KEY, config TEXT NOT NULL, rev INTEGER NOT NULL)").run();
    await db.prepare("CREATE TRIGGER IF NOT EXISTS access_cleanup AFTER DELETE ON users BEGIN DELETE FROM access_rules WHERE uid=OLD.id; END").run();
    const res = body.rev===0 ?
      await db.prepare("INSERT OR IGNORE INTO access_rules(uid,config,rev) SELECT ?1,?2,1 WHERE ?1='*' OR EXISTS(SELECT 1 FROM users WHERE id=?1)").bind(subject,config).run() :
      await db.prepare("UPDATE access_rules SET config=?2,rev=rev+1 WHERE uid=?1 AND rev=?3").bind(subject,config,body.rev).run();
    if (!res.meta.changes) return reply({error:"Inzwischen geändert. Bitte neu laden."},409);
  } else if (body.action!=="load") return reply({error:"Unbekannte Aktion."},400);
  const {global,person}=await readRules(db,subject);
  const list=await db.prepare("SELECT uid,name FROM access_rules JOIN users ON id=uid WHERE config != ?1 ORDER BY name LIMIT 500").bind('{"exempt":false,"flags":{}}').all().catch(noTable({results:[]}));
  return reply({id:body.id,name:user?.name,rule:personal?person:global,goal:global.goal??goal,keys,mods,topMods:global.topMods??defaultMods,global:global.flags,list:list.results.map(x=>[x.uid.slice(1),x.name])});
}
export async function onRequest({request,env}) {
  const db=env.ACCOUNTS_DB;
  const uid=await sessionUid(request,db);
  // Only the project owner. Delegated support and review roles cannot grant access.
  if (!await isAdmin(uid,{})) return reply({error:"Nur für den angemeldeten Inhaber."},403);
  if (request.method==="GET") return new Response(adminHTML,{headers:{"content-type":"text/html; charset=utf-8","cache-control":"private, no-store","content-security-policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'","referrer-policy":"no-referrer"}});
  if(request.method!=="POST" || request.headers.get("origin")!==new URL(request.url).origin || request.headers.get("content-type")!=="application/json") return reply({},403);
  const text=await request.text();
  if(text.length>10000) return reply({},413);
  let body;
  try { body=JSON.parse(text); } catch { return reply({},400); }
  return manage(db,body);
}
