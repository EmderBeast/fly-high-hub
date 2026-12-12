# Event-Videos (KI-Stimme + Spielgrafiken)

Kurze Erklärvideos wie auf YouTube üblich: Motion Graphics aus Spielgrafiken (Karten, Memories, Event-Hintergründe aus `wiki/img`) und eine KI-Stimme. Keine KI-Bilder, keine Anime-Clips.

1. Text je Szene in `scenes.json`.
2. Stimme: `tts.py <scenes.json> <out-dir>` macht je Szene eine Männer- (`_m`, bm_george britisch, Tempo 1,12) und eine Frauenstimme (`_f`, af_heart); Szenenlänge = längere der beiden. Mit mit [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) (kostenlos, lokal; Modell `kokoro-v1.0.onnx` + `voices-v1.0.bin` aus den GitHub-Releases). In `tts.py` MODEL_DIR/OUT_DIR anpassen. Schreibt je Szene eine WAV und `timing.json`. Kokoro kann kein Deutsch, darum Englisch.
3. Bilder: `page.html` neben einen Ordner `a/` mit den Grafiken und Schriften (Anton, Inter) legen; `node render.cjs <page.html> timing.json <out> 30` rendert mit Playwright jedes Bild und gibt es an ffmpeg (`<out>.silent.mp4`). Mit einer Liste von Sekunden als 5. Argument nur Standbilder.
4. Ton: `python3 mux.py <out>.silent.mp4 m|f <ziel.mp4>` (Pfade build/ im Skript) legt die Stimme drunter. Ein Bildrender reicht für beide Stimmen.
5. Fertige Dateien nach `wiki/vid/<id>.mp4` (männlich) und `wiki/vid/<id>-f.mp4` (weiblich, Standard; Umschalter auf der Seite, gespeichert in localStorage hfh:vidVoice) (+ Vorschaubild `.jpg`), Eintrag in `EVVID` in `wiki/lib/wiki.js`.
