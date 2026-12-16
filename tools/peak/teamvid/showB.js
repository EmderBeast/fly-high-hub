const o=require(process.argv[2]);const {D}=require(__dirname+'/lib.js');
const mn=id=>id==='none'?'none':(D.memById[id]?D.memById[id].name.replace(/^.*?: /,''):id);
console.log('base300',o['B:base300'],'base150',o['B:base150']);
const g={};for(const [k,v] of Object.entries(o)){const p=k.split(':');if(p.length<4)continue;(g[p[1]]=g[p[1]]||[]).push([mn(p[2]),p[3],v]);}
for(const [id,a] of Object.entries(g)){const b=+id===5303?o['B:base300']:o['B:base150'];console.log('== '+D.charById[id].name+' base '+(b*100).toFixed(1));
 for(const lv of ['1','5','0']){const x=a.filter(r=>r[1]===lv).sort((p,q)=>q[2]-p[2]);console.log('  T'+lv+': '+x.map(r=>r[0]+' '+(r[2]*100).toFixed(1)).join(' | '));}}
