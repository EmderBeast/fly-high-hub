# Event-Videos (KI-Stimme + Spielgrafiken)

Kurze Erklärvideos wie auf YouTube üblich: Motion Graphics aus Spielgrafiken (Karten, Memories, Event-Hintergründe aus `wiki/img`) und eine KI-Stimme. Keine KI-Bilder, keine Anime-Clips.

1. Text je Szene in `scenes.json`.
2. Stimme: `tts.py` mit [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) (kostenlos, lokal; Modell `kokoro-v1.0.onnx` + `voices-v1.0.bin` aus den GitHub-Releases). In `tts.py` MODEL_DIR/OUT_DIR anpassen. Schreibt je Szene eine WAV und `timing.json`. Kokoro kann kein Deutsch, darum Englisch.
3. Bilder: `page.html` neben einen Ordner `a/` mit den Grafiken und Schriften (Anton, Inter) legen; `node render.cjs <page.html> timing.json <out> 30` rendert mit Playwright jedes Bild und gibt es an ffmpeg (`<out>.silent.mp4`). Mit einer Liste von Sekunden als 5. Argument nur Standbilder.
4. Ton: WAVs mit Pause 0,6 s ab 0,4 s hintereinander legen (ffmpeg adelay + amix + loudnorm) und mit `-c:v copy` dazumischen.
5. Fertige Datei nach `wiki/vid/<id>.mp4` (+ Vorschaubild `.jpg`), Eintrag in `EVVID` in `wiki/lib/wiki.js`.
