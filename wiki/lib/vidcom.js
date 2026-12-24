// Kommentare unter den Videos (17.12.2026). Hängt sich unter jeden Kapitel-Kasten (.vidCh[data-vch]) aus wiki.js.
// Auf den Videoseiten steht der Kasten offen unter dem großen Video, bei eingebetteten Videos (Startseite, Events) zugeklappt.
// Braucht ../com/lib.js (HFHCom). Ohne Server-Teil (lokal) bleibt alles unsichtbar.
(function () {
  "use strict";
  const C = () => window.HFHCom, OK = /^[a-z0-9][a-z0-9._-]{0,60}$/;   // mit Punkt: cc-team-global-4.63.325
  function add(ch) {
    const id = String(ch.dataset.vch || "").toLowerCase(); if (!OK.test(id) || !C() || C().on === false) return;
    const next = ch.nextElementSibling; if (next && next.classList.contains("vidCom")) { if (next.dataset.vcom === id) return; next.remove(); }
    let vd = ch.previousElementSibling; if (vd && vd.className === "vd-wait") vd = vd.previousElementSibling;   // Hinweis „Video lädt …“ (vidWait in wiki.js)
    const main = !!vd && vd.id === "vidMain";
    const d = document.createElement("details"); d.className = "vidCom"; d.dataset.vcom = id; d.setAttribute("data-noi18n", "");
    d.style.cssText = "max-width:" + (ch.style.maxWidth || "960px") + ";margin-top:10px";
    d.innerHTML = `<summary style="cursor:pointer;font-weight:700;color:var(--accent,#63d4e2)">💬 ${C().tx("Kommentare", "Comments")} <span class="vidComN"></span></summary><div class="vidComB" style="margin-top:10px"></div>`;
    let done = false;
    const load = () => { if (done) return; done = true; C().comments(d.querySelector(".vidComB"), { target: "v:" + id, onCount: n => { d.querySelector(".vidComN").textContent = "(" + n + ")"; } }); };
    d.addEventListener("toggle", () => { if (d.open) load(); });
    ch.insertAdjacentElement("afterend", d);
    if (main) { d.open = true; load(); }
  }
  const scan = () => { if (C()) document.querySelectorAll(".vidCh[data-vch]").forEach(add); };
  let t = 0; const soon = () => { clearTimeout(t); t = setTimeout(scan, 200); };
  function start() { scan(); new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
