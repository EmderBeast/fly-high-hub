// node run.js variants.json out.json   (WORKERS env)
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');
if(!isMainThread){const L=require(__dirname+'/lib.js');
 parentPort.on('message',j=>{const t0=Date.now();let v;try{v=L.evalT(j.team,j.side,j.per,j.seed||5000,j.cc,j.po);}catch(e){v=null;console.error(j.key,e.message);}parentPort.postMessage({key:j.key,win:v,ms:Date.now()-t0});});return;}
const fs=require('fs');const V=JSON.parse(fs.readFileSync(process.argv[2]));const out={};let i=0,done=0;const N=+process.env.WORKERS||4;
for(let w=0;w<N;w++){const wk=new Worker(__filename);const next=()=>{if(i>=V.length){wk.terminate();return;}wk.postMessage(V[i++]);};
 wk.on('message',m=>{out[m.key]=m.win;done++;if(done%10==0||done==V.length){fs.writeFileSync(process.argv[3],JSON.stringify(out,null,0));process.stderr.write(done+'/'+V.length+'\n');}next();});next();}
