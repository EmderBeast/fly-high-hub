# Stimmen für ein Video: python3 tts.py <video.json> <out-dir> [MODEL_DIR]
# Je Szene eine Männer- (_m) und eine Frauenstimme (_f), dazu timing.json (Szenenlänge = längere Stimme).
import json, sys, os, soundfile as sf
from kokoro_onnx import Kokoro
md = sys.argv[3] if len(sys.argv) > 3 else os.environ.get("KOKORO_DIR", ".")
k = Kokoro(os.path.join(md, "kokoro-v1.0.onnx"), os.path.join(md, "voices-v1.0.bin"))
V = json.load(open(sys.argv[1])); out = sys.argv[2]
VOICES = V.get("voices", {"m": ["bm_george", "en-gb", 1.12], "f": ["af_heart", "en-us", 1.05]})
T = []
for i, s in enumerate(V["scenes"]):
    d = {}
    for tag, (v, l, sp) in VOICES.items():
        a, sr = k.create(s["say"], voice=v, speed=sp, lang=l)
        sf.write(f"{out}/s{i}_{tag}.wav", a, sr); d[tag] = len(a) / sr
    T.append({"say": s["say"], "dur": round(max(d.values()), 3), "durs": d})
json.dump(T, open(f"{out}/timing.json", "w"), indent=1)
print([(i, t["durs"]) for i, t in enumerate(T)])
