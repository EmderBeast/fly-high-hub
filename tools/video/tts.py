import json, soundfile as sf, numpy as np, sys
from kokoro_onnx import Kokoro
k=Kokoro("MODEL_DIR/kokoro-v1.0.onnx","MODEL_DIR/voices-v1.0.bin")
S=json.load(open(sys.argv[1])); voice=sys.argv[2] if len(sys.argv)>2 else "am_michael"
out=[]
for s in S:
    a,sr=k.create(s["say"],voice=voice,speed=1.08,lang="en-us")
    sf.write(f"OUT_DIR/{s['id']}.wav",a,sr)
    out.append({**s,"dur":round(len(a)/sr,3)})
json.dump(out,open("OUT_DIR/timing.json","w"),indent=1)
print([ (o['id'],o['dur']) for o in out])
