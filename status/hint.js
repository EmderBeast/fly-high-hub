// Hinweis im Hub, wenn etwas ausgefallen ist (23.12.2026). Nur für Emder: Spieler sollen auf jeder Seite ihre Ruhe haben, ihnen genügt /status/.
// Wer den Hub verwaltet, weiß nur der Server. Damit nicht jeder Besucher fragt, merkt sich die Statusseite auf dem Gerät, dass sie die Einzelheiten
// bekommen hat ("status:hint"; beginnt absichtlich nicht mit "hfh", sonst liefe der Merker über das Konto mit). Ohne ihn tut diese Datei nichts.
// Eigene Datei, damit die Hülle (hub/shell.js) nichts davon wissen muss. Eingebunden in /index.html, Test: tools/status/seite-test.cjs.
(function () {
  "use strict";
  const ls = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (e) { return null; } };
  if (!ls("status:hint")) return;
  const NAME = { hub: "Hub-Seite", db: "Datenbank", chat: "Web-Chat", bot: "Discord-Bot", sim: "Simulator-Version", err: "Fehler der Dienste" };
  const WARN = { full: 1, differs: 1, many: 1 };   // dieselben Hinweise, die auch der Alarm auf GitHub meldet (tools/status/check.mjs)
  const FIRST = 4e3, AGAIN = 60e3, EVERY = 5 * 60e3, SHUT = 6 * 36e5;
  let box = null, last = 0, wait = 0, misses = 0;

  // Woran man denselben Ausfall wiedererkennt: Teil und Beginn. Ist die Datenbank weg, ist der Beginn unbekannt, dann zählt die Art.
  const sig = hit => hit.map(p => p.id + ":" + (p.since || p.code)).join(" ");
  // Weggeklickt bleibt weg, bis etwas Neues dazukommt. Ohne bekannten Beginn nur sechs Stunden: der nächste Ausfall sähe sonst genauso aus
  const shut = key => { const [was, at] = (ls("status:shut") || "").split("|"), old = was.split(" "); return key.split(" ").every(k => old.includes(k)) && (!/^gone$|:[a-z]/.test(key) || Date.now() - at < SHUT); };
  function show(kind, text, key) {
    if (shut(key)) return hide();
    if (!box) {
      const css = document.createElement("style");
      css.textContent = `#stHint{position:fixed;left:50%;bottom:calc(var(--bot,0px) + 12px);z-index:36;transform:translateX(-50%);display:flex;align-items:center;gap:12px;width:max-content;max-width:calc(100vw - 16px);box-sizing:border-box;padding:8px 8px 8px 14px;border:1px solid var(--c);border-radius:14px;background:var(--h-card,#0f2430);color:var(--h-on,#fff);box-shadow:0 8px 30px rgba(0,0,0,.45);font:600 14px/1.35 var(--h-f-ui,system-ui)}
#stHint.down{--c:var(--h-bad,#ff6b78)}#stHint.warn{--c:var(--h-warn,#ffc94d)}#stHint i{flex:none;font:800 16px/1 var(--h-f-ui,system-ui);color:var(--c)}#stHint a{display:inline-flex;align-items:center;min-height:36px;color:var(--h-sel,#5fd4e4);white-space:nowrap}
#stHint button{flex:none;width:36px;height:36px;border:0;border-radius:10px;background:transparent;color:inherit;font:inherit;cursor:pointer}#stHint button:hover{background:var(--h-card-hi,#143140)}`;
      box = document.createElement("div"); box.id = "stHint"; box.lang = "de"; box.setAttribute("role", "status");
      const sign = document.createElement("i"), say = document.createElement("span"), a = document.createElement("a"), x = document.createElement("button");
      sign.setAttribute("aria-hidden", "true"); a.href = "/status/"; a.textContent = "Ansehen"; x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", "Hinweis schließen");
      x.addEventListener("click", () => { ls("status:shut", box.dataset.key + "|" + Date.now()); hide(); });
      box.append(sign, say, a, x); document.head.append(css); document.body.append(box);
    }
    box.className = kind; box.dataset.key = key; box.hidden = false; box.style.display = "";
    box.children[0].textContent = kind === "down" ? "✕" : "!"; if (box.children[1].textContent !== text) box.children[1].textContent = text;
  }
  function hide() { if (box) { box.hidden = true; box.style.display = "none"; } }

  async function check() {
    last = Date.now(); wait = EVERY; let j = null; const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15e3);   // nie länger warten als die Seite /status/
    try { const r = await fetch("/api/status", { credentials: "same-origin", signal: stop.signal }); j = await r.json(); if (!Array.isArray(j.parts)) j = null; } catch (e) { j = null; }
    clearTimeout(timer);
    if (!j) {   // einmal kann Zufall sein, und ohne Internet liegt es am Gerät
      if (navigator.onLine === false) return;
      if (++misses < 2) wait = AGAIN; else show("down", "Der Status-Dienst antwortet nicht.", "gone");
      return;
    }
    misses = 0;
    const name = p => NAME[p.id] || j.more && j.more.names[p.id], down = j.parts.filter(p => p.state === "down" && name(p)), warn = j.parts.filter(p => p.state === "warn" && WARN[p.code] && name(p)), hit = down.length ? down : warn;
    if (!hit.length) {
      if (j.who !== "unknown") ls("status:shut", "");   // unknown: wer fragt, ließ sich nicht nachsehen. Dann fehlt in der Antwort, was nur Emder sieht, und ein Hinweis darauf bleibt
      else if (box && box.dataset.key.split(" ").some(k => k !== "gone" && !j.parts.some(p => k.startsWith(p.id + ":")))) return;
      return hide();
    }
    show(down.length ? "down" : "warn", (down.length ? "Ausfall: " : "Hinweis: ") + hit.map(name).join(", "), sig(hit));
  }
  const due = () => { if (!document.hidden && Date.now() - last >= wait) check(); };
  setTimeout(() => { due(); setInterval(due, 15e3); addEventListener("visibilitychange", due); }, FIRST);
})();
