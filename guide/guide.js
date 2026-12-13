/* Fly High Hub – "Kurz erklärt" (13.12.2026): oben auf jeder Werkzeugseite ein kleiner Kasten für Einsteiger:
   was die Seite macht, 3 Schritte, 2–3 häufige Fragen, Knopf "Frag den Bot". Zuklappbar, wird je Seite im Browser gemerkt.
   Läuft im Hub (index.html) und setzt den Kasten in den Rahmen (wiki/, cc/, peak/), damit neue CC-/Peak-Stände vom PC ihn nicht überschreiben.
   Außerdem: im CC-Sim ist der Profi-Schalter "JP-Werte: Ushijima + Shirabu BB" nur im Erweiterten Modus zu sehen (außer er ist an). */
(function () {
  "use strict";
  const G = {
    "wiki/team-builder": {
      de: ["Stell eine Aufstellung zusammen wie im Spiel und sieh sofort, welche Bonds aktiv sind.",
        ["Tippe auf ein Feld und dann auf einen Spieler rechts (oder zieh ihn aufs Feld).", "Unten siehst du, welche Bonds aktiv sind und welche Spieler noch fehlen.", "„Code kopieren“ zum Teilen, „Team herunterladen“ für ein Bild."],
        [["Welches Team ist am stärksten?", "Das rechnet der CC-Simulator aus (oben im Tab „CC-Simulator“ → Beste Teams)."], ["Muss ich alle Spieler besitzen?", "Nein, hier kannst du frei ausprobieren."]]],
      en: ["Build a lineup like in the game and see right away which bonds are active.",
        ["Tap a slot, then a player on the right (or drag them onto the court).", "Below you see which bonds are active and which players are still missing.", "“Copy code” to share, “Download team” for an image."],
        [["Which team is the strongest?", "The CC Simulator works that out (tab “CC Simulator” at the top → Best teams)."], ["Do I need to own all players?", "No, you can try anything here."]]] },
    "wiki/tier-list": {
      de: ["Sortier die Spieler in Stufen (S, A, B …) und teil deine Liste.", ["Zieh Spieler in eine Stufe.", "Name und Farbe der Stufen kannst du ändern.", "„Als Bild speichern“ zum Teilen."],
        [["Ist das eine offizielle Rangliste?", "Nein, das ist deine eigene Liste. Rechnerisch beste Teams findest du im CC-Simulator und bei Peak."]]],
      en: ["Sort the players into tiers (S, A, B …) and share your list.", ["Drag players into a tier.", "You can change the name and colour of tiers.", "“Save as image” to share it."],
        [["Is this an official ranking?", "No, it is your own list. Teams that are best by the numbers are in the CC Simulator and Peak."]]] },
    "wiki/diamond-calculator": {
      de: ["Rechnet aus, wann du genug Diamanten für dein Ziel hast, und plant mehrere Banner auf einmal.",
        ["Trag ein, wie viele Diamanten du gerade hast.", "Prüf die Einnahmen unten (Beispielwerte, pass sie an dich an).", "Im Pull-Planer die Banner anhaken, die du willst: du siehst sofort, ob es reicht."],
        [["Wie viele Züge brauche ich für einen SP?", "Im Schnitt etwa 101, spätestens nach 140 Zügen ist er sicher (je Zug 150 Diamanten)."], ["Geht die Pity ins nächste Banner mit?", "Ja, die Pity zählt über alle SP-Banner weiter und beginnt nach jedem SP neu."]]],
      en: ["Works out when you have enough diamonds for your goal and plans several banners at once.",
        ["Enter how many diamonds you have right now.", "Check the income below (example values, adjust them to you).", "In the pull planner, tick the banners you want: you see right away whether it is enough."],
        [["How many pulls do I need for an SP?", "About 101 on average, guaranteed by pull 140 at the latest (150 diamonds per pull)."], ["Does pity carry over to the next banner?", "Yes, pity counts across all SP banners and restarts after every SP."]]] },
    "wiki/gacha-calculator": {
      de: ["Zeigt die Chancen für SP-, UR- und SSR-Banner, mit Pity.", ["Karte wählen.", "Tickets und Diamanten eintragen.", "Ablesen, wie wahrscheinlich du sie bekommst."],
        [["Was heißt 90 % sicher?", "Mit so vielen Zügen bekommen 9 von 10 Spielern die Karte."]]],
      en: ["Shows the odds for SP, UR and SSR banners, with pity.", ["Pick a card.", "Enter tickets and diamonds.", "Read how likely you get it."],
        [["What does 90% sure mean?", "With that many pulls, 9 out of 10 players get the card."]]] },
    "wiki/events": {
      de: ["Alle Events mit Terminen und Belohnungen, für Global und Japan.", ["Oben Global oder Japan wählen.", "Auf ein Event tippen für alle Details.", "Japan ist etwa ein halbes Jahr voraus: so siehst du, was bei Global kommt."],
        [["Stimmen die Termine sicher?", "Termine aus den Spieldateien sind fest, „Prognose“ ist geschätzt."]]],
      en: ["Every event with dates and rewards, for Global and Japan.", ["Pick Global or Japan at the top.", "Tap an event for all details.", "Japan is about half a year ahead: that shows what is coming to Global."],
        [["Are the dates certain?", "Dates from the game files are fixed, “forecast” is an estimate."]]] },
    "wiki/exercising-questions": {
      de: ["Schlag die Exercising-Fragen nach und sieh, was jede Antwort bringt.", ["Frage oder Stichwort ins Suchfeld tippen.", "Bei jeder Antwort steht, was sie bringt.", "Für unterwegs: Exercising-Bot nebenan."], []],
      en: ["Look up Exercising questions and see what each answer gives.", ["Type the question or a keyword into the search.", "Each answer shows what it gives.", "On the go: Exercising bot next to it."], []] },
    "cc/lineup": {
      de: ["Stell dein Club-Contest-Team auf und lass den Simulator viele Matches spielen.",
        ["Spieler aufs Feld setzen (unter „Mein Account“ kannst du eintragen, welche du hast).", "Unten Coach und Bonds wählen.", "„Simulieren“ drücken: die Punktzahl zeigt, wie stark das Team ist. Höher ist besser."],
        [["Was ist das beste Team?", "Oben „Beste Teams“, oder „★ Beste Teams aus meinem Inventar“ für deine eigenen Spieler."], ["Global oder JP?", "Global ist unsere Spielversion. JP ist die japanische Version, etwa ein halbes Jahr voraus."], ["Was macht der Erweiterte Modus?", "Unten links: mehr Zahlen und Einstellungen. Für den Anfang nicht nötig."]]],
      en: ["Set up your Club Contest team and let the simulator play many matches.",
        ["Put players on the court (under “My account” you can enter which ones you own).", "Pick coach and bonds at the bottom.", "Press “Simulate”: the score shows how strong the team is. Higher is better."],
        [["What is the best team?", "“Best teams” at the top, or “★ Best teams from my inventory” for your own players."], ["Global or JP?", "Global is our game version. JP is the Japanese version, about half a year ahead."], ["What does advanced mode do?", "Bottom left: more numbers and settings. Not needed to get started."]]] },
    "cc/best-team": {
      de: ["Die stärksten Club-Contest-Teams, mit vielen Simulationen ausgerechnet.", ["Oben die Version wählen (Global, Bald in Global, JP).", "Team ansehen, mit „Warum?“ steht dabei, was es stark macht.", "Mit einem Klick in deine Aufstellung übernehmen."],
        [["Ich habe nicht alle Spieler. Was jetzt?", "Im Tab „Aufstellung“ gibt es „★ Beste Teams aus meinem Inventar“."]]],
      en: ["The strongest Club Contest teams, worked out with many simulations.", ["Pick the version at the top (Global, Soon in Global, JP).", "Look at a team, “Why?” explains what makes it strong.", "Take it over into your lineup with one click."],
        [["I don't own all players. Now what?", "In the “Lineup” tab there is “★ Best teams from my inventory”."]]] },
    "cc/inventory": {
      de: ["Trag ein, welche Spieler und Memories du im Spiel hast, damit der Simulator mit deinem Account rechnet.", ["Spieler antippen, die du hast.", "Stufe (R-Level) wie im Spiel einstellen.", "Danach in der Aufstellung „★ Beste Teams aus meinem Inventar“."], []],
      en: ["Enter which players and memories you own so the simulator uses your account.", ["Tap the players you own.", "Set the level (R level) like in the game.", "Then use “★ Best teams from my inventory” in the lineup."], []] },
    "peak/meta": {
      de: ["Peak Challenge ist der PvP-Modus. Hier siehst du, welche Teams am häufigsten gewinnen und welche Verteidigungen am besten halten.",
        ["Oben die Version wählen (Global, Bald in Global, Japan).", "Links stehen die stärksten Verteidigungen, rechts die stärksten Angriffe.", "„Als mein Team“ übernimmt die Aufstellung zum Ausprobieren."],
        [["Was heißt „71 % held“?", "Diese Verteidigung hat 71 % aller getesteten Angriffe abgewehrt."], ["Warum ist ein Team stark?", "Unter jedem Team: „Warum ist dieses Team stark?“ aufklappen."]]],
      en: ["Peak Challenge is the PvP mode. Here you see which teams win most often and which defenses hold best.",
        ["Pick the version at the top (Global, Soon in Global, Japan).", "Strongest defenses on the left, strongest attacks on the right.", "“As my team” takes over the lineup so you can try it."],
        [["What does “71% held” mean?", "This defense stopped 71% of all tested attacks."], ["Why is a team strong?", "Under each team, open “Why is this team strong?”."]]] },
    "peak/lineup": {
      de: ["Stell ein Peak-Team auf und lass es gegen die stärksten Gegner spielen.", ["Spieler aufs Feld setzen.", "Gegner wählen oder gegen die Meta testen.", "Ergebnis ablesen: Gewinnchance in Prozent."], []],
      en: ["Set up a Peak team and play it against the strongest opponents.", ["Put players on the court.", "Pick an opponent or test against the meta.", "Read the result: win chance in percent."], []] } };
  const UI = { de: ["Kurz erklärt", "So geht's", "Häufige Fragen", "Frag den Bot", "Ausblenden", "Noch Fragen?"], en: ["Quick guide", "How it works", "Common questions", "Ask the bot", "Hide", "More questions?"] };
  const lang = () => { const l = window.hfhHubLang ? window.hfhHubLang() : "en"; return l === "de" ? "de" : "en"; };
  const off = (k) => { try { return localStorage.getItem("hfh:guide-off:" + k) === "1"; } catch (e) { return false; } };
  const setOff = (k, v) => { try { v ? localStorage.setItem("hfh:guide-off:" + k, "1") : localStorage.removeItem("hfh:guide-off:" + k); } catch (e) {} };
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const CSS = `.hfh-guide{margin:0 0 14px;border:1px solid rgba(99,212,226,.35);border-radius:12px;background:linear-gradient(120deg,rgba(10,40,55,.92),rgba(6,20,28,.92));color:#e8f4f6;font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;position:relative;z-index:2}
.hfh-guide>summary{list-style:none;cursor:pointer;padding:10px 14px;display:flex;align-items:center;gap:10px;font-weight:700}
.hfh-guide>summary::-webkit-details-marker{display:none}
.hfh-guide>summary .q{flex:none;width:22px;height:22px;border-radius:50%;background:#f39a2b;color:#14130f;display:grid;place-items:center;font-weight:900}
.hfh-guide>summary .w{font-weight:500;color:#b9d3d8}
.hfh-guide>summary .x{margin-left:auto;font-size:12px;color:#9fb8bf;font-weight:600}
.hfh-guide .b{display:grid;grid-template-columns:1fr 1fr;gap:6px 22px;padding:0 14px 12px}
.hfh-guide h4{margin:4px 0 4px;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#63d4e2}
.hfh-guide ol{margin:0;padding-left:20px}.hfh-guide li{margin:2px 0}
.hfh-guide dl{margin:0}.hfh-guide dt{font-weight:700;margin-top:4px}.hfh-guide dd{margin:0 0 2px;color:#b9d3d8}
.hfh-guide .bot{margin-top:8px;border:0;border-radius:8px;background:#f39a2b;color:#14130f;font-weight:800;padding:6px 12px;cursor:pointer}
.hfh-guide.min{display:inline-flex;margin:0 0 10px}.hfh-guide.min>summary{padding:6px 12px}
@media (max-width:760px){.hfh-guide .b{grid-template-columns:1fr}.hfh-guide>summary .w{display:none}}
body:not(.mode-adv) .ver-us:not(.on){display:none!important}`;
  function box(doc, key) {
    const g = G[key][lang()] || G[key].en, u = UI[lang()], d = doc.createElement("details");
    d.className = "hfh-guide" + (off(key) ? " min" : ""); d.dataset.key = key + "|" + lang();
    if (!off(key)) d.open = true;
    d.innerHTML = `<summary><span class="q">?</span><span>${u[0]}</span><span class="w">${esc(g[0])}</span><span class="x">${off(key) ? "" : u[4] + " ✕"}</span></summary>
      <div class="b"><div><h4>${u[1]}</h4><ol>${g[1].map((s) => `<li>${esc(s)}</li>`).join("")}</ol></div>
      <div>${g[2].length ? `<h4>${u[2]}</h4><dl>${g[2].map(([q, a]) => `<dt>${esc(q)}</dt><dd>${esc(a)}</dd>`).join("")}</dl>` : `<h4>${u[5]}</h4>`}<button type="button" class="bot">💬 ${u[3]}</button></div></div>`;
    d.querySelector("summary").addEventListener("click", (e) => { e.preventDefault(); setOff(key, !off(key)); d.remove(); tick(); });
    d.querySelector(".bot").addEventListener("click", () => { const c = document.querySelector(".chatbtn"); if (c) c.click(); });
    return d;
  }
  function tick() {
    const [tab, page] = location.hash.slice(1).split("/");
    const f = document.querySelector('main iframe.on') || document.querySelector('main iframe[src^="' + tab + '/"]');
    let doc; try { doc = f && f.contentDocument; } catch (e) { return; }
    if (!doc || !doc.body) return;
    if (!doc.getElementById("hfh-guide-css")) { const st = doc.createElement("style"); st.id = "hfh-guide-css"; st.textContent = CSS; doc.head.appendChild(st); }
    const key = tab + "/" + (page || ""), want = G[key] ? key + "|" + lang() : "";
    const old = doc.querySelectorAll(".hfh-guide");
    let ok = false;
    old.forEach((x) => { if (x.dataset.key === want && x.isConnected && x.offsetParent !== null) ok = true; else if (x.dataset.key !== want) x.remove(); });
    if (!want || ok) return;
    doc.querySelectorAll(".hfh-guide").forEach((x) => x.remove());
    // Platz: über dem ersten großen, sichtbaren Inhalt der Seite (Wiki: offene Unterseite; CC/Peak: Hauptbereich)
    let host = null, before = null;
    if (tab === "wiki") { host = doc.querySelector("main.mainc") || doc.querySelector(".mainc"); before = host && [...host.children].find((c) => c.matches("section") && !c.hidden && c.offsetParent !== null); }
    else { host = doc.querySelector(".mainc"); before = host && [...host.children].find((c) => c.offsetParent !== null && c.getBoundingClientRect().height > 100); }
    if (!host || !before) return;
    host.insertBefore(box(doc, key), before);
  }
  setInterval(tick, 700);
  addEventListener("hashchange", () => setTimeout(tick, 50));
})();
