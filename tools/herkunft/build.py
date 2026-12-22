"""Herkunft jeder Mechanik (Skill S1-S4, Resonanz R2/R4, Bond, Memory) fuer das Wiki.
Erzeugt wiki/lib/herkunft.js (window.HFH_SRC) und eine CSV-Liste.

Eingaben (lokal, nicht im Repo):
  --caps   capscan2.json  (tools/herkunft/capscan2.py auf dem PC: IDs aus allen Mitschnitten, je Match)
  --gl/--jp gl.json/jp.json (Skilltext-Abgleich 08.12.2026: Tabellen-IDs je Karte/Teil)
  --audit  audit.json (kit_audit.mjs mit paired-Ausgabe, gegen cc/index.html)
  --data   wiki/lib/hfh-data.js
  --reso   resonanceskilldetail.json (Resonanz-Stufen je Karte)
Mitschnitte: Welcher Server ein Match war, entscheidet das Konto im Match, NICHT der Dateiname. Bis 17.12.2026 galt
"hfa_* = JP". Das war falsch: 18 von 20 hfa-Dateien sind Emders Global-Konto, nur hfa_ch1911 und hfa_runs4 sind Japan.

Neuer Weg (ab 17.12.2026), läuft ohne die Eingaben vom PC:
  --base   tools/tests/base.json  (Zählung mit dem Prüfer des Bots client/tests/scan.cjs über alle Mitschnitte: je Schlüssel
           [Global, Japan] Matches, Server je Match aus dem Konto, fehlgeschlagene Skills zählen nicht, Bank-Belege eigens)
  --prev   wiki/lib/herkunft.js   (die Tabellen-Angaben je Teil bleiben wie im letzten Stand: Tabelle Global/JP vorhanden,
           Zahl der abgeglichenen Tabellenwerte; nur die Mitschnitt-Zahlen und die Einstufung werden neu gerechnet)
  python build.py --base tools/tests/base.json --prev wiki/lib/herkunft.js --data wiki/lib/hfh-data.js --out wiki/lib/herkunft.js --csv herkunft.csv
Der alte Weg (--caps/--gl/--jp/--audit/--reso) geht weiter, zählt aber nur noch hfa_ch1911 und hfa_runs4 als Japan.
"""
import argparse, json, re, csv, collections, datetime

ap = argparse.ArgumentParser()
for k in ('caps', 'gl', 'jp', 'audit', 'data', 'out', 'csv', 'sim', 'reso', 'base', 'prev'): ap.add_argument('--' + k)
A = ap.parse_args()

raw = open(A.data, encoding='utf-8').read()
D = json.loads(raw[raw.index('{'):raw.rstrip().rstrip(';').rindex('}') + 1])
CH = {c['id']: c for c in D['characters']}
BONDS = {b['id']: b for b in D['bonds']}
MEMS = {m['id']: m for m in D['memories']}

JP_FILES = ('hfa_ch1911', 'hfa_runs4')   # die einzigen Aufnahmen vom Japan-Konto (Bestand 17.12.2026)
seen = collections.defaultdict(lambda: {'JP': 0, 'GL': 0})    # key -> Matches je Region
benchs = collections.defaultdict(lambda: {'JP': 0, 'GL': 0})  # key -> Matches, in denen der Teil von der Bank wirkte
nmatch = {'JP': 0, 'GL': 0}; nfiles = {'JP': 0, 'GL': 0}
PREV = None
if A.prev:
    # ---- neuer Weg: Mitschnitt-Zahlen aus base.json, Tabellen-Angaben aus dem letzten Stand
    raw = open(A.prev, encoding='utf-8').read()
    PREV = json.loads(raw[raw.index('{'):raw.rstrip().rstrip(';').rindex('}') + 1])
    B = json.load(open(A.base, encoding='utf-8'))
    nmatch = {'JP': B['matches']['jp'], 'GL': B['matches']['gl']}; nfiles = {'JP': B['files']['jp'], 'GL': B['files']['gl']}
    for key, (gl, jp) in B['k'].items():
        m = re.fullmatch(r'c(\d+):([SR]\d)(:bench)?', key)
        if m: k = ('c', int(m.group(1)), m.group(2))
        elif key[0] == 'b': k = ('b', int(key[1:]))
        elif key[0] == 'm': k = ('m', int(key[1:]))
        else: continue
        d = benchs if (m and m.group(3)) else seen
        d[k]['GL'] += gl; d[k]['JP'] += jp
    pairs = {}
else:
    # ---- Tabellen: IDs je Karte und Teil (Global und JP getrennt)
    def tables(path):
        t = collections.defaultdict(set); idl = collections.defaultdict(set)
        for x in json.load(open(path, encoding='utf-8')):
            lab = x['label'][:2]
            ids = x['skills'] + x['buffs']
            cards = {i // 10000 for i in ids if len(str(i)) == 8}
            for c in cards: t[(c, lab)].update(ids)
            for i in ids: idl[i].add(lab)
        return t, idl
    TGL, IDL_GL = tables(A.gl); TJP, IDL_JP = tables(A.jp)
    IDL = collections.defaultdict(set)
    for d in (IDL_GL, IDL_JP):
        for k, v in d.items(): IDL[k] |= v

    def part_of(i):
        s = str(i); d = s[4]
        p = 'S' + d if d in '1234' else ('R' + s[5] if d == '5' and s[5] in '24' else None)
        labs = IDL.get(i)
        if labs:
            if p in labs: return [p]
            return sorted(labs)
        return [p] if p else []

    # Resonanz-Stufen aus resonanceskilldetail (ID = Karte*100+Stufe oder Karte*1000+500+Stufe)
    RESO = set()
    _r = json.load(open(A.reso, encoding='utf-8')); _r = _r['rows'] if isinstance(_r, dict) else _r
    for r in _r:
        i = r['ID']; c, l = (i // 100, i % 100) if i < 1000000 else (i // 1000, i % 1000 % 500)
        if l in (2, 4): RESO.add((c, 'R%d' % l))

    # ---- Mitschnitte
    caps = json.load(open(A.caps, encoding='utf-8'))
    for fname, rec in caps.items():
        reg = 'JP' if fname.startswith(JP_FILES) else 'GL'
        nfiles[reg] += 1
        for ids in rec['matches']:
            nmatch[reg] += 1
            keys = set()
            for i in ids:
                s = str(i)
                if len(s) == 8 and int(s[:4]) in CH:
                    for p in part_of(i): keys.add(('c', int(s[:4]), p))
                elif len(s) == 9 and s[0] == '1' and int(s[1:5]) in BONDS: keys.add(('b', int(s[1:5])))
                elif len(s) == 9 and s[0] == '2' and int(s[:6]) in MEMS: keys.add(('m', int(s[:6])))
            for k in keys: seen[k][reg] += 1

    # ---- Kit-Audit: Tabellenwerte, die der Simulator genauso hat
    aud = json.load(open(A.audit, encoding='utf-8'))
    pairs = collections.Counter(); pissue = collections.defaultdict(list)
    for p in aud['paired']:
        s = str(p['buff']); parts = part_of(p['buff'])
        for part in parts:
            pairs[(p['ch'], part)] += 1
            if p['issues']: pissue[(p['ch'], part)].append(p['issues'][0])

# ---- Von Hand gepflegt: bekannte Abweichungen Text <-> Tabelle und wie der Simulator entscheidet
# cls: tab = Simulator folgt der Tabelle, txt = folgt dem Skilltext (unbestaetigt), obs = Spielerbeobachtung (unbestaetigt),
#      game = im Spiel bestaetigt (Screenshot), cap = mit Mitschnitt abgeglichen
CUR = {
    (6001, 'S1'): ('cap', 'MAINTAIN nur Kuroo + 1 zufälliger Mitspieler: Tabelle (Ziel 34) und JP-Mitschnitte ch1911/runs4 (70 Ballwechsel), seit 4.63.293'),
    (5506, 'S3'): ('tab', 'Text: nur auf dem Feld; Tabelle: auch von der Bank (1x je Abklingzeit). Simulator wie Tabelle seit 4.63.292'),
    (5506, 'S1'): ('tab', 'Satz-Buff bleibt, Moral zählt nur auf dem Feld (wie Tabelle) seit 4.63.292'),
    (1109, 'S3'): ('tab', 'Text: auf dem Feld; Tabelle: Teil 11093131 ohne Feld-Prüfung. Simulator wie Tabelle (kgS3Bench, 4.63.284)'),
    (5303, 'R4'): ('tab', 'Text: auf dem Feld; Tabelle: ohne Feld-Prüfung. Simulator wie Tabelle (yaR4Bench, 4.63.284)'),
    (2605, 'R2'): ('tab', 'Text: auf dem Feld; Tabelle: 26055212 ohne Feld-Prüfung. Simulator wie Tabelle (kuR2Bench, 4.63.284)'),
    (1506, 'S1'): ('tab', 'Skill-Listen S1/S2 in der Tabelle vertauscht; Simulator wie Tabelle (fuSlotSwap, 4.63.285)'),
    (1506, 'S2'): ('tab', 'Skill-Listen S1/S2 in der Tabelle vertauscht; Simulator wie Tabelle (fuSlotSwap, 4.63.285)'),
    (1106, 'S2'): ('tab', 'Text 60 % Chance; Tabelle hat Probability 30/45/60 %. Simulator wie Tabelle'),
    (5103, 'S1'): ('cap', 'Block-Spieler auch auf der Bank (Ziel 28): Tabelle + JP-Mitschnitt (Gegner, peak2111), seit 4.63.292'),
    (5103, 'R2'): ('cap', '+50 % jeder Spike für 1 Satz: Tabelle + JP-Mitschnitt (peak2111), seit 4.63.292'),
    (5104, 'S3'): ('cap', 'Satz-Buff bleibt nach Wechsel: Tabelle + JP-Mitschnitt (futa), seit 4.63.292'),
    (5104, 'R2'): ('cap', 'fuR2 bleibt bei allen, wenn Futakuchi das Feld verlässt: JP-Mitschnitt (4.63.220)'),
    (5205, 'S3'): ('obs', 'Moral-Teile (600/1200) nur auf dem Feld: Entscheidung nach Spielerbeobachtung (shMorCourt); Tabelle gibt 600er auch von der Bank. Grundteil bleibt wie Tabelle'),
    (5205, 'R2'): ('game', '+100 % Strength ab 600 Moral wirkt schon ab R2 (steht so in der Tabelle 5205502), von Emder im Spiel bestätigt'),
    (5205, 'R4'): ('game', 'Exit-Buff ab R2: so von Garena am 12.12.2026 geändert (vorher schon ab R1, Spieler-Screenshot), von Emder im Spiel gemeldet; Tabelle prüft erst ab R4. Unter R4 bleibt er den Satz über, Entfernen wie Tabelle (shR4From/shR4Bench)'),
    (5402, 'R2'): ('cap', 'DEF-Technik +10 %: Text "1 Set(s)", Tabelle 2 Netzüberquerungen, Global-Mitschnitte 85 von 85. Simulator wie Tabelle'),
    (5901, 'R2'): ('cap', 'Text "bis 20 %" (4 Stapel), Tabelle bis 8 Stapel vor dem Spike (Mitschnitte bis 6), beim Spike höchstens 20 %. Simulator wie Tabelle (hjR2Table, 4.63.310)'),
    (1506, 'R2'): ('tab', 'Text: Serve +10 % dauerhaft; Tabelle und Mitschnitte: nur beim Aufschlag aus dem Sprungaufschlag-Skill für 2 Netzüberquerungen. Simulator wie Tabelle (fuR2Serve, 4.63.315)'),
    (2510, 'S1'): ('cap', 'Receive +15 % nur mit der nächsten Annahme, 1 Netzüberquerung: Tabelle + Mitschnitte (15 von 15). Simulator wie Tabelle (saS1Nc, 4.63.310)'),
    (1231, 'S2'): ('cap', 'Text 8 Netzüberquerungen, Tabelle 9, JP-Mitschnitte 13 von 13. Simulator wie Tabelle (oiS2Nc, 4.63.310)'),
    (2605, 'S3'): ('cap', 'Text Reflex +20 % für 2 Netzüberquerungen, Tabelle 1, Mitschnitte 9 von 9. Simulator wie Tabelle (hoS3Nc, 4.63.310)'),
    (1705, 'S3'): ('tab', 'Set +10 % auf jeder Stufe (Text: 8/10/12 %). Simulator wie Tabelle (seit 4.63.247)'),
    (2201, 'S1'): ('tab', 'Das feste Power ATK aus dem Text (8/10/12 %) fehlt in der Tabelle. Simulator wie Tabelle (seit 4.63.247)'),
    (2021, 'S1'): ('tab', 'Text und Tabelle nennen dieselben Zahlen, im Text sind S1 und S2 vertauscht. Simulator wie Tabelle'),
    (5203, 'R2'): ('tab', 'Text 1x je Match, Tabelle 1x je Satz; im Simulator gleich (nur ein Satz)'),
    (5501, 'S3'): ('tab', 'Text: auf dem Feld; Tabelle: 55013111 ohne Feld-Prüfung. Simulator wie Tabelle (seit 4.63.246/247); Mitschnitt geplant'),
    (5203, 'S3'): ('tab', 'Text: auf dem Feld; Tabelle: Teile ohne Feld-Prüfung. Simulator wie Tabelle (seit 4.63.246/247)'),
    (1557, 'R4'): ('tab', 'Text: auf dem Feld; Tabelle ohne Feld-Prüfung. Simulator wie Tabelle (seit 4.63.246/247)'),
    (5102, 'R4'): ('tab', 'Text: auf dem Feld; Tabelle ohne Feld-Prüfung. Simulator wie Tabelle (seit 4.63.246/247)'),
}
BCUR = {
    1184: ('cap', 'Aktiv nur mit allen 3 in der Startaufstellung; nach Einwechslung ab der nächsten Rally (Mitschnitte garena/hfa_peak2111)'),
    1163: ('cap', 'Set-Buff geht an Akaashi (5202) wie Text: Mitschnitt hfa_peak2111c'),
}

BENCH_MIN = 3
RNOTE = 'Resonanz-Zeile vorhanden; sie ändert nur Werte eines Skills, die nicht automatisch abgeglichen sind'
def slot_rec(cid, part):
    s = seen.get(('c', cid, part), {'JP': 0, 'GL': 0})
    cur = CUR.get((cid, part))
    if PREV is not None:
        p = (PREV['c'].get(str(cid)) or {}).get(part) or ['txt', 0, 0, 0, 0, '']
        tg, tj, np, reso = bool(p[3] & 1), bool(p[3] & 2), p[4], p[5] == RNOTE
    else:
        tg, tj = bool(TGL.get((cid, part))), bool(TJP.get((cid, part)))
        np = pairs.get((cid, part), 0); reso = (cid, part) in RESO
    if cur and cur[0] in ('txt', 'obs', 'game'): cls, note = cur
    elif s['JP'] or s['GL']: cls, note = 'cap', (cur[1] if cur else '')
    elif cur: cls, note = cur
    elif np: cls, note = 'tab', ''
    elif tg or tj: cls, note = 'tabx', ''
    elif reso: cls, note = 'tabx', RNOTE
    else: cls, note = 'txt', 'Keine Tabellenzeilen im ausgewerteten Tabellenstand (Karte evtl. neuer)'
    bn = benchs.get(('c', cid, part))
    # 7. Feld nur, wenn der Teil in mindestens BENCH_MIN Matches von der Bank gesehen wurde (wie "bestätigt" in der Testliste): [JP, Global]
    return [cls, s['JP'], s['GL'], int(tg) + 2 * int(tj), np, note] + ([[bn['JP'], bn['GL']]] if bn and bn['JP'] + bn['GL'] >= BENCH_MIN else [])

out = {'v': datetime.date.today().isoformat(), 'sim': A.sim or (PREV or {}).get('sim', ''), 'caps': {'JP': [nfiles['JP'], nmatch['JP']], 'GL': [nfiles['GL'], nmatch['GL']]}, 'c': {}, 'b': {}, 'm': {}}
for cid, c in CH.items():
    out['c'][cid] = {k: slot_rec(cid, k) for k in ('S1', 'S2', 'S3', 'S4', 'R2', 'R4') if k in c['skills']}
for bid in BONDS:
    s = seen.get(('b', bid), {'JP': 0, 'GL': 0}); cur = BCUR.get(bid)
    cls = 'cap' if (s['JP'] or s['GL']) else 'tabx'
    out['b'][bid] = [cls, s['JP'], s['GL'], 3, 0, cur[1] if cur else '']
for mid in MEMS:
    s = seen.get(('m', mid), {'JP': 0, 'GL': 0})
    out['m'][mid] = ['cap' if (s['JP'] or s['GL']) else 'tabx', s['JP'], s['GL'], 3, 0, '']

with open(A.out, 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* Herkunft jeder Mechanik im Simulator: erzeugt von tools/herkunft/build.py – nicht von Hand ändern */\n')
    f.write('window.HFH_SRC=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')

LAB = {'cap': 'Mitschnitt', 'tab': 'Spieltabelle', 'tabx': 'Skilltext (Tabelle vorhanden, Werte nicht abgeglichen)', 'txt': 'Nur Skilltext (unbestätigt)', 'obs': 'Spielerbeobachtung (unbestätigt)', 'game': 'Im Spiel bestätigt (Screenshot)'}
with open(A.csv, 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f, delimiter=';')
    w.writerow(['Art', 'ID', 'Name', 'Teil', 'Herkunft', 'Mitschnitt JP (Matches)', 'Mitschnitt Global (Matches)', 'Tabelle Global', 'Tabelle JP', 'Tabellenwerte = Simulator', 'Hinweis', 'Von der Bank JP (Matches)', 'Von der Bank Global (Matches)'])
    for cid, d in sorted(out['c'].items()):
        for k, r in d.items(): w.writerow(['Spieler', cid, CH[cid]['name'], k, LAB[r[0]], r[1], r[2], 'ja' if r[3] & 1 else 'nein', 'ja' if r[3] & 2 else 'nein', r[4], r[5]] + (r[6] if len(r) > 6 else ['', '']))
    for bid, r in sorted(out['b'].items()): w.writerow(['Bond', bid, BONDS[bid]['name'], '', LAB[r[0]], r[1], r[2], '', '', '', r[5]])
    for mid, r in sorted(out['m'].items()): w.writerow(['Memory', mid, MEMS[mid]['name'], '', LAB[r[0]], r[1], r[2], '', '', '', r[5]])
cnt = collections.Counter(r[0] for d in out['c'].values() for r in d.values())
print('Spieler-Teile', dict(cnt), 'Bonds', collections.Counter(r[0] for r in out['b'].values()), 'Memories', collections.Counter(r[0] for r in out['m'].values()), out['caps'])
