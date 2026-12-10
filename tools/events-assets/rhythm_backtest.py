import json,collections,datetime as dt
def ld(f):
  s=open(f).read(); return json.loads(s[s.index('{'):s.rindex('}')+1])
a=ld('events.js'); o=ld('events-old.js')
D=lambda s: dt.date.fromisoformat(s[:10])
for reg,L0 in (('gl','2025-07-31'),('jp','2024-03-28')):
  ev=[e for e in a[reg]+o[reg] if e['s']>=L0 and e['e']>=L0 and e['k']!='expire']
  seen=set(); E=[]
  for e in ev:
    k=json.dumps(e,sort_keys=True)
    if k in seen: continue
    seen.add(k); E.append(e)
  by=collections.defaultdict(list)
  for e in E:
    nm=(e.get('n') or {}).get('en') or (e.get('n') or {}).get('ja') or ''
    by[(e['k'],nm)].append(e['s'][:10])
  print('==',reg)
  for (k,nm),ds in sorted(by.items(), key=lambda x:(x[0][0],-len(x[1]))):
    ds=sorted(set(ds))
    if len(ds)<2 or k in ('banner','sp','luck','mem'): continue
    gaps=[(D(b)-D(a_)).days for a_,b in zip(ds,ds[1:])]
    print(f"{k:9} {nm[:32]:32} n={len(ds):2} first={ds[0]} last={ds[-1]} gaps={gaps}")
import statistics as st
R=ld('release.js'); ch=sorted([c for c in R['chars'] if c.get('gl') and c.get('jp')], key=lambda c:c['jp'])[-6:]
sh=sorted((D(c['gl'])-D(c['jp'])).days for c in ch); LAG=sh[len(sh)//2]; print('LAG',LAG)
def evs(reg,L0):
  ev=[e for e in a[reg]+o[reg] if e['s']>=L0 and e['k']!='expire']; by=collections.defaultdict(set)
  for e in ev: by[(e['k'],(e.get('n') or {}).get('en') or '')].add(e['s'][:10])
  return {k:sorted(v) for k,v in by.items()}
G=evs('gl','2025-07-31'); J=evs('jp','2024-03-28')
print('\nBacktest Global 2026-03..2027-01: Fehler in Tagen, JP+LAG vs Global-Rhythmus')
tot=collections.defaultdict(lambda:[[],[]])
for key,ds in G.items():
  k,nm=key
  if k in ('banner','sp','luck','mem','streak','chain','pre','periodic','fest') : continue
  jd=[D(x) for x in J.get(key,[])] or [D(x) for kk,v in J.items() if kk[0]==k for x in v]
  for i,d in enumerate(ds):
    if d<'2026-03-01' or i<2: continue
    dd=D(d)
    ej=min((abs((dd-(x+dt.timedelta(LAG))).days) for x in jd), default=None) if jd else None
    gaps=[(D(b)-D(a_)).days for a_,b in zip(ds[:i],ds[1:i])]
    pr=D(ds[i-1])+dt.timedelta(st.median(gaps)); eg=abs((dd-pr).days)
    tot[key][0].append(ej); tot[key][1].append(eg)
for key,(ej,eg) in tot.items():
  ej=[x for x in ej if x is not None]
  print(f"{key[0]:9} {key[1][:28]:28} JP+LAG Ø{(sum(ej)/len(ej)) if ej else float('nan'):5.1f}  Rhythmus Ø{sum(eg)/len(eg):5.1f}  n={len(eg)}")
