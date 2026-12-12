import json, sys, soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro("MODEL_DIR/kokoro-v1.0.onnx","MODEL_DIR/voices-v1.0.bin")
S=json.load(open(sys.argv[1])); out=sys.argv[2]
V={"m":("am_michael","en-us",1.08),"f":("af_heart","en-us",1.05)}
T=[]
for s in S:
    d={}
    for tag,(v,l,sp) in V.items():
        a,sr=k.create(s["say"],voice=v,speed=sp,lang=l); sf.write(f"{out}/{s['id']}_{tag}.wav",a,sr); d[tag]=len(a)/sr
    T.append({**s,"dur":round(max(d.values()),3),"durs":d})
json.dump(T,open(f"{out}/timing.json","w"),indent=1); print([(t['id'],t['durs']) for t in T])
