import json,glob,collections,sys
B={(d['src'],d['i']):d for d in json.load(open('../../mitschnitt-bestand/bestand.json'))}
M=[];seen=set();dup=0;nob=0
for f in sorted(glob.glob('out3/*.out')):
    for l in open(f):
        d=json.loads(l)
        if 'keys' not in d: continue
        b=B.get((d['src'],d['i']))
        if not b: nob+=1
        d['srv']=(b['srv'].lower() if b else ('jp' if d['src'].startswith(('hfa_ch1911','hfa_runs4')) else 'gl')); d['srv']='gl' if d['srv']=='gl' else 'jp'
        d['pb']=bool(b and b['playback']); d['ct']=b['ct'] if b else 0; d['pvpb']=b['pvp'] if b else None
        if d['h'] in seen: dup+=1; continue
        seen.add(d['h']); M.append(d)
print('matches',len(M),'dup',dup,'not in bestand',nob,'playback',sum(m['pb'] for m in M),'ok',sum(m['ok'] for m in M),'frames>0',sum(m['frames']>0 for m in M),'bad',sum(m['bad'] for m in M),'pvp mismatch',sum(1 for m in M if m['pvpb'] is not None and m['pvpb']!=m['pvp']))
print('by srv/pvp',collections.Counter((m['srv'],m['pvp']) for m in M if m['frames']>0))
json.dump(M,open('matches.json','w'))
cnt=collections.defaultdict(lambda:{'gl':0,'jp':0})
use=[m for m in M if m['ok'] and m['frames']>0 and not m['pb']]
for m in use:
    for k in set(m['keys']): cnt[k][m['srv']]+=1
tot=collections.Counter(m['srv'] for m in use)
files={v:len(set(m['src'] for m in use if m['srv']==v)) for v in ('gl','jp')}  # Mitschnitt-Dateien je Server (für die Wiki-Seite Herkunft)
json.dump({'matches':dict(tot),'files':files,'k':{k:[v['gl'],v['jp']] for k,v in sorted(cnt.items())}},open('base.json','w'),separators=(',',':'))
print('used',dict(tot),'keys',len(cnt),'bench keys',{k:v for k,v in cnt.items() if k.endswith(':bench')})
card=sys.argv[1] if len(sys.argv)>1 else '5401'
st=collections.Counter()
for m in use:
    cs=[c for c in m['cards'] if c[3:].startswith(card)]
    if not cs: continue
    ks=sorted(k for k in m['keys'] if k.startswith('c'+card))
    st[(m['srv'],tuple(c[:3] for c in cs),tuple(ks))]+=1
for k,v in st.most_common(30): print(v,k)
