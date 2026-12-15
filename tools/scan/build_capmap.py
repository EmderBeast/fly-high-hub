r"""
scan/data/capmap.json für scan/konto.js (Konto aus dem Spiel-Mitschnitt, 13.12.2026): Spieltabellen -> kleine Zuordnung.
  spec  {potential conf: [Set-Name wie HFH.POT_SETS, Platz 0-5, Seltenheit]}   (specialty + specialtysuitconf)
  attr  {attr id: [1 Haupt / 2 Neben, Wert-Art]}  0-6 fest, 200+ Prozent, 9-14 Awareness ... (specialtyattrconf)
  aval  {attr id: {Seltenheit: [Wert je Stufe]}}  Haupt: Stufe +0..+12, Neben: attr_lev 0..4 (= 1..5 Rolls); fest /10000, sonst /100 (%)
  mem   {recalling conf: Skill-ID = Memory-ID des Hubs}   coach {conf: [Name, CoachRare]}
  cbuff {coachbuff id: [Positional-Advantage-Kürzel des Hubs, Werte nach Platzhalter {i} des Hub-Texts]}
  cheer {supportconf id: Cheer-ID des Hubs}
Läuft am PC im Server-Ordner (braucht gameconfig/scanimport/coach und gamedata/cfg):
  cd D:\HFH\game-capture-setup\server  &&  python <hub>/tools/scan/build_capmap.py <hub>/scan/data/capmap.json
Neu bauen, wenn neue Potential-Sets, Memories, Coaches oder Cheers ins Spiel kommen.
"""
import json, re, sys
sys.path.insert(0, '.')
import gameconfig, scanimport, admin, coach
CFG = gameconfig.CFG
def t(n): return json.load(open(CFG / (n + '.json'), encoding='utf-8'))
E = scanimport._english
SETS = ['Status EnH.', 'Morale Surge', 'Power Vibe', 'Power Rise', 'Precise Serve', 'Precise Set', 'Setter Dump', 'Rapid Quick Attack', 'Sharp Sense', 'Awareness EnH.', 'Precise Block', 'Block Movement', 'Assist Receive', 'Supreme Receive', 'Forceful Guard']
byn = {scanimport._norm(s): s for s in SETS}
suit = {}
for r in t('specialtysuitconf'):
    n = E(r.get('Name')); suit[r['ID']] = byn.get(scanimport._norm(n), n)
spec = {}
for r in t('specialty'):
    spec[r['ID']] = [suit.get(r['SuitID'], str(r['SuitID'])), r.get('Position') or 0, r.get('Rare') or 0]
attr = {}
for r in t('specialtyattrconf'):
    attr.setdefault(r['AttrID'], [r.get('Attrtype'), r.get('Attr', 0)])
aval = {}
for r in t('specialtyattrconf'):
    a = attr[r['AttrID']][1]
    v = (r.get('Value') or 0) / (10000 if 0 <= a <= 6 else 100)
    lst = aval.setdefault(r['AttrID'], {}).setdefault(r.get('Rare') or 0, [])
    lv = r.get('Level') or 0
    while len(lst) <= lv: lst.append(None)
    lst[lv] = round(v, 2)
mem = {r['ID']: r['SkillId'] for r in t('recalling')}
coaches = {r['ID']: [E(r.get('CoachName')), r.get('CoachRare')] for r in t('coachlist')}
keys = {(scanimport._pa_key(v), k[0]): k for k, v in scanimport.PA_TEXTS.items()}
TIER = {1: 'b', 2: 'p', 3: 'o', 4: 'r'}
cbuff = {}
for b, r in coach.BUFFS.items():
    k = keys.get((scanimport._pa_key(E(r.get('BuffName'))), TIER.get(r.get('Rare'))))
    nums = [float(x) for x in str(r.get('BuffNumber') or '').split('_') if x]
    # game values belong to the game text's placeholders; the hub's v[i] is placeholder {i} of the hub text
    gt = E(r.get('BuffName'))
    seq = [nums[int(i)] for i in re.findall(r'\{(\d)\}', gt) if int(i) < len(nums)] or nums
    v = list(nums)
    if k:
        idx = [int(i) for i in re.findall(r'\{(\d)\}', scanimport.PA_TEXTS[k])]
        if len(idx) == len(seq):
            v = [0.0] * (max(idx) + 1)
            for i, x in zip(idx, seq):
                v[i] = x
    cbuff[b] = [k, v]
    if b in (3111,) or (k in ('o8', 'r8') and b % 7 == 0):
        print(b, k, gt, nums, v)
cheer = {v: k for k, v in scanimport.CHEERS.items()}
out = dict(v=2, spec=spec, attr=attr, aval=aval, mem=mem, coach=coaches, cbuff=cbuff, cheer=cheer)
json.dump(out, open(sys.argv[1], 'w'), separators=(',', ':'))
print(len(spec), len(attr), len(mem), len(coaches), len(cbuff), sum(1 for v in cbuff.values() if v[0]), 'suits', sorted(set(suit.values())))
