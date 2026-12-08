// Chat-Fenster "Frag den Bot": dieselbe KI und dasselbe Wissen wie Emders Discord-Bot.
// Spricht mit der Cloudflare-Funktion /api/chat (functions/api/chat.js). Auf fly-high-hub.pages.dev direkt,
// auf anderen Adressen (z. B. workers.dev) über die volle pages.dev-Adresse.
(function () {
  const API = /(^|\.)fly-high-hub\.pages\.dev$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)
    ? "/api/chat" : "https://fly-high-hub.pages.dev/api/chat";
  const DE = /^de/i.test(navigator.language || "");
  const T = DE ? {
    btn: "💬 Frag den Bot", title: "Frag den Bot", clear: "Leeren", close: "✕", ph: "Frage zu HFH stellen …", send: "Senden",
    hello: "Hi! Ich bin Emders HFH-Bot, derselbe wie im Discord. Frag mich zu Teams, Tierlisten, Potentials, Bannern, Diamanten oder dem Wiki. Eine Frage pro Nachricht, kurz halten (max. 300 Zeichen). Du kannst auch einen Screenshot anhängen.",
    note: "Antworten kommen von einer KI und können Fehler haben.",
    pic: "Screenshot anhängen", left: (n) => `Heute noch ${n} Fragen`,
    errors: { too_long: "Die Frage ist zu lang (max. 300 Zeichen).", slow_down: "Langsam bitte, höchstens 3 Fragen pro Minute.", visitor_full: "Du hast dein Tageslimit erreicht. Morgen geht es weiter, oder frag im Discord.", day_full: "Der Chat hat für heute sein Limit erreicht. Morgen geht es weiter.", not_configured: "Der Chat ist noch nicht eingerichtet.", off: "Der Chat ist gerade ausgeschaltet.", bad_image: "Das Bild ist zu groß oder kein PNG/JPG.", net: "Keine Verbindung. Bitte später nochmal.", other: "Da ist etwas schiefgelaufen. Bitte nochmal versuchen." },
  } : {
    btn: "💬 Ask the bot", title: "Ask the bot", clear: "Clear", close: "✕", ph: "Ask about HFH …", send: "Send",
    hello: "Hi! I'm Emder's HFH bot, the same one as on Discord. Ask me about teams, tier lists, potentials, banners, diamonds or the wiki. One question per message, keep it short (max. 300 characters). You can attach a screenshot too.",
    note: "Answers come from an AI and can be wrong.",
    pic: "Attach screenshot", left: (n) => `${n} questions left today`,
    errors: { too_long: "The question is too long (max. 300 characters).", slow_down: "Slow down please, at most 3 questions per minute.", visitor_full: "You reached today's limit. Come back tomorrow, or ask on Discord.", day_full: "The chat reached its limit for today. Back tomorrow.", not_configured: "The chat is not set up yet.", off: "The chat is switched off right now.", bad_image: "The image is too big or not PNG/JPG.", net: "No connection. Please try again later.", other: "Something went wrong. Please try again." },
  };
  const KEY = "hfhchat:log";
  let log = [];
  try { log = JSON.parse(sessionStorage.getItem(KEY) || "[]"); } catch (e) { log = []; }
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(log.slice(-30))); } catch (e) {} };

  const box = document.createElement("section");
  box.id = "hfhchat";
  box.setAttribute("aria-label", T.title);
  box.innerHTML = `<header><b>${T.title}</b><button type="button" class="clr">${T.clear}</button><button type="button" class="x" aria-label="close">${T.close}</button></header>
<div class="log" aria-live="polite"></div><div class="count"></div>
<form><button type="button" class="pic" title="${T.pic}" aria-label="${T.pic}">📷</button><input type="file" accept="image/png,image/jpeg,image/webp" hidden>
<textarea rows="1" maxlength="300" placeholder="${T.ph}"></textarea><button class="send" type="submit">${T.send}</button></form>`;
  document.body.appendChild(box);
  const $ = (s) => box.querySelector(s);
  const logEl = $(".log"), ta = $("textarea"), sendBtn = $(".send"), picBtn = $(".pic"), file = $("input[type=file]"), count = $(".count");
  let image = null, busy = false;

  // Nav-Knopf neben "Neu laden"
  const nav = document.querySelector("nav"), btn = document.createElement("button");
  btn.className = "reload chatbtn"; btn.type = "button"; btn.textContent = T.btn;
  const rel = document.getElementById("reload");
  if (rel) { rel.style.marginLeft = "8px"; nav.insertBefore(btn, rel); } else nav.appendChild(btn);
  btn.style.marginLeft = "auto";
  const open = (on) => { box.classList.toggle("open", on); if (on) { render(); setTimeout(() => ta.focus(), 50); } };
  btn.addEventListener("click", () => open(!box.classList.contains("open")));
  $(".x").addEventListener("click", () => open(false));
  $(".clr").addEventListener("click", () => { log = []; save(); render(); });

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function md(s) {
    let h = esc(s);
    h = h.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>");
    h = h.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    h = h.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
    // Listen "- x" am Zeilenanfang
    h = h.replace(/(?:^|\n)((?:[-•] .*(?:\n|$))+)/g, (m, block) => "\n<ul>" + block.trim().split("\n").map((l) => "<li>" + l.replace(/^[-•] /, "") + "</li>").join("") + "</ul>");
    return h.trim();
  }
  function bubble(cls, html) { const d = document.createElement("div"); d.className = "msg " + cls; d.innerHTML = html; logEl.appendChild(d); return d; }
  function render() {
    logEl.innerHTML = "";
    bubble("note", esc(T.hello) + "<br><small>" + esc(T.note) + "</small>");
    for (const m of log) bubble(m.role === "user" ? "user" : "bot", (m.img ? `<img src="${m.img}" alt="">` : "") + (m.role === "user" ? esc(m.text) : md(m.text)));
    logEl.scrollTop = logEl.scrollHeight;
  }

  // Bild verkleinern (max. 1280 px, JPEG), damit es klein bleibt
  file.addEventListener("change", () => {
    const f = file.files && file.files[0]; file.value = "";
    if (!f) return;
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const data = c.toDataURL("image/jpeg", 0.85);
      image = { media_type: "image/jpeg", data: data.split(",")[1], preview: data };
      picBtn.classList.add("has"); URL.revokeObjectURL(url);
    };
    img.src = url;
  });
  picBtn.addEventListener("click", () => { if (image) { image = null; picBtn.classList.remove("has"); } else file.click(); });
  ta.addEventListener("input", () => { ta.style.height = "auto"; ta.style.height = Math.min(110, ta.scrollHeight) + "px"; });
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); box.querySelector("form").requestSubmit(); } });

  box.querySelector("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = ta.value.trim();
    if (!q || busy) return;
    if (q.length > 300) { bubble("err", esc(T.errors.too_long)); return; }
    const history = log.slice(-8).map((m) => ({ role: m.role, text: m.text }));
    const sent = image;
    log.push({ role: "user", text: q, img: sent ? sent.preview : undefined });
    ta.value = ""; ta.style.height = "auto"; image = null; picBtn.classList.remove("has");
    render();
    const wait = bubble("bot typing", "<span></span><span></span><span></span>");
    logEl.scrollTop = logEl.scrollHeight;
    busy = true; sendBtn.disabled = true;
    try {
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, history, image: sent ? { media_type: sent.media_type, data: sent.data } : undefined }) });
      const j = await r.json().catch(() => ({}));
      wait.remove();
      if (r.ok && j.answer) {
        log.push({ role: "assistant", text: j.answer });
        if (log.length && log[log.length - 2] && log[log.length - 2].img) log[log.length - 2].img = undefined; // Bild nicht speichern
        save(); render();
        if (typeof j.left === "number") count.textContent = T.left(j.left);
      } else {
        log.pop(); save(); render();
        ta.value = q;
        bubble("err", esc(T.errors[j.error] || T.errors.other));
      }
    } catch (err) {
      wait.remove(); log.pop(); save(); render(); ta.value = q;
      bubble("err", esc(T.errors.net));
    } finally {
      busy = false; sendBtn.disabled = false; logEl.scrollTop = logEl.scrollHeight;
    }
  });
})();
