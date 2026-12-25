"""Den 3D-Zeichner aus dem Simulator-Repo in den Hub holen (25.12.2026).

Die 3D-Ansicht des Matches gehört nicht zum Rechenkern, tools/sim/sync.cjs fasst sie darum nicht an. Der Weg:
    src/play3d.js im Simulator-Repo ändern, dort node test/anim3d.js, test/gait3d.js und test/cam3d.js laufen lassen, committen, dann hier
    python3 tools/sim/drei-d.py --from <Simulator-Repo>
Das setzt den Zeichner in cc/data/play3d.<hash>.js, gibt der Datei ihren neuen Namen (tools/cc-schlank.py) und schreibt denselben Zeichner
nach peak/peak-3d.js (tools/peak-schlank.py). Daten wie Modelle, Bewegungen und Kamera (m3d_*.js) bleiben, wie sie im Hub sind.
Ob beide Seiten denselben Zeichner haben, prüft tools/hub/gemeinsam-test.cjs.
"""
import glob, os, re, subprocess, sys

HUB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
MARKE = '// ---- play3d.js\n'


def main():
    if len(sys.argv) != 3 or sys.argv[1] != '--from':
        sys.exit('Aufruf: python3 tools/sim/drei-d.py --from <Simulator-Repo>')
    repo = sys.argv[2]
    if subprocess.run(['git', '-C', repo, 'status', '--porcelain', '--', 'src/play3d.js'], capture_output=True, text=True, check=True).stdout:
        sys.exit('src/play3d.js ist dort geändert, aber nicht committet.')
    neu = subprocess.run(['git', '-C', repo, 'show', 'HEAD:src/play3d.js'], capture_output=True, encoding='utf8', check=True).stdout.replace('\r\n', '\n')
    dateien = glob.glob(os.path.join(HUB, 'cc', 'data', 'play3d.*.js'))
    if len(dateien) != 1:
        sys.exit(f'Erwartet wird genau eine Datei cc/data/play3d.*.js, gefunden: {len(dateien)}')
    with open(dateien[0], encoding='utf8', newline='') as f:
        alt = f.read()
    if alt.count(MARKE) != 1 or re.search(r'^// ---- \w+\.js$', alt.split(MARKE)[1], re.M):
        sys.exit('Der Zeichner steht nicht mehr am Ende der Datei (Skript anpassen).')
    with open(dateien[0], 'w', encoding='utf8', newline='') as f:
        f.write(alt.split(MARKE)[0] + MARKE + neu.strip('\n') + '\n')
    for skript in ('cc-schlank.py', 'peak-schlank.py'):
        subprocess.run([sys.executable, '-B', os.path.join(HUB, 'tools', skript)], check=True)


main()
