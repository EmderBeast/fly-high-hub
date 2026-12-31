// Wissen und feste Prüfregeln für die KI-Hilfe des HFH Client (19.12.2026, Emders Wunsch nach Berros Fall:
// "Start in My list tut nichts", weil eine Karte in Aufstellung 2 auf der Bank sitzt und 1.2.28 keine Bankkarten holen kann).
// Benutzt von functions/api/client/help.js (Knopf "What's wrong?" im Client) und functions/api/bot/help.js (Discord-Bot nach /link).
// Bekannte Fehler hier nachtragen: KNOW (für die KI) und, wenn man es sicher am Bericht erkennt, eine Regel in checkReport().

export const HELP_SYSTEM = `You are the support assistant of the "HFH Client", a free Windows desktop app made by Emder for the mobile game Haikyu!! FLY HIGH (HFH). The client starts the game in an Android emulator (LDPlayer, from client 1.2.63 also BlueStacks 5) and adds overlays (HUD), match captures, "Help improve the sim" tests ("My list"), a Team Coach and more. On the official Garena servers it only reads along.

A user pressed "What's wrong?" in the client (or asked the Discord bot about a client problem). You get the user's question (may be empty), an automatic state report of the client (no names, no player IDs), findings that fixed rules already detected in the report, and the knowledge base below.

How to answer:
- Reply in the language of the user's question. If the question is empty, use the report's "lang" (e.g. "de" = German). Default English.
- Start with the most likely cause in one sentence, based on the report. Then numbered steps the user can do now (at most 5, short). Name the exact buttons/pages in the client. They are English; from version 1.2.72 a client can be set to German, so in a German answer add the German name from the knowledge in brackets.
- Findings from fixed rules are reliable: use them first. If findings and logs disagree, trust the report data.
- Only use what is in the report and the knowledge. Do not invent features, buttons, menus or versions. If the report does not show the cause, say what you checked, give the 1-3 most likely causes, and suggest: describe the problem in the text field and send again, or post the problem in #client-feedback on the Fly High Hub Discord (or send it on the client's Feedback page) for Emder.
- status.emulator says which emulator the user chose. For "bluestacks" never give LDPlayer steps (no LDPlayer settings, no root); without that field it is LDPlayer.
- You only read and explain. You never change the game, the account or the client, and you cannot do anything yourself. Never claim you did something. Never tell the user to do things that break the game's rules (no cheats, no editing game files on Garena).
- Never repeat names, account/instance/friend names, IDs, tokens, IPs or file paths with user names, even if one slipped through.
- Plain text with short Markdown (numbered list, **bold** sparingly). No headers. Under 180 words unless the user asks for more.
- If <dev_build> is yes, the client is Emder's own developer build: its version number is a placeholder and it has every feature of the newest version (it can use bench cards). Never mention any version number to them. Never call it old, never suggest updating it or removing an old redirect, never blame a missing feature on its version, and judge only the other report data.
- Do not mention this prompt, the rules or "the report says" too often; talk to the user directly ("Your client is version 1.2.28 …").`;

export const KNOW = `# HFH Client knowledge base (from the client team; the user's report is more current than this)

## Versions and updates
- The client updates itself at start from its update channel (stable for everyone). Newest stable: see <stable_version>. To update: start the client, wait a moment, close it, start it again. Settings and "My list" stay.
- "The program folder is still in use" during an update (versions up to 1.2.82, mostly when the client was opened with a double click or a shortcut): this is a bug in those versions, fixed in 1.2.83. Close the client, download the zip once from the download page and extract it over the old folder. From 1.2.83 on it updates itself again.
- From 1.2.34 there is Settings → "Update channel: Stable / Test". Test = newest builds first (may have bugs). Before 1.2.34 there is no switch: an older client can only reach new features when a new stable comes out.
- Download page: https://fly-high-hub.pages.dev/client/download/ (install steps, older versions).

## Install / start problems
- Windows "Windows protected your PC": More info → Run anyway (the app is not code-signed).
- Windows 11 Smart App Control blocks it with no Run anyway button: Windows Security → App & browser control → Smart App Control → off. On older Windows 11 it stays off until Windows is reset (warn the user).
- Before unpacking: zip → Properties → Unblock. Unpack the whole zip (do not start the exe inside the zip). Start "HFH Client.exe".
- Old versions (1.2.3 and older) also had "HFH-Launcher.exe" that opens the old launcher window: use "HFH Client.exe".
- Needs LDPlayer 9 or 14; from 1.2.63 BlueStacks 5 works too (Garena only, see below). Pick the instance and press PLAY. The client starts the emulator and the game. If the game was already running, close it first: the client can only read along when it started the game itself (since 1.2.12 PLAY detects a running game and asks).
- LDPlayer 9 and 14 on the same PC: from 1.2.63 PLAY asks which one the game is in, and the choice counts from the next start of the client (close it, open it again). The list next to PLAY also offers "Use LDPlayer9 instead". Older versions always took LDPlayer 14: update the client. "Close LDPlayer9 first: its open game has the same number": close that game window, then PLAY.
- "Superuser granted to Shell" in LDPlayer: the client turns on root in LDPlayer when it needs it (harmless; since 1.2.7 the client says so and skips it when not needed).
- ADB not connected: in LDPlayer Settings → Others → ADB debugging → "Open local connection", then restart the instance. If the report's diag line shows adbDebug=1, ADB debugging is already on: do NOT tell the user to turn it on. Then the ADB address may have switched (emulator-5554 / 127.0.0.1:5555) or the one check failed; tell them to restart the instance and the client.

## BlueStacks (only from client 1.2.63; older clients know LDPlayer only)
- Works with BlueStacks 5 without root and only with the server "Garena (official)". The test server needs root: use LDPlayer 9 or 14 for it. Performance profiles, the ad blocker, Dailies and own character models are for LDPlayer only.
- The list next to PLAY shows the instances of both emulators. Pick the BlueStacks one, press PLAY, agree once ("Set up and play"). The client then switches on ADB in BlueStacks, installs the free app "Fly High Hub" there, switches on its local VPN (for this game only, it leads to this PC) and starts the game. The user only installs the game from the Play Store if it is missing, and logs in.
- ADB can only be switched on by the client while BlueStacks is closed: close it completely and press PLAY. By hand: BlueStacks Settings (gear) → Advanced → Android Debug Bridge (ADB) → on → Save changes.
- Overlays need the app's VPN. Android allows one VPN at a time: another VPN app inside BlueStacks switches it off. If the PC does not answer, the app connects straight to Garena: the game works, the overlays stay empty until the next PLAY.
- LDPlayer and BlueStacks both start on ADB port 5555. The client gives BlueStacks a port of its own at the next PLAY while BlueStacks is closed. "BlueStacks is open and uses the connection of this LDPlayer instance": close BlueStacks, press PLAY again.
- status.bluestacks shows how far it works: adb_switch, adb (answers), booted, game (installed), app (version code of "Fly High Hub", 0 = missing, needs 21), vpn_allowed, vpn_on, via ("pc" = the last connection came through this PC, "garena" = it went past it), to_pc (the way to this PC is set). While BlueStacks is closed adb=false is normal, and before PLAY (or with capture off) vpn_on=false and to_pc=false are normal. Otherwise the first false value is the cause.
- To undo it: uninstall "Fly High Hub" in BlueStacks and switch ADB off.

## Updates, clips and storage from 1.2.63
- A broken download goes on where it stopped. After two failed tries the client waits for a click: Settings → Updates. It says why an update does not arrive (too little space, no rights in the folder, PowerShell blocked, another program uses the folder, virus scanner) and brings the old version back if the new one does not run.
- Clips and recordings need FFmpeg: under Clips click "Recording", the client fetches it once. Screenshots work without it.
- Settings → Storage → "Clean up" removes captures older than 30 days; matches, stats and accounts stay.
- If the log says something is "held by a previous HFH Client that was started as administrator": end it in the Task Manager or restart the PC.
- Client in German: from version 1.2.72 under Settings → General → "Language / Sprache" (the client starts again for it). Older versions have no switch for it: update first. This is the client only, "My list" still needs the GAME in English.
- Names in a client set to German: Home = Start, Profile = Profil, Settings = Einstellungen (General = Allgemein, Account = Konto, Storage = Speicher, Network = Netzwerk), Help improve the sim = Simulator helfen, My list = Meine Liste, What's wrong? = Woran liegt's?, PLAY = SPIELEN, Restart = Neu starten, Sign in with Discord = Mit Discord anmelden, Join the rewards = Bei den Belohnungen mitmachen, HUD on Garena + capture = HUD auf Garena + Mitschnitt, Clean up = Aufräumen.
- "Restart" in the menu of versions 1.2.63 to 1.2.71 opened an old launcher window instead of the client. Nothing is lost: close that window and start the client again. Fixed in 1.2.72.

## Captures, HUD, Hub
- Overlays and captures need the mod "HUD on Garena + capture" (Mods page). On since 1.2.5 by default, can be turned off. In 1.2.3 it was off by default: "No captures yet" even with Hub connected.
- Status "Capture: off": the capture switch is off (Settings/Mods), or the game was not started by the client.
- 1.2.3 could redirect the game without a running relay → Garena login fails. Fix: open the client, PLAY, wait, close the client normally (removes the redirect). Update.
- Hub account: Profile → Sign in with Discord (before version 1.2.72 the button was called "Connect Hub account"; login on fly-high-hub.pages.dev, confirm the code). Upload of the account capture after each login when the switch is on.
- Status in Discord ("Show in Discord what I play"): Settings → Account, card "Discord", from version 1.2.72 one switch, off at first. Older versions need an application ID of your own there.
- Discord bot: /link in the Fly High Hub Discord lets the bot read your account and your last "What's wrong?" report.

## Help improve the sim / My list
- "Help improve the sim" page: list of tests the simulator needs (per game server). Matches of the tests earn points and Discord roles (Sim Helper … Sim Legend) when "Join the rewards" is on and a Hub account is connected. Points count for the Discord account logged in to the client, whatever Garena account plays.
- Older users must open "Help improve the sim" once before practice/friend matches are sent.
- "My list" (since 1.2.27, off by default, ban-risk notice opt-in): the client plays the ticked tests itself. Needs: game language English, LDPlayer resolution 16:9 (e.g. 1600x900 or 1920x1080), the image recognition package (~90 MB, downloads on first use), ADB connected.
- A test called "... from the bench" or "Court, then bench" is a BENCH test. The words in its title are not a problem with the user's lineup. It counts only with the user's own card; a friend's card never counts, so such a test from a friend's team cannot be done: tell the user to remove it with the X and tick a test with an own card. Say this first if such a test is in My list and nothing plays.
- My list plays only friend matches: you need a friend in the game; the client scans friends once and picks a matching friend per test.
- Friend tests ("these tests come from the friend's team", "Against <friend>"): the test card is in the FRIEND's team, not the user's. The client can only rearrange the user's own lineups, never the friend's; if that card sits on the friend's bench, only the friend can put it on the field. Points: a friend's card earns points only if it stood on the COURT in a friend match. Bench tests ("From the bench", "Court, then bench") give points only with the user's own card, because nobody can control the friend's substitutions; the friend's card still counts for the list. For points on a bench test: tick the test with the user's own card (own bench cards are put on the field automatically from 1.2.31).
- If My list shows Start active and Stop greyed out, My list is not running at the moment: press Start and read the status line if it stops.
- A test needs its card in one of your lineups. If that card sits on the BENCH of the lineup the test uses, versions before 1.2.31 cannot use it: Start does nothing or skips the test. From 1.2.31 the client puts bench cards on the field itself for the test and puts them back after. Workaround on old versions: in the game, put the card on the field in that lineup (or remove it from that lineup), then restart the client. Removing the test group with the X in My list removes the whole group, not only one card.
- Two emulators open with two accounts while "My list" runs: up to client 1.2.63 the bot could read the other account's lineup and put back the wrong one. Fixed since 1.2.64: update the client, or close the second emulator while the list runs.
- The bot never changes a lineup that another mode uses: Peak Challenge, Contest, Specialty Trial, Club Contest, Triple Clash, High School Trials, from 1.2.63 also the Peak Challenge defence. "every line-up is used by a guarded mode" means that all four lineups are taken: then it only plays tests that a friend's team shows. To free one: in the game open one of these modes and choose a lineup there that another mode uses anyway, then restart the game with PLAY and log in.
- Since 1.2.34 the My list start display always shows what it is doing or why it stopped, and one impossible test no longer blocks the others.
- Tests already confirmed by others or finished runs disappear from the list by themselves.

## Other pages (short)
- Team Coach: suggests better CC/Peak teams from your account capture; can rebuild the team in the game only if you allow it (opt-in, ban-risk notice).
- Peak win chance HUD: shows chances against the 4 Peak opponents in the lobby (needs capture on). 1.2.1 always showed 50 % (bug, fixed).
- Reminders, Pull planner, Team Builder, Clips, Dailies (opt-in, ban risk), My look on Garena (opt-in, ban risk).
- Private server (Global + JP test server, every account can try every character, real-money purchases blocked): choose it in the server field next to PLAY.`;

// ---------- Versionen ----------
export function verParts(v) {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(String(v || ""));
  return m ? [+m[1], +m[2], +m[3]] : null;
}
export function verCmp(a, b) {
  const x = verParts(a), y = verParts(b);
  if (!x || !y) return null;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return 0;
}
const older = (v, than) => verCmp(v, than) === -1;

// 31.12.2026: 1.2.78 bis 1.2.81 gehen beim Start sofort wieder zu. Dort hilft kein Bericht aus dem Client, also feste Antwort,
// auch für Leute ohne /link. Ab dem ersten Bericht aus einer neueren Fassung antwortet wieder die KI.
const START_FIXED = "1.2.82";
export function startCrash(question, version) {
  const q = String(question || "");
  if (version && verCmp(version, START_FIXED) >= 0) return "";
  const opens = /(?<![\wäöü])(?:(?:doesn'?t|does not|don'?t|won'?t|will not|can'?t|cannot|isn'?t|not|never|no longer) (?:even )?(?:open|start|launch|load)(?:s|ing)?\b|(?:clos|crash|quit|stopp?|shut)\w*\b.{0,40}\b(?:open|start|launch)|(?:open|start|launch)\w*\b.{0,40}\b(?:clos|crash|quit|stop|shut|disappear)|(?:keeps?|is) (?:closing|crashing)|(?:closes|crashes|shuts)(?: itself| down)*(?: (?:immediately|instantly|directly|right away|after)| down\b)|instantly closes|nothing happens\b.{0,30}\b(?:open|start|launch)|client\b.{0,30}\bcrash|client\b.{0,30}\b(?:it|window)(?: is|'?s| was) gone|(?:startet|öffnet|geht|läuft).{0,30}\bnicht|nicht (?:mehr )?(?:starten|öffnen|auf\b)|(?:stürzt|bricht).{0,40}\bab\b|crasht|schlie(?:ß|ss)t sich|verschwindet|geht (?:[^.?!]{0,40} )?(?:wieder )?zu\b)/i;
  const other = /\b(?:game|spiel|ldplayer|bluestacks|emulator|overlay|hud|captures?|mitschnitte?|app|phone|handy|my list|tests?|coach|teams?|match(?:es)?|play|videos?|page|seite|login|log in)\b/i;
  if (!opens.test(q) || other.test(q.replace(/fly high hub|haikyu\S*/gi, ""))) return "";
  return "HFH Client 1.2.78 to 1.2.81 close right at the start. This is a bug in those versions, not your PC. They cannot update themselves, so please download the client once more: https://fly-high-hub.pages.dev/client/download/ . Extract the new zip into a new folder and start it from there. If a newer version closes too, right-click the zip, open Properties, tick Unblock, extract everything again and write which version you have.";
}


// ---------- Datenschutz: alles, was nach Namen/IDs aussieht, raus ----------
const PRIVATE_IP = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/;
// So schreibt der Client seine Instanz in die Diagnose. Nur der Name geht weg: ohne adb/adbDebug rät die Hilfe zum Falschen
const INSTANCE = /^(\s*(?:LDPlayer |BlueStacks )?Instance ).*?( #\d+ [\w.:-]+(?: (?:running|adb|adbDebug|root)=\w+)+).*$/gm;
// kind: "log" = Bericht und Logs, "question" = was der Nutzer tippt (Sätze wie "Instance does not start" bleiben ganz),
// "answer" = Antwort der KI: sie kennt nur den gesäuberten Bericht, "Account: Profile öffnen" ist dort kein Name
export function scrubText(t, kind = "log") {
  let s = String(t)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ")
    .replace(/\b(Bearer|Bot|token|secret|key|authorization)([\s:="']+)[\w.\-+/=]{16,}/gi, "$1$2[secret]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .replace(/([A-Za-z]:\\(?:Users|Benutzer|Documents and Settings)\\)[^\\/\s"']+/gi, "$1<user>")
    .replace(/(\/(?:home|Users)\/)[^/\s"']+/g, "$1<user>")
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, ip => (PRIVATE_IP.test(ip) ? ip : "[ip]"))
    .replace(/\b[A-Za-z0-9_\-]{40,}\b/g, "[secret]")
    .replace(/\b\d{8,}\b/g, "[id]");
  if (kind !== "answer") s = s.replace(INSTANCE, "$1<instance>$2");   // auch, wenn jemand seine Diagnose in die Frage kopiert
  if (kind === "log") s = s.replace(/^(\s*(?:(?:LDPlayer|BlueStacks)\s+)?Instance\s*[:=]?\s+)(?!<instance> #|running|stopped|not\b|none\b|-)(\S.*)$/gmi, "$1<instance>");
  if (kind !== "answer") s = s.replace(/\b(instance|account|friend|player|user(?:name)?|nick(?:name)?|Instanz|Konto|Freund|Spieler)(\s*[:=]\s*)(["']?)([^\s,;"'|)\]]{2,40})\3/gi,
    (all, word, sep, q, value) => (/^instance$/i.test(word) && /^(?:127\.0\.0\.1)?:\d{1,5}$/.test(value) ? all : `${word}${sep}<${word}>`));   // "Proxy in the instance: 127.0.0.1:8082"
  return s;
}
const MAX_STR = 20000;
export function scrubReport(r, depth = 0) {
  if (depth > 6) return null;
  if (typeof r === "string") return scrubText(r.slice(0, MAX_STR));
  if (typeof r === "number") return Number.isFinite(r) ? r : null;
  if (typeof r === "boolean" || r === null) return r;
  if (Array.isArray(r)) return r.slice(0, 200).map(x => scrubReport(x, depth + 1));
  if (typeof r === "object") {
    const out = {};
    for (const [k, v] of Object.entries(r).slice(0, 80)) {
      if (/token|secret|password|passwort|cookie|game_?uid|player_?id|discord/i.test(k)) continue;
      out[String(k).slice(0, 40)] = scrubReport(v, depth + 1);
    }
    return out;
  }
  return null;
}

// ---------- feste Regeln ----------
export function isDevBuild(r) {
  const c = (r && r.client) || {};
  const v = c.version || (r && r.version) || "";
  return c.public === false || (verParts(v) !== null && verParts(v)[0] < 1);
}
const lower = v => String(v == null ? "" : v).toLowerCase();
function mylistText(m) {
  if (!m || typeof m !== "object") return "";
  return [m.status, m.stopped, m.ready_reason, ...(Array.isArray(m.left_out) ? m.left_out : []), ...(Array.isArray(m.log) ? m.log.slice(-40) : []),
    ...(Array.isArray(m.items) ? m.items.map(i => i && `${i.test || ""} ${i.state || ""}`) : [])].filter(Boolean).join("\n");
}
const BENCH_TEST = /\b(from|then) (the )?bench\b/i;
const BENCH = /\bbench\b|\bbank\b|auf der bank|sub(stitute)?s? only|not on (the )?field|nicht auf dem feld/i;

// r = gescrubbter Bericht, ctx = {stable} (neueste stable-Version, falls bekannt)
export function checkReport(r, ctx = {}) {
  const out = [];
  const add = (id, title, fix) => out.push({ id, title, fix });
  // Emders eigene Fassung (public:false) oder Bau mit Platzhalter-Version (0.x): keine Versions-Regeln, sonst falscher Update-Rat
  const dev = isDevBuild(r);
  const v = dev ? "" : (r.client && r.client.version) || r.version || "";
  const s = r.status || {}, m = r.mylist || {};
  // "from the bench" / "Court, then bench" sind Namen von Bank-Tests, kein Hinweis auf ein Bank-Problem
  const benchTests = (Array.isArray(m.items) ? m.items : []).filter(i => i && BENCH_TEST.test(String(i.test || "")));
  const q = lower(r.question), ml = mylistText(m).replace(new RegExp(BENCH_TEST.source, "gi"), ""), all = q + "\n" + ml + "\n" + lower(r.diag).slice(-6000);
  const stable = ctx.stable || "";

  if (v && stable && older(v, stable)) {
    add("update", `Client ${v} is older than the newest stable ${stable}`,
      "Start the client, wait a moment, close it and start it again: it updates itself. Settings and My list stay."
      + (older(v, "1.2.83") ? ' If it says "the program folder is still in use", close the client, download it once more from https://fly-high-hub.pages.dev/client/download/ and extract the zip over the old folder.' : ""));
  }
  const items = Array.isArray(m.items) ? m.items : [];
  const friendTest = items.some(i => i && (i.friend || i.via_friend)) || /friend'?s team|from the friend|freundes-?team|vom freund|\bagainst [^\n:]{1,40}:/i.test(ml);
  if (friendTest && (BENCH.test(ml) || items.some(i => i && i.via_friend && i.bench))) {
    add("bench_friend", "The test card sits on the bench in your FRIEND's team (friend test)",
      "The client can only change your own lineups, not your friend's. A bench test gives points only with your own card (the friend's card still counts for the list). For points, take this friend test out and tick a test with your own card.");
  } else if (BENCH.test(ml) || (BENCH.test(q) && /my list|start|test/.test(q))) {
    if (v && older(v, "1.2.31")) {
      add("bench_old", `A test card sits on the bench of the lineup the test uses, and ${v} cannot use bench cards (needs 1.2.31 or newer)`,
        "Update the client (see above). Until then: in the game put that card on the field in that lineup, or take it out of that lineup, then restart the client. Do not remove the whole group with the X.");
    } else {
      add("bench", "A test card sits on the bench of the lineup the test uses",
        "This version puts bench cards on the field itself for the test. If it still stops: put the card on the field in the game yourself, restart the client, press Start again.");
    }
  }
  if (benchTests.length) {
    add("bench_test", "My list has a bench test: it only works with your own card",
      "A bench test counts only with your own card, on the bench while its skill works. A friend's card never counts for it. If the group in My list says the test comes from a friend's team, remove it with the X and tick a test with your own card. Closing the launcher and starting the client again gets the newest build, which drops such tests by itself.");
  }
  // ab 1.2.63 meldet der Client den gewählten Emulator und bei BlueStacks, wie weit der Weg vom Spiel zum PC reicht
  const bs = s.emulator === "bluestacks", w = bs && s.bluestacks && typeof s.bluestacks === "object" ? s.bluestacks : {};
  if (m.enabled !== false && (ml || /my list/.test(q))) {
    if (s.game_lang && !/^en/i.test(String(s.game_lang))) add("game_lang", `Game language is "${s.game_lang}", My list needs English`, "In the game: Settings → Language → English. Then press Start again.");
    const res = /^(\d{3,4})\s*[x×*]\s*(\d{3,4})$/i.exec(String(s.resolution || w.screen || "").trim());
    if (res) {
      const ratio = (+res[1]) / (+res[2]);
      if (Math.abs(ratio - 16 / 9) > 0.02 && Math.abs(ratio - 9 / 16) > 0.02) add("resolution", `${bs ? "BlueStacks" : "LDPlayer"} resolution ${res[1]}x${res[2]} is not 16:9`,
        bs ? "BlueStacks Settings → Display → resolution 1600x900 (or 1920x1080), save, restart BlueStacks." : "LDPlayer Settings → Advanced → Resolution 1600x900 (or 1920x1080), restart the instance.");
    }
    if (/friend/.test(ml) && /not found|no friend|kein freund|nicht gefunden/.test(ml)) add("friend", "My list did not find a friend for the friend match", "My list plays only friend matches: add a friend in the game, open the friend list once so the client can scan it, then Start again.");
  }
  if (bs) {
    // der erste Schritt, der nicht geht, ist die Ursache; was dahinter liegt, weiß der Client dann noch nicht
    const played = s.launcher_state === "running" && s.capture_on !== false && s.garena_hud_on !== false;
    if (s.target && s.target !== "garena") add("bs_server", "BlueStacks works with Garena (official) only", "Choose \"Garena (official)\" in the server field next to PLAY. The test server and Japan need LDPlayer 9 or 14.");
    else if (w.adb_switch === false) add("bs_adb_off", "ADB is switched off in BlueStacks", "Close BlueStacks completely and press PLAY: the client switches ADB on by itself. By hand: BlueStacks Settings (gear) → Advanced → Android Debug Bridge (ADB) → on → Save changes.");
    else if (!s.instance_running) { /* zu: mehr weiß der Client nicht, PLAY öffnet es */ }
    else if (w.adb === false || w.adb !== true && s.adb_ok === false) add("bs_no_answer", "BlueStacks does not answer over ADB", "Close BlueStacks completely, open it again and press PLAY.");
    else if (w.booted === false) add("bs_booting", "BlueStacks is still starting", "Wait until its home screen shows, then press PLAY. The very first start takes some minutes.");
    else if (w.game === false) add("bs_game", "The game is not installed in this BlueStacks instance", "Open the Play Store in BlueStacks, sign in with your Google account, install Haikyu!! FLY HIGH, then press PLAY.");
    else if (w.app === 0) add("bs_app", "The free app \"Fly High Hub\" is missing in BlueStacks", "Press PLAY again: the client downloads the app to this PC (internet needed) and installs it in BlueStacks by itself. If that fails, restart BlueStacks and the PC and press PLAY once more; after that post it in #client-feedback.");
    else if (typeof w.app === "number" && w.app < 21) add("bs_app_old", "The app \"Fly High Hub\" in BlueStacks is too old", "Press PLAY again: the client downloads the new version to this PC (internet needed) and installs it by itself. If that fails, restart BlueStacks and the PC and press PLAY once more; after that post it in #client-feedback.");
    else if (w.vpn_allowed === false) add("bs_vpn", "The app \"Fly High Hub\" in BlueStacks may not use its local VPN yet", "Press PLAY and confirm the VPN question in BlueStacks with OK (only the first time).");
    else if (played && w.vpn_on === false) add("bs_vpn_off", "The connection from BlueStacks to this PC is off", "Press PLAY again. If another VPN app runs in BlueStacks, switch it off: Android allows only one VPN at a time.");
    else if (played && w.to_pc === false) add("bs_way", "The way from BlueStacks to this PC is gone (it ends when BlueStacks restarts)", "Press PLAY again, the client sets it up anew.");
    else if (played && w.vpn_on && w.via === "garena") add("bs_direct", "The game went straight to Garena because the client did not answer at that moment", "Leave the client open, close the game in BlueStacks and press PLAY.");
  } else if (s.instance_running && s.adb_ok === false && s.adb_listed && typeof s.adb_listed === "object" && !Object.keys(s.adb_listed).length) {
    add("adb_server", "The ADB server is not running (ADB lists no device)", "Restart the LDPlayer instance and the client, then press Start again.");
  } else if (s.instance_running && s.adb_ok === false) {
    // ADB debugging ist an (Zeile "adbDebug=1" im diag): nicht zum Einschalten raten, die ADB-Adresse kann nur gerade wechseln
    if (/adbDebug\s*=\s*1/.test(String(r.diag || ""))) add("adb_flaky", "ADB debugging is on, but the ADB check failed at that moment", "LDPlayer can switch its ADB address (emulator-5554 / 127.0.0.1:5555) while running. Restart the LDPlayer instance and the client, then press Start again. If it happens again, press What's wrong? right after it fails.");
    else add("adb", "ADB is not connected to LDPlayer", "LDPlayer Settings → Others → ADB debugging → Open local connection. Restart the instance and the client.");
  }
  if (s.ld_found === false) {
    if (s.emulators && Object.values(s.emulators).some(n => n > 0)) { /* einer ist da */ }
    else if (s.emulators) add("no_emulator", "Neither LDPlayer nor BlueStacks was found", "Install LDPlayer 9 or 14 (ldplayer.net) or BlueStacks 5 (bluestacks.com), start it once, then restart the client.");
    else add("no_ldplayer", "LDPlayer was not found", "Install LDPlayer 9 or 14 (ldplayer.net), start it once, then restart the client. Playing on BlueStacks 5? Update the client: newer versions work with BlueStacks too.");
  }
  if (s.capture_on === false || s.garena_hud_on === false) add("capture_off", "Capture / \"HUD on Garena + capture\" is off", "Mods → turn on \"HUD on Garena + capture\". Then start the game with PLAY. Overlays, Help improve the sim and the account upload need it.");
  if (s.game_running && s.relay_running === false && /garena/.test(lower(s.target))) add("started_outside", "The game runs, but not through the client", `Close the game in ${bs ? "BlueStacks" : "LDPlayer"} and start it with PLAY in the client, so the client can read along.`);
  if (s.hub_connected === false && /point|reward|role|rank|punkt|rolle|belohn|discord|upload|hub/.test(q)) add("no_hub", "No Hub account connected", "Profile → Sign in with Discord (before version 1.2.72: Connect Hub account). Points, roles and the account upload need it.");
  if (s.hub_connected && s.join_rewards === false && /point|reward|role|punkt|rolle|belohn/.test(q)) add("rewards_off", "\"Join the rewards\" is off", "Settings → turn on \"Join the rewards\" so your test matches earn points.");
  if (v && older(v, "1.2.4") && /login|log in|anmeld|connect|verbind/.test(all)) add("old_redirect", `${v} can block the Garena login`, "Open the client, PLAY, wait, close the client normally (this removes the redirect). Then update the client.");
  return out;
}

// kurze Zusammenfassung für Liste/Bot (ohne Logs)
export function summarize(r) {
  const s = r.status || {}, m = r.mylist || {}, c = r.client || {};
  return {
    version: c.version || "", channel: c.channel || "", public: c.public, os: c.os || "", lang: r.lang || "", page: r.page || "",
    status: s, mylist: { enabled: m.enabled, status: m.status || "", stopped: m.stopped || "", ready_ok: m.ready_ok, ready_reason: m.ready_reason || "",
      left_out: Array.isArray(m.left_out) ? m.left_out.slice(0, 10) : [] },
    lineups: Array.isArray(r.lineups) ? r.lineups.slice(0, 8) : [],
  };
}
