// Resonanz-Wert je Spieler (Sparplan, 15.12.2026): je Tierlisten-Team (eigenes Bestteam jeder Karte, HFH.TIER2) und Starter/Libero
// der Teamverlust, wenn dieser Spieler nur Grund-Skills (alle 1 = R1) statt max hat. Läuft mit der Bot-Kopie des CC-Simulators
// (sim/ mit worker.cjs -> wlib.cjs, siehe discord-bot tools/sim-holen.cjs) und /tmp/sv/tier2.json (TIER2 aus cc/index.html).
// Aufruf: node reso.cjs <gl|jp> <teil> <teile> <spiele>  -> Zeilen 'gl <id> {...}' auf stderr; danach tools/me/reso-merge.cjs.
// Resonanz-Empfindlichkeit: je Tierlisten-Team (eigenes Bestteam je Karte) und Startspieler: Teamverlust, wenn dieser Spieler
// nur Grund-Skills (alle 1 = R1) statt max hat. Teams ohne Wechsel (nur Start-6 + Libero), 4 Gegner, gepaarte Seeds.
const W=require('/tmp/sv/sim/wlib.cjs');const {D,fullPlayer,clone,HFH}=W;
const fs=require('fs');const [,,reg,part,parts,N]=process.argv;
const rows=JSON.parse(fs.readFileSync('/tmp/sv/tier2.json'))[reg].filter((x,i)=>i%+parts==+part);
const n=+N||20, OPPS=['receive','power','quick','block'];
function team(r){const slots={};r.team.s.forEach((id,i)=>slots[i+1]=id&&D.charById[id]?fullPlayer(id):null);
 return {slots,libero:r.team.li&&D.charById[r.team.li]?fullPlayer(r.team.li):null,bench:[],subs:[],coach:null};}
function score(T){let t=0;for(const o of OPPS){const cc=Object.assign(HFH.defaultCC(),{oppSpecialty:o});
 for(let i=0;i<n;i++)t+=new HFH.Sim(D,Object.assign(clone(T),{bondStar:5,cheer:HFH.cheerTeam(HFH.cheerMine()),collLv:5,collLvs:{}}),cc,1000+i*7919,{}).run().score;}return t/(n*OPPS.length);}
const out={};const done=new Set();for(const f of fs.readdirSync('/tmp/sv'))if(f.startsWith('log_'+reg+'_'))for(const l of fs.readFileSync('/tmp/sv/'+f,'utf8').split('\n')){const m=l.match(/^(gl|jp) (\d+) /);if(m)done.add(+m[2]);}
for(const r of rows){ if(done.has(r.id))continue; try{
 const T=team(r);if(Object.values(T.slots).some(x=>!x))continue;const base=score(T);const m={};
 const ids=[...r.team.s,r.team.li].filter(Boolean);
 for(const id of ids){const c=D.charById[id];if(!c)continue;const X=clone(T);const sk={};for(const k of ['S1','S2','S3','S4'])if(c.skills[k])sk[k]=1;
  for(const k in X.slots)if(X.slots[k].id===id)X.slots[k].skill=sk; if(X.libero&&X.libero.id===id)X.libero.skill=sk;
  m[id]=Math.round(1000*(base-score(X))/base)/10;}
 out[r.id]={base:Math.round(base),m};process.stderr.write(reg+' '+r.id+' '+JSON.stringify(m)+'\n');
}catch(e){process.stderr.write('ERR '+r.id+' '+e.message+'\n');}}
fs.writeFileSync(`/tmp/sv/out_${reg}_${part}.json`,JSON.stringify(out));
