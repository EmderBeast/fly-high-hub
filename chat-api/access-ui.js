export const adminHTML = `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Zugänge · Fly High Hub</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#101118;color:#eeeef6;font:16px/1.5 system-ui}main{max-width:980px;margin:auto;padding:28px 16px 0}
a,small{color:#ffb446}h1{font-size:clamp(28px,5vw,40px);margin:8px 0}h2{font-size:21px;margin:12px 0}
section,details,footer{background:#1b1c28;border:1px solid #35364a;border-radius:14px;padding:14px;margin:12px 0}
button,select,input{font:inherit;background:#101118;color:inherit;padding:9px 12px;border:1px solid #53556a;border-radius:9px;max-width:100%}button,select,summary{cursor:pointer}button:disabled{opacity:.55}
button.primary{background:#ffb446;color:#17151a;font-weight:700}input:focus,select:focus{outline:2px solid #ffb446}
p{color:#bfc0d2;margin:8px 0}.row,footer,label{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
label,footer{justify-content:space-between}label{border-top:1px solid #333445;padding:9px 0}summary{font-weight:bold;padding:6px}footer{position:sticky;bottom:6px;box-shadow:0 0 25px #101118}
#notice{flex:1;min-width:120px}select[data-mode="yes"]{color:#77e4b7}select[data-mode="no"]{color:#ff969e}input[type=checkbox]{width:21px;height:21px;accent-color:#ffb446}
</style><main><small>FLY HIGH HUB &nbsp; / &nbsp; VERWALTUNG</small>
<h1>Zugänge verwalten</h1>
<section><div class="row"><button id="all">Alle Nutzer</button><input id="uid" inputmode="numeric" placeholder="Discord-ID" aria-label="Discord-ID" maxlength="20"><button id="find">Konto laden</button><select id="known" aria-label="Gespeicherte Ausnahmen"></select></div>
<p>Eine Person muss sich einmal mit Discord am Hub angemeldet haben. Ihre ID findest du in Discord über „Benutzer-ID kopieren“.</p></section>
<div id="editor" hidden><section><h2 id="who"></h2><div id="featured"><h3>Top-Mods für alle</h3><p>Die Auswahl steht im Windows-Client ab 1.2.78 ganz oben. Die Schalter und Zugangsrechte bleiben unverändert.</p><div class="row" id="ranks"></div></div><label id="threshold">Help the Sim · bestätigte Punkte <input id="goal" type="number" min="0" max="1000000" step="1" required></label>
<label id="exception">Von der Punkte- und Clientpflicht befreien <input type="checkbox" id="exempt"></label>
<p id="info"></p><p>Einzelne Schalter haben Vorrang. „Standard“ übernimmt die allgemeine Einstellung. „An“ und „Aus“ gelten unabhängig von der Punktzahl. Für beide privaten Server gilt ebenfalls die Punktegrenze. Die Schalter betreffen den Start im Client.</p>
<p>Download, Anmeldung, Einstellungen, Help the Sim, Team Builder und Exercising Questions bleiben erreichbar.</p>
<button id="reset">Alle Schalter auf Standard</button></section><div id="groups"></div></div>
<footer><span id="notice" role="status"></span><button class="primary" id="save" disabled>Speichern</button></footer></main>
<script>
const $=id=>document.getElementById(id);
let data, dirty=false,busy=false;
const names={cc_ukai:"Ukai-Buff",exercise:"Exercising-Antworten",cc_all:"Alle Spielmodi",fps:"FPS",buffer:"Clip-Puffer",hotkeys:"Tastenkürzel",garena_hud:"Garena-HUD",cc_korai:"Korai",cc_receive:"CC Annahme",cc_attack:"CC Angriff",cc_score:"CC Punkte",cc_compare:"CC Vergleich",cc_rallies:"CC Ballwechsel",cc_morale:"CC Moral",cc_block_players:"CC Blockspieler",blocks:"Blocks",score:"Punkte",morale:"Moral",morale_total:"Gesamtmoral",last_action:"Letzte Aktion",clock:"Uhr",ping:"Ping",peak_odds:"Peak-Chancen",channels:"Simulator-Kanäle",bot:"Discord-Bot",home:"Startseite",cc:"CC-Simulator",peak:"Peak-Simulator",wiki:"Wiki",pot:"Potentials",reso:"Resonance",com:"Community",me:"Meine Karten",ccopt:"Team Coach",private_global:"Private Server · Global",private_jp:"Private Server · JP",hud:"HUD bearbeiten",deals:"Garden Deals",wars:"Club",tidy:"Potentials",perf:"Performance",remind:"Erinnerungen",pulls:"Pull Planner",save:"Save for",overview:"Account",nextstep:"Next step",scan:"Scan",review:"Review",meta:"Meta"};
function render(d){
 data=d;dirty=false;$("editor").hidden=false;
 const personal=d.id!=="*";
 $("who").textContent=personal?d.name+" · "+d.id:"Alle Nutzer";
 $("threshold").style.display=personal?"none":"flex";$("exception").style.display=personal?"flex":"none";
 $("featured").hidden=personal;
 $("ranks").replaceChildren();
 if(!personal)for(let i=0;i<3;i++){
   const label=document.createElement("label"),s=document.createElement("select");
   label.textContent="Platz "+(i+1)+" ";
   s.add(new Option("Frei",""));
   for(const k of d.mods)s.add(new Option(names[k]||k,k));
   s.value=d.topMods[i]||"";
   label.append(s);$("ranks").append(label);
 }
 $("goal").value=d.goal;$("exempt").checked=!!d.rule.exempt;
 $("info").textContent=personal?"Allgemeines Ziel · "+d.goal+" Punkte. Die Ausnahme ändert den Punktestand nicht.":"Bei 0 Punkten bleibt die Verbindung mit dem Client erforderlich.";
 $("known").replaceChildren(new Option("Gespeicherte Ausnahmen",""),...d.list.map(([id,n])=>new Option(n+" · "+id,id)));
 $("groups").replaceChildren();
 for(const [prefix,title] of [["hub","Hub"],["client","Windows-Client"],["hud","Overlays"],["discord","Discord"]]){
  const panel=document.createElement("details"),s=document.createElement("summary");panel.open=prefix==="hub";panel.append(s);
  const keys=d.keys.filter(k=>k.startsWith(prefix+"."));
  s.textContent=title+" · "+keys.length;
  for(const key of keys){
   const label=document.createElement("label"),sel=document.createElement("select"),k=key.split(".")[1];
   label.textContent=names[k]||k.replaceAll("_"," ").replace(/^cc /,"CC ").replace(/^./,c=>c.toUpperCase());
   const inherited=personal&&typeof d.global[key]==="boolean"?(d.global[key]?" · An":" · Aus"):"";
   sel.append(new Option("Standard"+inherited,""),new Option("An","yes"),new Option("Aus","no"));
   sel.dataset.key=key;sel.value=d.rule.flags[key]===true?"yes":d.rule.flags[key]===false?"no":"";
   sel.onchange=()=>sel.dataset.mode=sel.value;sel.onchange();label.append(sel);panel.append(label);
  }
  $("groups").append(panel);
 }
}
async function send(id,save=false){
 if(busy||(!save&&dirty&&!confirm("Ungespeicherte Änderungen verwerfen?")))return;
 if(save&&id==="*"&&!$("goal").reportValidity())return;
 const body={action:save?"save":"load",id};
 if(save){
  if(!confirm("Einstellungen für "+$("who").textContent+" speichern?"))return;
  if(id==="*"){
   body.topMods=Array.from($("ranks").querySelectorAll("select"),s=>s.value).filter(Boolean);
   if(new Set(body.topMods).size!==body.topMods.length){$("notice").textContent="Bitte jede Mod nur einmal auswählen.";return}
  }
  Object.assign(body,{rev:data.rule.rev,goal:Number($("goal").value),exempt:$("exempt").checked,flags:{}});
  for(const x of document.querySelectorAll("[data-key]"))if(x.value)body.flags[x.dataset.key]=x.value==="yes";
 }
 busy=true;$("editor").inert=true;$("save").disabled=true;$("notice").textContent="Bitte warten …";
 try{
  const r=await fetch(location.pathname,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  const d=await r.json();if(!r.ok)throw Error(d.error||"Keine Berechtigung");
  render(d);$("notice").textContent=save?"Gespeichert. Im Client nach bis zu einer Minute sichtbar.":"Einstellungen geladen.";
 }catch(e){$("notice").textContent=e.message;if(!save){data=null;$("editor").hidden=true}}
 finally{busy=false;$("editor").inert=false;$("save").disabled=!data}
}
$("editor").onchange=()=>{dirty=true;$("notice").textContent="Noch nicht gespeichert."};
$("reset").onclick=()=>{for(const x of document.querySelectorAll("[data-key]")){x.value="";x.onchange()}$("editor").onchange()};
$("find").onclick=()=>{const id=$("uid").value.trim();if(!/^[1-9][0-9]{16,19}$/.test(id)){$("notice").textContent="Bitte eine Discord-ID eingeben.";return}send(id)};
$("known").onchange=e=>{if(e.target.value)send(e.target.value)};
$("all").onclick=()=>send("*");$("save").onclick=()=>send(data.id,true);send("*");
</script></html>`;
