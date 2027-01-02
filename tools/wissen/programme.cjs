// HFH Client, Android-App, "Help test the simulator" und der Wochenbericht für Bot und Web-Chat (23.12.2026). Alles wird bei jedem Bau aus den Seiten
// gelesen (client/download, scan/app.js, client/tests, me/reports), damit Fassung, Neuerungen und Regeln nie veralten.
// Vorher kannten Bot und Web-Chat nur das Video zur Fassung 1.0 vom 15.12.2026.
"use strict";
const fs = require("fs"), path = require("path");
module.exports = (ROOT) => {
  const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), json = (f) => JSON.parse(read(f));
  const SIGN = { amp: "&", lt: "<", gt: ">", quot: "\"", "#39": "'", nbsp: " ", ldquo: "\"", rdquo: "\"", rsquo: "'", ndash: "–", mdash: "–", hellip: "…", middot: "·" };
  // Seite als Zeilen: Blöcke werden Zeilen, Auszeichnungen fallen weg
  const plain = (h) => h.replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, " ").replace(/<\/?(p|li|div|ul|ol|br|tr|section|details|summary|main|h\d)\b[^>]*>/g, "\n").replace(/<[^>]+>/g, "")
    .replace(/&([a-z]+|#\d+);/g, (m, k) => SIGN[k] || m).split("\n").map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean);
  // [Überschrift, HTML] je <h2>; alles vor der ersten steht unter ""
  const parts = (f) => { const [top, ...l] = read(f).replace(/<!--[\s\S]*?-->/g, " ").split(/<h2\b[^>]*>/); return [["", top.slice(top.indexOf("<main"))], ...l.map((x) => { const i = x.indexOf("</h2>"); return [plain(x.slice(0, i)).join(" "), x.slice(i + 5)]; })]; };
  const cut = (lines, max) => { const out = []; let n = 0; for (const l of lines) { if (n + l.length + 1 > max) break; out.push(l); n += l.length + 1; } return out; };
  // solo: Wörter, die nur dann nach der Sicherheit des Clients fragen, wenn die Frage sonst nichts nennt ("ist das verboten", nicht "how many subs are allowed").
  // weak: Wörter, die für sich allein nicht nach Client, App oder Tests fragen ("latest changes", "simulator update"). Trifft eine Frage nur solche, bleibt der Eintrag weg
  const weak = "simulator sim download free cost current newest latest version new update updates changed changes changelog release notes features kostenlos kosten herunterladen neueste aktuelle neu neues neuerungen änderungen geändert funktionen was ist rule rules regel regeln", solo = "terms service allowed erlaubt verboten risk risiko";
  // Der Wochenbericht nennt Tierlisten, Teams und Banner, ist aber nur gemeint, wenn die Frage nach einer Änderung oder nach neuen Dingen klingt ("SP tickets" und "team builder" nicht)
  const common = "meta tier list lists best teams banners up down this woche last letzte diese";
  // Sätze über den Test-Server fallen weg, wo auch immer sie auf den Seiten stehen (auch in künftigen Neuerungen): Der Bot erzählt nichts darüber
  const quiet = (l) => l.split(/(?<=[.!?])\s+/).filter((x) => !/\b(test|private)[ -]server/i.test(x)).join(" ");
  const out = [], add = (title, keys, lines, kind = "program", max = 5000) => out.push({ kind, title, max, keys: keys.toLowerCase(), ...(kind === "program" ? { weak, solo } : { weak: common }), text: cut(lines.map(quiet).filter((x) => /[^\s\d.:-]/.test(x)), max).join("\n") });

  // HFH Client: Kopf der Seite, was er kann, Sicherheit, Einrichten, Neuerungen
  const P = parts("client/download/index.html"), sec = (re) => P.filter(([h]) => re.test(h)), body = (re) => sec(re).flatMap(([, h]) => plain(h));
  const top = P[0][1], one = (re) => plain((top.match(re) || ["", ""])[1]).join(" "), ver = one(/id="ver">([^<]*)</), size = one(/id="size">([^<]*)</), sys = one(/id="meta">([\s\S]*?)<br/);
  if (!ver) throw new Error("client/download/index.html: die Fassung (id=\"ver\") fehlt");
  const feats = [...sec(/what it does/i).map(([, h]) => h).join("").matchAll(/<b>([\s\S]*?)<\/b>\s*<p>([\s\S]*?)<\/p>/g)].map((m) => [plain(m[1]).join(" "), plain(m[2]).join(" ")]).filter(([t]) => t === quiet(t)).map(([t, d]) => `- ${t}: ${d}`);
  const PAGE = "https://fly-high-hub.pages.dev/client/download/", all = body(/^install/i), steps = all.filter((l) => !/^(since version|which game accounts)/i.test(l)), sent = all.filter((l) => /^since version/i.test(l)), acc = all.filter((l) => /^which game accounts/i.test(l));
  add("HFH Client for Windows: current version and features", "hfh client windows pc program launcher tool download free cost current newest latest version overlay hud clips record coach reminders features ldplayer bluestacks emulator programm herunterladen kostenlos kosten neueste aktuelle version funktionen",
    [`Current version: ${ver} (${size}). Download: ${PAGE}`, `Needs: ${sys.replace(/^Version [\d.]+ · [^·]*· /, "")}. Free.`, one(/id="what">([\s\S]*?)<\/p>/).replace(/^In one sentence: /, "The HFH Client is "), ...feats, "Bugs: channel #bug-reports (its pinned guide says what to send). Questions and ideas: channel #client-feedback. Both on the Fly High Hub Discord (https://discord.gg/bn7TNdfJxw)."]);
  add("HFH Client: is it safe for my account, what does it read and send", "hfh client app tool program programm safe safety ban banned risk allowed against rules rule terms service tos legal legit regel regeln verstößt verstoß cheat detect garena account data privacy send sent upload purchases dailies sicher sicherheit sperre gesperrt gebannt bann erlaubt verboten risiko daten datenschutz schickt",
    [...body(/safe for my account/i), ...sent, "It is an unofficial fan tool, not affiliated with the game or Garena."]);
  add("HFH Client: how to install and start it, which PC and which game accounts work", "hfh client install installation set up setup start open unzip zip unblock blocked windows protected smartscreen smart app control antivirus virus iphone ios apple login google mac uninstall remove not working does not start installieren einrichten einrichtung starten öffnen entpacken blockiert virenscanner deinstallieren geht nicht startet nicht",
    [`Download: ${PAGE} (${sys})`, ...steps, ...acc]);
  add(`HFH Client: what is new (version ${ver})`, "hfh client new update updates changed changes changelog release notes latest newest version features neu neues neuerungen änderungen geändert was ist neu",
    [`Newest version: ${ver}. The client updates itself at the start.`, ...sec(/^new in/i).slice(0, 4).flatMap(([h, x]) => [`${h}:`, ...plain(x)])]);

  // Android-App "Fly High Hub": Fassung aus app/update.json, Anleitung aus den Texten der App-Seite (scan/app.js, englisch)
  const A = json("app/update.json"), S = read("scan/app.js"), t = (k) => { const l = [...S.matchAll(new RegExp(`^\\s*${k}: '((?:[^'\\\\]|\\\\.)*)'`, "gm"))]; if (!l.length) throw new Error(`scan/app.js: der Text ${k} fehlt`); return l[0][1].replace(/\\'/g, "'"); };
  add("Android app \"Fly High Hub\": current version, how to set it up, what it does", "android app phone mobile handy smartphone tablet apk iphone ios apple install download current newest latest version overlay vpn read account inventory import updates installieren herunterladen neueste aktuelle konto auslesen einlesen inventar",
    [`Current version: ${A.versionName} (${(A.size / 1e6).toFixed(1)} MB, Android 5 or newer, free, no Google Play). Download: https://fly-high-hub.pages.dev/client/download/#android (open for everyone), help also on the app page (#scan/app, needs Sim Access). There is no iPhone app: on an iPhone use the website, it can be added to the home screen.`,
      `Newest: ${A.en}`, `What it does: ${t("appLead")} ${t("appNoteT")}`, "Set up:", ...["appS1", "appS2", "appS3", "appS4", "appS5", "appS6"].map((k, i) => `${i + 1}. ${t(k)}`),
      `Overlay in the game: ${t("appHud")}`, `- ${t("appHud1")}`, `- ${t("appHud2")}`, `- ${t("appHud3")}`, `- ${t("appHud4")}`, `Nothing arrived? ${t("appF2").replace(/^Nothing arrived\? /, "")}`]);

  // "Help test the simulator": Anleitung und Regeln der Seite, Rollen und Zahl der offenen Tests aus der Liste
  const L = json("client/tests/list.json"), T = parts("client/tests/index.html"), block = (re) => T.filter(([h]) => re.test(h)).flatMap(([, h]) => plain(h));
  add("Help test the simulator with your matches: how it works, points and Discord roles", "help improve test testing tests simulator sim captures record recording match matches point points role roles sim helper legend reward rewards tester join contribute how can i earn helfen mithelfen mitmachen verbessern testen mitschnitt aufnahme punkte rolle rollen belohnung verdienen",
    [`Page with all open tests: https://fly-high-hub.pages.dev/client/tests/ . ${plain(T[0][1]).find((x) => /unproven|proven/i.test(x)) || ""}`, ...block(/how it works/i).map((x) => `- ${x}`), "Rules:", ...block(/^rules/i).map((x) => `- ${x}`),
      `Roles: ${L.tiers.map((x) => `${x.name} from ${x.pts} points`).join(", ")}.`]);

  // Wochenbericht: was sich bei Tierlisten, Bestteams, Bannern und im Hub geändert hat (jeden Montag neu)
  const R = json("me/reports/index.json").list[0], W = json(`me/reports/${R.file}`), en = (x) => String(x.en).replace(/\*\*/g, "");
  add(`Weekly meta report of ${W.date}: what changed in the tier lists, best teams, banners and the Hub`, "weekly meta report what changed change changes new news this week last week lately recently tier list lists movement moved up down rise fall best teams banners woche wochenbericht bericht geändert verändert änderung neu neues letzte diese aufgestiegen abgestiegen",
    [`Changes from ${W.since} to ${W.date} (page #me/meta, new every Monday). ${en(W.tldr)}`, ...W.sections.flatMap((s) => [`${en(s.title)}:`, ...s.items.map((x) => `- ${en(x).replace(/ {2,}/g, " ")}`)])], "report", 6000);
  return { chunks: out };
};
