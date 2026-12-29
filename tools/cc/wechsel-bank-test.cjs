const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync('cc/data/'+fs.readdirSync('cc/data').find(x=>/^ui\..*\.js$/.test(x)),'utf8');
const code=src.slice(src.indexOf('async function qtProof('),src.indexOf('// the strongest teams of',src.indexOf('async function qtProof(')));
const qtHome=()=>null, qtSimple=()=>({}), clone=structuredClone, simTeamOf=t=>t;
const aiMean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const spRun=async tasks=>tasks.map(({team,from,to})=>{
 const scores=Array(to-from).fill(100);
 if(team.bench){
   assert.deepEqual(team.bench,[7,8]);
   assert.equal(from,9000);assert.equal(to,9100);
   if(!team.subs.some(x=>x.in===8))scores[99]=99;
 }
 return {scores,per:{1:100}};
});
const proof=eval('('+code.trim()+')');
const team={bench:[7,8],subs:[{out:1,in:7},{out:2,in:8}]};
proof({X:{gear(){}},best:{T:team}}).then(r=>{
 assert.deepEqual(r.T.subs,[{out:2,in:8}]);
 assert.equal(team.subs.length,2);
 console.log('Same bench, redundant substitution removed, rare useful substitution retained');
});
