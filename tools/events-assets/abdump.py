import UnityPy, sys, os
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
env = UnityPy.load(src)
n=0
for obj in env.objects:
    if obj.type.name in ("Texture2D","Sprite"):
        try:
            d = obj.read()
            name = getattr(d,'m_Name', None) or getattr(d,'name','x')
            im = d.image
            if im.width < 8: continue
            fn = f"{out}/{obj.type.name[0]}_{name}.png"
            if obj.type.name=="Sprite" or not os.path.exists(fn):
                im.save(fn); n+=1
        except Exception as e: pass
print(src, n)
