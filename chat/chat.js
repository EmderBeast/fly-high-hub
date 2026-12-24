// Chat-Fenster "Frag den Bot": dieselbe KI und dasselbe Wissen wie Emders Discord-Bot.
// Spricht mit der Cloudflare-Funktion /api/chat (functions/api/chat.js). Auf fly-high-hub.pages.dev direkt,
// auf anderen Adressen (z. B. workers.dev) über die volle pages.dev-Adresse.
(function () {
  const API = /(^|\.)fly-high-hub\.pages\.dev$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)
    ? "/api/chat" : "https://fly-high-hub.pages.dev/api/chat";
  // Texte in den fünf Sprachen der Seite. Die Sprache kommt aus dem offenen Tab (Wiki/CC/Peak setzen <html lang>),
  // sonst aus dem Browser. Wechselt man die Sprache auf der Seite, wechselt der Chat mit.
  const LANGS = ["de", "en", "es", "fr", "pt"];
  const TX = {
    de: {
      btn: "💬 Frag den Bot", title: "Frag den Bot", clear: "Leeren", close: "Schließen", ph: "Frage zu HFH stellen …", send: "Senden",
      hello: "Hi! Ich bin Emders HFH-Bot, derselbe wie im Discord. Frag mich zu Teams, Tierlisten, Potentials, Bannern, Diamanten oder dem Wiki. Eine Frage pro Nachricht, kurz halten (max. 300 Zeichen). Du kannst auch einen Screenshot anhängen.",
      note: "Antworten kommen von einer KI und können Fehler haben.",
      pic: "Screenshot anhängen", left: (n) => `Heute noch ${n} Fragen`,
      limit: (t) => `Der Hub hat sein Tageslimit erreicht. Der Chat geht ab ${t} Uhr wieder.`,
      errors: { too_long: "Die Frage ist zu lang (max. 300 Zeichen).", slow_down: "Langsam bitte, höchstens 3 Fragen pro Minute.", visitor_full: "Du hast dein Tageslimit erreicht. Morgen geht es weiter, oder frag im Discord.", day_full: "Der Chat hat für heute sein Limit erreicht. Morgen geht es weiter.", not_configured: "Der Chat ist noch nicht eingerichtet.", off: "Der Chat ist gerade ausgeschaltet.", bad_image: "Das Bild ist zu groß oder kein PNG/JPG.", net: "Keine Verbindung. Bitte später nochmal.", other: "Da ist etwas schiefgelaufen. Bitte nochmal versuchen." },
    },
    en: {
      btn: "💬 Ask the bot", title: "Ask the bot", clear: "Clear", close: "Close", ph: "Ask about HFH …", send: "Send",
      hello: "Hi! I'm Emder's HFH bot, the same one as on Discord. Ask me about teams, tier lists, potentials, banners, diamonds or the wiki. One question per message, keep it short (max. 300 characters). You can attach a screenshot too.",
      note: "Answers come from an AI and can be wrong.",
      pic: "Attach screenshot", left: (n) => `${n} questions left today`,
      limit: (t) => `The Hub has reached its daily limit. The chat works again from ${t}.`,
      errors: { too_long: "The question is too long (max. 300 characters).", slow_down: "Slow down please, at most 3 questions per minute.", visitor_full: "You reached today's limit. Come back tomorrow, or ask on Discord.", day_full: "The chat reached its limit for today. Back tomorrow.", not_configured: "The chat is not set up yet.", off: "The chat is switched off right now.", bad_image: "The image is too big or not PNG/JPG.", net: "No connection. Please try again later.", other: "Something went wrong. Please try again." },
    },
    es: {
      btn: "💬 Pregunta al bot", title: "Pregunta al bot", clear: "Borrar", close: "Cerrar", ph: "Pregunta sobre HFH …", send: "Enviar",
      hello: "¡Hola! Soy el bot de HFH de Emder, el mismo que en Discord. Pregúntame sobre equipos, tier lists, potenciales, banners, diamantes o la wiki. Una pregunta por mensaje, corta (máx. 300 caracteres). También puedes adjuntar una captura.",
      note: "Las respuestas vienen de una IA y pueden tener errores.",
      pic: "Adjuntar captura", left: (n) => `Te quedan ${n} preguntas hoy`,
      limit: (t) => `El Hub ha llegado a su límite diario. El chat vuelve a partir de ${/^1\D/.test(t) ? "la" : "las"} ${t}.`,
      errors: { too_long: "La pregunta es demasiado larga (máx. 300 caracteres).", slow_down: "Más despacio, como máximo 3 preguntas por minuto.", visitor_full: "Has llegado al límite de hoy. Vuelve mañana o pregunta en Discord.", day_full: "El chat ha llegado a su límite de hoy. Vuelve mañana.", not_configured: "El chat aún no está configurado.", off: "El chat está desactivado ahora mismo.", bad_image: "La imagen es demasiado grande o no es PNG/JPG.", net: "Sin conexión. Inténtalo más tarde.", other: "Algo salió mal. Inténtalo de nuevo." },
    },
    fr: {
      btn: "💬 Demande au bot", title: "Demande au bot", clear: "Effacer", close: "Fermer", ph: "Pose une question sur HFH …", send: "Envoyer",
      hello: "Salut ! Je suis le bot HFH d'Emder, le même que sur Discord. Pose-moi des questions sur les équipes, tier lists, potentiels, bannières, diamants ou le wiki. Une question par message, courte (max. 300 caractères). Tu peux aussi joindre une capture d'écran.",
      note: "Les réponses viennent d'une IA et peuvent contenir des erreurs.",
      pic: "Joindre une capture", left: (n) => `Encore ${n} questions aujourd'hui`,
      limit: (t) => `Le Hub a atteint sa limite du jour. Le chat remarchera à partir de ${t}.`,
      errors: { too_long: "La question est trop longue (max. 300 caractères).", slow_down: "Doucement, 3 questions par minute au maximum.", visitor_full: "Tu as atteint la limite du jour. Reviens demain, ou demande sur Discord.", day_full: "Le chat a atteint sa limite pour aujourd'hui. Retour demain.", not_configured: "Le chat n'est pas encore configuré.", off: "Le chat est désactivé pour le moment.", bad_image: "L'image est trop grande ou n'est pas en PNG/JPG.", net: "Pas de connexion. Réessaie plus tard.", other: "Un problème est survenu. Réessaie." },
    },
    pt: {
      btn: "💬 Pergunte ao bot", title: "Pergunte ao bot", clear: "Limpar", close: "Fechar", ph: "Pergunte sobre HFH …", send: "Enviar",
      hello: "Oi! Eu sou o bot de HFH do Emder, o mesmo do Discord. Pergunte sobre times, tier lists, potenciais, banners, diamantes ou a wiki. Uma pergunta por mensagem, curta (máx. 300 caracteres). Você também pode anexar uma captura de tela.",
      note: "As respostas vêm de uma IA e podem conter erros.",
      pic: "Anexar captura", left: (n) => `Restam ${n} perguntas hoje`,
      limit: (t) => `O Hub chegou ao limite do dia. O chat volta a partir das ${t}.`,
      errors: { too_long: "A pergunta é longa demais (máx. 300 caracteres).", slow_down: "Mais devagar, no máximo 3 perguntas por minuto.", visitor_full: "Você atingiu o limite de hoje. Volte amanhã ou pergunte no Discord.", day_full: "O chat atingiu o limite de hoje. Volte amanhã.", not_configured: "O chat ainda não está configurado.", off: "O chat está desligado no momento.", bad_image: "A imagem é grande demais ou não é PNG/JPG.", net: "Sem conexão. Tente mais tarde.", other: "Algo deu errado. Tente de novo." },
    },
  };
  const pick = (l) => { l = String(l || "").slice(0, 2).toLowerCase(); return LANGS.includes(l) ? l : null; };
  function pageLang() {
    if (window.hfhHubLang) return window.hfhHubLang();   // gemeinsame Sprache aller Tabs ("hfh:lang"), siehe index.html
    try {
      const f = document.querySelector("main iframe.on");
      const l = f && f.contentDocument && pick(f.contentDocument.documentElement.lang);
      if (l) return l;
    } catch (e) {}
    return pick(navigator.language) || "en";
  }
  let LANG = pageLang(), T = TX[LANG];
  const KEY = "hfhchat:log";
  let log = [];
  try { log = JSON.parse(sessionStorage.getItem(KEY) || "[]"); } catch (e) { log = []; }
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(log.slice(-30))); } catch (e) {} };

  const box = document.createElement("section");
  box.id = "hfhchat"; box.setAttribute("role", "dialog");
  box.innerHTML = `<header><b></b><button type="button" class="clr"></button><button type="button" class="x">✕</button></header>
<div class="log" role="log" aria-live="polite"></div><div class="count"><span class="len"></span><span class="left"></span></div>
<form><button type="button" class="pic">📷</button><input type="file" accept="image/png,image/jpeg,image/webp" hidden>
<textarea rows="1" maxlength="300"></textarea><button class="send" type="submit"></button></form>`;
  document.body.appendChild(box);
  const $ = (s) => box.querySelector(s);
  const logEl = $(".log"), ta = $("textarea"), sendBtn = $(".send"), picBtn = $(".pic"), file = $("input[type=file]"), count = $(".count .left"), lenEl = $(".count .len");
  let image = null, busy = false;

  // Nav-Knopf neben "Neu laden"
  const nav = document.querySelector("nav"), btn = document.createElement("button");
  btn.className = "reload chatbtn"; btn.type = "button"; btn.setAttribute("aria-haspopup", "dialog"); btn.setAttribute("aria-controls", "hfhchat"); btn.setAttribute("aria-expanded", "false");
  const rel = document.getElementById("reload");
  if (rel) { rel.style.marginLeft = "8px"; nav.insertBefore(btn, rel); } else nav.appendChild(btn);
  btn.style.marginLeft = "auto";
  let lastLeft = null;
  function applyLang() {
    T = TX[LANG];
    const m = /^(\S+)\s+(.*)$/.exec(T.btn);   // Symbol + Text; am Handy zeigt die Leiste nur "💬 Bot"
    btn.innerHTML = m[1] + '<span class="lg"> ' + m[2] + '</span><span class="sm"> Bot</span>';
    btn.title = T.title; btn.setAttribute("aria-label", T.title);
    box.setAttribute("aria-label", T.title); box.lang = LANG;
    $("header b").textContent = T.title; $(".clr").textContent = T.clear;
    $(".x").title = T.close; $(".x").setAttribute("aria-label", T.close);
    picBtn.title = T.pic; picBtn.setAttribute("aria-label", T.pic);
    file.setAttribute("aria-label", T.pic); ta.setAttribute("aria-label", T.ph); ta.placeholder = T.ph; sendBtn.textContent = T.send;
    count.textContent = lastLeft == null ? "" : T.left(lastLeft);
    if (box.classList.contains("open") && !busy) render();
  }
  applyLang();
  // Sprachwechsel auf der Seite oder Tabwechsel mitbekommen
  const sync = () => { const l = pageLang(); if (l !== LANG) { LANG = l; applyLang(); } };
  setInterval(sync, 1000);
  addEventListener("storage", (e) => { if (e.key === "hfh:lang" || e.key === "hfhtools:lang") sync(); });
  const isOpen = () => box.classList.contains("open");
  const phone = () => matchMedia("(max-width:600px)").matches;   // am Handy ist der Chat ein Vollbild
  const open = (on) => {
    const had = box.contains(document.activeElement);
    box.classList.toggle("open", on); btn.setAttribute("aria-expanded", on ? "true" : "false");
    fit();
    if (on) { render(); setTimeout(() => ta.focus(), 50); } else if (had) btn.focus();
  };
  btn.addEventListener("click", () => open(!isOpen()));
  $(".x").addEventListener("click", () => open(false));
  $(".clr").addEventListener("click", () => { if (busy) return; log = []; save(); render(); ta.focus(); });
  // Esc schließt (solange der Fokus nicht in einem der Tabs steckt). Am Handy bleibt Tab im Vollbild-Fenster.
  document.addEventListener("keydown", (e) => {
    if (!isOpen() || e.defaultPrevented) return;
    if (e.key === "Escape") { const had = box.contains(document.activeElement) || document.activeElement === document.body; open(false); if (had) btn.focus(); return; }
    if (e.key !== "Tab" || !phone()) return;
    const f = [...box.querySelectorAll("button, textarea, a[href]")].filter((x) => !x.disabled && x.offsetParent), a = f[0], z = f[f.length - 1];
    if (!box.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
    else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  // Handy-Tastatur: Fenster auf den sichtbaren Bereich legen, damit Eingabefeld und Kopfzeile sichtbar bleiben
  const vv = window.visualViewport;
  function fit() {
    if (!vv || !isOpen() || !phone()) { box.style.top = box.style.height = box.style.bottom = ""; return; }
    const atEnd = logEl.scrollHeight - logEl.scrollTop - logEl.clientHeight < 40;
    box.style.top = Math.max(0, vv.offsetTop) + "px"; box.style.height = vv.height + "px"; box.style.bottom = "auto";
    if (atEnd) logEl.scrollTop = logEl.scrollHeight;
  }
  if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
  addEventListener("resize", fit);
  // Links auf den Hub selbst (#cc/best-team …) im selben Fenster öffnen statt die ganze Seite neu zu laden
  logEl.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a"); if (!a) return;
    const m = /^https?:\/\/fly-high-hub\.pages\.dev\/?(?:#([a-z0-9\/-]*))?$/i.exec(a.getAttribute("href") || "");
    if (!m || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    if (m[1]) location.hash = m[1];
    if (phone()) open(false);
  });

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function md(s) {
    const keep = [];   // `Code` vor Fett/Kursiv schützen
    let h = esc(s).replace(/`([^`\n]+)`/g, (m, c) => { keep.push("<code>" + c + "</code>"); return "\u0001" + (keep.length - 1) + "\u0001"; });
    h = h.replace(/^#{1,6} +(.+)$/gm, "<b>$1</b>");   // Überschriften als fette Zeile
    h = h.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[\s(>])\*([^*\s](?:[^*\n]*[^*\s])?)\*(?![*\w])/g, "$1<i>$2</i>");
    const link = (u, t) => '<a href="' + u + '" target="_blank" rel="noopener">' + (t || u) + "</a>";
    h = h.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, t, u) => link(u, t));
    // nackte Adressen; Satzzeichen am Ende gehören nicht zum Link
    h = h.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (m, pre, u) => { const end = /(?:[.,;:!?]|&quot;)+$/.exec(u), cut = end ? end[0] : ""; return pre + link(cut ? u.slice(0, -cut.length) : u) + cut; });
    // Listen "- x" am Zeilenanfang
    h = h.replace(/(?:^|\n)((?:[-•*] .*(?:\n|$))+)/g, (m, block) => "\n<ul>" + block.trim().split("\n").map((l) => "<li>" + l.replace(/^[-•*] /, "") + "</li>").join("") + "</ul>");
    h = h.replace(/<\/ul>\n/g, "</ul>").replace(/\u0001(\d+)\u0001/g, (m, i) => keep[+i]);
    return h.trim();
  }
  function bubble(cls, html) { const d = document.createElement("div"); d.className = "msg " + cls; d.innerHTML = html; logEl.appendChild(d); return d; }
  function render() {
    logEl.innerHTML = "";
    bubble("note", esc(T.hello) + "<br><small>" + esc(T.note) + "</small>");
    for (const m of log) bubble(m.role === "user" ? "user" : "bot", (m.img ? `<img src="${m.img}" alt="">` : "") + (m.role === "user" ? esc(m.text) : md(m.text)));
    logEl.scrollTop = logEl.scrollHeight;
  }
  // Neue Antwort: an ihren Anfang springen, wenn sie länger als das Fenster ist (sonst ans Ende)
  function showLast() {
    const all = logEl.querySelectorAll(".msg"), last = all[all.length - 1], prev = all[all.length - 2];
    const top = (el) => el.getBoundingClientRect().top - logEl.getBoundingClientRect().top + logEl.scrollTop - 10;
    const end = logEl.scrollHeight - logEl.clientHeight;
    logEl.scrollTop = !last ? end : Math.min(end, prev && prev.classList.contains("user") && last.offsetHeight + prev.offsetHeight + 30 < logEl.clientHeight ? top(prev) : top(last));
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
  const grow = () => { ta.style.height = "auto"; ta.style.height = Math.min(110, ta.scrollHeight) + "px"; const n = ta.value.length; lenEl.textContent = n >= 250 ? n + "/300" : ""; };
  ta.addEventListener("input", grow);
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); box.querySelector("form").requestSubmit(); } });

  box.querySelector("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = ta.value.trim();
    if (!q || busy) return;
    if (q.length > 300) { bubble("err", esc(T.errors.too_long)); return; }
    const history = log.slice(-8).map((m) => ({ role: m.role, text: m.text }));
    const sent = image;
    log.push({ role: "user", text: q, img: sent ? sent.preview : undefined });
    ta.value = ""; grow(); image = null; picBtn.classList.remove("has");
    render();
    const wait = bubble("bot typing", "<span></span><span></span><span></span>");
    logEl.scrollTop = logEl.scrollHeight;
    busy = true; sendBtn.disabled = true; $(".clr").disabled = true; logEl.setAttribute("aria-busy", "true");
    let ok = false;
    const failed = (msg) => {   // Frage (und Bild) zurück ins Eingabefeld, Meldung darunter
      log.pop(); save(); render(); ta.value = q; grow();
      if (sent && !image) { image = sent; picBtn.classList.add("has"); }
      bubble("err", esc(msg)).setAttribute("role", "alert");
    };
    try {
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, history, image: sent ? { media_type: sent.media_type, data: sent.data } : undefined }) });
      const j = await r.json().catch(() => ({}));
      wait.remove();
      if (r.ok && j.answer) {
        log.push({ role: "assistant", text: j.answer });
        if (log.length && log[log.length - 2] && log[log.length - 2].img) log[log.length - 2].img = undefined; // Bild nicht speichern
        save(); render(); ok = true;
        if (typeof j.left === "number") { lastLeft = j.left; count.textContent = T.left(j.left); }
      } else failed(j.limit === "db" ? T.limit(new Date(j.until).toLocaleTimeString(LANG, { hour: "numeric", minute: "2-digit" })) : T.errors[j.error] || T.errors.other);   // limit: chat-api/quota.js
    } catch (err) {
      wait.remove(); failed(T.errors.net);
    } finally {
      busy = false; sendBtn.disabled = false; $(".clr").disabled = false; logEl.removeAttribute("aria-busy");
      if (ok) showLast(); else logEl.scrollTop = logEl.scrollHeight;
    }
  });
})();
