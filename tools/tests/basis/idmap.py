# Baut die genaue Zuordnung ID -> Teil (S1-S4, R2, R4) je Karte aus den Spieltabellen (17.12.2026).
# Nötig, weil das Ziffernmuster (Karte + Teil) nicht bei jeder Karte stimmt: bei Korai SP (5701) liegen die
# Resonanz-Skills auf 57016xxx/57017xxx/57018xxx, bei Tsukishima SP (5301) sind 52/54 vertauscht, bei Oikawa (1109)
# gehört der Skill 11091111 zu Skill 2. Skill-Nummern und Buff-Nummern sind getrennte Nummernkreise.
# Auf dem PC aus game-capture-setup/server starten:  PYTHONPATH=. python3 <pfad>/idmap.py <ziel.json>
# Regel (wie tools/herkunft/build.py part_of): kennt die Tabelle die Nummer, zählt der Teil nach Muster, wenn die
# Tabelle ihn auch nennt, sonst die Teile laut Tabelle. Ausgegeben werden nur die Abweichungen vom Muster.
import sys, json, collections
import skills, gameconfig
L = skills._list
def pat(i):
    s = str(i)
    if len(s) == 8:
        d = s[4]
        p = 'S' + d if '1' <= d <= '4' else ('R' + s[5] if d == '5' and s[5] in '24' else '')
        return 'c%s:%s' % (s[:4], p) if p else ''
    if len(s) == 9 and s[0] in '12': return 'bm'
    return ''
def closure(sids):
    sk, bf, todo = set(), set(), [s for s in sids if isinstance(s, int)]
    while todo:
        s = todo.pop()
        if s in sk: continue
        sk.add(s)
        for e in L(skills.SKILLS.get(s, {}).get('SkillEffect')):
            if not isinstance(e, dict): continue
            k = str(e.get('Key', '')); v1 = e.get('V1')
            if k == 'OverrideSkill':
                todo += [x for x in (e.get('V1'), e.get('V2')) if isinstance(x, int) and x in skills.SKILLS]
            if not k.startswith('AddBuff') or not isinstance(v1, int): continue
            bf.add(v1)
            if 'ByLevel' in k:
                t = skills.BUFFS.get(v1, {}).get('Type')
                bf |= {v1 + d for d in range(1, 10) if v1 + d in skills.BUFFS and skills.BUFFS[v1 + d].get('Type') == t}
    return sk, bf
lab = {'s': collections.defaultdict(set), 'b': collections.defaultdict(set)}
def add(ids, part):
    sk, bf = closure(ids)
    for i in sk: lab['s'][i].add(part)
    for i in bf: lab['b'][i].add(part)
cards = sorted(c for c in gameconfig.PLAYERS if 1000 <= c <= 9999)
for c in cards:
    for sl in (1, 2, 3, 4):
        ids = []
        for lv in range(1, 30):
            r = skills.SKILLLIST.get(c * 1000 + sl * 100 + lv)
            if r: ids += L(r.get('Skillid'))
        add(ids, 'c%d:S%d' % (c, sl))
    for r in gameconfig.resonance_rows(c):
        n = {4: 1, 6: 2, 8: 3, 10: 4, 12: 5}.get(int(r.get('TotalLevel') or 0))
        if n: add(L(r.get('AddSkill')), 'c%d:R%d' % (c, n))
out, stats = {'s': {}, 'b': {}}, collections.Counter()
for kind in 'sb':
    for i, ls in sorted(lab[kind].items()):
        if i <= 1000000: continue
        p = pat(i)
        if p == 'bm': stats['bond/memory kept'] += 1; continue                 # Bond-/Memory-Effekt in einer Skill-Liste bleibt Bond/Memory
        if p in ls: continue                                                    # Muster stimmt mit der Tabelle
        own = sorted(x for x in ls if x.startswith('c' + str(i)[:4] + ':'))     # nur die Karte, der die Nummer gehört
        if not own: stats['foreign only, kept'] += 1; continue
        if ':R' in p and all(':S' in x for x in own): stats['R number given by a skill, kept'] += 1; continue   # Resonanz-Buff, den ein Skill verteilt: bleibt Resonanz
        if len(own) > 1: out[kind][str(i)] = ''; stats['several parts, no proof'] += 1; continue          # mehrere Teile verteilen ihn: kein eindeutiger Beleg
        out[kind][str(i)] = own[0].split(':')[1]; stats[kind + ' mapped'] += 1
json.dump(out, open(sys.argv[1], 'w'), separators=(',', ':'))
print(len(cards), 'cards', len(lab['s']), 'skills', len(lab['b']), 'buffs', dict(stats))
