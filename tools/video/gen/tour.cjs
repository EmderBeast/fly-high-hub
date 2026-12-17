// "Welcome to Fly High Hub" (Hub-Tour für die Wiki-Startseite): node tools/video/gen/tour.cjs [YYYY-MM-DD] > tools/video/videos/hub-tour-<date>.json
// Bilder: echte Screenshots der Hub-Seiten (wiki/img/vidx/tour-*.webp, 1280x720, Playwright vom lokalen Stand),
// Client-Bilder wiki/img/vidx/client-*.webp. CC und Peak getrennt (Emder-Regel 15.12.). Discord + Client ausführlich (Emder 15.12.).
const date = process.argv[2] || new Date().toISOString().slice(0, 10);
const INVITE = "discord.gg/bn7TNdfJxw";
const T = (n) => `vidx/tour-${n}.webp`;
const P = (src, x, y, w, extra = {}) => ({ kind: "photo", src, x, y, w, h: Math.round(w / (src.includes("client-shot-6") ? 16 / 9 : src.includes("client-") ? 1280 / 777 : 16 / 9)), rot: -1.5, ...extra });
const scenes = [];
scenes.push({ say: "Welcome to Fly High Hub, the free fan site for Haikyu Fly High, for Global and Japan. In four minutes you will know where to find everything: the wiki, the Club Contest and Peak tools, your own cards, the HFH Client and our Discord with the bot.", els: [
  { kind: "big", x: 110, y: 200, lines: ["Welcome to", "Fly High Hub"], size: 118, at: 0.1 },
  { kind: "tag", x: 116, y: 480, text: "Free · Global + Japan", cue: "for Global" },
  { kind: "chip", x: 116, y: 590, head: "In this video", text: "Wiki · CC · Peak · Client · Discord", color: "k", cue: "where to find" },
  P(T("wiki_home"), 980, 240, 820, { at: 0.5, rot: 2 })] });
scenes.push({ say: "The wiki. Every player card with its skills, resonances, bonds and memories, plus coaches and schools. The numbers come straight from the game files, so they are often more exact than the skill text in the game. Use the search at the top, or filter by position, rarity, specialty and school.", els: [
  { kind: "tag", x: 120, y: 110, text: "1 · Wiki" },
  P(T("wiki_players"), 120, 220, 1020, { cue: "Every player", zoom: [{ cue: "search", x: 0.55, y: 0.12, s: 2.2 }, { cue: "filter by", x: 0.25, y: 0.42, s: 1.9 }] }),
  { kind: "chip", x: 1230, y: 250, head: "Every card", text: "skills · resonance · bonds · memories", cue: "Every player" },
  { kind: "chip", x: 1230, y: 380, head: "Numbers", text: "straight from the game files", color: "g", cue: "game files" },
  { kind: "chip", x: 1230, y: 510, head: "Find", text: "search · position · rarity · school", color: "b", cue: "search" }] });
scenes.push({ say: "What is coming. The release plan shows when a Japan card should reach Global. Banners lists every banner on both servers, Events has the rewards and Match Guess, and Codes has every working gift code with the steps to redeem it.", els: [
  { kind: "tag", x: 120, y: 110, text: "2 · What's coming" },
  P(T("wiki_release-plan"), 120, 220, 1020, { cue: "release plan", zoom: [{ cue: "should reach Global", x: 0.55, y: 0.75, s: 1.7 }, { cue: "Banners", x: 0.5, y: 0.5, s: 1 }] }),
  { kind: "chip", x: 1230, y: 250, head: "Release plan", text: "Japan card → Global date", cue: "release plan" },
  { kind: "chip", x: 1230, y: 380, head: "Banners + events", text: "both servers · rewards · Match Guess", color: "p", cue: "Banners" },
  { kind: "chip", x: 1230, y: 510, head: "Codes", text: "every working gift code", color: "g", cue: "Codes" }] });
scenes.push({ say: "For Club Contest players. The CC simulator plays your lineup against every boss, match after match, and shows the best teams for Global and Japan. Best team per player builds a whole team around one card, and Perfect potentials tells you which potentials to roll on each card.", els: [
  { kind: "tag", x: 120, y: 110, text: "3 · For Club Contest" },
  P(T("cc_best-team"), 120, 220, 1020, { cue: "CC simulator", zoom: [{ cue: "Best team per player", x: 0.4, y: 0.6, s: 1.6 }] }),
  { kind: "chip", x: 1230, y: 250, head: "CC simulator", text: "your lineup vs every boss", cue: "CC simulator" },
  { kind: "chip", x: 1230, y: 380, head: "Best team per player", text: "a team built around one card", color: "p", cue: "Best team per player" },
  { kind: "chip", x: 1230, y: 510, head: "Perfect potentials", text: "what to roll on each card", color: "g", cue: "Perfect potentials" }] });
scenes.push({ say: "For Peak Challenge players. Peak meta shows the strongest attack and defense teams on both servers. In the Peak simulator you set up your own team, pick an opponent and see your win chance, including the specialty counter. Improve Peak team then tells you which swap helps most.", els: [
  { kind: "tag", x: 120, y: 110, text: "4 · For Peak Challenge" },
  P(T("peak_meta"), 120, 220, 1020, { cue: "Peak meta", zoom: [{ cue: "attack and defense", x: 0.55, y: 0.7, s: 1.6 }] }),
  P(T("peak_lineup"), 1180, 560, 620, { cue: "Peak simulator", rot: 3 }),
  { kind: "chip", x: 1230, y: 230, head: "Peak meta", text: "best attack + defense teams", color: "p", cue: "Peak meta" },
  { kind: "chip", x: 1230, y: 360, head: "Peak simulator", text: "your team · win chance", color: "b", cue: "Peak simulator" }] });
scenes.push({ say: "Your own cards. Drop a screenshot into the Team scanner and it finds the players. Or add your collection under My cards. Then For you shows tips for your account, and What to save for compares the next banners for Club Contest and Peak.", els: [
  { kind: "tag", x: 120, y: 110, text: "5 · Your cards" },
  P(T("scan_team"), 120, 220, 1020, { cue: "Team scanner", zoom: [{ cue: "Drop a screenshot", x: 0.45, y: 0.45, s: 1.8 }, { cue: "My cards", x: 0.5, y: 0.5, s: 1 }] }),
  { kind: "chip", x: 1230, y: 250, head: "Team scanner", text: "screenshot → your team", cue: "Team scanner" },
  { kind: "chip", x: 1230, y: 380, head: "My cards", text: "your collection", color: "b", cue: "My cards" },
  { kind: "chip", x: 1230, y: 510, head: "For you", text: "tips · what to save for", color: "g", cue: "For you" }] });
scenes.push({ say: "Make it yours. Log in with Discord and your cards follow you to every device. Pin the pages you use most, and switch between Beginner, Custom and Pro view: Beginner keeps the menu short, Pro shows everything.", els: [
  { kind: "tag", x: 120, y: 110, text: "6 · Your hub" },
  { kind: "chip", x: 140, y: 260, head: "Login", text: "with Discord · every device", color: "b", cue: "Log in" },
  { kind: "chip", x: 140, y: 390, head: "Pin", text: "your favourite pages", cue: "Pin" },
  { kind: "chip", x: 140, y: 520, head: "View", text: "Beginner · Custom · Pro", color: "k", cue: "Beginner, Custom" },
  P(T("scan_account"), 1000, 260, 800, { cue: "Log in", rot: 2 })] });
scenes.push({ say: "The HFH Client. A free desktop companion for LD Player, on the Client download page. It puts a live HUD over the game, saves clips and finds your best Club Contest team from the cards you really own. Connect your Hub account once under Profile. From then on, every time you log in to the game, your cards, potentials and memories are sent to the Hub automatically, so you never type them in by hand. On Garena the client only reads along.", els: [
  { kind: "tag", x: 120, y: 110, text: "7 · HFH Client" },
  P("vidx/client-shot-6.webp", 120, 220, 1000, { cue: "live HUD" }),
  P("vidx/client-shot-1.webp", 1180, 570, 600, { cue: "Connect your Hub", rot: 3 }),
  { kind: "chip", x: 1230, y: 220, head: "Free", text: "client/download · LDPlayer", cue: "download page" },
  { kind: "chip", x: 1230, y: 340, head: "Does", text: "HUD · clips · CC Coach", color: "p", cue: "live HUD" },
  { kind: "chip", x: 1230, y: 460, head: "Hub account", text: "Profile → connect once", color: "b", cue: "Connect your Hub" },
  { kind: "stamp", x: 160, y: 830, text: "Cards sync on every login", cue: "every time you log in" }] });
scenes.push({ say: "Our Discord server, also called Fly High Hub. The invite is on the home page. There you can ask the bot anything, post your team in rate my team, and follow forums with the top teams, Club Contest tips and every new Hub video. Match Guess gets a pick with reasons every day, and new banners and Hub updates are posted for you. In get roles you choose which pings you want.", els: [
  { kind: "tag", x: 120, y: 110, text: "8 · Discord" },
  { kind: "chip", x: 140, y: 230, head: "Join", text: INVITE, color: "b", cue: "invite" },
  { kind: "chip", x: 140, y: 350, head: "Ask", text: "the bot · rate my team", color: "p", cue: "ask the bot" },
  { kind: "chip", x: 140, y: 470, head: "Forums", text: "top teams · CC tips · Hub videos", cue: "forums" },
  { kind: "chip", x: 140, y: 590, head: "Daily", text: "Match Guess pick + reasons", color: "g", cue: "Match Guess" },
  { kind: "chip", x: 140, y: 710, head: "Posts", text: "banners · Hub updates", color: "k", cue: "new banners" },
  { kind: "chip", x: 140, y: 830, head: "get-roles", text: "choose your pings", color: "r", cue: "get roles" },
  { kind: "logo", x: 1300, y: 300, cue: "Discord server", rot: 4 }] });
scenes.push({ say: "The bot. Write in the bot channel, ping it, or send it a direct message, in any language. Type slash link once to connect your Discord to your Hub account. If you use the client, the bot then knows your real team: just say rate my team one, or who should I get. Slash save tells you what to save for, slash afford checks if you can reach the next character, slash account picks one of your game accounts, and slash help lists everything.", els: [
  { kind: "tag", x: 120, y: 110, text: "9 · The bot" },
  { kind: "chip", x: 140, y: 230, head: "Where", text: "bot channel · ping · DM", color: "k", cue: "bot channel" },
  { kind: "chip", x: 140, y: 350, head: "/link", text: "Discord ↔ Hub account", color: "b", cue: "slash link" },
  { kind: "chip", x: 140, y: 470, head: "Just ask", text: "\"rate my team 1\" · \"who should I get?\"", color: "p", cue: "rate my team one" },
  { kind: "chip", x: 1000, y: 230, head: "/save", text: "what to save for", color: "g", cue: "Slash save" },
  { kind: "chip", x: 1000, y: 350, head: "/afford", text: "can I reach the next one?", cue: "slash afford" },
  { kind: "chip", x: 1000, y: 470, head: "/account", text: "pick a game account", color: "b", cue: "slash account" },
  { kind: "chip", x: 1000, y: 590, head: "/help", text: "every command", color: "k", cue: "slash help" },
  { kind: "stamp", x: 160, y: 700, text: "Client + /link = bot knows your team", cue: "knows your real team" }] });
scenes.push({ say: "And the Videos page has every Hub video, from beginner guides to the best teams, and you can filter them by Club Contest, Peak, server and school. Start with the Beginner guide right below. See you on the court!", els: [
  { kind: "big", x: 120, y: 230, lines: ["Have fun on", "Fly High Hub"], size: 116, at: 0.1 },
  { kind: "tag", x: 126, y: 510, text: "fly-high-hub.pages.dev", white: true, at: 0.8 },
  { kind: "chip", x: 126, y: 610, head: "Next", text: "Videos page · Beginner guide", color: "g", cue: "Videos page" },
  { kind: "logo", x: 1300, y: 260, at: 0.4, rot: 4 }] });
process.stdout.write(JSON.stringify({ id: `hub-tour-${date}`, title: "Welcome to Fly High Hub", hq: true, poster: 4, scenes }, null, 1));
