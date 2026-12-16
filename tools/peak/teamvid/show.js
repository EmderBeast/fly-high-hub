process.env.LIVE=process.env.LIVE||'../../peak';
const o=require(process.argv[2]);const {D}=require(__dirname+'/lib.js');
const nm=id=>D.charById[id]?D.charById[id].name:id;const mn=id=>D.memById[id]?D.memById[id].name:id;
const groups={};for(const [k,v] of Object.entries(o)){const p=k.split(':');(groups[p[0]+':'+(p[0]==='m'||p[0]==='r'||p[0]==='p'||p[0]==='bud'?p[1]:'')]=groups[p[0]+':'+(p[0]==='m'||p[0]==='r'||p[0]==='p'||p[0]==='bud'?p[1]:'')]||[]).push([k,typeof v==='object'&&v?v.v:v]);}
for(const [g,arr] of Object.entries(groups)){arr.sort((a,b)=>b[1]-a[1]);const lim=g.startsWith('m:')?8:(g.startsWith('bud')?5:30);console.log('== '+g+(g.split(':')[1]?' '+nm(+g.split(':')[1]):''));
 for(const [k,v] of arr.slice(0,lim)){const p=k.split(':');let lab=k;if(p[0]==='m')lab=(p[2]==='none'?'none':mn(+p[2])+' T'+p[3]);if(p[0]==='bud')lab=nm(+p[2]);if(p[0]==='li')lab=nm(+p[1])+' '+p[2];console.log('  '+(v*100).toFixed(1)+'  '+lab);}}
