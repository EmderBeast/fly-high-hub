# Eigene Hintergrundmusik + Geräusche für HQ-Videos (selbst erzeugt, keine Lizenz nötig).
# python3 music.py <dauer_s> <sfx.json> <out_dir>  ->  music.wav (Musikbett), sfx.wav (Wischer + Plopps)
# Musik: ruhiger Lo-Fi-Loop (Am-F-C-G, 88 bpm), weiche Flächen + E-Piano-Arpeggio + leiser Beat; Ende blendet aus.
import json, sys, numpy as np, wave

SR = 48000
dur, sfxf, out = float(sys.argv[1]), sys.argv[2], sys.argv[3]
N = int((dur + 1.5) * SR)
rng = np.random.default_rng(7)


def write(path, x):
    x = np.clip(x, -1, 1)
    st = (x * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())


def lp(x, a):  # Tiefpass erster Ordnung, a (Zahl oder je Sample) klein = dunkler
    a = np.broadcast_to(np.asarray(a, float), x.shape); y = np.empty_like(x); acc = 0.0
    for j in range(len(x)):
        acc += a[j] * (x[j] - acc); y[j] = acc
    return y


def env(n, a, r):
    e = np.ones(n); A = min(n, int(a * SR)); R = min(n - A, int(r * SR))
    if A: e[:A] = np.linspace(0, 1, A)
    if R: e[n - R:] = np.linspace(1, 0, R) ** 2
    return e


def note(m):
    return 440 * 2 ** ((m - 69) / 12)


BPM = 88; beat = 60 / BPM; bar = 4 * beat
CH = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]]   # Am F C G
L = np.zeros(N); Rr = np.zeros(N)
t_all = np.arange(N) / SR
nb = int(dur / bar) + 2
for b in range(nb):
    ch = CH[b % 4]; s0 = int(b * bar * SR); n = int(bar * SR)
    if s0 >= N: break
    n = min(n, N - s0); t = np.arange(n) / SR
    pad = sum(np.sin(2 * np.pi * note(m) * t + 0.3 * np.sin(2 * np.pi * 0.25 * t)) + 0.35 * np.sin(2 * np.pi * note(m) * 2.003 * t) for m in ch) / len(ch)
    pad *= env(n, 0.6, 0.6) * 0.16
    L[s0:s0 + n] += pad; Rr[s0:s0 + n] += pad * 0.92
    bass = np.sin(2 * np.pi * note(ch[0] - 12) * t) * env(n, 0.02, 0.4) * 0.16
    L[s0:s0 + n] += bass; Rr[s0:s0 + n] += bass
    # E-Piano-Arpeggio in Achteln
    for k in range(8):
        a0 = s0 + int(k * beat / 2 * SR); m = ch[[0, 2, 1, 3, 2, 1, 3, 2][k]] + 12
        if a0 >= N: break
        nn = min(int(0.9 * SR), N - a0); tt = np.arange(nn) / SR
        ep = (np.sin(2 * np.pi * note(m) * tt) + 0.25 * np.sin(2 * np.pi * note(m) * 3 * tt) * np.exp(-tt * 9)) * np.exp(-tt * 4.5) * 0.07
        pan = 0.35 + 0.3 * (k % 2)
        L[a0:a0 + nn] += ep * (1 - pan); Rr[a0:a0 + nn] += ep * pan
    # Beat: Kick auf 1 und 3, Snare/Clap auf 2 und 4, Hats in Achteln
    for k in range(4):
        a0 = s0 + int(k * beat * SR)
        if a0 >= N: break
        nn = min(int(0.35 * SR), N - a0); tt = np.arange(nn) / SR
        if k % 2 == 0:
            kick = np.sin(2 * np.pi * (45 + 70 * np.exp(-tt * 28)) * tt) * np.exp(-tt * 9) * 0.32
            L[a0:a0 + nn] += kick; Rr[a0:a0 + nn] += kick
        else:
            sn = rng.standard_normal(nn) * np.exp(-tt * 22) * 0.05
            L[a0:a0 + nn] += sn; Rr[a0:a0 + nn] += sn
    for k in range(8):
        a0 = s0 + int((k + 0.04 * (k % 2)) * beat / 2 * SR)
        if a0 >= N: break
        nn = min(int(0.05 * SR), N - a0)
        h = np.diff(rng.standard_normal(nn + 1)) * np.exp(-np.arange(nn) / SR * 90) * 0.02
        L[a0:a0 + nn] += h * 0.8; Rr[a0:a0 + nn] += h
music = np.stack([L, Rr], 1)
fade = np.clip((dur + 0.5 - t_all) / 3.0, 0, 1)[:, None] * np.clip(t_all / 1.5, 0, 1)[:, None]
music *= fade
music /= max(1e-6, np.abs(music).max()) / 0.8
write(f"{out}/music.wav", music)

# Geräusche: Wischer (Rauschen, Filter-Sweep) zu Szenenwechseln, weiche Plopps zu Elementen
S = np.zeros((N, 2))
ev = json.load(open(sfxf))
last = -9
for e in sorted(ev, key=lambda x: x["t"]):
    a0 = int(max(0, e["t"]) * SR)
    if a0 >= N: continue
    if e["k"] == "wipe":
        nn = min(int(0.7 * SR), N - a0); tt = np.arange(nn) / SR
        no = rng.standard_normal(nn)
        f = np.sin(np.pi * tt / 0.7) ** 2
        w = lp(no, 0.05 + 0.25 * (tt / 0.7)) * f * 0.35
        S[a0:a0 + nn, 0] += w * np.linspace(1, 0.3, nn); S[a0:a0 + nn, 1] += w * np.linspace(0.3, 1, nn)
    else:
        if e["t"] - last < 0.12: continue
        last = e["t"]
        nn = min(int(0.12 * SR), N - a0); tt = np.arange(nn) / SR
        fr = 520 if e["k"] in ("pop", "stamp") else 700
        p = np.sin(2 * np.pi * fr * tt * (1 + 0.6 * np.exp(-tt * 40))) * np.exp(-tt * 38) * (0.16 if e["k"] == "stamp" else 0.09)
        S[a0:a0 + nn, 0] += p; S[a0:a0 + nn, 1] += p
write(f"{out}/sfx.wav", S)
print("musik + sfx:", round(dur, 1), "s,", len(ev), "Ereignisse")
