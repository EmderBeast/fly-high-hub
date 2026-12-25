// Fly High Hub als installierbare Web-App (13.12.2026): meldet den Service Worker /sw.js an und zeigt oben den Knopf "App installieren".
// - Chrome/Edge/Android: Knopf erscheint, sobald der Browser die Installation anbietet (beforeinstallprompt), Klick öffnet dessen Dialog.
// - iPhone/iPad (Safari): kein Dialog möglich, der Knopf zeigt eine kurze Anleitung (Teilen → Zum Home-Bildschirm).
// - Am Handy ist es eine Leiste über der unteren Navigation. Sie kommt erst, wenn der Hub jemandem geholfen hat: nach dem ersten eigenen Ergebnis ("hfh3in1:win" von
//   hub/shell.js) oder wenn er an einem anderen Tag wiederkommt ("pwa:first" = erster Besuch). Wer auf „Hat dir das geholfen?“ mit Ja antwortet, bekommt sie dort angeboten (HFHPwa).
// - Läuft der Hub schon als App (eigenes Fenster) oder hat man "Nicht mehr zeigen" gewählt, bleibt der Knopf weg.
// Der Merker "pwa:hide" beginnt absichtlich nicht mit "hfh": er gilt nur für dieses Gerät und läuft nicht über das Konto mit.
(function () {
  "use strict";
  if ("serviceWorker" in navigator && location.protocol !== "file:" && !/[?&]nosw\b/.test(location.search)) {
    addEventListener("load", () => navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {}));
  }
  const HIDE = "pwa:hide";
  const ls = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (e) { return null; } };
  const standalone = () => matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: minimal-ui)").matches || navigator.standalone === true;
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const iosSafari = ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
  const de = () => ls("hfh:lang") === "de";
  const T = () => de()
    ? { btn: "App installieren", tip: "Fly High Hub als App installieren: eigenes Fenster ohne Adressleiste, Symbol auf dem Startbildschirm, schon besuchte Seiten gehen offline",
        iosT: "Als App auf den Home-Bildschirm", ios1: "Tippe unten in Safari auf <b>Teilen</b>", ios2: "Wähle <b>Zum Home-Bildschirm</b>", ios3: "Tippe auf <b>Hinzufügen</b>. Der Hub startet dann wie eine App, ohne Adressleiste.",
        iosOther: "Öffne fly-high-hub.pages.dev dafür in <b>Safari</b>.", ok: "Verstanden", never: "Nicht mehr zeigen",
        bar: "<b>Fly High Hub als App</b><span>Startbildschirm, eigenes Fenster, offline</span>", go: "Installieren", later: "Später" }
    : { btn: "Install app", tip: "Install Fly High Hub as an app: own window without address bar, icon on your home screen, pages you visited work offline",
        iosT: "Add to Home Screen", ios1: "Tap <b>Share</b> at the bottom of Safari", ios2: "Choose <b>Add to Home Screen</b>", ios3: "Tap <b>Add</b>. The Hub then starts like an app, without address bar.",
        iosOther: "Open fly-high-hub.pages.dev in <b>Safari</b> for this.", ok: "Got it", never: "Don't show again",
        bar: "<b>Get Fly High Hub as an app</b><span>Home screen, own window, offline</span>", go: "Install", later: "Later" };

  // Handy (schmal): oben ist kein Platz, dort erscheint stattdessen eine Leiste über der unteren Navigation. "Später" = 14 Tage Ruhe.
  const LATER = "pwa:later", snoozed = () => Date.now() < (+ls(LATER) || 0);
  const FIRST = "pwa:first"; if (!ls(FIRST)) ls(FIRST, ls("st:seen") ? "1" : String(Date.now()));   // wer schon vor dem 24.12.2026 hier war, ist kein neuer Besucher
  const reif = () => !!ls("hfh3in1:win") || Date.now() - (+ls(FIRST) || Date.now()) > 20 * 36e5;
  let deferred = null, btn = null, box = null, bar = null;
  const css = `
#pwaBtn{display:none}#pwaBtn.on{display:inline-flex}#pwaBar{display:none}
@media (max-width:899px){#pwaBtn.on{display:none}#pwaBar.on{display:flex}}
#pwaBar{position:fixed;left:8px;right:8px;bottom:calc(var(--bot,0px) + var(--ragt,0px) + 8px);z-index:35;align-items:center;gap:10px;padding:8px 8px 8px 10px;background:var(--surface,#1e1e2e);color:var(--on,#e8f1f6);border:1px solid var(--line,#2f2f4a);border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.45);font-size:14px}
#pwaBar img{width:36px;height:36px;border-radius:9px;flex:none}#pwaBar .tx{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}#pwaBar .tx span{opacity:.75;font-size:12.5px}
#pwaBar button{flex:none;border-radius:10px;font:inherit;cursor:pointer;padding:7px 12px;border:1px solid transparent}#pwaBar .go{background:var(--accent,#ffb02e);color:var(--h-on-sel,#111);font-weight:700}#pwaBar .x{background:transparent;color:inherit;border-color:var(--line,#2f2f4a);padding:7px 10px}
#pwaBox{position:fixed;inset:0;z-index:60;display:none;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.45);padding:12px}
#pwaBox.on{display:flex}
#pwaBox .pw{width:min(420px,100%);background:var(--surface,#1e1e2e);color:var(--on,#e8f1f6);border:1px solid var(--line,#2f2f4a);border-radius:16px;padding:18px 18px 14px;box-shadow:0 10px 40px rgba(0,0,0,.5);margin-bottom:env(safe-area-inset-bottom)}
#pwaBox h2{margin:0 0 10px;font-size:18px;display:flex;align-items:center;gap:10px}#pwaBox h2 img{width:40px;height:40px;border-radius:10px}
#pwaBox ol{margin:0 0 12px;padding-left:22px;line-height:1.6}#pwaBox .sh{display:inline-block;vertical-align:-3px;width:18px;height:18px}
#pwaBox .pb{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}#pwaBox .pb button{padding:8px 14px;border-radius:10px;border:1px solid var(--line,#2f2f4a);background:transparent;color:inherit;font:inherit;cursor:pointer}
#pwaBox .pb .ok{background:var(--accent,#ffb02e);color:var(--h-on-sel,#111);border-color:transparent;font-weight:700}`;

  function label() {
    if (!btn) return; const t = T();
    btn.title = t.tip; btn.setAttribute("aria-label", t.tip); btn.querySelector(".lg").textContent = " " + t.btn;
    bar.innerHTML = `<img src="/img/app/icon-192.png" alt=""><div class="tx">${t.bar}</div><button type="button" class="go">${t.go}</button><button type="button" class="x" aria-label="${t.later}" title="${t.later}">✕</button>`;
    bar.querySelector(".go").addEventListener("click", click);
    bar.querySelector(".x").addEventListener("click", () => { ls(LATER, String(Date.now() + 14 * 864e5)); bar.classList.remove("on"); });
  }
  function make() {
    if (btn) return btn;
    const top = document.getElementById("top"); if (!top) return null;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    btn = document.createElement("button");
    btn.type = "button"; btn.className = "ibtn"; btn.id = "pwaBtn";
    btn.innerHTML = `<span aria-hidden="true">📲</span><span class="lg"></span>`;
    top.insertBefore(btn, document.getElementById("prefBtn") || null);
    btn.addEventListener("click", click);
    bar = document.createElement("div"); bar.id = "pwaBar"; bar.setAttribute("role", "region"); document.body.appendChild(bar);
    document.addEventListener("change", e => { if (e.target && e.target.classList && e.target.classList.contains("langSel")) setTimeout(label, 0); });
    label();
    return btn;
  }
  function show(on) { if (make()) { btn.classList.toggle("on", !!on); bar.classList.toggle("on", !!on && !snoozed() && reif()); label(); } }

  async function click() {
    if (deferred) {
      const d = deferred; deferred = null;
      try { d.prompt(); const c = await d.userChoice; if (c && c.outcome === "accepted") show(false); } catch (e) {}
      if (!deferred) show(false);   // der Browser bietet erst später wieder an
      return;
    }
    if (ios) iosHelp();
  }
  function iosHelp() {
    const t = T();
    if (!box) { box = document.createElement("div"); box.id = "pwaBox"; document.body.appendChild(box); box.addEventListener("click", e => { if (e.target === box) box.classList.remove("on"); }); }
    const share = `<svg class="sh" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M6 11H5v10h14V11h-1"/></svg>`;
    box.innerHTML = `<div class="pw" role="dialog" aria-modal="true" aria-labelledby="pwaT"><h2 id="pwaT"><img src="/img/app/icon-192.png" alt="">${t.iosT}</h2>
      ${iosSafari ? `<ol><li>${t.ios1} ${share}</li><li>${t.ios2} ➕</li><li>${t.ios3}</li></ol>` : `<p>${t.iosOther}</p>`}
      <div class="pb"><button type="button" class="nv">${t.never}</button><button type="button" class="ok">${t.ok}</button></div></div>`;
    box.querySelector(".ok").addEventListener("click", () => box.classList.remove("on"));
    box.querySelector(".nv").addEventListener("click", () => { ls(HIDE, "1"); box.classList.remove("on"); show(false); });
    box.classList.add("on"); box.querySelector(".ok").focus();
  }
  addEventListener("keydown", e => { if (e.key === "Escape" && box && box.classList.contains("on")) box.classList.remove("on"); });

  addEventListener("beforeinstallprompt", e => {
    e.preventDefault(); deferred = e;           // eigener Knopf statt Browser-Leiste
    if (!standalone()) show(true);
  });
  addEventListener("appinstalled", () => { deferred = null; show(false); });
  function init() { if (ios && !standalone() && ls(HIDE) !== "1") show(true); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.HFHPwa = { kann: () => !standalone() && (!!deferred || ios && ls(HIDE) !== "1"), los: click };
})();
