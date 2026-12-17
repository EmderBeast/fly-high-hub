"""IDs (Skill-Auslöser und Buffs) je Match aus allen entschlüsselten Mitschnitten.
Auf dem PC aus game-capture-setup/server starten (braucht calibrate.py und die Protobuf-Klassen):
  python <pfad>/capscan2.py <ausgabe.json>
Liest ../decoded/*match_msgs.json. Nur Frame-Daten (Buffs, gewirkte Skills, Treffer), nicht die Aufstellung
und nicht record_cd_info_skills (Abklingzeiten-Liste), damit nur Effekte zählen, die wirklich ausgelöst haben."""
import sys, json, os
from pathlib import Path
sys.path.insert(0, os.getcwd())
import calibrate as C
from google.protobuf.message import Message
SKIP = {'record_cd_info_skills'}
def walk(msg, acc):
    for fd, val in msg.ListFields():
        if fd.name in SKIP: continue
        vals = list(val) if hasattr(val, "__len__") and not isinstance(val, (str, bytes, Message)) else [val]
        for v in vals:
            if isinstance(v, Message): walk(v, acc)
            elif isinstance(v, int) and fd.name in ('skill_id', 'buff_id') and v > 1000000: acc.add(v)
out = {}
for path in sorted(Path('../decoded').glob('*match_msgs.json')):
    # Japan sind nur diese beiden Aufnahmen (Zweit-Konto); alle anderen hfa_*-Dateien sind Emders Global-Konto (Bestand 17.12.2026)
    reg = 'JP' if path.name.startswith(('hfa_ch1911', 'hfa_runs4')) else 'GL'
    rec = []
    for info, rallies in C.matches_in(path):
        acc = set()
        for fr in rallies:
            for f in fr: walk(f, acc)
        rec.append(sorted(acc))
    out[path.name] = {'region': reg, 'matches': rec}
json.dump(out, open(sys.argv[1], 'w'))
print('ok', len(out))
