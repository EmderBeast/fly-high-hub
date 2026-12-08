# Fly High Hub

Wiki, CC-Simulator und Peak Challenge für Haikyu!! Fly High auf einer Seite, von Emder.

- `index.html`: Tab-Leiste, lädt `wiki/`, `cc/` und `peak/` in iframes.
- Läuft als statische Seite auf Cloudflare Pages (kein Build-Schritt, Ausgabeordner `/`).
- Jeder Push auf `main` ist nach etwa einer Minute live.

Hinweis: `wiki/_pack/img0.js` ist hier leer, die Wiki-Bilder liegen als echte Dateien in `wiki/img/`.
