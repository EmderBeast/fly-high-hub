"""Event-Bilder fuer das Wiki-Popup (12.12.2026): Hintergrund der Event-Ansicht + englisches Event-Logo aus den Global-Bundles.
Aufruf: python compose.py <Install/Bundle-Ordner> [nur diese Keys ...]  ->  wiki/img/ev/art/<key>.webp
Zuordnung Event -> Key steht in wiki/lib/wiki.js evArt()."""
import UnityPy, sys, os, json
from PIL import Image
ROOT=sys.argv[1].rstrip('/')+'/' if len(sys.argv)>1 else 'D:/GameDump/gl-cdn-166317/Install/Bundle/'
WIKI=os.path.join(os.path.dirname(__file__),'..','..','wiki','img','ev','bg')+'/'
A='ui/activity/'; L='language/en/ui/'
_c={}
def tex(b,n):
    if b=='wiki': return Image.open(WIKI+n+'.webp').convert('RGBA')
    if b not in _c:
        env=UnityPy.load(ROOT+b); d={}
        for o in env.objects:
            if o.type.name=='Texture2D':
                t=o.read()
                if t.m_Name not in d or t.m_Width>d[t.m_Name].m_Width: d[t.m_Name]=t
        _c[b]=d
    return _c[b][n].image.convert('RGBA')
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','wiki','img','ev','art'); os.makedirs(OUT,exist_ok=True)
W,H=1024,452
def cover(im):
    r=max(W/im.width,H/im.height); im=im.resize((round(im.width*r),round(im.height*r)),Image.LANCZOS)
    x=(im.width-W)//2; y=(im.height-H)//2; return im.crop((x,y,x+W,y+H))
def put(c,im,x=None,y=None,w=None,h=None,right=None,bottom=None):
    if w: im=im.resize((round(w),round(im.height*w/im.width)),Image.LANCZOS)
    elif h: im=im.resize((round(im.width*h/im.height),round(h)),Image.LANCZOS)
    if right is not None: x=W-right-im.width
    if bottom is not None: y=H-bottom-im.height
    c.alpha_composite(im,(int(x),int(y)))
def logo(c,b,n,w=380): put(c,tex(b,n),x=24,y=18,w=w)
def char(c,b,n,h=H*1.0,right=40): put(c,tex(b,n),right=right,bottom=0,h=h)
S={}
def spec(key):
    def d(f): S[key]=f; return f
    return d
FB='ui/fatebattle/fatebattleview.ab'; LF=L+'fatebattle.ab'; LA=L+'activity.ab'
def fate(key,bg,lg):
    S[key]=lambda c:(c.alpha_composite(cover(tex(FB,bg))),logo(c,LF,lg,420))
fate('fate-concepts','UI_System_FateBattle_165','UI_System_FateBattle_151')
fate('fate-crowcat','UI_System_FateBattle_74','UI_System_FateBattle_34')
fate('fate-skies','UI_System_FateBattle_236','UI_System_FateBattle_245')
fate('fate-strongest','UI_System_FateBattle_237','UI_System_FateBattle_268')
fate('fate-seagulls','UI_System_FateBattle2025_12','UI_System_FateBattle2025_01')
fate('fate-top','UI_System_FateBattle2025_26','UI_System_FateBattle2025_21')
fate('fate-rivalry','UI_System_FateBattle_74','UI_System_FateBattle_36')
fate('fate-ksvs','UI_System_FateBattle_165','UI_System_FateBattle_170')
fate('scrim','UI_System_FateBattle_65','UI_System_FateBattle_246')
fate('yaku','UI_System_FateBattle_59','UI_System_FateBattle_147')
PP=A+'preorderview.ab'
def pre(key,lg):
    S[key]=lambda c:(c.alpha_composite(cover(tex(PP,'UI_System_PrePurchase_07'))),put(c,tex(LA,lg),x=24,y=80,w=460))
for k,l in [('pre-crowcat','UI_System_PrePurchase_01'),('pre-strongest','UI_System_PrePurchase_Inari_02'),('pre-concepts','UI_System_PrePurchase_Siratori_01'),('pre-top','UI_System_PrePurchase_jts_02'),('pre-seagulls','UI_System_PrePurchase_ot_02'),('pre-skies','UI_System_PrePurchase_xg_02'),('pre','UI_System_PrePurchase_hw_02')]: pre(k,l)
def simple(key,bgb,bgn,lgb=None,lgn=None,lw=420,ch=None):
    def f(c):
        c.alpha_composite(cover(tex(bgb,bgn)))
        if ch: char(c,ch[0],ch[1],ch[2] if len(ch)>2 else H)
        if lgn: logo(c,lgb,lgn,lw)
    S[key]=f
def _guess(c):
    MG=A+'matchguessview.ab'
    c.alpha_composite(cover(tex(MG,'UI_matchGuess_17')))
    put(c,tex(MG,'UI_matchGuess_12'),x=W*0.5-20-H*0.86*727/837,y=H*0.07,h=H*0.86)
    put(c,tex(MG,'UI_matchGuess_13'),x=W*0.5+20,y=H*0.07,h=H*0.86)
    vs=Image.open(os.path.join(os.path.dirname(WIKI.rstrip('/')),'..','mg','vs.webp')).convert('RGBA'); put(c,vs,x=W*0.5-60,y=H*0.33,w=120)
S['guess']=_guess
simple('chain',A+'chaingift.ab','UI_System_ChainGift_01',LA,'UI_System_ChainGift_02',460)
simple('luck','ui/activity/freematch.ab','UI_System_SpecificTrial_01',LA,'UI_System_LuckyGacha_03',330)
simple('mem',A+'recallgacha.ab','UI_System_Gachapon_102',L+'recallinggacha.ab','UI_System_RecallGacha_02',440)
simple('spin',A+'turntableeverydayview.ab','UI_System_huigui_01',LA,'mrfy_tittle_mrfy',440)
simple('practice',A+'doublereward.ab','UI_System_DoubleDrop_06_4',LA,'UI_System_DoubleDrop_05',400,(A+'doublereward.ab','UI_System_DoubleDrop_06',H))
simple('exchange',A+'exchangegiftview.ab','UI_Activity_ExchangeItem_BJ',LA,'UI_Activity_ExchangeItem_01',400)
simple('monthly',A+'monthcardgift.ab','UI_System_vipreward_01_1',LA,'UI_System_vipreward_06',420)
simple('takeda',LA,'hd_wtls_bg')
simple('training',LA,'UI_System_texunqiandao_02')
simple('bp','ui/battlepass/battlepassview.ab','UI_BattlePass_BG_2')
simple('freedom',A+'freematch.ab','freedomChampionship_01')
simple('wintertrial',A+'newyearwinterview.ab','UI_System_SchoolOpens_41',L+'newyear.ab','UI_System_SchoolOpens_31',420)
simple('newyear',A+'newyearview.ab','UI_System_xinnianyuanwang_48')
simple('anniv',A+'anniversary2d5view.ab','UI_System_2.5AnniversaryActivity_01',L+'newyear.ab','UI_System_2.5AnniversaryActivity_18',380)
simple('ghost',A+'wanshengview.ab','UI_System_wansheng_01',LA,'UI_System_wansheng_011',420)
simple('t-winter',A+'beachtreasure.ab','UI_Activity_Winter01',LA,'UI_Activity_Winter02',460)
simple('t-beach',A+'beachtreasure.ab','UI_System_BeachActivityConf_20',LA,'UI_System_BeachActivityConf_19',460)
simple('t-gym',A+'beachtreasure.ab','UI_System_BeachActivityConf_BJ',LA,'UI_System_BeachActivityConf_40',420)
simple('canteen','wiki','gym',LA,'UI_System_karasunoCanteen_05',380)
simple('running','ui/minigame/runninggameview.ab','UI_MiniGame_HeartbreakGuide_01',L+'minigame.ab','UI_HeartBreakChallenge_02',460)
simple('memgame','ui/minigame/turncardview.ab','UI_System_MiniGame_01')
simple('bbq','ui/minigame/barbecuegameview.ab','UI_barbecue_01',L+'minigame.ab','UI_barbecue_08',420,(L+'minigame.ab','UI_barbecue_mode1',H*0.8))
simple('diy',A+'anniversary2view.ab','bg',LA,'UI_System_2AnniversaryActivity_05',460)
# Spieler-Themen
simple('pt-fierce',A+'maingun.ab','UI_System_MainGun_15',L+'maingun.ab','UI_System_MainGun_25',400,(A+'maingun.ab','UI_System_MainGun_03',H))
simple('pt-mb',A+'strengthmb.ab','UI_System_StrengthMB_15',L+'strengthmb.ab','UI_System_StrengthMB_04',400,(A+'strengthmb.ab','UI_System_StrengthMB_03',H))
simple('pt-def',A+'fieldingsage.ab','UI_System_StrengthMB_14',L+'fieldingsage.ab','UI_System_FieldingSage_07',400,(A+'fieldingsage.ab','UI_System_FieldingSage_03',H))
simple('pt-benkei',A+'benkei.ab','UI_System_KinglySetter_02',None,None,0,(A+'benkei.ab','UI_System_Benkei_04',H))
simple('pt-setter',A+'kingsetterview.ab','UI_System_KinglySetter_03',L+'kingsetter.ab','UI_System_KinglySetter_29',400,(A+'strengthsetter.ab','UI_System_StrengthSetter_06',H))
simple('pt-zeal',A+'maingun.ab','UI_System_MainGun_15',L+'zealws.ab','UI_System_ZealWS_07',400,(A+'zealws.ab','UI_System_ZealWS_03',H))
simple('pt-proud',A+'maingun.ab','UI_System_MainGun_15',L+'proudws.ab','UI_System_ProudWS_08',400,(A+'proudws.ab','UI_System_ProudWS_03',H))
simple('pt-dominate',A+'dominatews.ab','UI_System_DominateWS_15',None,None,0,(A+'dominatews.ab','UI_System_DominateWS_03',H))
simple('pt-urwish',A+'globalurwish.ab','UI_System_GlobalURWish_35',L+'globalurwish.ab','UI_System_GlobalURWish_25',400,(A+'globalurwish.ab','UI_System_GlobalURWish_36',H))
only=sys.argv[2:]
for k,f in S.items():
    if only and k not in only: continue
    c=Image.new('RGBA',(W,H),(20,24,40,255))
    try: f(c)
    except Exception as e: print('FAIL',k,repr(e)); continue
    c.convert('RGB').save(f'{OUT}/{k}.webp','WEBP',quality=80)
print(len(os.listdir(OUT)), 'Bilder in', OUT)
