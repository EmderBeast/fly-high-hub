# Stimmen für ein Video: python3 tts.py <video.json> <out-dir> [MODEL_DIR]
# Je Szene eine Männer- (_m) und eine Frauenstimme (_f), dazu timing.json (Szenenlänge = längere Stimme).
# ElevenLabs: Stimme als "el:<voice_id>" (z. B. "el:JBFqnCBsd6RMkjVDRZzb" = George), Modell aus ELEVEN_MODEL (Standard eleven_flash_v2_5).
# Schlüssel: Network secret für api.elevenlabs.io (Header xi-api-key) oder Umgebungsvariable ELEVEN_KEY. Free-Plan: Namensnennung nötig (V["credit"]).
import json, sys, os, urllib.request, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
def eleven(text, vid, speed):
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{vid}?output_format=pcm_24000"
    body = {"text": text, "model_id": os.environ.get("ELEVEN_MODEL", "eleven_flash_v2_5"), "voice_settings": {"stability": 0.5, "similarity_boost": 0.75, "speed": speed}}
    h = {"content-type": "application/json"}
    if os.environ.get("ELEVEN_KEY"): h["xi-api-key"] = os.environ["ELEVEN_KEY"]
    raw = urllib.request.urlopen(urllib.request.Request(url, json.dumps(body).encode(), h), timeout=120).read()
    return np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768, 24000
md = sys.argv[3] if len(sys.argv) > 3 else os.environ.get("KOKORO_DIR", ".")
k = Kokoro(os.path.join(md, "kokoro-v1.0.onnx"), os.path.join(md, "voices-v1.0.bin"))
V = json.load(open(sys.argv[1])); out = sys.argv[2]
VOICES = V.get("voices", {"m": ["bm_george", "en-gb", 1.12], "f": ["af_heart", "en-us", 1.05]})
T = []
for i, s in enumerate(V["scenes"]):
    d = {}
    for tag, (v, l, sp) in VOICES.items():
        a, sr = eleven(s["say"], v[3:], sp) if v.startswith("el:") else k.create(s["say"], voice=v, speed=sp, lang=l)
        sf.write(f"{out}/s{i}_{tag}.wav", a, sr); d[tag] = len(a) / sr
    T.append({"say": s["say"], "dur": round(max(d.values()), 3), "durs": d})
json.dump(T, open(f"{out}/timing.json", "w"), indent=1)
print([(i, t["durs"]) for i, t in enumerate(T)])
