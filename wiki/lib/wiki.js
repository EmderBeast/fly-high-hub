/* Balance changes of the Japanese update of 26.11.2026 to cards, memories and bonds that existed before (from the JP game
   tables before/after the update; Global 1.1.9 still has the old values unless noted). The values elsewhere in the wiki stay
   on the Global state; these rows are shown as a note in the article. Row: [slot, German, English]. spec = specialties added. */
window.HFH_JPCHG = {
  date: "2026-11-26",
  chars: {
    5304: { spec: ["Power"], rows: [
      ["", "Zusätzliche Spezialität: Kraftangriff (vorher nur Annahme).", "Additional specialty: Power (before: Receive only)."]] },
    5902: { spec: ["Power"], rows: [
      ["", "Zusätzliche Spezialität: Kraftangriff (vorher Schnellangriff, Aufschlag, Zuspiel).", "Additional specialty: Power (before: Quick, Serve, Set)."],
      ["S2", "Der Kraft-Bonus des Aufschlags (+60/80/100 %) hängt jetzt am Aufschlag-Wert; in den Daten hing er am Annahme-Wert.", "The serve's power bonus (+60/80/100%) now scales with the Serve stat; in the data it scaled with Receive."],
      ["Training", "Vier Trainingsstufen geben +280 statt +250 auf einen Grundwert.", "Four training steps give +280 instead of +250 to a base stat."]] },
    5204: { rows: [
      ["S3", "Kraftangriff außerhalb des Teammoralschubs: +20/25/30 % → +50/55/60 %.", "Power Attack outside Team Morale Awakening: +20/25/30% → +50/55/60%."],
      ["S3", "Ein [Assist]-Stapel schon je 8 statt je 10 gewonnener Teammoral.", "One [Assist] stack per 8 instead of per 10 Team Morale gained."],
      ["S3", "Kraft des Power-Schmetterns je [Assist]-Stapel: +2 % → +3,5 % des Kraftangriff-Werts.", "Power Spike power per [Assist] stack: +2% → +3.5% of Power Attack."],
      ["S4", "Power-Schmettern mit 260/275/290/305/320 % → 300/315/330/345/360 % des Kraftangriff-Werts.", "Power Spike with 260/275/290/305/320% → 300/315/330/345/360% of Power Attack."],
      ["Bond", "Bond mit Shirabu (Feuriger Strand): Der Bond-Schmetterball ist jetzt immer kritisch.", "Bond with Shirabu (Blazing Beach): the bond spike is now always Critical."]] },
    5205: { rows: [
      ["S1", "Ein Stapel schon je 8 statt je 10 gewonnener Teammoral; Stapel-Obergrenze 99 → 120.", "One stack per 8 instead of per 10 Team Morale gained; stack limit 99 → 120."],
      ["S2", "Abklingzeit in den Daten 8 → 6 Netzüberquerungen (der Text nannte schon 6).", "Cooldown in the data 8 → 6 net crossings (the text already said 6)."],
      ["S3", "Stärke für alle bei [FOCUSED SET] im Teammoralschub: +150 % → +225 %.", "Strength for all on [FOCUSED SET] during Awakening: +150% → +225%."],
      ["S3", "Stärke für alle außerhalb des Teammoralschubs: +5/7/10 % → +15/20/25 %.", "Strength for all outside Awakening: +5/7/10% → +15/20/25%."],
      ["S3", "Zusatz-Stärke nach 600 Teammoral: +25 % → +40 %; nach 1200 Teammoral: +40 % → +55 %.", "Extra Strength after 600 Team Morale: +25% → +40%; after 1200: +40% → +55%."],
      ["S4", "Nächstes Power-Schmettern im Teammoralschub: +150 % → +225 % des Kraftangriff-Werts.", "Next Power Spike during Awakening: +150% → +225% of Power Attack."]] },
    5201: { rows: [
      ["S3", "Kraftangriff je [United We Stand]-Stapel: +1 % → +1,5 % (Obergrenze 70 % → 84 %).", "Power Attack per [United We Stand] stack: +1% → +1.5% (cap 70% → 84%)."],
      ["S3", "Schmetterkraft je Stapel: +1,5 % → +2,25 % des Kraftangriff-Werts (Obergrenze 120 % → 180 %).", "Spike power per stack: +1.5% → +2.25% of Power Attack (cap 120% → 180%)."],
      ["S4", "Power-Schmettern mit 260/280/300/320/340 % → 280/300/320/340/360 % des Kraftangriff-Werts.", "Power Spike with 260/280/300/320/340% → 280/300/320/340/360% of Power Attack."]] },
    1139: { rows: [["S3", "Wahrnehmung +10 % geht jetzt an alle eigenen Spieler auf dem Feld; in den Daten bekam sie nur Kageyama selbst.", "Awareness +10% now goes to all your players on the court; in the data only Kageyama got it."]] },
    1404: { rows: [["S2", "Der Annahme-Bonus (+20/30 %) hängt jetzt am Annahme-Wert; in den Daten hing er am Zuspiel-Wert.", "The Receive bonus (+20/30%) now scales with Receive; in the data it scaled with Set."]] },
    2205: { rows: [["S1", "Stufe 1: Der Bonus geht jetzt an Block wie im Text; in den Daten ging er an Schnellangriff.", "Level 1: the bonus now goes to Block as in the text; in the data it went to Quick Attack."]] },
    3205: { rows: [["S2", "Stufe 1: Der Bonus geht jetzt an Block wie im Text; in den Daten ging er an Schnellangriff.", "Level 1: the bonus now goes to Block as in the text; in the data it went to Quick Attack."]] },
    2715: { rows: [["S3", "„Annahme +10/12/14 %“ geht jetzt an Annahme wie im Text; in den Daten ging es an Rettung.", "“Receive +10/12/14%” now goes to Receive as in the text; in the data it went to Save."]] },
    5005: { rows: [["S2", "Das garantierte PERFECT ab 5 [Gritty Spirit] gilt jetzt auch bei der Aufschlag-Annahme.", "The guaranteed PERFECT from 5 [Gritty Spirit] now also applies to serve receives."]] },
    6102: { rows: [
      ["S3", "Am Rundenende mit weniger als 5 [Effort]-Stapeln werden die Stapel jetzt ebenfalls verbraucht.", "At round end with fewer than 5 [Effort] stacks, the stacks are now consumed as well."],
      ["Training", "Vier Trainingsstufen geben +280 statt +250 auf einen Grundwert.", "Four training steps give +280 instead of +250 to a base stat."]] },
    5305: { rows: [["R2", "Obergrenze des Schmetter-Bonus in den Daten 100000 % → 1000 % (wie im Text).", "Cap of the spike bonus in the data 100000% → 1000% (as in the text)."]] },
    5103: { rows: [["Training", "Vier Trainingsstufen geben +280 statt +250 auf einen Grundwert.", "Four training steps give +280 instead of +250 to a base stat."]] },
    5602: { rows: [["Training", "Vier Trainingsstufen geben +280 statt +250 auf einen Grundwert.", "Four training steps give +280 instead of +250 to a base stat."]] }
  },
  mems: {
    226102: [["", "Angezeigte Aufschlag-Kraft bei Kritisch: 80/110/140/170/200 % → 90/105/120/135/150 %. Die Wirkung war schon vorher so, nur der Text war falsch.", "Displayed serve power on Critical: 80/110/140/170/200% → 90/105/120/135/150%. The effect already was like this, only the text was wrong."]],
    240003: [["", "„Abwehrtechnik +3,6 bis 7,2 %“ geht jetzt an Abwehrtechnik wie im Text; in den Daten ging es an Reflex.", "“Defense Technique +3.6 to 7.2%” now goes to Defense Technique as in the text; in the data it went to Reflex."]]
  },
  bonds: {
    1242: [["", "Der Bond-Schmetterball von Ushijima (Feuriger Strand) ist jetzt immer kritisch.", "Ushijima (Blazing Beach)'s bond spike is now always Critical."]],
    1104: [["", "Ushijima bekommt für diesen Schmetterball Stärke +10 % wie im Text; in den Daten war es Wahrnehmung.", "Ushijima gets Strength +10% for this spike as in the text; in the data it was Awareness."]],
    1225: [["", "Der Bonus geht jetzt an Kraftangriff und Annahme wie im Text; in den Daten nur an Kraftangriff.", "The bonus now goes to Power Attack and Receive as in the text; in the data only to Power Attack."]],
    1263: [["", "Die Abklingzeit von Hinatas (Jazz) EVOLVED QUICK ATTACK sinkt nur noch um 3 statt um 6 Netzüberquerungen (in Global schon so).", "The cooldown of Hinata (Jazz)'s EVOLVED QUICK ATTACK is reduced by 3 instead of 6 net crossings (already so in Global)."]],
    1213: [["", "Der Zusatz „[Wintersport]-Spieler +20 % Grundwerte“ gilt jetzt auch für Aran Ojiro und Sugawara (Wintersport).", "The extra “[Winter Sports] players +20% Basic Stats” now also applies to Aran Ojiro and Sugawara (Winter Sports)."]]
  }
};
/* values as in Japan since the update (the article's Global / Japan switch); same layout as params in hfh-data.js */
window.HFH_JPCHG.params = {
  chars: {
    5201: { S3: ["1/2/3", "1.5", "84", "2", "2.25", "180", "2", "30/50/70", "3", "20"], S4: ["1/2/3/4/5", "280/300/320/340/360", "0.75", "30", "2"] },
    5204: { S3: ["1/2/3", "50/55/60", "50", "8", "1", "3.5", "120"], S4: ["1/2/3/4/5", "300/315/330/345/360"] },
    5205: { S1: ["1/2/3", "8", "0.5", "40/50/60", "10", "200", "3", "15"], S3: ["1/2/3", "110", "225", "2", "15/20/25", "600", "40", "1200", "55"], S4: ["1/2/3/4/5", "250/265/280/295/310", "225", "4"] }
  },
  mems: { 226102: { "": ["12/15/18/21/24", "90/105/120/135/150"] } },
  bonds: { 1263: { "": ["3", "1", "700/900/1100/1300/1500", "4", "8"] } }
};
/* HFH Wiki – Wiki-Teil: Startseite, Kategorien (Schulen, Bonds, Banner) und eigene Artikelseiten
   pro Spieler, Memory, Coach, Schule und Bond. Adressen: #player-ID, #memory-ID, #coach-ID,
   #school-name, #bond-ID, #collection-ID. Daten und Hilfsfunktionen kommen aus lib/builder.js (window.HFHB._). */
(function () {
  "use strict";
  const B = window.HFHB;
  if (!B || !B._) return;
  /* JP balance changes (window.HFH_JPCHG above): a note section for the article, the specialties added in Japan and a
     Global / Japan switch that puts the Japanese values into the skill texts of that article */
  const JPC = window.HFH_JPCHG || { chars: {}, mems: {}, bonds: {} };
  const JPP = JPC.params || { chars: {}, mems: {}, bonds: {} };
  let jpReg = false; try { jpReg = localStorage.getItem("hfhwiki:reg") === "jp"; } catch (e) {}
  const jpL = () => ((typeof S !== "undefined" && S.lang) || "de") === "de" ? 0 : 1;
  const jpDate = () => { const p = String(JPC.date || "").split("-"); return p.length === 3 ? p[2] + "." + p[1] + "." + p[0] : ""; };
  const jpTitle = () => "🇯🇵 " + (jpL() ? "Changes in Japan (" + jpDate() + ")" : "Änderungen in Japan (" + jpDate() + ")");
  const jpP = (kind, id, slot, params) => (jpReg && JPP[kind] && JPP[kind][id] && JPP[kind][id][slot]) || params;
  const jpSwitch = (kind, id) => !(JPP[kind] && JPP[kind][id]) ? "" : `<div class="skh" style="margin-bottom:8px"><span style="font-weight:700">${jpL() ? "Values on this page" : "Werte auf dieser Seite"}</span><span class="lvls">
      <button type="button" class="${jpReg ? "" : "on"}" data-wreg="gl">🌍 Global</button><button type="button" class="${jpReg ? "on" : ""}" data-wreg="jp">🇯🇵 Japan</button></span></div>`;
  const jpSec = (rows, kind, id) => !rows || !rows.length ? "" : `${jpSwitch(kind, id)}<table class="wk-tbl">${rows.map((r) => `<tr>${rows.some((x) => x[0]) ? `<td class="nw"><b>${r[0] || ""}</b></td>` : ""}<td>${r[1 + jpL()]}</td></tr>`).join("")}</table>
    <p class="hint" style="margin-top:6px">${jpL() ? "From the Japanese game files. Global does not have this change yet unless noted." : "Aus den japanischen Spieldateien. Global hat diese Änderung noch nicht, außer wo es dabeisteht."} ${
      JPP[kind] && JPP[kind][id] ? (jpReg ? (jpL() ? "The skill texts below show the values of Japan." : "Die Skilltexte unten zeigen gerade die Werte von Japan.") : (jpL() ? "The skill texts below show the Global values; switch above to see Japan." : "Die Skilltexte unten zeigen die Global-Werte; oben auf Japan umschalten."))
        : (jpL() ? "The texts on this page are unchanged." : "Die Texte auf dieser Seite sind dadurch nicht anders.")}</p>`;
  const { H, D, L, LOC, nf, esc, u, gt, cName, nameParts, fill, maxLv, img, ui, orb, posIc, specIc, headCard, posN, stN, specN, charBy, CHARS, MEMS, radar, paText, POS, RAR } = B._;
  const $ = (s, r) => (r || document).querySelector(s);

  /* ---------------------------------------------------------------- Texte */
  const W = {
    de: {
      wiki: "Wiki", home: "Startseite", players: "Spieler", memories: "Memories", coaches: "Coaches", schools: "Schulen", bonds: "Bonds", banners: "Banner",
      welcome: "Willkommen im Fly High Hub", intro: "Das inoffizielle Nachschlagewerk zu HAIKYU!! FLY HIGH – Spieler, Skills, Memories, Coaches, Schulen, Bonds und Banner, direkt aus den Spieldaten.",
      searchHint: "Durchsuchen", articles: (n) => `${nf(n)} Artikel`, cats: "Kategorien", latest: "Neueste Spieler", recentBan: "Letzte Banner", allBan: "Alle Banner",
      featured: "Spieler des Tages", readMore: "Zum Artikel", random: "Zufälliger Artikel", tools: "Werkzeuge", toolsTxt: "Team Builder, Tier List, Diamanten- und Gacha-Rechner sowie Exercising-Hilfen.",
      contents: "Inhalt", rarity: "Seltenheit", position: "Position", school: "Schule", specialty: "Spezialität", variant: "Version", id: "ID", firstBan: "Erstes Banner",
      skills: "Skills", res: "Resonanz", depBonds: "Einsatz-Bonds", collBonds: "Sammlungs-Bonds", stats: "Werte", banHist: "Banner-Historie", versions: "Andere Versionen", mates: "Spieler dieser Schule",
      level: "Level", total: "Gesamt", none: "Keine Einträge.", effect: "Wirkung", effectTiers: "Wirkung nach Stufe", tier: "Stufe", fits: "Passende Spieler", otherMem: (p) => `Weitere Memories für ${p}`,
      effectRar: "Wirkung nach Seltenheit", coachRar: ["Selten", "Episch", "Legendär"], schoolBonus: "Schul-Bonus", noBonus: "Diese Schule hat keinen Schul-Bonus.", coach: "Coach", members: "Mitglieder",
      type: "Typ", dep: "Einsatz-Bond", coll: "Sammlungs-Bond", maxLv: "Höchststufe", perLevel: "Bonus je Sammlungsstufe", stat: "Wert", bonus: "Bonus", from: "Start", to: "Ende", title: "Titel",
      allYears: "Alle Jahre", running: "läuft", search: "Suchen …", count: (n) => `${n} Spieler`, byPos: "Spieler nach Position", notFound: "Diesen Artikel gibt es nicht.", back: "Zur Startseite",
      schoolsIntro: "Alle Schulen aus dem Spiel mit Schul-Bonus, Coach und Spielern.", bondsIntro: "Einsatz-Bonds wirken, wenn alle Mitglieder im Team sind. Sammlungs-Bonds erhöhen Werte, sobald du die Spieler besitzt.",
      bannersIntro: "Alle bekannten SP- und UR-Banner aus den Spieldateien, neueste zuerst.", inTeam: "Im Team Builder öffnen", cd: (n) => `Abklingzeit: ${n} Netzüberquerungen`,
      leadP: (n, r, p, s, sp) => `<b>${n}</b> ist ein ${r}-${p} von ${s}${sp ? ` mit der Spezialität ${sp}` : ""}.`,
      leadM: (n, r, p) => `<b>${n}</b> ist eine ${r}-Memory${p ? ` für ${p}` : ""}.`,
      leadC: (n, s) => `<b>${n}</b> ist der Coach von ${s}.`,
      leadS: (n, k) => `<b>${n}</b> ist eine Schule in HAIKYU!! FLY HIGH mit ${k} spielbaren Spielern.`,
      leadB: (n, who) => `<b>${n}</b> ist ein Einsatz-Bond zwischen ${who}.`,
      leadCo: (n, who) => `<b>${n}</b> ist ein Sammlungs-Bond mit ${who}.`,
      rel: "Release-Plan", relIntro: "Wann welcher Charakter auf dem globalen und dem japanischen Server erscheint – aus den Spieldateien beider Versionen. Japan ist Global etwa ein halbes Jahr voraus; fehlt ein globales Datum, ist es daraus geschätzt.",
      cmp: "Vergleich", gl: "Global", jp: "Japan", est: "Schätzung", lag: "Abstand", days: (n) => `${n} Tage`, soon: "Demnächst auf Global", noDate: "noch offen", future: "kommt", relDate: (r) => `Release ${r}`,
      relNote: (d, l) => `Stand der Spieldateien: ${d}. Schätzung = japanisches Datum + ${l} Tage (aktueller Abstand). Daten in Japan nach japanischer Zeit.`, onlyNew: "Nur kommende", region: "Server",
      codes: "Codes", codesIntro: "Geschenkcodes für die globale Version. Ein Code gilt einmal pro Account – hak ab, was du schon eingelöst hast (wird in diesem Browser gemerkt).",
      cNew: "Aktuelle Codes", cOld: "Ältere Codes – wahrscheinlich abgelaufen, einfach ausprobieren", cExp: "Abgelaufen", copy: "Kopieren", copied: "Kopiert ✓", redeemed: "Eingelöst", hideDone: "Eingelöste ausblenden", cOpen: (a, b) => `${a} von ${b} noch offen`,
      cHow: "So löst du einen Code ein", cSteps: ["Tutorial im Spiel abschließen.", "Oben links auf das Zahnrad (Einstellungen) tippen.", "Unten auf den gelben Knopf „Geschenkcode“ tippen.", "Code einfügen und bestätigen.", "Die Belohnung liegt danach in deinem Postfach im Spiel."],
      cNote: (d) => `Stand der Liste: ${d}. Codes können jederzeit ablaufen; ob ein Code noch geht, siehst du erst beim Einlösen. Groß- und Kleinschreibung beachten.`, cSrc: "Quellen", rw: { mem: "Memory-Tickets", sp: "SP-Tickets", ur: "UR-Tickets", dia: "Diamanten", rec: "Rekrutierungstickets", ssr: "SSR-Tickets", rad: "Glanzvolle Tickets", free: "Belohnungen" },
      cc: "Club Contest", ccIntro: "Im Club Contest tritt dein Club jede Woche gegen eine andere Schule an. Die 8 Gegner kommen immer in derselben Reihenfolge – nach Inarizaki geht es wieder mit Karasuno los.",
      ccNow: "Diese Woche", ccNext: "Nächste Woche", ccOrder: "Reihenfolge", ccLine: "Aufstellungen der Gegner", ccStage: (a, b) => a === b ? `Stufe ${a}` : `Stufe ${a}–${b}`, ccTop: "Aufstellung auf Stufe 10", ccLineNote: "So stellt das Spiel die Gegner-Teams im Club Contest auf (Global-Spieldaten). Die Aufstellung hängt von der Schwierigkeitsstufe ab (1–10). Reihenfolge: Zuspieler, Außenangreifer, Mittelblocker, Diagonal, Außenangreifer, Mittelblocker, Libero. Es sind die normalen Karten der Spieler, keine SP- oder Event-Versionen.", ccWeek: "Woche", ccFrom: "ab",
      ccNote: "Die Reihenfolge der Schulen steht so in den Spieldateien (Club-Contest-Stufen) und wurde im Spiel bestätigt (Aoba Johsai → Nekoma). Welche Woche gerade läuft, schickt der Server; hier wird ab der bestätigten Woche weitergezählt, Wechsel jeweils montags.",
      and: "und", catOf: "Kategorie"
    },
    en: {
      wiki: "Wiki", home: "Main page", players: "Players", memories: "Memories", coaches: "Coaches", schools: "Schools", bonds: "Bonds", banners: "Banners",
      welcome: "Welcome to Fly High Hub", intro: "The unofficial reference for HAIKYU!! FLY HIGH – players, skills, memories, coaches, schools, bonds and banners, straight from the game data.",
      searchHint: "Search", articles: (n) => `${nf(n)} articles`, cats: "Categories", latest: "Newest players", recentBan: "Recent banners", allBan: "All banners",
      featured: "Player of the day", readMore: "Read article", random: "Random article", tools: "Tools", toolsTxt: "Team Builder, Tier List, diamond and gacha calculators plus Exercising helpers.",
      contents: "Contents", rarity: "Rarity", position: "Position", school: "School", specialty: "Specialty", variant: "Version", id: "ID", firstBan: "First banner",
      skills: "Skills", res: "Resonance", depBonds: "Deployment bonds", collBonds: "Collection bonds", stats: "Stats", banHist: "Banner history", versions: "Other versions", mates: "Players from this school",
      level: "Level", total: "Total", none: "No entries.", effect: "Effect", effectTiers: "Effect by tier", tier: "Tier", fits: "Matching players", otherMem: (p) => `More memories for ${p}`,
      effectRar: "Effect by rarity", coachRar: ["Rare", "Epic", "Legendary"], schoolBonus: "School bonus", noBonus: "This school has no school bonus.", coach: "Coach", members: "Members",
      type: "Type", dep: "Deployment bond", coll: "Collection bond", maxLv: "Max level", perLevel: "Bonus per collection level", stat: "Stat", bonus: "Bonus", from: "Start", to: "End", title: "Title",
      allYears: "All years", running: "running", search: "Search …", count: (n) => n === 1 ? "1 player" : `${n} players`, byPos: "Players by position", notFound: "This article does not exist.", back: "Back to main page",
      schoolsIntro: "Every school in the game with its school bonus, coach and players.", bondsIntro: "Deployment bonds trigger when all members are in your team. Collection bonds raise stats as soon as you own the players.",
      bannersIntro: "Every known SP and UR banner from the game files, newest first.", inTeam: "Open in Team Builder", cd: (n) => `Cooldown: ${n} net crossings`,
      leadP: (n, r, p, s, sp) => `<b>${n}</b> is a ${r} ${p} from ${s}${sp ? ` with the specialty ${sp}` : ""}.`,
      leadM: (n, r, p) => `<b>${n}</b> is a ${r} memory${p ? ` for ${p}s` : ""}.`,
      leadC: (n, s) => `<b>${n}</b> is the coach of ${s}.`,
      leadS: (n, k) => `<b>${n}</b> is a school in HAIKYU!! FLY HIGH with ${k} playable players.`,
      leadB: (n, who) => `<b>${n}</b> is a deployment bond between ${who}.`,
      leadCo: (n, who) => `<b>${n}</b> is a collection bond with ${who}.`,
      rel: "Release plan", relIntro: "When each character comes out on the Global and the Japanese server – from the game files of both versions. Japan is about half a year ahead of Global; where a Global date is missing it is estimated from that.",
      cmp: "Comparison", gl: "Global", jp: "Japan", est: "estimate", lag: "Gap", days: (n) => `${n} days`, soon: "Coming soon on Global", noDate: "not yet known", future: "upcoming", relDate: (r) => `Release ${r}`,
      relNote: (d, l) => `Game files as of ${d}. Estimate = Japanese date + ${l} days (current gap). Japanese dates are in Japan time.`, onlyNew: "Upcoming only", region: "Server",
      codes: "Codes", codesIntro: "Gift codes for the Global version. A code works once per account – tick what you have already redeemed (remembered in this browser).",
      cNew: "Current codes", cOld: "Older codes – probably expired, just try them", cExp: "Expired", copy: "Copy", copied: "Copied ✓", redeemed: "Redeemed", hideDone: "Hide redeemed", cOpen: (a, b) => `${a} of ${b} still open`,
      cHow: "How to redeem a code", cSteps: ["Finish the in-game tutorial.", "Tap the gear (Settings) in the top left.", "Tap the yellow “Gift Code” button at the bottom.", "Paste the code and confirm.", "The reward is then in your in-game mailbox."],
      cNote: (d) => `List as of ${d}. Codes can expire at any time; you only see whether one still works when you redeem it. Codes are case-sensitive.`, cSrc: "Sources", rw: { mem: "Memory Tickets", sp: "SP Tickets", ur: "UR Tickets", dia: "Diamonds", rec: "Recruit Tickets", ssr: "SSR Tickets", rad: "Radiant Tickets", free: "Rewards" },
      cc: "Club Contest", ccIntro: "In Club Contest your club faces a different school every week. The 8 opponents always come in the same order – after Inarizaki it starts again with Karasuno.",
      ccNow: "This week", ccNext: "Next week", ccOrder: "Order", ccLine: "Opponent lineups", ccStage: (a, b) => a === b ? `Stage ${a}` : `Stages ${a}–${b}`, ccTop: "Lineup on stage 10", ccLineNote: "This is how the game sets up the opponent teams in Club Contest (Global game data). The lineup depends on the difficulty stage (1–10). Order: setter, wing spiker, middle blocker, opposite, wing spiker, middle blocker, libero. These are the players' normal cards, not SP or event versions.", ccWeek: "Week", ccFrom: "from",
      ccNote: "The school order is taken from the game files (Club Contest stages) and was confirmed in game (Aoba Johsai → Nekoma). The current week is sent by the server; here it counts on from the confirmed week, switching every Monday.",
      and: "and", catOf: "Category"
    },
    es: {
      wiki: "Wiki", home: "Portada", players: "Jugadores", memories: "Recuerdos", coaches: "Entrenadores", schools: "Escuelas", bonds: "Vínculos", banners: "Banners",
      welcome: "Bienvenido a Fly High Hub", intro: "La referencia no oficial de HAIKYU!! FLY HIGH: jugadores, habilidades, recuerdos, entrenadores, escuelas, vínculos y banners, directo de los datos del juego.",
      searchHint: "Buscar", articles: (n) => `${nf(n)} artículos`, cats: "Categorías", latest: "Jugadores más nuevos", recentBan: "Banners recientes", allBan: "Todos los banners",
      featured: "Jugador del día", readMore: "Leer artículo", random: "Artículo aleatorio", tools: "Herramientas", toolsTxt: "Creador de equipos, tier list, calculadoras de diamantes y gacha y ayudas de Exercising.",
      contents: "Contenido", rarity: "Rareza", position: "Posición", school: "Escuela", specialty: "Especialidad", variant: "Versión", id: "ID", firstBan: "Primer banner",
      skills: "Habilidades", res: "Resonancia", depBonds: "Vínculos de alineación", collBonds: "Vínculos de colección", stats: "Atributos", banHist: "Historial de banners", versions: "Otras versiones", mates: "Jugadores de esta escuela",
      level: "Nivel", total: "Total", none: "Sin entradas.", effect: "Efecto", effectTiers: "Efecto por grado", tier: "Grado", fits: "Jugadores compatibles", otherMem: (p) => `Más recuerdos para ${p}`,
      effectRar: "Efecto por rareza", coachRar: ["Inusual", "Épico", "Legendario"], schoolBonus: "Bonus de escuela", noBonus: "Esta escuela no tiene bonus de escuela.", coach: "Entrenador", members: "Miembros",
      type: "Tipo", dep: "Vínculo de alineación", coll: "Vínculo de colección", maxLv: "Nivel máximo", perLevel: "Bonus por nivel de colección", stat: "Atributo", bonus: "Bonus", from: "Inicio", to: "Fin", title: "Título",
      allYears: "Todos los años", running: "activo", search: "Buscar …", count: (n) => n === 1 ? "1 jugador" : `${n} jugadores`, byPos: "Jugadores por posición", notFound: "Este artículo no existe.", back: "Volver a la portada",
      schoolsIntro: "Todas las escuelas del juego con su bonus, entrenador y jugadores.", bondsIntro: "Los vínculos de alineación se activan cuando todos los miembros están en tu equipo. Los de colección suben atributos en cuanto tienes a los jugadores.",
      bannersIntro: "Todos los banners SP y UR conocidos de los archivos del juego, los más nuevos primero.", inTeam: "Abrir en el creador de equipos", cd: (n) => `Enfriamiento: ${n} cruces de red`,
      leadP: (n, r, p, s, sp) => `<b>${n}</b> es un ${p} ${r} de ${s}${sp ? ` con la especialidad ${sp}` : ""}.`,
      leadM: (n, r, p) => `<b>${n}</b> es un recuerdo ${r}${p ? ` para ${p}` : ""}.`,
      leadC: (n, s) => `<b>${n}</b> es el entrenador de ${s}.`,
      leadS: (n, k) => `<b>${n}</b> es una escuela de HAIKYU!! FLY HIGH con ${k} jugadores.`,
      leadB: (n, who) => `<b>${n}</b> es un vínculo de alineación entre ${who}.`,
      leadCo: (n, who) => `<b>${n}</b> es un vínculo de colección con ${who}.`,
      rel: "Plan de lanzamientos", relIntro: "Cuándo sale cada personaje en el servidor global y en el japonés, según los archivos de ambas versiones. Japón va medio año por delante; si falta la fecha global, se estima a partir de eso.",
      cmp: "Comparación", gl: "Global", jp: "Japón", est: "estimación", lag: "Diferencia", days: (n) => `${n} días`, soon: "Próximamente en Global", noDate: "sin fecha", future: "próximo", relDate: (r) => `Lanzamiento ${r}`,
      relNote: (d, l) => `Archivos del juego del ${d}. Estimación = fecha japonesa + ${l} días (diferencia actual). Fechas de Japón en hora japonesa.`, onlyNew: "Solo próximos", region: "Servidor",
      codes: "Códigos", codesIntro: "Códigos de regalo para la versión global. Cada código vale una vez por cuenta; marca los que ya canjeaste (se recuerda en este navegador).",
      cNew: "Códigos actuales", cOld: "Códigos antiguos: probablemente caducados, pruébalos", cExp: "Caducados", copy: "Copiar", copied: "Copiado ✓", redeemed: "Canjeado", hideDone: "Ocultar canjeados", cOpen: (a, b) => `${a} de ${b} pendientes`,
      cHow: "Cómo canjear un código", cSteps: ["Termina el tutorial del juego.", "Pulsa el engranaje (Ajustes) arriba a la izquierda.", "Pulsa el botón amarillo «Código de regalo» abajo.", "Pega el código y confirma.", "La recompensa llega a tu buzón del juego."],
      cNote: (d) => `Lista del ${d}. Los códigos pueden caducar en cualquier momento; solo al canjear ves si aún funcionan. Distinguen mayúsculas y minúsculas.`, cSrc: "Fuentes", rw: { mem: "Tickets de recuerdo", sp: "Tickets SP", ur: "Tickets UR", dia: "Diamantes", rec: "Tickets de reclutamiento", ssr: "Tickets SSR", rad: "Tickets radiantes", free: "Recompensas" },
      cc: "Club Contest", ccIntro: "En el Club Contest tu club se enfrenta cada semana a una escuela distinta. Los 8 rivales siguen siempre el mismo orden: tras Inarizaki vuelve Karasuno.",
      ccNow: "Esta semana", ccNext: "Próxima semana", ccOrder: "Orden", ccLine: "Alineaciones rivales", ccStage: (a, b) => a === b ? `Fase ${a}` : `Fases ${a}–${b}`, ccTop: "Alineación en la fase 10", ccLineNote: "Así alinea el juego a los equipos rivales del Club Contest (datos del juego Global). La alineación depende de la fase de dificultad (1–10). Orden: colocador, atacante, central, opuesto, atacante, central, líbero. Son las cartas normales de los jugadores, no versiones SP ni de evento.", ccWeek: "Semana", ccFrom: "desde",
      ccNote: "El orden de las escuelas sale de los archivos del juego (fases del Club Contest) y se confirmó en el juego (Aoba Johsai → Nekoma). La semana actual la envía el servidor; aquí se cuenta desde la semana confirmada, con cambio cada lunes.",
      and: "y", catOf: "Categoría"
    },
    fr: {
      wiki: "Wiki", home: "Accueil", players: "Joueurs", memories: "Souvenirs", coaches: "Entraîneurs", schools: "Écoles", bonds: "Liaisons", banners: "Bannières",
      welcome: "Bienvenue sur Fly High Hub", intro: "La référence non officielle de HAIKYU!! FLY HIGH : joueurs, compétences, souvenirs, entraîneurs, écoles, liaisons et bannières, tirés des données du jeu.",
      searchHint: "Rechercher", articles: (n) => `${nf(n)} articles`, cats: "Catégories", latest: "Nouveaux joueurs", recentBan: "Bannières récentes", allBan: "Toutes les bannières",
      featured: "Joueur du jour", readMore: "Lire l'article", random: "Article au hasard", tools: "Outils", toolsTxt: "Créateur d'équipe, tier list, calculateurs de diamants et de gacha et aides Exercising.",
      contents: "Sommaire", rarity: "Rareté", position: "Poste", school: "École", specialty: "Spécialité", variant: "Version", id: "ID", firstBan: "Première bannière",
      skills: "Compétences", res: "Résonance", depBonds: "Liaisons de composition", collBonds: "Liaisons de collection", stats: "Stats", banHist: "Historique des bannières", versions: "Autres versions", mates: "Joueurs de cette école",
      level: "Niveau", total: "Total", none: "Aucune entrée.", effect: "Effet", effectTiers: "Effet par rang", tier: "Rang", fits: "Joueurs compatibles", otherMem: (p) => `Autres souvenirs pour ${p}`,
      effectRar: "Effet par rareté", coachRar: ["Rare", "Épique", "Légendaire"], schoolBonus: "Bonus d'école", noBonus: "Cette école n'a pas de bonus d'école.", coach: "Entraîneur", members: "Membres",
      type: "Type", dep: "Liaison de composition", coll: "Liaison de collection", maxLv: "Niveau max", perLevel: "Bonus par niveau de collection", stat: "Stat", bonus: "Bonus", from: "Début", to: "Fin", title: "Titre",
      allYears: "Toutes les années", running: "en cours", search: "Rechercher …", count: (n) => n === 1 ? "1 joueur" : `${n} joueurs`, byPos: "Joueurs par poste", notFound: "Cet article n'existe pas.", back: "Retour à l'accueil",
      schoolsIntro: "Toutes les écoles du jeu avec leur bonus, entraîneur et joueurs.", bondsIntro: "Les liaisons de composition s'activent quand tous les membres sont dans ton équipe. Les liaisons de collection augmentent les stats dès que tu possèdes les joueurs.",
      bannersIntro: "Toutes les bannières SP et UR connues des fichiers du jeu, les plus récentes d'abord.", inTeam: "Ouvrir dans le créateur d'équipe", cd: (n) => `Recharge : ${n} passages du filet`,
      leadP: (n, r, p, s, sp) => `<b>${n}</b> est un ${p} ${r} de ${s}${sp ? ` avec la spécialité ${sp}` : ""}.`,
      leadM: (n, r, p) => `<b>${n}</b> est un souvenir ${r}${p ? ` pour ${p}` : ""}.`,
      leadC: (n, s) => `<b>${n}</b> est l'entraîneur de ${s}.`,
      leadS: (n, k) => `<b>${n}</b> est une école de HAIKYU!! FLY HIGH avec ${k} joueurs.`,
      leadB: (n, who) => `<b>${n}</b> est une liaison de composition entre ${who}.`,
      leadCo: (n, who) => `<b>${n}</b> est une liaison de collection avec ${who}.`,
      rel: "Calendrier des sorties", relIntro: "Quand chaque personnage sort sur le serveur global et le serveur japonais, d'après les fichiers des deux versions. Le Japon a environ six mois d'avance ; si la date globale manque, elle est estimée ainsi.",
      cmp: "Comparaison", gl: "Global", jp: "Japon", est: "estimation", lag: "Écart", days: (n) => `${n} jours`, soon: "Bientôt sur Global", noDate: "pas encore connu", future: "à venir", relDate: (r) => `Sortie ${r}`,
      relNote: (d, l) => `Fichiers du jeu du ${d}. Estimation = date japonaise + ${l} jours (écart actuel). Dates japonaises à l'heure du Japon.`, onlyNew: "À venir seulement", region: "Serveur",
      codes: "Codes", codesIntro: "Codes cadeaux pour la version globale. Un code vaut une fois par compte – coche ceux que tu as déjà utilisés (mémorisé dans ce navigateur).",
      cNew: "Codes actuels", cOld: "Anciens codes – sans doute expirés, à essayer", cExp: "Expirés", copy: "Copier", copied: "Copié ✓", redeemed: "Utilisé", hideDone: "Masquer les codes utilisés", cOpen: (a, b) => `${a} sur ${b} encore à utiliser`,
      cHow: "Comment utiliser un code", cSteps: ["Termine le tutoriel du jeu.", "Touche l'engrenage (Paramètres) en haut à gauche.", "Touche le bouton jaune « Code cadeau » en bas.", "Colle le code et valide.", "La récompense arrive dans ta boîte aux lettres du jeu."],
      cNote: (d) => `Liste du ${d}. Les codes peuvent expirer à tout moment ; on ne voit qu'à l'utilisation s'ils marchent encore. Respecte les majuscules.`, cSrc: "Sources", rw: { mem: "Tickets souvenir", sp: "Tickets SP", ur: "Tickets UR", dia: "Diamants", rec: "Tickets de recrutement", ssr: "Tickets SSR", rad: "Tickets radieux", free: "Récompenses" },
      cc: "Club Contest", ccIntro: "Dans le Club Contest, ton club affronte une école différente chaque semaine. Les 8 adversaires reviennent toujours dans le même ordre – après Inarizaki, on recommence avec Karasuno.",
      ccNow: "Cette semaine", ccNext: "Semaine prochaine", ccOrder: "Ordre", ccLine: "Compositions adverses", ccStage: (a, b) => a === b ? `Niveau ${a}` : `Niveaux ${a}–${b}`, ccTop: "Composition au niveau 10", ccLineNote: "Voici comment le jeu compose les équipes adverses du Club Contest (données du jeu Global). La composition dépend du niveau de difficulté (1–10). Ordre : passeur, attaquant, central, pointu, attaquant, central, libéro. Ce sont les cartes normales des joueurs, pas des versions SP ou événement.", ccWeek: "Semaine", ccFrom: "dès le",
      ccNote: "L'ordre des écoles vient des fichiers du jeu (étapes du Club Contest) et a été confirmé en jeu (Aoba Johsai → Nekoma). La semaine en cours est envoyée par le serveur ; ici on compte à partir de la semaine confirmée, changement chaque lundi.",
      and: "et", catOf: "Catégorie"
    },
    pt: {
      wiki: "Wiki", home: "Página inicial", players: "Jogadores", memories: "Memórias", coaches: "Treinadores", schools: "Colégios", bonds: "Vínculos", banners: "Banners",
      welcome: "Bem-vindo ao Fly High Hub", intro: "A referência não oficial de HAIKYU!! FLY HIGH: jogadores, habilidades, memórias, treinadores, colégios, vínculos e banners, direto dos dados do jogo.",
      searchHint: "Buscar", articles: (n) => `${nf(n)} artigos`, cats: "Categorias", latest: "Jogadores mais novos", recentBan: "Banners recentes", allBan: "Todos os banners",
      featured: "Jogador do dia", readMore: "Ler artigo", random: "Artigo aleatório", tools: "Ferramentas", toolsTxt: "Montador de time, tier list, calculadoras de diamantes e gacha e ajudas de Exercising.",
      contents: "Conteúdo", rarity: "Raridade", position: "Posição", school: "Colégio", specialty: "Especialidade", variant: "Versão", id: "ID", firstBan: "Primeiro banner",
      skills: "Habilidades", res: "Ressonância", depBonds: "Vínculos de escalação", collBonds: "Vínculos de coleção", stats: "Atributos", banHist: "Histórico de banners", versions: "Outras versões", mates: "Jogadores deste colégio",
      level: "Nível", total: "Total", none: "Sem entradas.", effect: "Efeito", effectTiers: "Efeito por grau", tier: "Grau", fits: "Jogadores compatíveis", otherMem: (p) => `Mais memórias para ${p}`,
      effectRar: "Efeito por raridade", coachRar: ["Raro", "Épico", "Lendário"], schoolBonus: "Bônus de colégio", noBonus: "Este colégio não tem bônus de colégio.", coach: "Treinador", members: "Membros",
      type: "Tipo", dep: "Vínculo de escalação", coll: "Vínculo de coleção", maxLv: "Nível máximo", perLevel: "Bônus por nível de coleção", stat: "Atributo", bonus: "Bônus", from: "Início", to: "Fim", title: "Título",
      allYears: "Todos os anos", running: "ativo", search: "Buscar …", count: (n) => n === 1 ? "1 jogador" : `${n} jogadores`, byPos: "Jogadores por posição", notFound: "Este artigo não existe.", back: "Voltar à página inicial",
      schoolsIntro: "Todos os colégios do jogo com bônus, treinador e jogadores.", bondsIntro: "Vínculos de escalação ativam quando todos os membros estão no time. Vínculos de coleção aumentam atributos assim que você tem os jogadores.",
      bannersIntro: "Todos os banners SP e UR conhecidos dos arquivos do jogo, os mais novos primeiro.", inTeam: "Abrir no montador de time", cd: (n) => `Recarga: ${n} travessias da rede`,
      leadP: (n, r, p, s, sp) => `<b>${n}</b> é um ${p} ${r} do ${s}${sp ? ` com a especialidade ${sp}` : ""}.`,
      leadM: (n, r, p) => `<b>${n}</b> é uma memória ${r}${p ? ` para ${p}` : ""}.`,
      leadC: (n, s) => `<b>${n}</b> é o treinador do ${s}.`,
      leadS: (n, k) => `<b>${n}</b> é um colégio de HAIKYU!! FLY HIGH com ${k} jogadores.`,
      leadB: (n, who) => `<b>${n}</b> é um vínculo de escalação entre ${who}.`,
      leadCo: (n, who) => `<b>${n}</b> é um vínculo de coleção com ${who}.`,
      rel: "Plano de lançamentos", relIntro: "Quando cada personagem sai no servidor global e no japonês, pelos arquivos das duas versões. O Japão está cerca de meio ano à frente; sem data global, ela é estimada a partir disso.",
      cmp: "Comparação", gl: "Global", jp: "Japão", est: "estimativa", lag: "Diferença", days: (n) => `${n} dias`, soon: "Em breve no Global", noDate: "ainda sem data", future: "em breve", relDate: (r) => `Lançamento ${r}`,
      relNote: (d, l) => `Arquivos do jogo de ${d}. Estimativa = data japonesa + ${l} dias (diferença atual). Datas do Japão no horário do Japão.`, onlyNew: "Só os próximos", region: "Servidor",
      codes: "Códigos", codesIntro: "Códigos de presente para a versão global. Cada código vale uma vez por conta – marque os que você já resgatou (fica salvo neste navegador).",
      cNew: "Códigos atuais", cOld: "Códigos antigos – provavelmente expirados, é só testar", cExp: "Expirados", copy: "Copiar", copied: "Copiado ✓", redeemed: "Resgatado", hideDone: "Ocultar resgatados", cOpen: (a, b) => `${a} de ${b} ainda abertos`,
      cHow: "Como resgatar um código", cSteps: ["Termine o tutorial do jogo.", "Toque na engrenagem (Configurações) no canto superior esquerdo.", "Toque no botão amarelo “Código de presente” embaixo.", "Cole o código e confirme.", "A recompensa vai para a sua caixa de correio no jogo."],
      cNote: (d) => `Lista de ${d}. Códigos podem expirar a qualquer momento; só ao resgatar você vê se ainda funcionam. Diferenciam maiúsculas e minúsculas.`, cSrc: "Fontes", rw: { mem: "Tickets de Memória", sp: "Tickets SP", ur: "Tickets UR", dia: "Diamantes", rec: "Tickets de recrutamento", ssr: "Tickets SSR", rad: "Tickets Radiantes", free: "Recompensas" },
      cc: "Club Contest", ccIntro: "No Club Contest seu clube enfrenta uma escola diferente toda semana. Os 8 adversários vêm sempre na mesma ordem – depois de Inarizaki recomeça com Karasuno.",
      ccNow: "Esta semana", ccNext: "Próxima semana", ccOrder: "Ordem", ccLine: "Escalações adversárias", ccStage: (a, b) => a === b ? `Fase ${a}` : `Fases ${a}–${b}`, ccTop: "Escalação na fase 10", ccLineNote: "É assim que o jogo escala os times adversários do Club Contest (dados do jogo Global). A escalação depende da fase de dificuldade (1–10). Ordem: levantador, ponteiro, central, oposto, ponteiro, central, líbero. São as cartas normais dos jogadores, não versões SP nem de evento.", ccWeek: "Semana", ccFrom: "a partir de",
      ccNote: "A ordem das escolas vem dos arquivos do jogo (fases do Club Contest) e foi confirmada no jogo (Aoba Johsai → Nekoma). A semana atual é enviada pelo servidor; aqui a contagem segue a partir da semana confirmada, mudando toda segunda-feira.",
      and: "e", catOf: "Categoria"
    }
  };
  const w = () => W[L()] || W.en;
  const CODESN = window.HFH_CODES ? window.HFH_CODES.new.length + window.HFH_CODES.old.length : 0;

  /* ---------------------------------------------------------------- Hilfen */
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const SCHOOLS = [...new Set(CHARS.map((c) => c.school))];
  const SCH = {}; SCHOOLS.forEach((s) => { SCH[slug(s)] = s; });
  const sName = (s) => gt(s);
  const a = (h, html, cls) => `<a class="wl${cls ? " " + cls : ""}" href="#${h}">${html}</a>`;
  const pLink = (c) => a("player-" + c.id, esc(cName(c)));
  const sLink = (s) => a("school-" + slug(s), esc(sName(s)));
  const head = (c) => headCard(c, `data-go="player-${c.id}"`);
  const heads = (list) => list.length ? `<div class="heads2 wk-heads">${list.map(head).join("")}</div>` : `<p class="hint2">${w().none}</p>`;
  const list = (arr) => { const t = w(); return arr.length < 2 ? arr.join("") : arr.slice(0, -1).join(", ") + " " + t.and + " " + arr[arr.length - 1]; };
  const bondN = (b) => esc(gt(b.name));
  const collN = (b) => esc((b.name && (b.name[L()] || b.name.en)) || String(b.id));
  const COLL = D.collections || [];
  const baseOf = (c) => c.name.replace(/ \([^()]*\)$/, "").toUpperCase();
  const memName = (m) => esc(gt(m.name));
  const fmtD = (d) => d.toLocaleDateString(LOC(), { day: "2-digit", month: "2-digit", year: "numeric" });
  const _T = (s) => { try { return typeof _t === "function" ? _t(s) : s; } catch (e) { return s; } };
  const _N = (s) => { try { return typeof _n === "function" ? _n(s) : s; } catch (e) { return s; } };

  /* Release-Plan (lib/release.js): Banner Global + Japan, erstes Banner je Charakter, Schätzung für Global */
  const REL = window.HFH_REL || null;
  const dOf = (s) => new Date(s.length <= 10 ? s + "T12:00" : s);
  const addDays = (s, n) => { const d = new Date(s + "T12:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const daysBetween = (a, b) => Math.round((dOf(b) - dOf(a)) / 864e5);
  let LAG = 180;
  if (REL) { const sh = REL.chars.filter((c) => c.gl && c.jp).sort((x, y) => x.jp < y.jp ? -1 : 1).slice(-6).map((c) => daysBetween(c.jp, c.gl)).sort((x, y) => x - y); if (sh.length) LAG = sh[Math.floor(sh.length / 2)]; }
  const RELC = {}; if (REL) REL.chars.forEach((c) => { RELC[c.id] = Object.assign({}, c, { glEst: !c.gl && c.jp ? addDays(c.jp, LAG) : null }); });
  const relName = (c) => { const x = charBy(c.id); if (x) return cName(x); const n = c.n || {}; return n[L()] || n.en || n.ja || String(c.id); };
  const KINDN = { de: { SP: "SP-Banner", UR: "UR-Banner", "UR-Auswahl": "UR-Auswahl", "SP-Auswahl": "SP-Auswahl", "UR-Wunsch": "UR-Wunsch" }, en: { SP: "SP Banner", UR: "UR Banner", "UR-Auswahl": "UR Select", "SP-Auswahl": "SP Select", "UR-Wunsch": "UR Wish" },
    es: { SP: "Banner SP", UR: "Banner UR", "UR-Auswahl": "Selección UR", "SP-Auswahl": "Selección SP", "UR-Wunsch": "Deseo UR" }, fr: { SP: "Bannière SP", UR: "Bannière UR", "UR-Auswahl": "Sélection UR", "SP-Auswahl": "Sélection SP", "UR-Wunsch": "Souhait UR" },
    pt: { SP: "Banner SP", UR: "Banner UR", "UR-Auswahl": "Seleção UR", "SP-Auswahl": "Seleção SP", "UR-Wunsch": "Desejo UR" } };
  const kindN = (k) => (KINDN[L()] || KINDN.en)[k] || k;
  const relBanners = (reg) => REL[reg].map((b) => ({ i: b.id, s: dOf(b.s), e: b.e ? dOf(b.e) : dOf(b.s), type: kindN(b.kind), title: (b.name[L()] || b.name.en || b.name.ja || ""), raw: true,
    ch: b.c.map((id) => ({ id, name: relName({ id, n: (RELC[id] || {}).n }) })) })).sort((x, y) => y.s - x.s);

  // Banner aus #bannerData (Namen → Spieler-IDs) – nur, wenn kein Release-Plan geladen ist
  let BAN = null;
  function banners(reg) {
    if (REL) return relBanners(reg || "gl");
    if (BAN) return BAN;
    BAN = [];
    try {
      const bd = JSON.parse(($("#bannerData") || {}).textContent || "{}"), ids = {};
      (bd.c || []).forEach((x) => { ids[x[1]] = x[0]; });
      BAN = (bd.b || []).map((b, i) => ({ i, s: new Date(b[0]), e: new Date(b[1]), type: b[2], title: b[3], ch: (b[4] || []).map((x) => ({ name: x[0], rar: x[1], id: ids[x[0]] })) }))
        .sort((x, y) => y.s - x.s);
    } catch (e) {}
    return BAN;
  }
  const bansOf = (id) => banners("gl").filter((b) => b.ch.some((x) => x.id === id));
  const banRow = (b, now, max) => {   // max = höchstens so viele Köpfe (Startseite): „Supreme Select Recruit“ hat 35 Spieler und zog die Startseite 2.000 Pixel in die Länge
    const cut = max && b.ch.length > max + 1 ? b.ch.length - max : 0;
    const on = b.s <= now && now <= b.e;
    const fut = b.s > now;
    return `<tr class="${on ? "on" : fut ? "fut" : ""}"><td class="nw">${fmtD(b.s)} – ${fmtD(b.e)}${on ? ` <span class="wk-live">${w().running}</span>` : fut ? ` <span class="wk-live fut">${w().future}</span>` : ""}</td>
      <td><b>${esc(b.raw ? b.title : _N(_T(b.title)))}</b><div class="hint2" style="margin:0">${esc(b.raw ? b.type : _T(b.type))}</div></td>
      <td><div class="wk-bch">${(cut ? b.ch.slice(0, max) : b.ch).map((x) => { const c = x.id && charBy(x.id); return c ? max ? `<a class="wk-bc" href="#player-${c.id}" title="${esc(cName(c))}"><img src="${img.head(c.id)}" alt="${esc(cName(c))}"></a>` : `<a class="wk-bc" href="#player-${c.id}"><img src="${img.head(c.id)}" alt="">${esc(cName(c))}</a>` : `<span>${esc(b.raw ? x.name : _N(x.name))}</span>`; }).join("")}${cut ? a("banners", hx().more(cut)) : ""}</div></td></tr>`;
  };

  /* ---------------------------------------------------------------- Bausteine Artikel */
  function article(o) {
    // o: { crumb:[[hash,label]], title, sub, lead, secs:[[id,label,html]], box }
    const t = w(), secs = o.secs.filter((s) => s[2]);
    return `<nav class="wk-crumb">${a("wiki", t.wiki)}${o.crumb.map(([h, l]) => ` <span>›</span> ${a(h, esc(l))}`).join("")} <span>›</span> <b>${esc(o.title)}</b></nav>
      <div class="wk-art"><div class="wk-main">
        <h1 class="wk-h1">${esc(o.title)}${o.sub ? ` <small>${esc(o.sub)}</small>` : ""}</h1>
        <p class="wk-lead">${o.lead}</p>
        ${secs.length > 2 ? `<div class="wk-toc"><b>${t.contents}</b><ol>${secs.map((s) => `<li><button type="button" data-toc="${s[0]}">${esc(s[1])}</button></li>`).join("")}</ol></div>` : ""}
        ${secs.map((s) => `<section class="wk-sec" id="wk-${s[0]}"><h2>${esc(s[1])}</h2>${s[2]}</section>`).join("")}
      </div><aside class="wk-ibox">${o.box}</aside></div>`;
  }
  const ibox = (title, pic, rows) => `<div class="wk-ib-t">${esc(title)}</div>${pic ? `<div class="wk-ib-pic">${pic}</div>` : ""}<table class="wk-ib">${rows.filter((r) => r && r[1] !== "" && r[1] != null).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${v}</td></tr>`).join("")}</table>`;
  const lvBtns = (key, mx, cur) => `<span class="lvls">${Array.from({ length: mx }, (_, i) => `<button type="button" class="${i === cur ? "on" : ""}" data-wlv="${key}:${i}">${i + 1}</button>`).join("")}</span>`;
  const tags = (s) => (s.tags || []).map((g) => `<span class="tag t-${esc(g)}">${esc(gt(g))}</span>`).join("");

  let st = {};   // Zustand des offenen Artikels (Skill-Stufen, Level-Regler)


  /* ---------------------------------------------------------------- Herkunft der Mechaniken (window.HFH_SRC aus lib/herkunft.js)
     Für jeden Skill, jede Resonanz, jeden Bond und jedes Memory: Woher stammt das, was der Simulator rechnet?
     Mitschnitt (echte Matches JP/Global) > Spieltabelle (Werte im Simulator = Tabellenwerte) > nur Skilltext. */
  const SRC = window.HFH_SRC || null;
  const SRCT = {
    de: { tab: "Herkunft", h: "Woher kommen die Mechaniken?", sec: "Herkunft der Mechaniken",
      intro: "Für jeden Skill, jede Resonanz, jeden Bond und jedes Memory steht hier, worauf sich der CC-Simulator (und damit Wiki, Tier List und Peak) stützt. Die stärkste Quelle steht vorne. Was nicht sicher ist, ist als unbestätigt markiert.",
      cls: { cap: ["Mitschnitt", "Im Mitschnitt echter Matches gesehen: Die Effekte dieses Teils kommen in aufgezeichneten Server-Daten vor."], tab: ["Spieltabelle", "Die Werte im Simulator stimmen mit den Spieltabellen überein (automatischer Abgleich), oder eine Abweichung zwischen Text und Tabelle wurde zugunsten der Tabelle geklärt."],
        tabx: ["Skilltext", "Umgesetzt nach dem Skilltext. Tabellenzeilen gibt es, aber ihre Werte sind (noch) nicht automatisch mit dem Simulator abgeglichen, und es ist kein Mitschnitt da."], txt: ["Nur Skilltext · unbestätigt", "Der Simulator folgt dem Skilltext, obwohl die Tabelle etwas anderes sagt oder keine Tabellenzeilen da sind. Ungeprüft."],
        obs: ["Spielerbeobachtung · unbestätigt", "Nach Beobachtung im Spiel (Discord/Screenshots) umgesetzt, nicht durch Mitschnitt belegt."], game: ["Im Spiel bestätigt", "Im Spiel geprüft (z. B. Effect-Info-Screenshot)."] },
      jp: "JP", gl: "Global", m: (n) => `${n} Match${n === 1 ? "" : "es"}`, tbl: "Tabelle", tGL: "Global", tJP: "JP", pairs: (n) => `${n} Tabellenwert${n === 1 ? "" : "e"} = Simulator`,
      caps: (o) => `Ausgewertet: ${o.caps.JP[1]} JP-Matches aus ${o.caps.JP[0]} Mitschnitten und ${o.caps.GL[1]} Global-Matches aus ${o.caps.GL[0]} Mitschnitten. Stand ${o.v}, Simulator ${o.sim}.`,
      note: "Hinweis", bench: "Wirkt auch von der Bank (Karte stand nie auf dem Feld)", player: "Spieler", part: "Teil", all: "Alle", only: "Nur", search: "Spieler suchen…", bonds: "Bonds", mems: "Memories", legend: "Legende", more: "Alle Spieler als Liste",
      sum: "Übersicht", none: "Keine Daten", miss: "Für diesen Teil gibt es keinen Eintrag." },
    en: { tab: "Sources", h: "Where do the mechanics come from?", sec: "Where the mechanics come from",
      intro: "For every skill, resonance, bond and memory this shows what the CC simulator (and so the wiki, tier list and Peak) is based on. The strongest source comes first. Anything not certain is marked unconfirmed.",
      cls: { cap: ["Capture", "Seen in captures of real matches: the effects of this part appear in recorded server data."], tab: ["Game table", "The simulator's values match the game tables (automatic check), or a text/table conflict was settled in favour of the table."],
        tabx: ["Skill text", "Built from the skill text. Table rows exist, but their values are not (yet) checked against the simulator automatically, and there is no capture."], txt: ["Skill text only · unconfirmed", "The simulator follows the skill text although the table says otherwise or has no rows. Unchecked."],
        obs: ["Player observation · unconfirmed", "Built from observations in the game (Discord/screenshots), not backed by a capture."], game: ["Confirmed in game", "Checked in the game (e.g. Effect Info screenshot)."] },
      jp: "JP", gl: "Global", m: (n) => `${n} match${n === 1 ? "" : "es"}`, tbl: "Table", tGL: "Global", tJP: "JP", pairs: (n) => `${n} table value${n === 1 ? "" : "s"} = simulator`,
      caps: (o) => `Analysed: ${o.caps.JP[1]} JP matches from ${o.caps.JP[0]} captures and ${o.caps.GL[1]} Global matches from ${o.caps.GL[0]} captures. As of ${o.v}, simulator ${o.sim}.`,
      note: "Note", bench: "Also works from the bench (card never on the court)", player: "Player", part: "Part", all: "All", only: "Only", search: "Search player…", bonds: "Bonds", mems: "Memories", legend: "Legend", more: "All players as a list",
      sum: "Overview", none: "No data", miss: "No entry for this part." },
    fr: { tab: "Sources", h: "D'où viennent les mécaniques ?", sec: "Origine des mécaniques",
      intro: "Pour chaque compétence, résonance, liaison et souvenir, on voit ici sur quoi s'appuie le simulateur CC (et donc le wiki, la tier list et Peak). La source la plus solide vient en premier. Ce qui n'est pas sûr est marqué non confirmé.",
      cls: { cap: ["Capture", "Vu dans des captures de vrais matchs : les effets de cette partie apparaissent dans les données enregistrées du serveur."], tab: ["Table du jeu", "Les valeurs du simulateur correspondent aux tables du jeu (vérification automatique), ou un écart entre texte et table a été tranché en faveur de la table."],
        tabx: ["Texte de compétence", "Fait d'après le texte de la compétence. Des lignes de table existent, mais leurs valeurs ne sont pas (encore) comparées automatiquement au simulateur, et il n'y a pas de capture."], txt: ["Texte seul · non confirmé", "Le simulateur suit le texte de la compétence alors que la table dit autre chose ou n'a pas de lignes. Non vérifié."],
        obs: ["Observation de joueurs · non confirmé", "Fait d'après des observations en jeu (Discord/captures d'écran), sans capture à l'appui."], game: ["Confirmé en jeu", "Vérifié en jeu (p. ex. capture d'écran Effect Info)."] },
      jp: "JP", gl: "Global", m: (n) => `${n} match${n === 1 ? "" : "s"}`, tbl: "Table", tGL: "Global", tJP: "JP", pairs: (n) => `${n} valeur${n === 1 ? "" : "s"} de table = simulateur`,
      caps: (o) => `Analysé : ${o.caps.JP[1]} matchs JP issus de ${o.caps.JP[0]} captures et ${o.caps.GL[1]} matchs Global issus de ${o.caps.GL[0]} captures. État au ${o.v}, simulateur ${o.sim}.`,
      note: "Remarque", bench: "Agit aussi depuis le banc (carte jamais sur le terrain)", player: "Joueur", part: "Partie", all: "Tous", only: "Seulement", search: "Chercher un joueur…", bonds: "Liaisons", mems: "Souvenirs", legend: "Légende", more: "Tous les joueurs en liste",
      sum: "Vue d'ensemble", none: "Pas de données", miss: "Pas d'entrée pour cette partie." },
    es: { tab: "Fuentes", h: "¿De dónde salen las mecánicas?", sec: "Origen de las mecánicas",
      intro: "Para cada habilidad, resonancia, vínculo y recuerdo se ve aquí en qué se basa el simulador CC (y con él la wiki, la tier list y Peak). La fuente más sólida va primero. Lo que no es seguro está marcado como no confirmado.",
      cls: { cap: ["Captura", "Visto en capturas de partidos reales: los efectos de esta parte aparecen en los datos grabados del servidor."], tab: ["Tabla del juego", "Los valores del simulador coinciden con las tablas del juego (comprobación automática), o una diferencia entre texto y tabla se resolvió a favor de la tabla."],
        tabx: ["Texto de habilidad", "Hecho según el texto de la habilidad. Hay filas de tabla, pero sus valores (todavía) no se comparan automáticamente con el simulador, y no hay captura."], txt: ["Solo texto · no confirmado", "El simulador sigue el texto de la habilidad aunque la tabla dice otra cosa o no tiene filas. Sin comprobar."],
        obs: ["Observación de jugadores · no confirmado", "Hecho según observaciones en el juego (Discord/capturas de pantalla), sin captura que lo respalde."], game: ["Confirmado en el juego", "Comprobado en el juego (p. ej. captura de pantalla de Effect Info)."] },
      jp: "JP", gl: "Global", m: (n) => `${n} partido${n === 1 ? "" : "s"}`, tbl: "Tabla", tGL: "Global", tJP: "JP", pairs: (n) => `${n} valor${n === 1 ? "" : "es"} de tabla = simulador`,
      caps: (o) => `Analizado: ${o.caps.JP[1]} partidos JP de ${o.caps.JP[0]} capturas y ${o.caps.GL[1]} partidos Global de ${o.caps.GL[0]} capturas. Estado del ${o.v}, simulador ${o.sim}.`,
      note: "Nota", bench: "También actúa desde el banquillo (carta nunca en la cancha)", player: "Jugador", part: "Parte", all: "Todos", only: "Solo", search: "Buscar jugador…", bonds: "Vínculos", mems: "Recuerdos", legend: "Leyenda", more: "Todos los jugadores en lista",
      sum: "Resumen", none: "Sin datos", miss: "No hay entrada para esta parte." },
    pt: { tab: "Fontes", h: "De onde vêm as mecânicas?", sec: "Origem das mecânicas",
      intro: "Para cada habilidade, ressonância, vínculo e memória, aqui se vê em que o simulador CC (e com ele a wiki, a tier list e o Peak) se baseia. A fonte mais sólida vem primeiro. O que não é certo está marcado como não confirmado.",
      cls: { cap: ["Captura", "Visto em capturas de partidas reais: os efeitos desta parte aparecem nos dados gravados do servidor."], tab: ["Tabela do jogo", "Os valores do simulador batem com as tabelas do jogo (verificação automática), ou uma diferença entre texto e tabela foi resolvida a favor da tabela."],
        tabx: ["Texto da habilidade", "Feito a partir do texto da habilidade. Existem linhas de tabela, mas os valores (ainda) não são comparados automaticamente com o simulador, e não há captura."], txt: ["Só texto · não confirmado", "O simulador segue o texto da habilidade, embora a tabela diga outra coisa ou não tenha linhas. Não verificado."],
        obs: ["Observação de jogadores · não confirmado", "Feito a partir de observações no jogo (Discord/capturas de tela), sem captura que comprove."], game: ["Confirmado no jogo", "Verificado no jogo (p. ex. captura de tela do Effect Info)."] },
      jp: "JP", gl: "Global", m: (n) => `${n} partida${n === 1 ? "" : "s"}`, tbl: "Tabela", tGL: "Global", tJP: "JP", pairs: (n) => `${n} valor${n === 1 ? "" : "es"} de tabela = simulador`,
      caps: (o) => `Analisado: ${o.caps.JP[1]} partidas JP de ${o.caps.JP[0]} capturas e ${o.caps.GL[1]} partidas Global de ${o.caps.GL[0]} capturas. Situação em ${o.v}, simulador ${o.sim}.`,
      note: "Nota", bench: "Também age do banco (carta nunca em quadra)", player: "Jogador", part: "Parte", all: "Todos", only: "Só", search: "Buscar jogador…", bonds: "Vínculos", mems: "Memórias", legend: "Legenda", more: "Todos os jogadores em lista",
      sum: "Resumo", none: "Sem dados", miss: "Não há entrada para esta parte." }
  };
  const srT = () => SRCT[L()] || SRCT.en;
  const SRC_ORDER = ["cap", "game", "tab", "tabx", "obs", "txt"];
  const srcRec = (kind, id, part) => { if (!SRC) return null; const g = SRC[kind] && SRC[kind][id]; return g ? (part ? g[part] : g) || null : null; };
  // Hinweise in herkunft.js sind deutsch (erzeugt von tools/herkunft/build.py). Für die anderen Sprachen hier die englische Fassung; ein neuer Hinweis ohne Eintrag bleibt deutsch.
  const SRC_NOTE_EN = {
    "Resonanz-Zeile vorhanden; sie ändert nur Werte eines Skills, die nicht automatisch abgeglichen sind": "Resonance row exists; it only changes values of a skill that are not checked automatically",
    "Keine Tabellenzeilen im ausgewerteten Tabellenstand (Karte evtl. neuer)": "No table rows in the analysed table version (the card may be newer)",
    "Skill-Listen S1/S2 in der Tabelle vertauscht; Simulator wie Tabelle (fuSlotSwap, 4.63.285)": "Skill lists S1/S2 are swapped in the table; simulator follows the table (fuSlotSwap, 4.63.285)",
    "Text: auf dem Feld; Tabelle ohne Feld-Prüfung. Simulator wie Tabelle (seit 4.63.246/247)": "Text: on the court; table has no on-court check. Simulator follows the table (since 4.63.246/247)",
    "Text 60 % Chance; Tabelle hat Probability 30/45/60 %. Simulator wie Tabelle": "Text says 60% chance; table has Probability 30/45/60%. Simulator follows the table",
    "Text: auf dem Feld; Tabelle: Teil 11093131 ohne Feld-Prüfung. Simulator wie Tabelle (kgS3Bench, 4.63.284)": "Text: on the court; table: part 11093131 has no on-court check. Simulator follows the table (kgS3Bench, 4.63.284)",
    "Text 8 Netzüberquerungen, Tabelle 9, JP-Mitschnitte 13 von 13. Simulator wie Tabelle (oiS2Nc, 4.63.310)": "Text 8 net crossings, table 9, JP captures 13 of 13. Simulator as the table (oiS2Nc, 4.63.310)",
    "Offener Widerspruch (Logik): Text Serve +10 % dauerhaft, Tabelle und 5 Mitschnitt-Stellen nur beim Aufschlag aus S1 für 2 Netzüberquerungen. Simulator folgt dem Text": "Open conflict (logic): text Serve +10 % all the time, table and 5 places in captures only at the serve of S1 for 2 net crossings. Simulator follows the text",
    "Set +10 % auf jeder Stufe (Text: 8/10/12 %). Simulator wie Tabelle (seit 4.63.247)": "Set +10 % at every level (text: 8/10/12 %). Simulator as the table (since 4.63.247)",
    "Text und Tabelle nennen dieselben Zahlen, im Text sind S1 und S2 vertauscht. Simulator wie Tabelle": "Text and table give the same numbers, the text swaps S1 and S2. Simulator as the table",
    "Das feste Power ATK aus dem Text (8/10/12 %) fehlt in der Tabelle. Simulator wie Tabelle (seit 4.63.247)": "The permanent Power ATK of the text (8/10/12 %) is not in the table. Simulator as the table (since 4.63.247)",
    "Receive +15 % nur mit der nächsten Annahme, 1 Netzüberquerung: Tabelle + Mitschnitte (15 von 15). Simulator wie Tabelle (saS1Nc, 4.63.310)": "Receive +15 % only with his next receive, 1 net crossing: table + captures (15 of 15). Simulator as the table (saS1Nc, 4.63.310)",
    "Text Reflex +20 % für 2 Netzüberquerungen, Tabelle 1, Mitschnitte 9 von 9. Simulator wie Tabelle (hoS3Nc, 4.63.310)": "Text Reflex +20 % for 2 net crossings, table 1, captures 9 of 9. Simulator as the table (hoS3Nc, 4.63.310)",
    "Text: auf dem Feld; Tabelle: 26055212 ohne Feld-Prüfung. Simulator wie Tabelle (kuR2Bench, 4.63.284)": "Text: on the court; table: 26055212 has no on-court check. Simulator follows the table (kuR2Bench, 4.63.284)",
    "Block-Spieler auch auf der Bank (Ziel 28): Tabelle + JP-Mitschnitt (Gegner, peak2111), seit 4.63.292": "Block players on the bench count too (target 28): table + JP capture (opponent, peak2111), since 4.63.292",
    "+50 % jeder Spike für 1 Satz: Tabelle + JP-Mitschnitt (peak2111), seit 4.63.292": "+50% on every spike for 1 set: table + JP capture (peak2111), since 4.63.292",
    "Satz-Buff bleibt nach Wechsel: Tabelle + JP-Mitschnitt (futa), seit 4.63.292": "Set-long buff stays after a substitution: table + JP capture (futa), since 4.63.292",
    "fuR2 bleibt bei allen, wenn Futakuchi das Feld verlässt: JP-Mitschnitt (4.63.220)": "fuR2 stays on everyone when Futakuchi leaves the court: JP capture (4.63.220)",
    "Text: auf dem Feld; Tabelle: Teile ohne Feld-Prüfung. Simulator wie Tabelle (seit 4.63.246/247)": "Text: on the court; table: parts have no on-court check. Simulator follows the table (since 4.63.246/247)",
    "Text 1x je Match, Tabelle 1x je Satz; im Simulator gleich (nur ein Satz)": "Text says once per match, table once per set; the same in the simulator (one set only)",
    "Moral-Teile (600/1200) nur auf dem Feld: Entscheidung nach Spielerbeobachtung (shMorCourt); Tabelle gibt 600er auch von der Bank. Grundteil bleibt wie Tabelle": "Morale parts (600/1200) only on the court: decided from player observation (shMorCourt); the table gives the 600 part from the bench too. The base part stays as in the table",
    "+100 % Strength ab 600 Moral wirkt schon ab R2 (steht so in der Tabelle 5205502), von Emder im Spiel bestätigt": "+100% Strength from 600 Morale already works from R2 (as in table 5205502), confirmed in game by Emder",
    "Exit-Buff ab R2: so von Garena am 12.12.2026 geändert (vorher schon ab R1, Spieler-Screenshot), von Emder im Spiel gemeldet; Tabelle prüft erst ab R4. Unter R4 bleibt er den Satz über, Entfernen wie Tabelle (shR4From/shR4Bench)": "Exit buff from R2: changed this way by Garena on 12 Dec 2026 (before already from R1, player screenshot), reported in game by Emder; the table only checks from R4. Below R4 it lasts for the set, removal as in the table (shR4From/shR4Bench)",
    "Text: auf dem Feld; Tabelle: ohne Feld-Prüfung. Simulator wie Tabelle (yaR4Bench, 4.63.284)": "Text: on the court; table: no on-court check. Simulator follows the table (yaR4Bench, 4.63.284)",
    "DEF-Technik +10 %: Text \"1 Set(s)\", Tabelle 2 Netzüberquerungen, Global-Mitschnitte 85 von 85. Simulator wie Tabelle": "DEF Technique +10 %: text \"1 Set(s)\", table 2 net crossings, Global captures 85 of 85. Simulator as the table",
    "Text: auf dem Feld; Tabelle: 55013111 ohne Feld-Prüfung. Simulator wie Tabelle (seit 4.63.246/247); Mitschnitt geplant": "Text: on the court; table: 55013111 has no on-court check. Simulator follows the table (since 4.63.246/247); capture planned",
    "Satz-Buff bleibt, Moral zählt nur auf dem Feld (wie Tabelle) seit 4.63.292": "Set-long buff stays, Morale only counts on the court (as in the table) since 4.63.292",
    "Text: nur auf dem Feld; Tabelle: auch von der Bank (1x je Abklingzeit). Simulator wie Tabelle seit 4.63.292": "Text: only on the court; table: from the bench too (once per cooldown). Simulator follows the table since 4.63.292",
    "Text \"bis 20 %\" (4 Stapel), Tabelle bis 8 Stapel vor dem Spike (Mitschnitte bis 6), beim Spike höchstens 20 %. Simulator wie Tabelle (hjR2Table, 4.63.310)": "Text \"up to 20 %\" (4 stacks), table up to 8 stacks before the spike (captures up to 6), at most 20 % at the spike. Simulator as the table (hjR2Table, 4.63.310)",
    "MAINTAIN nur Kuroo + 1 zufälliger Mitspieler: Tabelle (Ziel 34) und JP-Mitschnitte ch1911/runs4 (70 Ballwechsel), seit 4.63.293": "MAINTAIN only for Kuroo + 1 random teammate: table (target 34) and JP captures ch1911/runs4 (70 rallies), since 4.63.293",
    "Set-Buff geht an Akaashi (5202) wie Text: Mitschnitt hfa_peak2111c": "The Set buff goes to Akaashi (5202) as in the text: capture hfa_peak2111c",
    "Aktiv nur mit allen 3 in der Startaufstellung; nach Einwechslung ab der nächsten Rally (Mitschnitte garena/hfa_peak2111)": "Active only with all 3 in the starting lineup; after a substitution from the next rally on (captures garena/hfa_peak2111)" };
  const srcNote = (r) => { const n = (r && r[5]) || ""; return L() === "de" ? n : SRC_NOTE_EN[n] || n; };
  // r[6] = [JP, Global] Matches, in denen der Teil wirkte, während die Karte nur auf der Bank saß (Prüfer client/tests/scan.cjs)
  const srcBench = (r) => { const t = srT(), b = (r && r[6]) || [0, 0]; return b[0] || b[1] ? `${t.bench}: ${[b[0] ? `${t.jp} ${t.m(b[0])}` : "", b[1] ? `${t.gl} ${t.m(b[1])}` : ""].filter(Boolean).join(" · ")}` : ""; };
  const srcTip = (r) => { const t = srT(), x = t.cls[r[0]]; const bits = [x[1]];
    if (r[1] || r[2]) bits.push([r[1] ? `${t.jp}: ${t.m(r[1])}` : "", r[2] ? `${t.gl}: ${t.m(r[2])}` : ""].filter(Boolean).join(", "));
    if (r[3]) bits.push(`${t.tbl}: ${[r[3] & 1 ? t.tGL : "", r[3] & 2 ? t.tJP : ""].filter(Boolean).join(" + ")}`);
    if (r[4]) bits.push(t.pairs(r[4]));
    if (r[6]) bits.push(srcBench(r));
    if (r[5]) bits.push(`${t.note}: ${srcNote(r)}`);
    return bits.join("\n"); };
  const srcLabel = (r) => { const t = srT(); let l = t.cls[r[0]][0]; if (r[0] === "cap") l += " " + [r[1] ? t.jp : "", r[2] ? t.gl : ""].filter(Boolean).join(" + "); return l; };
  const srcB = (r) => r ? `<span class="src-b src-${r[0]}" title="${esc(srcTip(r))}">${esc(srcLabel(r))}${r[6] ? " 🪑" : ""}${r[5] ? " ⓘ" : ""}</span>` : "";
  const srcLegend = () => { const t = srT(); return `<div class="src-leg">${SRC_ORDER.map((k) => `<div><span class="src-b src-${k}">${esc(t.cls[k][0])}</span> <span class="hint2">${esc(t.cls[k][1])}</span></div>`).join("")}</div>`; };
  /* ---------------------------------------------------------------- Geprüft (window.HFH_CHK aus lib/herkunft-checks.js, 20.12.2026, Emders Wunsch):
     je Teil und Server, ob ein Mitschnitt ihn ganz belegt (Auslöser, Ziel, Wert, Dauer wie in den Spieltabellen) und ob der Simulator
     dasselbe rechnet. Eintrag [Status, Belege, letzter Tag, gesehene Effekte, Effekte, verglichen, vergleichbar]; d gleich, m, v, s siehe CHKT.
     Der Dienst kann einen neueren Stand haben (/api/client/tests?checks=1), dann gilt der. */
  let CHK = window.HFH_CHK || null, chkSrv = "gl", chkF = "";
  const CHK_ORDER = ["m", "d", "v", "s", "n"];
  const CHKT = {
    en: { h: "Checked with captures", intro: "Verified means: every effect of this part was seen in a real match at the right moment, on the right target, with the value and duration from the game tables. Then the simulator is compared with it.",
      st: { m: ["Verified · sim matches", "Proven by a match, and the simulator gives the same effects."], d: ["Verified · sim differs", "Proven by a match, but the simulator does something else. The difference is listed."], v: ["Verified · sim not fully compared", "Proven by a match. Not every effect could be compared with the simulator automatically."], s: ["Seen, not verified yet", "It turned up in a match, but not every effect is proven."], n: ["Not seen", "No match with this part yet."] },
      sum: (v, all, d, srv) => `${srv}: ${v} of ${all} verified, ${d} differ`, pr: (n) => `${n} proof${n === 1 ? "" : "s"}`, eff: (a, b) => `${a} of ${b} effects seen`, cmp: (a, b) => `${a} of ${b} values compared with the simulator, all the same`, last: "last", diff: "Differences to the simulator", asof: (v, s) => `Captures up to ${v}, simulator ${s}.`, col: "Capture check" },
    de: { h: "Mit Mitschnitten geprüft", intro: "Geprüft heißt: Jeder Effekt dieses Teils kam in einem echten Match im richtigen Moment, beim richtigen Ziel, mit Wert und Dauer aus den Spieltabellen. Danach wird der Simulator damit verglichen.",
      st: { m: ["Geprüft · Sim stimmt", "Durch ein Match belegt, und der Simulator rechnet dieselben Effekte."], d: ["Geprüft · Sim weicht ab", "Durch ein Match belegt, aber der Simulator macht etwas anderes. Der Unterschied steht dabei."], v: ["Geprüft · Sim nicht ganz verglichen", "Durch ein Match belegt. Nicht jeder Effekt ließ sich automatisch mit dem Simulator vergleichen."], s: ["Gesehen, noch nicht geprüft", "Kam in einem Match vor, aber nicht jeder Effekt ist belegt."], n: ["Nicht gesehen", "Noch kein Match mit diesem Teil."] },
      sum: (v, all, d, srv) => `${srv}: ${v} von ${all} geprüft, ${d} weichen ab`, pr: (n) => `${n} Beleg${n === 1 ? "" : "e"}`, eff: (a, b) => `${a} von ${b} Effekten gesehen`, cmp: (a, b) => `${a} von ${b} Werten mit dem Simulator verglichen, alle gleich`, last: "zuletzt", diff: "Unterschiede zum Simulator", asof: (v, s) => `Mitschnitte bis ${v}, Simulator ${s}.`, col: "Mitschnitt-Prüfung" }
  };
  const chT = () => CHKT[L()] || CHKT.en;
  const chkRel = (base) => { const d = chkSrv === "gl" && CHK && CHK.rel ? CHK.rel[base] : ""; return d === undefined || d === "" || (d && d <= new Date().toISOString().slice(0, 10)); };
  // Schlüssel wie in client/tests/list.json: c1101:S1, b1001, m221110. null = auf diesem Server noch nicht erschienen
  const chkRec = (k) => { if (!CHK || !CHK[chkSrv]) return null; const r = CHK[chkSrv].k[k]; return r || (chkRel(k.split(":")[0]) ? ["n", 0, "", 0, 0, 0, 0] : null); };
  const chkDiff = (k) => { const d = CHK && CHK.d && CHK.d[k]; return d ? (L() === "de" && d.de) || d.en : ""; };
  const chkB = (k) => { const r = chkRec(k); if (!r || r[0] === "n" || !chT().st[r[0]]) return ""; const t = chT(), x = t.st[r[0]], df = chkDiff(k);
    const tip = [x[1], `${t.pr(r[1])}${r[2] ? `, ${t.last} ${r[2]}` : ""}`, r[4] ? t.eff(r[3], r[4]) : "", r[0] !== "d" && !df && r[6] && r[5] ? t.cmp(r[5], r[6]) : "", df].filter(Boolean).join("\n");
    return `<span class="src-b chk-${r[0]}" title="${esc(tip)}">${esc(x[0])} · ${r[1]}${df && r[0] !== "d" ? " ⓘ" : ""}</span>`; };
  const chkSub = (k) => { const r = chkRec(k); return r && r[0] !== "n" ? `<div class="hint2">${esc([chT().pr(r[1]), r[2]].filter(Boolean).join(" · "))}</div>${chkDiff(k) ? `<div class="hint2 chk-df">${esc(chkDiff(k))}</div>` : ""}` : ""; };
  function srcPlayerSec(c) {
    const g = srcRec("c", c.id); if (!g) return "";
    const t = srT(), u0 = u();
    const rows = ["S1", "S2", "S3", "S4", "R2", "R4"].filter((k) => g[k]).map((k) => { const r = g[k], s = c.skills[k];
      const nm = k[0] === "S" ? `${u0.skill} ${k.slice(1)}${s && s.name ? " · " + esc(gt(s.name)) : ""}` : `${w().res} ${k.slice(1)}`;
      return `<tr><td class="nw">${nm}</td><td>${srcB(r)}</td><td class="hint2">${esc([r[1] ? `${t.jp} ${t.m(r[1])}` : "", r[2] ? `${t.gl} ${t.m(r[2])}` : ""].filter(Boolean).join(" · "))}${r[6] ? `<div>🪑 ${esc(srcBench(r))}</div>` : ""}${r[5] ? `<div>${esc(srcNote(r))}</div>` : ""}</td></tr>`; });
    const bonds = (c.bonds || []).map((b) => D.bondById[b]).filter(Boolean).map((b) => { const r = srcRec("b", b.id); return r ? `<tr><td>${a("bond-" + b.id, bondN(b))}</td><td>${srcB(r)}</td><td class="hint2">${esc([r[1] ? `${t.jp} ${t.m(r[1])}` : "", r[2] ? `${t.gl} ${t.m(r[2])}` : ""].filter(Boolean).join(" · "))}${r[5] ? `<div>${esc(srcNote(r))}</div>` : ""}</td></tr>` : ""; });
    return `<div class="src-wrap"><table class="wk-tbl src-tbl">${rows.join("")}${bonds.join("")}</table></div><p class="hint2" style="margin-top:8px">${esc(t.caps(SRC))} <a class="wl" href="#sources">${esc(t.more)} ›</a></p>`;
  }
  /* ---------------------------------------------------------------- Artikel: Spieler */
  function artPlayer(id) {
    const c = charBy(+id); if (!c) return null;
    const t = w(), u0 = u(), [n, v] = nameParts(c);
    const skills = ["S1", "S2", "S3", "S4"].filter((k) => c.skills[k]).map((k, i) => {
      const s = c.skills[k], mx = maxLv(s.params), cur = st[k] != null ? st[k] : mx - 1;
      return `<div class="wk-skill" id="wk-${k}"><div class="skh"><span class="wk-sn">${u0.skill} ${i + 1}</span><b>${esc(gt(s.name || ""))}</b>${tags(s)}${srcB(srcRec("c", c.id, k))}${lvBtns(k, mx, cur)}</div>
        ${s.cd ? `<p class="hint2">${t.cd(s.cd)}</p>` : ""}<div class="desc">${fill(s.desc, jpP("chars", c.id, k, s.params), cur)}</div></div>`;
    }).join("");
    const res = ["R2", "R4"].filter((k) => c.skills[k]).map((k) => `<div class="wk-skill"><div class="skh"><b>${t.res} ${k.slice(1)}</b>${srcB(srcRec("c", c.id, k))}</div><div class="desc">${fill(c.skills[k].desc, c.skills[k].params, 0)}</div></div>`).join("");
    const dep = (c.bonds || []).map((b) => D.bondById[b]).filter(Boolean);
    const depH = dep.map((b) => `<div class="wk-bond"><div class="wk-bond-h">${a("bond-" + b.id, bondN(b))} ${srcB(srcRec("b", b.id))}</div>
      <div class="wk-mini">${b.chars.map(charBy).filter(Boolean).map((x) => `<a href="#player-${x.id}" title="${esc(cName(x))}"><img class="head r-${x.rarity}" src="${img.head(x.id)}" alt=""></a>`).join("")}</div>
      <div class="desc">${fill(b.desc, b.params, maxLv(b.params) - 1)}</div></div>`).join("");
    const coll = COLL.filter((x) => x.chars && x.chars[c.id] != null);
    const collH = coll.length ? `<table class="wk-tbl"><tr><th>${t.coll}</th><th>${t.members}</th><th>${t.stat}</th></tr>${coll.map((b) => `<tr><td>${a("collection-" + b.id, collN(b))}</td>
      <td><div class="wk-mini">${Object.keys(b.chars).map((i) => charBy(+i)).filter(Boolean).map((x) => `<a href="#player-${x.id}" title="${esc(cName(x))}"><img class="head r-${x.rarity}" src="${img.head(x.id)}" alt=""></a>`).join("")}</div></td>
      <td class="nw">${esc(stN(b.chars[c.id]))} +${D.collLevels.flat[5]} / +${D.collLevels.pct[5]} %</td></tr>`).join("")}</table>` : "";
    const lv = st.slv || 80, bs = H.baseStats(c.id, lv) || {}, keys = ["Serve", "Block", "Set", "Quick", "Power", "Save", "Receive"], tot = keys.reduce((s, k) => s + (bs[k] || 0), 0);
    const stats = `<div class="slider"><b>${t.level} ${lv}</b><input type="range" min="1" max="80" value="${lv}" data-wslv></div>
      <div class="wk-two">${radar(keys.map((k) => [stN(k), bs[k] || 0]))}<table class="wk-tbl">${keys.map((k) => `<tr><td>${esc(stN(k))}</td><td class="r">${nf(bs[k] || 0)}</td></tr>`).join("")}<tr class="tot"><td>${t.total}</td><td class="r">${nf(tot)}</td></tr></table></div>`;
    const bans = bansOf(c.id), now = new Date();
    const bansJ = REL ? banners("jp").filter((b) => b.ch.some((x) => x.id === c.id)) : [];
    const banTbl = (ls) => `<table class="wk-tbl wk-ban"><tr><th>${t.from} – ${t.to}</th><th>${t.title}</th><th>${t.players}</th></tr>${ls.map((b) => banRow(b, now)).join("")}</table>`;
    const bansH = (bans.length ? (REL ? `<h3 class="wk-h3">🌍 ${t.gl}</h3>` : "") + banTbl(bans) : "") + (bansJ.length ? `<h3 class="wk-h3">🇯🇵 ${t.jp}</h3>` + banTbl(bansJ) : "");
    const vers = CHARS.filter((x) => x.id !== c.id && baseOf(x) === baseOf(c));
    const mates = CHARS.filter((x) => x.school === c.school && x.id !== c.id && baseOf(x) !== baseOf(c));
    const first = bans.length ? bans[bans.length - 1].s : null;
    const pic = `<div class="pcard3 wk-pc"><img class="pc-bg" src="${ui("card_" + c.rarity)}" alt=""><img class="pc-img" src="${img.photo(c.id)}" alt="">
      <span class="pc-spec">${c.specialty.map((sp) => specIc(sp, "pc-sp")).join("")}</span>${posIc(c.pos, "pc-pos")}<span class="pc-name">${esc(n)}${v ? `<small>(${esc(v)})</small>` : ""}</span></div>`;
    return { title: n, sub: v, crumb: [["players", t.players]], lead: t.leadP(esc(cName(c)), c.rarity, esc(posN(c.pos)), sLink(c.school), c.specialty.map((s) => esc(specN(s))).join(", ")),
      secs: [["vid", "Video", evVid("player:" + c.id)], ["jpchg", jpTitle(), jpSec((JPC.chars[c.id] || {}).rows, "chars", c.id)], ["skills", t.skills, skills], ["res", t.res, res], ["dep", t.depBonds, depH], ["src", srT().sec, srcPlayerSec(c)], ["coll", t.collBonds, collH], ["stats", t.stats, stats], ["ban", t.banHist, bansH], ["ver", t.versions, vers.length ? heads(vers) : ""], ["mates", t.mates, heads(mates)]],
      box: ibox(cName(c), pic, [[t.rarity, `${orb(c.rarity, "orb-s")} ${c.rarity}`], [t.position, `${posIc(c.pos, "ti")} ${esc(posN(c.pos))}`], [t.school, sLink(c.school)],
        [t.specialty, c.specialty.map((s) => `<span class="wk-ic">${specIc(s, "ti")} ${esc(specN(s))}</span>`).join("") + ((JPC.chars[c.id] || {}).spec || []).filter((s) => !c.specialty.includes(s)).map((s) => `<span class="wk-ic" title="${esc(jpTitle())}">${specIc(s, "ti")} ${esc(specN(s))} 🇯🇵</span>`).join("")], [t.variant, v ? esc(v) : ""], ...(RELC[c.id] ? [["🇯🇵 " + t.jp, relDateCell(RELC[c.id], "jp")], ["🌍 " + t.gl, relDateCell(RELC[c.id], "gl")]] : [[t.firstBan, first ? fmtD(first) : ""]]),
        [t.depBonds, dep.length ? String(dep.length) : ""], [t.id, String(c.id)]]) };
  }

  // the stat rows of a memory on one level, highest first (H.memStats: the game's values per memory)
  function memRows(m, lv) {
    const s = H.memStats(m, lv, D), same = Math.abs((s.Power || 0) - (s.Quick || 0)) < 0.001;
    return Object.entries(s).filter(([k]) => !same || k !== "Quick").map(([k, v]) => [same && k === "Power" ? "PowerQuick" : k, v]).sort((a, b) => b[1] - a[1]);
  }

  /* ---------------------------------------------------------------- Artikel: Memory */
  function artMemory(id) {
    const m = D.memById[+id]; if (!m) return null;
    const t = w(), u0 = u(), tier = st.tier != null ? st.tier : 4, lv = st.slv || 80;
    const eff = `<div class="skh"><span class="lvls" style="margin-left:0">${[0, 1, 2, 3, 4].map((i) => `<button type="button" class="${i === tier ? "on" : ""}" data-wtier="${i}">${"I II III IV V".split(" ")[i]}</button>`).join("")}</span></div><div class="desc">${fill(m.desc, jpP("mems", m.id, "", m.params), tier)}</div>`;
    const stats = `<div class="slider"><b>${t.level} ${lv}</b><input type="range" min="1" max="80" value="${lv}" data-wslv></div><table class="wk-tbl">` +
      memRows(m, lv).map(([s, v]) => `<tr><td>${s === "PowerQuick" ? esc(stN("Power") + " / " + stN("Quick")) : esc(stN(s))}</td><td class="r">+${nf(v)}</td></tr>`).join("") + "</table>";
    const fits = m.pos ? CHARS.filter((c) => c.pos === m.pos) : [];
    const other = MEMS.filter((x) => x.id !== m.id && x.pos === m.pos);
    const otherH = other.length ? `<div class="wk-mems">${other.map((x) => `<a class="wk-mem r-${x.rarity}" href="#memory-${x.id}"><img src="${img.mem(x.id)}" alt="" loading="lazy"><span>${memName(x)}</span></a>`).join("")}</div>` : "";
    return { title: gt(m.name), crumb: [["memories", t.memories]], lead: t.leadM(memName(m), m.rarity, m.pos ? esc(posN(m.pos)) : ""),
      secs: [["jpchg", jpTitle(), jpSec(JPC.mems[m.id], "mems", m.id)], ["eff", t.effect, eff], ["src", srT().sec, srcB(srcRec("m", m.id))], ["stats", t.stats, stats], ["fits", t.fits, m.pos ? `<details class="wk-det"><summary>${t.count(fits.length)}</summary>${heads(fits)}</details>` : ""], ["other", t.otherMem(m.pos ? posN(m.pos) : "–"), otherH]],
      box: ibox(gt(m.name), `<img class="wk-ib-img" src="${img.mem(m.id)}" alt="">`, [[t.rarity, `${orb(m.rarity, "orb-s")} ${m.rarity}`], [t.position, m.pos ? `${posIc(m.pos, "ti")} ${esc(posN(m.pos))}` : ""], [t.id, String(m.id)]]) };
  }

  /* ---------------------------------------------------------------- Artikel: Coach */
  function artCoach(id) {
    const c = D.coaches.find((x) => x.id === +id); if (!c) return null;
    const t = w(), r = st.rar != null ? st.rar : 2;
    const eff = `<div class="skh"><span class="lvls" style="margin-left:0">${t.coachRar.map((x, i) => `<button type="button" style="width:auto;padding:0 10px;border-radius:99px" class="${i === r ? "on" : ""}" data-wrar="${i}">${esc(x)}</button>`).join("")}</span></div><div class="desc">${fill(c.desc, c.params, r)}</div>`;
    const tbl = `<table class="wk-tbl">${t.coachRar.map((x, i) => `<tr><th>${esc(x)}</th><td>${fill(c.desc, c.params, i)}</td></tr>`).join("")}</table>`;
    const sb = D.schools[c.school];
    const pl = CHARS.filter((x) => x.school === c.school);
    return { title: gt(c.name), crumb: [["coaches", t.coaches]], lead: t.leadC(esc(gt(c.name)), sLink(c.school)),
      secs: [["eff", t.effect, eff], ["rar", t.effectRar, tbl], ["sb", t.schoolBonus, sb ? `<div class="desc">${esc(gt(sb))}</div>` : `<p class="hint2">${t.noBonus}</p>`], ["pl", t.mates, heads(pl)]],
      box: ibox(gt(c.name), `<img class="wk-ib-img tall" src="${img.coach(c.id)}" alt="">`, [[t.school, sLink(c.school)], [t.players, String(pl.length)], [t.id, String(c.id)]].concat(c.jp ? [[t.region, "🇯🇵 " + esc(t.jp) + " (" + c.jp.split("-").reverse().join(".") + ")"]] : [])) };
  }

  /* ---------------------------------------------------------------- Artikel: Schule */
  function artSchool(key) {
    const s = SCH[key]; if (!s) return null;
    const t = w(), pl = CHARS.filter((c) => c.school === s), sb = D.schools[s], co = D.coaches.filter((c) => c.school === s);
    const ids = new Set(pl.map((c) => c.id));
    const bonds = D.bonds.filter((b) => b.chars.some((i) => ids.has(i)));
    const byPos = POS.map((p) => [p, pl.filter((c) => c.pos === p).length]).filter((x) => x[1]);
    const coH = co.length ? `<div class="wk-coaches">${co.map((c) => `<a class="wk-coach" href="#coach-${c.id}"><img src="${img.coach(c.id)}" alt=""><span>${esc(gt(c.name))}</span></a>`).join("")}</div>` : "";
    const bondH = bonds.length ? `<table class="wk-tbl">${bonds.map((b) => `<tr><td>${a("bond-" + b.id, bondN(b))}</td><td><div class="wk-mini">${b.chars.map(charBy).filter(Boolean).map((x) => `<a href="#player-${x.id}" title="${esc(cName(x))}"><img class="head r-${x.rarity}" src="${img.head(x.id)}" alt=""></a>`).join("")}</div></td></tr>`).join("")}</table>` : "";
    const posH = `<table class="wk-tbl">${byPos.map(([p, k]) => `<tr><td>${posIc(p, "ti")} ${esc(posN(p))}</td><td class="r">${k}</td></tr>`).join("")}</table>`;
    return { title: sName(s), crumb: [["schools", t.schools]], lead: t.leadS(esc(sName(s)), pl.length),
      secs: [["sb", t.schoolBonus, sb ? `<div class="desc">${esc(gt(sb))}</div>` : `<p class="hint2">${t.noBonus}</p>`], ["co", t.coach, coH], ["pl", t.players, heads(pl)], ["pos", t.byPos, posH], ["bo", t.depBonds, bondH]],
      box: ibox(sName(s), co[0] ? `<img class="wk-ib-img tall" src="${img.coach(co[0].id)}" alt="">` : "", [[t.players, String(pl.length)], [t.coach, co.map((c) => a("coach-" + c.id, esc(gt(c.name)))).join(", ")], [t.schoolBonus, sb ? "✓" : "–"], [t.depBonds, String(bonds.length)]]) };
  }

  /* ---------------------------------------------------------------- Artikel: Bonds */
  function artBond(id) {
    const b = D.bondById[+id]; if (!b) return null;
    const t = w(), mx = maxLv(b.params), cur = st.blv != null ? st.blv : mx - 1, mem = b.chars.map(charBy).filter(Boolean);
    const eff = `<div class="skh">${lvBtns("B", mx, cur)}</div><div class="desc">${fill(b.desc, jpP("bonds", b.id, "", b.params), cur)}</div>`;
    const schools = [...new Set(mem.map((c) => c.school))];
    return { title: gt(b.name), crumb: [["bonds", t.bonds]], lead: t.leadB(bondN(b), list(mem.map(pLink))),
      secs: [["jpchg", jpTitle(), jpSec(JPC.bonds[b.id], "bonds", b.id)], ["eff", t.effect, eff], ["src", srT().sec, srcRec("b", b.id) ? `${srcB(srcRec("b", b.id))}${srcRec("b", b.id)[5] ? `<p class="hint2">${esc(srcRec("b", b.id)[5])}</p>` : ""}` : ""], ["mem", t.members, heads(mem)]],
      box: ibox(gt(b.name), `<div class="wk-ib-heads">${mem.map((c) => `<a href="#player-${c.id}"><img src="${img.half(c.id)}" alt="" title="${esc(cName(c))}"></a>`).join("")}</div>`,
        [[t.type, t.dep], [t.members, String(mem.length)], [t.school, schools.map(sLink).join(", ")], [t.maxLv, String(mx)], [t.id, String(b.id)]]) };
  }
  function artColl(id) {
    const b = COLL.find((x) => x.id === +id); if (!b) return null;
    const t = w(), mem = Object.keys(b.chars).map((i) => charBy(+i)).filter(Boolean);
    const memH = `<table class="wk-tbl">${mem.map((c) => `<tr><td><a class="wk-bc" href="#player-${c.id}"><img src="${img.head(c.id)}" alt="">${esc(cName(c))}</a></td><td>${esc(stN(b.chars[c.id]))}</td></tr>`).join("")}</table>`;
    const lvH = `<table class="wk-tbl"><tr><th>${t.level}</th><th>${t.bonus}</th></tr>${[1, 2, 3, 4, 5].map((i) => `<tr><td>${i}</td><td>+${D.collLevels.flat[i]} / +${D.collLevels.pct[i]} %</td></tr>`).join("")}</table>`;
    return { title: (b.name && (b.name[L()] || b.name.en)) || String(b.id), crumb: [["bonds", t.bonds]], lead: t.leadCo(collN(b), list(mem.map(pLink))),
      secs: [["mem", t.members, memH], ["lv", t.perLevel, lvH]],
      box: ibox((b.name && (b.name[L()] || b.name.en)) || "", `<div class="wk-ib-heads">${mem.map((c) => `<a href="#player-${c.id}"><img src="${img.half(c.id)}" alt="" title="${esc(cName(c))}"></a>`).join("")}</div>`,
        [[t.type, t.coll], [t.members, String(mem.length)], [t.id, String(b.id)]]) };
  }

  const ART = { player: artPlayer, memory: artMemory, coach: artCoach, school: artSchool, bond: artBond, collection: artColl };
  function renderArticle(kind, id) {
    const root = $("#tab-article"); if (!root) return;
    const o = ART[kind] && ART[kind](id), t = w();
    if (!o) { root.innerHTML = `<div class="wk-panel"><p>${t.notFound}</p><p>${a("wiki", t.back)}</p></div>`; setTitle(t.notFound); return; }
    root.innerHTML = article(o);
    setTitle(o.title + (o.sub ? " (" + o.sub + ")" : ""));
  }
  let lastTitle = null;
  function setTitle(x) { lastTitle = x; const el = $("#pageTitle"); if (el) el.textContent = x; document.title = x + " · HFH Wiki"; }

  /* ---------------------------------------------------------------- Startseite */
  /* ---------------------------------------------------------------- Startseite: Live-Leiste, Demnächst (neu/Rerun), Werkzeuge, Neu im Hub, Fußzeile
     Idee nach valkren.app (13.12.2026): Countdowns bis Banner-Ende/Reset, Neu und Rerun getrennt, große Werkzeug-Kacheln, News, Datenstand.
     Global wechselt Banner und Tag um 06:00 UTC (Spieltabellen: Start 06:00, Ende 05:59). */
  const HM = {
    de: { intro2: "Neu hier? Wähl einfach aus, was du machen willst.", tasksH: "Was willst du tun?", more: "Mehr", look: "Nachschlagen", cal: "Termine & Codes", pro: "Für Profis", tk: { scan: ["Ist mein Team gut?", "Screenshot deiner Aufstellung hochladen: Karten werden erkannt, simuliert und verbessert."], best: ["Welches Team soll ich spielen?", "Die besten Club-Contest-Teams, im Simulator ausgerechnet."], sp: ["Lohnt sich der nächste SP?", (n) => `Skills, Werte und Video zu ${n}.`], soon: ["Was kommt bald?", "Banner, Events und Belohnungen mit Terminen."], tb: ["Mein Team bauen"], dia: ["Reichen meine Diamanten?"], pk: ["Was ist im Peak stark?"], bot: ["Frag den Bot", "Stell deine Frage zum Spiel. Der Bot kennt Wiki und Simulatoren."], ex: ["Exercising-Frage nachschlagen"] },
      now: "Jetzt im Spiel", ends: "endet in", reset: "Täglicher Reset", next: "Als Nächstes", starts: "startet in", nw: "NEU", rr: "RERUN", up: "Demnächst in Global", newC: "Neue Spieler", rrC: "Reruns",
      upNote: (t) => `Banner und Tag wechseln um ${t} (deine Zeit). ≈ = geschätzt aus dem Japan-Abstand.`, noRr: "Keine weiteren Reruns in den Spieldaten.", inD: (n) => n <= 0 ? "heute" : n === 1 ? "morgen" : `in ${n} Tagen`, du: "T",
      cta1: "Team bauen", cta2: "CC-Simulator", open: "Öffnen", news: "Neu im Hub", toolsH: "Werkzeuge",
      cl: ["HFH Client für Windows", "Kostenloser Begleiter fürs Spiel auf LDPlayer: Live-HUD im Match, Clips, Team Coach, Peak-Gewinnchance und dein Konto im Hub. Auto-Update, alles dabei.", "Herunterladen", "Was kann er?"], dc: ["Komm in die Community", "Fragen zu Teams, neue Videos und Banner automatisch, der HFH-Bot zum Ausprobieren.", "Discord beitreten"], legal: "Datenschutz & Regeln", foot: (d, tz) => `Spieldaten vom ${d} · Zeiten in deiner Zeitzone (${tz}) · Fanseite von Emder, nicht mit dem Spiel oder seinen Herausgebern verbunden.`,
      td: { tb: "Aufstellung wie im Spiel bauen, mit Bonds und Teilen-Code.", cc: "Club-Contest-Matches simulieren und das beste Team finden.", pk: "Meta, Aufstellungen und Bestteams für Global und Japan.", tl: "Spieler einstufen und die Liste teilen.", ev: "Alle Events mit Terminen und Belohnungen, Global und Japan.", dia: "Diamanten und Ziehungen bis zum Wunsch-Banner planen.", ga: "Chancen und Pity für SP- und UR-Banner.", ex: "Exercising-Fragen und Antworten nachschlagen." } },
    en: { intro2: "New here? Just pick what you want to do.", tasksH: "What do you want to do?", more: "More", look: "Look up", cal: "Dates & codes", pro: "For experts", tk: { scan: ["Is my team good?", "Upload a screenshot of your lineup: cards are recognised, simulated and improved."], best: ["Which team should I play?", "The best Club Contest teams, worked out in the simulator."], sp: ["Is the next SP worth it?", (n) => `Skills, stats and video for ${n}.`], soon: ["What is coming soon?", "Banners, events and rewards with dates."], tb: ["Build my team"], dia: ["Do I have enough diamonds?"], pk: ["What is strong in Peak?"], bot: ["Ask the bot", "Ask anything about the game. The bot knows the wiki and the simulators."], ex: ["Look up an Exercising question"] },
      now: "On court now", ends: "ends in", reset: "Daily reset", next: "Next", starts: "starts in", nw: "NEW", rr: "RERUN", up: "Coming up on Global", newC: "New players", rrC: "Reruns",
      upNote: (t) => `Banners and the day switch at ${t} (your time). ≈ = estimated from the Japan gap.`, noRr: "No more reruns in the game files.", inD: (n) => n <= 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`, du: "d",
      cta1: "Build a team", cta2: "CC Simulator", open: "Open", news: "What's new on the Hub", toolsH: "Tools",
      cl: ["HFH Client for Windows", "Free companion for the game on LDPlayer: live HUD in matches, clips, Team Coach, Peak win chance and your account in the Hub. Auto-update, everything included.", "Download", "What does it do?"], dc: ["Join the community", "Team questions, new videos and banners posted automatically, and the HFH bot to try out.", "Join the Discord"], legal: "Privacy & terms", foot: (d, tz) => `Game data as of ${d} · Times in your time zone (${tz}) · Fan site by Emder, not affiliated with the game or its publishers.`,
      td: { tb: "Build your lineup like in the game, with bonds and a share code.", cc: "Simulate Club Contest matches and find the best team.", pk: "Meta, lineups and best teams for Global and Japan.", tl: "Rank the players and share your list.", ev: "Every event with dates and rewards, Global and Japan.", dia: "Plan diamonds and pulls up to the banner you want.", ga: "Odds and pity for SP and UR banners.", ex: "Look up Exercising questions and answers." } },
    es: { intro2: "¿Nuevo aquí? Elige lo que quieres hacer.", tasksH: "¿Qué quieres hacer?", more: "Más", look: "Consultar", cal: "Fechas y códigos", pro: "Para expertos", tk: { scan: ["¿Mi equipo es bueno?", "Sube una captura de tu alineación: se reconocen las cartas, se simula y se mejora."], best: ["¿Qué equipo debo usar?", "Los mejores equipos de Club Contest, calculados en el simulador."], sp: ["¿Vale la pena el próximo SP?", (n) => `Habilidades, valores y video de ${n}.`], soon: ["¿Qué viene pronto?", "Banners, eventos y recompensas con fechas."], tb: ["Armar mi equipo"], dia: ["¿Me alcanzan los diamantes?"], pk: ["¿Qué es fuerte en Peak?"], bot: ["Pregunta al bot", "Pregunta lo que quieras del juego. El bot conoce la wiki y los simuladores."], ex: ["Buscar una pregunta de Exercising"] },
      now: "En la cancha ahora", ends: "termina en", reset: "Reinicio diario", next: "Siguiente", starts: "empieza en", nw: "NUEVO", rr: "RERUN", up: "Próximamente en Global", newC: "Jugadores nuevos", rrC: "Reruns",
      upNote: (t) => `Los banners y el día cambian a las ${t} (tu hora). ≈ = estimado con la diferencia de Japón.`, noRr: "No hay más reruns en los archivos del juego.", inD: (n) => n <= 0 ? "hoy" : n === 1 ? "mañana" : `en ${n} días`, du: "d",
      cta1: "Armar un equipo", cta2: "Simulador CC", open: "Abrir", news: "Novedades del Hub", toolsH: "Herramientas",
      cl: ["HFH Client para Windows", "Compañero gratis para el juego en LDPlayer: HUD en vivo en los partidos, clips, Team Coach, probabilidad de ganar en Peak y tu cuenta en el Hub. Actualización automática, todo incluido.", "Descargar", "¿Qué hace?"], dc: ["Únete a la comunidad", "Preguntas de equipos, nuevos vídeos y banners automáticos, y el bot de HFH para probar.", "Unirse al Discord"], legal: "Privacidad y condiciones", foot: (d, tz) => `Datos del juego del ${d} · Horas en tu zona horaria (${tz}) · Sitio de fans de Emder, sin relación con el juego ni sus editores.`,
      td: { tb: "Arma tu alineación como en el juego, con vínculos y código para compartir.", cc: "Simula partidos de Club Contest y encuentra el mejor equipo.", pk: "Meta, alineaciones y mejores equipos para Global y Japón.", tl: "Clasifica a los jugadores y comparte tu lista.", ev: "Todos los eventos con fechas y recompensas, Global y Japón.", dia: "Planifica diamantes y tiradas hasta el banner que quieres.", ga: "Probabilidades y pity de banners SP y UR.", ex: "Consulta preguntas y respuestas de Exercising." } },
    fr: { intro2: "Nouveau ? Choisis simplement ce que tu veux faire.", tasksH: "Que veux-tu faire ?", more: "Plus", look: "Consulter", cal: "Dates et codes", pro: "Pour experts", tk: { scan: ["Mon équipe est-elle bonne ?", "Envoie une capture de ta composition : cartes reconnues, simulées et améliorées."], best: ["Quelle équipe jouer ?", "Les meilleures équipes de Club Contest, calculées dans le simulateur."], sp: ["Le prochain SP vaut-il le coup ?", (n) => `Compétences, stats et vidéo de ${n}.`], soon: ["Qu'est-ce qui arrive ?", "Bannières, événements et récompenses avec dates."], tb: ["Composer mon équipe"], dia: ["Ai-je assez de diamants ?"], pk: ["Qu'est-ce qui est fort en Peak ?"], bot: ["Demande au bot", "Pose ta question sur le jeu. Le bot connaît le wiki et les simulateurs."], ex: ["Chercher une question d'Exercising"] },
      now: "Sur le terrain", ends: "se termine dans", reset: "Réinitialisation", next: "Ensuite", starts: "commence dans", nw: "NOUVEAU", rr: "RERUN", up: "Bientôt sur Global", newC: "Nouveaux joueurs", rrC: "Reruns",
      upNote: (t) => `Les bannières et le jour changent à ${t} (ton heure). ≈ = estimé d'après l'écart avec le Japon.`, noRr: "Plus de reruns dans les fichiers du jeu.", inD: (n) => n <= 0 ? "aujourd'hui" : n === 1 ? "demain" : `dans ${n} jours`, du: "j",
      cta1: "Créer une équipe", cta2: "Simulateur CC", open: "Ouvrir", news: "Nouveautés du Hub", toolsH: "Outils",
      cl: ["HFH Client pour Windows", "Compagnon gratuit pour le jeu sur LDPlayer : HUD en direct en match, clips, Team Coach, chances de victoire en Peak et ton compte sur le Hub. Mise à jour auto, tout inclus.", "Télécharger", "Ça fait quoi ?"], dc: ["Rejoins la communauté", "Questions d’équipe, nouvelles vidéos et bannières postées automatiquement, et le bot HFH à essayer.", "Rejoindre le Discord"], legal: "Confidentialité et conditions", foot: (d, tz) => `Données du jeu du ${d} · Heures dans ton fuseau (${tz}) · Site de fans par Emder, sans lien avec le jeu ni ses éditeurs.`,
      td: { tb: "Compose ton équipe comme dans le jeu, avec liaisons et code de partage.", cc: "Simule des matchs de Club Contest et trouve la meilleure équipe.", pk: "Méta, compositions et meilleures équipes pour Global et Japon.", tl: "Classe les joueurs et partage ta liste.", ev: "Tous les événements avec dates et récompenses, Global et Japon.", dia: "Planifie diamants et tirages jusqu'à la bannière voulue.", ga: "Chances et pity des bannières SP et UR.", ex: "Questions et réponses d'Exercising." } },
    pt: { intro2: "Novo aqui? É só escolher o que você quer fazer.", tasksH: "O que você quer fazer?", more: "Mais", look: "Consultar", cal: "Datas e códigos", pro: "Para experts", tk: { scan: ["Meu time é bom?", "Envie um print da sua escalação: as cartas são reconhecidas, simuladas e melhoradas."], best: ["Qual time devo usar?", "Os melhores times do Club Contest, calculados no simulador."], sp: ["O próximo SP vale a pena?", (n) => `Habilidades, atributos e vídeo de ${n}.`], soon: ["O que vem por aí?", "Banners, eventos e recompensas com datas."], tb: ["Montar meu time"], dia: ["Meus diamantes são suficientes?"], pk: ["O que está forte no Peak?"], bot: ["Pergunte ao bot", "Pergunte o que quiser sobre o jogo. O bot conhece a wiki e os simuladores."], ex: ["Procurar uma pergunta do Exercising"] },
      now: "Em quadra agora", ends: "termina em", reset: "Reset diário", next: "Próximo", starts: "começa em", nw: "NOVO", rr: "RERUN", up: "Em breve no Global", newC: "Novos jogadores", rrC: "Reruns",
      upNote: (t) => `Banners e o dia mudam às ${t} (seu horário). ≈ = estimado pela diferença do Japão.`, noRr: "Não há mais reruns nos arquivos do jogo.", inD: (n) => n <= 0 ? "hoje" : n === 1 ? "amanhã" : `em ${n} dias`, du: "d",
      cta1: "Montar um time", cta2: "Simulador CC", open: "Abrir", news: "Novidades do Hub", toolsH: "Ferramentas",
      cl: ["HFH Client para Windows", "Companheiro grátis para o jogo no LDPlayer: HUD ao vivo nas partidas, clipes, Team Coach, chance de vitória no Peak e sua conta no Hub. Atualização automática, tudo incluso.", "Baixar", "O que ele faz?"], dc: ["Entre na comunidade", "Dúvidas de time, vídeos e banners novos postados automaticamente e o bot do HFH para testar.", "Entrar no Discord"], legal: "Privacidade e termos", foot: (d, tz) => `Dados do jogo de ${d} · Horários no seu fuso (${tz}) · Site de fãs por Emder, sem vínculo com o jogo ou suas editoras.`,
      td: { tb: "Monte sua escalação como no jogo, com vínculos e código para compartilhar.", cc: "Simule partidas do Club Contest e encontre o melhor time.", pk: "Meta, escalações e melhores times para Global e Japão.", tl: "Classifique os jogadores e compartilhe sua lista.", ev: "Todos os eventos com datas e recompensas, Global e Japão.", dia: "Planeje diamantes e tiragens até o banner desejado.", ga: "Chances e pity de banners SP e UR.", ex: "Consulte perguntas e respostas do Exercising." } } };
  const hm = () => HM[L()] || HM.en;
  /* Startseite, neue Ordnung (23.12.2026, Emder: „Pro Bildschirm eine klare Hauptaktion. Wichtiges groß, Details auf Klick.“):
     Kopf mit EINEM Knopf, sofort darunter „Was willst du tun?“, dann diese Woche (Club Contest, Banner, Reset), Video + Downloads, danach der Rest.
     Vorher füllte der Kopf am PC den ganzen ersten Bildschirm, die Kacheln kamen erst nach dem Video. Club Contest und Peak stehen immer nebeneinander. */
  const HX = {
    de: { go: "Mein bestes Team finden", cl: "Client für Windows", ban: "Neu im Banner", cc: ["Welches Team für Club Contest?", (s) => `Diese Woche geht es gegen ${s}. Die besten Teams, im Simulator ausgerechnet.`], pk: ["Welches Team für Peak?", "Meta, Angriff und Abwehr für Global und Japan."], all: (n) => `Alle ${n} zeigen`, less: "Weniger zeigen", more: (n) => `+ ${n} weitere` },
    en: { go: "Find my best team", cl: "Client for Windows", ban: "New on banner", cc: ["Which team for Club Contest?", (s) => `This week you face ${s}. The best teams, worked out in the simulator.`], pk: ["Which team for Peak?", "Meta, attack and defense teams for Global and Japan."], all: (n) => `Show all ${n}`, less: "Show fewer", more: (n) => `+ ${n} more` },
    es: { go: "Encontrar mi mejor equipo", cl: "Client para Windows", ban: "Nuevo en banner", cc: ["¿Qué equipo para Club Contest?", (s) => `Esta semana juegas contra ${s}. Los mejores equipos, calculados en el simulador.`], pk: ["¿Qué equipo para Peak?", "Meta, equipos de ataque y defensa para Global y Japón."], all: (n) => `Ver los ${n}`, less: "Ver menos", more: (n) => `+ ${n} más` },
    fr: { go: "Trouver ma meilleure équipe", cl: "Client pour Windows", ban: "Nouveau en bannière", cc: ["Quelle équipe pour Club Contest ?", (s) => `Cette semaine, tu affrontes ${s}. Les meilleures équipes, calculées dans le simulateur.`], pk: ["Quelle équipe pour Peak ?", "Méta, équipes d'attaque et de défense pour Global et Japon."], all: (n) => `Voir les ${n}`, less: "Voir moins", more: (n) => `+ ${n} autres` },
    pt: { go: "Encontrar meu melhor time", cl: "Client para Windows", ban: "Novo no banner", cc: ["Qual time para o Club Contest?", (s) => `Nesta semana você enfrenta ${s}. Os melhores times, calculados no simulador.`], pk: ["Qual time para o Peak?", "Meta, times de ataque e defesa para Global e Japão."], all: (n) => `Ver todos os ${n}`, less: "Ver menos", more: (n) => `+ ${n} outros` } };
  const hx = () => HX[L()] || HX.en;
  // Neu im Hub: neueste zuerst, höchstens 5 werden gezeigt (Text de/en, andere Sprachen nehmen en)
  const HUBNEWS = [
    ["2026-12-17", "„AI Coach“ heißt jetzt „Team Coach“, wie im HFH Client. Unter jedem Sim-Ergebnis steht der Knopf „Dieses Team verbessern“. Der Team Coach schont ab Werk den PC (Schalter „Volle Geschwindigkeit“), fasst fast gleiche Vorschläge zusammen und sagt, dass „Übernehmen“ nur den Simulator ändert. Der HFH Client steht im Menü Teams und in der Suche", "“AI Coach” is now called “Team Coach”, like in the HFH Client. Under every simulation result there is a button “Improve this team”. The Team Coach goes easy on your PC by default (switch “Full speed”), folds nearly equal suggestions into one and says that “Apply” only changes the simulator. The HFH Client is in the Teams menu and in the search"],
    ["2026-12-17", "Neu: Community – Teams teilen und Hilfe holen. Am Spielfeld von CC und Peak auf „🤝 Share & get help“ tippen: Andere sehen dein Team und auf Wunsch dein ganzes Inventar, bauen es im Simulator um (auch Wechsel und Libero) und schicken dir ihren Vorschlag. Oben erscheint dann 🤝 mit Zahl, ein Klick zeigt den Vorschlag. Dazu Kommentare unter jedem Video", "New: Community – share teams and get help. Tap “🤝 Share & get help” at the court in CC and Peak: others see your team and, if you like, your whole inventory, rework it in the simulator (subs and libero too) and send you their suggestion. A 🤝 with a number then appears at the top, one click shows the suggestion. Plus comments under every video"],
    ["2026-12-17", "Hub neu geordnet: Team Builder ganz oben, Simulator / Inventory / Videos / Team Coach / Tierlist je eine Seite mit Schalter CC | Peak, Banner und Release-Plan zusammen (Schalter „Predictions“), Startseite zeigt die aktuelle Club-Contest-Schule. CC-Simulator: dein Spielkonto aus dem HFH Client bringt die Aufstellungen aus dem Spiel als Team-Tabs mit (gleicher Name, gleicher Coach), ältere Mitschnitte wählbar, Warnung ohne Wechsel", "Hub reorganised: Team Builder at the top, Simulator / Inventory / Videos / Team Coach / Tierlist are one page each with a CC | Peak switch, Banners and Release plan merged (switch “Predictions”), the main page shows the current Club Contest school. CC simulator: your game account from the HFH Client brings the lineups from the game as team tabs (same name, same coach), older captures selectable, warning when no substitutions are set"],
    ["2026-12-16", "Pull-Planer im Diamanten-Rechner simuliert jetzt deine Züge: mehrere Kopien je Banner, Pity läuft über alle SP-Banner weiter, Banner-Belohnungen (Zug 10 und 50 = SP-Tickets, Zug 200 = Gratis-Kopie), Reserve und ein 🎲 Probelauf", "The pull planner in the diamond calculator now simulates your pulls: several copies per banner, pity carrying over between SP banners, banner rewards (pulls 10 and 50 = SP tickets, pull 200 = free copy), a reserve and a 🎲 test run"],
    ["2026-12-15", "Neu: Sachen mit 📌 anpinnen – Spieler, Memories, Videos, dein CC- und Peak-Team, Perfekte Potentials oder ganze Seiten. Angepinntes steht oben auf der Startseite, bei „Für dich“ und in der Leiste, Reihenfolge änderbar, läuft übers Hub-Konto mit", "New: pin anything with 📌 – players, memories, videos, your CC and Peak team, perfect potentials or whole pages. Pins show at the top of the main page, in “For you” and in the top bar, can be reordered and sync with your Hub account"],
    ["2026-12-15", "Neu: „Für dich“ – dein bestes CC- und Peak-Team aus deinen Karten und die eine Karte, die dir am meisten bringt. Dazu Banner-Wert (lohnt sich das Banner für dein Konto?), JP-Vorschau, wöchentlicher Meta-Bericht, Bestenlisten und Teams per Kurzlink mit Bild teilen", "New: “For you” – your best CC and Peak team from your cards and the one card that helps you most. Plus Banner worth (is the banner worth it for your account?), JP preview, a weekly meta report, leaderboards and sharing teams as a short link with an image"],
    ["2026-12-15", "Startseite zeigt jetzt alle laufenden Events in Global und Japan mit Restzeit und Belohnungen. Klick öffnet die Details", "The main page now shows every running event in Global and Japan with time left and rewards. Click one for the details"],
    ["2026-12-13", "Neu: die Android-App „Fly High Hub“. Sie liest beim Login dein Konto (Spieler, Potentials, Memories, Coaches, Diamanten, SP-Tickets, Pity) und füllt CC-Simulator, Peak und Pull-Planer. Nur Global, nur lesend: Teams → App", "New: the “Fly High Hub” Android app. It reads your account at login (players, potentials, memories, coaches, diamonds, SP tickets, pity) and fills the CC simulator, Peak and the pull planner. Global only, read only: Teams → App"],
    ["2026-12-13", "Hub feiner gemacht: „Weitermachen“ mit zuletzt geöffneten Seiten auf jeder Übersicht und in der Suche, 🔗 Link jeder Seite kopieren, Symbole auf den Kacheln und eine Lade-Vorschau statt leerem Bildschirm", "Smoother Hub: “Continue where you left off” on every overview and in search, 🔗 copy the link of any page, icons on the overview tiles and a loading preview instead of a blank screen"],
    ["2026-12-13", "Neue Seiten „CC-Videos“ und „Peak-Videos“ (unter Teams): lange Videos mit allen Bestteams Platz für Platz, Peak-Guide, Tierliste und alle kommenden SPs je Modus. Bild und Stimme laufen jetzt synchron", "New pages “CC videos” and “Peak videos” (under Teams): long videos with every best team spot by spot, Peak guide, tier list and every upcoming SP per mode. Visuals now appear right as they are said"],
    ["2026-12-13", "Neue Menüleiste oben mit allen Bereichen, ein einheitlicher Look für Wiki, Simulatoren und Scanner, und ⚙️ Anpassen: Farbe, Hell/Dunkel, Schriftgröße, Menü-Lage und welche Seiten du siehst", "New menu bar at the top with every section, one look for the wiki, simulators and scanner, and ⚙️ Customize: colour, light/dark, text size, menu position and which pages you see"],
    ["2026-12-13", "Neue Seite „Videos“: Erklärvideos zu jedem Thema (Einsteiger, F2P, Gacha-Mathe, Aufstellungsfehler, Match Guess, Club Contest, Peak …)", "New page “Videos”: explainer videos on every topic (beginners, F2P, gacha math, lineup mistakes, Match Guess, Club Contest, Peak …)"],
    ["2026-12-13", "Neu: Team-Scanner. Screenshot der Aufstellung hochladen, der Hub erkennt die Karten und der CC-Simulator schlägt Verbesserungen vor. Dazu „Meine Karten“ für dein eigenes Konto", "New: Team Scanner. Upload a lineup screenshot, the hub recognises the cards and the CC Simulator suggests improvements. Plus “My cards” for your own account"],
    ["2026-12-13", "Eigener Discord-Server „Fly High Hub“: neue Videos, Banner und Hub-News kommen dort automatisch, dazu der HFH-Bot", "Our own Discord server “Fly High Hub”: new videos, banners and Hub news are posted there automatically, plus the HFH bot"],
    ["2026-12-13", "Pull-Planer im Diamanten-Rechner (mehrere Banner, Pity, Tickets) und „Kurz erklärt“ mit häufigen Fragen auf jeder Werkzeugseite", "Pull planner in the diamond calculator (several banners, pity, tickets) and a “Quick guide” with common questions on every tool page"],
    ["2026-12-13", "Übersichtlicher: Startseite mit „Was willst du tun?“, Countdown bis Banner-Ende und Reset, Neu/Rerun getrennt, Menü in Gruppen", "Easier to find your way: main page with “What do you want to do?”, countdown to banner end and reset, new and reruns side by side, grouped menu"],
    ["2026-12-12", "Videos mit Rechnung: beste CC- und Peak-Teams, dazu ein Video zu jedem kommenden SP", "Videos with the math: best CC and Peak teams, plus a video for every upcoming SP"],
    ["2026-12-12", "Knopf „Team herunterladen“ im Team Builder und im CC-Simulator", "“Download team” button in the Team Builder and the CC Simulator"],
    ["2026-12-12", "Events mit echten Spielbildern, Match Guess mit Paarungen und Chancen", "Events with real in-game images, Match Guess with pairings and odds"],
    ["2026-12-11", "CC-Bestteams nach 4.63.293 neu gesucht, Peak-Meta neu gerechnet", "CC best teams searched again for 4.63.293, Peak meta recalculated"],
    ["2026-12-10", "Deutlich schneller: CC-Simulator 12,3 → 7,3 MB, Wiki-Start 3 MB leichter", "Much faster: CC Simulator 12.3 → 7.3 MB, wiki start 3 MB lighter"]];
  // Neuigkeiten nur für die Startseite. Was in der Liste darüber dazukommt, schickt der Bot von selbst nach Discord (#hub-updates), das hier nicht
  const NEWS_SITE = [
    ["2026-12-23", { de: "Neues Aussehen: Jede Seite beginnt gleich (Name, ein Satz, „So geht's“), jede Übersicht hat eine klare Hauptaktion, und auf der Startseite steht „Was willst du tun?“ ganz oben. Wer schnell weiterklickt, während eine Seite lädt, landet jetzt immer auf der richtigen",
      en: "New look: every page starts the same way (name, one sentence, “How it works”), every overview has one clear main action, and “What do you want to do?” is right at the top of the main page. Clicking on quickly while a page is still loading now always takes you to the right one",
      es: "Nuevo aspecto: todas las páginas empiezan igual (nombre, una frase, “Cómo funciona”), cada resumen tiene una acción principal clara y “¿Qué quieres hacer?” está arriba del todo en la portada. Si haces clic rápido mientras una página carga, ahora siempre llegas a la correcta",
      fr: "Nouveau look : chaque page commence de la même façon (nom, une phrase, « Comment ça marche »), chaque aperçu a une action principale claire et « Que veux-tu faire ? » est tout en haut de l'accueil. Cliquer vite pendant qu'une page charge mène désormais toujours à la bonne",
      pt: "Novo visual: toda página começa igual (nome, uma frase, “Como funciona”), cada visão geral tem uma ação principal clara e “O que você quer fazer?” fica no topo da página inicial. Clicar rápido enquanto uma página carrega agora sempre leva à página certa" }],
    ["2026-12-22", { de: "Neu: Reicht R2 oder braucht die Karte R4? Für Club Contest und Peak gemessen, Karte für Karte. Den Banner-Zeitplan gibt es als Bild zum Herunterladen, und der Pull-Planer kennt jetzt Packs und Pässe mit echten Preisen je Land",
      en: "New: is R2 enough or does the card need R4? Measured for Club Contest and Peak, card by card. The banner timeline can be downloaded as an image, and the pull planner now knows packs and passes with real prices per country",
      es: "Nuevo: ¿basta con R2 o la carta necesita R4? Medido para Club Contest y Peak, carta por carta. El calendario de banners se puede descargar como imagen y el planificador de tiradas ya conoce packs y pases con precios reales por país",
      fr: "Nouveau : R2 suffit-elle ou la carte a-t-elle besoin de R4 ? Mesuré pour Club Contest et Peak, carte par carte. Le calendrier des bannières se télécharge en image et le planificateur de tirages connaît les packs et pass avec les vrais prix par pays",
      pt: "Novo: R2 basta ou a carta precisa de R4? Medido para Club Contest e Peak, carta por carta. O calendário de banners pode ser baixado como imagem, e o planejador de tiragens já conhece pacotes e passes com preços reais por país" }],
    ["2026-12-22", { de: "Simulatoren näher am Spiel: Abwehr und Annahme in Peak aus 365 echten Matches gemessen, Tempo des Club Contest aus echten Mitschnitten. Der Vergleich steht unter „Sim vs. echtes Spiel“",
      en: "Simulators closer to the game: defense and receive in Peak measured from 365 real matches, Club Contest pace taken from real recordings. The comparison is under “Sim vs. real game”",
      es: "Simuladores más cerca del juego: defensa y recepción en Peak medidas en 365 partidos reales, ritmo del Club Contest tomado de grabaciones reales. La comparación está en “Sim vs. real game”",
      fr: "Simulateurs plus proches du jeu : défense et réception en Peak mesurées sur 365 vrais matchs, rythme du Club Contest tiré de vrais enregistrements. La comparaison se trouve sous « Sim vs. real game »",
      pt: "Simuladores mais próximos do jogo: defesa e recepção no Peak medidas em 365 partidas reais, ritmo do Club Contest tirado de gravações reais. A comparação está em “Sim vs. real game”" }]];
  // Übersetzungen der News (ES/FR/PT), Schlüssel = englischer Text. Fehlt einer, wird Englisch gezeigt.
  const HUBNEWS_TR = {
    "“AI Coach” is now called “Team Coach”, like in the HFH Client. Under every simulation result there is a button “Improve this team”. The Team Coach goes easy on your PC by default (switch “Full speed”), folds nearly equal suggestions into one and says that “Apply” only changes the simulator. The HFH Client is in the Teams menu and in the search": { es: "“AI Coach” ahora se llama “Team Coach”, como en el HFH Client. Debajo de cada resultado del simulador está el botón “Improve this team”. El Team Coach cuida tu PC por defecto (interruptor “Full speed”), junta las sugerencias casi iguales y avisa de que “Apply” solo cambia el simulador. El HFH Client está en el menú Teams y en la búsqueda", fr: "« AI Coach » s’appelle maintenant « Team Coach », comme dans le HFH Client. Sous chaque résultat du simulateur, il y a le bouton « Improve this team ». Le Team Coach ménage ton PC par défaut (interrupteur « Full speed »), regroupe les suggestions presque identiques et précise que « Apply » ne change que le simulateur. Le HFH Client est dans le menu Teams et dans la recherche", pt: "“AI Coach” agora se chama “Team Coach”, como no HFH Client. Abaixo de cada resultado do simulador há o botão “Improve this team”. O Team Coach poupa o seu PC por padrão (chave “Full speed”), junta sugestões quase iguais e avisa que “Apply” só muda o simulador. O HFH Client está no menu Teams e na busca" },
    "New: Community – share teams and get help. Tap “🤝 Share & get help” at the court in CC and Peak: others see your team and, if you like, your whole inventory, rework it in the simulator (subs and libero too) and send you their suggestion. A 🤝 with a number then appears at the top, one click shows the suggestion. Plus comments under every video": { es: "Nuevo: Comunidad – comparte equipos y pide ayuda. Pulsa “🤝 Share & get help” en la cancha de CC y Peak: otros ven tu equipo y, si quieres, todo tu inventario, lo rehacen en el simulador (también sustituciones y libero) y te envían su propuesta. Arriba aparece 🤝 con un número, un clic muestra la propuesta. Además, comentarios debajo de cada vídeo", fr: "Nouveau : Communauté – partage tes équipes et demande de l’aide. Appuie sur « 🤝 Share & get help » sur le terrain en CC et Peak : les autres voient ton équipe et, si tu veux, tout ton inventaire, la retravaillent dans le simulateur (remplacements et libero aussi) et t’envoient leur proposition. Un 🤝 avec un chiffre apparaît en haut, un clic montre la proposition. Et des commentaires sous chaque vidéo", pt: "Novo: Comunidade – partilha equipas e pede ajuda. Toca em “🤝 Share & get help” no campo em CC e Peak: outros veem a tua equipa e, se quiseres, todo o teu inventário, refazem-na no simulador (substituições e libero também) e enviam-te a sugestão. No topo aparece 🤝 com um número, um clique mostra a sugestão. E comentários por baixo de cada vídeo" },
    "Hub reorganised: Team Builder at the top, Simulator / Inventory / Videos / Team Coach / Tierlist are one page each with a CC | Peak switch, Banners and Release plan merged (switch “Predictions”), the main page shows the current Club Contest school. CC simulator: your game account from the HFH Client brings the lineups from the game as team tabs (same name, same coach), older captures selectable, warning when no substitutions are set": { es: "Hub reorganizado: Team Builder arriba del todo, Simulator / Inventory / Videos / Team Coach / Tierlist son una sola página cada uno con interruptor CC | Peak, Banners y Release plan unidos (interruptor “Predictions”), la página principal muestra la escuela actual del Club Contest. Simulador CC: tu cuenta del juego desde el HFH Client trae las alineaciones del juego como pestañas de equipo (mismo nombre, mismo Coach), capturas anteriores seleccionables, aviso si no hay sustituciones", fr: "Hub réorganisé : Team Builder tout en haut, Simulator / Inventory / Videos / Team Coach / Tierlist sont une seule page chacun avec un interrupteur CC | Peak, Banners et Release plan réunis (interrupteur « Predictions »), la page d’accueil montre l’école actuelle du Club Contest. Simulateur CC : ton compte de jeu depuis le HFH Client apporte les compositions du jeu comme onglets d’équipe (même nom, même Coach), anciennes captures sélectionnables, avertissement sans remplacements", pt: "Hub reorganizado: Team Builder no topo, Simulator / Inventory / Videos / Team Coach / Tierlist são uma página cada com interruptor CC | Peak, Banners e Release plan juntos (interruptor “Predictions”), a página inicial mostra a escola atual do Club Contest. Simulador CC: a tua conta do jogo a partir do HFH Client traz as formações do jogo como separadores de equipa (mesmo nome, mesmo Coach), capturas antigas selecionáveis, aviso quando não há substituições" },
    "The pull planner in the diamond calculator now simulates your pulls: several copies per banner, pity carrying over between SP banners, banner rewards (pulls 10 and 50 = SP tickets, pull 200 = free copy), a reserve and a 🎲 test run": { es: "El planificador de tiradas de la calculadora de diamantes ahora simula tus tiradas: varias copias por banner, pity que sigue entre banners SP, recompensas del banner (tiradas 10 y 50 = tickets SP, tirada 200 = copia gratis), reserva y una 🎲 prueba", fr: "Le planificateur de tirages du calculateur de diamants simule maintenant tes tirages : plusieurs copies par bannière, pity qui continue entre bannières SP, récompenses de bannière (tirages 10 et 50 = tickets SP, tirage 200 = copie gratuite), réserve et un 🎲 essai", pt: "O planejador de giros da calculadora de diamantes agora simula seus giros: várias cópias por banner, pity que continua entre banners SP, recompensas do banner (giros 10 e 50 = tickets SP, giro 200 = cópia grátis), reserva e um 🎲 teste" },
    "New: pin anything with 📌 – players, memories, videos, your CC and Peak team, perfect potentials or whole pages. Pins show at the top of the main page, in “For you” and in the top bar, can be reordered and sync with your Hub account": { es: "Nuevo: fija lo que quieras con 📌 – jugadores, memorias, vídeos, tu equipo de CC y de Peak, potenciales perfectos o páginas enteras. Lo fijado aparece arriba en la página principal, en “For you” y en la barra superior, se puede reordenar y se sincroniza con tu cuenta del Hub", fr: "Nouveau : épingle ce que tu veux avec 📌 – joueurs, souvenirs, vidéos, ton équipe CC et Peak, potentiels parfaits ou pages entières. Les épingles apparaissent en haut de la page d’accueil, dans « For you » et dans la barre du haut, se réordonnent et se synchronisent avec ton compte Hub", pt: "Novo: fixe o que quiser com 📌 – jogadores, memórias, vídeos, seu time de CC e de Peak, potenciais perfeitos ou páginas inteiras. O que estiver fixado aparece no topo da página inicial, em “For you” e na barra superior, pode ser reordenado e sincroniza com sua conta do Hub" },
    "The main page now shows every running event in Global and Japan with time left and rewards. Click one for the details": { es: "La página principal muestra ahora todos los eventos activos de Global y Japón con el tiempo restante y las recompensas. Haz clic en uno para ver los detalles", fr: "La page d'accueil affiche maintenant tous les événements en cours sur Global et au Japon, avec le temps restant et les récompenses. Clique sur l'un d'eux pour les détails", pt: "A página inicial agora mostra todos os eventos ativos no Global e no Japão com tempo restante e recompensas. Clique em um para ver os detalhes" },
    "New: the “Fly High Hub” Android app. It reads your account at login (players, potentials, memories, coaches, diamonds, SP tickets, pity) and fills the CC simulator, Peak and the pull planner. Global only, read only: Teams → App": { es: "Nuevo: la app de Android “Fly High Hub”. Lee tu cuenta al iniciar sesión (jugadores, potentials, memories, coaches, diamantes, tickets SP, pity) y rellena el CC simulator, Peak y el planificador de tiradas. Solo Global, solo lectura: Teams → App", fr: "Nouveau : l'app Android « Fly High Hub ». Elle lit ton compte à la connexion (joueurs, potentials, memories, coaches, diamants, tickets SP, pity) et remplit le CC simulator, Peak et le planificateur de tirages. Global uniquement, lecture seule : Teams → App", pt: "Novo: o app Android “Fly High Hub”. Ele lê sua conta no login (jogadores, potentials, memories, coaches, diamantes, tickets SP, pity) e preenche o CC simulator, o Peak e o planejador de giros. Só Global, só leitura: Teams → App" },
    "Smoother Hub: “Continue where you left off” on every overview and in search, 🔗 copy the link of any page, icons on the overview tiles and a loading preview instead of a blank screen": { es: "Hub más pulido: “Continuar donde lo dejaste” en cada resumen y en la búsqueda, 🔗 copiar el enlace de cualquier página, iconos en las tarjetas y una vista de carga en vez de una pantalla vacía", fr: "Hub plus soigné : « Reprendre où tu t'es arrêté » sur chaque aperçu et dans la recherche, 🔗 copier le lien de n'importe quelle page, des icônes sur les tuiles et un aperçu de chargement au lieu d'un écran vide", pt: "Hub mais caprichado: “Continuar de onde parou” em cada visão geral e na busca, 🔗 copiar o link de qualquer página, ícones nos cartões e uma prévia de carregamento em vez de tela vazia" },
    "New menu bar at the top with every section, one look for the wiki, simulators and scanner, and ⚙️ Customize: colour, light/dark, text size, menu position and which pages you see": { es: "Nueva barra de menú arriba con todas las secciones, un mismo aspecto para wiki, simuladores y escáner, y ⚙️ Customize: color, claro/oscuro, tamaño de letra, posición del menú y qué páginas ves", fr: "Nouvelle barre de menu en haut avec toutes les sections, un même style pour le wiki, les simulateurs et le scanner, et ⚙️ Customize : couleur, clair/sombre, taille du texte, position du menu et pages affichées", pt: "Nova barra de menu no topo com todas as seções, um visual único para wiki, simuladores e scanner, e ⚙️ Customize: cor, claro/escuro, tamanho do texto, posição do menu e quais páginas você vê" },
    "New page “Videos”: explainer videos on every topic (beginners, F2P, gacha math, lineup mistakes, Match Guess, Club Contest, Peak …)": { es: "Nueva página “Videos”: videos explicativos de cada tema (principiantes, F2P, matemáticas del gacha, errores de alineación, Match Guess, Club Contest, Peak …)", fr: "Nouvelle page « Vidéos » : des vidéos explicatives sur chaque sujet (débutants, F2P, maths du gacha, erreurs d'équipe, Match Guess, Club Contest, Peak …)", pt: "Nova página “Vídeos”: vídeos explicativos sobre cada tema (iniciantes, F2P, matemática do gacha, erros de escalação, Match Guess, Club Contest, Peak …)" },
    "New: Team Scanner. Upload a lineup screenshot, the hub recognises the cards and the CC Simulator suggests improvements. Plus “My cards” for your own account": { es: "Nuevo: Team Scanner. Sube una captura de tu alineación, el hub reconoce las cartas y el CC Simulator sugiere mejoras. Además “My cards” para tu propia cuenta", fr: "Nouveau : Team Scanner. Envoie une capture de ton équipe, le hub reconnaît les cartes et le CC Simulator propose des améliorations. En plus « My cards » pour ton propre compte", pt: "Novo: Team Scanner. Envie um print da escalação, o hub reconhece as cartas e o CC Simulator sugere melhorias. Além disso “My cards” para a sua própria conta" },
    "Our own Discord server “Fly High Hub”: new videos, banners and Hub news are posted there automatically, plus the HFH bot": { es: "Nuestro propio servidor de Discord “Fly High Hub”: los nuevos videos, banners y novedades del hub se publican allí automáticamente, además del bot HFH", fr: "Notre propre serveur Discord « Fly High Hub » : nouvelles vidéos, bannières et nouveautés du hub y sont publiées automatiquement, avec le bot HFH", pt: "Nosso próprio servidor no Discord “Fly High Hub”: novos vídeos, banners e novidades do hub são postados lá automaticamente, além do bot HFH" },
    "Pull planner in the diamond calculator (several banners, pity, tickets) and a “Quick guide” with common questions on every tool page": { es: "Planificador de tiradas en la calculadora de diamantes (varios banners, pity, tickets) y una “Guía rápida” con preguntas frecuentes en cada herramienta", fr: "Planificateur de tirages dans le calculateur de diamants (plusieurs bannières, pity, tickets) et un « En bref » avec questions fréquentes sur chaque outil", pt: "Planejador de giros na calculadora de diamantes (vários banners, pity, tickets) e um “Guia rápido” com perguntas frequentes em cada ferramenta" },
    "Easier to find your way: main page with “What do you want to do?”, countdown to banner end and reset, new and reruns side by side, grouped menu": { es: "Más fácil de usar: página principal con “¿Qué quieres hacer?”, cuenta atrás hasta el fin del banner y el reinicio, nuevos y reruns separados, menú por grupos", fr: "Plus clair : page d'accueil avec « Que veux-tu faire ? », compte à rebours jusqu'à la fin de la bannière et au reset, nouveautés et reruns séparés, menu par groupes", pt: "Mais fácil de usar: página inicial com “O que você quer fazer?”, contagem até o fim do banner e o reset, novos e reruns separados, menu em grupos" },
    "Videos with the math: best CC and Peak teams, plus a video for every upcoming SP": { es: "Videos con cálculos: los mejores equipos de CC y Peak, y un video de cada SP que viene", fr: "Vidéos avec calculs : meilleures équipes CC et Peak, et une vidéo pour chaque SP à venir", pt: "Vídeos com cálculos: melhores times de CC e Peak, e um vídeo para cada SP que vem" },
    "“Download team” button in the Team Builder and the CC Simulator": { es: "Botón “Descargar equipo” en el Team Builder y en el CC Simulator", fr: "Bouton « Télécharger l'équipe » dans le Team Builder et le CC Simulator", pt: "Botão “Baixar time” no Team Builder e no CC Simulator" },
    "Events with real in-game images, Match Guess with pairings and odds": { es: "Eventos con imágenes reales del juego, Match Guess con emparejamientos y probabilidades", fr: "Événements avec de vraies images du jeu, Match Guess avec affiches et probabilités", pt: "Eventos com imagens reais do jogo, Match Guess com confrontos e chances" },
    "CC best teams searched again for 4.63.293, Peak meta recalculated": { es: "Mejores equipos de CC buscados de nuevo para 4.63.293, meta de Peak recalculado", fr: "Meilleures équipes CC recherchées à nouveau pour 4.63.293, meta Peak recalculé", pt: "Melhores times de CC buscados de novo para 4.63.293, meta do Peak recalculado" },
    "Much faster: CC Simulator 12.3 → 7.3 MB, wiki start 3 MB lighter": { es: "Mucho más rápido: CC Simulator 12,3 → 7,3 MB, inicio de la wiki 3 MB más ligero", fr: "Bien plus rapide : CC Simulator 12,3 → 7,3 Mo, accueil du wiki allégé de 3 Mo", pt: "Muito mais rápido: CC Simulator 12,3 → 7,3 MB, início da wiki 3 MB mais leve" }
  };
  const glT = (s) => Date.parse(s.length <= 10 ? s + "T06:00Z" : s + "Z") + (/:59$/.test(s) ? 6e4 : 0);
  const p2h = (n) => String(n).padStart(2, "0");
  function fmtCd(ms) {
    ms = Math.max(0, ms); const s = Math.floor(ms / 1e3), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    return (d ? d + hm().du + " " : "") + p2h(h) + ":" + p2h(m) + ":" + p2h(s % 60);
  }
  function nextReset(now) { const r = new Date(now); r.setUTCHours(6, 0, 0, 0); if (r <= now) r.setUTCDate(r.getUTCDate() + 1); return r; }
  // erste Global-Banner-Zeit je Spieler -> Rerun = späteres Banner
  function firstGl() { const f = {}; (REL ? REL.gl : []).forEach((b) => b.c.forEach((id) => { const t = glT(b.s); if (!(f[id] <= t)) f[id] = t; })); return f; }
  function homeLive(now) {
    if (!REL) return "";
    const h = hm(), f = firstGl(), tn = +now, gl = REL.gl.map((b) => ({ b, s: glT(b.s), e: glT(b.e || b.s) }));
    const row = (x, t, lbl) => { const id = x.b.c[0], c = RELC[id] || { id }, rr = f[id] < x.s;
      return `<a class="wn-row" href="#player-${id}"><img src="${img.head(id)}" alt=""><span class="wn-n"><b>${esc(relName(c))}</b><small>${esc(x.b.name[L()] || x.b.name.en || "")}</small></span><span class="wn-tag${rr ? " rr" : ""}">${rr ? h.rr : h.nw}</span><span class="wn-t"><small>${lbl}</small><b data-cd="${t}">${fmtCd(t - tn)}</b></span></a>`; };
    const on = gl.filter((x) => x.s <= tn && tn < x.e).sort((a, b) => a.e - b.e);
    const fut = gl.filter((x) => x.s > tn).sort((a, b) => a.s - b.s), nx = fut.slice(0, Math.max(3, fut.filter((x) => x.s === fut[0].s).length));   // die nächsten drei; starten mehr zugleich, alle davon
    const rs = +nextReset(now);
    return `<div class="wk-panel wk-on"><div class="wn-h"><i></i>${h.now}</div>${on.map((x) => row(x, x.e, h.ends)).join("") || `<p class="hint2">–</p>`}</div>
      <div class="wk-panel wk-next"><div class="wn-h nx">${h.next}</div>${nx.map((x) => row(x, x.s, h.starts)).join("") || `<p class="hint2">–</p>`}
        <div class="wn-mid"><small>${h.reset}</small><b data-cd="${rs}">${fmtCd(rs - tn)}</b><small class="hint2">${new Date(rs).toLocaleTimeString(LOC(), { hour: "2-digit", minute: "2-digit" })}</small></div></div>`;
  }
  // Bild im Kopf: der SP, der gerade neu im Banner ist, mit Restzeit; ohne Release-Plan der Spieler des Tages
  function heroChar(now, fallback) {
    if (!REL) return { c: fallback };
    const f = firstGl(), tn = +now, on = REL.gl.map((b) => ({ c: charBy(b.c[0]), s: glT(b.s), e: glT(b.e || b.s), nw: !(f[b.c[0]] < glT(b.s)) })).filter((x) => x.c && x.nw && x.s <= tn && tn < x.e);
    on.sort((a, b) => b.s - a.s || a.e - b.e); const nx = soonList()[0];   // nicht dieselbe Karte wie in der Kachel „Lohnt sich der nächste SP?“
    return on.find((x) => !nx || x.c.id !== nx.id) || on[0] || { c: fallback };
  }
  /* Laufende Events auf der Startseite (Wunsch Emder 15.12.2026): Global + Japan nebeneinander, Restzeit live, Belohnungs-Symbole,
     Klick öffnet dasselbe Popup wie auf der Events-Seite. Banner stehen schon in der Leiste darüber, dauerhafte Events und App-Updates fehlen hier. */
  const HEV = { de: { h: "Laufende Events", jp: "Japan", ends: "endet in", all: "Alle Events", none: "Gerade läuft kein Event.", hint: "Klick auf ein Event zeigt Ablauf und Belohnungen." },
    en: { h: "Events right now", jp: "Japan", ends: "ends in", all: "All events", none: "No event running right now.", hint: "Click an event for how it works and its rewards." },
    es: { h: "Eventos activos", jp: "Japón", ends: "termina en", all: "Todos los eventos", none: "Ahora no hay ningún evento.", hint: "Haz clic en un evento para ver cómo funciona y sus recompensas." },
    fr: { h: "Événements en cours", jp: "Japon", ends: "se termine dans", all: "Tous les événements", none: "Aucun événement en ce moment.", hint: "Clique sur un événement pour voir son déroulement et ses récompenses." },
    pt: { h: "Eventos agora", jp: "Japão", ends: "termina em", all: "Todos os eventos", none: "Nenhum evento agora.", hint: "Clique em um evento para ver como funciona e as recompensas." } };
  let hevList = { gl: [], jp: [] };
  const hevEnd = (e) => { const d = evD(e.e); return +d + (/:59$/.test(e.e) ? 6e4 : 0); };
  function hevIcons(e) {
    const seen = new Map();
    (e.sec || []).forEach((sx) => (sx.rows || []).concat(sx.total ? [[null, sx.total]] : []).forEach(([, r]) => (r || []).forEach(([id]) => { const it = EVD.items[id]; if (it && it.ic && !seen.has(id)) seen.set(id, it.r || 0); })));
    return [...seen].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([id, r]) => `<img class="r${r}" src="img/ev/it/${EVD.items[id].ic.toLowerCase()}.webp" alt="" title="${esc(evItem(id))}" loading="lazy" onerror="this.remove()">`).join("");
  }
  /* Vorschaubilder 16:9 (Wunsch Emder 15.12.: „bessere Bilder“), gebaut mit tools/events-assets/thumbs.py aus den Spielbildern.
     Events ohne eigenes Spielbild bekommen ein Bild aus Spiel-Hintergrund + Spiel-Symbolen/Spielern (k-*). */
  const HEVTH = new Set(["anniv", "bbq", "bp", "canteen", "chain", "diy", "exchange", "fate-concepts", "fate-crowcat", "fate-ksvs", "fate-rivalry", "fate-seagulls", "fate-skies", "fate-strongest", "fate-top", "freedom", "ghost", "guess", "k-duel", "k-gift", "k-national", "k-streak", "luck", "mem", "memgame", "monthly", "newyear", "practice", "pre", "pre-concepts", "pre-crowcat", "pre-seagulls", "pre-skies", "pre-strongest", "pre-top", "pt-benkei", "pt-def", "pt-dominate", "pt-fierce", "pt-mb", "pt-proud", "pt-setter", "pt-urwish", "pt-zeal", "running", "scrim", "spin", "t-beach", "t-gym", "t-winter", "takeda", "training", "wintertrial", "yaku"]);
  const HEVK = { streak: "k-streak", national: "k-national", aceduel: "k-duel", reserve: "k-duel", rogue: "k-duel", scrim: "k-duel", pre: "pre", chain: "chain", freedom: "freedom", luck: "luck" };
  function hevThumb(e) {
    const art = evArt(e);
    if (art && HEVTH.has(art)) return `img/ev/th/${art}.webp`;
    if (HEVK[e.k]) return `img/ev/th/${HEVK[e.k]}.webp`;
    if (e.k === "sp" && e.bg) return `img/ev/bg/sp${e.bg}.webp`;
    return art ? `img/ev/art/${art}.webp` : e.k === "common" || e.k === "periodic" ? "img/ev/th/k-gift.webp" : `img/ev/bg/${evBg(e)}.webp`;
  }
  function homeEvents(now) {
    if (!EVD) return "";
    const h = HEV[L()] || HEV.en, t = evT(), tn = +now;
    const col = (reg) => {
      const ls = evList(reg, false).filter((e) => !["banner", "update", "expire"].includes(e.k) && e.e < "2040" && +evD(e.s) <= tn && hevEnd(e) > tn).sort((a, b) => hevEnd(a) - hevEnd(b));
      hevList[reg] = ls;
      const rows = ls.map((e, i) => {
        const c = e.char && evC(e.char), pic = hevThumb(e), end = hevEnd(e);
        const nm = e.k === "luck" && c ? evCN(c) : (evTxt(e.n) || t.k[e.k] || e.k);
        const kn = t.k[e.k] || e.k, sub = (kn.toLowerCase() === nm.toLowerCase() ? t.since(evFmt(e.s).slice(0, 5)) : kn) + (c && e.k !== "luck" ? " · " + evCN(c) : "");
        return `<a class="hev-row k-${e.k}" href="#events" data-hev="${reg}:${i}"><span class="hev-pic" style="background-image:url(${pic})">${c ? `<img src="${img.head(c.id)}" alt="">` : ""}</span>
          <span class="wn-n"><b>${esc(nm)}</b><small>${esc(sub)}</small></span><span class="hev-it">${hevIcons(e)}</span>
          <span class="wn-t"><small>${h.ends}</small><b data-cd="${end}">${fmtCd(end - tn)}</b></span></a>`; }).join("");
      return `<div class="hev-col"><div class="wn-h"><i></i>${reg === "jp" ? "🇯🇵 " + h.jp : "🌍 Global"} <small>${ls.length}</small></div>${rows || `<p class="hint2">${h.none}</p>`}${ls.length > 3 ? `<button type="button" class="h-btn quiet s hev-all${ls.length > 5 ? "" : " ph"}" data-hevall="${ls.length}" aria-expanded="false">${hx().all(ls.length)} ▾</button>` : ""}</div>`;
    };
    return `<div class="wk-panel hev"><h2 class="wk-h2">${h.h}</h2><p class="hint2" style="margin-top:0">${h.hint} ${esc(t.tz(evTz()))}</p>
      <div class="hev-cols">${col("gl")}${col("jp")}</div><p>${a("events", h.all + " →")}</p></div>`;
  }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-hevall]"); if (!b) return;
    const on = b.parentNode.classList.toggle("open"); b.setAttribute("aria-expanded", String(on)); b.textContent = on ? hx().less + " ▴" : hx().all(b.dataset.hevall) + " ▾"; });
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("#tab-wiki [data-hev]"); if (!b) return; e.preventDefault();
    const [reg, i] = b.dataset.hev.split(":"), ev = hevList[reg] && hevList[reg][+i]; if (!ev) return;
    const keep = evReg; evReg = reg; try { evPopup([ev]); } finally { evReg = keep; } });
  function homeUpcoming(now) {
    if (!REL) return "";
    const h = hm(), t = w(), f = firstGl(), tn = +now;
    const dayBox = (ms) => { const d = new Date(ms); return `<span class="wu-d"><b>${d.getDate()}</b><small>${d.toLocaleDateString(LOC(), { month: "short" }).replace(".", "")}</small></span>`; };
    // Kalendertage in der Zeitzone des Besuchers (passt zum Datum links und zum Countdown oben)
    const day0 = (x) => { const d = new Date(x); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
    const inD = (ms) => h.inD(Math.round((day0(ms) - day0(tn)) / 864e5));
    const nw = soonList().slice(0, 5).map((c) => { const g = glDate(c), ms = glT(g.slice(0, 10)), est = !c.gl;
      return `<div class="wu-row">${dayBox(ms)}${relHead(c)}<span class="wu-r"><span class="wn-tag">${c.r || "SP"}</span><small>${est ? `<i class="wk-est" title="${esc(t.est)}">≈ ${inD(ms)}</i>` : inD(ms)}</small></span></div>`; }).join("");
    const rr = REL.gl.filter((b) => glT(b.s) > tn && b.c.some((id) => f[id] < glT(b.s))).sort((a, b) => a.s < b.s ? -1 : 1).slice(0, 5).map((b) => { const ms = glT(b.s), id = b.c.find((x) => f[x] < ms), c = RELC[id] || { id };
      return `<div class="wu-row">${dayBox(ms)}${relHead(c)}<span class="wu-r"><span class="wn-tag rr">${h.rr}</span><small>${inD(ms)}</small></span></div>`; }).join("");
    // Kommende Events stehen seit 23.12.2026 hier mit drin (vorher eigener Kasten, der die Banner von links noch einmal aufzählte)
    const ev = evSoon(40).filter((e) => e.k !== "banner").slice(0, 4).map((e) => { const ms = +evD(e.s);
      return `<div class="wu-row">${dayBox(ms)}<a class="wk-bc" href="#events">${esc(evTxt(e.n) || evT().k[e.k])}</a><span class="wu-r"><span class="hint2">${esc(evT().k[e.k])}</span><small>${inD(ms)}</small></span></div>`; }).join("");
    const rt = new Date(+nextReset(now)).toLocaleTimeString(LOC(), { hour: "2-digit", minute: "2-digit" });
    return `<div class="wk-panel"><h2 class="wk-h2">${h.up}</h2><p class="hint2" style="margin-top:0">${h.upNote(rt)}</p>
      <div class="wk-cols wk-up"><div><div class="wu-h">${h.newC}</div>${nw}</div><div><div class="wu-h rr">${h.rrC}</div>${rr || `<p class="hint2">${h.noRr}</p>`}${ev ? `<div class="wu-h ev">${evT().futH}</div>${ev}` : ""}</div></div>
      <p>${a("releases", t.rel + " →")} · ${a("banners", t.allBan + " →")}${ev ? ` · ${a("events", evT().futH + " →")}` : ""}</p></div>`;
  }
  /* Club Contest auf der Startseite (17.12.2026, Emder: „auf der Startseite anzeigen, welche Schule gerade in CC Global ist“):
     Gegner-Schule dieser Woche mit Stufe-10-Aufstellung, dazu die nächste. Rechnung wie renderCC (CC_ORDER, ccAt, Wechsel montags). */
  const HCC = { de: { h: "Club Contest diese Woche (Global)", vs: "Gegner", next: "Danach", from: "ab", all: "Reihenfolge & Aufstellungen", sim: "Im Simulator testen" },
    en: { h: "Club Contest this week (Global)", vs: "Opponent", next: "Up next", from: "from", all: "Order & lineups", sim: "Test in the simulator" },
    es: { h: "Club Contest esta semana (Global)", vs: "Rival", next: "Después", from: "desde", all: "Orden y alineaciones", sim: "Probar en el simulador" },
    fr: { h: "Club Contest cette semaine (Global)", vs: "Adversaire", next: "Ensuite", from: "dès le", all: "Ordre et compositions", sim: "Tester dans le simulateur" },
    pt: { h: "Club Contest nesta semana (Global)", vs: "Adversário", next: "Depois", from: "a partir de", all: "Ordem e escalações", sim: "Testar no simulador" } };
  // Coach-Bilder zeigen die ganze Figur. Für runde Bildchen: Ausschnitt um das Gesicht (Breite, links, oben in % des Kreises).
  // Neue Coaches ohne Eintrag bekommen den Ausschnitt oben Mitte.
  const COACH_FACE = { 1: [181, -44, 0], 2: [181, -38, -28], 3: [163, -33, -43], 4: [181, -40, 0], 5: [181, -39, -21], 6: [180, -53, -31], 7: [188, -27, 0], 8: [146, -22, 0] };
  function coachFace(id) { const f = COACH_FACE[id] || [180, -40, -8]; return `width:${f[0]}%;left:${f[1]}%;top:${f[2]}%`; }
  function homeCC(now) {
    try {
      const x = HCC[L()] || HCC.en, cur = ccAt(now), nx = (cur + 1) % 8, nd = ccWeekStart(now, 1);
      const s = CC_ORDER[cur], co = D.coaches.find((c) => c.school === s), top = CC_BOSS[cur][CC_BOSS[cur].length - 1][2].map((id) => charBy(id)).filter(Boolean);
      const days = Math.max(0, Math.ceil((nd - now) / 864e5));
      return `<div class="wk-panel wk-homecc"><div class="wn-h tl">🏐 ${x.h}</div>
          <a class="hc-s" href="#clubcontest">${co ? `<span class="hc-co"><img src="${img.coach(co.id)}" alt="" style="${coachFace(co.id)}"></span>` : ""}<span><small>${x.vs}</small><b>${esc(sName(s))}</b></span></a>
          <a class="wk-sch-heads" href="#clubcontest" aria-label="${esc(x.all)}">${top.map((c) => `<img class="head r-${c.rarity}" src="${img.head(c.id)}" alt="" title="${esc(cName(c))}">`).join("")}</a>
          <p class="hc-nx">${x.next} · ${x.from} ${fmtD(nd)} (${hm().inD(days)}): <b>${esc(sName(CC_ORDER[nx]))}</b></p>
          <span class="hc-links"><a class="h-chip" href="/#cc/lineup" target="_top">${x.sim} →</a><a class="h-chip" href="#clubcontest">${x.all} →</a></span></div>`;
    } catch (e) { return ""; }
  }
  function homeTools(u0, now) {
    const h = hm(), x = hx(), k = h.tk, lab = (id, d) => { const el = document.getElementById(id); return el ? el.textContent : d; };
    const nx = soonList()[0], nxN = nx ? relName(nx) : ""; let school = "", foe = 5204;   // Kachel Club Contest: Name und ein Spieler der Schule, gegen die es diese Woche geht
    try { const i = ccAt(now), last = CC_BOSS[i][CC_BOSS[i].length - 1][2].map((id) => charBy(id)).filter((c) => c && ![1101, 1102, 1104].includes(c.id)); school = sName(CC_ORDER[i]); foe = (last.find((c) => c.rarity === "UR") || last[0] || { id: foe }).id; } catch (e) {}
    // [Adresse, 1 = im Hub öffnen / 2 = Chat, Frage, ein Satz, Bild]
    const big = [["/#cc/best-team", 1, x.cc[0], x.cc[1](school), foe], ["/#peak/meta", 1, x.pk[0], x.pk[1], 5205], ["/#scan/team", 1, k.scan[0], k.scan[1], 1704]];
    const small = [nx ? ["#player-" + nx.id, 0, k.sp[0], k.sp[1](nxN), nx.id] : null, ["#events", 0, k.soon[0], k.soon[1], 5502], ["#teambuilder", 0, k.tb[0], h.td.tb, 5501],
      ["#diamanten", 0, k.dia[0], h.td.dia, 1101], ["bot", 2, k.bot[0], k.bot[1], 1102], ["#exercising", 0, k.ex[0], h.td.ex, 1104]].filter(Boolean);
    const more = [["videos", "Videos"], ["tierlist", lab(u0.tl, "Tier List")], ["gacha", lab("tabGacha", "Gacha")], ["releases", w().rel], ["banners", w().banners], ["codes", w().codes], ["clubcontest", w().cc]];
    const tile = (cls) => ([href, top, ti, d, pic]) => `<a class="wk-tile ${cls}" href="${top === 2 ? "#" : href}"${top === 1 ? ` target="_top"` : top === 2 ? ` data-askbot` : ""} title="${esc(d)}"><img src="${img.half(pic)}" alt="" loading="lazy"><b>${esc(ti)}</b><span>${esc(d)}</span></a>`;
    return `<div class="wk-panel wk-tasks"><h2 class="wk-h2">${h.tasksH}</h2><div class="wk-tiles">${big.map(tile("big")).join("")}</div><div class="wk-tiles six">${small.map(tile("sm")).join("")}</div>
      <p class="wk-more"><span class="hint2">${h.more}:</span> ${more.map(([x, l]) => `<a class="h-chip" href="#${x}">${esc(l)}</a>`).join("")}</p></div>`;
  }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-askbot]"); if (!b) return; e.preventDefault();
    try { const c = parent.document.querySelector(".chatbtn"); if (c) c.click(); } catch (x) {} });
  function homeNews() {
    const h = hm(), de = L() === "de";
    return `<div class="wk-panel"><h2 class="wk-h2">${h.news}</h2><ul class="wk-news">${[...NEWS_SITE.map(([d, x]) => [d, x[L()] || x.en]), ...HUBNEWS.map(([d, tde, ten]) => [d, de ? tde : (HUBNEWS_TR[ten] || {})[L()] || ten])].sort((x, y) => x[0] < y[0] ? 1 : x[0] > y[0] ? -1 : 0).slice(0, 5).map(([d, x]) => `<li><span class="nw">${fmtD(dOf(d))}</span>${esc(x)}</li>`).join("")}</ul></div>`;
  }
  // Eigener Discord-Server "Fly High Hub" (13.12.2026): dauerhafter Einladungslink vom Bot (tools/server-setup.js)
  const DISCORD = "https://discord.gg/bn7TNdfJxw";
  function homeDiscord() {
    const [ti, d, b] = hm().dc;
    return `<div class="wk-panel wk-dc"><div><h2 class="wk-h2">💬 ${esc(ti)}</h2><p class="hint2" style="margin:0">${esc(d)}</p></div><a class="btn" href="${DISCORD}" target="_blank" rel="noopener">${esc(b)} →</a></div>`;
  }
  // HFH Client als Download direkt auf der Startseite (Emder 16.12.2026). Version/Größe liest die Kachel aus /client/download/ (eine Quelle).
  const CLIENT_ZIP = "https://2-29-190-1.sslip.io/hfh-client/stable/HFH-Client-latest.zip";
  let clientMeta = null;
  function homeClient() {
    const [ti, d, b, m] = hm().cl;
    return dlCard("🖥️", ti, d, "data-clmeta", clientMeta || "Windows 10/11 · LDPlayer 9/14", `<a class="h-btn" href="${CLIENT_ZIP}" rel="noopener">⬇ ${esc(b)}</a>`, "/client/download/", m);
  }
  const dlCard = (ic, ti, d, meta, mt, btn, href, m) => `<div class="wk-panel wk-cl${ic === "📱" ? " wk-apk" : ""}"><i aria-hidden="true">${ic}</i><div class="wk-cl-t"><h2>${esc(ti)}</h2><p>${esc(d)}</p><p class="wk-cl-m" ${meta}>${esc(mt)}</p></div>
      <div class="h-btns">${btn}<a class="h-btn quiet" href="${href}" target="_top">${esc(m)} →</a></div></div>`;
  // Handy-App direkt unter dem Windows-Client (Emder 19.12.2026): Version/Größe aus /app/update.json, Text de/en (andere Sprachen nehmen en)
  const APP_TXT = {
    de: ["Fly High Hub App für Android", "Für alle ohne PC: Anzeige im Spiel (Peak-Gewinnchance, CC-Punkte, Ukai-Buff, Specialty-Symbole), Match-Verlauf, Erinnerungen und dein Konto im Hub.", "Herunterladen", "Einrichtung & Hilfe"],
    en: ["Fly High Hub app for Android", "For everyone without a PC: overlay in the game (Peak win chance, CC score, Ukai buff, specialty icons), match history, reminders and your account in the Hub.", "Download", "Setup & help"] };
  let appMeta = null;
  function homeApp() {
    const [ti, d, b, m] = APP_TXT[L()] || APP_TXT.en;
    return dlCard("📱", ti, d, "data-apmeta", appMeta || "APK · Android 5+", `<a class="h-btn" href="/app/Fly-High-Hub.apk" download="Fly-High-Hub.apk">⬇ ${esc(b)}</a>`, "/scan/", m);
  }
  function homeAppMeta(root) {
    const put = () => root.querySelectorAll("[data-apmeta]").forEach((el) => { el.textContent = appMeta; });
    if (appMeta) return put();
    fetch("/app/update.json", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((j) => {
      if (!j || !j.versionName) return;
      const v = String(j.versionName).replace(/[^\w.]/g, ""), mb = +j.size > 0 ? " · " + (j.size / 1048576).toFixed(1) + " MB" : "";
      appMeta = `v${v}${mb} · APK · Android 5+`; put();
    }).catch(() => {});
  }
  function homeClientMeta(root) {
    const put = () => root.querySelectorAll("[data-clmeta]").forEach((el) => { el.textContent = clientMeta; });
    if (clientMeta) return put();
    fetch("/client/download/").then((r) => r.ok ? r.text() : "").then((t) => {
      const v = (t.match(/id="ver">([^<]+)</) || [])[1], sz = (t.match(/id="size">([^<]+)</) || [])[1];
      if (!v) return; clientMeta = `v${v}${sz ? " · " + sz : ""} · Windows 10/11 · LDPlayer 9/14`; put();
    }).catch(() => {});
  }
  function homeFoot() {
    let z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (x) {}
    return `<p class="wk-foot">${esc(hm().foot(REL ? fmtD(dOf(REL.made)) : "–", z.replace(/_/g, " ") || "UTC"))} · <a href="${DISCORD}" target="_blank" rel="noopener">Discord</a> · <a href="/legal/" target="_blank" rel="noopener">${hm().legal || "Privacy & terms"}</a></p>`;
  }
  let homeTick = null;
  function homeTimer(root) {
    clearInterval(homeTick);
    homeTick = setInterval(() => {
      if (!root.isConnected) return clearInterval(homeTick);
      if (!root.offsetParent) return;
      let done = false; const tn = Date.now();
      root.querySelectorAll("[data-cd]").forEach((el) => { const ms = +el.dataset.cd - tn; if (ms <= 0) done = true; el.textContent = fmtCd(ms); });
      if (done) { clearInterval(homeTick); setTimeout(renderHome, 1500); }
    }, 1000);
  }

  function dayPick(arr) { const d = new Date(), k = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); return arr[(k * 2654435761 >>> 0) % arr.length]; }
  function renderHome() {
    const root = $("#tab-wiki"); if (!root) return;
    const t = w(), u0 = u(), now = new Date();
    const total = CHARS.length + MEMS.length + D.coaches.length + SCHOOLS.length + D.bonds.length + COLL.length;
    const today0 = new Date().toISOString().slice(0, 10);
    // Neueste Spieler: nach erstem Banner in Japan (nur schon erschienene); ohne Release-Plan nach Nummer
    const newest = REL ? Object.values(RELC).filter((c) => c.jp && c.jp <= today0 && charBy(c.id)).sort((x, y) => x.jp < y.jp ? 1 : x.jp > y.jp ? -1 : y.id - x.id).slice(0, 12).map((c) => charBy(c.id))
      : CHARS.filter((c) => c.rarity === "SP").sort((x, y) => y.id - x.id).slice(0, 12);
    const fp = dayPick(CHARS.filter((c) => c.rarity === "SP" || c.rarity === "UR")), [fn, fv] = nameParts(fp);
    const s1 = fp.skills.S4 || fp.skills.S1;
    const cats = [["players", t.players, CHARS.length, "ic_WS"], ["memories", t.memories, MEMS.length, "orb_UR"], ["coaches", t.coaches, D.coaches.length, "ic_coach"],
      ["schools", t.schools, SCHOOLS.length, "ic_block"], ["bonds", t.bonds, D.bonds.length + COLL.length, "ic_cheer"], ["banners", t.banners, banners("gl").length, "orb_SP"], ["releases", t.rel, REL ? REL.chars.length : 0, "ic_rotate"], ["codes", t.codes, CODESN, "ic_add"]];
    const x = hx(), he = heroChar(now, fp), [hn, hv0] = nameParts(he.c);
    const wide = matchMedia("(min-width: 1700px)").matches;   // großer Bildschirm: Neuigkeiten neben Video und Downloads statt ganz unten
    root.innerHTML = `<div class="wk-hero"><div class="wk-hero-t"><div class="eyebrow">HAIKYU!! FLY HIGH</div><h1>${t.welcome}</h1><p><span>${t.intro}</span> <b>${hm().intro2}</b></p>
        <div class="h-btns"><a class="h-btn main l" href="/#me/for-you" target="_top">${x.go}</a><a class="h-btn pc" href="/client/download/" target="_top">🖥️ ${x.cl}</a>${/Android/i.test(navigator.userAgent) ? `<a class="h-btn ph" href="/#scan/app" target="_top">📱 App</a>` : ""}</div></div>
        <a class="wk-hero-c" href="#player-${he.c.id}" title="${esc(cName(he.c))}"><span class="wk-hero-n"><small>${he.e ? x.ban : t.featured}</small><b>${esc(hn)}</b>${hv0 ? `<i>${esc(hv0)}</i>` : ""}${he.e ? `<em>${hm().ends} <b data-cd="${he.e}">${fmtCd(he.e - now)}</b></em>` : ""}</span><img class="wk-hero-img" src="${img.half(he.c.id)}" alt=""></a></div>
      ${homeTools(u0, now)}
      <div class="wk-week">${homeCC(now)}${homeLive(now)}</div>
      <div class="wk-first${wide ? " drei" : ""}"><div class="wk-vidtop"></div><div class="wk-dl">${homeClient()}${homeApp()}</div>${wide ? homeNews() : ""}</div>
      ${homeEvents(now)}
      ${homeUpcoming(now)}
      <div class="wk-vidslot"></div>
      <div class="wk-cathead"><h2 class="wk-h2">${t.cats}</h2><span class="hint2">${t.articles(total)}</span><button type="button" class="h-btn s" data-random>🎲 ${t.random}</button></div>
      <div class="wk-cats">${cats.map(([h, l, n, ic]) => `<a class="wk-cat" href="#${h}"><img src="${ui(ic)}" alt=""><b>${esc(l)}</b><span>${nf(n)}</span></a>`).join("")}</div>
      <div class="wk-cols">
        <div class="wk-panel"><h2 class="wk-h2">${t.featured}</h2>
          <div class="wk-feat"><a href="#player-${fp.id}" class="pcard3 wk-pc"><img class="pc-bg" src="${ui("card_" + fp.rarity)}" alt=""><img class="pc-img" src="${img.photo(fp.id)}" alt="">
            <span class="pc-spec">${fp.specialty.map((sp) => specIc(sp, "pc-sp")).join("")}</span>${posIc(fp.pos, "pc-pos")}<span class="pc-name">${esc(fn)}${fv ? `<small>(${esc(fv)})</small>` : ""}</span></a>
          <div><p class="wk-lead" style="margin-top:0">${t.leadP(esc(cName(fp)), fp.rarity, esc(posN(fp.pos)), sLink(fp.school), fp.specialty.map((s) => esc(specN(s))).join(", "))}</p>
            ${s1 ? `<div class="skh"><b>${esc(gt(s1.name || ""))}</b>${tags(s1)}</div><div class="desc">${fill(s1.desc, s1.params, maxLv(s1.params) - 1)}</div>` : ""}
            <div class="wk-feat-more">${["S1", "S2", "S3", "S4"].map((k) => [k, fp.skills[k]]).filter(([, x]) => x && x !== s1).map(([k, x]) => `<div class="skh"><span class="hint2">${esc(u0.skill)} ${k.slice(1)}</span><b>${esc(gt(x.name || ""))}</b>${tags(x)}</div>`).join("")}</div>
            <p>${a("player-" + fp.id, t.readMore + " →")}</p></div></div></div>
        <div class="wk-panel"><h2 class="wk-h2">${t.recentBan}</h2><table class="wk-tbl wk-ban kurz">${banners("gl").filter((b) => b.s <= now).slice(0, 6).map((b) => banRow(b, now, 3)).join("")}</table><p>${a("banners", t.allBan + " →")}</p></div>
      </div>
      <div class="wk-panel"><h2 class="wk-h2">${t.latest}${REL ? ` <small class="wk-sm">🇯🇵 ${t.jp}</small>` : ""}</h2>${REL ? `<div class="heads2 wk-heads wk-new">${newest.map((c) => headCard(c, `data-go="player-${c.id}"`, `<span class="hc-date">${dOf(RELC[c.id].jp).toLocaleDateString(LOC(), { day: "2-digit", month: "2-digit", year: "2-digit" })}</span>`)).join("")}</div>` : heads(newest)}</div>
      ${wide ? "" : homeNews()}
      ${homeDiscord()}
      ${homeFoot()}`;
    { const hv = evVid("home"), slot = root.querySelector(".wk-vidslot"); if (hv && slot) { slot.outerHTML = hv; root.querySelectorAll(".ev-vid[open]").forEach((d) => d.removeAttribute("open")); } }
    { const tv = evVid("home-top"), top = root.querySelector(".wk-vidtop"); if (top) top.outerHTML = tv || ""; }   // Willkommensvideo gleich unter dem Kopf, offen
    homeClientMeta(root);
    homeAppMeta(root);
    homeClip(root);
    homeTimer(root);
  }
  // Handy (13.12.2026): lange Kästen der Startseite erst gekürzt zeigen, „Mehr anzeigen“ klappt sie auf (nichts wird entfernt)
  function homeClip(root) {
    if (innerWidth > 760) return;
    const lab = { de: "Mehr anzeigen", en: "Show more", es: "Ver más", fr: "Voir plus", pt: "Ver mais" }[L()] || "Show more";
    root.querySelectorAll(".wk-panel:not(.wk-tasks):not(.ev-vid):not(.wk-dc):not(.wk-cl):not(.hev):not(.wk-homecc):not(.wk-on):not(.wk-next)").forEach((p) => {   // einzeln: eine Liste in :not() kennen ältere Handys nicht
      if (p.getBoundingClientRect().height < 420) return;
      p.classList.add("wk-clip");
      const b = document.createElement("button"); b.type = "button"; b.className = "wk-clipb"; b.textContent = lab + " ▾";
      b.addEventListener("click", () => { p.classList.remove("wk-clip"); b.remove(); });
      p.appendChild(b);
    });
  }

  /* ---------------------------------------------------------------- Kategorie: Schulen */
  function renderSchools() {
    const root = $("#tab-schools"); if (!root) return;
    const t = w();
    root.innerHTML = `<p class="wk-intro">${t.schoolsIntro}</p><div class="wk-schools">${SCHOOLS.map((s) => {
      const pl = CHARS.filter((c) => c.school === s), co = D.coaches.find((c) => c.school === s), sb = D.schools[s];
      return `<a class="wk-school" href="#school-${slug(s)}"><div class="wk-sch-h">${co ? `<img src="${img.coach(co.id)}" alt="">` : ""}<div><b>${esc(sName(s))}</b><span>${t.count(pl.length)}${co ? " · " + esc(gt(co.name)) : ""}</span></div></div>
        <div class="wk-sch-heads">${pl.slice(0, 7).map((c) => `<img class="head r-${c.rarity}" src="${img.head(c.id)}" alt="">`).join("")}</div>
        ${sb ? `<p>${esc(gt(sb))}</p>` : `<p class="hint2">${t.noBonus}</p>`}</a>`; }).join("")}</div>`;
  }

  /* ---------------------------------------------------------------- Kategorie: Bonds */
  let bq = "", bkind = "dep";
  function renderBonds() {
    const root = $("#tab-bonds"); if (!root) return;
    const t = w(), q = bq.toLowerCase();
    const hit = (name, ids) => !q || name.toLowerCase().includes(q) || ids.some((i) => { const c = charBy(+i); return c && (cName(c) + " " + c.name).toLowerCase().includes(q); });
    const dep = D.bonds.filter((b) => hit(gt(b.name) + " " + b.name, b.chars)), col = COLL.filter((b) => hit(Object.values(b.name || {}).join(" "), Object.keys(b.chars || {})));
    const mini = (ids) => `<div class="wk-mini">${ids.map((i) => charBy(+i)).filter(Boolean).map((x) => `<img class="head r-${x.rarity}" src="${img.head(x.id)}" alt="" title="${esc(cName(x))}">`).join("")}</div>`;
    const rows = bkind === "dep" ? dep.map((b) => `<a class="wk-brow" href="#bond-${b.id}"><b>${bondN(b)}</b>${mini(b.chars)}</a>`) : col.map((b) => `<a class="wk-brow" href="#collection-${b.id}"><b>${collN(b)}</b>${mini(Object.keys(b.chars))}</a>`);
    root.innerHTML = `<p class="wk-intro">${t.bondsIntro}</p><div class="wk-bar"><div class="tabs2"><button type="button" data-bk="dep" class="${bkind === "dep" ? "on" : ""}">${t.depBonds} (${dep.length})</button><button type="button" data-bk="col" class="${bkind === "col" ? "on" : ""}">${t.collBonds} (${col.length})</button></div>
      <input class="fsearch" type="search" data-bq value="${esc(bq)}" placeholder="${t.search}"></div><div class="wk-blist">${rows.join("") || `<p class="hint2">${t.none}</p>`}</div>`;
  }

  /* ---------------------------------------------------------------- Kategorie: Banner */
  let byear = "", breg = "gl";
  const regTabs = (cur, attr, withCmp) => `<div class="tabs2">${(withCmp ? [["cmp", w().cmp]] : []).concat([["gl", w().gl], ["jp", w().jp]]).map(([k, l]) => `<button type="button" data-${attr}="${k}" class="${cur === k ? "on" : ""}">${esc(l)}</button>`).join("")}</div>`;
  // Banner & Release-Plan auf einer Seite (17.12.2026, Emder: „banners und release plan weiß ich nicht wirklich was der unterschied
  // ist … soll das wie bei events auch einen schalter bekommen der predictions anzeigt“). Der Release-Plan war dieselbe Bannerliste
  // plus Schätzungen (JP-Datum + Abstand): die stehen jetzt hinter dem Schalter „Predictions“. #releases leitet hierher.
  let bpred = (() => { try { return localStorage.getItem("hfh:banPred") === "1"; } catch (x) { return false; } })();
  const BPT = { de: { pred: "Predictions", tip: (l) => `Zeigt, wann Japan-Karten voraussichtlich nach Global kommen (japanisches Datum + ${l} Tage)`, soonH: "Kommt nach Global", all: "Alle Charaktere: Japan und Global im Vergleich", ban: "Banner", img: "Zeitplan als Bild", imgWait: "Bild wird erstellt …", imgBad: "Das Bild konnte nicht erstellt werden.", none: "Gerade ist nichts angekündigt oder geschätzt." },
    en: { pred: "Predictions", tip: (l) => `Shows when Japan cards are expected on Global (Japanese date + ${l} days)`, soonH: "Coming to Global", all: "All characters: Japan and Global compared", ban: "Banners", img: "Download timeline image", imgWait: "Creating image …", imgBad: "Could not create the image.", none: "Nothing announced or estimated right now." },
    es: { pred: "Predicciones", tip: (l) => `Muestra cuándo se esperan en Global las cartas de Japón (fecha japonesa + ${l} días)`, soonH: "Llegan a Global", all: "Todos los personajes: Japón y Global comparados", ban: "Banners", img: "Descargar calendario", imgWait: "Creando imagen …", imgBad: "No se pudo crear la imagen.", none: "Ahora mismo no hay nada anunciado ni estimado." },
    fr: { pred: "Prévisions", tip: (l) => `Montre quand les cartes du Japon sont attendues sur Global (date japonaise + ${l} jours)`, soonH: "Bientôt sur Global", all: "Tous les personnages : Japon et Global comparés", ban: "Bannières", img: "Télécharger le calendrier", imgWait: "Création de l'image …", imgBad: "Impossible de créer l'image.", none: "Rien d'annoncé ni d'estimé pour l'instant." },
    pt: { pred: "Previsões", tip: (l) => `Mostra quando as cartas do Japão devem chegar ao Global (data japonesa + ${l} dias)`, soonH: "Chegando ao Global", all: "Todos os personagens: Japão e Global comparados", ban: "Banners", img: "Baixar calendário", imgWait: "Criando imagem …", imgBad: "Não foi possível criar a imagem.", none: "Nada anunciado ou estimado no momento." } };
  const bpT = () => BPT[L()] || BPT.en;
  function relTable(ls, now) {
    const t = w();
    return `<table class="wk-tbl wk-rel"><tr><th>${t.players}</th><th>${t.rarity}</th><th>🇯🇵 ${t.jp}</th><th>🌍 ${t.gl}</th><th>${t.lag}</th></tr>${ls.map((c) => {
      const g = glDate(c), fut = g && g >= now; return `<tr class="${fut ? "fut" : ""}"><td>${relHead(c)}</td><td>${orb(c.r, "orb-s")} ${c.r}</td><td class="nw">${relDateCell(c, "jp")}</td><td class="nw">${relDateCell(c, "gl")}</td><td class="nw">${c.jp && g ? t.days(daysBetween(c.jp, g)) : "–"}</td></tr>`; }).join("")}</table>`;
  }
  function renderBanners() {
    const root = $("#tab-banners"); if (!root) return;
    const t = w(), p = bpT(), now = new Date(), all = banners(breg), years = [...new Set(all.map((b) => b.s.getFullYear()))];
    const ls = all.filter((b) => !byear || b.s.getFullYear() === +byear);
    // 22.12.2026: die laufenden Banner stehen oben, sonst liegen sie unter allen angekündigten
    const run = byear ? [] : ls.filter((b) => b.s <= now && now <= b.e).sort((a, b) => a.e - b.e);
    const sw = REL && breg === "gl" ? `<button type="button" class="ev-predsw${bpred ? " on" : ""}" data-bpred title="${esc(p.tip(LAG))}" aria-pressed="${bpred}"><span class="sw"></span>${p.pred}</button>` : "";
    let pred = "";
    if (REL && bpred && breg === "gl") {
      const day = now.toISOString().slice(0, 10), cmp = Object.values(RELC).filter((c) => c.jp || c.gl);
      const soon = cmp.filter((c) => (glDate(c) || "") >= day).sort((x, y) => glDate(x) < glDate(y) ? -1 : 1);
      const rest = cmp.slice().sort((x, y) => (glDate(y) || "9") < (glDate(x) || "9") ? -1 : 1);
      pred = `<div class="wk-panel wk-pred" style="padding:0;overflow-x:auto"><h2 class="wk-h2" style="margin:12px 14px 4px">🔮 ${p.soonH} <small class="wk-sm">${soon.length}</small></h2>${soon.length ? relTable(soon, day) : `<p class="hint2" style="margin:8px 14px">${p.none}</p>`}
        <p class="hint2" style="margin:8px 14px">${t.relNote(fmtD(dOf(REL.made)), LAG)}</p>
        <details class="wk-predall" style="margin:0 14px 12px"><summary>${p.all} (${rest.length})</summary><div style="overflow-x:auto">${relTable(rest, day)}</div></details></div>
        ${run.length ? "" : `<h2 class="wk-h2">${p.ban}</h2>`}`;
    }
    const tbl = (rows) => `<div class="wk-panel" style="padding:0"><table class="wk-tbl wk-ban"><tr><th>${t.from} – ${t.to}</th><th>${t.title}</th><th>${t.players}</th></tr>${rows.map((b) => banRow(b, now)).join("")}</table></div>`;
    root.innerHTML = `<p class="wk-intro">${t.bannersIntro}</p><div class="wk-bar">${REL ? regTabs(breg, "breg") : ""}${sw}${REL && breg === "gl" ? `<button type="button" class="btn small" data-btimg>📥 ${p.img}</button>` : ""}<select class="fselect" data-by><option value="">${t.allYears}</option>${years.map((y) => `<option${String(y) === byear ? " selected" : ""}>${y}</option>`).join("")}</select><span class="count">${ls.length}</span></div>${pred}
      ${run.length ? `<h2 class="wk-h2">${hm().now}</h2>${tbl(run)}<h2 class="wk-h2">${p.ban}</h2>` : ""}${tbl(ls)}`;
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("#tab-banners [data-bpred]"); if (!b) return; bpred = !bpred; try { localStorage.setItem("hfh:banPred", bpred ? "1" : "0"); } catch (x) {} renderBanners(); });

  // Banner-Zeitplan als Bild (lib/bantimeline.js, erst beim Klick geladen)
  let btlP = null;
  const btl = () => btlP || (btlP = window.HFH_BANTL ? Promise.resolve(window.HFH_BANTL) : new Promise((res, rej) => { const s = document.createElement("script"); s.src = "lib/bantimeline.js?v=2"; s.onload = () => res(window.HFH_BANTL); s.onerror = () => { btlP = null; rej(new Error("bantimeline")); }; document.head.appendChild(s); }));
  async function bannerImage(btn) {
    const p = bpT(), label = btn.textContent;
    btn.disabled = true; btn.textContent = p.imgWait;
    try {
      const lib = await btl(), d = new Date(), pad = (n) => String(n).padStart(2, "0");
      const r = await lib.draw(lib.model(REL, `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, LAG), { lang: L(), locale: LOC(), photo: img.photo, ui, rarity: (id) => (charBy(id) || RELC[id] || {}).rarity || (RELC[id] || {}).r,
        names: (id) => { const c = RELC[id], n = (c || {}).n || {}; return n[L()] || n.en || relName({ id, n }); } });
      const blob = await new Promise((res) => r.canvas.toBlob(res, "image/png"));
      if (!blob) throw new Error("toBlob");
      const a = document.createElement("a"), url = URL.createObjectURL(blob);
      a.href = url; a.download = r.file; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      btn.textContent = label;
    } catch (e) { console.warn("bannerImage", e); btn.textContent = p.imgBad; }
    btn.disabled = false;
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("#tab-banners [data-btimg]"); if (b) bannerImage(b); });

  /* ---------------------------------------------------------------- Release-Plan Global / Japan */
  let rreg = "cmp", rnew = false;
  function relDateCell(c, reg) {
    const t = w();
    if (reg === "jp") return c.jp ? fmtD(dOf(c.jp)) : `<span class="hint2">${t.noDate}</span>`;
    if (c.gl) return fmtD(dOf(c.gl));
    if (c.glEst) return `<i class="wk-est">≈ ${fmtD(dOf(c.glEst))}</i> <span class="hint2">(${t.est})</span>`;
    return `<span class="hint2">${t.noDate}</span>`;
  }
  const glDate = (c) => c.gl || c.glEst || "";
  function relHead(c) { const x = charBy(c.id); return x ? `<a class="wk-bc" href="#player-${c.id}"><img src="${img.head(c.id)}" alt="">${esc(cName(x))}</a>` : `<span>${esc(relName(c))}</span>`; }
  function renderReleases() {
    // alte Adresse #releases (Release-Plan): dieselbe Seite wie Banner, Schalter „Predictions“ an, Global
    bpred = true; breg = "gl"; byear = ""; try { localStorage.setItem("hfh:banPred", "1"); } catch (x) {}
    const root = $("#tab-releases"); if (root) root.innerHTML = "";
    setTimeout(() => { const tb = document.getElementById("tabBan"); if (tb) tb.click(); else location.hash = "banners"; }, 0);
  }
  function soonList() {
    if (!REL) return [];
    const now = new Date().toISOString().slice(0, 10);
    return Object.values(RELC).filter((c) => glDate(c) >= now).sort((x, y) => glDate(x) < glDate(y) ? -1 : 1).slice(0, 8);
  }

  /* ---------------------------------------------------------------- Club Contest: Wochen-Reihenfolge der Gegner-Schulen */
  // Reihenfolge = BossSource in associationbossstage; bestätigt: Woche ab Mo 02.11.2026 Aoba Johsai, ab Mo 09.11.2026 Nekoma
  const CC_ORDER = ["Karasuno", "Aoba Johsai", "Nekoma", "Date Kogyo", "Shiratorizawa", "Fukurodani", "Johzenji", "Inarizaki"];
  // Gegner-Aufstellungen je Schule (Reihenfolge wie CC_ORDER), je Stufengruppe [von, bis, [S, WS, MB, OP, WS, MB, Li]]:
  // associationbossstage f4 -> monsterteam f3 (Monster-ID − 50000 = Spieler-ID), Global-Spieldaten 04.12.2026
  const CC_BOSS = [[[1,1,[1102,1107,1112,1101,1106,1108,1104]],[2,2,[1102,1107,1111,1101,1106,1108,1104]],[3,3,[1102,1103,1112,1101,1105,1111,1104]],[4,4,[1109,1105,1110,1101,1103,1111,1104]],[5,5,[1109,1103,1110,1101,1105,1111,1104]],[6,10,[1109,1103,1111,1101,1105,1110,1104]]],[[1,1,[1206,1204,1212,1213,1203,1202,1207]],[2,2,[1206,1203,1202,1213,1204,1212,1207]],[3,3,[1206,1204,1212,1216,1203,1202,1207]],[4,4,[1201,1204,1212,1213,1203,1202,1207]],[5,5,[1201,1203,1202,1216,1204,1212,1207]],[6,10,[1201,1204,1212,1216,1203,1202,1207]]],[[1,3,[1309,1304,1307,1302,1306,1311,1312]],[4,5,[1305,1304,1301,1302,1306,1307,1303]],[6,10,[1305,1304,1301,1302,1306,1311,1303]]],[[1,1,[1502,1506,1511,1508,1512,1501,1513]],[2,2,[1502,1506,1501,1508,1512,1511,1513]],[3,3,[1502,1506,1507,1503,1512,1511,1513]],[4,4,[1527,1506,1507,1503,1512,1511,1513]],[5,10,[1527,1506,1507,1503,1512,1501,1513]]],[[1,3,[1603,1604,1605,1601,1608,1612,1614]],[4,10,[1610,1604,1605,1601,1608,1612,1614]]],[[1,10,[1705,1704,1702,1707,1703,1712,1711]]],[[1,10,[2203,2201,2202,2207,2204,2205,2211]]],[[1,1,[2707,2713,2710,2711,2701,2702,2715]],[2,2,[2707,2714,2710,2711,2701,2702,2715]],[3,3,[2707,2705,2710,2711,2701,2702,2715]],[4,4,[2707,2704,2710,2711,2705,2702,2715]],[5,5,[2707,2704,2710,2711,2701,2702,2715]],[6,10,[2707,2704,2710,2711,2705,2702,2715]]]];
  // Same Global reset as the weekly scoreboard. Keep the date in the viewer's time zone.
  const CC_ANCHOR = Date.UTC(2026, 10, 9, 6), CC_ANCHOR_I = 2;
  const ccWeekIndex = d => Math.floor((d.getTime() - CC_ANCHOR) / (7 * 864e5));
  const ccWeekStart = (d, offset = 0) => new Date(CC_ANCHOR + (ccWeekIndex(d) + offset) * 7 * 864e5);
  function ccAt(d) { return ((CC_ANCHOR_I + ccWeekIndex(d)) % 8 + 8) % 8; }
  function renderCC() {
    const root = $("#tab-clubcontest"); if (!root) return;
    const t = w(), now = new Date(), cur = ccAt(now), ws = ccWeekStart(now);
    const sc = (i) => { const s = CC_ORDER[i], co = D.coaches.find((c) => c.school === s), pl = CHARS.filter((c) => c.school === s); return { s, co, pl }; };
    const big = (i, lbl, d) => { const { s, co, pl } = sc(i); return `<a class="wk-ccbig${lbl === t.ccNow ? " now" : ""}" href="#school-${slug(s)}"><span class="wk-cclbl">${lbl} · ${t.ccFrom} ${fmtD(d)}</span>
      <div class="wk-sch-h">${co ? `<img src="${img.coach(co.id)}" alt="">` : ""}<div><b>${esc(sName(s))}</b><span>${t.count(pl.length)}${co ? " · " + esc(gt(co.name)) : ""}</span></div></div>
      <span class="wk-cclbl">${t.ccTop}</span><div class="wk-sch-heads">${CC_BOSS[i][CC_BOSS[i].length - 1][2].map((id) => charBy(id)).filter(Boolean).map((c) => `<img class="head r-${c.rarity}" src="${img.head(c.id)}" alt="" title="${esc(cName(c))}">`).join("")}</div></a>`; };
    const lineup = (ids) => `<div class="wk-ccline">${ids.map((id) => { const c = charBy(id); return c ? `<a class="wk-ccp" href="#player-${id}"><img class="head r-${c.rarity}" src="${img.head(id)}" alt=""><span><b>${esc(c.pos)}</b> ${esc(cName(c))}</span></a>` : ""; }).join("")}</div>`;
    const boss = CC_ORDER.map((s2, i) => `<details class="wk-ccboss"${i === cur ? " open" : ""}><summary>${esc(sName(s2))}${i === cur ? ` <span class="wk-live">${t.ccNow}</span>` : ""}</summary>${CC_BOSS[i].map(([a, b, ids]) => `<div class="wk-ccst"><span class="wk-cclbl">${t.ccStage(a, b)}</span>${lineup(ids)}</div>`).join("")}</details>`).join("");
    const nxt = ccWeekStart(now, 1);
    const rows = CC_ORDER.map((s, i) => { const off = ((i - cur) % 8 + 8) % 8, d = ccWeekStart(now, off);
      return `<tr class="${off === 0 ? "on" : ""}"><td class="r">${i + 1}.</td><td>${sLink(s)}${off === 0 ? ` <span class="wk-live">${t.ccNow}</span>` : ""}</td><td class="nw">${t.ccFrom} ${fmtD(d)}</td></tr>`; }).join("");
    root.innerHTML = `<p class="wk-intro">${t.ccIntro}</p>${evVid("clubcontest")}<div class="wk-cols">${big(cur, t.ccNow, ws)}${big((cur + 1) % 8, t.ccNext, nxt)}</div>
      <div class="wk-panel"><h2 class="wk-h2">${t.ccOrder}</h2><table class="wk-tbl wk-cc"><tr><th>#</th><th>${t.school}</th><th>${t.ccWeek}</th></tr>${rows}</table><p class="hint2">${t.ccNote}</p></div>
      <div class="wk-panel"><h2 class="wk-h2">${t.ccLine}</h2><p class="hint2" style="margin-top:0">${esc(t.ccLineNote)}</p>${boss}</div>`;
  }

  /* ---------------------------------------------------------------- Codes */
  const CODES = window.HFH_CODES || null, CKEY = "hfhtools:codes-done";
  let cDone = {}, cHide = false; try { cDone = JSON.parse(localStorage.getItem(CKEY) || "{}"); } catch (e) {}
  const CSRC = [["GIGA", "https://www.giga.de/games/haikyu-fly-high-alle-codes-im-november-2026--01K1JHQ7DVJTQ5TNW2RZPX3MB4"], ["Twinfinite", "https://twinfinite.net/codes/haikyu-fly-high-codes/"], ["Pro Game Guides", "https://progameguides.com/codes/haikyu-fly-high-codes/"], ["LevelGeeks", "https://levelgeeks.net/haikyu-fly-high-codes/"]];
  function renderCodes() {
    const root = $("#tab-codes"); if (!root) return;
    const t = w(); if (!CODES) { root.innerHTML = `<p class="hint2">${t.none}</p>`; return; }
    const row = ([c, k, n, d], dead) => `<div class="wk-code${cDone[c] ? " done" : ""}${dead ? " dead" : ""}"><code>${esc(c)}</code><span class="wk-code-r">${k ? `${nf(n)}× ${t.rw[k]}` : t.rw.free}${d ? ` <small>· ${fmtD(dOf(d))}</small>` : ""}</span>
      <button type="button" class="btn small" data-copy="${esc(c)}">${t.copy}</button><label class="wk-chk"><input type="checkbox" data-cdone="${esc(c)}"${cDone[c] ? " checked" : ""}> ${t.redeemed}</label></div>`;
    const grp = (title, ls, dead) => { const vis = ls.filter((x) => !cHide || !cDone[x[0]]); return `<div class="wk-panel"><h2 class="wk-h2">${title} <small class="wk-sm">${t.cOpen(ls.filter((x) => !cDone[x[0]]).length, ls.length)}</small></h2><div class="wk-codes">${vis.map((x) => row(x, dead)).join("") || `<p class="hint2">${t.none}</p>`}</div></div>`; };
    root.innerHTML = `<p class="wk-intro">${t.codesIntro}</p><div class="wk-bar"><label class="wk-chk"><input type="checkbox" data-chide${cHide ? " checked" : ""}> ${t.hideDone}</label></div>
      <div class="wk-codecols"><div>${grp(t.cNew, CODES.new)}${grp(t.cOld, CODES.old)}${grp(t.cExp, CODES.exp, true)}</div>
      <div><div class="wk-panel"><h2 class="wk-h2">${t.cHow}</h2><ol class="wk-steps">${t.cSteps.map((x) => `<li>${x}</li>`).join("")}</ol></div>
      <div class="wk-panel"><p class="hint2" style="margin-top:0">${t.cNote(fmtD(dOf(CODES.date)))}</p><p class="hint2"><b>${t.cSrc}:</b> ${CSRC.map(([n, u]) => `<a class="wl" href="${u}" target="_blank" rel="noopener">${n}</a>`).join(" · ")} · Discord (Community)</p></div></div></div>`;
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("#tab-codes [data-copy]"); if (!b) return; const c = b.dataset.copy, ok = () => { b.textContent = w().copied; setTimeout(() => { b.textContent = w().copy; }, 1500); };
    try { navigator.clipboard.writeText(c).then(ok, () => { const r = document.createRange(); r.selectNodeContents(b.parentNode.querySelector("code")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }); } catch (er) {} });
  document.addEventListener("change", (e) => { if (e.target.matches("#tab-formula [data-fxtog]")) { try { localStorage.setItem("hfhwiki:fx", e.target.checked ? "1" : "0"); } catch (e2) {} renderFormula(); return; } const t = e.target; if (!t.closest || !t.closest("#tab-codes")) return;
    if (t.dataset.cdone) { if (t.checked) cDone[t.dataset.cdone] = 1; else delete cDone[t.dataset.cdone]; try { localStorage.setItem(CKEY, JSON.stringify(cDone)); } catch (er) {} renderCodes(); }
    else if ("chide" in t.dataset) { cHide = t.checked; renderCodes(); } });

  /* ---------------------------------------------------------------- Kommende Events (lib/events.js, 09.12.2026)
     Termine und Belohnungen aus den Spieltabellen (Global + Japan), erzeugt mit hfh_events.py. Banner kommen aus dem Release-Plan. */
  const EVD = window.HFH_EVENTS || null;
  const EVT = {
    de: { tab: "Events", intro: "Alle Events aus den Spieldateien mit Datum und Belohnungen, als Zeitstrahl oder als Monatsspalten. Ein Klick auf ein Event zeigt alle Details. Global und Japan getrennt.",
      note: (d) => `Stand der Spieldateien: ${d}. Uhrzeiten in deiner Zeitzone umgerechnet (in den Spieldateien steht Global in UTC, Japan in japanischer Zeit). Ein späteres Spiel-Update kann Termine oder Belohnungen noch ändern. Banner stammen aus dem Release-Plan. Gezeigt wird nur, was seit dem Start der Fassung lief (Global seit 31.07.2025, Japan seit 28.03.2024); ältere Einträge in den Tabellen sind Altlasten.`,
      now: "Läuft", soon: (n) => n <= 0 ? "ab heute" : n === 1 ? "ab morgen" : `in ${n} Tagen`, left: (n) => n <= 0 ? "endet heute" : n === 1 ? "noch 1 Tag" : `noch ${n} Tage`, ended: "vorbei",
      vTl: "Zeitstrahl", vList: "Liste", days: (n) => n === 1 ? "1 Tag" : `${n} Tage`, nEv: (n) => n === 1 ? "1 Event" : `${n} Events`, listHint: "Jeder Monat eine Spalte mit allen Events, die darin starten, samt Belohnungen. Links alt, rechts kommend.", close: "Schließen", pred: "Prognosen", predTip: (n) => `Kommende Global-Events aus der Japan-Reihenfolge vorhersagen (Japan + ${n} Tage)`, predYear: "Prognose: Dieses Fest kam in Global vor einem Jahr um diese Zeit (Feste hängen am Kalender, nicht am Abstand zu Japan).", predRhy: (n) => `Prognose aus dem Global-Rhythmus: Dieses Event kam in Global zuletzt etwa alle ${n} Tage.`, predAnniv: (n, d, also) => `Prognose: Global feierte das 1. Jubiläum im Juli 2026, halbe Jubiläen folgen etwa alle 26 Wochen.${d ? ` In Japan lief zum ${String(n).replace(".", ",")}-jährigen Jubiläum ab ${d} dieses Fest${also ? `, dazu: ${also}` : ""}. Inhalt wie in Japan.` : ""}`, predNote: (d, n) => `Prognose: In Japan lief das ab ${d}. Global folgt Japan zurzeit mit etwa ${n} Tagen Abstand, Datum und Inhalt können abweichen.`, tz: (z) => `Alle Zeiten in deiner Zeitzone (${z}).`, kd: { sp: "SP-Event: Matches in mehreren Stufen spielen, Sterne sammeln, täglich einloggen und in der Rangliste punkten.", luck: "Lucky Gacha: Teilnehmen und bei der Ziehung den neuen SP-Spieler gewinnen.", mem: "Neue Memory im Memory Recruit.", bp: "Themensaison: Pass-Stufen über Aufgaben hochleveln, mit Gratis- und Premium-Belohnungen.", chain: "Chain Pack: Pakete der Reihe nach freischalten, gratis und kostenpflichtig im Wechsel.", streak: "Match Streak: Spiele in Folge gewinnen und Sterne sammeln.", treasure: "Schatzsuche: Mit Event-Währung graben und Funde sammeln.", freedom: "Meisterschaft: Ranglisten-Turnier, Belohnung nach Platz.", fest: "Fest-Event mit Check-in, Aufgaben und eigenem Shop.", resswap: "Resonanz-Tausch: Resonanz-Stufen zwischen Karten übertragen.", diy: "DIY-Gacha: Eigenen Pool zusammenstellen und daraus ziehen.", fate: "Schicksalsduell: Zwei Schulen treten gegeneinander an.", infinite: "Infinite Challenge: Stufe um Stufe so weit wie möglich kommen.", aceduel: "Battle of Aces: Punkte in Duellen sammeln.", reserve: "Reserve-Match: Aufgaben mit der Reservebank erfüllen.", pre: "Vorbesteller-Paket: Bonus je Phase nach dem Kauf.", guess: "Match Guess: Täglich auf den Sieger einer Paarung tippen.", update: "Neue App-Version im Store (laut Versionsgeschichte), meist mit Wartung und neuen Inhalten." }, newChar: "Neuer Spieler", newChars: "Neue Spieler", recurring: "Außerdem", nowMonth: "jetzt", today: "Heute", tlHint: "Links die alten Events, rechts die kommenden. Jedes Event steht im Monat, in dem es startet, ein Klick zeigt die Details. Zum Blättern seitlich scrollen oder die Pfeile nutzen.", liveH: "Aktive Events", perm: "dauerhaft", since: (d) => `seit ${d}`, futH: "Kommende Events", pastH: "Vergangene Events", jpName: "Japan", loading: "Ältere Events werden geladen …", all: "Alle", important: "Wichtig", rewards: "Belohnungen", more: "Details",
      k: { update: "Update", sp: "SP-Event", guess: "Match Guess", luck: "Lucky Gacha", chain: "Chain Pack", streak: "Match Streak", bp: "Themensaison", fest: "Fest", treasure: "Schatzsuche", pre: "Vorbesteller-Paket", freedom: "Meisterschaft", reserve: "Reserve-Match", common: "Event", mem: "Neue Memory", canteen: "Training", running: "Minispiel", mini: "Minispiel", national: "Turnier", banner: "Banner", expire: "Verfall", aceduel: "Battle of Aces", bbq: "BBQ Showdown", scrim: "Scrimmage", fate: "Schicksalsduell", infinite: "Infinite Challenge", ptheme: "Spieler-Thema", rogue: "Final Stage", diy: "DIY-Gacha", resswap: "Resonanz-Tausch", periodic: "Upgrade-Event" },
      sec: { signFree: "Check-in (gratis)", signPay: "Check-in (Premium)", stars: "Sterne-Belohnungen", rank: "Rang-Belohnungen", prizes: "Gewinne", chain: "Pakete (der Reihe nach)", stages: "Erste Siege aller Stufen", bp: "Pass", signFest: "Check-in", capsule: "Rückzahlungs-Box", luckybag: "Glückstüte", pool: "Mögliche Funde", pre: "Bonus je Phase", points: "Punkte-Belohnungen", tasks: "Alle Aufgaben zusammen", national: "Turnier-Belohnungen" },
      day: (n) => `Tag ${n}`, starsN: (n) => `${n} Sterne`, rank: (a, b) => a === b ? `Platz ${a}` : b >= 99999 ? `ab Platz ${a}` : `Platz ${a}–${b}`, rankRest: "Teilnahme", prize: (r, n) => `${["Hauptpreis", "2. Preis", "Trostpreis"][r - 1] || `Preis ${r}`}${n ? ` (${n} Gewinner)` : " (alle anderen)"}`,
      chain: (p, n) => p ? `${n} ${p === 109 ? "Sternjuwelen" : "Diamanten"}` : "gratis", stagesN: (n) => `${n} Stufen`, pts: "Punkte", total: "Summe", bpFree: "Gratis-Pass", bpAdv: "Premium-Pass extra", bpPreview: "Höhepunkte", capsule: (n) => n ? `Einzahlen (bis ${n}×)` : "Einzahlen",
      capDays: (n) => `Nach ${n} Tagen bekommst du mehr zurück, als du einzahlst.`, bag: "Inhalt", chance: (p, n) => `${String(p).replace(".", ",")} %${n ? ` · ${n}×` : ""}`, phase: (a, b) => `${a} – ${b}`, tasksN: (n) => `${n} Aufgaben`, round: (a, b) => `Runde ${a}, Stufe ${b}`,
      guessH: "Paarungen", guessTimes: (a, b) => `Tippen ${a.replace(",", " bis ")} Uhr, Match um ${b.slice(0, 5)} Uhr. Ergebnisse stehen nicht in den Dateien: Tagesform und Buffs werden erst beim Match ausgewürfelt.`,
      guessOrder: "Die Spieldatei hat 14 Paarungen, eine pro Tag. Global hat am 09.12. mit Nr. 9 (Date Kogyo vs Shiratorizawa) angefangen. Die Tage oben gelten, wenn es danach der Reihe nach weitergeht; das ist eine Annahme.", guessOrderJp: "Die Spieldatei hat 14 Paarungen, eine pro Tag. Mit welcher Japan anfängt, steht nicht in den Dateien.",
      cur: "Währung", featured: "Spieler", draw: (d) => `Ziehung: ${d}`, parts: "Teile", expire: (n, d, to) => `${n} verfällt am ${d}${to ? ` und wird zu ${to}` : ""}.`, memNew: "kommt in den Memory Recruit", bannerSee: "Alle Banner →", none: "Keine Daten." },
    en: { tab: "Events", intro: "Every event from the game files with dates and rewards, as a timeline or month columns. Click an event for all details. Global and Japan separately.",
      note: (d) => `Game files as of ${d}. Times converted to your time zone (the game files use UTC for Global and Japan time for Japan). A later game update can still change dates or rewards. Banners come from the release plan. Only what ran since each version launched is shown (Global since 31 Jul 2025, Japan since 28 Mar 2024); older entries in the tables are leftovers.`,
      now: "Live", soon: (n) => n <= 0 ? "from today" : n === 1 ? "from tomorrow" : `in ${n} days`, left: (n) => n <= 0 ? "ends today" : n === 1 ? "1 day left" : `${n} days left`, ended: "ended",
      vTl: "Timeline", vList: "List", days: (n) => n === 1 ? "1 day" : `${n} days`, nEv: (n) => n === 1 ? "1 event" : `${n} events`, listHint: "One column per month with every event starting in it, rewards included. Old on the left, upcoming on the right.", close: "Close", pred: "Predictions", predTip: (n) => `Predict upcoming Global events from the Japan order (Japan + ${n} days)`, predYear: "Prediction: this festival ran in Global around this time a year ago (festivals follow the calendar, not the gap to Japan).", predRhy: (n) => `Prediction from the Global rhythm: this event recently came about every ${n} days in Global.`, predAnniv: (n, d, also) => `Prediction: Global celebrated its 1st anniversary in July 2026, half anniversaries follow about every 26 weeks.${d ? ` For its ${n} anniversary Japan ran this festival from ${d}${also ? `, plus: ${also}` : ""}. Content as in Japan.` : ""}`, predNote: (d, n) => `Prediction: this started in Japan on ${d}. Global currently follows Japan by about ${n} days, date and content may differ.`, tz: (z) => `All times in your time zone (${z}).`, kd: { sp: "SP event: play staged matches, collect stars, check in daily and climb the ranking.", luck: "Lucky Gacha: join and win the new SP player in the draw.", mem: "New memory in Memory Recruit.", bp: "Themed season: level the pass with missions, free and premium rewards.", chain: "Chain Pack: unlock packs in order, free and paid alternating.", streak: "Match Streak: win matches in a row and collect stars.", treasure: "Treasure hunt: dig with event currency and collect finds.", freedom: "Championship: ranked tournament, rewards by placement.", fest: "Festival event with check-in, missions and its own shop.", resswap: "Resonance swap: move resonance levels between cards.", diy: "DIY gacha: build your own pool and draw from it.", fate: "Destined rivalry: two schools face off.", infinite: "Infinite Challenge: go as far as you can, stage by stage.", aceduel: "Battle of Aces: earn points in duels.", reserve: "Reserve Match: complete missions with your bench.", pre: "Pre-order pack: bonus per phase after buying.", guess: "Match Guess: pick the winner of one pairing per day.", update: "New app version in the store (per version history), usually with maintenance and new content." }, newChar: "New player", newChars: "New players", recurring: "Also", nowMonth: "now", today: "Today", tlHint: "Old events on the left, upcoming ones on the right. Each event sits in the month it starts. Scroll sideways or use the arrows.", liveH: "Active events", perm: "permanent", since: (d) => `since ${d}`, futH: "Upcoming events", pastH: "Past events", jpName: "Japan", loading: "Loading older events …", all: "All", important: "Important", rewards: "Rewards", more: "Details",
      k: { update: "Update", sp: "SP event", guess: "Match Guess", luck: "Lucky Gacha", chain: "Chain Pack", streak: "Match Streak", bp: "Themed Season", fest: "Festival", treasure: "Treasure hunt", pre: "Pre-order pack", freedom: "Championship", reserve: "Reserve Match", common: "Event", mem: "New memory", canteen: "Training", running: "Mini game", mini: "Mini game", national: "Tournament", banner: "Banner", expire: "Expiry", aceduel: "Battle of Aces", bbq: "BBQ Showdown", scrim: "Scrimmage", fate: "Destined Rivalry", infinite: "Infinite Challenge", ptheme: "Player theme", rogue: "Final Stage", diy: "DIY gacha", resswap: "Resonance swap", periodic: "Upgrade event" },
      sec: { signFree: "Check-in (free)", signPay: "Check-in (premium)", stars: "Star rewards", rank: "Rank rewards", prizes: "Prizes", chain: "Packs (in order)", stages: "First clears of all stages", bp: "Pass", signFest: "Check-in", capsule: "Rebate box", luckybag: "Lucky bag", pool: "Possible finds", pre: "Bonus per phase", points: "Points rewards", tasks: "All missions together", national: "Tournament rewards" },
      day: (n) => `Day ${n}`, starsN: (n) => `${n} stars`, rank: (a, b) => a === b ? `Rank ${a}` : b >= 99999 ? `Rank ${a}+` : `Rank ${a}–${b}`, rankRest: "Participation", prize: (r, n) => `${["Grand prize", "2nd prize", "Consolation prize"][r - 1] || `Prize ${r}`}${n ? ` (${n} winners)` : " (everyone else)"}`,
      chain: (p, n) => p ? `${n} ${p === 109 ? "Star Gems" : "Diamonds"}` : "free", stagesN: (n) => `${n} stages`, pts: "points", total: "Total", bpFree: "Free pass", bpAdv: "Premium pass extra", bpPreview: "Highlights", capsule: (n) => n ? `Deposit (up to ${n}×)` : "Deposit",
      capDays: (n) => `After ${n} days you get back more than you put in.`, bag: "Contents", chance: (p, n) => `${p}%${n ? ` · ${n}×` : ""}`, phase: (a, b) => `${a} – ${b}`, tasksN: (n) => `${n} missions`, round: (a, b) => `Round ${a}, tier ${b}`,
      guessH: "Pairings", guessTimes: (a, b) => `Guess ${a.replace(",", " to ")}, match at ${b.slice(0, 5)}. Results are not in the files: form and buffs are only rolled at the match.`,
      guessOrder: "The game file has 14 pairings, one per day. Global started on 9 Dec with no. 9 (Date Kogyo vs Shiratorizawa). The days above assume it continues in order; that is an assumption.", guessOrderJp: "The game file has 14 pairings, one per day. Which one Japan starts with is not in the files.",
      cur: "Currency", featured: "Player", draw: (d) => `Draw: ${d}`, parts: "Parts", expire: (n, d, to) => `${n} expires on ${d}${to ? ` and turns into ${to}` : ""}.`, memNew: "joins Memory Recruit", bannerSee: "All banners →", none: "No data." }
  };
  EVT.es = Object.assign({}, EVT.en, { tab: "Próximos eventos", intro: "Lo que llega al juego en las próximas semanas, con fechas y recompensas sacadas de los archivos del juego.", now: "En curso", important: "Importante", rewards: "Recompensas" });
  EVT.fr = Object.assign({}, EVT.en, { tab: "Événements à venir", intro: "Ce qui arrive dans le jeu ces prochaines semaines, avec dates et récompenses tirées des fichiers du jeu.", now: "En cours", important: "Important", rewards: "Récompenses" });
  EVT.pt = Object.assign({}, EVT.en, { tab: "Próximos eventos", intro: "O que chega ao jogo nas próximas semanas, com datas e recompensas tiradas dos arquivos do jogo.", now: "Ao vivo", important: "Importante", rewards: "Recompensas" });
  const evT = () => EVT[L()] || EVT.en;
  // Videos zu den Events (KI-Stimme, aus Spieldaten gebaut); neue Videos oben eintragen
  // Videos (tools/video): page = Seite, auf der es erscheint ("-" = keine); cat = Gruppe; mode "cc"/"peak" (oder beide) = nur auf den Seiten CC-Videos/Peak-Videos, nicht im Wiki-Teil (Emder 13.12.2026: im Wiki keine CC-Erklärungen)
  const EVVID = [{ id: "hub-tour-2026-12-15", page: "home-top", cat: "guide", hls: true, t: { de: "Video: Willkommen im Fly High Hub – Rundgang, HFH Client, Discord + Bot (Englisch)", en: "Video: Welcome to Fly High Hub – tour, HFH Client, Discord + bot" } }, { id: "client-1.0-2026-12-15-hq", page: "videos", hls: true, mode: ["cc", "peak"], cat: "guide", t: { de: "Video: HFH Client 1.0 – Download, HUD, Clips, CC Coach, Hub-Konto (Englisch)", en: "Video: HFH Client 1.0 – download, HUD, clips, CC Coach, Hub account" } }, { id: "skills-1-2026-12-13-v2", page: "-", cat: "skills", hls: true, t: { de: "Video: Alle Karten-Skills, Teil 1 (Englisch)", en: "Video: Every card's skills, part 1" } }, { id: "skills-2-2026-12-13-v2", page: "-", cat: "skills", hls: true, t: { de: "Video: Alle Karten-Skills, Teil 2 (Englisch)", en: "Video: Every card's skills, part 2" } }, { id: "skills-3-2026-12-13-v2", page: "-", cat: "skills", hls: true, t: { de: "Video: Alle Karten-Skills, Teil 3 (Englisch)", en: "Video: Every card's skills, part 3" } }, { id: "skills-4-2026-12-13-v2", page: "-", cat: "skills", t: { de: "Video: Alle Karten-Skills, Teil 4 (Englisch)", en: "Video: Every card's skills, part 4" } }, { id: "skills-5-2026-12-13-v2", page: "-", cat: "skills", hls: true, t: { de: "Video: Alle Karten-Skills, Teil 5 (Englisch)", en: "Video: Every card's skills, part 5" } }, { id: "skills-6-2026-12-13-v2", page: "-", cat: "skills", t: { de: "Video: Alle Karten-Skills, Teil 6 (Englisch)", en: "Video: Every card's skills, part 6" } }, { id: "skills-7-2026-12-13-v2", page: "-", cat: "skills", t: { de: "Video: Alle Karten-Skills, Teil 7 (Englisch)", en: "Video: Every card's skills, part 7" } }, { id: "skills-8-2026-12-13-v2", page: "-", cat: "skills", t: { de: "Video: Alle Karten-Skills, Teil 8 (Englisch)", en: "Video: Every card's skills, part 8" } }, { id: "sp-cc-4.63.299-v2", page: "-", mode: "cc", cat: "teams", hls: true, t: { de: "Video: Alle kommenden SPs im Club Contest, mit eigenem Bestteam je Karte (Englisch)", en: "Video: Every upcoming SP in Club Contest, with its own best team" } }, { id: "cc-long-global-4.63.298-v2", page: "-", mode: "cc", cat: "teams", hls: true, t: { de: "Video: Bestteams Global, Platz für Platz (lang, Englisch)", en: "Video: Best teams Global, spot by spot (long)" } }, { id: "cc-long-jp-4.63.298-v2", page: "-", mode: "cc", cat: "teams", hls: true, t: { de: "Video: Bestteams Japan, Platz für Platz (lang, Englisch)", en: "Video: Best teams Japan, spot by spot (long)" } }, { id: "peak-guide-2026-12-13-v2", page: "-", mode: "peak", cat: "guide", t: { de: "Video: Peak Challenge komplett erklärt (Englisch)", en: "Video: Peak Challenge complete guide" } }, { id: "peak-team-nekoma-2026-12-23-v2", page: "-", mode: "peak", cat: "teams", hls: true, t: { de: "Video: Peak-Team Nekoma mit SP Yaku + SP Kuroo School Flag – Libero-Wechsel, Resonanz-Skala je Stufe, Memories, Potentials, Budget, Konter (Englisch)", en: "Video: Peak team Nekoma with SP Yaku + SP Kuroo School Flag – libero swap, resonance scale per step, memories, potentials, budget, counters" } }, { id: "peak-team-inarizaki-2026-12-17", page: "-", mode: "peak", cat: "teams", hls: true, t: { de: "Video: Peak-Team Inarizaki + Itachiyama (SP Sakusa, SP Komori) – Aufstellung, Rotation, Memories Tier 1/5, Resonanz, Potentials, Budget, Konter, Upgrade-Reihenfolge (Englisch)", en: "Video: Peak team check Inarizaki + Itachiyama (SP Sakusa, SP Komori) – lineup, rotation, memories tier 1/5, resonance, potentials, budget, counters, upgrade order" } }, { id: "sp-peak-4.63.293", page: "-", mode: "peak", cat: "teams", hls: true, t: { de: "Video: Alle kommenden SPs in Peak (Englisch)", en: "Video: Every upcoming SP in Peak" } }, { id: "peak-tier-long-4.63.293", page: "-", mode: "peak", cat: "teams", hls: true, t: { de: "Video: Peak-Tierliste, alle Karten (lang, Englisch)", en: "Video: Peak tier list, every card (long)" } }, { id: "sp-long-2026-12-13", page: "-", mode: ["cc", "peak"], cat: "news", hls: true, t: { de: "Video: Jeder kommende SP im Detail (lang, Englisch)", en: "Video: Every upcoming SP in depth (long)" } }, { id: "matchguess-r6-2026-12-v2", page: "events", cat: "news", reg: "gl", until: "2026-12-23", t: { de: "Video: Match Guess Runde 6 (Englisch)", en: "Video: Match Guess round 6" } }, { id: "global-6m-2026-12-13-v2", page: "events", cat: "news", reg: "gl", until: "2027-03-31", t: { de: "Video: Was Global in den nächsten 6 Monaten bekommt (Englisch)", en: "Video: What Global gets in the next 6 months" } }, { id: "sp-worth-2026-12-13", page: "-", mode: ["cc", "peak"], cat: "news", reg: "gl", until: "2027-02-28", t: { de: "Video: Lohnt sich das nächste SP? (Englisch)", en: "Video: Is the next SP worth pulling?" } }, { id: "global-roadmap-2026-12-v2", page: "events", cat: "news", reg: "gl", until: "2027-01-20", t: { de: "Video: Global-Fahrplan 12.12. bis 20.01. (Englisch)", en: "Video: Global roadmap Dec 12 to Jan 20" } }, { id: "mg-guide-2026-12-10", page: "events", cat: "guide", reg: "gl", t: { de: "Video: So gewinnst du Match Guess (Englisch)", en: "Video: How to win Match Guess" } }, { id: "jp-only-2026-12-13", page: "events", cat: "news", reg: "jp", t: { de: "Video: Japan-only-Karten erklärt (Englisch)", en: "Video: Japan-only cards explained" } }, { id: "files-2026-12-13", page: "events", cat: "guide", t: { de: "Video: Was die Spieldateien verraten (Englisch)", en: "Video: What the game files reveal" } }, { id: "cc-guide-4.63.298-v2", page: "-", mode: "cc", cat: "guide", t: { de: "Video: Club-Contest-Boss-Guide (Englisch)", en: "Video: Club Contest boss guide" } }, { id: "cc-budget-global-4.63.298-v2", page: "-", mode: "cc", cat: "teams", until: "2027-02-28", t: { de: "Video: Bestteams je Gegnertyp + günstige Alternativen, Global (Englisch)", en: "Video: Best teams vs every boss + budget swaps, Global" } }, { id: "cc-budget-jp-4.63.298-v2", page: "-", mode: "cc", cat: "teams", until: "2027-02-28", t: { de: "Video: Bestteams je Gegnertyp + günstige Alternativen, Japan (Englisch)", en: "Video: Best teams vs every boss + budget swaps, Japan" } }, { id: "cc-best-global-4.63.298-v2", page: "-", mode: "cc", cat: "teams", until: "2027-02-28", t: { de: "Video: Beste CC-Teams Global, mit Rechnung (Englisch)", en: "Video: Best CC teams on Global, with the math" } }, { id: "cc-best-jp-4.63.298-v2", page: "-", mode: "cc", cat: "teams", until: "2027-02-28", t: { de: "Video: Beste CC-Teams Japan, mit Rechnung (Englisch)", en: "Video: Best CC teams in Japan, with the math" } }, { id: "lineup-2026-12-13-v2", page: "-", mode: "cc", cat: "guide", t: { de: "Video: 5 Aufstellungsfehler (Englisch)", en: "Video: 5 lineup mistakes everyone makes" } }, { id: "viewer-2-2026-12-14", page: "-", mode: "cc", cat: "teams", t: { de: "Video: Eure Teams bewertet #2 – Wechsel richtig planen (Englisch)", en: "Video: Rating your teams #2 – planning your subs" } }, { id: "viewer-1-2026-12-13-v2", page: "-", mode: "cc", cat: "teams", t: { de: "Video: Eure Teams bewertet #1 (Englisch)", en: "Video: Rating your teams #1" } }, { id: "beginner-2026-12-13-v2", page: "home", cat: "guide", t: { de: "Video: Einsteiger-Guide (Englisch)", en: "Video: Beginner start guide" } }, { id: "peak-best-4.63.293-v2", page: "-", mode: "peak", cat: "teams", until: "2027-02-28", t: { de: "Video: Beste Peak-Teams Global + Japan, mit Rechnung (Englisch)", en: "Video: Best Peak teams Global + Japan, with the math" } }, { id: "peak-tier-4.63.293-v2", page: "-", mode: "peak", cat: "teams", until: "2027-02-28", t: { de: "Video: Peak-Meta-Tierliste (Englisch)", en: "Video: Peak meta tier list" } }, { id: "f2p-2026-12-13", page: "videos", cat: "guide", t: { de: "Video: Kompletter F2P-Guide (Englisch)", en: "Video: Complete F2P guide" } }, { id: "gacha-2026-12-13", page: "videos", cat: "guide", t: { de: "Video: Gacha-Mathe (Englisch)", en: "Video: Gacha math" } }, { id: "skilltext-2026-12-13-v2", page: "videos", cat: "guide", t: { de: "Video: Der Skilltext lügt (Englisch)", en: "Video: The skill text lies" } }];
  // Nur noch Frauenstimme (Emder 17.12.2026: Männerstimme entfernt, keine Stimmenwahl mehr)
  // SP-Videos (tools/video/gen/sp.cjs): eine Zeile je Karte, erscheint auf der Spielerseite
  const SPVID = { 5206: "sp-5206-2026-12-13", 5303: "sp-5303-2026-12-13", 5304: "sp-5304-2026-12-13", 5305: "sp-5305-2026-12-13", 5306: "sp-5306-2026-12-13", 5505: "sp-5505-2026-12-13", 5506: "sp-5506-2026-12-13", 5507: "sp-5507-2026-12-13", 5604: "sp-5604-2026-12-13", 5605: "sp-5605-2026-12-13", 5703: "sp-5703-2026-12-13", 5704: "sp-5704-2026-12-13", 6001: "sp-6001-2026-12-13", 6002: "sp-6002-2026-12-13", 6101: "sp-6101-2026-12-13", 6102: "sp-6102-2026-12-13" };
  Object.entries(SPVID).forEach(([c, id]) => EVVID.push({ id, page: "player:" + c, cat: "sp", t: { de: "Video: Skills, Resonanzen, Bond und Memory (Englisch)", en: "Video: skills, resonances, bond and memory" } }));
  /* Seite "Videos" (13.12.2026): alle Videos nach Gruppen, Klick auf ein Vorschaubild spielt es oben ab */
  const VIDCAT = [["guide", { de: "Guides", en: "Guides" }], ["teams", { de: "Teams und Meta", en: "Teams and meta" }], ["news", { de: "Neu und kommend", en: "New and upcoming" }], ["skills", { de: "Alle Karten-Skills", en: "Every card's skills" }], ["sp", { de: "SP-Spieler", en: "SP players" }]];
  let vidCur = null;
  const vMode = (x) => [].concat(x.mode || []);
  const VIDHEAD = { "": ["Videos", { de: "Alle Erklärvideos zum Spiel, mit Zahlen aus den Spieldateien. Club Contest und Peak haben eigene Videoseiten. Gesprochen auf Englisch.", en: "All explainer videos, with numbers from the game files. Club Contest and Peak have their own video pages." }],
    cc: ["Club Contest · Videos", { de: "Bestteams je Boss, Rechnungen aus dem CC-Simulator, Aufstellungsfehler und alle kommenden SPs im Club Contest. Gesprochen auf Englisch.", en: "Best teams per boss, the math from the CC simulator, lineup mistakes and every upcoming SP in Club Contest." }],
    peak: ["Peak Challenge · Videos", { de: "Peak-Guide, Bestteams, Tierliste und alle kommenden SPs in Peak. Gesprochen auf Englisch.", en: "Peak guide, best teams, tier list and every upcoming SP in Peak." }] };
  let vidMode = "";
  // ---------- Filtern und Sortieren (Emder 14.12.2026): Server, Kategorie, Schule, Länge, Suche; Sortierung neu/alt/Länge/A–Z/Schule ----------
  // Daten je Video aus lib/vidmeta.js (tools/video/vid-meta.cjs: Länge, Datum, Schulen, Server), Auswahl steht in der Adresse (#wiki/peak-videos?o=new&s=Nekoma)
  const VMETA = () => window.HFH_VIDMETA || {};
  const VF0 = { r: "", c: "", s: "", l: "", o: "", q: "" };
  let vidF = { ...VF0 };
  const vfFromQs = (qs) => { const p = new URLSearchParams(qs || ""), f = { ...VF0 }; Object.keys(VF0).forEach((k) => { if (p.get(k)) f[k] = p.get(k).slice(0, 60); }); return f; };
  const vfQs = () => Object.keys(VF0).filter((k) => vidF[k]).map((k) => k + "=" + encodeURIComponent(vidF[k])).join("&");
  (function vfInit() { let q = ""; try { const v = sessionStorage.getItem("hfh:vidQ"); if (v) { const [qs, t] = v.split("|"); if (Date.now() - +t < 60000) q = qs; sessionStorage.removeItem("hfh:vidQ"); } } catch (e) {}
    if (!q && location.search) q = location.search.slice(1); if (q) vidF = vfFromQs(q); })();
  addEventListener("storage", (e) => { if (e.key === "hfh:vidQ" && e.newValue) { vidF = vfFromQs(e.newValue.split("|")[0]); try { sessionStorage.removeItem("hfh:vidQ"); } catch (x) {} if (/videos$/.test(location.hash)) renderVideos(); } });
  function vidUrlSync(mode) { const qs = vfQs(), page = mode ? mode + "-videos" : "videos";
    setTimeout(() => { try { if (parent !== window && parent.location.hash.split("?")[0] === "#wiki/" + page) parent.history.replaceState(null, "", parent.location.pathname + parent.location.search + "#wiki/" + page + (qs ? "?" + qs : ""));
      else history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash); } catch (e) {} }, 80); }
  const vLen = (v) => (VMETA()[v.id] || {}).len || 0, vDate = (v) => (VMETA()[v.id] || {}).d || "", vSch = (v) => (VMETA()[v.id] || {}).sch || [], vReg = (v) => (VMETA()[v.id] || {}).reg || v.reg || "";
  const vLenTxt = (n) => n ? Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0") : "";
  const VLENS = [["short", { de: "Kurz (unter 3 Min.)", en: "Short (under 3 min)" }, (n) => n < 180], ["mid", { de: "Mittel (3–8 Min.)", en: "Medium (3–8 min)" }, (n) => n >= 180 && n <= 480], ["long", { de: "Lang (über 8 Min.)", en: "Long (over 8 min)" }, (n) => n > 480]];
  const VSORT = [["", { de: "Nach Kategorie", en: "By category" }], ["new", { de: "Neueste zuerst", en: "Newest first" }], ["old", { de: "Älteste zuerst", en: "Oldest first" }], ["short", { de: "Kürzeste zuerst", en: "Shortest first" }], ["long", { de: "Längste zuerst", en: "Longest first" }], ["az", { de: "Titel A–Z", en: "Title A–Z" }], ["school", { de: "Nach Schule", en: "By school" }]];
  const vTitle = (v) => { const c = v.page && v.page.startsWith("player:") && CHARS.find((x) => String(x.id) === v.page.slice(7)); return c ? cName(c) : (v.t[L()] || v.t.en).replace(/^Video: /, "").replace(/ \(Englisch\)$/, ""); };
  function vidFiltered(live) {
    const q = vidF.q.toLowerCase(), lf = VLENS.find((x) => x[0] === vidF.l);
    return live.filter((v) => (!vidF.r || !vReg(v) || vReg(v) === vidF.r) && (!vidF.c || (v.cat || "guide") === vidF.c) && (!vidF.s || vSch(v).includes(vidF.s)) && (!lf || lf[2](vLen(v)))
      && (!q || (vTitle(v) + " " + v.id + " " + vSch(v).join(" ")).toLowerCase().includes(q)));
  }
  function vidFilterBar(live, mode) {
    const de = L() === "de", tl = (o) => o[de ? "de" : "en"] || o.en, sel = (k, opts, lab) => `<label class="vf-f"><span>${lab}</span><select data-vf="${k}">${opts.map(([v, t]) => `<option value="${esc(v)}"${vidF[k] === v ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
    const schools = [...new Set(live.flatMap(vSch))].sort(), cats = VIDCAT.filter(([k]) => live.some((x) => (x.cat || "guide") === k)), all = de ? "Alle" : "All";
    const n = vidFiltered(live).length, act = Object.keys(VF0).some((k) => k !== "o" && vidF[k]);
    return `<div class="wk-panel vf-bar"><style>.vf-bar{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px 12px;align-items:end}.vf-f{display:flex;flex-direction:column;gap:3px;font-size:12px;font-weight:700;opacity:.95}.vf-f select,.vf-f input{font:inherit;font-size:14px;font-weight:600;padding:7px 8px;border-radius:8px;border:1px solid rgba(127,127,127,.4);background:var(--surface,rgba(127,127,127,.08));color:inherit;min-width:0}.vf-n{font-size:13px;opacity:.8;align-self:center}.vf-b{position:absolute;right:6px;bottom:6px;background:rgba(0,0,0,.75);color:#fff;font-size:12px;font-weight:700;padding:2px 6px;border-radius:5px}.vf-m{display:block;padding:0 10px 8px;font-size:12px;opacity:.75}@media(max-width:600px){.vf-bar{grid-template-columns:1fr 1fr}.vf-q{grid-column:1/-1}}</style>
      <label class="vf-f vf-q"><span>${de ? "Suchen" : "Search"}</span><input type="search" data-vf="q" value="${esc(vidF.q)}" placeholder="${de ? "Titel, Karte, Schule …" : "Title, card, school …"}"></label>
      <label class="vf-f"><span>${de ? "Bereich" : "Section"}</span><select data-vfmode>${[["", de ? "Allgemein" : "General"], ["cc", "Club Contest"], ["peak", "Peak Challenge"]].map(([v, t]) => `<option value="${v}"${mode === v ? " selected" : ""}>${t}</option>`).join("")}</select></label>
      ${sel("r", [["", de ? "Global + Japan" : "Global + Japan"], ["gl", "Global"], ["jp", de ? "Japan (JP)" : "Japan (JP)"]], "Server")}
      ${sel("c", [["", all]].concat(cats.map(([k, t]) => [k, tl(t)])), de ? "Kategorie" : "Category")}
      ${sel("s", [["", all]].concat(schools.map((x) => [x, x])), de ? "Schule" : "School")}
      ${sel("l", [["", all]].concat(VLENS.map(([k, t]) => [k, tl(t)])), de ? "Länge" : "Length")}
      ${sel("o", VSORT.map(([k, t]) => [k, tl(t)]), de ? "Sortieren" : "Sort")}
      <span class="vf-n"><b>${n}</b> ${de ? "von" : "of"} ${live.length} Videos${act ? ` · <button type="button" class="hint2" data-vfreset style="all:unset;cursor:pointer;text-decoration:underline">${de ? "Filter zurücksetzen" : "Reset filters"}</button>` : ""}</span></div>`;
  }
  function vidCardHtml(v, k) { const m = VMETA()[v.id] || {}, de = L() === "de", reg = vReg(v);
    const meta = [m.d ? new Date(m.d + "T12:00Z").toLocaleDateString(de ? "de-DE" : "en-GB", { day: "numeric", month: "short" }) : "", reg === "gl" ? "Global" : reg === "jp" ? "JP" : "", (m.sch || []).slice(0, 2).join(", ") + ((m.sch || []).length > 2 ? " +" + (m.sch.length - 2) : "")].filter(Boolean).join(" · ");
    return `<button type="button" data-vplay="${v.id}" style="all:unset;cursor:pointer;display:block;border-radius:10px;overflow:hidden;background:rgba(127,127,127,.12);outline:${v.id === vidCur ? "3px solid #f5a524" : "none"}"><span style="position:relative;display:block"><img src="vid/${v.id}.jpg" alt="" loading="lazy" style="width:100%;aspect-ratio:16/9;object-fit:cover;display:block">${m.len ? `<span class="vf-b">${vLenTxt(m.len)}</span>` : ""}</span><span style="display:block;padding:8px 10px 4px;font-weight:700;font-size:14px;line-height:1.3">${esc(vTitle(v))}</span>${meta ? `<span class="vf-m">${esc(meta)}</span>` : ""}</button>`; }
  const vGrid = (vs) => `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px">${vs.map((v) => vidCardHtml(v)).join("")}</div>`;
  function vidListHtml(live, mode) {
    const de = L() === "de", vs = vidFiltered(live), o = vidF.o;
    if (!vs.length) return `<div class="wk-panel"><p class="wk-intro" style="margin:0">${de ? "Keine Videos zu dieser Auswahl." : "No videos match these filters."}</p></div>`;
    const panel = (title, list) => `<div class="wk-panel"><h2 class="wk-h2">${esc(title)} <small class="wk-sm">${list.length}</small></h2>${vGrid(list)}</div>`;
    if (!o) return VIDCAT.map(([k, n]) => { const l = vs.filter((x) => (x.cat || "guide") === k); return l.length ? panel(n[L()] || n.en, l) : ""; }).join("");
    if (o === "school") { const by = {}; vs.forEach((v) => (vSch(v).length ? vSch(v) : [de ? "Ohne Schule" : "No school"]).forEach((s) => (by[s] = by[s] || []).push(v)));
      return Object.keys(by).sort((a, b) => (vidF.s ? (b === vidF.s) - (a === vidF.s) : 0) || by[b].length - by[a].length || a.localeCompare(b)).map((s) => panel(s, by[s])).join(""); }
    const cmp = { new: (a, b) => vDate(b).localeCompare(vDate(a)) || vLen(b) - vLen(a), old: (a, b) => vDate(a).localeCompare(vDate(b)), short: (a, b) => vLen(a) - vLen(b), long: (a, b) => vLen(b) - vLen(a), az: (a, b) => vTitle(a).localeCompare(vTitle(b)) }[o] || (() => 0);
    return panel((VSORT.find((x) => x[0] === o) || ["", { de: "", en: "" }])[1][de ? "de" : "en"], vs.slice().sort(cmp));
  }
  const vfRoot = () => $("#tab-videos #vidList, #tab-ccvideos #vidList, #tab-peakvideos #vidList");
  document.addEventListener("change", (e) => { const t = e.target; if (!t.closest || !t.closest(".vf-bar")) return;
    if (t.matches("[data-vfmode]")) { const m = t.value; location.hash = "#" + (m ? m + "videos" : "videos"); return; }
    if (t.dataset.vf && t.dataset.vf !== "q") { vidF[t.dataset.vf] = t.value; renderVideos(); } });
  let vfT = null;
  document.addEventListener("input", (e) => { const t = e.target; if (!t.matches || !t.matches('.vf-bar [data-vf="q"]')) return; vidF.q = t.value.slice(0, 60);
    clearTimeout(vfT); vfT = setTimeout(() => { const L0 = vfRoot(); if (!L0) return; const live = vidLive(vidMode); L0.innerHTML = vidListHtml(live, vidMode); const n = document.querySelector(".vf-bar .vf-n b"); if (n) n.textContent = vidFiltered(live).length; vidUrlSync(vidMode); }, 150); });
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("[data-vfreset]")) { vidF = { ...VF0, o: vidF.o }; renderVideos(); } });
  const vidLive = (mode) => EVVID.filter((x) => (mode ? vMode(x).includes(mode) : !vMode(x).length) && (!x.until || new Date(x.until + "T23:59Z") >= new Date()));
  // Video-Link aus der Hülle (#video/<id>, #wiki/peak-videos/<id>): Merker hfh:vidOpen "<id>|<Zeit>", gilt 60 s
  // Alte Video-ids (schon geteilte Links) -> neue Fassung
  const VIDALIAS = { "client-1.0-2026-12-15": "client-1.0-2026-12-15-hq", "peak-team-nekoma-2026-12-14": "peak-team-nekoma-2026-12-23-v2", "peak-team-nekoma-2026-12-16": "peak-team-nekoma-2026-12-23-v2", "peak-team-nekoma-2026-12-22": "peak-team-nekoma-2026-12-23-v2", "peak-team-nekoma-2026-12-23": "peak-team-nekoma-2026-12-23-v2" };
  function vidPending() {
    let v = null; try { v = sessionStorage.getItem("hfh:vidOpen"); } catch (e) {} if (!v) return null;
    const [id, t, seek] = v.split("|"); if (Date.now() - +t > 60000) { try { sessionStorage.removeItem("hfh:vidOpen"); } catch (e) {} return null; }
    const x = EVVID.find((y) => y.id === (VIDALIAS[id] || id)); if (!x) { try { sessionStorage.removeItem("hfh:vidOpen"); } catch (e) {} return null; }
    return seek ? Object.assign({}, x, { seek: +seek }) : x;
  }
  addEventListener("storage", (e) => { if (e.key === "hfh:vidOpen" && e.newValue && /videos$/.test(location.hash)) renderVideos(); });
  function renderVideos(mode) {
    if (mode != null) vidMode = mode; mode = vidMode;
    const pend = vidPending();
    if (pend) { const want = vMode(pend).includes(mode) || (!mode && !vMode(pend).length) ? mode : (vMode(pend)[0] || "");
      if (want !== (mode || "")) { location.hash = "#" + want + "videos"; return; }
      try { sessionStorage.removeItem("hfh:vidOpen"); } catch (e) {} vidCur = pend.id;
      setTimeout(() => { const vd = document.getElementById("vidMain"); if (!vd) return; vd.scrollIntoView({ block: "center" });
        // Kapitel-Link (#video/<id>/<Sekunde>): an die Stelle springen und, wenn der Browser es erlaubt, abspielen
        if (pend.seek) { vd.preload = "auto"; vd.addEventListener("loadedmetadata", () => { vd.currentTime = pend.seek; vd.play().catch(() => {}); }, { once: true }); vidLoad(vd); } }, 60); }
    const root = $("#tab-" + (mode ? mode + "videos" : "videos")); if (!root) return;
    ["videos", "ccvideos", "peakvideos"].forEach((k) => { const o = $("#tab-" + k); if (o && o !== root) o.innerHTML = ""; });   // nur eine Seite hat #vidMain
    const de = L() === "de", tt = (v) => (v.t[L()] || v.t.en).replace(/^Video: /, "").replace(/ \(Englisch\)$/, "");
    const live = vidLive(mode);
    if (!vidCur || !live.some((x) => x.id === vidCur)) vidCur = (live.find((x) => x.id.startsWith("hub-tour")) || live.find((x) => x.id.startsWith("beginner")) || live.find((x) => x.cat === "guide") || live[0] || {}).id;
    const cur = live.find((x) => x.id === vidCur);
    const spName = (v) => { const c = v.page && v.page.startsWith("player:") && CHARS.find((x) => String(x.id) === v.page.slice(7)); return c ? cName(c) : tt(v); };
    root.innerHTML = `<h1 class="ev-reg">${esc(VIDHEAD[mode][0])}</h1><p class="wk-intro">${VIDHEAD[mode][1][de ? "de" : "en"]}</p>
      ${cur ? `<div class="wk-panel ev-vid"><h2 class="wk-h2">${esc(tt(cur))}</h2><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">${vidShareBtn(cur.id)}</div><video id="vidMain" data-vid="${cur.id}" controls preload="none" playsinline poster="vid/${cur.id}.jpg" src="${evVidSrc(cur.id)}" style="width:100%;max-width:960px;aspect-ratio:16/9;border-radius:10px;background:#000;display:block;margin-top:8px"></video><div class="vidCh" data-vch="${cur.id}" style="max-width:960px"></div></div>` : ""}
      ${vidFilterBar(live, mode)}<div id="vidList">${vidListHtml(live, mode)}</div>`;
    vidUrlSync(mode);
  }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("#tab-videos [data-vplay], #tab-ccvideos [data-vplay], #tab-peakvideos [data-vplay]"); if (!b) return;
    vidCur = b.dataset.vplay; renderVideos(); const vd = document.getElementById("vidMain"); if (vd) { vd.scrollIntoView({ behavior: "smooth", block: "center" }); vd.play().catch(() => {}); } });
  // Lange Videos (> 24 MB, Grenze Cloudflare Pages) liegen als HLS in vid/<id>/m.m3u8 bzw. f.m3u8 (EVVID hls: true); abgespielt mit hls.js (lib/hls.light.min.js, Apache-2.0), Safari ohne MSE nativ
  const evVidSrc = (id) => EVVID.some((x) => x.id === id && x.hls) ? `vid/${id}/f.m3u8` : `vid/${id}-f.mp4`;
  let hlsLib = null;
  const vidLoad = (vd) => { if (vd._hls) vd._hls.start(); else if (!/\.m3u8$/.test(vd.src)) vd.load(); };   // Laden anstoßen, bevor abgespielt wird
  const hlsUp = (vd) => { const src = vd.getAttribute("src") || ""; if (!/\.m3u8$/.test(src)) return;
    if (vd._hls) { vd._hls.destroy(); vd._hls = null; }
    (hlsLib = hlsLib || new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "lib/hls.light.min.js"; sc.onload = () => ok(window.Hls); sc.onerror = no; document.head.appendChild(sc); })).then((Hls) => {
      if (!Hls || !Hls.isSupported()) return;   // dann spielt der Browser m3u8 selbst (Safari)
      if (vd.getAttribute("src") !== src || !vd.isConnected) return; const paused = vd.paused; vd.removeAttribute("src");
      // wie preload="none": die Videoteile laden erst beim Abspielen. Ohne das zog jeder Besuch der Startseite rund 10 MB vom Rundgang-Video (22.12.2026)
      const h = new Hls({ autoStartLoad: false }); vd._hls = h; let on = false;
      h.start = () => { if (on) return; on = true; h.startLoad(-1); };
      vd.addEventListener("play", h.start, { once: true }); h.loadSource(src); h.attachMedia(vd);
      if (!paused) vd.play().catch(() => {}); if (vd.preload === "auto") h.start();
    }).catch(() => {}); };
  new MutationObserver((ms) => ms.forEach((m) => { if (m.type === "attributes") { if (m.target.tagName === "VIDEO") hlsUp(m.target); }
    else m.addedNodes.forEach((n) => { if (n.nodeType === 1) (n.tagName === "VIDEO" ? [n] : n.querySelectorAll("video")).forEach(hlsUp); }); }))
    .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
  const evVid = (page = "events") => EVVID.filter((x) => (x.page || "events") === page && (!x.reg || page !== "events" || x.reg === evReg) && (!x.until || new Date(x.until + "T23:59Z") >= new Date())).map((v, i) => {
    return `<details class="wk-panel ev-vid"${i ? "" : " open"}><summary class="wk-h2">${esc(v.t[L()] || v.t.en)}</summary><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">${vidShareBtn(v.id)}</div><video data-vid="${v.id}" controls preload="none" playsinline poster="vid/${v.id}.jpg" src="${evVidSrc(v.id)}" style="width:100%;max-width:720px;aspect-ratio:16/9;border-radius:10px;background:#000;display:block;margin-top:8px"></video><div class="vidCh" data-vch="${v.id}" style="max-width:720px"></div></details>`; }).join("");
  // Kapitel unter jedem Video wie bei YouTube (14.12.): Zeitstempel aus discord/videos.json (ch, gebaut von tools/discord/dcvid.cjs);
  // ein Klick springt im Video an die Stelle und spielt ab.
  let vidChP = null;
  const vidChData = () => vidChP || (vidChP = fetch("../discord/videos.json").then((r) => (r.ok ? r.json() : {})).then((j) => j.videos || {}).catch(() => ({})));
  const mmss = (x) => Math.floor(x / 60) + ":" + String(x % 60).padStart(2, "0");
  function vidChFill(root) {
    const els = [...(root.querySelectorAll ? root.querySelectorAll("[data-vch]:not([data-done])") : [])];
    if (!els.length) return;
    vidChData().then((V) => els.forEach((el) => {
      el.dataset.done = "1"; const ch = (V[el.dataset.vch] || {}).ch || []; if (ch.length < 2) return;
      const de = L() === "de";
      el.innerHTML = `<details style="margin-top:8px"><summary class="hint2" style="cursor:pointer;margin:0">${de ? "Kapitel" : "Chapters"} (${ch.length})</summary><div style="display:grid;gap:2px;margin-top:6px">${ch.map((c) =>
        `<button type="button" data-vseek="${c.s}" style="display:flex;gap:10px;align-items:baseline;text-align:left;background:none;border:0;padding:3px 4px;border-radius:6px;cursor:pointer;color:inherit;font:inherit"><span style="color:#3b82f6;font-variant-numeric:tabular-nums;min-width:44px">${mmss(c.s)}</span><span>${esc(c.t)}</span></button>`).join("")}</div></details>`;
    }));
  }
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) vidChFill(n.matches && n.matches("[data-vch]") ? n.parentNode : n); }))).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-vseek]"); if (!b) return;
    const box = b.closest(".ev-vid"), vd = box && box.querySelector("video"); if (!vd) return; const t = +b.dataset.vseek;
    const go = () => { vd.currentTime = t; vd.play().catch(() => {}); };
    if (vd.readyState >= 1) go(); else { vd.preload = "auto"; vd.addEventListener("loadedmetadata", go, { once: true }); vidLoad(vd); if (/\.m3u8$/.test(vd.src)) vd.play().catch(() => {}); }
    vd.scrollIntoView({ behavior: "smooth", block: "center" }); });
  // Teilen-Link /v/<id> (functions/v/[id].js): Discord & Co. zeigen das Video mit Play-Knopf direkt im Chat
  function vidShareBtn(id) { const de = L() === "de"; return `<button type="button" class="hint2" data-vshare="${esc(id)}" title="${de ? "Link kopieren: spielt in Discord, WhatsApp usw. direkt im Chat" : "Copy link: plays right in Discord, WhatsApp and other chats"}" style="margin:8px 0 0;background:none;border:1px solid currentColor;border-radius:8px;padding:3px 10px;cursor:pointer;color:inherit">🔗 ${de ? "Link teilen" : "Share link"}</button>`; }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-vshare]"); if (!b) return;
    const o = /^https?:/.test(location.origin) ? location.origin : "https://fly-high-hub.pages.dev", u = o + "/v/" + b.dataset.vshare, de = L() === "de", t0 = b.textContent;
    const done = (ok) => { b.textContent = ok ? (de ? "✓ Link kopiert" : "✓ Link copied") : u; setTimeout(() => { b.textContent = t0; }, ok ? 2000 : 8000); };
    try { navigator.clipboard.writeText(u).then(() => done(true), () => done(false)); } catch (x) { done(false); } });
  let evReg = "gl", evKind = "", evView = "tl", evPred = (() => { try { return localStorage.getItem("hfh:evPred") === "1"; } catch (x) { return false; } })();
  const evTxt = (n) => !n ? "" : (n[L()] || n.en || n.de || n.ja || "");
  const evItem = (id) => { const it = EVD && EVD.items[id]; return it ? (it.n[L()] || it.n.en || it.n.ja || String(id)) : String(id); };
  const evD = (s) => new Date(s);
  /* Zeiten in den Tabellen: Global = UTC, Japan = japanische Zeit (UTC+9). Umrechnen in die Zeitzone des Besuchers (Frage Emder 10.12.). */
  const EVOFF = { gl: "Z", jp: "+09:00" }, p2 = (n) => String(n).padStart(2, "0");
  const evLoc = (s, reg) => { if (!s || s.length < 16 || s >= "2040") return s; const d = new Date(s.slice(0, 16) + ":00" + (EVOFF[reg] || "Z")); return isNaN(d) ? s : `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const evHM = (hm, day, reg) => evLoc(day + "T" + hm.slice(0, 5), reg).slice(11, 16);
  const evTz = () => { let z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (x) {} const o = -new Date().getTimezoneOffset(); return (z ? z.replace(/_/g, " ") + ", " : "") + "UTC" + (o < 0 ? "−" : "+") + Math.floor(Math.abs(o) / 60) + (o % 60 ? ":" + p2(Math.abs(o) % 60) : ""); };
  const evFmt = (s, withT) => { const d = evD(s); return d.toLocaleDateString(LOC(), { day: "2-digit", month: "2-digit", year: "numeric" }) + (withT ? " " + s.slice(11, 16) : ""); };
  const evRw = (ls) => `<span class="ev-rw">${ls.map(([id, n]) => { const it = EVD.items[id] || {}; return `<span class="ev-it r${it.r || 0}">${n > 1 ? `<b>${nf(n)}×</b> ` : ""}${esc(evItem(id))}</span>`; }).join("")}</span>`;
  function evLabel(l) {
    const t = evT(), [k, a, b] = l;
    if (k === "day") return t.day(a); if (k === "stars") return t.starsN(a); if (k === "rank") return t.rank(a, b); if (k === "rankRest") return t.rankRest;
    if (k === "prize") return t.prize(a, b); if (k === "chain") return t.chain(a, b); if (k === "stages") return t.stagesN(a); if (k === "capsule") return t.capsule(a);
    if (k === "bag") return t.bag; if (k === "chance") return t.chance(a, b); if (k === "phase") return t.phase(evFmt(a), evFmt(b)); if (k === "tasks") return t.tasksN(a); if (k === "round") return t.round(a, b); if (k === "points") return nf(a) + " " + t.pts;
    return t[k] || k;
  }
  function evSec(s) {
    const t = evT();
    const rows = s.rows.map(([l, r]) => `<tr><td class="nw">${esc(evLabel(l))}</td><td>${evRw(r)}</td></tr>`).join("");
    const tot = s.total ? `<tr class="ev-tot"><td class="nw">${t.total}</td><td>${evRw(s.total)}</td></tr>` : "";
    return `<details class="ev-sec"><summary>${esc(s.name ? evTxt(s.name) + " – " : "")}${esc(t.sec[s.t] || s.t)}</summary><table class="wk-tbl ev-tbl">${rows}${tot}</table>${s.days ? `<p class="hint2">${t.capDays(s.days)}</p>` : ""}</details>`;
  }
  let EVOLD = window.HFH_EVENTS_OLD || null, evOldLoading = false;
  function evLoadOld() {
    if (EVOLD || evOldLoading) return; evOldLoading = true;
    const sc = document.createElement("script"); sc.src = "lib/events-old.js";
    sc.onload = () => { EVOLD = window.HFH_EVENTS_OLD || { gl: [], jp: [] }; if (/^#?events$/.test(location.hash)) renderEvents(); };
    sc.onerror = () => { EVOLD = { gl: [], jp: [] }; };
    document.head.appendChild(sc);
  }
  const EVLAUNCH = { gl: "2025-07-31", jp: "2024-03-28" };
  /* App-Updates (Frage Emder 10.12.): Versionen aus der App-Store-Versionsgeschichte (Stand Dezember 2026), Datum = Store-Datum.
     Große Updates kommen zu den (halben) Jubiläen, dazwischen gelegentlich eins; der Rest kommt als Wartung ohne neue App-Version. */
  const EVUPD = {
    gl: [["2025-12-17", "1.1.4", { de: "Halbjahres-Jubiläum: Login-Bonus, Winter-Schatzsuche, UR Kageyama, SP Hinata (Sakura), Spezialitäten-Regeln, 3-fache Geschwindigkeit im 2D-Schnellmatch", en: "Half anniversary: login bonus, Winter Treasure Hunt, UR Kageyama, SP Hinata (Sakura), lineup specialty rules, 3x speed in 2D quick match" }],
      ["2026-02-11", "1.1.5", { de: "Banner für neue Spieler, neues App-Symbol, Fehlerbehebungen", en: "New-player banner, new app icon, bug fixes" }],
      ["2026-07-22", "1.1.9", { de: "1. Jubiläum: Check-in, Gym putzen (SP Ginjima gratis), UR-Wunsch, SP Hoshiumi und Hirugami, Minispiel Mitternachts-Schatzsuche, Auto-Zerlegen", en: "1st anniversary: check-in, Clean Up the Gym (free SP Ginjima), UR wish, SP Hoshiumi and Hirugami, Midnight Treasure Hunt mini game, auto dismantle" }]],
    jp: [["2024-07-29", "1.2.1", null], ["2024-10-30", "1.3.0", null], ["2025-03-27", "1.4.0", { de: "1. Jubiläum", en: "1st anniversary" }], ["2025-09-25", "1.5.0", { de: "1,5-jähriges Jubiläum", en: "1.5 anniversary" }],
      ["2025-11-27", "1.5.1", null], ["2026-03-19", "1.6.0", { de: "2. Jubiläum: Dankesfest, neues Event Fangen", en: "2nd anniversary: thanksgiving festival, new tag event" }], ["2026-05-21", "1.6.1", { de: "Neue Spieler, Verbesserungen", en: "New players, improvements" }]],
    // Prognose: nächstes großes Update zum nächsten (halben) Jubiläum
    pred: { gl: ["2027-01-20", { de: "Erwartet zum 1,5-jährigen Jubiläum (Global hatte große Updates zum Halbjahres- und 1. Jubiläum, Japan zu jedem halben Jubiläum)", en: "Expected for the 1.5 anniversary (Global had big updates at the half and 1st anniversary, Japan at every half anniversary)" }],
      jp: ["2027-03-18", { de: "Erwartet zum 3. Jubiläum (Japan: 1.4.0, 1.5.0 und 1.6.0 kamen jeweils zum Jubiläum)", en: "Expected for the 3rd anniversary (Japan: 1.4.0, 1.5.0 and 1.6.0 each came at an anniversary)" }] }
  };
  /* Spieler in Events (Fix 10.12.): auch Japan-only-Spieler (nicht in CHARS) aus dem Release-Plan, und ältere Lucky-Gacha-Einträge
     ohne CharID über den Namen zuordnen. evC liefert ein Objekt mit id/rarity, evCN den Namen. */
  const evC = (id) => { if (!id) return null; const c = charBy(id); if (c) return c; const r = RELC[id]; return r ? { id, rarity: r.r, _n: relName({ id, n: r.n }) } : null; };
  const evCN = (c) => c._n || cName(c);
  const evMemImg = (e) => { const en = String((e.n && e.n.en) || "").toUpperCase(), m = en && MEMS.find((x) => String(x.name).toUpperCase() === en); return m ? `<img class="mem" src="${img.mem(m.id)}" alt="" onerror="this.remove()">` : ""; };
  const evNorm = (x) => String(x || "").toUpperCase().replace(/（/g, "(").replace(/）/g, ")").replace(/^SP\s+/, "").replace(/\s+/g, " ").trim();
  let EVNAME = null;
  const evCharByName = (n) => { if (!n) return null; if (!EVNAME) { EVNAME = {}; CHARS.forEach((c) => { EVNAME[evNorm(c.name)] = c.id; }); if (REL) REL.chars.forEach((c) => { if (c.n) ["en", "ja"].forEach((k) => { if (c.n[k]) EVNAME[evNorm(c.n[k])] = EVNAME[evNorm(c.n[k])] || c.id; }); }); }
    for (const k of ["en", "ja"]) { const id = EVNAME[evNorm(n[k])]; if (id) return id; } return null; };
  function evList(reg, withPred) {
    if (!EVD) return [];
    const sch = (EVD.sch || {})[reg] || {}, fix = (e) => e.k === "guess" && e.pairs && typeof e.pairs[0][0] === "number" ? Object.assign({}, e, { pairs: e.pairs.map(([x, y]) => [sch[x], sch[y]]) }) : Object.assign({}, e);
    // Nur was nach dem Start der jeweiligen Fassung lief: Global ab 31.07.2025, Japan ab 28.03.2024. Ältere Einträge sind Altlasten in den Tabellen.
    const loc = (e) => { e.s0 = e.s; e.e0 = e.e; e.s = evLoc(e.s, reg); e.e = evLoc(e.e, reg); if (e.draw) e.draw = evLoc(e.draw, reg); return e; };
    const L0 = EVLAUNCH[reg], inGame = (e) => !L0 || (e.e || e.s) >= L0, clamp = (e) => { if (L0 && e.s < L0) e.s = L0 + "T00:00"; return e; };
    const ls = EVD[reg].concat(EVOLD ? EVOLD[reg] : []).filter((e) => e.k !== "expire" && inGame(e)).filter(((seen) => (e) => { const j = JSON.stringify(e); if (seen.has(j)) return false; seen.add(j); return true; })(new Set())).map(fix).map(clamp).map(loc);
    // Japan-only Texte: Banner-Namen aus Global (gleiche ID), Memory-Namen über den japanischen Spielernamen
    const glB = {}, glJ = {}; if (REL) REL.gl.forEach((b) => { glB[b.id] = b.name; if (b.name && b.name.ja) glJ[b.name.ja] = b.name; });
    const hasL = (n) => n && (n.de || n.en);
    ls.forEach((e) => { if ((e.k === "luck" || e.k === "sp") && !e.char) { const id = evCharByName(e.n); if (id) e.char = id; } });
    // Memory → Spieler über den japanischen Namen samt Variante (englische Memory-Namen sind teils anders geschrieben, z. B. YUUJI)
    const jn = (x) => String(x || "").replace(/\(/g, "（").replace(/\)/g, "）").replace(/\s+/g, "");
    if (REL) ls.forEach((e) => { if (e.k !== "mem" || e.char || !e.n || !e.n.ja) return; const t = jn(e.n.ja), c = REL.chars.filter((x) => x.n && x.n.ja && t.includes(jn(x.n.ja))).sort((x, y) => jn(y.n.ja).length - jn(x.n.ja).length)[0]; if (c) e.char = c.id; });
    ls.forEach((e) => { if (e.k === "mem" && !hasL(e.n) && e.n && e.n.ja) { const c = REL && REL.chars.find((x) => x.n && x.n.ja && e.n.ja.includes(x.n.ja)); if (c) e.n = Object.assign({}, c.n); } });
    EVUPD[reg].forEach(([d, v, note]) => ls.push({ k: "update", n: { de: "App-Update " + v, en: "App update " + v }, s: d, e: d, note }));
    { const [d, note] = EVUPD.pred[reg]; if (!ls.some((e) => e.k === "update" && e.s >= d.slice(0, 7))) ls.push({ k: "update", n: { de: "Nächstes App-Update", en: "Next app update" }, s: d, e: d, note, pred: true, upd: true }); }
    if (REL) REL[reg].forEach((b) => { const x = { k: "banner", n: hasL(b.name) ? b.name : Object.assign({}, b.name, glJ[b.name && b.name.ja] || glB[b.id] || {}), s: b.s, e: b.e || b.s, chars: b.c, kind: b.kind }; if (inGame(x)) ls.push(loc(clamp(x))); });
    // Prognose (Wunsch Emder 10.12.): Global folgt Japan mit Abstand LAG Tage (Median der letzten Spieler, wie im Release-Plan).
    // Japan-Events, die verschoben nach dem letzten bekannten Global-Termin liegen, kommen als Prognose dazu (e.pred).
    if (withPred && reg === "gl") {
      /* Welche Methode je Event-Art (Rückblick Global 03/2026–01/2027, Abweichung in Tagen):
         Global-Rhythmus: Themensaison 0, Practice Time 7, Infinite 20 (JP 49), Tactics 16 (JP 28), Meisterschaft 44 (JP 49), Schatzsuche 75 (JP 95),
         dazu die festen Takte von Match Streak / Chain Pack / Vorbesteller-Paket. JP + Abstand: BBQ 14 (28), Match Guess 28 (30), Memory Game 23 (36),
         Geschenke tauschen 5 (22) und alles mit Spielern. Feste/Jubiläen: eigener Kalender der Fassung (siehe unten). */
      const RHY = new Set(["bp", "streak", "chain", "pre", "common", "infinite", "rogue", "freedom", "treasure"]);
      const REC = new Set(["streak", "chain", "pre", "common", "canteen", "periodic"]), sh = (x, t, d) => x && x < "2040" ? evLoc(addDays(x.slice(0, 10), LAG + (d || 0)) + "T" + t, "gl") : x;
      // letzter Termin laut Spieltabellen (ohne Banner-Plan und App-Updates)
      const last = ls.reduce((m, e) => !["banner", "update"].includes(e.k) && e.s < "2040" && e.s > m ? e.s : m, "");
      // Fix 22.12.: Grenze je Event-Art statt ein gemeinsames "last". Vorher hat ein weit voraus angekündigtes Banner (oder das erwartete
      // App-Update) alle Prognosen davor verschluckt (SP-Events Februar bis Mai fehlten).
      const lastK = {}; ls.forEach((e) => { if (!e.pred && e.s < "2040" && !(e.s <= (lastK[e.k] || ""))) lastK[e.k] = e.s; });
      // Spieler-Events, Banner, Match Streak und Chain Pack zählen ab dem letzten Termin ihrer eigenen Art, der Rest ab dem Tabellen-Ende.
      const made = String(EVD.made || "").slice(0, 10), OWN = new Set(["sp", "mem", "luck", "banner", "streak", "chain"]);
      const after = (k) => { if (!OWN.has(k)) return last; const a = lastK[k] || "", b = made ? made + "T99" : ""; return a > b ? a : b; };
      const glSp = new Set(ls.filter((e) => e.k === "sp" && e.char).map((e) => e.char));
      // Spieler, die Global schon hatte: deren Reruns/Lucky Gacha/Memorys in Japan nicht als Global-Prognose zeigen (Frage Emder 10.12.)
      const glHas = new Set(); ls.forEach((e) => { (e.chars || []).forEach((id) => glHas.add(id)); });
      const isNew = (id) => id && !glHas.has(id), named = (n) => n && (n.en || n.de);
      evList("jp").forEach((j) => { if (REC.has(j.k)) return;
        if (j.k === "banner" && !(j.chars || []).some(isNew)) return;
        if ((j.k === "luck" || j.k === "mem") && !isNew(j.char)) return;
        if (j.k === "sp" && (!j.char || glSp.has(j.char))) return; // Character Event fehlt noch, auch wenn das Banner schon angekündigt ist
        if (RHY.has(j.k)) return; // kommen aus dem Global-Rhythmus (unten)
        if (j.k === "fest") return; // Feste hängen an Jahreszeit/Jubiläum der Fassung (Halloween, Neujahr …), nicht an den Abstand
        if (!j.char && !(j.chars || []).length && !named(j.n)) return; // Global-Takt: Start 06:00 UTC, Ende 05:59 UTC am Folgetag des japanischen Endtags
      const s2 = sh(j.s0 || j.s, "06:00"); if (s2 <= after(j.k)) return; const x = Object.assign({}, j, { n: named(j.n) || j.k === "banner" ? j.n : null, s: s2, e: j.e === j.s ? s2 : sh(j.e0 || j.e, "05:59", 1), pred: true, jpS: j.s }); delete x.s0; delete x.e0; delete x.newC; if (x.draw) x.draw = addDays(x.draw.slice(0, 10), LAG) + x.draw.slice(10); ls.push(x); });
      const jpAll = evList("jp"), horizon = jpAll.reduce((m, e) => e.s < "2040" && e.s > m ? e.s : m, "").slice(0, 10), hz = horizon ? addDays(horizon, LAG) : addDays(last.slice(0, 10), 180);
      const days = (a2, b2) => Math.round((new Date(b2.slice(0, 10) + "T12:00") - new Date(a2.slice(0, 10) + "T12:00")) / 864e5);
      // Global-Rhythmus: je Event (Art + Name) typischer Abstand (Median der letzten 5) ab dem letzten Termin weiterführen
      const byK = {}; ls.forEach((e) => { if (!RHY.has(e.k) || e.pred || e.e >= "2040") return; const key = e.k + "|" + ((e.n && e.n.en) || "") + "|" + (e.sub || ""); (byK[key] = byK[key] || []).push(e); });
      Object.values(byK).forEach((g) => {
        g.sort((x, y) => x.s < y.s ? -1 : 1); const ds = [...new Set(g.map((e) => (e.s0 || e.s).slice(0, 10)))]; if (ds.length < 3) return;
        const gaps = ds.slice(1).map((d, i) => days(ds[i], d)).slice(-5).sort((x, y) => x - y), gap = gaps[Math.floor(gaps.length / 2)]; if (gap < 7) return;
        const t0 = g[g.length - 1], dur = days(t0.s0 || t0.s, t0.e0 || t0.e); let d = ds[ds.length - 1];
        for (let i = 0; i < 60; i++) { d = addDays(d, gap); if (d > hz) break; const s2 = evLoc(d + "T06:00", "gl"); if (s2 <= after(t0.k)) continue;
          const x = Object.assign({}, t0, { s: s2, e: evLoc(addDays(d, dur) + "T05:59", "gl"), pred: true, rhy: gap }); delete x.s0; delete x.e0; delete x.newC; ls.push(x); }
      });
      // Feste nach Kalender (Prüfung 12.12.: Global folgt Japan bei Events NICHT mit festem Abstand, nur bei Spielern; Halloween/Neujahr
      // liegen in beiden Fassungen am selben Kalendertag): jedes Global-Fest (außer Jubiläum) ein Jahr später wieder, gleicher Wochentag.
      const fests = {}; ls.forEach((e) => { if (e.k !== "fest" || e.pred || /anniv/i.test((e.n && e.n.en) || "")) return; const key = (e.n && e.n.en) || ""; if (!fests[key] || e.s > fests[key].s) fests[key] = e; });
      Object.values(fests).forEach((f) => { const f0 = (f.s0 || f.s).slice(0, 10), dur = days(f0, f.e0 || f.e); for (let y = 1; y <= 2; y++) { const d = addDays(f0, 364 * y); if (d > hz) break;
        if (ls.some((e) => e.k === "fest" && ((e.n && e.n.en) || "") === ((f.n && f.n.en) || "") && Math.abs(days(e.s0 || e.s, d)) <= 30)) continue;
        const x = Object.assign({}, f, { s: evLoc(d + "T06:00", "gl"), e: evLoc(addDays(d, dur) + "T05:59", "gl"), pred: true, yearly: true }); delete x.s0; delete x.e0; ls.push(x); } });
      // Jubiläen (Wunsch Emder 10.12.): Global 1. Jubiläum = Anniversary-Fest um Start + 1 Jahr; danach alle 26 Wochen (halbes/ganzes Jubiläum).
      // Inhalt: was Japan zum gleichen Jubiläum hatte (Fest-Event um JP-Start + n Jahre).
      const fy = (reg2, base, n) => { const tg = addDays(base, Math.round(n * 365)); return (reg2 === "gl" ? ls : jpAll).filter((e) => e.k === "fest" && !e.pred && Math.abs(days(e.s0 || e.s, tg)) <= 21)[0]; };
      const a1 = fy("gl", EVLAUNCH.gl, 1);
      if (a1) for (let n = 1.5; n <= 3; n += 0.5) {
        const d = addDays((a1.s0 || a1.s).slice(0, 10), Math.round((n - 1) * 2) * 182), s2 = evLoc(d + "T06:00", "gl"); if (d > addDays(hz, 60) || ls.some((e) => !e.pred && e.k === "fest" && /anniv/i.test((e.n && e.n.en) || "") && Math.abs(days(e.s0 || e.s, d)) <= 35)) continue;
        const jf = fy("jp", EVLAUNCH.jp, n), jd = jf ? (jf.s0 || jf.s).slice(0, 10) : "";
        const also = jd ? [...new Set(jpAll.filter((e) => e !== jf && Math.abs(days(e.s0 || e.s, jd)) <= 3 && !REC.has(e.k)).map((e) => evTxt(e.n) || "").filter((x) => x && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(x)))] : [];
        ls.push(Object.assign({}, jf || {}, { k: "fest", n: { de: (String(n).replace(".", ",")) + "-jähriges Jubiläum", en: n + " Anniversary", ja: "" }, s: s2, e: evLoc(addDays(d, 28) + "T05:59", "gl"), pred: true, anniv: n, jpS: jf ? jf.s : "", jpAlso: also, s0: undefined, e0: undefined, newC: undefined }));
      }
    }
    ls.sort((x, y) => x.s < y.s ? -1 : x.s > y.s ? 1 : x.k < y.k ? -1 : 1);
    // erstes Banner eines Spielers in dieser Fassung = neuer Spieler (sonst Rerun)
    const seen = new Set(); ls.forEach((e) => { if (e.k !== "banner") return; e.newC = (e.chars || []).filter((id) => !seen.has(id)); e.chars.forEach((id) => seen.add(id)); });
    return ls;
  }
  // ---- Popup im Spiel-Look (Wunsch Emder 10.12.): Hintergründe und Item-Icons aus den Spieldateien (img/ev, aus ui/activity/*.ab und icon.ab)
  function evBg(e) {
    const en = String((e.n && e.n.en) || "").toLowerCase(), k = e.k;
    if (k === "sp" && e.bg) return "sp" + e.bg;
    if (k === "bp") return "bp";
    if (k === "treasure") return /winter|snow/.test(en) ? "winter" : /beach|strand/.test(en) ? "beach" : "gym";
    if (k === "chain") return "chain";
    if (k === "fate") return "fate";
    if (k === "infinite") return "infinite";
    if (["aceduel", "freedom", "national", "rogue", "scrim", "reserve", "guess", "streak"].includes(k)) return "court";
    if (k === "fest") return /ghost|hallow/.test(en) ? "halloween" : /winter|new year|newyear|snow/.test(en) ? "school" : /anniv/.test(en) ? "anniv" : "pink";
    if (k === "ptheme" || k === "diy") return "pink";
    if (k === "luck" || k === "mem" || k === "banner") return "sky";
    if (k === "common" || k === "pre" || k === "periodic") return "public";
    return "blue";
  }
  /* Echte Spielbilder im Popup (Wunsch Emder 12.12.: "die Namen sagen mir nichts, mit einem Klick sehen, wie es aussah").
     Banner: Werbebanner des Spielers aus dem Startbildschirm (UI_System_BannerImage_* in language/<sprache>/ui/home.ab), img/ev/ban/<de|en>/<Karten-ID>.webp.
     Events: Hintergrund der Event-Ansicht + englisches Event-Logo aus den Global-Bundles, zusammengesetzt mit tools/events-assets/compose.py, img/ev/art/<key>.webp.
     Fehlt ein Bild im Spiel-Dump, sagt das Popup das offen (kein Ersatzbild als "echt" ausgeben). */
  const EVBAN = new Set([1109, 1201, 1301, 1601, 1704, 2301, 2605, 2606, 2707, 2711, 5001, 5003, 5004, 5005, 5101, 5102, 5103, 5104, 5201, 5202, 5203, 5204, 5205, 5206, 5301, 5302, 5303, 5304, 5305, 5306, 5401, 5402, 5501, 5502, 5503, 5504, 5505, 5506, 5507, 5601, 5602, 5603, 5701, 5702, 5801, 5802, 5901, 5902, 5903, 6001, 6002, 6101, 6102]);
  const EVIT = {
    de: { ban: "Banner im Spiel", banOf: (n) => `Werbebanner von ${n} im Spiel`, banMiss: (n) => `Für ${n} ist im Spiel-Dump kein Bannerbild enthalten.`, banMissN: (n) => `Ohne Bannerbild im Spiel-Dump: ${n}.`, banSel: "Die Auswahl-Banner selbst sind im Spiel-Dump nicht als Bild enthalten. Hier die Werbebanner der wählbaren Spieler:", banGl: "Bild aus der Global-Fassung (die Japan-Fassung ist nicht im Dump).", gen: "Für dieses Event gibt es im Spiel-Dump kein eigenes Bild, gezeigt wird ein allgemeiner Spielhintergrund." },
    en: { ban: "Banner in the game", banOf: (n) => `In-game banner of ${n}`, banMiss: (n) => `The game files contain no banner image for ${n}.`, banMissN: (n) => `No banner image in the game files: ${n}.`, banSel: "The select banners themselves are not in the game files as an image. Here are the banners of the selectable players:", banGl: "Image from the Global version (the Japan version is not in the files).", gen: "The game files have no own image for this event, a general game background is shown." } };
  const evIT = () => EVIT[L()] || EVIT.en;
  const evBanSrc = (id) => `img/ev/ban/${L() === "de" ? "de" : "en"}/${id}.webp`;
  function evArt(e) {
    const en = String((e.n && e.n.en) || "").toLowerCase(), ja = String((e.n && e.n.ja) || ""), k = e.k;
    const FATE = [[/concept/, "concepts"], [/crow.*cat/, "crowcat"], [/frenzied/, "skies"], [/strongest/, "strongest"], [/seagull/, "seagulls"], [/top contender/, "top"]];
    const fk = (n) => { for (const [r, x] of FATE) if (r.test(n)) return x; return ""; };
    if (k === "fate") return /karasuno vs/.test(en) ? "fate-ksvs" : fk(en) ? "fate-" + fk(en) : "fate-rivalry";
    if (k === "pre") { const f = evList(evReg).find((x) => x.k === "fate" && x.s0 <= addDays((e.s0 || e.s).slice(0, 10), 3) && x.e0 >= (e.s0 || e.s)); const x = f && fk(String((f.n && f.n.en) || "").toLowerCase()); return x ? "pre-" + x : "pre"; }
    if (k === "common") return /daily spin/.test(en) ? "spin" : /practice|練習/.test(en + ja) ? "practice" : /exchange/.test(en) ? "exchange" : /monthly/.test(en) ? "monthly" : /takeda/.test(en) ? "takeda" : /special training/.test(en) ? "training" : /yaku/.test(en) ? "yaku" : "";
    if (k === "fest") return /winter trial/.test(en) ? "wintertrial" : /new year/.test(en) ? "newyear" : /anniv/.test(en) ? "anniv" : /ghost/.test(en) ? "ghost" : "";
    if (k === "treasure") return /winter/.test(en) ? "t-winter" : /beach/.test(en) ? "t-beach" : /gym|体育館/.test(en + ja) ? "t-gym" : "";
    if (k === "ptheme" || (k === "banner" && /ur wish/.test(en))) return /benkei/.test(en) ? "pt-benkei" : /middle blocker/.test(en) ? "pt-mb" : /defensive/.test(en) ? "pt-def" : /fierce spiker|強烈スパイク/.test(en + ja) ? "pt-fierce" : /ur wish/.test(en) ? "pt-urwish" : /セッター/.test(ja) ? "pt-setter" : /熱意/.test(ja) ? "pt-zeal" : /稲荷崎/.test(ja) ? "pt-proud" : /テクニック/.test(ja) ? "pt-dominate" : "";
    return { guess: "guess", chain: "chain", luck: "luck", mem: "mem", bp: "bp", freedom: "freedom", canteen: "canteen", running: "running", mini: "memgame", bbq: "bbq", diy: "diy", scrim: "scrim" }[k] || "";
  }
  function evHero(e, name, st, when) {
    const t = evT(), it = evIT(), ids = e.k === "banner" ? (e.newC && e.newC.length ? e.newC : e.chars || []) : e.char ? [e.char] : [];
    const kind = e.k === "banner" ? (e.newC && e.newC.length ? t.newChar : kindN(e.kind)) : t.k[e.k] || e.k;
    const title = `<div class="evg-title"><span class="evg-kind">${esc(kind)}</span><h2>${esc(name)}</h2><div class="evg-time"><span>⏱ ${when}</span>${st}</div></div>`;
    const art = evArt(e);
    if (e.k === "banner" && !art) {
      const cn = (id) => evC(id) ? evCN(evC(id)) : relName({ id, n: (RELC[id] || {}).n });
      const glNote = evReg === "jp" ? `<p class="evg-bnote">${esc(it.banGl)}</p>` : "";
      if (ids.length === 1) {
        const id = ids[0];
        if (EVBAN.has(id)) return `<div class="evg-ban"><a href="${evBanSrc(id)}" target="_blank" rel="noopener" title="${esc(it.banOf(cn(id)))}"><img src="${evBanSrc(id)}" alt="${esc(it.banOf(cn(id)))}" loading="lazy"></a></div><div class="evg-hero evg-bar">${title}</div>${glNote}`;
        return `<div class="evg-hero" style="background-image:url(img/ev/bg/${evBg(e)}.webp)"><div class="evg-shade"></div>${evPics(ids)}${title}</div><p class="evg-bnote miss">⚠ ${esc(it.banMiss(cn(id)))}</p>`;
      }
      const have = ids.filter((id) => EVBAN.has(id)), miss = ids.filter((id) => !EVBAN.has(id));
      return `<div class="evg-hero" style="background-image:url(img/ev/bg/${evBg(e)}.webp)"><div class="evg-shade"></div>${evPics(ids)}${title}</div>${have.length ? `<p class="evg-bnote">${esc(it.banSel)}</p><div class="evg-bans">${have.map((id) => `<a href="${evBanSrc(id)}" target="_blank" rel="noopener" title="${esc(cn(id))}"><img src="${evBanSrc(id)}" alt="${esc(cn(id))}" loading="lazy"></a>`).join("")}</div>` : ""}${miss.length ? `<p class="evg-bnote miss">⚠ ${esc(it.banMissN(miss.map(cn).join(", ")))}</p>` : ""}${glNote}`;
    }
    if (art) {
      const keep = ["luck", "mem"].includes(e.k);
      return `<div class="evg-hero art" style="background-image:url(img/ev/art/${art}.webp)"><div class="evg-shade"></div>${keep ? evPics(ids) : ""}${title}</div>`;
    }
    return `<div class="evg-hero" style="background-image:url(img/ev/bg/${evBg(e)}.webp)"><div class="evg-shade"></div>${evPics(ids)}${title}</div>${e.k !== "sp" && e.k !== "update" ? `<p class="evg-bnote">ℹ ${esc(it.gen)}</p>` : ""}`;
  }
  const evPics = (ids) => { const p = ids.filter((id) => evC(id)).slice(0, 3).map((id) => `<a href="#player-${id}" title="${esc(evCN(evC(id)))}"><img src="${img.photo(id)}" alt="" onerror="this.remove()"></a>`).join(""); return p ? `<div class="evg-pics">${p}</div>` : ""; };
  function evDesc(e) { const d = (evT().kd || {})[e.k]; return d ? `<p class="evg-desc">${esc(d)}</p>` : ""; }
  const evTile = ([id, n]) => { const it = EVD.items[id] || {}, nm = evItem(id);
    return `<span class="evg-it r${it.r || 0}" title="${esc(nm)}${n > 1 ? " ×" + nf(n) : ""}">${it.ic ? `<img src="img/ev/it/${it.ic.toLowerCase()}.webp" alt="" onerror="this.replaceWith(Object.assign(document.createElement('em'),{textContent:this.parentNode.title}))">` : `<em>${esc(nm)}</em>`}${n > 1 ? `<b>${n >= 10000 ? nf(Math.round(n / 1000)) + "K" : nf(n)}</b>` : ""}</span>`; };
  /* Chain Pack wie im Spiel (Wunsch Emder 12.12.): Tafeln in Schlangenform, 3 je Reihe, Pfeile dazwischen, Free/Preis-Knopf auf dem Sockel.
     Grafiken aus der Chain-Pack-Ansicht des Spiels in img/ev/chain/ (fehlt eine, greift das CSS-Ersatzbild). */
  function evChain(sx) {
    const t = evT(), N = window.innerWidth < 600 ? 2 : 3, pos = (i) => { const r = Math.floor(i / N), c = i % N; return [r, r % 2 ? N - 1 - c : c]; };
    let h = "";
    sx.rows.forEach(([l, r], i) => {
      const [row, col] = pos(i), p = l[1], n = l[2];
      const btn = p ? `<span class="evc-btn" title="${esc(evLabel(l))}"><img src="img/ev/chain/gem.webp" alt="">${nf(n)}</span>` : `<span class="evc-btn free${i === 0 ? " on" : ""}">Free</span>`;
      h += `<div class="evc-pk" style="grid-row:${row * 2 + 1};grid-column:${col * 2 + 1}"><div class="evc-in"><span class="evg-its">${r.map(evTile).join("")}</span></div>${btn}</div>`;
      if (i + 1 < sx.rows.length) {
        const [r2, c2] = pos(i + 1);
        h += r2 === row ? `<i class="evc-ar ${c2 > col ? "r" : "l"}" style="grid-row:${row * 2 + 1};grid-column:${Math.min(col, c2) * 2 + 2}"></i>`
          : `<i class="evc-ar d" style="grid-row:${row * 2 + 2};grid-column:${col * 2 + 1}"></i>`;
      }
    });
    return `<section class="evg-sec evc"><h3>${esc(t.sec.chain)}</h3><div class="evc-grid n${N}">${h}</div></section>`;
  }
  function evSecG(sx) {
    const t = evT();
    if (sx.t === "chain") return evChain(sx);
    if (sx.t === "pool" || sx.t === "prizes" || sx.t === "bp") return `<section class="evg-sec"><h3>${esc(t.sec[sx.t] || sx.t)}</h3><div class="evg-grid">${sx.rows.map(([l, r]) => `<div class="evg-cell"><span class="evg-its">${r.map(evTile).join("")}</span><small>${esc(evLabel(l))}</small></div>`).join("")}</div></section>`;
    const rows = sx.rows.map(([l, r]) => `<div class="evg-row"><span class="evg-l">${esc(evLabel(l))}</span><span class="evg-its">${r.map(evTile).join("")}</span></div>`).join("");
    const tot = sx.total ? `<div class="evg-row tot"><span class="evg-l">${t.total}</span><span class="evg-its">${sx.total.map(evTile).join("")}</span></div>` : "";
    return `<section class="evg-sec"><h3>${esc(sx.name ? evTxt(sx.name) + " – " : "")}${esc(t.sec[sx.t] || sx.t)}</h3>${rows}${tot}${sx.days ? `<p class="hint2">${t.capDays(sx.days)}</p>` : ""}</section>`;
  }
  function evCard(e, now, game) {
    const t = evT(), s = evD(e.s), en = evD(e.e), live = s <= now && en >= now, past = en < now, one = e.s === e.e;
    const dd = (d) => Math.ceil((d - now) / 864e5);
    const perm = e.e.slice(0, 4) >= "2040";
    const st = perm ? `<span class="ev-st live">${t.perm}</span>` : past ? `<span class="ev-st past">${t.ended}</span>` : live ? `<span class="ev-st live">${t.now} · ${one ? "" : t.left(Math.floor((en - now) / 864e5))}</span>` : `<span class="ev-st fut">${t.soon(dd(s))}</span>`;
    const c = e.char && evC(e.char);
    const name = e.k === "luck" && c ? evCN(c) : (evTxt(e.n) || t.k[e.k]);
    let body = "";
    if (c && !game) body += `<a class="wk-bc" href="#player-${c.id}"><img src="${img.head(c.id)}" alt="">${esc(evCN(c))}</a>`;
    if (e.chars && !game) body += `<div class="wk-bch">${e.chars.map((id) => { const x = evC(id); return x ? `<a class="wk-bc" href="#player-${x.id}"><img src="${img.head(x.id)}" alt="">${esc(evCN(x))}</a>` : `<span>${esc(relName({ id, n: (RELC[id] || {}).n }))}</span>`; }).join("")}</div>`;
    if (e.k === "mem") { const en2 = (e.n && e.n.en || "").toUpperCase(), m = MEMS.find((x) => String(x.name).toUpperCase() === en2); body += `<p class="hint2">${m ? a("memory-" + m.id, esc(t.memNew)) : esc(t.memNew)}</p>`; }
    if (e.draw) body += `<p class="hint2">${t.draw(evFmt(e.draw, true))}</p>`;
    if (e.cur) body += `<p class="hint2">${t.cur}: ${e.cur.map((i) => esc(evItem(i))).join(", ")}</p>`;
    if (e.parts && e.parts.length > 1) body += `<p class="hint2">${t.parts}: ${e.parts.map((p) => esc(evTxt(p))).join(" · ")}</p>`;
    if (e.k === "guess") {
      const sch = (n) => evTxt(n).replace(/\s*(GAKUEN\s+)?HIGH SCHOOL$/i, "").replace(/-?\s*(GAKUEN-?\s*)?OBERSCHULE$/i, "").toLowerCase().replace(/(^|[\s-])\S/g, (m) => m.toUpperCase());
      const st0 = evReg === "gl" && e.s.slice(0, 10) === "2026-12-09" ? 9 : 0, n = e.pairs.length;
      const dayOf = (i) => { if (!st0) return ""; const d = new Date(e.s.slice(0, 10) + "T12:00"); d.setDate(d.getDate() + ((i + 1 - st0 + n) % n)); return d.toLocaleDateString(LOC(), { day: "2-digit", month: "2-digit" }); };
      const today = new Date(); today.setHours(12, 0, 0, 0);
      const order = st0 ? e.pairs.map((p, i) => i).sort((x, y) => ((x + 1 - st0 + n) % n) - ((y + 1 - st0 + n) % n)) : e.pairs.map((p, i) => i);
      body += `<p class="hint2">${esc(t.guessTimes(e.times[0].split(",").map((x) => evHM(x, (e.s0 || e.s).slice(0, 10), evReg)).join(","), evHM(e.times[1], (e.s0 || e.s).slice(0, 10), evReg)))}</p>`;
      if (MG && evReg === "gl" && (e.s0 || e.s).slice(0, 10) === "2026-12-09") body += mgBlock(e, sch); else
      body += `<details class="ev-sec"${live ? " open" : ""}><summary>${t.guessH} (${n})</summary><table class="wk-tbl ev-tbl ev-pairs">${order.map((i) => { const [x, y] = e.pairs[i], dl = dayOf(i), isT = st0 && dl === today.toLocaleDateString(LOC(), { day: "2-digit", month: "2-digit" });
        return `<tr${isT ? ' class="on"' : ""}><td class="nw">${dl ? dl + (isT ? " ◀" : "") : ""}</td><td class="nw hint2">#${i + 1}</td><td>${esc(sch(x))} <i>vs</i> ${esc(sch(y))}</td></tr>`; }).join("")}</table><p class="hint2">${esc(st0 ? t.guessOrder : t.guessOrderJp)}</p></details>`;
    }
    if (e.note) body = `<p class="hint2">${esc(evTxt(e.note))}</p>` + body;
    if (e.pred && !e.upd) body = `<p class="evg-pred">🔮 ${esc(e.anniv ? t.predAnniv(e.anniv, e.jpS ? evFmt(e.jpS) : "", (e.jpAlso || []).join(", ")) : e.yearly ? t.predYear : e.rhy ? t.predRhy(e.rhy) : t.predNote(evFmt(e.jpS), LAG))}</p>` + body;
    if (e.k === "banner") body += `<p class="hint2">${a("banners", t.bannerSee)}</p>`;
    body += (e.sec || []).map(game ? evSecG : evSec).join("");
    const when = one ? evFmt(e.s, true) : perm ? t.since(evFmt(e.s, true)) : `${evFmt(e.s, true)} – ${evFmt(e.e, true)}`;
    if (game) return evHero(e, name, st, when) + `<div class="evg-body">${evDesc(e)}${body}</div>`;
    return `<div class="ev-card k-${e.k}${e.pred ? " pred" : ""}${live ? " live" : ""}${past ? " past" : ""}"><div class="ev-h"><span class="ev-kind">${esc(e.k === "banner" ? kindN(e.kind) : t.k[e.k] || e.k)}</span><b>${esc(name)}</b>${st}</div><div class="ev-when">${when}</div>${body}</div>`;
  }
  /* ---------------------------------------------------------------- Match Guess (lib/matchguess.js, 10.12.2026)
     Paarungen mit Aufstellung, Laune-Smileys und Buff wie im Spiel (Grafiken aus matchguessview.ab), Gewinnchancen aus dem Peak-PvP. */
  const MG = window.HFH_MG || null;
  const MGT = {
    de: { h: "Paarungen, Aufstellungen und Chancen", chance: "Gewinnchance", res: "Ergebnis", today: "heute", day: "Tag unbekannt", lu: "Aufstellung im Spiel",
      luMaybe: "Mögliche Aufstellungen (eine der 5 wird ausgelost)", pool: (n) => `Mögliche Buffs (${n}, einer wird ausgelost)`, spec: "Spezialität", libero: "Libero",
      pDay: (p, a, b) => `Mit Laune, Buffs und Spezialitäten-Konter von heute: ${a} ${p} %, ${b} ${100 - p} %.`,
      moodH: "Laune (Smileys)", moodTxt: "Jeder Spieler bekommt pro Match eine Laune: gut = Werte +15 bis 25 %, normal = ±0 bis 5 %, schlecht = −15 bis 25 %. Starke Karten haben öfter schlechte Laune:",
      rar: "Seltenheit", how: "Chance = Anteil gewonnener Matches im Simulator (Peak-PvP, Satz bis 5, Level 80, alle Skills Stufe 1, ohne Potentials und Memory, je 3.000 Matches mit ausgeloster Aufstellung, Laune und Buff). Jede Aufstellung hat im Spiel einen eigenen Werte-Faktor (×1,77 bis ×2,24, aus den Spieldaten, per Mitschnitt bestätigt). Der Spezialitäten-Konter zählt: Jede Schule hat ihre Spezialität wie im Spiel unter Team Info (Karasuno Quick, Aoba Johsai Power, Nekoma Receive, Date Kogyo Block, Shiratorizawa Power, Fukurodani Power, Johzenji Power, Inarizaki Quick), kontert sie die des Gegners, gibt es +20 % Grundwerte. Jede Schule kann gegen jede spielen (28 Paarungen), welche dran ist, zeigt erst das Spiel am Tag. Das ist eine Wahrscheinlichkeit, kein sicheres Ergebnis. Die Reihenfolge der Tage steht nicht in den Spieldateien.",
      tier: "Buffs gibt es in drei Stufen: halbe, normale und 1,5-fache Werte (hier die normale Stufe).", tip: "Prognose", all: "Alle Paarungen", allN: (n) => `Alle ${n} Paarungen und Chancen ▸` },
    en: { h: "Pairings, lineups and chances", chance: "Win chance", res: "Result", today: "today", day: "day unknown", lu: "Lineup in the game",
      luMaybe: "Possible lineups (one of the 5 is drawn)", pool: (n) => `Possible buffs (${n}, one is drawn)`, spec: "Specialty", libero: "Libero",
      pDay: (p, a, b) => `With today's mood, buffs and specialty counter: ${a} ${p}%, ${b} ${100 - p}%.`,
      moodH: "Mood (smileys)", moodTxt: "Every player gets a mood per match: good = stats +15 to 25%, normal = ±0 to 5%, bad = −15 to 25%. Strong cards are more often in a bad mood:",
      rar: "Rarity", how: "Chance = share of matches won in the simulator (Peak PvP, set to 5, level 80, all skills level 1, no potentials or memories, 3,000 matches each with drawn lineup, mood and buff). Each lineup has its own stat multiplier in the game (×1.77 to ×2.24, from the game data, confirmed by a capture). The specialty counter counts: every school has its specialty as shown in the game's team info (Karasuno Quick, Aoba Johsai Power, Nekoma Receive, Date Kogyo Block, Shiratorizawa Power, Fukurodani Power, Johzenji Power, Inarizaki Quick); if it counters the opponent's, +20% base stats. Every school can meet every other (28 pairings); which one plays is only shown in the game on the day. It is a probability, not a sure result. The order of the days is not in the game files.",
      tier: "Buffs come in three tiers: half, normal and 1.5× values (normal tier shown here).", tip: "Predicted", all: "All pairings", allN: (n) => `All ${n} pairings and chances ▸` }
  };
  const mgT = () => MGT[L()] || MGT.en;
  const MGI = (n) => `img/mg/${n}.webp`;
  const MGM = ["bad", "normal", "good"];
  function mgCard(id, md, slot) {
    const c = charBy(id); if (!c) return `<span class="mg-slot"></span>`;
    const sm = md == null ? "" : `<img class="mg-mood" src="${MGI(MGM[md + 1])}" alt="">`;
    return `<span class="mg-slot">${headCard(c, `data-go="player-${c.id}"`, sm)}<i>${slot === 7 ? "L" : slot}</i></span>`;
  }
  function mgCourt(lu, mood) {
    // wie im Spiel: oben 1 6 5, unten Libero 2 3 4
    const at = (s) => mgCard(lu[s - 1], mood ? mood[s - 1] : null, s);
    return `<div class="mg-court"><div class="mg-row">${[1, 6, 5].map(at).join("")}</div><div class="mg-row">${[7, 2, 3, 4].map(at).join("")}</div></div>`;
  }
  const mgBuff = (id) => { const b = MG.buffs[id]; return b ? `<div class="mg-buff"><img src="${MGI("buff")}" alt=""><span>${esc(b[L()] || b.en)}</span></div>` : ""; };
  const mgSch = (s) => { const ls = MG.lineups[s], c = charBy(ls[0][0]); return c ? c.school : ""; };
  function mgTeam(s, d, name) {
    const t = mgT();
    const head = `<div class="mg-th"><img src="${MGI("s" + s)}" alt=""><b>${esc(name)}</b>${(d && d.spec) || (MG.spec && MG.spec[s]) ? `<span class="hint2">${t.spec}: ${esc(specN((d && d.spec) || MG.spec[s]))}</span>` : ""}</div>`;
    if (d) return `<div class="mg-team">${head}${mgCourt(d.lu, d.mood)}${mgBuff(d.buff)}</div>`;
    const pool = MG.pools[s] || [];
    return `<div class="mg-team">${head}<p class="hint2">${t.luMaybe}</p>${MG.lineups[s].map((lu) => `<div class="wk-mini">${lu.map((id) => { const c = charBy(id); return c ? `<a href="#player-${c.id}" title="${esc(cName(c))}"><img class="head r-${c.rarity}" src="${img.head(c.id)}" alt=""></a>` : ""; }).join("")}</div>`).join("")}
      <details class="ev-sec"><summary>${t.pool(pool.length)}</summary>${pool.map(mgBuff).join("")}<p class="hint2">${t.tier}</p></details></div>`;
  }
  let mgCtx = null;
  // Server: Global (Garena) oder NA (North America, eigene Paarungen) – getrennte Tageslisten
  let mgSrv = "gl";
  const mgD = () => (mgSrv === "na" ? (MG.na && MG.na.days) || {} : MG.days);
  const mgSrvN = (v) => (v === "na" ? "NA (North America)" : "Global");
  const mgDays = () => { const o = {}; Object.entries(mgD()).forEach(([d, x]) => { o[x.pair] = d; }); return o; };
  const mgToday = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`; };
  // eine kompakte Zeile je Paarung: Tag, Wappen, Namen, Chance bzw. Ergebnis; Klick öffnet das Popup
  function mgRow(n) {
    const t = mgT(), { e, sch } = mgCtx, [a, b, p] = MG.pairs[n - 1], dk = mgDays()[n], D0 = dk ? mgD()[dk] : null, isT = dk === mgToday();
    const na = mgSch(a) || sch(e.pairs[n - 1][0]), nb = mgSch(b) || sch(e.pairs[n - 1][1]);
    const dl = dk ? new Date(dk + "T12:00").toLocaleDateString(LOC(), { day: "2-digit", month: "2-digit" }) + (isT ? ` · ${t.today}` : "") : "#" + n;
    const pv = D0 && D0.p != null ? D0.p : p;
    // gespielt: Ergebnis + was die Seite vorhergesagt hatte (Favorit, ✓/✗)
    let tip = "";
    if (D0 && D0.res && pv != null && pv !== 50) { const fa = pv > 50, ok = (D0.res[0] > D0.res[1]) === fa; tip = `<span class="mg-tip ${ok ? "ok" : "no"}">${t.tip}: ${esc(fa ? na : nb)} ${fa ? pv : 100 - pv} % ${ok ? "✓" : "✗"}</span>`; }
    const mid = D0 && D0.res ? `<span class="mg-rp"><span class="mg-res">${D0.res[0]}:${D0.res[1]}</span>${tip}</span>` : pv == null ? "" : `<span class="mg-bar"><span style="width:${pv}%">${pv} %</span><span>${100 - pv} %</span></span>`;
    return `<button type="button" class="mg-row2${isT ? " on" : ""}" data-mg="${n}" data-mgsrv="${mgSrv}"><span class="mg-d">${esc(dl)}</span><span class="mg-s" title="${esc(na)}"><img src="${MGI("s" + a)}" alt="">${esc(na)}</span>${mid}<span class="mg-s r" title="${esc(nb)}">${esc(nb)}<img src="${MGI("s" + b)}" alt=""></span></button>`;
  }
  function mgDetail(n) {
    const t = mgT(), { e, sch } = mgCtx, [a, b] = MG.pairs[n - 1], dk = mgDays()[n], D0 = dk ? mgD()[dk] : null;
    const na = mgSch(a) || sch(e.pairs[n - 1][0]), nb = mgSch(b) || sch(e.pairs[n - 1][1]);
    const body = D0 && D0.a ? `<p class="hint2">${esc(t.pDay(D0.p, na, nb))}</p><div class="mg-vs">${mgTeam(a, D0.a, na)}<img class="mg-vsi" src="${MGI("vs")}" alt="VS">${mgTeam(b, D0.b, nb)}</div>`
      : `<div class="mg-vs">${mgTeam(a, null, na)}<img class="mg-vsi" src="${MGI("vs")}" alt="VS">${mgTeam(b, null, nb)}</div>`;
    const rn = ["N", "R", "SR", "SSR", "UR"];
    const moodT = `<details class="ev-sec"><summary>${t.moodH}</summary><p class="hint2">${t.moodTxt}</p><table class="wk-tbl ev-tbl mg-mt"><tr><td>${t.rar}</td>${MGM.map((m) => `<td><img src="${MGI(m)}" alt=""></td>`).join("")}</tr>${rn.map((r, i) => { const w = MG.mood[i + 1], s = w[0] + w[1] + w[2]; return `<tr><td>${r}</td>${[0, 1, 2].map((k) => `<td>${Math.round(100 * w[k] / s)} %</td>`).join("")}</tr>`; }).join("")}</table></details>`;
    return `<button type="button" class="btn small mg-back" data-mgall data-mgsrv="${mgSrv}">← ${t.all}</button><p class="hint2"><b>${mgSrvN(mgSrv)}</b></p><div class="mg-list">${mgRow(n).replace(`data-mg="${n}"`, `data-mgall title="${esc(t.all)}"`)}</div>${body}${moodT}<p class="hint2">${t.how}</p>`;
  }
  function mgAllList() {
    const t = mgT(), dk = mgDays();
    const order = MG.pairs.map((p, i) => i + 1).sort((x, y) => (dk[y] || "") > (dk[x] || "") ? 1 : (dk[y] || "") < (dk[x] || "") ? -1 : x - y);
    const sw = MG.na ? `<div class="mg-srv">${["gl", "na"].map((v) => `<button type="button" class="btn small${v === mgSrv ? " on" : ""}" data-mgall data-mgsrv="${v}"${v === mgSrv ? ' aria-pressed="true"' : ""}>${mgSrvN(v)}</button>`).join(" ")}</div>` : "";
    return `<h3 class="mg-h">${t.h} · ${mgSrvN(mgSrv)}</h3>${sw}<div class="mg-list">${order.map(mgRow).join("")}</div><p class="hint2">${t.how}</p>`;
  }
  function mgPop(html) {
    // eigenes .wk-Gefäß im body: der Knopf steckt auch im Event-Popup (body), nicht nur in #tab-events
    let pop = document.querySelector(".mg-host .mg-pop");
    if (!pop) { const h = document.createElement("div"); h.className = "wk mg-host"; pop = document.createElement("div"); pop.className = "mg-pop"; h.appendChild(pop); document.body.appendChild(h); }
    pop.innerHTML = `<div class="mg-popbox" role="dialog" aria-modal="true"><button type="button" class="mg-x" data-mgclose aria-label="✕">✕</button>${html}</div>`;
    pop.hidden = false; pop.querySelector(".mg-popbox").scrollTop = 0;
  }
  // auf der Karte nur die bekannten Tage (heute, gestern …), alle 28 Paarungen und Details im Popup
  function mgBlock(e, sch) {
    const t = mgT(); mgCtx = { e, sch };
    const sec = (v) => {
      mgSrv = v;
      const known = Object.values(mgD()).map((x) => x.pair).filter((q, i, a2) => a2.indexOf(q) === i);
      const dk = mgDays(); known.sort((x, y) => dk[y] > dk[x] ? 1 : -1);
      if (!known.length) return "";
      return `${MG.na ? `<p class="hint2"><b>${mgSrvN(v)}</b></p>` : ""}<div class="mg-list mg-short">${known.slice(0, 2).map(mgRow).join("")}</div>`;
    };
    const html = sec("gl") + (MG.na ? sec("na") : ""); mgSrv = "gl";
    return `${html}<button type="button" class="btn small mg-more" data-mgall data-mgsrv="gl">${t.allN(MG.pairs.length)}</button>`;
  }
  document.addEventListener("click", (ev) => {
    if (!MG || !mgCtx) return;
    const x = ev.target.closest(".mg-pop [data-mgclose]"), pop = ev.target.closest(".mg-pop");
    if (x || (pop && ev.target === pop)) { pop.hidden = true; return; }
    const sv = ev.target.closest("[data-mgsrv]"); if (sv) mgSrv = sv.dataset.mgsrv === "na" ? "na" : "gl";
    const r = ev.target.closest("[data-mg]"); if (r) { ev.stopPropagation(); mgPop(mgDetail(+r.dataset.mg)); return; }
    const all = ev.target.closest("[data-mgall]"); if (all) { ev.stopPropagation(); mgPop(mgAllList()); }
  }, true);
  // Klick auf einen Spieler (data-go / Link) wechselt die Seite: Popup schließen
  window.addEventListener("hashchange", () => { const p = document.querySelector(".mg-host .mg-pop"); if (p) p.hidden = true; });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") { const p = document.querySelector(".mg-host .mg-pop"); if (p && !p.hidden) { p.hidden = true; ev.stopImmediatePropagation(); } } }, true);
  /* Zeitstrahl im Roadmap-Stil (Wunsch Emder 10.12.: wie die Solo Leveling ARISE Roadmap): Monatsbanner, Bildkarte mit den neuen
     Spielern des Monats, Leisten für lange Events über ihre Monate, darunter kleine Kästen je Monat. Klick zeigt die Details darunter. */
  const EVMC = ["#d0742a", "#8746c4", "#c0393b", "#1e9a8a", "#7442c0", "#2c5fc4"];
  const EVBAND = new Set(["bp", "fest", "treasure", "freedom", "ptheme", "infinite", "rogue", "fate", "scrim", "aceduel", "reserve", "national", "diy", "resswap"]);
  // Farbe nach Rarität wie im Spiel (Wunsch Emder 10.12.): SP bunt, UR rot, SSR gold, SR lila, R blau
  const evRar = (id, kind) => { const c = id && evC(id), r = (c && c.rarity) || String(kind || "").replace(/-.*/, "") || "SP"; return "rar rar-" + r; };
  const EVBX = { update: "upd", sp: "rar rar-SP", luck: "rar rar-SP", guess: "orange", mini: "orange", running: "orange", canteen: "orange", bbq: "orange", mem: "green", periodic: "green", resswap: "green" };
  let evTlList = [];
  const evMon = (s) => s.slice(0, 7), evMAdd = (m, n) => { const d = new Date(m + "-15T12:00"); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 7); };
  const evDim = (m) => new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
  const evFrac = (s) => (Math.min(+s.slice(8, 10), evDim(evMon(s))) - 1 + (+s.slice(11, 13) || 0) / 24) / evDim(evMon(s));
  function evRoadmap(ls, now) {
    const t = evT(), cur = now.toISOString().slice(0, 7);
    evTlList = ls;
    const perm = (e) => e.e.slice(0, 4) >= "2040";
    const isBand = (e) => !perm(e) && EVBAND.has(e.k);
    // Monate: jeder Monat, in dem etwas läuft (lange Lücken ohne Events fallen weg)
    const mset = new Set();
    ls.forEach((e) => { let m = evMon(e.s); const end = perm(e) ? m : evMon(e.e); for (let i = 0; m <= end && i < 24; i++, m = evMAdd(m, 1)) mset.add(m); });
    const ms = [...mset].sort(), mi = {}; ms.forEach((m, i) => { mi[m] = i; });
    const col = (i) => i + 1;
    const mH = (m) => new Date(m + "-15T12:00").toLocaleDateString(LOC(), { month: "long" }), yH = (m) => m.slice(0, 4);
    const st = (m) => m === cur ? " now" : m < cur ? " old" : " fut";
    let h = "";
    // Kopfzeile
    ms.forEach((m, i) => { const gap = i && ms[i - 1] !== evMAdd(m, -1), c = EVMC[(+m.slice(5, 7) - 1) % EVMC.length];
      h += `<div class="ev-mh${st(m)}${gap ? " gap" : ""}" style="grid-column:${col(i)};--mc:${c}"><span>${esc(mH(m))}</span><small>${yH(m)}${m === cur ? " · " + t.nowMonth : ""}</small></div>`; });
    // je Monat: Events gruppieren; alles zu einem neuen Spieler (Banner, SP-Event, Lucky Gacha, Memory) gehört zusammen
    const idx = new Map(ls.map((e, i) => [e, i])), MG0 = {};
    ms.forEach((m) => {
      const es = ls.filter((e) => evMon(e.s) === m && !isBand(e));
      es.sort((x, y) => (x.k === "banner" ? 0 : 1) - (y.k === "banner" ? 0 : 1) || (x.s < y.s ? -1 : 1));
      const nc = {}; es.forEach((e) => { if (e.k === "banner") e.newC.forEach((id) => { const x = evC(id); if (x) nc[id] = evCN(x); }); });
      const ncOf = (e) => { if (e.k === "banner") return e.newC.find((id) => nc[id]); if (e.char && nc[e.char]) return e.char; if (e.k === "mem") { const n = evTxt(e.n); return Object.keys(nc).find((id) => n.includes(nc[id]) || nc[id].startsWith(n)); } return null; };
      const grp = []; es.forEach((e) => { const ci = ncOf(e), key = ci ? "nc|" + ci : e.k + "|" + (e.char || (e.chars || []).join()) + "|" + (evTxt(e.n) || ""), g = grp.find((x) => x.key === key); if (g) g.ls.push(e); else grp.push({ key, ci, ls: [e] }); });
      MG0[m] = { es, nc, grp };
    });
    const evi = (g) => g.map((x) => idx.get(x)).join(",");
    // Bildkarte oben: neue Spieler des Monats (Klick = alles zu diesem Spieler), sonst Rerun-Banner
    ms.forEach((m, i) => {
      const { es, nc, grp } = MG0[m], c = EVMC[(+m.slice(5, 7) - 1) % EVMC.length];
      const ng = grp.filter((x) => x.ci);
      const banners = es.filter((e) => e.k === "banner");
      let pics = "", cap = "";
      if (ng.length) {
        pics = ng.slice(0, 4).map((x) => `<button type="button" class="${evRar(x.ci)}${x.ls.some((y) => y.pred) ? " pred" : ""}" data-evi="${evi(x.ls)}" title="${esc(nc[x.ci])}"><img src="${img.photo(x.ci)}" alt="" onerror="this.remove()"><i>${esc(evFmt(x.ls[0].s).slice(0, 5))}</i></button>`).join("");
        const th = [...new Set(ng.map((x) => evTxt(x.ls[0].n)).filter((n) => n && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(n)))]; // japanische Banner-Namen (noch ohne Übersetzung) weglassen
        cap = `<small>${esc(ng.length === 1 ? t.newChar : t.newChars)}</small><b>${ng.map((x) => esc(nc[x.ci].replace(/\s*\(.*\)$/, ""))).join(" · ")}</b><small class="th">${esc(th.join(" / "))}</small>`;
      } else if (banners.length) {
        const ids = []; banners.forEach((e) => (e.chars || []).forEach((id) => { if (!ids.includes(id) && evC(id)) ids.push(id); }));
        pics = ids.slice(0, 3).map((id) => `<button type="button" class="${evRar(id)}${banners.some((e) => e.pred && e.chars.includes(id)) ? " pred" : ""}" data-evi="${evi(banners.filter((e) => e.chars.includes(id)))}"><img src="${img.photo(id)}" alt="" onerror="this.remove()"></button>`).join("");
        const names = [...new Set(banners.map((e) => evTxt(e.n) || kindN(e.kind)))];
        cap = `<small>${esc(kindN(banners[0].kind))}</small><b>${esc(names.slice(0, 2).join(" / "))}</b>`;
      } else cap = "<small>–</small>";
      const all = ng.length ? ng.flatMap((x) => x.ls) : banners;
      h += `<div class="ev-tile${st(m)}${pics ? "" : " nopic"}" style="grid-column:${col(i)};--mc:${c}"><div class="ev-tpic n${Math.min(ng.length || 1, 4)}">${pics}</div><button type="button" class="ev-tcap"${all.length ? ` data-evi="${evi(all)}"` : ""}>${cap}</button></div>`;
    });
    // Leisten für lange Events, auf Spuren verteilt
    const bands = ls.filter(isBand).sort((x, y) => x.s < y.s ? -1 : 1), lanes = [];
    let bh = "";
    bands.forEach((e) => {
      const a = mi[evMon(e.s)], b = mi[evMon(e.e)]; if (a == null || b == null) return;
      let L0 = lanes.findIndex((end) => evD(end) < evD(e.s) - 2 * 864e5); if (L0 < 0) { L0 = lanes.length; lanes.push(e.e); } else lanes[L0] = e.e;
      const fa = evFrac(e.s), fb = 1 - evFrac(e.e) - 1 / evDim(evMon(e.e)), live = evD(e.s) <= now && evD(e.e) >= now, past = evD(e.e) < now;
      bh += `<button type="button" class="ev-band k-${e.k}${e.pred ? " pred" : ""}${live ? " live" : ""}${past ? " past" : ""}" data-evi="${idx.get(e)}" style="grid-column:${col(a)}/${col(b) + 1};grid-row:${3 + L0};margin-left:calc(var(--evw) * ${fa.toFixed(3)});margin-right:calc(var(--evw) * ${Math.max(0, fb).toFixed(3)})" title="${esc(evTxt(e.n) || t.k[e.k])} · ${evFmt(e.s)} – ${evFmt(e.e)}"><b>${esc(evTxt(e.n) || t.k[e.k])}</b><small>${esc(t.k[e.k] || e.k)} · ${evFmt(e.s).slice(0, 5)}–${evFmt(e.e).slice(0, 5)}</small></button>`;
    });
    const nl = Math.max(1, lanes.length);
    if (!bands.length) bh = `<div class="ev-band empty" style="grid-column:1/-1;grid-row:3"></div>`;
    h += `<div class="ev-bandbg" style="grid-column:1/-1;grid-row:3/${3 + nl}"></div>` + bh;
    // Kästen je Monat (ohne neue Spieler, die stehen oben)
    ms.forEach((m, i) => {
      const { grp } = MG0[m], rest = grp.filter((x) => !x.ci);
      // Wiederkehrendes (Match Streak, Chain Pack, Pakete …) unten als kleine Leiste
      const REC = new Set(["streak", "chain", "pre", "common", "canteen", "periodic"]);
      const recG = rest.filter(({ ls: g }) => REC.has(g[0].k) && !(g[0].k === "common" && perm(g[0])));
      const rec = recG.length ? `<div class="ev-rec"><small>${t.recurring}</small>${recG.map(({ ls: g }) => `<button type="button" class="ev-chip${g.some((x) => x.pred) ? " pred" : ""}" data-evi="${evi(g)}">${esc(evTxt(g[0].n) || t.k[g[0].k])}${g.length > 1 ? ` <b>${g.length}×</b>` : ""}</button>`).join("")}</div>` : "";
      const bx = rest.filter((x) => !recG.includes(x)).map(({ ls: g }) => { const e = g[0], cid = e.k === "banner" && e.chars.length === 1 ? e.chars[0] : e.char, c = cid && evC(cid);
        const nm = e.k === "luck" && c ? evCN(c) : (evTxt(e.n) || t.k[e.k]), kl = e.k === "banner" ? kindN(e.kind) : (t.k[e.k] || e.k);
        const live = g.some((x) => (evD(x.s) <= now && evD(x.e) >= now) || perm(x)), dl = g.map((x) => evFmt(x.s).slice(0, 5));
        return `<button type="button" class="ev-bx ${c && ["banner", "sp", "luck"].includes(e.k) ? evRar(c.id, e.kind) : e.k === "banner" ? evRar(0, e.kind) : EVBX[e.k] || "blue"}${g.some((x) => x.pred) ? " pred" : ""}${live ? " live" : ""}" data-evi="${evi(g)}">${c ? `<img src="${img.head(c.id)}" alt="">` : e.k === "mem" ? evMemImg(e) : ""}<span><small>${esc(kl)} · ${dl.length > 3 ? `${dl.length}× ${dl[0]}–${dl[dl.length - 1]}` : dl.join(", ")}</small>${esc(nm)}</span></button>`; }).join("");
      h += `<div class="ev-bxs${st(m)}" style="grid-column:${col(i)};grid-row:${3 + nl}">${bx}${rec}</div>`;
    });
    // Heute-Linie
    if (mi[cur] != null) h += `<div class="ev-today" style="grid-column:${col(mi[cur])};grid-row:1/${3 + nl};margin-left:calc(var(--evw) * ${evFrac(now.toISOString().slice(0, 16)).toFixed(3)})"></div>`;
    return `<div class="ev-tl"><div class="ev-rm" style="grid-template-columns:repeat(${ms.length},var(--evw))">${h}</div></div>`;
  }
  // Details als Popup (Wunsch Emder 10.12.)
  function evPopup(evs) {
    evClose();
    const t = evT(), m = document.createElement("div");
    m.className = "wk ev-modal"; m.setAttribute("data-evclose", "");
    m.innerHTML = `<div class="ev-mbox" role="dialog" aria-modal="true"><button type="button" class="ev-mx" data-evclose aria-label="${t.close}">×</button>${evs.map((ev) => evCard(ev, new Date(), true)).join("")}</div>`;
    document.body.appendChild(m); document.documentElement.classList.add("ev-lock");
    
  }
  function evClose() { document.querySelectorAll(".ev-modal").forEach((x) => x.remove()); document.documentElement.classList.remove("ev-lock"); }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") evClose(); });
  document.addEventListener("click", (e) => { const x = e.target.closest("[data-evclose]"); if (x && (e.target === x || x.classList.contains("ev-mx"))) evClose(); });
  window.addEventListener("hashchange", evClose);
  function renderEvents() {
    const root = $("#tab-events"); if (!root) return;
    const t = evT(), now = new Date();
    if (!EVD) { root.innerHTML = `<p class="hint2">${t.none}</p>`; return; }
    evLoadOld();
    let ls = evList(evReg, evPred);
    const kinds = [...new Set(ls.map((e) => e.k))].sort((x, y) => (t.k[x] || x) < (t.k[y] || y) ? -1 : 1);
    if (evKind && kinds.includes(evKind)) ls = ls.filter((e) => e.k === evKind);
    const exp = EVD[evReg].filter((e) => e.k === "expire").map((e) => Object.assign({}, e, { e: evLoc(e.e, evReg) })).filter((e) => evD(e.e) >= now);
    const expH = exp.length ? `<div class="wk-panel ev-imp"><h2 class="wk-h2">⚠ ${t.important}</h2><ul>${exp.map((e) => `<li>${esc(t.expire(evItem(e.item), evFmt(e.e, true), e.to ? `${nf(e.to[1])}× ${evItem(e.to[0])}` : ""))}</li>`).join("")}</ul></div>` : "";
    const liveL = ls.filter((e) => evD(e.s) <= now && evD(e.e) >= now), futL = ls.filter((e) => evD(e.s) > now), pastL = ls.filter((e) => evD(e.e) < now).reverse();
    const mH = (m) => new Date(m + "-15T12:00").toLocaleDateString(LOC(), { month: "long", year: "numeric" });
    const byMonth = (arr, key) => { const g = {}; arr.forEach((e) => { const m = e[key].slice(0, 7); (g[m] = g[m] || []).push(e); }); return g; };
    const grp = (arr, key, desc) => { const g = byMonth(arr, key), ks = Object.keys(g).sort(); if (desc) ks.reverse(); return ks.map((m) => `<h3 class="ev-month">${esc(mH(m))}</h3><div class="ev-grid">${g[m].map((e) => evCard(e, now)).join("")}</div>`).join(""); };
    const block = (id, title, n, body, note) => `<section class="ev-block ev-${id}"><h2 class="wk-h2">${title} <small class="wk-sm">${n}</small></h2>${note ? `<p class="hint2">${note}</p>` : ""}${n ? body : `<p class="hint2">${t.none}</p>`}</section>`;
    const flag = evReg === "jp" ? "🇯🇵 " + t.jpName : "🌍 Global";
    const viewTabs = `<div class="tabs2">${[["tl", t.vTl], ["list", t.vList]].map(([k, l]) => `<button type="button" data-evview="${k}" class="${evView === k ? "on" : ""}">${l}</button>`).join("")}</div>` + (evReg === "gl" ? `<button type="button" class="ev-predsw${evPred ? " on" : ""}" data-evpred title="${esc(t.predTip(LAG))}" aria-pressed="${evPred}"><span class="sw"></span>${t.pred}</button>` : "");
    if (evView === "tl") {
      root.innerHTML = `<p class="wk-intro">${t.intro}</p><div class="wk-bar">${regTabs(evReg, "evreg")}${viewTabs}<select class="fselect" data-evk><option value="">${t.all}</option>${kinds.map((k) => `<option value="${k}"${k === evKind ? " selected" : ""}>${esc(t.k[k] || k)}</option>`).join("")}</select><span class="count">${ls.length}</span></div>
        <h1 class="ev-reg">${flag}</h1>${expH}<p class="hint2">${t.tlHint} ${t.tz(evTz())}${EVOLD ? "" : " " + t.loading}</p>
        <div class="ev-tlnav"><button type="button" class="btn small" data-evscroll="-1">←</button><button type="button" class="btn small" data-evscroll="0">${t.today}</button><button type="button" class="btn small" data-evscroll="1">→</button></div>
        ${evRoadmap(ls, now)}<p class="hint2">${t.note(fmtD(dOf(EVD.made)))}</p>${evVid()}`;
      const tl = root.querySelector(".ev-tl"), c = tl.querySelector(".ev-mh.now") || tl.querySelector(".ev-mh.fut") || tl.querySelector(".ev-mh:last-of-type");
      if (c) tl.scrollLeft = Math.max(0, c.offsetLeft - 2 * c.offsetWidth);
      return;
    }
    // Liste = Monatsspalten mit allen Karten nebeneinander (Wunsch Emder 10.12.: "deine Version", wie die erste Zeitstrahl-Fassung)
    const g = byMonth(ls, "s"), cur = now.toISOString().slice(0, 7), ks = Object.keys(g).sort();
    const col = (m) => { const arr = g[m], cls = m === cur ? " now" : m < cur ? " old" : " fut", c = EVMC[(+m.slice(5, 7) - 1) % EVMC.length];
      return `<div class="ev-col${cls}" style="--mc:${c}"><div class="ev-colh"><b>${esc(mH(m))}</b><span>${m === cur ? t.nowMonth + " · " : ""}${t.nEv(arr.length)}</span></div><div class="ev-colb">${arr.map((e) => evCard(e, now)).join("")}</div></div>`; };
    root.innerHTML = `<p class="wk-intro">${t.intro}</p><div class="wk-bar">${regTabs(evReg, "evreg")}${viewTabs}<select class="fselect" data-evk><option value="">${t.all}</option>${kinds.map((k) => `<option value="${k}"${k === evKind ? " selected" : ""}>${esc(t.k[k] || k)}</option>`).join("")}</select><span class="count">${ls.length}</span></div>
      <h1 class="ev-reg">${flag}</h1>${expH}<p class="hint2">${t.listHint} ${t.tz(evTz())}${EVOLD ? "" : " " + t.loading}</p>
      <div class="ev-tlnav"><button type="button" class="btn small" data-evscroll="-1">←</button><button type="button" class="btn small" data-evscroll="0">${t.today}</button><button type="button" class="btn small" data-evscroll="1">→</button></div>
      <div class="ev-tl ev-cols">${ks.map(col).join("")}</div><p class="hint2">${t.note(fmtD(dOf(EVD.made)))}</p>${evVid()}`;
    const tl = root.querySelector(".ev-tl"), c0 = tl.querySelector(".ev-col.now") || tl.querySelector(".ev-col.fut") || tl.lastElementChild;
    if (c0) tl.scrollLeft = Math.max(0, c0.offsetLeft - tl.offsetLeft - 320);
  }
  function evSoon(n) {
    if (!EVD) return [];
    const now = new Date();
    return evList("gl").filter((e) => evD(e.s) > now && e.k !== "mem" && e.k !== "streak" && e.k !== "chain").slice(0, n);
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("#tab-events [data-evreg]"); if (b) { evReg = b.dataset.evreg; renderEvents(); return; }
    const pr = e.target.closest("#tab-events [data-evpred]"); if (pr) { evPred = !evPred; try { localStorage.setItem("hfh:evPred", evPred ? "1" : "0"); } catch (x) {} renderEvents(); return; }
    const v = e.target.closest("#tab-events [data-evview]"); if (v) { evView = v.dataset.evview; renderEvents(); return; }
    const sc = e.target.closest("#tab-events [data-evscroll]"); if (sc) { const tl = $("#tab-events .ev-tl"); if (!tl) return; const d = +sc.dataset.evscroll;
      if (!d) { const c = tl.querySelector(".ev-mh.now, .ev-col.now") || tl.querySelector(".ev-mh.fut, .ev-col.fut"); if (c) tl.scrollTo({ left: c.classList.contains("ev-col") ? c.offsetLeft - tl.offsetLeft - 320 : c.offsetLeft - 2 * c.offsetWidth, behavior: "smooth" }); } else tl.scrollBy({ left: d * tl.clientWidth * 0.8, behavior: "smooth" }); return; }
    const sd = e.target.closest("#tab-events [data-evside]"); if (sd) { const tl = $("#tab-events .ev-tl"); if (tl) tl.scrollBy({ left: +sd.dataset.evside * tl.clientWidth * 0.8, behavior: "smooth" }); return; }
    if (evDragged) { evDragged = false; e.preventDefault(); e.stopPropagation(); return; }
    const pk = e.target.closest("#tab-events [data-evi]"); if (pk) { const evs = pk.dataset.evi.split(",").map((i) => evTlList[+i]).filter(Boolean); if (evs.length) evPopup(evs); return; } });
  /* Seitlich blättern am PC (Wunsch Emder 10.12.): Leiste oben bleibt beim Scrollen stehen, Pfeile am Rand laufen mit,
     Ziehen mit der Maus, Shift+Mausrad (Browser) und Pfeiltasten ←/→. */
  let evDragged = false;
  (() => {
    let drag = null;
    document.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.button !== 0) return; const tl = e.target.closest && e.target.closest("#tab-events .ev-tl"); if (!tl) return; drag = { tl, x: e.clientX, l: tl.scrollLeft, moved: false }; });
    document.addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (!drag.moved && Math.abs(dx) < 6) return; drag.moved = true; drag.tl.classList.add("dragging"); drag.tl.scrollLeft = drag.l - dx; e.preventDefault(); });
    document.addEventListener("pointerup", () => { if (!drag) return; if (drag.moved) { evDragged = true; setTimeout(() => { evDragged = false; }, 50); } drag.tl.classList.remove("dragging"); drag = null; });
    document.addEventListener("keydown", (e) => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; if (e.altKey || e.ctrlKey || e.metaKey) return; const tab = $("#tab-events"); if (!tab || tab.hidden || document.querySelector(".wk.ev-modal")) return;
      const a = document.activeElement; if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return; const tl = tab.querySelector(".ev-tl"); if (!tl) return; tl.scrollBy({ left: (e.key === "ArrowLeft" ? -1 : 1) * tl.clientWidth * 0.5, behavior: "smooth" }); e.preventDefault(); });
    const side = () => { const tab = $("#tab-events"), tl = tab && !tab.hidden && tab.querySelector(".ev-tl"); let w = document.getElementById("evSide");
      if (!tl) { if (w) w.hidden = true; return; } const r = tl.getBoundingClientRect(), vis = r.bottom > 120 && r.top < innerHeight - 80;
      if (!w) { w = document.createElement("div"); w.id = "evSide"; w.className = "wk ev-side"; w.innerHTML = `<button type="button" data-evside="-1" aria-label="←">‹</button><button type="button" data-evside="1" aria-label="→">›</button>`; document.body.appendChild(w);
        w.addEventListener("click", (e) => { const b = e.target.closest("[data-evside]"); if (b) tl2().scrollBy({ left: +b.dataset.evside * tl2().clientWidth * 0.8, behavior: "smooth" }); }); }
      w.hidden = !vis; if (!vis) return; const y = Math.max(r.top, 0) + (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / 2;
      w.style.setProperty("--l", r.left + 6 + "px"); w.style.setProperty("--r", (innerWidth - r.right) + 6 + "px"); w.style.setProperty("--y", y + "px"); };
    const tl2 = () => $("#tab-events .ev-tl");
    addEventListener("scroll", side, { passive: true }); addEventListener("resize", side); addEventListener("hashchange", () => setTimeout(side, 50)); setInterval(side, 800);
  })();
  document.addEventListener("change", (e) => { const x = e.target; if (!x.closest || !x.closest("#tab-events")) return; if ("evk" in x.dataset) { evKind = x.value; renderEvents(); } });

  /* ---------------------------------------------------------------- Navigation, Beschriftung */
  /* ---------------------------------------------------------------- Formel (04.12.2026)
     Die Formel des Spiels (Club Contest, wie im CC-Simulator nachgebaut und mit Server-Mitschnitten geprüft) mit einer Farbe je Teil.
     Dieselben Farben färben die Begriffe in den Skill-Texten (builder.js fill → fxColor). */
  const FXT = {
    de: { tab: "Formel", h: "Die Formel des Spiels",
      intro: "So rechnet das Spiel den Wert jeder Aktion aus – Aufschlag, Annahme, Zuspiel, Angriff, Block und Rettung. Nachgebaut im CC-Simulator und mit Mitschnitten vom Server geprüft (Club Contest). Jede Farbe steht für einen Teil der Formel. Dieselben Farben siehst du in den Skill-Texten bei Spielern, Memories, Coaches und Bonds: So erkennst du sofort, wo ein Skill in der Rechnung wirkt.",
      eq: ["Wert", "Grundwert", "Skill-%", "Extra-Kraft", "Krit", "Technik", "Konter, Spezialität"], critLine: "Krit nur bei einer kritischen Aktion: × (1,5 + Krit-Stärke). Ob sie kritisch ist, entscheidet die Krit-Chance.",
      cats: {
        stat: ["Grundwert", "Der Wert, mit dem die Aktion rechnet: Kraftangriff, Schnellangriff, Zuspiel, Aufschlag, Block, Annahme oder Rettung. Er entsteht so: (Basiswert × (1 + Basis-%) + feste Werte) × (1 + Prozent-Buffs im Match). Basis-% geben z. B. Potentials (+35 % als Hauptwert), feste Werte geben Memories und Potential-Platz I (+300). Prozent-Buffs im Match kommen von Skills („+13 % Kraftangriff“) und vom Teammoralschub. „Grundwerte“ meint alle sieben auf einmal.", "Kraftangriff, Annahme-Wert, Grundwerte"],
        pow: ["Skill-Stärke und Extra-Kraft", "Ein Skill sagt, mit wie viel Prozent seines Grundwerts die Aktion ausgeführt wird, z. B. „Schmettern mit 300 % des Kraftangriff-Werts“. Extra-Kraft kommt dazu: „die Kraft erhöht sich um 20 % des Kraftangriff-Werts“ wirkt wie 20 Prozentpunkte mehr Skill-Stärke.", "Kraft, Annahmekraft"],
        chc: ["Krit-Chance", "Ob eine Aktion kritisch ist, entscheidet der Zufall: Angriff, Aufschlag und Zuspiel mit Wahrnehmung, Annahme, Block und Rettung mit Reflex, höchstens 100 %. Manche Skills machen eine Aktion sicher kritisch („immer außergewöhnlich“). Eine kritische Annahme ist PERFECT.", "Wahrnehmung, Reflex, kritisch, PERFECT"],
        crt: ["Krit-Stärke", "Eine kritische Aktion zählt × (1,5 + Stärke) im Angriff bzw. × (1,5 + Geist) in der Abwehr. 70 % Stärke heißt also × 2,2.", "Stärke, Geist"],
        tec: ["Technik", "Danach × (1 + Angriffstechnik) im Angriff bzw. × (1 + Abwehrtechnik) in der Abwehr – bei jeder Aktion, kritisch oder nicht. 20 % Technik heißt × 1,2.", "Angriffstechnik, Abwehrtechnik"],
        res: ["Moral, Ausdauer, Abklingzeit", "Stehen nicht direkt in der Formel, entscheiden aber, wann ein Skill wirkt: Die Abklingzeit zählt Netzüberquerungen bis zum nächsten Einsatz, Skills kosten Ausdauer (wenig Ausdauer macht die Werte schwächer), und volle Teammoral startet den Teammoralschub mit Prozent-Buffs.", "Teammoral, Ausdauer, Abklingzeit"] },
      more: ["Weitere Faktoren", "Jede Aktion zählt am Ende × 2 (so rechnet der Server). Kontert die Spezialität deiner Aufstellung die des Gegners, kommt der Konter-Bonus dazu; Skills deiner Spezialität bekommen den Spezialitäts-Bonus. Bei einem Block mit mehreren Spielern blockt jeder mitspringende Spieler mit dem Skill-% des ersten Blockers und seinen eigenen Werten mit."],
      exH: "Rechenbeispiel", ex: "Kraftangriff 5.000, Skill 300 %, Extra-Kraft +20 % → 5.000 × 3,2 = 16.000. Nicht kritisch: × 1,2 (20 % Angriffstechnik) = 19.200. Kritisch mit 70 % Stärke: 16.000 × 2,2 × 1,2 = 42.240. Mit 60 % Wahrnehmung ist der Angriff in 6 von 10 Fällen kritisch, im Schnitt also 0,4 × 19.200 + 0,6 × 42.240 = 33.024 – vor × 2, Konter und Spezialität.",
      cmpH: "Was bringt mehr: Stärke oder Wahrnehmung?", cmp: "Im Schnitt ist eine Aktion 1 − c + c × (1,5 + Stärke) wert (c = Krit-Chance). Daraus folgt: +40 % Stärke bringen mehr als +20 % Wahrnehmung, sobald die Krit-Chance über 25 % + Stärke/2 liegt. Wer selten kritisch trifft, braucht zuerst Wahrnehmung; wer im Team fast immer kritisch trifft, braucht Stärke. Der Potential-Guide im CC-Simulator rechnet das für jeden Charakter vor.",
      toggle: "Farben in den Skill-Texten anzeigen", legend: "Beispiele in den Texten:" },
    en: { tab: "Formula", h: "The game's formula",
      intro: "This is how the game computes the value of every action – serve, receive, set, attack, block and save. Rebuilt in the CC simulator and checked against server captures (Club Contest). Each colour stands for one part of the formula. You see the same colours in the skill texts of players, memories, coaches and bonds, so you can tell at a glance where a skill works in the calculation.",
      eq: ["Value", "Base stat", "Skill %", "Extra power", "Crit", "Technique", "Counter, specialty"], critLine: "Crit only on a critical action: × (1.5 + crit power). Whether it is critical depends on the crit chance.",
      cats: {
        stat: ["Base stat", "The stat the action uses: Power Attack, Quick Attack, Set, Serve, Block, Receive or Save. It is built like this: (base value × (1 + base %) + flat values) × (1 + percent buffs in the match). Base % comes e.g. from potentials (+35 % as a main stat), flat values from memories and potential slot I (+300). Percent buffs in the match come from skills (\"+13 % Power Attack\") and from Team Morale Awakening. \"Basic Stats\" means all seven at once.", "Power ATK, Receive stat, Basic Stats"],
        pow: ["Skill power and extra power", "A skill says with how many percent of its base stat the action is performed, e.g. \"Power Spike with 300 % of Power Attack\". Extra power is added on top: \"power increases by 20 % of Power Attack\" works like 20 percentage points more skill power.", "power"],
        chc: ["Crit chance", "Chance decides whether an action is critical: attack, serve and set with Awareness, receive, block and save with Reflex, at most 100 %. Some skills make an action surely critical (\"always performs exceptionally\"). A critical receive is PERFECT.", "Awareness, Reflex, Critical, PERFECT"],
        crt: ["Crit power", "A critical action counts × (1.5 + Strength) in attack or × (1.5 + Spirit) in defence. So 70 % Strength means × 2.2.", "Strength, Spirit"],
        tec: ["Technique", "Then × (1 + ATK Technique) in attack or × (1 + DEF Technique) in defence – on every action, critical or not. 20 % Technique means × 1.2.", "ATK Technique, DEF Technique"],
        res: ["Morale, stamina, cooldown", "Not directly in the formula, but they decide when a skill works: the cooldown counts net crossings until the next use, skills cost stamina (low stamina weakens the stats), and full Team Morale starts Team Morale Awakening with percent buffs.", "Team Morale, Stamina, cooldown"] },
      more: ["Other factors", "Every action counts × 2 at the end (that is how the server counts). If your lineup's specialty counters the opponent's, the counter bonus is added; skills of your specialty get the specialty bonus. In a block with several players, every player who jumps along blocks with the first blocker's skill % and his own stats."],
      exH: "Worked example", ex: "Power Attack 5,000, skill 300 %, extra power +20 % → 5,000 × 3.2 = 16,000. Not critical: × 1.2 (20 % ATK Technique) = 19,200. Critical with 70 % Strength: 16,000 × 2.2 × 1.2 = 42,240. With 60 % Awareness the attack is critical 6 times out of 10, so on average 0.4 × 19,200 + 0.6 × 42,240 = 33,024 – before × 2, counter and specialty.",
      cmpH: "What brings more: Strength or Awareness?", cmp: "On average an action is worth 1 − c + c × (1.5 + Strength) (c = crit chance). It follows: +40 % Strength beat +20 % Awareness once the crit chance is above 25 % + Strength/2. Who rarely crits needs Awareness first; who crits almost every time in the team needs Strength. The potential guide of the CC simulator works this out for every character.",
      toggle: "Show colours in the skill texts", legend: "Examples in the texts:" },
    es: { tab: "Fórmula", h: "La fórmula del juego",
      intro: "Así calcula el juego el valor de cada acción: saque, recepción, colocación, ataque, bloqueo y salvada. Reconstruida en el simulador CC y comprobada con capturas del servidor (Club Contest). Cada color es una parte de la fórmula. Los mismos colores aparecen en los textos de habilidades de jugadores, memorias, entrenadores y vínculos, para ver enseguida dónde actúa una habilidad.",
      eq: ["Valor", "Atributo", "% de habilidad", "Poder extra", "Crítico", "Técnica", "Contra, especialidad"], critLine: "Crítico solo en una acción crítica: × (1,5 + fuerza del crítico). La probabilidad de crítico decide si lo es.",
      cats: {
        stat: ["Atributo", "El atributo que usa la acción: ataque poderoso, ataque rápido, colocación, saque, bloqueo, recepción o salvada. Se forma así: (valor base × (1 + % base) + valores fijos) × (1 + bonificaciones % del partido). El % base viene p. ej. de los potenciales (+35 % como atributo principal), los valores fijos de memorias y del espacio I (+300). Las bonificaciones % vienen de habilidades y del Despertar de la moral del equipo.", "ataque poderoso, atributo Recepción, atributos básicos"],
        pow: ["Poder de habilidad y poder extra", "Una habilidad indica con qué porcentaje de su atributo se ejecuta la acción, p. ej. «remate poderoso con un poder equivalente al 300 % del atributo Ataque poderoso». El poder extra se suma: «el poder aumenta en un 20 % del atributo» equivale a 20 puntos más de poder de habilidad.", "poder"],
        chc: ["Probabilidad de crítico", "El azar decide si una acción es crítica: ataque, saque y colocación con percepción; recepción, bloqueo y salvada con reflejos, como máximo 100 %. Algunas habilidades hacen una acción crítica segura. Una recepción crítica es PERFECTA.", "percepción, reflejos, crítico, PERFECTA"],
        crt: ["Fuerza del crítico", "Una acción crítica cuenta × (1,5 + fuerza) en ataque o × (1,5 + espíritu) en defensa. 70 % de fuerza significa × 2,2.", "fuerza, espíritu"],
        tec: ["Técnica", "Después × (1 + técnica ofensiva) en ataque o × (1 + técnica defensiva) en defensa, en cada acción, crítica o no. 20 % de técnica significa × 1,2.", "técnica ofensiva, técnica defensiva"],
        res: ["Moral, resistencia, recarga", "No están directamente en la fórmula, pero deciden cuándo actúa una habilidad: la recarga cuenta cruces de red hasta el siguiente uso, las habilidades cuestan resistencia (poca resistencia debilita los atributos) y la moral llena inicia el Despertar de la moral del equipo.", "moral, resistencia, recarga"] },
      more: ["Otros factores", "Al final cada acción cuenta × 2 (así cuenta el servidor). Si la especialidad de tu alineación contrarresta la del rival, se suma la bonificación de contra; las habilidades de tu especialidad reciben la bonificación de especialidad. En un bloqueo de varios jugadores, cada uno bloquea con el % de habilidad del primer bloqueador y sus propios atributos."],
      exH: "Ejemplo", ex: "Ataque poderoso 5.000, habilidad 300 %, poder extra +20 % → 5.000 × 3,2 = 16.000. Sin crítico: × 1,2 (20 % de técnica ofensiva) = 19.200. Crítico con 70 % de fuerza: 16.000 × 2,2 × 1,2 = 42.240. Con 60 % de percepción, el ataque es crítico 6 de cada 10 veces: de media 0,4 × 19.200 + 0,6 × 42.240 = 33.024, antes de × 2, contra y especialidad.",
      cmpH: "¿Qué aporta más: fuerza o percepción?", cmp: "De media una acción vale 1 − c + c × (1,5 + fuerza) (c = probabilidad de crítico). Por eso +40 % de fuerza supera a +20 % de percepción cuando la probabilidad de crítico pasa de 25 % + fuerza/2. Quien rara vez hace crítico necesita primero percepción; quien casi siempre hace crítico en el equipo necesita fuerza. La guía de potenciales del simulador CC lo calcula para cada personaje.",
      toggle: "Mostrar colores en los textos de habilidades", legend: "Ejemplos en los textos:" },
    fr: { tab: "Formule", h: "La formule du jeu",
      intro: "Voici comment le jeu calcule la valeur de chaque action : service, réception, passe, attaque, contre et sauvetage. Reconstruite dans le simulateur CC et vérifiée avec des captures du serveur (Club Contest). Chaque couleur est une partie de la formule. Les mêmes couleurs apparaissent dans les textes de compétences des joueurs, souvenirs, coachs et liens : on voit tout de suite où agit une compétence.",
      eq: ["Valeur", "Stat", "% de compétence", "Puissance en plus", "Critique", "Technique", "Contre, spécialité"], critLine: "Critique seulement sur une action critique : × (1,5 + force du critique). La chance de critique décide si elle l'est.",
      cats: {
        stat: ["Stat", "La stat utilisée par l'action : attaque puissante, attaque rapide, passe, service, contre, réception ou sauvetage. Elle se calcule ainsi : (valeur de base × (1 + % de base) + valeurs fixes) × (1 + bonus en % du match). Le % de base vient p. ex. des potentiels (+35 % en stat principale), les valeurs fixes des souvenirs et de l'emplacement I (+300). Les bonus en % viennent des compétences et de l'éveil du moral d'équipe.", "attaque puissante, stat de réception, stats de base"],
        pow: ["Puissance de compétence et puissance en plus", "Une compétence indique avec quel pourcentage de sa stat l'action est effectuée, p. ex. « smash puissant avec 300 % de la stat d'attaque puissante ». La puissance en plus s'ajoute : « la puissance augmente de 20 % de la stat » vaut 20 points de puissance de compétence en plus.", "puissance"],
        chc: ["Chance de critique", "Le hasard décide si une action est critique : attaque, service et passe avec la conscience ; réception, contre et sauvetage avec le réflexe, au maximum 100 %. Certaines compétences rendent une action critique à coup sûr. Une réception critique est PARFAITE.", "conscience, réflexe, critique, PARFAITE"],
        crt: ["Force du critique", "Une action critique compte × (1,5 + force) en attaque ou × (1,5 + esprit) en défense. 70 % de force donne × 2,2.", "force, esprit"],
        tec: ["Technique", "Ensuite × (1 + technique offensive) en attaque ou × (1 + technique défensive) en défense, à chaque action, critique ou non. 20 % de technique donne × 1,2.", "technique offensive, technique défensive"],
        res: ["Moral, endurance, recharge", "Pas directement dans la formule, mais ils décident quand une compétence agit : la recharge compte les échanges au filet jusqu'à la prochaine utilisation, les compétences coûtent de l'endurance (peu d'endurance affaiblit les stats) et un moral d'équipe plein lance l'éveil du moral.", "moral d'équipe, endurance, recharge"] },
      more: ["Autres facteurs", "À la fin, chaque action compte × 2 (c'est ainsi que compte le serveur). Si la spécialité de ta formation contre celle de l'adversaire, le bonus de contre s'ajoute ; les compétences de ta spécialité reçoivent le bonus de spécialité. Dans un contre à plusieurs, chaque joueur qui saute contre avec le % de compétence du premier contreur et ses propres stats."],
      exH: "Exemple de calcul", ex: "Attaque puissante 5 000, compétence 300 %, puissance en plus +20 % → 5 000 × 3,2 = 16 000. Sans critique : × 1,2 (20 % de technique offensive) = 19 200. Critique avec 70 % de force : 16 000 × 2,2 × 1,2 = 42 240. Avec 60 % de conscience, l'attaque est critique 6 fois sur 10 : en moyenne 0,4 × 19 200 + 0,6 × 42 240 = 33 024, avant × 2, contre et spécialité.",
      cmpH: "Qu'est-ce qui rapporte plus : force ou conscience ?", cmp: "En moyenne une action vaut 1 − c + c × (1,5 + force) (c = chance de critique). Donc +40 % de force battent +20 % de conscience dès que la chance de critique dépasse 25 % + force/2. Qui fait rarement des critiques a d'abord besoin de conscience ; qui fait presque toujours des critiques dans l'équipe a besoin de force. Le guide des potentiels du simulateur CC le calcule pour chaque personnage.",
      toggle: "Afficher les couleurs dans les textes de compétences", legend: "Exemples dans les textes :" },
    pt: { tab: "Fórmula", h: "A fórmula do jogo",
      intro: "É assim que o jogo calcula o valor de cada ação: saque, recepção, levantamento, ataque, bloqueio e defesa. Reconstruída no simulador CC e conferida com capturas do servidor (Club Contest). Cada cor é uma parte da fórmula. As mesmas cores aparecem nos textos das habilidades de jogadores, memórias, técnicos e vínculos, para ver na hora onde uma habilidade age.",
      eq: ["Valor", "Atributo", "% da habilidade", "Poder extra", "Crítico", "Técnica", "Contra-ataque, especialidade"], critLine: "Crítico só numa ação crítica: × (1,5 + força do crítico). A chance de crítico decide se ela é crítica.",
      cats: {
        stat: ["Atributo", "O atributo que a ação usa: Ataque Potente, Ataque Rápido, Levantamento, Saque, Bloqueio, Recepção ou Defesa. Ele é formado assim: (valor base × (1 + % base) + valores fixos) × (1 + bônus em % da partida). O % base vem p. ex. dos potenciais (+35 % como atributo principal), os valores fixos das memórias e do slot I (+300). Os bônus em % vêm das habilidades e do Despertar da Moral.", "Ataque Potente, atributo Recepção, atributos básicos"],
        pow: ["Poder da habilidade e poder extra", "Uma habilidade diz com quantos por cento do atributo a ação é feita, p. ex. «Cortada Potente com 300 % do atributo Ataque Potente». O poder extra é somado: «a potência aumenta em 20 % do atributo» vale como 20 pontos a mais de poder da habilidade.", "poder, potência"],
        chc: ["Chance de crítico", "O acaso decide se uma ação é crítica: ataque, saque e levantamento com Percepção; recepção, bloqueio e defesa com Reflexo, no máximo 100 %. Algumas habilidades tornam uma ação crítica com certeza (desempenho excepcional). Uma recepção crítica é PERFEITA.", "Percepção, Reflexo, crítico, Superior"],
        crt: ["Força do crítico", "Uma ação crítica conta × (1,5 + Força) no ataque ou × (1,5 + Empenho) na defesa. 70 % de Força significa × 2,2.", "Força, Empenho"],
        tec: ["Técnica", "Depois × (1 + Técnica de ATQ) no ataque ou × (1 + Técnica de DEF) na defesa, em toda ação, crítica ou não. 20 % de Técnica significa × 1,2.", "Técnica de ATQ, Técnica de DEF"],
        res: ["Moral, vigor, recarga", "Não estão direto na fórmula, mas decidem quando uma habilidade age: a recarga conta cruzamentos de rede até o próximo uso, habilidades custam vigor (pouco vigor enfraquece os atributos) e o Moral cheio inicia o Despertar da Moral.", "Moral, vigor, recarga"] },
      more: ["Outros fatores", "No fim, cada ação conta × 2 (é assim que o servidor conta). Se a especialidade da sua escalação vence a do adversário, entra o bônus de contra-ataque; habilidades da sua especialidade recebem o bônus de especialidade. Num bloqueio com vários jogadores, cada um que salta bloqueia com o % de habilidade do primeiro bloqueador e os próprios atributos."],
      exH: "Exemplo de cálculo", ex: "Ataque Potente 5.000, habilidade 300 %, poder extra +20 % → 5.000 × 3,2 = 16.000. Sem crítico: × 1,2 (20 % de Técnica de ATQ) = 19.200. Crítico com 70 % de Força: 16.000 × 2,2 × 1,2 = 42.240. Com 60 % de Percepção, o ataque é crítico 6 em cada 10 vezes: em média 0,4 × 19.200 + 0,6 × 42.240 = 33.024, antes de × 2, contra-ataque e especialidade.",
      cmpH: "O que rende mais: Força ou Percepção?", cmp: "Em média uma ação vale 1 − c + c × (1,5 + Força) (c = chance de crítico). Daí: +40 % de Força superam +20 % de Percepção quando a chance de crítico passa de 25 % + Força/2. Quem raramente faz crítico precisa primeiro de Percepção; quem quase sempre faz crítico no time precisa de Força. O guia de potenciais do simulador CC calcula isso para cada personagem.",
      toggle: "Mostrar cores nos textos das habilidades", legend: "Exemplos nos textos:" }
  };
  const fxT = () => FXT[L()] || FXT.en;
  function renderFormula() {
    const root = $("#tab-formula"); if (!root) return;
    const t = fxT(), q = t.eq, on = (() => { try { return localStorage.getItem("hfhwiki:fx") === "1"; } catch (e) { return false; } })();
    const chip = (cat, txt) => `<span class="fx-chip fx-${cat}">${esc(txt)}</span>`;
    const eq = `<div class="fx-eq"><b>${esc(q[0])}</b> = ( ${chip("stat", q[1])} × ${chip("pow", q[2])} + ${chip("pow", q[3])} ) × ${chip("crt", q[4])} × ( 1 + ${chip("tec", q[5])} ) × 2 × <span class="fx-chip fx-more">${esc(q[6])}</span></div>
      <p class="fx-crit">${chip("crt", q[4])} ${esc(t.critLine).replace(/(\(1[,.]5 \+ )([^)]+)\)/, (m, a, b) => a + `<span class="fx fx-crt">${b}</span>)`)}</p>`;
    const cards = ["stat", "pow", "chc", "crt", "tec", "res"].map((k) => { const [h, txt, exs] = t.cats[k];
      return `<div class="fx-card fx-b-${k}"><h3>${chip(k, h)}</h3><p>${esc(txt)}</p><p class="hint2">${esc(t.legend)} ${exs.split(", ").map((w) => `<span class="fx fx-${k}">${esc(w)}</span>`).join(", ")}</p></div>`; }).join("");
    root.innerHTML = `<p class="wk-intro">${esc(t.intro)}</p>
      <label class="fx-tog"><input type="checkbox" data-fxtog ${on ? "checked" : ""}> ${esc(t.toggle)}</label>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.h)}</h2>${eq}</div>
      <div class="fx-grid">${cards}<div class="fx-card fx-b-more"><h3><span class="fx-chip fx-more">${esc(t.more[0])}</span></h3><p>${esc(t.more[1])}</p></div></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.exH)}</h2><p>${esc(t.ex)}</p></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.cmpH)}</h2><p>${esc(t.cmp)}</p></div>`;
  }

  /* ---------------------------------------------------------------- Seite: Herkunft (Liste aller Spieler, Bonds, Memories) */
  let srcQ = "", srcF = "";
  fetch("/api/client/tests?checks=1").then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.gl && j.jp && j.gl.k && j.jp.k && (!CHK || j.v > CHK.v)) { CHK = j; renderSources(); } }).catch(() => {});
  function renderSources() {
    const root = $("#tab-sources"); if (!root) return;
    const t = srT(), u0 = u();
    if (!SRC) { root.innerHTML = `<p class="hint2">${esc(t.none)}</p>`; return; }
    const parts = ["S1", "S2", "S3", "S4", "R2", "R4"];
    const cnt = {}; SRC_ORDER.forEach((k) => { cnt[k] = 0; });
    CHARS.forEach((c) => { const g = srcRec("c", c.id) || {}; parts.forEach((k) => { if (g[k]) cnt[g[k][0]]++; }); });
    const ct = chT(), okK = (k) => { if (!chkF) return true; const r = chkRec(k); return !!r && r[0] === chkF; };
    const allK = [...CHARS.flatMap((c) => { const g = srcRec("c", c.id) || {}; return parts.filter((k) => g[k]).map((k) => `c${c.id}:${k}`); }), ...D.bonds.filter((b) => srcRec("b", b.id)).map((b) => "b" + b.id), ...MEMS.filter((m) => srcRec("m", m.id)).map((m) => "m" + m.id)];
    const cc = { m: 0, d: 0, v: 0, s: 0, n: 0 }; let all = 0; allK.forEach((k) => { const r = chkRec(k); if (r) { all++; cc[r[0]]++; } });
    const q = srcQ.trim().toLowerCase();
    const okC = (c) => { const g = srcRec("c", c.id); if (!g) return false; if (q && !(cName(c) + " " + c.name + " " + c.id).toLowerCase().includes(q)) return false; return parts.some((k) => g[k] && (!srcF || g[k][0] === srcF) && okK(`c${c.id}:${k}`)); };
    const cell = (r, k) => r ? `<td${okK(k) ? "" : ' class="chk-off"'}>${srcB(r)}${chkB(k)}</td>` : `<td class="hint2">–</td>`;
    const rows = CHARS.filter(okC).map((c) => { const g = srcRec("c", c.id);
      return `<tr><td class="nw"><a class="wl" href="#player-${c.id}"><img class="head r-${c.rarity}" src="${img.head(c.id)}" alt="" style="width:26px;height:26px;vertical-align:middle;margin-right:6px">${esc(cName(c))}</a></td>${parts.map((k) => cell(g[k], `c${c.id}:${k}`)).join("")}</tr>`; }).join("");
    const okN = (r, name) => (!q || name.toLowerCase().includes(q)) && (!srcF || r[0] === srcF);
    const bRows = D.bonds.map((b) => [b, srcRec("b", b.id)]).filter(([b, r]) => r && okK("b" + b.id) && okN(r, gt(b.name) + " " + b.name)).map(([b, r]) => `<tr><td>${a("bond-" + b.id, bondN(b))}</td><td>${srcB(r)}</td><td>${chkB("b" + b.id)}${chkSub("b" + b.id)}</td><td class="hint2">${esc(srcNote(r))}</td></tr>`).join("");
    const mRows = MEMS.map((m) => [m, srcRec("m", m.id)]).filter(([m, r]) => r && okK("m" + m.id) && okN(r, gt(m.name) + " " + m.name)).map(([m, r]) => `<tr><td>${a("memory-" + m.id, esc(gt(m.name)))} <span class="hint2">${esc(m.rarity)}</span></td><td>${srcB(r)}</td><td>${chkB("m" + m.id)}${chkSub("m" + m.id)}</td></tr>`).join("");
    const fBtn = (k, lab) => `<button type="button" class="${srcF === k ? "on" : ""}" data-srcf="${k}">${esc(lab)}${k ? ` (${cnt[k]})` : ""}</button>`;
    const cBtn = (k) => `<button type="button" class="${chkF === k ? "on" : ""}" data-chkf="${k}">${esc(k ? ct.st[k][0] : t.all)}${k ? ` (${cc[k]})` : ""}</button>`;
    const nmK = (k) => { const [b, p] = k.split(":"), id = +b.slice(1); if (b[0] === "c") { const c = charBy(id); return c ? `<a class="wl" href="#player-${id}">${esc(cName(c))}</a> ${p[0] === "S" ? esc(u0.skill) + " " + p.slice(1) : p}` : ""; } const x = b[0] === "b" ? D.bondById[id] : MEMS.find((m) => m.id === id); return x ? (b[0] === "b" ? a("bond-" + id, bondN(x)) : a("memory-" + id, esc(gt(x.name)))) : ""; };
    const dRows = CHK ? Object.keys(CHK.d || {}).filter((k) => { const r = chkRec(k); return r && r[0] !== "n"; }).map((k) => `<tr><td>${nmK(k)}</td><td>${chkB(k)}</td><td>${esc(chkDiff(k))}</td></tr>`).join("") : "";
    const chkP = CHK ? `<div class="wk-panel chk-p"><h2 class="wk-h2">${esc(ct.h)}</h2><p>${esc(ct.intro)}</p>
        <div class="skh"><span class="lvls src-f" style="margin-left:0">${["gl", "jp"].map((s) => `<button type="button" class="${chkSrv === s ? "on" : ""}" data-chks="${s}">${esc(t[s])}</button>`).join("")}</span><b class="chk-sum">${esc(ct.sum(cc.m + cc.d + cc.v, all, cc.d, t[chkSrv]))}</b></div>
        <div class="chk-bar" aria-hidden="true">${CHK_ORDER.map((k) => cc[k] ? `<i class="chk-${k}" style="flex:${cc[k]}"></i>` : "").join("")}</div>
        <span class="lvls src-f" style="margin-left:0">${cBtn("")}${CHK_ORDER.map(cBtn).join("")}</span>
        <div class="src-leg" style="margin-top:10px">${CHK_ORDER.map((k) => `<div><span class="src-b chk-${k}">${esc(ct.st[k][0])}</span> <span class="hint2">${esc(ct.st[k][1])}</span></div>`).join("")}</div>
        <p class="hint2" style="margin-top:8px">${esc(ct.asof(CHK.v, CHK.sim))}</p>
        ${dRows ? `<h3 class="wk-h3">${esc(ct.diff)}</h3><div class="src-wrap"><table class="wk-tbl src-tbl">${dRows}</table></div>` : ""}</div>` : "";
    root.innerHTML = `<p class="wk-intro">${esc(t.intro)}</p>${chkP}
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.legend)}</h2>${srcLegend()}<p class="hint2" style="margin-top:8px">${esc(t.caps(SRC))}</p></div>
      <div class="wk-panel"><div class="skh" style="margin-bottom:10px"><input type="search" class="src-q" data-srcq placeholder="${esc(t.search)}" value="${esc(srcQ)}">
        <span class="lvls src-f" style="margin-left:0">${fBtn("", t.all)}${SRC_ORDER.map((k) => fBtn(k, t.cls[k][0])).join("")}</span></div>
        <h2 class="wk-h2">${esc(w().players)}</h2><div class="src-wrap"><table class="wk-tbl src-tbl"><tr><th>${esc(t.player)}</th>${parts.map((k) => `<th>${k[0] === "S" ? esc(u0.skill) + " " + k.slice(1) : "R" + k.slice(1)}</th>`).join("")}</tr>${rows}</table></div></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.bonds)}</h2><div class="src-wrap"><table class="wk-tbl src-tbl">${bRows}</table></div></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.mems)}</h2><div class="src-wrap"><table class="wk-tbl src-tbl">${mRows}</table></div></div>`;
  }
  document.addEventListener("click", (e) => { const f = e.target.closest && e.target.closest("#tab-sources [data-srcf]"); if (f) { srcF = f.dataset.srcf; renderSources(); }
    const c = e.target.closest && e.target.closest("#tab-sources [data-chkf], #tab-sources [data-chks]"); if (c) { if (c.dataset.chks) chkSrv = c.dataset.chks; else chkF = c.dataset.chkf; renderSources(); } });
  document.addEventListener("input", (e) => { if (e.target.matches && e.target.matches("#tab-sources [data-srcq]")) { srcQ = e.target.value; const pos = e.target.selectionStart; renderSources(); const i = $("#tab-sources [data-srcq]"); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e2) {} } } });

  /* ---------------------------------------------------------------- Seite: Auswechslung (#wiki/substitutions, 14.12.2026)
     Was bleibt nach dem Auswechseln? Inhalt in lib/subs.js (EN/DE, andere Sprachen = EN), Quellen-Abzeichen wie auf "Herkunft". */
  const subT = () => { const S = window.HFH_SUBS; return S ? (S[L()] || S.en) : null; };
  function renderSubs() {
    const root = $("#tab-substitutions"); if (!root) return;
    const S = window.HFH_SUBS, t = subT(); if (!t) { root.innerHTML = ""; return; }
    const bd = (k) => { const x = t.src[k] || t.src.open; return `<span class="src-b src-${k === "open" ? "txt" : k}" title="${esc(x[1])}">${esc(x[0])}</span>`; };
    const li = (it) => `<li>${esc(it[0])} ${bd(it[1])}</li>`;
    const ex = S.rows.map((r, i) => { const c = charBy(r.id); if (!c) return "";
      return `<tr><td class="nw"><a class="wl" href="#player-${c.id}"><img class="head r-${c.rarity}" src="${img.head(c.id)}" alt="" style="width:26px;height:26px;vertical-align:middle;margin-right:6px">${esc(cName(c))}</a></td><td class="nw">${esc(r.part)}</td><td>${esc(t.ex[i] || "")}</td><td>${bd(r.src)}</td></tr>`; }).join("");
    root.innerHTML = `<p class="wk-intro">${esc(t.intro)}</p>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.tldrH)}</h2><ul class="sub-ul">${t.tldr.map(li).join("")}</ul></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.readH)}</h2><div class="src-wrap"><table class="wk-tbl"><tr><th>${esc(t.readCols[0])}</th><th>${esc(t.readCols[1])}</th></tr>${t.read.map((r) => `<tr><td class="nw"><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td></tr>`).join("")}</table></div></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.exH)}</h2><div class="src-wrap"><table class="wk-tbl src-tbl"><tr>${t.exCols.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>${ex}</table></div></div>
      ${t.secs.map((sec) => `<div class="wk-panel"><h2 class="wk-h2">${esc(sec.h)}</h2><ul class="sub-ul">${sec.items.map(li).join("")}</ul></div>`).join("")}
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.openH)}</h2><ul class="sub-ul">${t.open.map((x) => `<li>${esc(x)} ${bd("open")}</li>`).join("")}</ul></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.srcH)}</h2><div class="src-leg">${["cap", "game", "tab", "obs", "open"].map((k) => `<div>${bd(k)} <span class="hint2">${esc(t.src[k][1])}</span></div>`).join("")}</div>
        <p class="hint2" style="margin-top:10px">${esc(t.more)} ${a("sources", esc(t.moreLink))} · ${esc(S.v)}</p></div>`;
  }

  /* ---------------------------------------------------------------- Seite: Sim vs. echtes Spiel (#wiki/sim-accuracy, neu 22.12.2026)
     Wie nah liegt der CC-Simulator an echten Garena-Matches? Texte in lib/simacc.js (EN/DE, andere Sprachen = EN).
     ALLE Zahlen kommen aus lib/sim-vs-spiel.json (Ergebnisdatei des Vergleichslaufs): Ein neuer Lauf tauscht nur diese Datei aus. */
  const saT = () => { const S = window.HFH_SIMACC; return S ? (S[L()] || S.en) : null; };
  let saData = null, saState = "";
  function saLoad() {
    if (saState) return; saState = "load";
    fetch(window.HFH_SIMACC.file).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((j) => { if (!j || !Array.isArray(j.zeilen) || !j.summe) throw new Error("format"); saData = j; saState = "ok"; renderSimAcc(); })
      .catch(() => { saState = "fail"; renderSimAcc(); });
  }
  function renderSimAcc() {
    const root = $("#tab-simacc"); if (!root) return;
    const S = window.HFH_SIMACC, t = saT(); if (!t) { root.innerHTML = ""; return; }
    const de = L() === "de", nf = (x, d) => (+x).toLocaleString(de ? "de-DE" : "en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
    const pct = (x) => (x > 0 ? "+" : x < 0 ? "−" : "±") + nf(Math.abs(x), 1) + " %";
    const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] == null ? m : o[k]));
    const head = `<p class="wk-intro">${esc(t.intro)}</p>`;
    if (!saData) {
      if (saState !== "fail") saLoad();
      root.innerHTML = head + `<div class="wk-panel"><p class="hint2" style="margin:0">${esc(saState === "fail" ? t.failed : t.loading)}</p></div>`;
      return;
    }
    const D = saData, near = S.near, E = D.summe.eroeffnung, F = D.summe.frei, all = D.zeilen.length;
    const col = (x) => (Math.abs(x) <= 5 ? "#5ad18a" : Math.abs(x) <= near ? "#f5c451" : "#f07a6a");
    const gap = (x) => `<span style="color:${col(x)};font-weight:700">${pct(x)}</span>`;
    const li = (x, o) => `<li>${esc(fill(x, o || {}))}</li>`;
    const counted = D.zeilen.filter((r) => r.gewertet), med = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return !n ? 0 : n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
    const spread = Math.round(med(counted.map((r) => (r.eroeffnung.hi - r.eroeffnung.lo) / 2 / r.eroeffnung.sim * 100)));
    const teamIds = Object.keys(D.teams || {}).sort(), runs = D.laeufe;
    // Zusammenfassung: gleiche Eröffnung (Hauptvergleich) neben frei gespielt
    const sr = t.sumRows, ofM = (a, b) => fill(t.ofMatches, { a, b });
    const sumRows = [
      [sr.total, gap(E.gesamt), gap(F.gesamt)],
      [sr.median, nf(E.median, 1) + " %", nf(F.median, 1) + " %"],
      [sr.inside, esc(ofM(E.drin, E.matches)), esc(ofM(F.drin, F.matches))],
      [sr.totalR, gap(E.gesamtGleicheBw), gap(F.gesamtGleicheBw)],
      [sr.medianR, nf(E.medianGleicheBw, 1) + " %", nf(F.medianGleicheBw, 1) + " %"],
      [sr.rallies, `${nf(E.bwEcht, 1)} / ${nf(E.bwSim, 1)}`, `${nf(F.bwEcht, 1)} / ${nf(F.bwSim, 1)}`]
    ].map((r) => `<tr><td><b>${esc(r[0])}</b></td><td class="r nw">${r[1]}</td><td class="r nw">${r[2]}</td></tr>`).join("");
    // Klassen nach Punkten des Teams (Reihenfolge wie in der Datei)
    const order = [], by = {};
    teamIds.forEach((id) => { const k = D.teams[id].klasse; if (!by[k]) { by[k] = { teams: 0, gaps: [] }; order.push(k); } by[k].teams++; });
    counted.forEach((r) => { const k = (D.teams[r.team] || {}).klasse; if (by[k]) by[k].gaps.push(r.eroeffnung.luecke); });
    const nearN = (g) => g.filter((x) => Math.abs(x) <= near).length;
    const clsRows = order.filter((k) => by[k].gaps.length).map((k) => { const g = by[k].gaps;
      return `<tr><td class="nw"><b>${esc((t.classes && t.classes[k]) || k)}</b></td><td class="r">${by[k].teams}</td><td class="r">${g.length}</td><td class="r nw">${g.length > 1 ? gap(Math.min.apply(null, g)) + " … " : ""}${gap(Math.max.apply(null, g))}</td><td class="r nw">${esc(ofM(nearN(g), g.length))}</td></tr>`; }).join("");
    const sg = (by[S.strong] || { gaps: [] }).gaps, wg = counted.filter((r) => (D.teams[r.team] || {}).klasse !== S.strong).map((r) => r.eroeffnung.luecke);
    const clsText = fill(t.clsText, { a: nearN(sg), b: sg.length, c: nearN(wg), d: wg.length, near, max: wg.length ? pct(Math.max.apply(null, wg)) : "" });
    // Match für Match in der Reihenfolge der Datei, nicht gewertete grau mit Grund
    const rows = D.zeilen.map((r) => {
      const e = r.eroeffnung, f = r.frei, off = !r.gewertet, why = off ? ((t.reasonShort && t.reasonShort[r.grund]) || r.grund || "") : "";
      return `<tr${off ? ' style="opacity:.55"' : ""}><td class="nw">${esc(fill(t.team, { t: r.team }))}${off ? `<br><span class="hint2">${esc(why)}</span>` : ""}</td><td class="r nw">${nf(r.echt, 1)} ${esc(t.unit)}</td><td class="r nw">${nf(e.sim, 1)} ${esc(t.unit)}</td>
        <td class="r nw">${nf(e.lo, 1)}–${nf(e.hi, 1)} · <span style="color:${e.drin ? "#5ad18a" : "#f07a6a"}">${esc(e.drin ? t.inside : t.outside)}</span></td><td class="r nw">${gap(e.luecke)}</td><td class="r nw">${gap(f.luecke)}</td><td class="r nw">${gap(e.lueckeGleicheBw)}</td><td class="r nw">${r.bw} / ${nf(e.bw, 1)}</td></tr>`;
    }).join("");
    const ng = D.nichtGewertet || {}, ngN = Object.keys(ng).reduce((s, k) => s + ng[k], 0);
    const vars = { all, n: counted.length, teams: teamIds.length, runs, x: ngN, spread, near, bwSim: nf(E.bwSim, 1), bwReal: nf(E.bwEcht, 1), last: teamIds[teamIds.length - 1] || "", stand: D.stand ? new Date(D.stand + "T12:00:00").toLocaleDateString(de ? "de-DE" : "en-US", { day: "numeric", month: "long", year: "numeric" }) : "" };
    const th = (h) => `<th>${esc(fill(h, vars))}</th>`;
    root.innerHTML = head + `
      <div class="wk-panel" style="border-color:rgba(245,196,81,.55)"><h2 class="wk-h2">⚠️ ${esc(t.estH)}</h2><p style="margin:0;line-height:1.55">${esc(fill(t.est, vars))}</p></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.sumH)}</h2><p style="margin:0 0 10px;line-height:1.55">${esc(fill(t.sumIntro, vars))}</p>
        <div class="src-wrap"><table class="wk-tbl"><tr>${t.sumCols.map(th).join("")}</tr>${sumRows}</table></div><p class="hint2" style="margin-top:8px">${esc(t.sumNote)}</p></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.clsH)}</h2><p style="margin:0 0 10px;line-height:1.55">${esc(clsText)}</p>
        <div class="src-wrap"><table class="wk-tbl"><tr>${t.clsCols.map(th).join("")}</tr>${clsRows}</table></div><p class="hint2" style="margin-top:8px">${esc(t.clsNote)}</p></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.tblH)}</h2><div class="src-wrap"><table class="wk-tbl"><tr>${t.cols.map(th).join("")}</tr>${rows}</table></div><p class="hint2" style="margin-top:8px">${esc(t.tblNote)}</p></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.exclH)}</h2><p style="margin:0 0 6px;line-height:1.55">${esc(fill(t.excl, vars))}</p><ul class="sub-ul">${Object.keys(ng).filter((k) => ng[k] > 0).map((k) => li((t.reasons && t.reasons[k]) || ("{n}× " + k), { n: ng[k] })).join("")}</ul></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.cmpH)}</h2><ul class="sub-ul">${t.cmp.map((x) => li(x, vars)).join("")}</ul></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.limH)}</h2><ul class="sub-ul">${t.lim.map((x) => li(x, vars)).join("")}</ul></div>
      <div class="wk-panel"><h2 class="wk-h2">${esc(t.howH)}</h2><ul class="sub-ul">${t.how.map((x) => li(x, vars)).join("")}</ul>
        <p class="hint2" style="margin-top:10px">${esc(t.more)} ${a("sources", esc(t.moreLink))} · ${esc(D.kern || "")} · ${esc(fill(t.asOf, vars))}</p></div>`;
  }

  function labels() {
    const t = w(), set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set("secWiki", t.wiki); set("secLook", hm().look); set("secCal", hm().cal); set("secPro", hm().pro); set("tabWiki", t.home); set("tabSch", t.schools); set("tabBo", t.bonds); set("tabBan", t.banners); set("tabRel", t.rel); set("tabCodes", t.codes); set("tabEv", evT().tab); set("tabCC", t.cc); set("tabFx", fxT().tab); set("tabSrc", srT().tab); set("tabSubs", (subT() || { tab: "Substitutions" }).tab); set("tabSimAcc", (saT() || { tab: "Sim vs. real game" }).tab); set("tabVid", "Videos"); set("tabCCVid", L() === "de" ? "CC-Videos" : "CC videos"); set("tabPkVid", L() === "de" ? "Peak-Videos" : "Peak videos");
  }
  const AM = /^(player|memory|coach|school|bond|collection)-([a-z0-9-]+)$/;
  let curKey = null;
  function route() {
    labels();
    const h = location.hash.slice(1) || "wiki", m = AM.exec(h);
    if (m) {
      if (curKey !== h) { curKey = h; st = {}; }
      renderArticle(m[1], m[2]);
      if (HFHW.jump) { const j0 = HFHW.jump, j = j0 === "R2" || j0 === "R4" ? "res" : j0; HFHW.jump = null; setTimeout(() => { const el = document.getElementById("wk-" + j); if (el) el.scrollIntoView({ block: "start" }); }, 30); }
      return;
    }
    curKey = null;
    if (h === "wiki") renderHome(); else if (h === "schools") renderSchools(); else if (h === "bonds") renderBonds(); else if (h === "banners") renderBanners(); else if (h === "releases") renderReleases(); else if (h === "codes") renderCodes(); else if (h === "events") renderEvents(); else if (h === "clubcontest") renderCC(); else if (h === "formula") renderFormula(); else if (h === "sources") renderSources(); else if (h === "substitutions") renderSubs(); else if (h === "simacc") renderSimAcc(); else if (h === "videos") renderVideos(""); else if (h === "ccvideos") renderVideos("cc"); else if (h === "peakvideos") renderVideos("peak");
    const sel = document.querySelector('.tab[aria-selected="true"]'); if (sel) setTitle(sel.textContent);
  }
  // Schieberegler beim Ziehen nicht neu bauen (sonst bricht das Ziehen nach 1 Schritt ab): nur Beschriftung + Inhalt daneben tauschen.
  function slidePatch(live, fresh, sel) {
    const a = live.querySelector(sel), b = fresh.querySelector(sel); if (!a || !b) return false;
    const boxA = a.parentElement, boxB = b.parentElement, la = boxA.querySelector("b"), lb = boxB.querySelector("b");
    if (la && lb) la.textContent = lb.textContent;
    [...boxA.parentElement.childNodes].forEach((n) => { if (n !== boxA) n.remove(); });
    const kids = [...boxB.parentElement.childNodes], i = kids.indexOf(boxB);
    boxA.before(...kids.slice(0, i)); boxA.after(...kids.slice(i + 1));
    return true;
  }
  function rerenderArt() { const y = scrollY; route(); scrollTo(0, y); }

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".wk")) return;
    const go = e.target.closest("[data-go]"); if (go) { location.hash = go.dataset.go; return; }
    const toc = e.target.closest("[data-toc]"); if (toc) { const el = document.getElementById("wk-" + toc.dataset.toc); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const lv = e.target.closest("[data-wlv]"); if (lv) { const [k, i] = lv.dataset.wlv.split(":"); if (k === "B") st.blv = +i; else st[k] = +i; rerenderArt(); return; }
    const rg = e.target.closest("[data-wreg]"); if (rg) { jpReg = rg.dataset.wreg === "jp"; try { localStorage.setItem("hfhwiki:reg", jpReg ? "jp" : "gl"); } catch (e2) {} rerenderArt(); return; }
    const ti = e.target.closest("[data-wtier]"); if (ti) { st.tier = +ti.dataset.wtier; rerenderArt(); return; }
    const ra = e.target.closest("[data-wrar]"); if (ra) { st.rar = +ra.dataset.wrar; rerenderArt(); return; }
    const bk = e.target.closest("[data-bk]"); if (bk) { bkind = bk.dataset.bk; renderBonds(); return; }
    const br = e.target.closest("[data-breg]"); if (br) { breg = br.dataset.breg; byear = ""; renderBanners(); return; }
    const rr = e.target.closest("[data-rreg]"); if (rr) { rreg = rr.dataset.rreg; renderReleases(); return; }
    if (e.target.closest("[data-random]")) { const pool = [...CHARS.map((c) => "player-" + c.id), ...MEMS.map((m) => "memory-" + m.id), ...D.coaches.map((c) => "coach-" + c.id), ...SCHOOLS.map((s) => "school-" + slug(s)), ...D.bonds.map((b) => "bond-" + b.id)]; location.hash = pool[Math.floor(Math.random() * pool.length)]; return; }
    if (e.target.closest("[data-wsearch]")) { const s = document.getElementById("wikiSearch"); if (s) { s.focus(); s.scrollIntoView({ block: "center" }); } return; }
  });
  document.addEventListener("input", (e) => {
    if (!e.target.closest(".wk")) return;
    if (e.target.matches("[data-wslv]")) {
      st.slv = +e.target.value;
      const sec = e.target.closest(".wk-sec"), m = AM.exec(location.hash.slice(1)), o = m && ART[m[1]] && ART[m[1]](m[2]);
      const fresh = document.createElement("div"); if (o) fresh.innerHTML = article(o);
      const fsec = sec && sec.id && fresh.querySelector("#" + sec.id);
      if (!(sec && fsec && slidePatch(sec, fsec, "[data-wslv]"))) { rerenderArt(); const r = $("#tab-article [data-wslv]"); if (r) r.focus(); }
      return;
    }
    if (e.target.matches("[data-bq]")) { bq = e.target.value; const p = e.target.selectionStart; renderBonds(); const n = $("#tab-bonds [data-bq]"); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch (er) {} } }
  });
  document.addEventListener("change", (e) => { if (e.target.matches("#tab-banners [data-by]")) { byear = e.target.value; renderBanners(); } if (e.target.matches("#tab-releases [data-rnew]")) { rnew = e.target.checked; renderReleases(); } });
  // index.html setzt beim Wechsel den Tab-Namen als Titel – danach den Artikeltitel wiederherstellen
  addEventListener("hashchange", () => { if (lastTitle && AM.test(location.hash.slice(1))) setTitle(lastTitle); });

  // Menü-Gruppen (Wiki, Team, Rechner, Exercising) auf- und zuklappen; wird im Browser gemerkt
  (function navGroups() {
    const nav = document.getElementById("snav"); if (!nav) return;
    let zu = { secPro: true, secEx: true }; try { Object.assign(zu, JSON.parse(localStorage.getItem("hfhtools:navzu") || "{}")); } catch (e) {}  // Profi-Seiten und Exercising anfangs zu (Übersicht für Einsteiger, 13.12.2026)
    const groups = [...nav.querySelectorAll(".snav-sec")].map((sec) => { const tabs = []; let n = sec.nextElementSibling; while (n && !n.classList.contains("snav-sec") && n.classList.contains("tab")) { tabs.push(n); n = n.nextElementSibling; } return { sec, tabs }; });
    const apply = () => groups.forEach(({ sec, tabs }) => { const c = !!zu[sec.id] && !tabs.some((t) => t.getAttribute("aria-selected") === "true"); sec.classList.toggle("zu", c); sec.setAttribute("aria-expanded", String(!c)); tabs.forEach((t) => t.classList.toggle("zu", c)); });
    groups.forEach(({ sec }) => { sec.setAttribute("role", "button"); sec.tabIndex = 0; const tog = () => { zu[sec.id] = !sec.classList.contains("zu"); try { localStorage.setItem("hfhtools:navzu", JSON.stringify(zu)); } catch (e) {} apply(); if (!zu[sec.id]) groups.find((g) => g.sec === sec).tabs.forEach((t) => t.classList.remove("zu")); };
      sec.addEventListener("click", tog); sec.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tog(); } }); });
    apply(); addEventListener("hashchange", apply);
  })();

  const HFHW = window.HFHW = { route, render: route, jump: null, slug, relChars: () => Object.values(RELC), charName: (id) => relName(RELC[id] || { id }),
    // Events wie auf der Events-Seite (mit Prognosen 🔮), für den Diamanten-Rechner (lib/diaev.js, 18.12.2026)
    evList: (reg, withPred) => evList(reg === "jp" ? "jp" : "gl", !!withPred) };
  route();
})();
