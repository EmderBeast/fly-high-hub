// "HFH Client" Vorstellungsvideo: node tools/video/gen/client.cjs [version] [YYYY-MM-DD] > tools/video/videos/client-<version>-<date>.json
// Inhalt nur aus der öffentlichen Download-Seite client/download/index.html (Funktionen der Release-Fassung, keine Extras).
// Bilder: wiki/img/vidx/client-shot-1..6.webp (= client/img/shot-*.webp) + client-download.webp (Screenshot der Download-Seite).
// Neue Version (z. B. 1.1): Szene in NEXT eintragen bzw. in SCENES nach "Coming" einfügen, neue id = neues Video.
const version = process.argv[2] || "1.0", date = process.argv[3] || new Date().toISOString().slice(0, 10);
const shot = (n) => `vidx/client-shot-${n}.webp`;
const P = (src, x, y, w, extra = {}) => ({ kind: "photo", src, x, y, w, h: Math.round(w / (src.includes("shot-6") ? 1600 / 900 : src.includes("download") ? 1280 / 860 : 1280 / 777)), rot: -1.5, ...extra });
// Was in der nächsten Version kommt (laut Download-Seite "Coming" + Ankündigung 1.1)
const NEXT = [
  { head: "Dailies", text: "optional · off by default", color: "r", cue: "Dailies" },
  { head: "Peak", text: "win chance in the lobby", color: "p", cue: "win chance" },
  { head: "Diamonds", text: "Save for · what to save for", color: "g", cue: "what to save" },
];
const scenes = [];
scenes.push({ say: `This is the HFH Client, version ${version}. A free desktop companion for Haikyu Fly High on LD Player. It puts a live HUD over the game, records clips, finds your best Club Contest team and links your account to Fly High Hub. Here is everything it does, and how to set it up in two minutes.`, els: [
  { kind: "big", x: 110, y: 200, lines: ["HFH Client", `version ${version}`], size: 120, at: 0.1 },
  { kind: "tag", x: 116, y: 480, text: "Free · Windows · LDPlayer", at: 0.9 },
  { kind: "chip", x: 116, y: 590, head: "In this video", text: "HUD · clips · CC Coach · Hub account", color: "k", cue: "live HUD" },
  P(shot(1), 960, 230, 860, { at: 0.4, rot: 2 })] });
scenes.push({ say: "Setup. Open the download page on Fly High Hub and click Download for Windows. It is one zip file, about a hundred and forty five megabytes, for Windows ten or eleven and LD Player nine or fourteen. Unzip it to a folder, for example C, HFH Client, and start HFH Client dot exe. Windows may warn you the first time: click More info, then Run anyway. Nothing else to install, Node is already included.", els: [
  { kind: "tag", x: 120, y: 110, text: "1 · Download + install" },
  P("vidx/client-download.webp", 1000, 200, 780, { cue: "download page", rot: 2, zoom: [{ cue: "Download for Windows", x: 0.2, y: 0.3, s: 1.9 }, { cue: "Unzip it", x: 0.5, y: 0.5, s: 1 }] }),
  { kind: "chip", x: 130, y: 240, head: "Download", text: "1 zip · 145 MB", cue: "one zip" },
  { kind: "chip", x: 130, y: 370, head: "Needs", text: "Windows 10/11 · LDPlayer 9 or 14", color: "b", cue: "Windows ten" },
  { kind: "chip", x: 130, y: 500, head: "Install", text: "unzip → HFH Client.exe", color: "k", cue: "Unzip it" },
  { kind: "chip", x: 130, y: 630, head: "SmartScreen", text: "More info → Run anyway", color: "r", cue: "More info" },
  { kind: "stamp", x: 150, y: 800, text: "Node included", cue: "Nothing else" }] });
scenes.push({ say: "The start page. Pick your LD Player instance and the server, then press Play. The client starts the game for you. Every instance can have its own account, so if you play on two accounts, both are handled separately.", els: [
  { kind: "tag", x: 120, y: 110, text: "2 · Start" },
  P(shot(1), 120, 220, 1020, { cue: "start page", zoom: [{ cue: "Pick your", x: 0.25, y: 0.38, s: 2 }, { cue: "press Play", x: 0.86, y: 0.36, s: 2.2 }, { cue: "own account", x: 0.5, y: 0.5, s: 1 }] }),
  { kind: "chip", x: 1230, y: 260, head: "Pick", text: "LDPlayer instance + server", cue: "Pick your" },
  { kind: "chip", x: 1230, y: 390, head: "Then", text: "PLAY", color: "g", cue: "press Play" },
  { kind: "chip", x: 1230, y: 520, head: "Two accounts?", text: "one per instance", color: "b", cue: "own account" }] });
scenes.push({ say: "The live HUD. Right over the match you see the score, the morale of both teams, the last action, blocks, your Club Contest score, your ping and the Ukai buff. The HUD is click-through, so it never blocks a tap in the game. F8 turns it on and off.", els: [
  { kind: "tag", x: 120, y: 110, text: "3 · Live HUD" },
  P(shot(6), 100, 220, 1060, { cue: "live HUD", zoom: [{ cue: "the score", x: 0.42, y: 0.04, s: 2.2 }, { cue: "blocks", x: 0.06, y: 0.45, s: 1.8 }, { cue: "F8", x: 0.5, y: 0.5, s: 1 }] }),
  { kind: "chip", x: 1250, y: 230, head: "Shows", text: "score · morale · last action", cue: "the score" },
  { kind: "chip", x: 1250, y: 360, head: "Also", text: "blocks · CC score · ping · Ukai", color: "p", cue: "blocks" },
  { kind: "chip", x: 1250, y: 490, head: "Click-through", text: "never blocks a tap", color: "g", cue: "click-through" },
  { kind: "chip", x: 1250, y: 620, head: "Hotkey", text: "F8 · HUD on/off", color: "k", cue: "F8" }] });
scenes.push({ say: "Auto layout. The client knows seventeen menus and the match screen, and moves every module to a spot where it covers nothing. If you want it somewhere else, press F6 and drag it: your own spot is saved per screen. On the Mods page you switch every module on or off.", els: [
  { kind: "tag", x: 120, y: 110, text: "4 · Auto layout + mods" },
  P(shot(2), 120, 220, 1020, { cue: "seventeen menus", zoom: [{ cue: "press F6", x: 0.92, y: 0.08, s: 2.4 }, { cue: "Mods page", x: 0.4, y: 0.35, s: 1.5 }] }),
  { kind: "chip", x: 1230, y: 260, head: "Knows", text: "17 menus + the match", cue: "seventeen menus" },
  { kind: "chip", x: 1230, y: 390, head: "Hotkey", text: "F6 · drag your own spot", color: "k", cue: "press F6" },
  { kind: "chip", x: 1230, y: 520, head: "Saved", text: "per screen", color: "b", cue: "saved per screen" }] });
scenes.push({ say: "HUD profiles. Change the size and opacity of every module, and keep different profiles for different modes, for example a big HUD for Club Contest and a small one for Peak.", els: [
  { kind: "tag", x: 120, y: 110, text: "5 · HUD profiles" },
  P(shot(5), 120, 220, 1020, { cue: "HUD profiles", zoom: [{ cue: "size and opacity", x: 0.75, y: 0.85, s: 1.8 }, { cue: "different profiles", x: 0.5, y: 0.3, s: 1.8 }] }),
  { kind: "chip", x: 1230, y: 280, head: "Per module", text: "size · opacity", cue: "size and opacity" },
  { kind: "chip", x: 1230, y: 410, head: "Per mode", text: "CC big · Peak small", color: "p", cue: "different profiles" }] });
scenes.push({ say: "Clips. F9 saves the last thirty seconds, so you never miss a crazy rally. F7 starts and stops a normal recording, and F10 takes a screenshot. It records with your graphics card, so the game does not lag.", els: [
  { kind: "tag", x: 120, y: 110, text: "6 · Clips" },
  { kind: "chip", x: 140, y: 260, head: "F9", text: "save the last 30 seconds", color: "r", cue: "F9" },
  { kind: "chip", x: 140, y: 390, head: "F7", text: "record on / off", color: "k", cue: "F7" },
  { kind: "chip", x: 140, y: 520, head: "F10", text: "screenshot", color: "b", cue: "F10" },
  { kind: "stamp", x: 160, y: 700, text: "GPU encoding · no lag", cue: "graphics card" },
  P(shot(6), 1040, 260, 760, { cue: "F9", rot: 3 })] });
scenes.push({ say: "For Club Contest players. The CC page puts Club Contest overlays on screen: your blocks, attacks, defence and the score, live. And the CC Coach looks at the cards you really own, finds your best Club Contest team and explains why, with the difference in percent to your current team.", els: [
  { kind: "tag", x: 120, y: 110, text: "7 · For Club Contest" },
  P(shot(3), 120, 220, 1020, { cue: "Club Contest overlays", zoom: [{ cue: "your blocks", x: 0.62, y: 0.4, s: 1.6 }, { cue: "CC Coach", x: 0.5, y: 0.5, s: 1 }] }),
  { kind: "chip", x: 1230, y: 250, head: "Overlays", text: "blocks · attacks · defence · score", cue: "your blocks" },
  { kind: "chip", x: 1230, y: 380, head: "CC Coach", text: "best team from YOUR cards", color: "g", cue: "CC Coach" },
  { kind: "chip", x: 1230, y: 510, head: "Explains", text: "why · difference in %", color: "p", cue: "explains why" }] });
scenes.push({ say: "For Peak Challenge players. The HUD works in every match, so you see morale and the last action in Peak too. And after you link your Hub account, your real cards, potentials and memories are ready in the Peak simulator, so you can test attack and defense teams with exactly what you own.", els: [
  { kind: "tag", x: 120, y: 110, text: "8 · For Peak Challenge" },
  P(shot(6), 120, 230, 1000, { cue: "every match" }),
  { kind: "chip", x: 1230, y: 260, head: "HUD", text: "in every match · Peak too", cue: "every match" },
  { kind: "chip", x: 1230, y: 390, head: "Peak sim", text: "your real cards + pots + memories", color: "p", cue: "Peak simulator" },
  { kind: "chip", x: 1230, y: 520, head: "Test", text: "attack + defense teams", color: "b", cue: "attack and defense" }] });
scenes.push({ say: "Your account in the Hub. In the client, open Profile and connect with Discord once. After that, every time you log in to the game, your cards, potentials and memories go to My game accounts on Fly High Hub, one per LD Player instance. The Club Contest and Peak simulators then use your own cards.", els: [
  { kind: "tag", x: 120, y: 110, text: "9 · Hub account" },
  { kind: "chip", x: 140, y: 250, head: "Once", text: "Profile → connect with Discord", color: "b", cue: "connect with Discord" },
  { kind: "chip", x: 140, y: 380, head: "Every login", text: "cards · potentials · memories", cue: "every time" },
  { kind: "chip", x: 140, y: 510, head: "In the Hub", text: "My game accounts · 1 per instance", color: "g", cue: "My game accounts" },
  { kind: "stamp", x: 160, y: 690, text: "CC + Peak sims use YOUR cards", cue: "use your own cards" },
  { kind: "logo", x: 1350, y: 300, cue: "Fly High Hub", rot: 4 }] });
scenes.push({ say: "And there is more. Cosmetics, like frames, titles and avatars, that other client users see on leaderboards and friend lists, plus the HFH badge. Your stats and match history, a diamond planner, leaderboards and the Hub news. Performance profiles set frames per second, CPU and memory for each instance.", els: [
  { kind: "tag", x: 120, y: 110, text: "10 · More" },
  { kind: "chip", x: 140, y: 240, head: "Cosmetics", text: "frames · titles · avatars · badge", color: "p", cue: "Cosmetics" },
  { kind: "chip", x: 140, y: 370, head: "Stats", text: "match history · leaderboards", cue: "stats and match history" },
  { kind: "chip", x: 140, y: 500, head: "Diamonds", text: "planner · Hub news", color: "g", cue: "diamond planner" },
  { kind: "chip", x: 140, y: 630, head: "Performance", text: "FPS · CPU · RAM per instance", color: "b", cue: "Performance profiles" },
  P(shot(4), 1000, 300, 800, { cue: "Performance profiles", rot: 2, zoom: [{ cue: "for each instance", x: 0.85, y: 0.3, s: 2.2 }] })] });
scenes.push({ say: "Is it safe? On the official Garena servers the client only reads along. It never changes, sends or fakes any game data, and purchase amounts are never sent anywhere. New versions install with one click, and every update is signed, so you always run the real version.", els: [
  { kind: "tag", x: 120, y: 110, text: "11 · Safety" },
  { kind: "chip", x: 140, y: 260, head: "Garena", text: "only reads along", color: "g", cue: "only reads along" },
  { kind: "chip", x: 140, y: 390, head: "Never", text: "changes · sends · fakes game data", color: "r", cue: "never changes" },
  { kind: "chip", x: 140, y: 520, head: "Purchases", text: "amounts never sent", color: "k", cue: "purchase amounts" },
  { kind: "stamp", x: 160, y: 700, text: "Signed updates · one click", cue: "is signed" }] });
scenes.push({ say: "Coming next. Dailies, completely optional and switched off by default, with a clear warning first. A Peak win chance in the lobby against all four opponents. And a Save for planner that tells you what to save your diamonds for. When the update is out, the client offers it, and you install it with one click.", els: [
  { kind: "tag", x: 120, y: 110, text: "12 · Coming next" },
  ...NEXT.map((n, i) => ({ kind: "chip", x: 140, y: 260 + i * 130, ...n })),
  { kind: "stamp", x: 160, y: 700, text: "Update = one click", cue: "one click" }] });
scenes.push({ say: "Get the HFH Client for free on Fly High Hub, under client, download. See you on the court!", els: [
  { kind: "big", x: 120, y: 240, lines: ["Download free", "on Fly High Hub"], size: 116, at: 0.1 },
  { kind: "tag", x: 126, y: 520, text: "fly-high-hub.pages.dev/client/download", white: true, at: 1.2 },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `client-${version}-${date}-hq`, title: `HFH Client ${version}`, hq: true, poster: 4, scenes }, null, 1));
