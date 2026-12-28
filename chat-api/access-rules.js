import { noTable } from "./token.js";
export const groups = {
  Discord: ["channels","bot"],
  Hub: "home cc peak wiki me pot reso scan com meta review".split(" "),
  Client: "mods cosmetics matches ccopt nextstep tidy clips perf dailies tools feedback hud social chat wars stats diary history runs diamonds pulls remind save today launcher overview deals private_global private_jp".split(" "),
  Overlays: "score morale morale_total last_action ping clock peak_odds blocks cc_block_players cc_compare cc_receive cc_attack cc_score cc_morale cc_rallies cc_ukai cc_korai perf peak_counter peak_spec reminders exercise".split(" ")
};
export const keys = Object.entries(groups).flatMap(([group, list]) => list.map(k => ({Discord:"discord",Hub:"hub",Client:"client",Overlays:"hud"}[group])+"."+k));
export const defaultMods = ["cc_ukai","exercise","deals"];
export const mods = ["exercise","deals","hud","cc_all","fps","buffer","hotkeys","garena_hud",...groups.Overlays.filter(k=>!["exercise","peak_counter","peak_spec","reminders"].includes(k))];
export const goal = 50;
export async function readRules(db,uid) {
  const rows = await db.prepare("SELECT uid,config,rev FROM access_rules WHERE uid IN ('*',?1)").bind(uid || "*").all().catch(noTable({results:[]}));
  const rule = id => {
    const row = rows.results.find(r=>r.uid===id);
    return row ? {...JSON.parse(row.config),rev:row.rev} : {rev:0,flags:{}};
  };
  return {global:rule("*"),person:rule(uid)};
}
export function decide(global,person,points,used) {
  const target = global.goal ?? goal;
  const exempt = person.exempt === true;
  const open = exempt || (used && points >= target);
  const features = {}, denied = [];
  for (const k of keys) {
    // A personal switch takes priority over the general switch and the points rule.
    const value = person.flags[k] ?? global.flags[k];
    features[k] = value ?? open;
    if (value === false) denied.push(k);
  }
  return {goal:target,exempt,open,features,denied,reason:open?"":!used?"client":"points"};
}
export function valid(obj,personal) {
  return obj && typeof obj==="object" && Number.isSafeInteger(obj.rev) && obj.rev>=0 &&
    (personal ? typeof obj.exempt==="boolean" : Number.isSafeInteger(obj.goal) && obj.goal>=0 && obj.goal<=1000000) &&
    (obj.topMods===undefined || (!personal && Array.isArray(obj.topMods) && obj.topMods.length<=3 &&
      new Set(obj.topMods).size===obj.topMods.length && obj.topMods.every(k=>mods.includes(k)))) &&
    obj.flags && typeof obj.flags==="object" && !Array.isArray(obj.flags) &&
    Object.entries(obj.flags).every(([k,v])=>keys.includes(k) && typeof v==="boolean");
}

// Bot-only. Return only eligibility, never a point history or account details.
export async function discordAccess(db, after="") {
  const {global} = await readRules(db,null);
  const fields = "SELECT u.id, s.uid IS NOT NULL AS used, COALESCE((SELECT SUM(pts) FROM st_ledger WHERE uid=u.id),0) AS pts, ";
  const tail = " WHERE u.id > ?1 AND u.id LIKE 'd%' ORDER BY u.id LIMIT 501";
  const base = " FROM users u LEFT JOIN st_status s ON s.uid=u.id";
  const rows = await db.prepare(fields+"r.config"+base+" LEFT JOIN access_rules r ON r.uid=u.id"+tail).bind(after).all()
    .catch(async e=>{if(!/no such table.*access_rules/i.test(e.message))throw e;return db.prepare(fields+"NULL AS config"+base+tail).bind(after).all()});
  const channels=[],bot=[],beta=[];
  for(const row of rows.results.slice(0,500)){
    const id=row.id.slice(1);
    if(!/^[1-9][0-9]{16,19}$/.test(id)) continue;
    const {features}=decide(global,row.config?JSON.parse(row.config):{flags:{}},Math.max(0,row.pts),!!row.used);
    if(row.pts>=300)beta.push(id);
    if(features["discord.channels"])channels.push(id);
    if(features["discord.bot"])bot.push(id);
  }
  return {goal:global.goal??goal,channels,bot,beta,next:rows.results.length>500?rows.results[499].id:""};
}
