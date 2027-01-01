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
import argparse, json, re, csv, collections, datetime, os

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
        elif re.fullmatch(r'[bm]\d+', key): k = (key[0], int(key[1:]))
        else: continue   # Wechsel-Tests (c…:S1:out, b…:lib) zählen hier nicht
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
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tests', 'idmap.json'), encoding='utf-8') as f:
        BOND_MAP = json.load(f).get('bond', {})     # Nummern, deren Bond nicht in den Stellen 2 bis 5 steht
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
                elif len(s) == 9 and s[0] == '1' and int(BOND_MAP.get(s, s[1:5])) in BONDS: keys.add(('b', int(BOND_MAP.get(s, s[1:5]))))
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
# (Karte, Teil): (cls, Hinweis deutsch, Hinweis englisch). Die Hinweise stehen im Wiki unter dem Skilltext und gehen ins Wissen von
# Discord-Bot und Web-Chat (tools/wissen/wiki.cjs). Aufbau: "<was im Spiel gilt> (<Beleg>). Simulator <wie gerechnet> (<Regel>, <Version>)".
# Spieler und Bot sehen nur den Teil vor " Simulator ", Regelnamen und Versionen gehören deshalb dahinter (check_notes prüft das).
CUR = {
    # ---- SP
    (5102, 'R4'): ('tab', 'Die Grundwerte +10 % gibt es nur, solange er auf dem Feld steht; ATK- und DEF-Technik laufen auch von der Bank weiter (Tabelle ohne Feld-Prüfung). Simulator wie Tabelle (seit 4.63.246/247)',
        'The Basic Stats +10 % only while he is on the court; the ATK and DEF Technique parts also go on from the bench (table has no on-court check). Simulator as the table (since 4.63.246/247)'),
    (5103, 'S1'): ('cap', 'Den Block-Bonus bekommen alle eigenen Spieler mit Block-Skill, auch die auf der Bank, und er bleibt den Satz über, wenn er ausgewechselt wird (Tabelle, JP-Mitschnitt). Simulator wie Tabelle (Ziel 28, aoS1Bench, 4.63.239)',
        'All your players with a block skill get the Block bonus, also those on the bench, and it stays for the set after he is subbed out (table, JP capture). Simulator as the table (target 28, aoS1Bench, 4.63.239)'),
    (5103, 'R2'): ('cap', 'Die +50 % gelten für jeden Spike dieser Spieler bis Satzende, nicht nur für den nächsten (Tabelle, JP-Mitschnitt). Simulator wie Tabelle (aoR2Table, 4.63.292)',
        'The +50 % count for every spike of these players until the end of the set, not only for the next one (table, JP capture). Simulator as the table (aoR2Table, 4.63.292)'),
    (5104, 'S3'): ('cap', 'Die Spike-Power +60/80/100 % bekommen die Spieler, die auf dem Feld stehen, wenn [ULTRA SPIKE] in die Abklingzeit geht. Sie bleibt bis Satzende, auch nach seiner Auswechslung (Tabelle 51043121, JP-Mitschnitt). Es zählen alle eigenen Spieler mit Block-Skill, auch er selbst und die Bank, seit dem Dezember-Update aber nur er und die Spieler nach ihm in der Aufstellung (53 von 53). Simulator wie Tabelle (fuS3Table, 4.63.292), die Spieler im Club Contest wie in den Mitschnitten (fuS3Team, fuS3Order, 4.63.336)',
        'The spike power +60/80/100 % goes to the players on the court when [ULTRA SPIKE] goes on cooldown. It stays until the end of the set, also after he was subbed out (table 51043121, JP capture). All of your players with a block skill count, himself and the bench included, but since the December update only he and the players after him in the lineup (53 of 53). Simulator as the table (fuS3Table, 4.63.292), the players in Club Contest as in the captures (fuS3Team, fuS3Order, 4.63.336)'),
    (5104, 'R2'): ('cap', 'Die Stapel (Grundwerte +10 %, bis 30 %) bleiben bei allen, wenn er das Feld verlässt (JP-Mitschnitt). Simulator so (fuR2, 4.63.220)',
        'The stacks (Basic Stats +10 %, up to 30 %) stay on everyone when he leaves the court (JP capture). Simulator the same (fuR2, 4.63.220)'),
    (5203, 'S2'): ('cap', 'Trifft alle Gegner auf dem Feld, auch wenn ihr Zuspiel-Skill gerade bereit ist: Nach diesem Aufschlag war das erste Zuspiel in 0 von 22 Fällen ein Skill, nach anderen Aufschlägen in etwa 70 % (Tabelle, Global-Mitschnitte). Simulator wie Tabelle, nur im Peak (aoS2OppSetCd, 4.63.319)',
        'Hits all opponents on the court, also when their Set skill is ready: after this serve the first set was a skill in 0 of 22 cases, after other serves in about 70 % (table, Global captures). Simulator as the table, Peak only (aoS2OppSetCd, 4.63.319)'),
    (5203, 'S3'): ('tab', 'Den ersten Stapel [Lock Down] bekommen die Gegner in jedem Ballwechsel neu, nicht nur zum Anpfiff (Tabelle, 63 Mitschnitte). Laut Tabelle wirken Teile auch von der Bank. Simulator wie Tabelle (aoS3Round, 4.63.308)',
        'The opponents get the first stack of [Lock Down] again in every rally, not only at the start of the match (table, 63 captures). By the table parts of it also work from the bench. Simulator as the table (aoS3Round, 4.63.308)'),
    (5203, 'R2'): ('tab', 'Punktet der Gegner, bekommen alle Gegner auf dem Feld einen Stapel [Lock Down], nicht nur der Punktemacher (Tabelle, Mitschnitte). Simulator wie Tabelle (aoS3Round, 4.63.308); das Zurücksetzen steht im Text 1x je Match, in der Tabelle 1x je Satz, dort dasselbe (nur ein Satz)',
        'When the opponent scores, all opponents on the court get a stack of [Lock Down], not only the scorer (table, captures). Simulator as the table (aoS3Round, 4.63.308); the reset is once per match in the text and once per set in the table, the same there (one set only)'),
    (5204, 'R2'): ('tab', 'Die ATK-Technik +20 % bleibt nach dem Awakening bis Satzende (Tabelle 52045211). Simulator wie Tabelle (4.63.247)',
        'The ATK Technique +20 % stays after the Awakening until the end of the set (table 52045211). Simulator as the table (4.63.247)'),
    (5205, 'S1'): ('tab', 'Global: Der Zähler endet bei 99 Stapeln, das Set-Plus also bei 49,5 %, nicht bei 50/60 %. Japan seit 26.11.2026: 120 Stapel, 60 % (Tabelle). Simulator je Spielfassung (GL_VALUES, 4.63.264)',
        'Global: the counter stops at 99 stacks, so the Set bonus ends at 49.5 %, not at 50/60 %. Japan since 26 Nov 2026: 120 stacks, 60 % (table). Simulator by game version (GL_VALUES, 4.63.264)'),
    (5205, 'S2'): ('tab', 'Global: Abklingzeit 8 Netzüberquerungen, nicht 6. Japan seit 26.11.2026: 6 (Tabelle). Simulator je Spielfassung (GL_VALUES, 4.63.264)',
        'Global: cooldown 8 net crossings, not 6. Japan since 26 Nov 2026: 6 (table). Simulator by game version (GL_VALUES, 4.63.264)'),
    (5205, 'S3'): ('obs', 'Die Strength-Teile ab 600 und 1200 Teammoral zählen nur, solange er auf dem Feld steht, und enden, wenn er es verlässt (von Spielern im Spiel beobachtet; laut Tabelle käme der Teil ab 600 auch von der Bank). Simulator wie beobachtet (shMorCourt, 4.63.286)',
        'The Strength parts from 600 and 1200 Team Morale only count while he is on the court and end when he leaves it (seen by players in the game; by the table the part from 600 would also come from the bench). Simulator as observed (shMorCourt, 4.63.286)'),
    (5205, 'R2'): ('game', 'Die Strength +100 % ab 600 Teammoral, die bei R4 steht, wirkt schon ab R2 (Tabelle 5205502, im Spiel bestätigt). Simulator so',
        'The Strength +100 % from 600 Team Morale that is written under R4 already works from R2 (table 5205502, confirmed in the game). Simulator the same'),
    (5205, 'R4'): ('game', 'Strength und Spirit +40 % nach dem Ende des Teammoralschubs durch Skill 3 gibt es schon ab R1 (zwei Global-Mitschnitte vom 29.12.2026: alle 6 Feldspieler, Shirabu mit R1; für Japan noch kein Mitschnitt). Unter R4 bleiben sie den ganzen Satz; mit R4 enden sie beim nächsten Teammoralschub, der beginnt, während er auf dem Feld steht (im Spiel gemeldet, Tabelle). Simulator so (shR4From/shR4Bench, 4.63.332)',
        'Strength and Spirit +40 % after skill 3 ends the Team Morale Awakening already come from R1 (two Global captures of 29 Dec 2026: all 6 players on court, Shirabu at R1; no capture for Japan yet). Below R4 they stay for the whole set; with R4 they end at the next Awakening that starts while he is on the court (reported in the game, table). Simulator the same (shR4From/shR4Bench, 4.63.332)'),
    (5303, 'R4'): ('tab', 'Das Team behält die Technik-Boni, nachdem er ausgewechselt wurde (Tabelle 53035411/21 ohne Feld-Prüfung). Simulator wie Tabelle (yaR4Bench, 4.63.284)',
        'The team keeps the Technique bonuses after he is subbed out (table 53035411/21 has no on-court check). Simulator as the table (yaR4Bench, 4.63.284)'),
    (5304, 'S4'): ('cap', 'Debuffs gehen weg und die Techniken +15 % kommen schon vor seiner Annahme und zählen für sie (JP-Mitschnitte 4 von 4). Simulator so (kiS4Before, 4.63.217)',
        'Debuffs are removed and the Techniques +15 % come before his own receive and count for it (JP captures 4 of 4). Simulator the same (kiS4Before, 4.63.217)'),
    (5401, 'S1'): ('tab', 'Die Höchst-Stamina sinkt am Rundenende auch, wenn er auf der Bank sitzt (Tabelle 54011131 ohne Feld-Prüfung). Simulator wie Tabelle (4.63.247)',
        'His max stamina also drops at the end of a round while he sits on the bench (table 54011131 has no on-court check). Simulator as the table (4.63.247)'),
    (5401, 'R4'): ('tab', 'Höchst-Stamina 80 gilt ab Anpfiff auch auf der Bank; die Strength bekommt er in seiner ersten Runde auf dem Feld (Tabelle 54015411/12). Simulator wie Tabelle (4.63.247)',
        'Max stamina 80 holds from the start of the match, on the bench too; he gets the Strength in his first round on the court (table 54015411/12). Simulator as the table (4.63.247)'),
    (5402, 'S1'): ('cap', 'Set +10 % und Awareness +30 % nach einem Mehrfachblock gelten nur für sein eigenes nächstes Zuspiel (Tabelle 54021161; in Garena-Mitschnitten nie bei einem anderen Zuspieler). Simulator wie Tabelle (koS1Self, 4.63.252)',
        'Set +10 % and Awareness +30 % after a multi-player block only count for his own next set (table 54021161; never on another setter in Garena captures). Simulator as the table (koS1Self, 4.63.252)'),
    (5402, 'R2'): ('cap', 'DEF-Technik +10 %: Text "1 Match", Tabelle 2 Netzüberquerungen, Global-Mitschnitte 85 von 85. Simulator wie Tabelle',
        'DEF Technique +10 %: text "1 match", table 2 net crossings, Global captures 85 of 85. Simulator as the table'),
    (5501, 'S3'): ('tab', 'Wirkt laut Tabelle auch, wenn er auf der Bank sitzt (55013111 ohne Feld-Prüfung). Bei 4 [Leading] setzt jeder eigene Punktemacher auf dem Feld seine Abklingzeiten zurück, nicht nur ein [Inspired] (55013141). Simulator wie Tabelle (seit 4.63.246/247); Mitschnitt geplant',
        'By the table it also works while he sits on the bench (55013111 has no on-court check). At 4 [Leading] any of your players on the court who scores resets his cooldowns, not only an [Inspired] one (55013141). Simulator as the table (since 4.63.246/247); capture planned'),
    (5502, 'S4'): ('cap', 'Reflex, Spirit und der Abzug aus Skill 3 (Annahme-Power −50 %) zählen schon für dieselbe Annahme (Tabelle; 104 von 104 Mitschnitt-Stellen). Simulator wie Tabelle (iwS4Now, 4.63.311)',
        'Reflex, Spirit and the penalty of skill 3 (Receive power −50 %) already count for this same receive (table; 104 of 104 places in captures). Simulator as the table (iwS4Now, 4.63.311)'),
    (5504, 'S2'): ('cap', 'Abklingzeit 8 Netzüberquerungen, nicht 6 (Tabelle; JP-Mitschnitt: Zähler 7 bis 1). Simulator wie Tabelle (giS2Cd, 4.63.301)',
        'Cooldown 8 net crossings, not 6 (table; JP capture: counter 7 to 1). Simulator as the table (giS2Cd, 4.63.301)'),
    (5506, 'S1'): ('tab', 'Die Defense Technique der Mitspieler bleibt den Satz über, auch nach seiner Auswechslung; Teammoral zählt dafür nur, solange er auf dem Feld steht (Tabelle 55061111/12). Simulator wie Tabelle (koS1Keep, 4.63.292)',
        'The Defense Technique of the teammates stays for the set, also after he was subbed out; Team Morale only counts for it while he is on the court (table 55061111/12). Simulator as the table (koS1Keep, 4.63.292)'),
    (5506, 'S3'): ('tab', 'Reflex und Spirit +150 % gibt er auch von der Bank, 1x je Abklingzeit von [ADAPTIVE SPIKE] (Tabelle, im Mitschnitt noch nicht gesehen). Simulator wie Tabelle (koS3Bench, 4.63.292)',
        'He also gives Reflex and Spirit +150 % from the bench, once per cooldown of [ADAPTIVE SPIKE] (table, not seen in a capture yet). Simulator as the table (koS3Bench, 4.63.292)'),
    (5601, 'S4'): ('tab', 'Das Spiel zeigt Abklingzeit 0; wirklich beginnt sie bei 2 Netzüberquerungen und wird mit jedem Einsatz um 2 länger (Tabelle). Simulator wie Tabelle',
        'The game shows cooldown 0; it really starts at 2 net crossings and gets 2 longer with every use (table). Simulator as the table'),
    (5602, 'R2'): ('cap', 'Es zählt jeder aktive Set-Skill der eigenen Spieler, nicht nur Set-Ultimates (JP-Mitschnitte 7 von 7). Simulator so (amR2Skills, 4.63.228)',
        'Every active Set skill of your players counts, not only Set Ultimates (JP captures 7 of 7). Simulator the same (amR2Skills, 4.63.228)'),
    (5603, 'S2'): ('cap', 'Abklingzeit 6 Netzüberquerungen, nicht 8 (Tabelle, JP-Mitschnitte). Simulator wie Tabelle (osS2Cd, 4.63.301)',
        'Cooldown 6 net crossings, not 8 (table, JP captures). Simulator as the table (osS2Cd, 4.63.301)'),
    (5701, 'S2'): ('tab', 'Es gelten die Abklingzeiten aus dem Text: 6 für Aufschlag und Annahme, 10 für den Block. Die 8, die das Spiel oben anzeigt, gilt für keinen davon (Tabelle). Simulator wie Tabelle',
        'The cooldowns of the text count: 6 for serve and receive, 10 for the block. The 8 that the game shows at the top applies to none of them (table). Simulator as the table'),
    (5701, 'S3'): ('cap', 'Strength/Spirit kommen auch mitten im Ballwechsel, sobald Awareness oder Reflex über der Grenze liegt, und werden am Ende des Ballwechsels neu geprüft (1.722 von 1.856 Ballkontakten in Mitschnitten). Simulator im Club Contest so (korS3Cd, 4.63.336), in Peak noch nach der alten Regel (korS3Pos1)',
        'Strength/Spirit come as soon as Awareness or Reflex passes the limit, also mid-rally, and are checked again at the rally end (1,722 of 1,856 touches). Simulator the same in Club Contest (korS3Cd), Peak by the old rule'),
    (5701, 'R4'): ('cap', 'Strength/Spirit stapeln höchstens 4-mal, also bis +160 %, nicht 200 % (Tabelle 57018131). Kritisch sind alle seine Aufschläge, Annahmen und Blocks, auch ohne Skill (57018111-13). Simulator wie Tabelle (4.63.202/247)',
        'Strength/Spirit stack at most 4 times, so up to +160 %, not 200 % (table 57018131). All his serves, receives and blocks are Critical, also without a skill (57018111-13). Simulator as the table (4.63.202/247)'),
    (5702, 'S2'): ('cap', 'Abklingzeit 6 Netzüberquerungen, nicht 8 (Tabelle, JP- und Global-Mitschnitte). Simulator wie Tabelle (hiS2Cd, 4.63.301)',
        'Cooldown 6 net crossings, not 8 (table, JP and Global captures). Simulator as the table (hiS2Cd, 4.63.301)'),
    (5702, 'R4'): ('tab', 'Die +2000 der vorderen Reihe gehen auch auf Power ATK, nicht nur auf Block und Quick ATK (Tabelle 57025412). Simulator wie Tabelle (4.63.247)',
        'The +2000 of the front row also go to Power ATK, not only to Block and Quick ATK (table 57025412). Simulator as the table (4.63.247)'),
    (5801, 'S1'): ('cap', 'Set/Receive wachsen mit höchstens 20 [Maintain]-Stapeln: bis +10/15/20 % statt 15/20/25 % (Tabelle, JP-Mitschnitte). Als Spieler mit Annahme-Skill zählen auch alle mit einem Quick-Skill, auch bei S3 und R4 (78 Stellen in Mitschnitten). Simulator so (kmS1Cap, 4.63.232/246)',
        'Set/Receive grow with at most 20 [Maintain] stacks: up to +10/15/20 %, not 15/20/25 % (table, JP captures). Players with a Quick skill count as players with a receive skill too, also for S3 and R4 (78 places in captures). Simulator the same (kmS1Cap, 4.63.232/246)'),
    (5801, 'S3'): ('cap', 'Die erste misslungene Annahme je Ballwechsel wird PERFECT, nicht nur eine mit BAD: Auch Bälle, die sonst auf dem Boden landen, holt er (58 von 61 in Global-Mitschnitten, 38 davon Bodenbälle). Die zweite im selben Ballwechsel rettet er nicht mehr (0 von 11), und auch keine, wenn er nicht auf dem Feld steht (0 von 24). Endet ein Ballwechsel mit 0 Ausdauer bei ihm, fehlen Strength und Spirit im nächsten (25 von 26). Simulator rettet bisher nur Annahmen mit BAD (gemeldet), die 0 Ausdauer zählt im Club Contest (kmS3Exh, 4.63.336)',
        'The first failed receive of a rally becomes PERFECT, not only a BAD one: he also saves balls that would hit the floor (58 of 61 in Global captures, 38 of them floor balls). He does not save a second one in the same rally (0 of 11), and none from the bench (0 of 24). If a rally ends with him at 0 stamina, Strength and Spirit are missing in the next one (25 of 26). Simulator so far only saves BAD receives (reported), the 0 stamina counts in Club Contest (kmS3Exh, 4.63.336)'),
    (5802, 'S1'): ('cap', '[Scoring Ace] gibt +1000 auf alle 7 Grundwerte, nicht +500 (Tabelle 58021121, 125 von 125 Matches). Simulator wie Tabelle (4.63.246)',
        '[Scoring Ace] gives +1000 on all 7 Basic Stats, not +500 (table 58021121, 125 of 125 matches). Simulator as the table (4.63.246)'),
    (5802, 'S2'): ('cap', 'Abklingzeit 6 Netzüberquerungen, nicht 8 (Tabelle, JP-Mitschnitte). Simulator wie Tabelle (lvS2Cd, 4.63.301)',
        'Cooldown 6 net crossings, not 8 (table, JP captures). Simulator as the table (lvS2Cd, 4.63.301)'),
    (5802, 'R2'): ('cap', 'Die +15 % bleiben beim letzten [Scoring Ace], wenn Lev das Feld verlässt; die +1000 Grundwerte aus Skill 1 enden dann sofort (Tabelle, 3 von 3 Mitschnitten). Simulator rechnet es so (leR2Stay, 4.63.327)',
        'The +15 % stay on the last [Scoring Ace] when Lev leaves the court; the +1000 Basic Stats of skill 1 end at once (table, 3 of 3 captures). Simulator does the same (leR2Stay, 4.63.327)'),
    (5802, 'R4'): ('cap', 'Solange Lev auf dem Feld steht, bekommt jeder eigene Spieler dort die +20 % Power je PERFECT-Berührung, nicht nur das [Scoring Ace]; gezählt wird je Ballwechsel. In 60 Matches waren es bei Angriffen mit dem Bonus im Schnitt +45 %, höchstens +160 %; die 300 % aus dem Text kamen nie vor. Das kommt zum Prozentwert des Skills dazu, der Schlag wird dadurch etwa 9 % stärker. Strength/Spirit +5 % je eigenem Punkt (höchstens +50 %) bekommt nur das Ass; auch Punkte, während Lev ausgewechselt ist, zählen dafür (10 Global-Mitschnitte). Simulator verteilt den Bonus wie die Tabelle (4.63.246) und zählt PERFECT wie im Spiel, nicht mehr jede kritische Berührung (perfectReal, 4.63.327)',
        'While Lev is on the court, every one of your players there gets the +20 % power per PERFECT touch, not only the [Scoring Ace]; it is counted per rally. In 60 matches attacks with the bonus had +45 % on average and +160 % at most; the 300 % of the text never came up. It is added to the percentage of the skill, so the hit itself gets about 9 % stronger. Strength/Spirit +5 % per own point (at most +50 %) only go to the ace; points also count for it while Lev sits on the bench (10 Global captures). Simulator gives the bonus as the table does (4.63.246) and counts PERFECT like the game, no longer every critical touch (perfectReal, 4.63.327)'),
    (5901, 'S1'): ('cap', 'Das Quick ATK +20 % bleibt ab dem nächsten Spike des Spielers noch 2 Netzüberquerungen (Tabelle 59011131, Mitschnitte 27 von 27). Simulator wie Tabelle (hjS1Nc, 4.63.310)',
        'The Quick ATK +20 % stays for 2 net crossings from the player\'s next spike on (table 59011131, captures 27 of 27). Simulator as the table (hjS1Nc, 4.63.310)'),
    (5901, 'R2'): ('cap', 'Text "bis 20 %" (4 Stapel), Tabelle bis 8 Stapel vor dem Spike (Mitschnitte bis 6), beim Spike höchstens 20 %. Simulator wie Tabelle (hjR2Table, 4.63.310)',
        'Text "up to 20 %" (4 stacks), table up to 8 stacks before the spike (captures up to 6), at most 20 % at the spike. Simulator as the table (hjR2Table, 4.63.310)'),
    (5901, 'R4'): ('cap', 'Die Awareness sinkt je [Yearning]-Stapel um 60 % für 2 Netzüberquerungen, nicht um 100 % (Tabelle 59015421). Simulator wie Tabelle (hjR4Tab)',
        'Awareness drops by 60 % per [Yearning] stack for 2 net crossings, not by 100 % (table 59015421). Simulator as the table (hjR4Tab)'),
    (5902, 'S2'): ('tab', 'Global: Der Aufschlag kommt nur mit 100 % statt 160/180/200 %, das Plus von 60/80/100 % liegt stattdessen 2 Netzüberquerungen auf seiner Annahme (Tabelle 59022111-13). Japan: wie im Text. Simulator je Spielfassung (kjS2Table, 4.63.297)',
        'Global: the serve only has 100 % instead of 160/180/200 %, the extra 60/80/100 % sit on his Receive for 2 net crossings instead (table 59022111-13). Japan: as in the text. Simulator by game version (kjS2Table, 4.63.297)'),
    (5903, 'S1'): ('cap', 'Höchstens 3 Stapel [Steadfast]; der Text nennt keine Grenze (Tabelle 59031121, Mitschnitte bis 3). Simulator wie Tabelle (njS1Max, 4.63.310)',
        'At most 3 stacks of [Steadfast]; the text names no limit (table 59031121, captures up to 3). Simulator as the table (njS1Max, 4.63.310)'),
    (6001, 'S1'): ('cap', '[MAINTAIN] bekommen nur Kuroo und 1 zufälliger Mitspieler auf dem Feld, nicht alle (Tabelle, JP-Mitschnitte mit 70 Ballwechseln). Simulator wie Tabelle (kfS1One, Ziel 34, 4.63.293)',
        'Only Kuroo and 1 random teammate on the court get [MAINTAIN], not everyone (table, JP captures with 70 rallies). Simulator as the table (kfS1One, target 34, 4.63.293)'),
    (6001, 'S2'): ('cap', 'Die Set-Werte +2000 nach einer PERFECT-Annahme oder -Rettung gab es auch, während Kuroo ausgewechselt war (nur 1 JP-Mitschnitt). Simulator gleich',
        'The Set stats +2000 after a PERFECT receive or save also came while Kuroo sat on the bench (only 1 JP capture). Simulator the same'),
    (6002, 'S3'): ('cap', 'Die 5 Stamina nach eigenem Punkt gibt es erst ab 6 [Fly] (JP-Mitschnitte). Simulator so (dfHeal6, 4.63.224)',
        'The 5 Stamina after your own point only come from 6 [Fly] on (JP captures). Simulator the same (dfHeal6, 4.63.224)'),
    (6102, 'S3'): ('tab', 'Gezählt werden alle im Match verbrauchten [Effort]-Stapel. Global: Unter 5 Stapeln am Rundenende zählen sie, bleiben aber erhalten; Japan verbraucht sie immer (Tabelle 61023112). Simulator je Spielfassung (4.63.247/291)',
        'All [Effort] stacks used up in the match count. Global: with fewer than 5 stacks at the end of a round they count but are kept; Japan always uses them up (table 61023112). Simulator by game version (4.63.247/291)'),
    # ---- UR
    (1109, 'S1'): ('tab', 'Quick ATK für den Angreifer: 15 % seines Set-Werts, nicht 18 %, und bei jedem Zuspiel von ihm (Tabelle 11091121). Simulator wie Tabelle (4.63.247)',
        'Quick ATK for the spiker: 15 % of his Set stat, not 18 %, and with every set of his (table 11091121). Simulator as the table (4.63.247)'),
    (1109, 'S3'): ('tab', '[Competitive Spirit] durch gegnerische Crits gibt es laut Tabelle auch, wenn er auf der Bank sitzt (11093131). Simulator wie Tabelle (kgS3Bench, 4.63.284)',
        'By the table he also gains [Competitive Spirit] from opponent Criticals while he sits on the bench (11093131). Simulator as the table (kgS3Bench, 4.63.284)'),
    (1109, 'S4'): ('cap', 'Verlängert nur Abklingzeiten von Block-Skills, die gerade laufen (19 von 19 mit +4). Ein Block-Skill, der bereit ist, bleibt bereit (10 von 10 in Mitschnitten). Simulator wie in den Mitschnitten, nur im Peak (kgS4OppBlockCd, 4.63.320)',
        'Only lengthens cooldowns of block skills that are running (19 of 19 got +4). A block skill that is ready stays ready (10 of 10 in captures). Simulator as in the captures, Peak only (kgS4OppBlockCd, 4.63.320)'),
    (1201, 'S3'): ('tab', 'Der Awareness-Bonus fürs Team bleibt bis Satzende, auch nach seiner Auswechslung (Tabelle 12013113). Simulator wie Tabelle (4.63.247)',
        'The Awareness bonus for the team stays until the end of the set, also after he was subbed out (table 12013113). Simulator as the table (4.63.247)'),
    (1201, 'R2'): ('tab', '1 Stapel (+5 % Power ATK) je Verbrauch von [Attack Tempo], nicht je verbrauchtem Stück (Tabelle 12015211). Simulator wie Tabelle (4.63.246)',
        '1 stack (+5 % Power ATK) each time [Attack Tempo] is consumed, not per piece consumed (table 12015211). Simulator as the table (4.63.246)'),
    (1601, 'R2'): ('tab', '[UNDISPUTED ACE] braucht mit R2 nur 1 Netzüberquerung weniger, also 7 statt 8, nicht 4 (Tabelle 16015211). Dazu wie im Text −1 je Critical. Simulator wie Tabelle (4.63.246)',
        'With R2 [UNDISPUTED ACE] only needs 1 net crossing less, so 7 instead of 8, not 4 (table 16015211). Plus −1 per Critical play as in the text. Simulator as the table (4.63.246)'),
    (1704, 'S4'): ('cap', 'Die Strength kommt bei jedem Einsatz und zählt schon für diesen Spike, 2 Netzüberquerungen lang; nur die Moral braucht den Critical (Tabelle 17044116-120, Mitschnitte). Simulator wie Tabelle (4.63.246)',
        'The Strength comes with every use and already counts for this spike, for 2 net crossings; only the Morale needs the Critical (table 17044116-120, captures). Simulator as the table (4.63.246)'),
    (2301, 'S2'): ('tab', 'Abklingzeit 8 Netzüberquerungen, nicht 6 (Tabelle). Simulator wie Tabelle',
        'Cooldown 8 net crossings, not 6 (table). Simulator as the table'),
    (2301, 'R2'): ('tab', '[Agility] kommt nach jedem Spike von ihm, höchstens alle 2 Netzüberquerungen, nicht nur nach dem Spike-Skill (Tabelle 23015231/41). Simulator wie Tabelle (4.63.247)',
        '[Agility] comes after every spike of his, at most every 2 net crossings, not only after the spike skill (table 23015231/41). Simulator as the table (4.63.247)'),
    (2510, 'S1'): ('cap', 'Receive +15 % nur mit der nächsten Annahme, 1 Netzüberquerung: Tabelle + Mitschnitte (15 von 15). Simulator wie Tabelle (saS1Nc, 4.63.310)',
        'Receive +15 % only with his next receive, 1 net crossing: table + captures (15 of 15). Simulator as the table (saS1Nc, 4.63.310)'),
    (2605, 'S3'): ('cap', 'Text Reflex +20 % für 2 Netzüberquerungen, Tabelle 1, Mitschnitte 9 von 9. Simulator wie Tabelle (hoS3Nc, 4.63.310)',
        'Text Reflex +20 % for 2 net crossings, table 1, captures 9 of 9. Simulator as the table (hoS3Nc, 4.63.310)'),
    (2605, 'R2'): ('tab', 'Die Strength/Spirit-Stapel durch eigene Aufschläge und Blocks gibt es laut Tabelle auch, wenn er auf der Bank sitzt (26055212). Simulator wie Tabelle (kuR2Bench, 4.63.284)',
        'By the table he also gains the Strength/Spirit stacks from your serves and blocks while he sits on the bench (26055212). Simulator as the table (kuR2Bench, 4.63.284)'),
    (1201, 'S1'): ('cap', 'Im Spiel gibt jede kritische Berührung deiner Seite [Attack Tempo], nicht nur ein kritischer Spike, solange er auf dem Feld steht (rund 200 Fälle in Global-Mitschnitten). Simulator so (oiS1All, 4.63.334)',
        'In the game every critical touch of your side gives [Attack Tempo], not only a critical spike, while he is on the court (about 200 cases in Global captures). Simulator the same (oiS1All, 4.63.334)'),
    (5505, 'R2'): ('cap', 'Die Grundwerte bekommen die Spieler, die beim Beginn des Awakenings auf dem Feld stehen, auf beiden Seiten (JP-Mitschnitte 16 von 16). Wer später eingewechselt wird, bekommt sie nicht. Simulator so (boR2Start, 4.63.334)',
        'The Basic Stats go to the players who are on the court when the awakening starts, on both sides (JP captures 16 of 16). A player who comes in later does not get them. Simulator the same (boR2Start, 4.63.334)'),
    (5701, 'S1'): ('cap', 'Ein angenommener freier Ball gibt auch einen Stapel (166 von 169 in Mitschnitten). Der Stapel aus einem Block zählt erst nach diesem Block (609 von 609). Simulator im Club Contest so (korS1Free, korS1Block, 4.63.336)',
        'A received ball that is no attack gives a stack too (166 of 169). A block does not count its own new stack (609 of 609). Simulator the same in Club Contest (korS1Free, korS1Block)'),
    (5104, 'R4'): ('cap', 'R2 und R4 reagieren auf jede eigene Block-Ult, die wieder bereit ist, nicht nur auf seine (Tabelle, Mitschnitte). Simulator im Club Contest so (fuAnyBlock, 4.63.336)',
        'R2 and R4 react to every block ultimate of your side that is ready again, not only to his (table, captures). Simulator the same in Club Contest (fuAnyBlock, 4.63.336)'),
    (5702, 'S3'): ('cap', 'Auch ein angenommener freier Ball gibt [Role Swap] (63 von 63 in Mitschnitten). Bei 0 Ausdauer kommen keine Stapel dazu und keine weg (569 von 569 Aktionen). Simulator im Club Contest so (hiS3Free, hiS3Exh, 4.63.336)',
        'A received ball that is no attack gives [Role Swap] too (63 of 63 in captures). At 0 stamina no stacks are gained or used (569 of 569 actions). Simulator the same in Club Contest (hiS3Free, hiS3Exh, 4.63.336)'),
    (5802, 'S3'): ('cap', 'Jeder weitere Punkt des [Scoring Ace] erneuert die zwei stärkeren Berührungen (Tabelle, Mitschnitte). Jede davon hält 2 Netzüberquerungen (128 von 128 in Mitschnitten). Simulator im Club Contest so (leAceEach, leAceNc, 4.63.337)',
        'Every further point of the [Scoring Ace] renews the two stronger touches (table, captures). Each of them lasts 2 net crossings (128 of 128 in captures). Simulator the same in Club Contest (leAceEach, leAceNc, 4.63.337)'),
    (5902, 'S3'): ('cap', 'Ein verbrauchter [Domination]-Stapel zählt bei diesem Zuspiel 1.000 Set, nicht 2.000 (Mitschnitte aus 4 Matches eines Teams). Simulator im Club Contest so (kjDomHalf, 4.63.336)',
        'A used [Domination] stack counts 1,000 Set for this set, not 2,000 (captures of 4 matches of one team). Simulator the same in Club Contest (kjDomHalf, 4.63.336)'),
    (2513, 'R4'): ('cap', 'Gilt auch nach einem angenommenen freien Ball (19 von 19 in Mitschnitten). Simulator im Club Contest so (koR4Free, 4.63.336)',
        'Also applies after a received ball that is no attack (19 of 19 in captures). Simulator the same in Club Contest (koR4Free, 4.63.336)'),
    (5302, 'R2'): ('cap', 'Die Marke endet mit dem Ballwechsel: Der erste Angriff eines späteren Ballwechsels bekommt nichts (16 von 16 in Mitschnitten). Simulator im Club Contest so (kuR2Rally, 4.63.337)',
        'The mark ends with the rally: the first spike of a later rally gets nothing (16 of 16 in captures). Simulator the same in Club Contest (kuR2Rally, 4.63.337)'),
    (5302, 'S4'): ('cap', 'Die 8 Netzüberquerungen zählen ab dem Angriff, den er blockt (36 von 36 in Mitschnitten). Simulator im Club Contest so (kuS4Nc, 4.63.337)',
        'The 8 net crossings count from the spike he blocks (36 of 36 in captures). Simulator the same in Club Contest (kuS4Nc, 4.63.337)'),
    (5402, 'S3'): ('cap', 'Wie viele [Forged Iron Wall] das Team hat, wird einmal am Anfang des Ballwechsels gelesen (1.777 von 1.777 in Mitschnitten). Simulator im Club Contest so (kgS3Round, 4.63.337)',
        'How many [Forged Iron Wall] the team has is read once at the start of the rally (1,777 of 1,777 in captures). Simulator the same in Club Contest (kgS3Round, 4.63.337)'),
    (5302, 'S1'): ('cap', 'Die +40 % Kraft für die nächste gleiche Aktion kommen im Spiel nie an (1.748 Auslösungen in 383 Mitschnitten, kein einziger Bonus). Der Spirit für seine Reihe und [Enrage] wirken. Simulator so (kuS1Power, 4.63.335)',
        'The +40 % power for the next action of the same type never arrives in the game (1,748 casts in 383 captures and not one bonus). The Spirit for his row and [Enrage] work. Simulator the same (kuS1Power, 4.63.335)'),
    (5801, 'R2'): ('cap', 'Der Spirit-Bonus fällt beim ganzen Team weg, sobald er das Feld verlässt (Mitschnitte 5 von 5). Simulator so (kmR2Court, 4.63.334)',
        'The Spirit bonus ends for the whole team as soon as he leaves the court (captures 5 of 5). Simulator the same (kmR2Court, 4.63.334)'),
    (2707, 'R4'): ('game', 'Die 3 % mehr Set je [Precision] gibt es schon ab R1 (ein Global-Mitschnitt vom Dezember 2026: Atsumu mit R1, zweimal; für Japan noch kein Mitschnitt). Die 5 neuen Stapel nach dem Zuspiel erst ab R4 (Tabelle). Simulator so (auR4From, 4.63.333)',
        'The 3 % more Set for each [Precision] already come from R1 (one Global capture of December 2026: Atsumu at R1, twice; no capture for Japan yet). The 5 new stacks after his set only from R4 (table). Simulator the same (auR4From, 4.63.333)'),
    (2707, 'S4'): ('tab', 'Jeder Aufschlag von ihm wechselt zwischen Float und Power, nicht nur die Ult (Tabelle 27074211/31). Simulator wie Tabelle (4.63.247)',
        'Every serve of his switches between Float and Power, not only the Ultimate (table 27074211/31). Simulator as the table (4.63.247)'),
    # ---- SSR
    (1110, 'S2'): ('tab', 'Das Plus ist ein Anteil von Hinatas eigenem Quick ATK, nicht von dem des Zuspielers (Tabelle 11102113). Simulator wie Tabelle (4.63.247)',
        'The extra power is a share of Hinata\'s own Quick ATK, not of the setter\'s (table 11102113). Simulator as the table (4.63.247)'),
    (1111, 'S1'): ('tab', 'Erhöht nur den Critical-Schaden von Quick-Spikes, nicht die Strength allgemein (Tabelle 11111113). Simulator wie Tabelle (4.63.247)',
        'Only raises the Critical damage of Quick Spikes, not Strength in general (table 11111113). Simulator as the table (4.63.247)'),
    (1231, 'S2'): ('cap', 'Text 8 Netzüberquerungen, Tabelle 9, JP-Mitschnitte 13 von 13. Simulator wie Tabelle (oiS2Nc, 4.63.310)',
        'Text 8 net crossings, table 9, JP captures 13 of 13. Simulator as the table (oiS2Nc, 4.63.310)'),
    (1331, 'S1'): ('tab', 'Erhöht nur den Critical-Schaden von Quick-Spikes, nicht die Strength allgemein (Tabelle 13311113). Simulator wie Tabelle (4.63.247)',
        'Only raises the Critical damage of Quick Spikes, not Strength in general (table 13311113). Simulator as the table (4.63.247)'),
    (1133, 'R4'): ('tab', 'Die -10 % Receive beim annehmenden Gegner mit Debuff hängen in der Tabelle schon an Skill 4, kommen also auch ohne R4 (nicht im Match geprüft). Simulator gibt sie nur mit R4 (gemeldet)',
        'In the table the -10 % Receive of a receiving opponent with a debuff already hang on skill 4, so they also come without R4 (not checked in a match). Simulator only gives them with R4 (reported)'),
    (1234, 'R4'): ('tab', 'Die +15 % Strength hängen in der Tabelle an keiner Bedingung, kommen also auch ohne R4 (nicht im Match geprüft). Simulator gibt sie nur mit R4 (gemeldet)',
        'In the table the +15 % Strength have no condition, so they also come without R4 (not checked in a match). Simulator only gives them with R4 (reported)'),
    (1506, 'S1'): ('tab', 'In der Tabelle sind die Stufen von S1 und S2 vertauscht: Die Stufe von Skill 1 erhöht seinen Sprungaufschlag, die Stufe von Skill 2 den Block-Bonus. Simulator wie Tabelle (fuSlotSwap, 4.63.285)',
        'The table swaps the levels of S1 and S2: the level of skill 1 raises his jump serve, the level of skill 2 the block bonus. Simulator as the table (fuSlotSwap, 4.63.285)'),
    (1506, 'S2'): ('tab', 'In der Tabelle sind die Stufen von S1 und S2 vertauscht: Die Stufe von Skill 1 erhöht seinen Sprungaufschlag, die Stufe von Skill 2 den Block-Bonus. Simulator wie Tabelle (fuSlotSwap, 4.63.285)',
        'The table swaps the levels of S1 and S2: the level of skill 1 raises his jump serve, the level of skill 2 the block bonus. Simulator as the table (fuSlotSwap, 4.63.285)'),
    (1506, 'R2'): ('tab', 'Text: Serve +10 % dauerhaft; Tabelle und Mitschnitte: nur beim Aufschlag aus dem Sprungaufschlag-Skill für 2 Netzüberquerungen. Simulator wie Tabelle (fuR2Serve, 4.63.315)',
        'Text: Serve +10 % all the time; table and captures: only with the serve of his jump serve skill, for 2 net crossings. Simulator as the table (fuR2Serve, 4.63.315)'),
    (1604, 'S2'): ('tab', 'Abklingzeit 8 Netzüberquerungen, nicht 6 (Tabelle). Simulator wie Tabelle',
        'Cooldown 8 net crossings, not 6 (table). Simulator as the table'),
    (1536, 'R4'): ('tab', 'In der Tabelle fehlt die Bedingung zur vorderen Reihe; dafür gelten die +10 % nur bei seinem Block-Skill, nicht bei jedem Block (nicht im Match geprüft). Simulator prüft die Reihe und gibt sie bei jedem Block (gemeldet)',
        'The table has no condition about the front row; but the +10 % only count for his block skill, not for every block (not checked in a match). Simulator checks the row and gives them at every block (reported)'),
    (1605, 'R4'): ('tab', 'Hat in den Spieltabellen keine Wirkung: Block +10 % und Reflex +10 % hängen dort bei Shirabu (SSR), wohl ein Datenfehler im Spiel (nicht im Match geprüft). Simulator wie Tabelle (4.63.247)',
        'Has no effect in the game tables: Block +10 % and Reflex +10 % hang on Shirabu (SSR) there, probably a data error of the game (not checked in a match). Simulator as the table (4.63.247)'),
    (1608, 'S3'): ('cap', '[Sharp] wächst auch, wenn er auf der Bank sitzt (Tabelle 16083121/31). Simulator wie Tabelle (4.63.247)',
        '[Sharp] also grows while he sits on the bench (table 16083121/31). Simulator as the table (4.63.247)'),
    (1610, 'R4'): ('tab', 'Hat in den Spieltabellen zusätzlich den R4-Teil von Tendo (SSR): Block (dort nur +0,1 Punkte statt +10 %, also praktisch nichts), dazu Reflex +10 %, wenn er gegen Spieler mit Debuff blockt; wohl ein Datenfehler im Spiel (nicht im Match geprüft). Simulator gibt Block +10 % (4.63.247, gemeldet)',
        'In the game tables it also holds the R4 part of Tendo (SSR): Block (there only +0.1 points instead of +10 %, so practically nothing), plus Reflex +10 % when he blocks a spiker with a debuff; probably a data error of the game (not checked in a match). Simulator gives Block +10 % (4.63.247, reported)'),
    (1705, 'S3'): ('tab', 'Set +10 % auf jeder Stufe (Text: 8/10/12 %). Simulator wie Tabelle (seit 4.63.247)',
        'Set +10 % at every level (text: 8/10/12 %). Simulator as the table (since 4.63.247)'),
    (1707, 'R2'): ('tab', 'Set +10 % und Awareness +8 % bekommen alle eigenen Spieler auf dem Feld für 1 Netzüberquerung (Tabelle 17075211/21). Simulator wie Tabelle (4.63.247)',
        'All your players on the court get Set +10 % and Awareness +8 % for 1 net crossing (table 17075211/21). Simulator as the table (4.63.247)'),
    (2201, 'S1'): ('tab', 'Das feste Power ATK aus dem Text (8/10/12 %) fehlt in der Tabelle. Simulator wie Tabelle (seit 4.63.247)',
        'The permanent Power ATK of the text (8/10/12 %) is not in the table. Simulator as the table (since 4.63.247)'),
    (2701, 'R2'): ('cap', 'Zählt auch, während Kita ausgewechselt ist: Er sammelt weiter Stapel, und die vordere Reihe bekommt ihren Bonus auch dann (mindestens 200 Global-Matches mit Kita auf der Bank). Simulator wie in den Mitschnitten',
        'Also counts while Kita sits on the bench: he keeps gaining stacks, and the front row gets its bonus then too (at least 200 Global matches with Kita on the bench). Simulator as in the captures'),
    (2701, 'R4'): ('tab', 'Die 10 Stamina bekommt auch Kita selbst nach seiner eigenen Ultimate (Tabelle 27015413). Simulator wie Tabelle (4.63.247)',
        'Kita himself also gets the 10 Stamina after his own Ultimate (table 27015413). Simulator as the table (4.63.247)'),
    (2705, 'S3'): ('tab', 'Power ATK +15 % kommt auch nach seiner eigenen Annahme (Tabelle 27053211). Simulator wie Tabelle (4.63.247)',
        'Power ATK +15 % also comes after his own receive (table 27053211). Simulator as the table (4.63.247)'),
    (2705, 'S4'): ('cap', 'Das Plus von 30 % gilt für jeden seiner Spikes aus der hinteren Reihe, nicht nur für die Ultimate (Tabelle 27054211, Mitschnitte). Simulator wie Tabelle (4.63.247)',
        'The extra 30 % count for every spike of his from the back row, not only for the Ultimate (table 27054211, captures). Simulator as the table (4.63.247)'),
    (2710, 'S1'): ('tab', 'Gegen Angreifer mit [MISREAD]: Block-Wert +15 % auf jeder Stufe und nur für ihn selbst, nicht 15/20/25 % Block-Power für alle (Tabelle 27101221). Simulator wie Tabelle (4.63.247)',
        'Against spikers with [MISREAD]: Block stat +15 % at every level and only for himself, not 15/20/25 % Block power for everyone (table 27101221). Simulator as the table (4.63.247)'),
    # ---- SR, R, N
    (1106, 'S2'): ('tab', 'Am Ende jeder Runde, solange er auf dem Feld steht, mit 30/45/60 % Chance: entfernt alle Debuffs von einem zufälligen eigenen Spieler, nicht je 1 Debuff bei allen (Tabelle 11062111). Simulator wie Tabelle (4.63.246)',
        'At the end of each round while he is on the court, with a 30/45/60 % chance: removes all debuffs of one random player of yours, not 1 debuff from everyone (table 11062111). Simulator as the table (4.63.246)'),
    (1107, 'S4'): ('tab', 'Abklingzeit 6 Netzüberquerungen, nicht 8 (Tabelle). Simulator wie Tabelle',
        'Cooldown 6 net crossings, not 8 (table). Simulator as the table'),
    (1304, 'S4'): ('cap', 'Die Moral +5 kommt bei jedem Einsatz, nicht nur, wenn der Spike punktet (Tabelle 13044116, JP-Mitschnitte). Simulator wie Tabelle (4.63.247)',
        'The Morale +5 comes with every use, not only when the spike scores (table 13044116, JP captures). Simulator as the table (4.63.247)'),
    (1335, 'S1'): ('cap', 'Den Bonus bekommen einmal die Spieler, die hinten stehen, wenn Kenma zum ersten Mal hinten auf dem Feld steht; er endet, sobald Kenma nach vorn rotiert oder rausgeht (Tabelle 13351111/21, Mitschnitte). Simulator wie Tabelle (4.63.247)',
        'The bonus goes once to the players who stand in the back row when Kenma is in the back row for the first time; it ends as soon as he rotates to the front or leaves (table 13351111/21, captures). Simulator as the table (4.63.247)'),
    (1409, 'S3'): ('tab', 'Stufe 1 gibt 7 %, nicht 5 % (Tabelle). Simulator wie Tabelle',
        'Level 1 gives 7 %, not 5 % (table). Simulator as the table'),
    (1410, 'S1'): ('tab', 'Stufe 1 gibt 7 %, nicht 5 % (Tabelle). Simulator wie Tabelle',
        'Level 1 gives 7 %, not 5 % (table). Simulator as the table'),
    (1410, 'S3'): ('tab', 'Stufe 1 gibt 7 %, nicht 5 % (Tabelle). Simulator wie Tabelle',
        'Level 1 gives 7 %, not 5 % (table). Simulator as the table'),
    (1412, 'S1'): ('tab', 'Stufe 1 gibt 7 %, nicht 5 % (Tabelle). Simulator wie Tabelle',
        'Level 1 gives 7 %, not 5 % (table). Simulator as the table'),
    (1412, 'S3'): ('tab', 'Stufe 1 gibt 7 %, nicht 5 % (Tabelle). Simulator wie Tabelle',
        'Level 1 gives 7 %, not 5 % (table). Simulator as the table'),
    (1501, 'S1'): ('tab', 'Das ist ein dauerhafter Bonus; die Abklingzeit 6, die das Spiel hier anzeigt, hat keine Wirkung (Tabelle). Simulator wie Tabelle',
        'This is a permanent bonus; the cooldown of 6 that the game shows here does nothing (table). Simulator as the table'),
    (1557, 'S3'): ('tab', 'Block +8/10/12 % bekommt die ganze vordere Reihe, nicht nur Block-Spieler (Tabelle 15573111). Simulator wie Tabelle (4.63.247)',
        'The whole front row gets Block +8/10/12 %, not only Block-type players (table 15573111). Simulator as the table (4.63.247)'),
    (1557, 'R4'): ('tab', 'Wirkt laut Tabelle auch, wenn er auf der Bank sitzt (15575411 ohne Feld-Prüfung). Simulator wie Tabelle (seit 4.63.246/247)',
        'By the table it also works while he sits on the bench (15575411 has no on-court check). Simulator as the table (since 4.63.246/247)'),
    (2021, 'S1'): ('tab', 'Im Text sind die Zahlen von S1 und S2 vertauscht: Der Spike hat 120/130 %, der Receive-Bonus ist 7/9 %. Simulator wie Tabelle',
        'The text swaps the numbers of S1 and S2: the spike has 120/130 %, the Receive bonus is 7/9 %. Simulator as the table'),
    (2021, 'S2'): ('tab', 'Im Text sind die Zahlen von S1 und S2 vertauscht: Der Spike hat 120/130 %, der Receive-Bonus ist 7/9 %. Simulator wie Tabelle',
        'The text swaps the numbers of S1 and S2: the spike has 120/130 %, the Receive bonus is 7/9 %. Simulator as the table'),
    (2202, 'S2'): ('tab', 'Abklingzeit 8 Netzüberquerungen, nicht 6 (Tabelle). Simulator wie Tabelle',
        'Cooldown 8 net crossings, not 6 (table). Simulator as the table'),
    (2202, 'S4'): ('tab', 'Abklingzeit 8 Netzüberquerungen, nicht 12 (Tabelle). Simulator wie Tabelle',
        'Cooldown 8 net crossings, not 12 (table). Simulator as the table'),
    (2204, 'S2'): ('tab', 'Abklingzeit 8 Netzüberquerungen, nicht 6 (Tabelle). Simulator wie Tabelle',
        'Cooldown 8 net crossings, not 6 (table). Simulator as the table'),
    (2207, 'S2'): ('cap', 'Eine Annahme mit 200/210 % seines Receive-Werts, Abklingzeit 8, keine Rettung mit 120/130 % (Tabelle 22072111/21 mit den Werten von Tsuchiyu, Mitschnitte). Simulator wie Tabelle (4.63.247)',
        'A Receive with 200/210 % of his Receive stat, cooldown 8, not a Save with 120/130 % (table 22072111/21 with the values of Tsuchiyu, captures). Simulator as the table (4.63.247)'),
    (2207, 'S4'): ('tab', 'Abklingzeit 6 Netzüberquerungen, nicht 8 (Tabelle). Simulator wie Tabelle',
        'Cooldown 6 net crossings, not 8 (table). Simulator as the table'),
    (2702, 'R4'): ('tab', 'Die Moral +10 gibt es nur 1x je Satz (Tabelle 27025411). Simulator wie Tabelle (4.63.247)',
        'The Morale +10 only comes once per set (table 27025411). Simulator as the table (4.63.247)'),
    (3101, 'S1'): ('tab', 'Stufe 1 gibt 7 %, nicht 5 % (Tabelle). Simulator wie Tabelle',
        'Level 1 gives 7 %, not 5 % (table). Simulator as the table'),
    (3101, 'S2'): ('tab', 'Stufe 1 gibt 7 %, nicht 5 % (Tabelle). Simulator wie Tabelle',
        'Level 1 gives 7 %, not 5 % (table). Simulator as the table'),
    (3101, 'S3'): ('tab', 'Stufe 1 gibt 7 %, nicht 5 % (Tabelle). Simulator wie Tabelle',
        'Level 1 gives 7 %, not 5 % (table). Simulator as the table'),
    (3105, 'S2'): ('tab', 'Der Save hat 120/130 % seines Save-Werts, nicht 105/107 % (Tabelle). Simulator wie Tabelle',
        'The save has 120/130 % of his Save stat, not 105/107 % (table). Simulator as the table'),
    (3205, 'S1'): ('tab', 'Stufe 1 gibt 7 %, nicht 5 % (Tabelle). Simulator wie Tabelle',
        'Level 1 gives 7 %, not 5 % (table). Simulator as the table'),
    (3205, 'S2'): ('tab', 'Stufe 1 gibt 7 %, nicht 5 %. In Global gehen diese 7 % an Quick Attack statt an Block, Stufe 2 gibt wie im Text Block; in Japan geben seit 26.11.2026 beide Stufen Block (Tabelle). Simulator rechnet auch Global wie der Text (gemeldet)',
        'Level 1 gives 7 %, not 5 %. In Global these 7 % go to Quick Attack instead of Block, level 2 gives Block as in the text; in Japan both levels give Block since 26 Nov 2026 (table). Simulator plays Global like the text too (reported)'),
    (3206, 'S1'): ('tab', 'Stufe 1 gibt 7 %, nicht 5 % (Tabelle). Simulator wie Tabelle',
        'Level 1 gives 7 %, not 5 % (table). Simulator as the table'),
    (3206, 'S2'): ('tab', 'Stufe 1 gibt 7 %, nicht 5 % (Tabelle). Simulator wie Tabelle',
        'Level 1 gives 7 %, not 5 % (table). Simulator as the table'),
    (1139, 'S3'): ('cap', 'Global: Die Awareness +10 % bekommt nur Kageyama selbst (Tabelle, 69 von 69 in Mitschnitten); die Spike-Kraft +6/8/10 % gilt für alle auf dem Feld. Japan seit 26.11.2026: Awareness für alle, wie im Text. Simulator je Spielfassung (glKagS3, 4.63.323)',
        'Global: only Kageyama himself gets the Awareness +10 % (table, 69 of 69 in captures); the spike power +6/8/10 % works for everyone on the court. Japan since 26 Nov 2026: Awareness for everyone, as in the text. Simulator by game version (glKagS3, 4.63.323)'),
    (1404, 'S2'): ('tab', 'Global: Das Plus von 20/30 % hängt an seinem Set-Wert und gilt 2 Netzüberquerungen für sein nächstes Zuspiel; seine Annahme selbst wird nicht stärker. Japan seit 26.11.2026: Annahme mit 120/130 %, wie im Text (Tabelle). Simulator rechnet auch Global wie der Text (gemeldet)',
        'Global: the extra 20/30 % sit on his Set stat for 2 net crossings; the receive itself does not get stronger. Japan since 26 Nov 2026: receive with 120/130 %, as in the text (table). Simulator plays Global like the text too (reported)'),
    (2205, 'S1'): ('cap', 'Global: Stufe 1 gibt +7 % Quick Attack statt Block (Tabelle, 3 von 3 in Mitschnitten); Stufe 2 gibt +9 % Block wie im Text. Japan seit 26.11.2026: beide Stufen Block. Simulator je Spielfassung (glIzaS1, 4.63.323)',
        'Global: level 1 gives +7 % Quick Attack instead of Block (table, 3 of 3 in captures); level 2 gives +9 % Block as in the text. Japan since 26 Nov 2026: both levels Block. Simulator by game version (glIzaS1, 4.63.323)'),
    (2715, 'S3'): ('cap', 'Global: Die +10/12/14 % gehen an seinen Save-Wert, nicht an Receive (Tabelle, 13 von 13 in Mitschnitten); [Pressure] und die Defense Technique wirken wie im Text. Japan seit 26.11.2026: Receive wie im Text. Simulator je Spielfassung (glAkaS3, 4.63.323)',
        'Global: the +10/12/14 % go to his Save stat, not to Receive (table, 13 of 13 in captures); [Pressure] and the Defense Technique work as in the text. Japan since 26 Nov 2026: Receive as in the text. Simulator by game version (glAkaS3, 4.63.323)'),
    (5003, 'R4'): ('tab', 'Die 3 Stapel [Fortified] nach einem Punktverlust hängen in der Tabelle schon an Skill 1, kommen also auch ohne R4 (nicht im Match geprüft). Simulator gibt sie nur mit R4 (gemeldet)',
        'In the table the 3 stacks of [Fortified] after a lost point already hang on skill 1, so they also come without R4 (not checked in a match). Simulator only gives them with R4 (reported)'),
    (5005, 'S3'): ('cap', 'Global: Sicher Critical wird die nächste Annahme nur, wenn er einen Angriff annimmt, nicht bei einem Aufschlag (Tabelle; in Mitschnitten 15 von 17 Angriffsannahmen Critical, bei Aufschlägen 22 von 36). Japan seit 26.11.2026: auch beim Aufschlag. Simulator je Spielfassung (glYamS3, 4.63.323)',
        'Global: the next receive is only sure to be Critical when he receives an attack, not a serve (table; in captures 15 of 17 attack receives were Critical, 22 of 36 on serves). Japan since 26 Nov 2026: also on serves. Simulator by game version (glYamS3, 4.63.323)'),
}
BCUR = {
    1104: ('tab', 'Global: Der Spike bekommt Awareness +10 % für 2 Netzüberquerungen statt Strength; Japan: Strength wie im Text (Tabelle 111041121). Simulator je Spielfassung (uaBondGl, 4.63.301)',
        'Global: the spike gets Awareness +10 % for 2 net crossings instead of Strength; Japan: Strength as in the text (table 111041121). Simulator by game version (uaBondGl, 4.63.301)'),
    1163: ('cap', 'Den Set-Bonus bekommt Akaashi (Blazing Beach), wie es im Text steht (Mitschnitt). Simulator so',
        'Akaashi (Blazing Beach) gets the Set bonus, as the text says (capture). Simulator the same'),
    1184: ('cap', 'Ab dem ersten Ballwechsel aktiv nur mit allen 3 in der Startaufstellung; nach einer Einwechslung ab dem nächsten Ballwechsel (Mitschnitte). Simulator so',
        'Active from the first rally only with all 3 in the starting lineup; after a substitution from the next rally on (captures). Simulator the same'),
    1185: ('cap', '[Inspired] bleibt bei Iwaizumi bis zum Ende des Matches (Mitschnitte 180 von 180), auch wenn er dazwischen ausgewechselt ist (10 von 10 Ballwechseln). Simulator rechnet es so (pcInspStay, 4.63.327)',
        'Iwaizumi stays [Inspired] until the end of the match (captures 180 of 180), also while he is subbed out (10 of 10 rallies). Simulator does the same (pcInspStay, 4.63.327)'),
    1213: ('cap', 'Global: Das Extra von +20 % auf die Grundwerte bekommen nur Korai und Hirugami (Winter Sports); in Japan seit 26.11.2026 auch Aran und Sugawara (Winter Sports) (Tabelle, 2.200 von 2.202 Werten in Mitschnitten). Simulator je Spielfassung (glWinterBond, 4.63.323)',
        'Global: only Korai and Hirugami (Winter Sports) get the extra +20 % Basic Stats; in Japan since 26 Nov 2026 also Aran and Sugawara (Winter Sports) (table, 2,200 of 2,202 values in captures). Simulator by game version (glWinterBond, 4.63.323)'),
    1225: ('tab', 'Global: Die +250/400/550/700/850 gehen nur an Power Attack, nicht an Receive. Japan seit 26.11.2026: beides, wie im Text (Tabelle). Simulator rechnet auch Global wie der Text (gemeldet)',
        'Global: the +250/400/550/700/850 only go to Power Attack, not to Receive. Japan since 26 Nov 2026: both, as in the text (table). Simulator plays Global like the text too (reported)'),
    1241: ('tab', 'Die Moral am Ende des Ballwechsels ist im Spiel fest +3, egal wie viele Blazing-Beach-Spieler auf dem Feld stehen: Gezählt wird eine Team-Marke, die sich nur einmal stapelt (Tabelle 112411111/112411131, von Spielern im Spiel beobachtet, noch kein Mitschnitt). Die Techniken halten 3 Ballwechsel, der Ballwechsel des Awakenings zählt schon mit (Tabelle 112411121-25). Simulator rechnet die Moral (bbBondOne, 4.63.327) und die Techniken (bbBondTurns, 4.63.301) wie die Tabelle',
        'The Morale at the end of a rally is a flat +3 in the game, no matter how many Blazing Beach players are on the court: it counts a team mark that stacks only once (table 112411111/112411131, seen in the game by players, no capture yet). The Techniques last 3 rallies, the rally of the Awakening already counts (table 112411121-25). Simulator plays the Morale (bbBondOne, 4.63.327) and the Techniques (bbBondTurns, 4.63.301) as the table'),
}
MCUR = {
    210002: ('cap', 'Der Receive-Bonus der hinteren Reihe hält 3 Netzüberquerungen, nicht 2 (Tabelle 210002121-25, JP-Mitschnitte). Simulator wie Tabelle (ennoMem, 4.63.301)',
        'The Receive bonus of the back row lasts 3 net crossings, not 2 (table 210002121-25, JP captures). Simulator as the table (ennoMem, 4.63.301)'),
    212704: ('cap', 'Beide Teile stapeln: Power ATK je 6 zurückgewonnene Stamina (Mitschnitte bis 22 Stapel) und ATK-Technik je Erholung über 10 Stamina (bis 3), jeder Stapel 5 Netzüberquerungen, höchstens 99 (Tabelle). Simulator wie Tabelle (m2704Stack/m2704Tech, 4.63.310)',
        'Both parts stack: Power ATK per 6 Stamina recovered (captures up to 22 stacks) and ATK Technique per recovery of more than 10 Stamina (up to 3), each stack 5 net crossings, at most 99 (table). Simulator as the table (m2704Stack/m2704Tech, 4.63.310)'),
    215004: ('cap', 'Der Debuff muss schon vor dem Zuspiel da sein (3 von 3; kam er erst mit dem Zuspiel, 0 von 2). [Tense] allein zählt nicht, die Senkungen daraus schon, ebenso der Block-Abzug von Oikawa (School Festival) (Tabelle). Simulator zählt auch einen Debuff, der erst mit dem Zuspiel kommt (gemeldet)',
        'The debuff must be there before the set (3 of 3; when it came with the set, 0 of 2). [Tense] alone does not count, the reductions it causes do, and so does the Block reduction of Oikawa (School Festival) (table). Simulator also counts a debuff that only comes with the set (reported)'),
    226101: ('cap', 'Block +12/15/18/21/24 %, nicht 11/15/19/23/27 % (Tabelle 226101111-15). Simulator wie Tabelle (tsMemTable, 4.63.301)',
        'Block +12/15/18/21/24 %, not 11/15/19/23/27 % (table 226101111-15). Simulator as the table (tsMemTable, 4.63.301)'),
    226102: ('tab', 'Ein Critical-Aufschlag bekommt +90/105/120/135/150 %, nicht +80/110/140/170/200 %. Das galt schon immer, in Japan ist seit 26.11.2026 auch der Text richtig (Tabelle). Simulator wie Tabelle',
        'A Critical serve gets +90/105/120/135/150 %, not +80/110/140/170/200 %. It always was like that; in Japan the text is right too since 26 Nov 2026 (table). Simulator as the table'),
    240003: ('cap', 'Global: Der Träger bekommt +3,6/4,5/5,4/6,3/7,2 % Reflex statt Defense Technique (Tabelle, 16 von 16 in Mitschnitten). Japan seit 26.11.2026: Defense Technique wie im Text. Simulator je Spielfassung (glNoyaMem, 4.63.323)',
        'Global: the wearer gets +3.6/4.5/5.4/6.3/7.2 % Reflex instead of Defense Technique (table, 16 of 16 in captures). Japan since 26 Nov 2026: Defense Technique as in the text. Simulator by game version (glNoyaMem, 4.63.323)'),
    231305: ('cap', 'Die hintere Reihe bekommt Set +10/12,5/15/17,5/20 %, nicht Receive +6/7,5/9/10,5/12 % (Tabelle 231231111-15). Simulator wie Tabelle (keMemTable, 4.63.301)',
        'The back row gets Set +10/12.5/15/17.5/20 %, not Receive +6/7.5/9/10.5/12 % (table 231231111-15). Simulator as the table (keMemTable, 4.63.301)'),
    251101: ('cap', 'Es zählt jede verbrauchte Stamina, auch die, die ein Skill kostet (Mitschnitte); so auch bei Skill 1 von Aran (Winter Sports) (Tabelle). Simulator so',
        'Every bit of stamina used counts, also what a skill costs (captures); the same for skill 1 of Aran (Winter Sports) (table). Simulator the same'),
    250001: ('tab', 'Hält 2 Ballwechsel, nicht 3 (Tabelle 250001111-15). Simulator wie Tabelle (opMemTable, 4.63.301)',
        'Lasts 2 rallies, not 3 (table 250001111-15). Simulator as the table (opMemTable, 4.63.301)'),
}

BENCH_MIN = 3
RNOTE = 'Resonanz-Zeile vorhanden; sie ändert nur Werte eines Skills, die nicht automatisch abgeglichen sind'
TNOTE = 'Keine Tabellenzeilen im ausgewerteten Tabellenstand (Karte evtl. neuer)'
AUTO = {RNOTE: 'Resonance row exists; it only changes values of a skill that are not checked automatically',
        TNOTE: 'No table rows in the analysed table version (the card may be newer)'}   # setzt slot_rec selbst, keine Aussage zum Spiel
EN = {**AUTO, **{de: en for d in (CUR, BCUR, MCUR) for _, de, en in d.values()}}
def check_notes():
    for d in (CUR, BCUR, MCUR):
        for key, (_, de, en) in d.items():
            for t in (de, en):
                fact = t.split(' Simulator ')[0]
                assert fact.endswith('.') and ' Simulator ' in t, f'{key}: "<Aussage>. Simulator ..." erwartet: {t}'
                assert not re.search(r'4\.63\.|\b[a-z]{1,4}[A-Z]\w+', fact), f'{key}: Regelname oder Version vor "Simulator": {fact}'
check_notes()
def slot_rec(cid, part):
    s = seen.get(('c', cid, part), {'JP': 0, 'GL': 0})
    cur = CUR.get((cid, part))
    if PREV is not None:
        p = (PREV['c'].get(str(cid)) or {}).get(part) or ['txt', 0, 0, 0, 0, '']
        tg, tj, np, reso = bool(p[3] & 1), bool(p[3] & 2), p[4], p[5] == RNOTE
    else:
        tg, tj = bool(TGL.get((cid, part))), bool(TJP.get((cid, part)))
        np = pairs.get((cid, part), 0); reso = (cid, part) in RESO
    if cur and cur[0] in ('txt', 'obs', 'game'): cls, note = cur[:2]
    elif s['JP'] or s['GL']: cls, note = 'cap', (cur[1] if cur else '')
    elif cur: cls, note = cur[:2]
    elif np: cls, note = 'tab', ''
    elif tg or tj: cls, note = 'tabx', ''
    elif reso: cls, note = 'tabx', RNOTE
    else: cls, note = 'txt', TNOTE
    bn = benchs.get(('c', cid, part))
    # 7. Feld nur, wenn der Teil in mindestens BENCH_MIN Matches von der Bank gesehen wurde (wie "bestätigt" in der Testliste): [JP, Global]
    return [cls, s['JP'], s['GL'], int(tg) + 2 * int(tj), np, note] + ([[bn['JP'], bn['GL']]] if bn and bn['JP'] + bn['GL'] >= BENCH_MIN else [])

out = {'v': datetime.date.today().isoformat(), 'sim': A.sim or (PREV or {}).get('sim', ''), 'caps': {'JP': [nfiles['JP'], nmatch['JP']], 'GL': [nfiles['GL'], nmatch['GL']]}, 'c': {}, 'b': {}, 'm': {}}
for cid, c in CH.items():
    out['c'][cid] = {k: slot_rec(cid, k) for k in ('S1', 'S2', 'S3', 'S4', 'R2', 'R4') if k in c['skills']}
for bid in BONDS:
    s = seen.get(('b', bid), {'JP': 0, 'GL': 0}); cur = BCUR.get(bid)
    cls = 'cap' if (s['JP'] or s['GL']) else cur[0] if cur else 'tabx'
    out['b'][bid] = [cls, s['JP'], s['GL'], 3, 0, cur[1] if cur else '']
for mid in MEMS:
    s = seen.get(('m', mid), {'JP': 0, 'GL': 0}); cur = MCUR.get(mid)
    out['m'][mid] = ['cap' if (s['JP'] or s['GL']) else cur[0] if cur else 'tabx', s['JP'], s['GL'], 3, 0, cur[1] if cur else '']
# Hinweise für alle anderen Sprachen (en), die beiden automatischen, die nichts über das Spiel sagen (auto), und die unbestätigten (open):
# Spielerbeobachtung, nur Skilltext oder "(nicht im Match geprüft)". Wiki und Wissen schreiben bei open "Unbestätigt" statt "Im Spiel".
used = {r[5] for d in out['c'].values() for r in d.values()} | {r[5] for k in ('b', 'm') for r in out[k].values()}
out['en'] = {de: en for de, en in EN.items() if de in used}
out['auto'] = [n for n in AUTO if n in used]
out['open'] = [de for d in (CUR, BCUR, MCUR) for cls, de, _ in d.values() if de in used and (cls in ('obs', 'txt') or 'nicht im Match geprüft' in de)]

# Woher die Aussage eines Hinweises stammt, je Hinweis (das Wiki schreibt danach die Überschrift, das Wissen des Bots ebenso):
# gl / jp / gljp = Mitschnitt auf diesem Server, match = Mitschnitt ohne vermerkten Server, players = Spieler im Spiel gesehen,
# partly = aus den Spieldaten, im Match nur teilweise geprüft, data = aus den Spieldaten, im Match noch nicht getestet.
# Neue Hinweise ohne Wort zu Mitschnitten sind data. PARTLY_KEYS: es gibt Belege eines Wechsel-Tests, das Ergebnis ist nicht gespeichert
PARTLY_KEYS = {(1201, 'S3')}
def basis(note, key, rec):
    fact = EN[note].split(' Simulator ')[0]
    if re.search(r'seen by players|seen in the game by players|confirmed in the game|reported in the game', fact, re.I): return 'players'
    if not re.search(r'not seen in a capture|not checked in a match|no capture yet', fact, re.I) and re.search(r'captur|\d+ (Global )?matches|\bcases\b', fact, re.I):
        if 'JP and Global' in fact: return 'gljp'
        if re.search(r'JP captures?', fact): return 'jp'
        if re.search(r'Global (captures?|match(es)?)\b', fact) or fact.startswith('Global:'): return 'gl'
        jp, gl = rec[1], rec[2]
        return 'gl' if gl and not jp else 'jp' if jp and not gl else 'match'
    return 'partly' if (len(rec) > 6 or key in PARTLY_KEYS) else 'data'
out['basis'] = {}
RANK = ['data', 'partly', 'players', 'match', 'jp', 'gl', 'gljp']   # derselbe Satz an mehreren Teilen: der schwächste Beleg zählt
for key, r in [((int(c), p), r) for c, d in out['c'].items() for p, r in d.items()] + [((k, i), r) for k in ('b', 'm') for i, r in out[k].items()]:
    n = r[5]
    if not n or n in AUTO or n in out['open']: continue
    b = basis(n, key, r); old = out['basis'].get(n)
    out['basis'][n] = b if old is None or RANK.index(b) < RANK.index(old) else old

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
