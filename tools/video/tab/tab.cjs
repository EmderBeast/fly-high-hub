// Erklärvideo für EINEN Hub-Tab (Emder 16.12.2026: "für jeden Link der Seite ein Video, das genau diesen Tab erklärt").
// node tools/video/tab/tab.cjs <app/seite> [YYYY-MM-DD] > tools/video/videos/tab-<app>-<seite>-<datum>.json
// Texte + Kamerafahrten von Hand in tools/video/tab/text.json, Bilder = echte Screenshots (tools/video/tab/shots.cjs,
// wiki/img/vidx/tab-<app>_<seite>[-2|-3].webp). Stil wie alle Hub-Videos (README), 40–70 s, Englisch, CC und Peak getrennt.
// text.json je Tab: { intro, scenes: [{ t, shot, say, zoom: [[cue,x,y,s]], chips: [[cue,head,text,color]], stamp: [cue,text] }], outro, next: [cue,head,text] }
const fs = require("fs"), path = require("path");
const id = process.argv[2], date = process.argv[3] || new Date().toISOString().slice(0, 10);
const TABS = require("./tabs.cjs"), TX = JSON.parse(fs.readFileSync(path.join(__dirname, "text.json"), "utf8"));
const tab = TABS.find(t => t.id === id), tx = TX[id];
if (!tab || !tx) { console.error("Tab oder Text fehlt:", id); process.exit(1); }
const AREA = { teams: "Teams", cards: "Cards", events: "Events", tools: "Calculators", pro: "For pros" };
const shot = (n) => `vidx/tab-${id.replace("/", "_")}${n && n !== 1 ? "-" + n : ""}.webp`;
const has = (n) => fs.existsSync(path.join(__dirname, "../../../wiki/img", shot(n)));
const need = (say, cue) => { if (cue && !say.includes(cue)) { console.error(`cue "${cue}" nicht im Text (${id})`); process.exit(1); } return cue; };
const P = (src, x, y, w, extra = {}) => ({ kind: "photo", src, x, y, w, h: Math.round(w * 9 / 16), rot: -1.2, ...extra });
const scenes = [];
// 1) Titel: Tab-Name + Bereich + Screenshot
// lange Namen umbrechen (max. 18 Zeichen je Zeile bei Größe 96), damit nichts hinter dem Screenshot verschwindet
const wrap = (t, n) => t.split(" ").reduce((a, w) => { const l = a[a.length - 1]; if (l && (l + " " + w).length <= n) a[a.length - 1] = l + " " + w; else a.push(w); return a; }, []);
const nameLines = tab.en.length <= 16 ? [tab.en] : wrap(tab.en, 18), bigSize = tab.en.length <= 16 ? 110 : 96;
scenes.push({ say: tx.intro, els: [
  // kurze Namen: "How it works:" + Name (orange); lange: nur der Name (letzte Zeile orange), "How it works" steht dann im Etikett
  { kind: "big", x: 110, y: 200, lines: nameLines.length > 1 ? nameLines : ["How it works:", tab.en], size: bigSize, at: 0.1 },
  { kind: "tag", x: 116, y: 500, text: nameLines.length > 1 ? `How it works · ${AREA[tab.area]}` : `${AREA[tab.area]} · Fly High Hub`, at: 0.3 },
  P(shot(1), 980, 260, 820, { at: 0.5, rot: 2 })] });
// 2) Bedienung Schritt für Schritt: Screenshot links mit Kamerafahrt, Aufkleber rechts
tx.scenes.forEach((s, i) => {
  const n = s.shot && has(s.shot) ? s.shot : 1, els = [{ kind: "tag", x: 120, y: 110, text: `${i + 1} · ${s.t}` }];
  els.push(P(shot(n), 120, 220, 1020, { at: 0.2,
    zoom: (s.zoom || []).map(([cue, x, y, sc]) => ({ cue: need(s.say, cue), x, y, s: sc })) }));
  (s.chips || []).forEach(([cue, head, text, color], k) => els.push({ kind: "chip", x: 1230, y: 250 + k * 130, head, text, color: color || "", cue: need(s.say, cue) }));
  if (s.stamp) els.push({ kind: "stamp", x: 1240, y: 250 + (s.chips || []).length * 130 + 40, text: s.stamp[1], cue: need(s.say, s.stamp[0]) });
  scenes.push({ say: s.say, els });
});
// 3) Schluss: Adresse zum Teilen + nächster Tab
const out = [{ kind: "big", x: 120, y: 230, lines: ["Try it now on", "Fly High Hub"], size: 116, at: 0.1 },
  { kind: "tag", x: 126, y: 510, text: `fly-high-hub.pages.dev/p/${id}`, white: true, at: 0.35 }];
if (tx.next) out.push({ kind: "chip", x: 126, y: 610, head: tx.next[1], text: tx.next[2], color: "g", cue: need(tx.outro, tx.next[0]) });
out.push({ kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 });
scenes.push({ say: tx.outro, els: out });
process.stdout.write(JSON.stringify({ id: `tab-${id.replace("/", "-")}-${date}`, title: `${tab.en}: how it works`, tab: id, hq: true, fps: 30, poster: 3, scenes }, null, 1));
