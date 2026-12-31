# Rohbilder aus gen.cjs -> hub/helper/bau/.   python3 pack.py <roh> <ziel>
import sys,os,json,glob,re
import numpy as np
from PIL import Image
RAW,OUT=sys.argv[1],sys.argv[2];W,H=220,240
NAMES={'rixiangxiangyang_yundongfu':'hinata','yingshanfeixiong_yundongfu':'kageyama','yuedaoying_yundongfu':'tsukishima','zecundadi_yundongfu':'daichi','dongfengxu_yundongfu':'asahi','tianzhonglongzhijie_yundongfu':'tanaka','xiguxi_yundongfu':'nishinoya','shankouzhong_yundongfu':'yamaguchi','guzhuayanmo_yundongfu':'kenma','heiweitielang_xiaofu':'kuroo','huiyuliefu_yundongfu':'lev','shanbenmenghu_xiaofu':'yamamoto','mutuguangtailang_xiaofu':'bokuto','jiuweichensheng_xiaofu':'akaashi','niudaoruoli_xiaofu':'ushijima','tiantongjue_xiaofu':'tendo','jichuanche_xiaofu':'oikawa','yanquanyi_xiaofu':'iwaizumi','beixinjie_xiaofu':'kita','gongyou_xiaofu':'atsumu','gongzhi_xiaofu':'osamu','erkoujianzhi_xiaofu':'futakuchi','qingengaoshen_xiaofu':'aone','xinghaiguanglai_xiaofu':'hoshiumi','zuojiuzaoshengchen_xiaofu':'sakusa','rixiangxiangyang_xiaofu':'polo','Q_qqingshuijiezi_spine':'kiyoko','Q_gudirenhua_spine':'yachi'}
def nid(d): k=os.path.basename(d); k=re.sub(r'^Q_char_(.*)_right_01$',r'\1',k); return NAMES[k]
def small(p): return Image.open(p).convert("RGBA").convert("RGBa").resize((W,H),Image.BOX).convert("RGBA")
def clipped(im,where):
    a=np.asarray(im)[...,3]
    e=[int((a[0]>60).sum()),int((a[:,0]>60).sum()),int((a[:,-1]>60).sum()),int((a[-1]>60).sum())]
    if max(e)>2: print('ABGESCHNITTEN',where,e)
def save(im,p,q=88): os.makedirs(os.path.dirname(p),exist_ok=True); im.save(p,quality=q,method=6)
data={'w':W,'h':H,'heads':{},'bodies':{}}
for d in sorted(glob.glob(RAW+'/*')):
    n=nid(d);info=json.load(open(d+'/info.json'))
    if info['head']:
        lay=[]
        for L in ['back','face','brow','eyes','mouth','hair','glasses','skirt']:
            f=f'{d}/{L}.png'
            if not os.path.exists(f): continue
            im=small(f)
            if not im.getbbox(): continue
            clipped(im,n+' '+L);save(im,f'{OUT}/{n}-{L}.webp',92);lay.append(L)
        data['heads'][n]={'c':[round(v,1) for v in info['c0']],'layers':lay}
    if info['body']:
        b={'c':[round(v,1) for v in info['c0']],'anim':{}}
        for k,a in info['anims'].items():
            cnt=len(a['frames']);strip=Image.new('RGBA',(W*cnt,H));mask=Image.new('L',(W*cnt,H))
            for i in range(cnt):
                im=small(f'{d}/{k}_{i}.png');clipped(im,f'{n} {k}{i}');strip.paste(im,(i*W,0))
                ids=np.zeros((960,880),np.uint8)
                for f in sorted(glob.glob(f'{d}/{k}_{i}_r*.png')):
                    kid=int(f[:-4].rsplit('_',1)[1]);al=np.asarray(Image.open(f).convert('RGBA'))[...,3];ids[al>110]=kid
                mask.paste(Image.fromarray(ids[2::4,2::4]),(i*W,0))
            save(strip,f'{OUT}/{n}-{k}.webp',86);mask.point(lambda v:v*28).save(f'{OUT}/{n}-{k}-m.png',optimize=True)
            b['anim'][k]={'n':cnt,'s':{'idle':2,'walk':1,'jump':1.4}[k],'head':[[round(v,1) for v in f['head']] for f in a['frames']]}
        data['bodies'][n]=b
json.dump(data,open(OUT+'/data.json','w'),separators=(',',':'))
