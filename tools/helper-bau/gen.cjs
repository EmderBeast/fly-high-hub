// Figuren-Baukasten: aus den Spine-Figuren des Spiels Kopf-Ebenen und Körper-Bildfolgen rendern.
// node gen.cjs <Ordner mit .atlas/.png/.skel> <Ausgabe> <spine-webgl.js 3.8>   danach pack.py
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [SRC,OUT,SPINE]=process.argv.slice(2);
const boy=(n)=>'Q_char_'+n+'_right_01';
const HEADS=['rixiangxiangyang_yundongfu','yingshanfeixiong_yundongfu','yuedaoying_yundongfu','zecundadi_yundongfu','dongfengxu_yundongfu','tianzhonglongzhijie_yundongfu','xiguxi_yundongfu','shankouzhong_yundongfu','guzhuayanmo_yundongfu','heiweitielang_xiaofu','huiyuliefu_yundongfu','shanbenmenghu_xiaofu','mutuguangtailang_xiaofu','jiuweichensheng_xiaofu','niudaoruoli_xiaofu','tiantongjue_xiaofu','jichuanche_xiaofu','yanquanyi_xiaofu','beixinjie_xiaofu','gongyou_xiaofu','gongzhi_xiaofu','erkoujianzhi_xiaofu','qingengaoshen_xiaofu','xinghaiguanglai_xiaofu','zuojiuzaoshengchen_xiaofu'].map(boy).concat(['Q_qqingshuijiezi_spine','Q_gudirenhua_spine']);
const BODIES=['rixiangxiangyang_yundongfu','rixiangxiangyang_xiaofu','guzhuayanmo_yundongfu','heiweitielang_xiaofu','jichuanche_xiaofu','erkoujianzhi_xiaofu','mutuguangtailang_xiaofu','niudaoruoli_xiaofu','beixinjie_xiaofu','xinghaiguanglai_xiaofu','zuojiuzaoshengchen_xiaofu'].map(boy);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();
p.on('console',m=>console.log(m.text()));await p.addScriptTag({path:SPINE});fs.mkdirSync(OUT,{recursive:true});
for(const rig of [...new Set([...HEADS,...BODIES])]){
 const atlas=fs.readFileSync(path.join(SRC,rig+'.atlas'),'utf8'),skel=[...fs.readFileSync(path.join(SRC,rig+'.skel'))],png='data:image/png;base64,'+fs.readFileSync(path.join(SRC,rig+'.png')).toString('base64');
 const res=await p.evaluate(async([a,s,png,body])=>{
  const img=new Image();img.src=png;await img.decode();const W=880,H=960;
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
  const at=new spine.TextureAtlas(a,()=>new spine.webgl.GLTexture(gl,img));const d=new spine.SkeletonBinary(new spine.AtlasAttachmentLoader(at)).readSkeletonData(new Uint8Array(s));
  const sk=new spine.Skeleton(d),st=new spine.AnimationState(new spine.AnimationStateData(d));
  const sh=spine.webgl.Shader.newTwoColoredTextured(gl),ba=new spine.webgl.PolygonBatcher(gl),r=new spine.webgl.SkeletonRenderer(gl);r.premultipliedAlpha=false;
  const m=new spine.webgl.Matrix4();m.ortho2d(-550,-20,1100,1200);
  const faceAt=d.slots.findIndex(x=>/^face(_01)?$/i.test(x.name));
  const kind=(sl)=>{const n=sl.data.name,i=sl.data.index;
   if(/^hair/i.test(n))return i<faceAt?'back':'hair';
   if(/^face/i.test(n))return 'face';if(/^eyebrow/i.test(n))return 'brow';if(/^eye/i.test(n))return 'eyes';if(/^mouth|^nose/i.test(n))return 'mouth';if(/glasses/i.test(n))return 'glasses';
   if(/trousers|skirt/i.test(n))return 'pants';if(/leg/i.test(n))return /0?1$/.test(n)?'thigh':'shin';
   if(/sleeve/i.test(n))return 'uparm';const h=n.match(/hand\s*_0?(\d)/i);
   if(/^the /i.test(n)&&h)return ['hand','hand','forearm','uparm'][+h[1]]||'hand';
   if(/hand/i.test(n))return 'hand';if(/arm/i.test(n))return 'forearm';if(/neck/i.test(n))return 'neck';return 'torso';};
  const HEAD=['back','face','brow','eyes','mouth','hair','glasses'],IDS={uparm:1,forearm:2,hand:3,thigh:4,shin:5,pants:6,neck:7,torso:8};
  const pose=(anim,t)=>{sk.setToSetupPose();st.clearTracks();st.setAnimation(0,anim,true);st.update(t);st.apply(sk);sk.updateWorldTransform();};
  const draw=(keep)=>{const saved=sk.slots.map(x=>x.getAttachment());sk.slots.forEach(x=>{if(!keep(x))x.setAttachment(null);});
   gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);sh.bind();sh.setUniformi('u_texture',0);sh.setUniform4x4f(spine.webgl.Shader.MVP_MATRIX,m.values);ba.begin(sh);r.draw(ba,sk);ba.end();sh.unbind();
   sk.slots.forEach((x,i)=>x.setAttachment(saved[i]));return cv.toDataURL();};
  const verts=()=>{const sl=sk.slots[faceAt],at=sl.getAttachment();let v;
   if(at.worldVerticesLength){v=new Array(at.worldVerticesLength);at.computeWorldVertices(sl,0,at.worldVerticesLength,v,0,2);}else{v=new Array(8);at.computeWorldVertices(sl.bone,v,0,2);}
   const pts=[];for(let i=0;i<v.length;i+=2)pts.push([(v[i]+550)*.2,(1180-v[i+1])*.2]);return pts;};
  const out={layers:{},anims:{}};
  pose('stand',0);const v0=verts(),mean=(q)=>q.reduce((a,p)=>[a[0]+p[0]/q.length,a[1]+p[1]/q.length],[0,0]),c0=mean(v0);
  out.c0=c0;out.top=Math.min(...v0.map(p=>p[1]));
  for(const L of [...HEAD,'skirt']){const keep=(x)=>L==='skirt'?/skirt/i.test(x.data.name):kind(x)===L&&x.data.name!=='face_2';if(sk.slots.some(x=>x.getAttachment()&&keep(x)))out.layers[L]=draw(keep);}
  if(body)for(const [name,anim,n] of [['idle','stand',16],['walk','walk',10],['jump','tiaogao',14]]){
   const A=d.findAnimation(anim);if(!A)continue;const frames=out.anims[name]={dur:A.duration,frames:[]};
   for(let f=0;f<n;f++){pose(anim,A.duration*f/n);
    const v=verts(),c=mean(v);let sc=0,ss=0;for(let i=0;i<v.length;i++){const ax=v0[i][0]-c0[0],ay=v0[i][1]-c0[1],bx=v[i][0]-c[0],by=v[i][1]-c[1];sc+=ax*bx+ay*by;ss+=ax*by-ay*bx;}
    const color=draw(x=>!HEAD.includes(kind(x)));
    // Läufe gleicher Art in Zeichenreihenfolge: daraus die Maske „welcher Körperteil liegt oben“
    const runs=[];for(const sl of sk.drawOrder){if(!sl.getAttachment()||HEAD.includes(kind(sl)))continue;const k=kind(sl);if(!runs.length||runs[runs.length-1].k!==k)runs.push({k,set:new Set()});runs[runs.length-1].set.add(sl);}
    frames.frames.push({head:[c[0]-c0[0],c[1]-c0[1],Math.atan2(ss,sc)*180/Math.PI],color,runs:runs.map(q=>[IDS[q.k],draw(x=>q.set.has(x))])});
   }
  }
  return out;},[atlas,skel,png,BODIES.includes(rig)]);
 const dir=path.join(OUT,rig);fs.mkdirSync(dir,{recursive:true});const w=(f,u)=>fs.writeFileSync(path.join(dir,f),Buffer.from(u.split(',')[1],'base64'));
 for(const [k,u] of Object.entries(res.layers))w(k+'.png',u);
 for(const [k,a] of Object.entries(res.anims))a.frames.forEach((f,i)=>{w(`${k}_${i}.png`,f.color);f.runs.forEach(([id,u],j)=>w(`${k}_${i}_r${String(j).padStart(2,'0')}_${id}.png`,u));delete f.color;delete f.runs;});
 fs.writeFileSync(path.join(dir,'info.json'),JSON.stringify({c0:res.c0,top:res.top,anims:res.anims,head:HEADS.includes(rig),body:BODIES.includes(rig)}));
 console.log(rig,res.c0.map(Math.round),Math.round(res.top),Object.keys(res.layers).join(','));
}
await b.close();})().catch(e=>{console.error(e);process.exit(1);});
