import json,collections,datetime as dt,statistics as st
def ld(f):
  s=open(f).read(); return json.loads(s[s.index('{'):s.rindex('}')+1])
a=ld('wiki/lib/events.js'); o=ld('wiki/lib/events-old.js')
D=lambda s: dt.date.fromisoformat(s[:10])
def evs(reg,L0):
  by=collections.defaultdict(set)
  for e in a[reg]+o[reg]:
    if e['s']<L0 or e['k'] in ('expire','banner','sp','luck','mem'): continue
    by[(e['k'],(e.get('n') or {}).get('en') or '')].add(e['s'][:10])
  return {k:sorted(v) for k,v in by.items()}
G=evs('gl','2025-07-31'); J=evs('jp','2024-03-28')
print('Je Global-Termin: Abstand zum passenden JP-Termin (gleiches Event, am nächsten an 180 Tagen)')
rows=[]
for key,ds in sorted(G.items()):
  if key not in J: continue
  offs=[]
  for d in ds:
    c=[(D(d)-D(j)).days for j in J[key]]; c=[x for x in c if 60<=x<=330]
    if c: offs.append(min(c,key=lambda x:abs(x-180)))
  if offs: rows.append((key,len(ds),offs))
for key,n,offs in rows:
  m=st.median(offs); sp=max(offs)-min(offs)
  print(f"{key[0]:9} {key[1][:30]:30} n={n:2} matched={len(offs):2} median={m:6.1f} spread={sp:3}  {offs[:14]}")
print('\nN-ter Termin Global gegen n-ten Termin Japan (je seit Start), Abstand in Tagen')
for key,ds in sorted(G.items()):
  if key not in J or len(ds)>12: continue
  js=J[key]; offs=[(D(g)-D(j)).days for g,j in zip(ds,js)]
  print(f"{key[0]:9} {key[1][:30]:30} GL={len(ds)} JP={len(js)} {offs}")
