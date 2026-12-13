// "Rating viewer teams" Folge 1: node tools/video/gen/viewer.cjs [YYYY-MM-DD] > tools/video/videos/viewer-1-<date>.json
// Team eines Discord-Mitglieds (12.12.2026, Global, CC-Sim 4.63.298, alle Karten voll ausgebaut angenommen); Zahlen aus den Sim-Tests (2000 Spiele, feste Seeds).
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const T = (pos, id, name, hl) => ({ side: "L", pos, id, name, hl: !!hl });
const now = [T(1, 5701, "HOSHIUMI"), T(2, 5302, "KUROO"), T(3, 5702, "HIRUGAMI"), T(4, 5301, "TSUKISHIMA"), T(5, 5802, "LEV", true), T(6, 1527, "KOGANEGAWA")];
const scenes = [];
scenes.push({ say: "Rating your teams, episode one. A member of our Discord sent us their Club Contest lineup for Global. We ran it through our simulator, two thousand matches each time, and found three changes. One of them is worth over forty percent.", els: [
  { kind: "big", x: 120, y: 230, lines: ["Rating your", "teams #1"], size: 120, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: "Global · CC simulator 4.63.298", at: 0.8 },
  { kind: "chip", x: 126, y: 640, head: "Best fix", text: "+43 % from one setting", color: "g", at: 1.6, anim: "up" }] });
scenes.push({ say: "Here is the team. Hoshiumi from Winter Sports on one, Kuroo from Fireworks Festival on two, Hirugami on three, Tsukishima on four, Lev from Term-End on five and Koganegawa on six. Komori is the libero. After the first rally, Kenma comes in for Koganegawa and Oikawa from School Festival for Tsukishima. A strong team, all cards fully built.", els: [
  { kind: "tag", x: 120, y: 110, text: "The team" },
  { kind: "court", x: 110, y: 260, left: "DISCORD TEAM", right: " ", tokens: now.map((t) => ({ ...t, hl: false })), atF: 0.05 },
  { kind: "chip", x: 1080, y: 260, head: "Libero", text: "Komori", atF: 0.55 },
  { kind: "chip", x: 1080, y: 390, head: "After rally 1", text: "Kenma TE ↔ Koganegawa", color: "b", atF: 0.7 },
  { kind: "chip", x: 1080, y: 520, head: "After rally 1", text: "Oikawa ScF ↔ Tsukishima", color: "b", atF: 0.82 }] });
scenes.push({ say: "Problem one: the libero setting. It was set to replace the middle blocker, and that takes Lev off the court, one of the team's main scorers. Switch the libero to the opposite spot instead, and Lev stays. That alone gives plus forty-three percent.", els: [
  { kind: "tag", x: 120, y: 110, text: "Fix 1 · Libero setting" },
  { kind: "court", x: 110, y: 260, left: "LIBERO ON MB", right: " ", tokens: now, atF: 0.05 },
  { kind: "chip", x: 1080, y: 260, head: "Now", text: "Libero → Lev out", color: "r", atF: 0.25 },
  { kind: "chip", x: 1080, y: 390, head: "Better", text: "Libero on OP · Lev stays", color: "g", atF: 0.55 },
  { kind: "stamp", x: 1100, y: 560, text: "+43 %", atF: 0.85 }] });
scenes.push({ say: "What they did right: Oikawa comes in on spot four, diagonal to Hoshiumi on one. That makes Hoshiumi Inspired every rally. We tested Oikawa on the other spots, and it cost twenty-four to twenty-nine percent. So keep that exactly as it is.", els: [
  { kind: "tag", x: 120, y: 110, text: "Keep · Oikawa diagonal" },
  { kind: "court", x: 110, y: 260, left: "AFTER RALLY 1", right: " ", tokens: [T(1, 5701, "HOSHIUMI", true), T(2, 5302, "KUROO"), T(3, 5702, "HIRUGAMI"), T(4, 5501, "OIKAWA", true), T(5, 5802, "LEV"), T(6, 5801, "KENMA")], atF: 0.05 },
  { kind: "chip", x: 1080, y: 260, head: "Spot 4 ↔ spot 1", text: "Hoshiumi Inspired", color: "g", atF: 0.2 },
  { kind: "stamp", x: 1100, y: 440, text: "Elsewhere −24 to −29 %", red: true, atF: 0.7 }] });
scenes.push({ say: "Fix two, if you own him: start Kunimi from Sports Festival on spot six instead of Koganegawa, and still swap in Kenma after the first rally. In the simulator, that adds another fifteen percent.", els: [
  { kind: "tag", x: 120, y: 110, text: "Fix 2 · Kunimi starts" },
  { kind: "card", x: 1250, y: 230, id: 5401, name: "KUNIMI", sub: "SP · SPORTS FESTIVAL · SpF", atF: 0.05, rot: 3 },
  { kind: "chip", x: 140, y: 270, head: "Spot 6", text: "Kunimi SpF instead of Koganegawa", color: "b", atF: 0.15 },
  { kind: "chip", x: 140, y: 400, head: "After rally 1", text: "Kenma TE comes in, as before", atF: 0.45 },
  { kind: "stamp", x: 160, y: 570, text: "+15 %", atF: 0.8 }] });
scenes.push({ say: "Final rating: a great roster, held back by one setting. Fix the libero, keep Oikawa diagonal, and add Kunimi if you have him. Want your team rated? Post it in our Discord, or test it yourself in the Club Contest simulator on Fly High Hub. See you on the court!", els: [
  { kind: "big", x: 120, y: 250, lines: ["Send us your", "team!"], size: 120, at: 0.1 },
  { kind: "tag", x: 126, y: 530, text: "fly-high-hub.pages.dev/cc/best-team", white: true, at: 1.6 },
  { kind: "chip", x: 126, y: 650, head: "Rating", text: "Roster A · settings fixable", color: "g", at: 0.9, anim: "up" },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `viewer-1-${date}`, title: "Rating viewer teams #1", poster: 30, scenes }, null, 1));
