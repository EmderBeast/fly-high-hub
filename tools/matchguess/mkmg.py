import json,re,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))
X=json.load(open(os.path.join(HERE,'data','matchguess-data.json')))
B=json.load(open(os.path.join(HERE,'data','mg-buffs.json')))
# every school can meet every other (11.12.: Karasuno-Aoba is not in matchguesslineup) -> all 28 pairs, smaller school ID left
lineup=[(a,b) for a in range(1,9) for b in range(a+1,9)]
PIDX={p:i+1 for i,p in enumerate(lineup)}
pct={}
names={'Karasuno':1,'Aoba Johsai':2,'Nekoma':3,'Date Kogyo':4,'Shiratorizawa':5,'Fukurodani':6,'Johzenji':7,'Inarizaki':8}
for ln in open(os.path.join(HERE,'data','all_r4.txt')):
  m=re.match(r'(.+?)\s+([\d.]+)%\s+vs\s+(.+?)\s+([\d.]+)%',ln)
  if m: pct[(names[m.group(1).strip()],names[m.group(3).strip()])]=round(float(m.group(2)))
def fill(t,v):
  return re.sub(r'\{(\d)\}',lambda m: v[int(m.group(1))] if int(m.group(1))<len(v) else m.group(0),t or '')
def btxt(i): b=B[str(i)]; return {'de':fill(b['de'],b['v']),'en':fill(b['en'],b['v'])}
pools={}
for s in range(1,9):
  pools[s]=[int(k) for k,b in B.items() if int(k)<=50 and (s in b['sg'] if isinstance(b['sg'],list) else b['sg']==s)]
used=set(i for p in pools.values() for i in p)|{136,105,106,5,107,207,1,202,3,236,204,210,110,111,50}
mood={}
for r in X['mood']:
  mood.setdefault(r['Rare'],[0,0,0])[r['Mood']-1]+=r['Weight']
out={'made':'2026-12-10','pairs':[[a,b,pct.get((a,b))] for a,b in lineup],
 'lineups':{s:[X['teams'][str(141000+s*100+v)] for v in range(1,6)] for s in range(1,9)},
 'pools':pools,'spec':{1:'Quick',2:'Power',3:'Receive',4:'Block',5:'Power',6:'Power',7:'Power',8:'Quick'},'buffs':{i:btxt(i) for i in sorted(used)},'mood':mood,
 'days':{
  '2026-12-09':{'pair':PIDX[(4,5)],'p':57,'res':[5,4]},
  '2026-12-10':{'pair':PIDX[(3,6)],'p':44,'res':[4,5],
     'a':{'lu':[1305,1304,1311,1302,1306,1307,1303],'mood':[0,0,0,0,0,0,0],'buff':105,'spec':'Receive'},
     'b':{'lu':[1704,1702,1707,1703,1712,1705,1711],'mood':[-1,-1,0,1,0,0,0],'buff':136,'spec':'Power'}},
  '2026-12-11':{'pair':PIDX[(1,2)],'p':50,'res':[5,4],
     'a':{'lu':[1112,1109,1103,1111,1101,1105,1104],'mood':[0,1,0,0,0,0,0],'buff':106,'spec':'Quick'},
     'b':{'lu':[1201,1204,1202,1216,1203,1212,1207],'mood':[1,0,0,0,1,0,0],'buff':5,'spec':'Power'}},
  '2026-12-12':{'pair':PIDX[(5,7)],'p':63,'res':[5,4],
     'a':{'lu':[1610,1608,1605,1601,1604,1612,1614],'mood':[0,0,0,0,0,0,0],'buff':107,'spec':'Power'},
     'b':{'lu':[2201,2202,2207,2204,2205,2203,2211],'mood':[0,-1,1,0,0,-1,0],'buff':207,'spec':'Power'}},
  '2026-12-13':{'pair':PIDX[(4,8)],'p':23,'res':[4,5],'sup':[12.07,87.93],
     'a':{'lu':[1512,1507,1503,1506,1501,1527,1513],'mood':[1,0,1,0,0,0,0],'buff':1,'spec':'Block'},
     'b':{'lu':[2707,2713,2710,2711,2714,2702,2715],'mood':[0,0,0,-1,0,0,-1],'buff':202,'spec':'Quick'}},
  '2026-12-14':{'pair':PIDX[(2,6)],'p':45,'res':[4,5],'sup':[4.73,95.27],
     'a':{'lu':[1206,1204,1202,1213,1203,1212,1207],'mood':[0,0,0,0,0,0,1],'buff':3,'spec':'Power'},
     'b':{'lu':[1704,1702,1705,1703,1712,1707,1711],'mood':[0,0,0,0,0,0,0],'buff':236,'spec':'Power'}},
  '2026-12-17':{'pair':PIDX[(4,7)],'p':55,'res':[5,4],'sup':[93.19,6.81],
     'a':{'lu':[1502,1506,1507,1503,1512,1501,1513],'mood':[-1,0,0,1,0,0,0],'buff':110,'spec':'Block'},
     'b':{'lu':[2202,2207,2204,2205,2203,2201,2211],'mood':[0,1,0,1,-1,0,0],'buff':1,'spec':'Power'}},
  '2026-12-18':{'pair':PIDX[(5,8)],'p':28,'sup':[8.52,91.48],
     'a':{'lu':[1603,1608,1605,1601,1604,1612,1614],'mood':[0,0,-1,0,0,0,0],'buff':207,'spec':'Power'},
     'b':{'lu':[2707,2704,2710,2711,2705,2702,2715],'mood':[0,0,0,0,0,0,1],'buff':50,'spec':'Quick'}}}}
# Tage aus dem automatischen Mitschnitt (auto.py -> data/auto-days.json): neue Tage komplett, bei Tagen von Screenshots
# nur Support und Ergebnis nachtragen (die gezeigte Prognose bleibt)
AP=os.path.join(HERE,'data','auto-days.json')
if os.path.exists(AP):
  for d,e in json.load(open(AP)).items():
    m=out['days'].get(d)
    if m is None:
      m=out['days'][d]={'pair':PIDX[tuple(e['pair'])],'p':e['p'],'auto':1,
        'a':{k:e['a'][k] for k in ('lu','mood','buff','spec')},'b':{k:e['b'][k] for k in ('lu','mood','buff','spec')}}
    if e.get('sup'): m['sup']=e['sup']
    if e.get('res') and not m.get('res'): m['res']=e['res']
    for k in ('a','b'):
      bid=e[k]['buff']
      if bid not in out['buffs'] and str(bid) in B: out['buffs'][bid]=btxt(bid)
out['days']=dict(sorted(out['days'].items()))
# NA-Server (North America, eigene Paarungen/Aufstellungen, von Emders Screenshots): getrennt von Global.
# close = Tipp-Schluss in UTC (laut Countdown im Spiel)
out['na']={'days':{
  '2026-12-15':{'pair':PIDX[(2,6)],'p':55,'sup':[18.51,81.49],'close':'2026-12-16T01:30:00Z',
     'a':{'lu':[1201,1203,1212,1216,1204,1202,1207],'mood':[0,1,0,1,0,0,0],'buff':204,'spec':'Power'},
     'b':{'lu':[1704,1702,1707,1703,1712,1705,1711],'mood':[-1,0,0,1,0,1,-1],'buff':210,'spec':'Power'}},
  '2026-12-17':{'pair':PIDX[(1,6)],'p':45,'sup':[62.43,37.57],'close':'2026-12-18T01:00:00Z',
     'a':{'lu':[1102,1105,1110,1101,1106,1111,1104],'mood':[0,0,0,0,0,0,0],'buff':111,'spec':'Power'},
     'b':{'lu':[1707,1704,1712,1705,1703,1702,1711],'mood':[0,0,0,-1,0,0,0],'buff':3,'spec':'Power'}}}}
# NA-Tage aus den Meldungen der HFH-Client-Nutzer (hubcaps.py -> auto.py -> data/auto-days-na.json): wie bei Global
AN=os.path.join(HERE,'data','auto-days-na.json')
if os.path.exists(AN):
  for d,e in json.load(open(AN)).items():
    m=out['na']['days'].get(d)
    if m is None:
      m=out['na']['days'][d]={'pair':PIDX[tuple(e['pair'])],'p':e['p'],'auto':1,'close':e['close'],
        'a':{k:e['a'][k] for k in ('lu','mood','buff','spec')},'b':{k:e['b'][k] for k in ('lu','mood','buff','spec')}}
    if e.get('sup'): m['sup']=e['sup']
    if e.get('res') and not m.get('res'): m['res']=e['res']
    for k in ('a','b'):
      bid=e[k]['buff']
      if bid not in out['buffs'] and str(bid) in B: out['buffs'][bid]=btxt(bid)
  out['na']['days']=dict(sorted(out['na']['days'].items()))
s='/* Match Guess (Global Runde 6, 09.-23.12.2026): Aufstellungen (monsterteam), Laune (matchguessmood), Buffs (matchguessbuff) aus den Spieltabellen,\n   Gewinnchancen aus dem Peak-PvP (Lv 80, Skills Stufe 1, je 3000 Matches), Tagesdaten von Screenshots aus dem Spiel. Erzeugt mit tools/matchguess/mkmg.py */\nwindow.HFH_MG='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n'
open(sys.argv[1],'w').write(s); print(len(s), out['pairs'], pools[6], mood)
