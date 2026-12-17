# Stimmen für ein Video: python3 tts.py <video.json> <out-dir> [MODEL_DIR]
# Je Szene die Frauenstimme (_f), dazu timing.json. Männerstimme entfernt (Emder 17.12.2026); "voices" im Video-JSON kann weitere Stimmen setzen.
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
V = json.load(open(sys.argv[1], encoding="utf-8")); out = sys.argv[2]
VOICES = V.get("voices", {"f": ["af_heart", "en-us", 1.05]})
import re
# Gleichlauf Bild/Ton: jede Szene wird Satz- bzw. Teilsatzweise gesprochen. Je Teilsatz zählt die längere Stimme,
# die kürzere bekommt Stille dazu -> beide Stimmen haben dieselben Startzeiten, ein Bild passt für beide.
# timing.json "cues": [{c: Zeichen-Start im say, t: Startzeit s, d: Sprechdauer s}] -> engine.html zeigt jedes Element kurz VOR dem Wort.
GAP = {".": 0.2, "!": 0.2, "?": 0.2, ";": 0.14, ":": 0.12, ",": 0.04}
def chunks(say):
    out, st = [], 0
    for m in re.finditer(r"[.!?;:,](?=\s+\S)", say):
        seg = say[st:m.end()]
        if m.group() in ",:;" and (len(seg.strip()) < 45 or len(say) - m.end() < 30): continue   # sehr kurze Kommastücke nicht abtrennen
        if m.group() in ".:" and re.search(r"\d$", say[:m.start()]) and re.match(r"\d", say[m.end():]): continue
        out.append((st, seg)); st = m.end()
    if say[st:].strip(): out.append((st, say[st:]))
    return [(c + len(x) - len(x.lstrip()), x.strip()) for c, x in out]
def trim(a, sr):
    idx = np.where(np.abs(a) > 0.012)[0]
    if not len(idx): return a[:0]
    return a[max(0, idx[0] - int(.03 * sr)): idx[-1] + int(.06 * sr)]
def speak(text, v, l, sp):
    if v.startswith("el:"): return eleven(text, v[3:], sp)
    return k.create(text, voice=v, speed=sp * float(os.environ.get("CHUNK_SPEED", "1.08")), lang=l)   # Teilsätze einzeln spricht Kokoro langsamer als am Stück
T = []
for i, s in enumerate(V["scenes"]):
    parts = {tag: [] for tag in VOICES}; cues = []; t = 0.0; sr = 24000
    for c, txt in chunks(s["say"]):
        got = {}
        for tag, (v, l, sp) in VOICES.items():
            a, sr = speak(txt, v, l, sp); got[tag] = trim(a, sr)
        L = max(len(a) for a in got.values()) / sr
        gap = GAP.get(txt[-1], 0.05)
        for tag, a in got.items():
            parts[tag].append(np.concatenate([a, np.zeros(int(round((L + gap) * sr)) - len(a), np.float32)]))
        cues.append({"c": c, "t": round(t, 3), "d": round(L, 3)}); t += L + gap
    d = {}
    for tag in VOICES:
        a = np.concatenate(parts[tag]) if parts[tag] else np.zeros(sr // 2, np.float32)
        sf.write(f"{out}/s{i}_{tag}.wav", a, sr); d[tag] = round(len(a) / sr, 3)
    T.append({"say": s["say"], "dur": round(max(d.values()), 3), "durs": d, "cues": cues})
json.dump(T, open(f"{out}/timing.json", "w"), indent=1)
print([(i, t["dur"], len(t["cues"])) for i, t in enumerate(T)])
