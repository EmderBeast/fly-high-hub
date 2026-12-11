import json,re,sys
X=json.load(open('/mnt/user-data/uploads/2nd Brain/_claude-temp/matchguess-data.json'))
B=json.load(open('/mnt/user-data/uploads/2nd Brain/_claude-temp/mg-buffs.json'))
lineup=[(1,5),(2,8),(3,6),(4,1),(5,7),(6,2),(7,4),(8,3),(4,5),(7,1),(2,6),(5,8),(1,7),(3,5)]
pct={}
names={'Karasuno':1,'Aoba Johsai':2,'Nekoma':3,'Date Kogyo':4,'Shiratorizawa':5,'Fukurodani':6,'Johzenji':7,'Inarizaki':8}
for ln in open('/home/user/mg/all_r3.txt'):
  m=re.match(r'(.+?)\s+([\d.]+)%\s+vs\s+(.+?)\s+([\d.]+)%',ln)
  if m: pct[(names[m.group(1).strip()],names[m.group(3).strip()])]=round(float(m.group(2)))
def fill(t,v):
  return re.sub(r'\{(\d)\}',lambda m: v[int(m.group(1))] if int(m.group(1))<len(v) else m.group(0),t or '')
def btxt(i): b=B[str(i)]; return {'de':fill(b['de'],b['v']),'en':fill(b['en'],b['v'])}
pools={}
for s in range(1,9):
  pools[s]=[int(k) for k,b in B.items() if int(k)<=50 and (s in b['sg'] if isinstance(b['sg'],list) else b['sg']==s)]
used=set(i for p in pools.values() for i in p)|{136,105}
mood={}
for r in X['mood']:
  mood.setdefault(r['Rare'],[0,0,0])[r['Mood']-1]+=r['Weight']
out={'made':'2026-12-10','pairs':[[a,b,pct.get((a,b))] for a,b in lineup],
 'lineups':{s:[X['teams'][str(141000+s*100+v)] for v in range(1,6)] for s in range(1,9)},
 'pools':pools,'spec':{1:'Quick',2:'Receive',3:'Receive',4:'Block',5:'Power',6:'Power',7:'Power',8:'Quick'},'buffs':{i:btxt(i) for i in sorted(used)},'mood':mood,
 'days':{
  '2026-12-09':{'pair':9,'p':57,'res':[5,4]},
  '2026-12-10':{'pair':3,'p':44,'res':[4,5],
     'a':{'lu':[1305,1304,1311,1302,1306,1307,1303],'mood':[0,0,0,0,0,0,0],'buff':105,'spec':'Receive'},
     'b':{'lu':[1704,1702,1707,1703,1712,1705,1711],'mood':[-1,-1,0,1,0,0,0],'buff':136,'spec':'Power'}}}}
s='/* Match Guess (Global Runde 6, 09.-23.12.2026): Aufstellungen (monsterteam), Laune (matchguessmood), Buffs (matchguessbuff) aus den Spieltabellen,\n   Gewinnchancen aus dem Peak-PvP (Lv 80, Skills Stufe 1, je 3000 Matches), Tagesdaten von Screenshots aus dem Spiel. Erzeugt mit tools/mkmg.py */\nwindow.HFH_MG='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n'
open(sys.argv[1],'w').write(s); print(len(s), out['pairs'], pools[6], mood)
