/* Fly High Hub – „Stimmt nicht?“ / „Wrong?“ (23.12.2026). Emders Wunsch: auf jeder Hub-Seite, mit demselben Prüfweg wie beim Bot.
   Unter den Antworten des Discord-Bots steht der Knopf „Wrong?“, die Meldungen kommen in die Liste /client/feedback/. Genau dort landen auch diese:
   anonym an POST /api/client/feedback (functions/api/client/feedback.js), Seite „hub:<Adresse>“, höchstens 5 am Tag je Besucher.

   Wo der Knopf steht. Regel: nichts verdecken und möglichst nur einer je Bildschirm.
     PC     ruhig im Seitenkopf links neben „So geht's“ (hub/pagehead.js ruft place()), auf Übersichten oben rechts (renderArea in hub/shell.js).
            Auf langen Seiten dazu eine Zeile ganz am Ende, weil der Kopf dort weit weg ist.
     Handy  diese Zeile am Ende jeder Seite und ein Eintrag im Menü ☰. Oben füllen Name, „So geht's“ und Suche schon die ganze Breite.
   In der Hülle öffnet alles mit dem Attribut data-wrong das Fenster. Von außen: HFHWrong.open().

   Datenschutz: kein Name, kein Konto (credentials:"omit"), kein Team. Was sonst mitgeht, steht im Fenster unter „Was wird mitgeschickt?“.
   Aussehen: Fenster in hub/shell.css, Knopf und Zeile in hub/theme.css (gelten auch in den Apps). Test: node tools/hub/stimmt-nicht-test.cjs */
(function (root, make) {
  const api = make(root);
  if (typeof module === "object" && module.exports) module.exports = api; else root.HFHWrong = api;
})(typeof window === "undefined" ? globalThis : window, function (root) {
  "use strict";
  const MIN = 5, MAX = 1400, QUOTE = 300, SERVER = 2000;   // SERVER, MIN: Grenzen des Dienstes
  const GONE = 20000;   // so lange gilt eine Markierung noch, die beim Antippen des Menüs verschwunden ist (ms)

  // ---------- Meldung zusammenbauen (ohne Seite, damit node sie testen kann) ----------
  // In der Liste stehen die Gründe immer deutsch, egal in welcher Sprache gemeldet wurde
  const WHY = { number: ["bug", "Zahl oder Ergebnis falsch"], text: ["bug", "Text falsch oder unklar"], broken: ["bug", "Funktioniert nicht"], idea: ["idea", "Idee"] };
  // Tabellenzellen kommen beim Markieren mit Tabulator oder Umbruch. Zwischen Zahlen steht dann „ | “: so bleibt die Zeile lesbar, und der Dienst
  // hält „12 345 678 90“ nicht für eine Telefonnummer. Geschützte Leerzeichen (1 200 000 auf Französisch) bleiben, wie sie sind
  const line = s => String(s || "").replace(/(\d)[^\S\u00a0\u202f]*[\t\r\n]\s*(?=[+-]?\d)/g, "$1 | ").replace(/[^\S\u00a0\u202f]+/g, " ").trim();
  const short = (s, n) => s.length > n ? s.slice(0, n - 1).replace(/[\uD800-\uDBFF]$/, "").trimEnd() + "…" : s;
  // Der Dienst macht E-Mail-Adressen und lange Nummern unkenntlich (Telefon, Konto). Lesbar bleiben ein Datum, Spielstände und Links zu YouTube und
  // Discord, denn sie sind oft der Beleg. Das soll man vor dem Abschicken wissen, darum rechnet das Fenster hier dasselbe wie der Dienst
  // >>> Nummern schwärzen: dieselben Zeilen in functions/api/client/feedback.js und hub/wrong.js (tools/hub/stimmt-nicht-test.cjs vergleicht sie).
  // Ohne „(?<!“, denn daran scheitert ein ganzes Skript in Safari vor 16.4
  const MAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
  const LINK = /(^|[^\w./-])(?:https?:\/\/)?(?:(?:www|m|ptb|canary|cdn|media)\.)?(?:youtube\.com|youtu\.be|discord\.com|discord\.gg|discordapp\.(?:com|net))\/[^\s<>"']*/gi;
  const D2 = "(?:0?[1-9]|[12]\\d|3[01])", DATE = new RegExp(`(^|\\D)(?:20\\d\\d[-/]${D2}[-/]${D2}|${D2}[-/]${D2}[-/]20\\d\\d)(?!\\d)`, "g"), MONTH = /(^|\D)(?:0?[1-9]|1[0-2])[-/]20[23]\d(?!\d)/g, SINCE = /(^|\D)(?:0?[1-9]|1[0-2])\/20[23]\d(?= )/g;
  // Neun Ziffern sind ein Punktestand oder eine Nummer, die jemandem gehört (Telefon, Konto, Spieler). Lesbar bleiben sie nur, wenn das nächste Wort
  // in derselben Zeile sagt, dass es Punkte sind. Ein Wort aus dem Spiel („924000000 mit SP Bokuto“) zählt nur, wenn es gleich daneben steht
  const SCORE = /score|punkt|point|punto|ponto|\bpts\b|\bpkt\b|r[eé][ck]ord|ergebnis|r[eé]sult|schaden|damage/gi, GAME = /\b(?:cc|sp|ur|ssr|peak|sim)\b|team|contest/gi;
  const OWN = /konto|account|\bacc\b|cuenta|compte|conta\b|\bu?id\b|phone|telefon|t[eé]l[eé]fono|\bt[eé]l\b|handy|mobil|m[oó]vil|celular|whats ?app|nummer|number|n[uú]mero|num[eé]ro|user|spieler|player|jugador|joueur|jogador|\bruf|anruf|\bcall\b|ll[aá]ma|appelle/gi;
  const dist = (re, a, z) => { let d = 99; a.replace(re, (m, i) => { d = a.length - i - m.length; }); z.replace(re, (m, i) => { d = Math.min(d, i); }); return d; };
  const points = (a, z) => { const g = dist(GAME, a, z); return Math.min(dist(SCORE, a, z), g > 12 ? 99 : g) < dist(OWN, a, z); };
  // Spielstände wie „3-1 25-20 27-25 12-10“: bis 30 Punkte, darüber geht es nur noch mit höchstens zwei Punkten Abstand weiter
  const isSet = x => { const [a, b] = x.split("-").map(Number), hi = Math.max(a, b); return !/^0\d|-0\d/.test(x) && hi <= 50 && (hi <= 30 || Math.abs(a - b) <= 2); };
  const digits = (m, at, all) => {
    if (/^\d{9}$/.test(m)) return points(all.slice(Math.max(0, at - 40), at).split("\n").pop(), all.slice(at + 9, at + 33).split("\n")[0]) ? m : "[number]";
    if (/^\d\d?-\d\d?(?: +\d\d?-\d\d?)+$/.test(m) && m.split(/ +/).every(isSet)) return m;
    // Datum, höchstens noch mit Uhrzeit. Nach Monat und Jahr darf nur mit Schrägstrich und Abstand noch etwas stehen („seit 12/2026 25 Züge“), denn „02-2012-3456“ ist eine Telefonnummer
    const left = t => t.replace(/\D/g, "").length, rest = m.replace(DATE, "$1 "), since = rest.replace(SINCE, "$1 ");
    return (rest !== m && left(rest) < 5) || !left(rest.replace(MONTH, "$1 ")) || (since !== rest && left(since) < 4) ? m : "[number]";
  };
  const scrub = s => {
    s = String(s || "").replace(MAIL, "[email]"); let out = "", at = 0;
    const part = t => t.replace(/\+?\d[\d \-/]{8,}\d|\b\d{9}\b/g, digits);
    s.replace(LINK, (m, a, i) => { out += part(s.slice(at, i + a.length)) + m.slice(a.length); at = i + m.length; });
    return out + part(s.slice(at));
  };
  // <<<
  const blacked = s => (s = String(s || ""), s.search(MAIL) >= 0 ? "mail" : scrub(s) !== s ? "number" : "");
  const enough = s => String(s || "").replace(/\s/g, "").length >= MIN;
  function payload(r) {
    const [kind, why] = WHY[r.reason] || ["other", ""], addr = "hub:" + r.addr, q = short(line(r.quote), QUOTE);
    const text = [why, short(String(r.text || "").trim(), MAX)].filter(Boolean).join("\n") + (q ? `\n\nMarkiert: „${q}“` : "")
      + `\n\nSeite: ${short(line(r.name), 80) || r.addr}${addr.length > 40 ? ` (${short(r.addr, 120)})` : ""} · Bildschirm ${r.screen}`;
    return { kind, text: text.slice(0, SERVER), page: addr.slice(0, 40), version: String(r.ver || "").slice(0, 30), lang: r.lang };
  }

  // Was der Dienst an dieser Meldung schwärzt: gerechnet am fertigen Text, so wie er ankommt. Die Zeile mit der Seite kann niemand ändern, sie zählt nicht
  const warns = r => blacked(payload(Object.assign({}, r, { name: "", addr: "", screen: "" })).text);

  // ---------- Texte ----------
  // why = die vier Gründe, ask = Frage über dem Feld, ph = Beispiel im Feld, ok = Satz nach dem Senden; je [Zahl/Text, geht nicht, Idee]
  const TX = {
    de: {
      btn: "Stimmt nicht?", tip: "Stimmt auf dieser Seite etwas nicht? Sag es uns", end: "Fehler auf dieser Seite gefunden?", side: "Stimmt nicht? Sag es uns",
      page: "Seite", what: "Was stimmt nicht?", why: ["Zahl oder Ergebnis falsch", "Text falsch oder unklar", "Funktioniert nicht", "Idee"],
      ask: ["Was wäre richtig? Woher weißt du es?", "Was hast du angetippt? Was ist passiert?", "Was ist deine Idee?"],
      ph: ["Beispiel: Der Skill gibt 12 %, nicht 10 %. Das steht so im Spiel.", "Beispiel: Ich tippe auf „Simulieren“ und nichts passiert.", "Beispiel: Zeigt hier auch mein nächstes Banner."],
      hint: "Ein Link zu einem Screenshot oder Video hilft. Bitte keine persönlichen Daten.", cut: "Lange Nummern werden geschwärzt. Lesbar bleiben Links zu YouTube und Discord und Punkte wie 924.000.000.",
      min: "Bitte schreib mindestens 5 Zeichen, damit wir es prüfen können.", left: n => `Noch ${n} Zeichen`, quote: "Von dir markiert", unquote: "Zitat entfernen",
      more: "Was wird mitgeschickt?", rows: ["Seite", "Sprache", "Stand", "Bildschirm"], none: "Kein Name, kein Konto, kein Team.",
      send: "Abschicken", busy: "Wird gesendet …", thx: "Danke!", ok: ["Wir prüfen es an Spieltabelle oder Match, genau wie beim Bot.", "Wir probieren es selbst aus und reparieren es.", "Wir lesen jede Idee."], done: "Fertig",
      limit: ["Für heute ist Schluss", "Am Tag gehen 5 Meldungen. Kopiere deinen Text und schreib uns im Discord, oder schick ihn morgen."],
      maybe: ["Abgeschickt", "Das hier ist die zweite Adresse vom Hub. Sie sieht nicht, ob deine Meldung angekommen ist. Sicher geht es auf fly-high-hub.pages.dev."],
      fail: ["Nicht gesendet", "Der Hub antwortet gerade nicht. Dein Text ist noch da."], off: ["Nicht gesendet", "Du bist offline. Dein Text ist noch da."],
      again: "Nochmal versuchen", copy: "Text kopieren", copied: "Kopiert ✓", dc: "Discord öffnen", close: "Schließen"
    },
    en: {
      btn: "Wrong?", tip: "Something wrong on this page? Tell us", end: "Found a mistake on this page?", side: "Wrong? Tell us",
      page: "Page", what: "What is wrong?", why: ["Number or result wrong", "Text wrong or unclear", "Does not work", "Idea"],
      ask: ["What would be right? How do you know?", "What did you tap? What happened?", "What is your idea?"],
      ph: ["Example: The skill gives 12 %, not 10 %. The game says so.", "Example: I tap “Simulate” and nothing happens.", "Example: Show my next banner here too."],
      hint: "A link to a screenshot or video helps. Please no personal data.", cut: "Long numbers get blacked out. Links to YouTube and Discord and points like 924,000,000 stay readable.",
      min: "Please write at least 5 characters so we can check it.", left: n => `${n} characters left`, quote: "You marked this", unquote: "Remove quote",
      more: "What is sent along?", rows: ["Page", "Language", "Version", "Screen"], none: "No name, no account, no team.",
      send: "Send", busy: "Sending …", thx: "Thank you!", ok: ["We check it against the game table or a match, just like with the bot.", "We try it ourselves and fix it.", "We read every idea."], done: "Done",
      limit: ["That is all for today", "You can send 5 reports a day. Copy your text and post it on Discord, or send it tomorrow."],
      maybe: ["Sent", "This is the second address of the Hub. It cannot see whether your report arrived. To be sure, use fly-high-hub.pages.dev."],
      fail: ["Not sent", "The Hub does not answer right now. Your text is still here."], off: ["Not sent", "You are offline. Your text is still here."],
      again: "Try again", copy: "Copy text", copied: "Copied ✓", dc: "Open Discord", close: "Close"
    },
    es: {
      btn: "¿Algo mal?", tip: "¿Hay algo mal en esta página? Cuéntanoslo", end: "¿Has visto un error en esta página?", side: "¿Algo mal? Cuéntanoslo",
      page: "Página", what: "¿Qué está mal?", why: ["Número o resultado incorrecto", "Texto incorrecto o poco claro", "No funciona", "Idea"],
      ask: ["¿Qué sería lo correcto? ¿Cómo lo sabes?", "¿Qué tocaste? ¿Qué pasó?", "¿Cuál es tu idea?"],
      ph: ["Ejemplo: La habilidad da 12 %, no 10 %. Lo pone en el juego.", "Ejemplo: Toco «Simular» y no pasa nada.", "Ejemplo: Mostrad aquí también mi próximo banner."],
      hint: "Un enlace a una captura o a un vídeo ayuda. Por favor, sin datos personales.", cut: "Los números largos se tapan. Se pueden leer los enlaces de YouTube y Discord y puntos como 924.000.000.",
      min: "Escribe al menos 5 caracteres para que podamos comprobarlo.", left: n => `Quedan ${n} caracteres`, quote: "Has marcado esto", unquote: "Quitar la cita",
      more: "¿Qué se envía además?", rows: ["Página", "Idioma", "Versión", "Pantalla"], none: "Sin nombre, sin cuenta, sin equipo.",
      send: "Enviar", busy: "Enviando …", thx: "¡Gracias!", ok: ["Lo comprobamos con la tabla del juego o con un partido, igual que con el bot.", "Lo probamos nosotros y lo arreglamos.", "Leemos todas las ideas."], done: "Listo",
      limit: ["Por hoy es todo", "Se pueden enviar 5 avisos al día. Copia tu texto y escríbenos en Discord, o envíalo mañana."],
      maybe: ["Enviado", "Esta es la segunda dirección del Hub. No puede ver si tu aviso ha llegado. Para estar seguro, usa fly-high-hub.pages.dev."],
      fail: ["No se ha enviado", "El Hub no responde ahora mismo. Tu texto sigue aquí."], off: ["No se ha enviado", "No tienes conexión. Tu texto sigue aquí."],
      again: "Intentar de nuevo", copy: "Copiar texto", copied: "Copiado ✓", dc: "Abrir Discord", close: "Cerrar"
    },
    fr: {
      btn: "Une erreur ?", tip: "Une erreur sur cette page ? Dis-le-nous", end: "Tu as vu une erreur sur cette page ?", side: "Une erreur ? Dis-le-nous",
      page: "Page", what: "Qu'est-ce qui ne va pas ?", why: ["Chiffre ou résultat faux", "Texte faux ou pas clair", "Ça ne marche pas", "Idée"],
      ask: ["Qu'est-ce qui serait juste ? Comment le sais-tu ?", "Sur quoi as-tu appuyé ? Que s'est-il passé ?", "Quelle est ton idée ?"],
      ph: ["Exemple : la compétence donne 12 %, pas 10 %. C'est écrit dans le jeu.", "Exemple : j'appuie sur « Simuler » et rien ne se passe.", "Exemple : montrer aussi ma prochaine bannière ici."],
      hint: "Un lien vers une capture ou une vidéo aide. Pas de données personnelles, s'il te plaît.", cut: "Les longs numéros sont masqués. Les liens YouTube et Discord et des points comme 924.000.000 restent lisibles.",
      min: "Écris au moins 5 caractères pour que nous puissions vérifier.", left: n => `Encore ${n} caractères`, quote: "Tu as sélectionné", unquote: "Retirer la citation",
      more: "Qu'est-ce qui est envoyé avec ?", rows: ["Page", "Langue", "Version", "Écran"], none: "Pas de nom, pas de compte, pas d'équipe.",
      send: "Envoyer", busy: "Envoi …", thx: "Merci !", ok: ["Nous vérifions avec la table du jeu ou un match, comme pour le bot.", "Nous essayons nous-mêmes et nous réparons.", "Nous lisons chaque idée."], done: "Terminé",
      limit: ["C'est tout pour aujourd'hui", "Tu peux envoyer 5 messages par jour. Copie ton texte et écris-nous sur Discord, ou envoie-le demain."],
      maybe: ["Envoyé", "Ceci est la deuxième adresse du Hub. Elle ne voit pas si ton message est arrivé. Pour en être sûr, utilise fly-high-hub.pages.dev."],
      fail: ["Pas envoyé", "Le Hub ne répond pas pour le moment. Ton texte est toujours là."], off: ["Pas envoyé", "Tu es hors ligne. Ton texte est toujours là."],
      again: "Réessayer", copy: "Copier le texte", copied: "Copié ✓", dc: "Ouvrir Discord", close: "Fermer"
    },
    pt: {
      btn: "Algo errado?", tip: "Algo errado nesta página? Conte para nós", end: "Achou um erro nesta página?", side: "Algo errado? Conte para nós",
      page: "Página", what: "O que está errado?", why: ["Número ou resultado errado", "Texto errado ou confuso", "Não funciona", "Ideia"],
      ask: ["O que seria o certo? Como você sabe?", "Onde você tocou? O que aconteceu?", "Qual é a sua ideia?"],
      ph: ["Exemplo: a habilidade dá 12 %, não 10 %. Está escrito no jogo.", "Exemplo: toco em “Simular” e nada acontece.", "Exemplo: mostrar aqui também o meu próximo banner."],
      hint: "Um link para uma captura ou um vídeo ajuda. Por favor, sem dados pessoais.", cut: "Números longos são cobertos. Links do YouTube e do Discord e pontos como 924.000.000 continuam legíveis.",
      min: "Escreva pelo menos 5 caracteres para podermos conferir.", left: n => `Restam ${n} caracteres`, quote: "Você marcou isto", unquote: "Tirar a citação",
      more: "O que é enviado junto?", rows: ["Página", "Idioma", "Versão", "Tela"], none: "Sem nome, sem conta, sem time.",
      send: "Enviar", busy: "Enviando …", thx: "Obrigado!", ok: ["Vamos conferir na tabela do jogo ou em uma partida, como no bot.", "Vamos testar e consertar.", "Lemos todas as ideias."], done: "Pronto",
      limit: ["Por hoje é só", "Dá para enviar 5 avisos por dia. Copie seu texto e escreva no Discord, ou envie amanhã."],
      maybe: ["Enviado", "Este é o segundo endereço do Hub. Ele não vê se o seu aviso chegou. Para ter certeza, use fly-high-hub.pages.dev."],
      fail: ["Não foi enviado", "O Hub não está respondendo agora. Seu texto continua aqui."], off: ["Não foi enviado", "Você está sem conexão. Seu texto continua aqui."],
      again: "Tentar de novo", copy: "Copiar texto", copied: "Copiado ✓", dc: "Abrir o Discord", close: "Fechar"
    }
  };
  const NAME = { de: "Deutsch", en: "English", es: "Español", fr: "Français", pt: "Português" };
  const core = { payload, blacked, warns, enough, TX, WHY, MAX };
  if (typeof document === "undefined") return core;

  // ---------- Knopf und Zeile ----------
  const lang = () => { const l = root.hfhHubLang ? root.hfhHubLang() : "en"; return TX[l] ? l : "en"; };
  const T = () => TX[lang()], esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4.5h12.5l-2.8 4.2 2.8 4.3H6"/></svg>';
  const button = (cls, text) => `<button type="button" class="${cls}" data-wrong title="${esc(T().tip)}">${FLAG}<span>${esc(text)}</span></button>`;
  // Für die Hülle (hub/shell.js): "side" = Eintrag im Menü ☰, "head" = oben rechts auf einer Übersicht, "end" = Zeile am Ende
  const html = where => where === "side" ? button("ibtn wrongOpen", T().side) : where === "head" ? button("hub-wrong", T().btn)
    : `<div class="hub-end"><span>${esc(T().end)}</span>${button("hub-wrong", T().btn)}</div>`;
  document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-wrong]"); if (b) open(b); });

  // Für die Apps im Rahmen: hub/pagehead.js ruft das bei jedem Durchgang auf. Rückgabe: steht im Kopf gerade ein Knopf?
  const put = (el, text, tip) => { const s = el.lastElementChild; if (s.textContent !== text) s.textContent = text; if (el.title !== tip) el.title = tip; };
  function make(doc) {
    const b = doc.createElement("button"); b.type = "button"; b.className = "hub-wrong"; b.innerHTML = FLAG + "<span></span>";
    b.addEventListener("pointerdown", () => remember(doc));   // der Tipp hebt die Markierung auf: vorher merken
    b.addEventListener("click", () => open(b)); return b;
  }
  function place(doc, box, id) {
    const t = T(), home = id === "wiki/home";   // Startseite: oben gehört der Platz der Suche und der ersten Frage
    if (box) {
      let b = box.querySelector(".hub-wrong"); if (!b) box.prepend(b = make(doc));
      put(b, t.btn, t.tip); if (b.hidden !== home) b.hidden = home;
    }
    const col = doc.querySelector(".mainc"); if (!col) return !home;
    let end = col.querySelector(":scope > .hub-end");
    if (!end) { end = doc.createElement("div"); end.className = "hub-end"; end.setAttribute("data-noi18n", ""); end.innerHTML = "<span></span>"; end.append(make(doc)); }
    if (col.lastElementChild !== end) col.append(end);
    if (end.firstElementChild.textContent !== t.end) end.firstElementChild.textContent = t.end;
    put(end.lastElementChild, t.btn, t.tip);
    const s = doc.scrollingElement || doc.documentElement, far = s.scrollHeight - end.offsetHeight > s.clientHeight * 1.6;   // lange Seite: der Kopf ist weit weg
    if (end.classList.contains("far") !== far) end.classList.toggle("far", far);
    return !home;
  }

  // ---------- Markierter Text als Zitat ----------
  let mark = null;
  function marked(doc) {
    try { const a = doc.activeElement; return a && /^(INPUT|TEXTAREA)$/.test(a.tagName) ? "" : line(doc.getSelection()); } catch (e) { return ""; }   // nichts aus Eingabefeldern
  }
  function remember(doc) { const s = marked(doc); if (s.length > 2) mark = { s, doc, t: Date.now() }; }
  const shown = () => { const f = document.querySelector("main iframe.on"); try { return f && f.contentDocument || document; } catch (e) { return document; } };
  document.addEventListener("pointerdown", e => { if (!dlg || !dlg.contains(e.target)) remember(shown()); }, true);   // z. B. Handy: Text markieren, dann ☰
  function quoted() {
    const doc = shown(), s = marked(doc); if (s.length > 2) return s;
    return mark && mark.doc === doc && Date.now() - mark.t < GONE ? mark.s : "";
  }

  // ---------- Entwurf: bleibt je Seite stehen, bis er gesendet ist oder der Tab zu ist ----------
  const KEY = "hfh-wrong:";
  function draft(addr, v) {
    try {
      if (v === undefined) return JSON.parse(sessionStorage.getItem(KEY + addr)) || {};
      if (v && (v.t || v.r || v.q)) sessionStorage.setItem(KEY + addr, JSON.stringify(v)); else sessionStorage.removeItem(KEY + addr);
    } catch (e) {}
    return {};
  }
  const save = () => draft(S.addr, { r: S.reason, t: S.text, q: S.quote });

  // Stand: beim Simulator seine Version, sonst das Datum der Daten, mit denen die Seite rechnet
  function version(at) {
    if (at.ver) return at.ver.replace(/^Vers\S*\s/, "").replace("Peak Challenge Simulator", "Peak");
    try {
      const w = document.querySelector("main iframe.on").contentWindow, d = { pot: /peak/.test(at.addr) ? w.PEAK_POT : w.POTP, reso: w.RESO, me: w.HFHME }[at.app] || w.HFH_REL;
      return [d.ver, d.date || d.made].filter(Boolean).join(" · ");
    } catch (e) { return ""; }
  }

  // ---------- Fenster ----------
  let dlg = null, S = null, back = null;
  const gone = () => S.state === "ok" || S.state === "maybe";   // abgeschickt; maybe = die Antwort war nicht lesbar
  const $ = s => dlg.querySelector(s), kind = () => S.reason === "broken" ? 1 : S.reason === "idea" ? 2 : 0;   // welcher der drei Texte passt
  const ICONS = { number: "🔢", text: "📝", broken: "🔧", idea: "💡" };
  const byKey = el => { try { return el.matches(":focus-visible"); } catch (e) { return false; } };   // Knopf mit der Tastatur gedrückt?
  function open(opener) {
    const H = root.HFHShell; if (!H || !H.where || dlg && dlg.open) return;
    const at = H.where(), d = draft(at.addr);
    S = { addr: at.addr, name: at.name || at.addr, ver: version(at), screen: `${innerWidth}×${innerHeight}`, lang: lang(), reason: WHY[d.r] ? d.r : "", text: d.t || "", quote: short(quoted() || d.q || "", QUOTE), state: "", key: byKey(opener) };
    mark = null; back = opener && opener.focus ? opener : null;
    if (document.body.classList.contains("drawer")) { document.getElementById("shade").click(); back = document.getElementById("menuBtn"); }   // aus dem Menü ☰: das geht zu
    if (!dlg) build();
    draw(); show();
  }
  function build() {
    dlg = document.createElement("dialog"); dlg.id = "wrong"; dlg.className = "hwin"; dlg.setAttribute("aria-labelledby", "wrongT"); document.body.append(dlg);
    let down = false;   // Klick daneben schließt, der Text bleibt als Entwurf. Nicht, wenn man nur beim Markieren nach draußen rutscht
    dlg.addEventListener("pointerdown", e => { down = e.target === dlg; });
    dlg.addEventListener("click", e => {
      if (e.target === dlg) { if (down) shut(); return; }
      const b = e.target.closest("button[data-do]"); if (!b) return;
      if (b.dataset.do === "close") shut(); else if (b.dataset.do === "copy") copy(b); else if (b.dataset.do === "unquote") { S.quote = ""; save(); $(".wq").remove(); sync(); $("textarea").focus(); }
    });
    dlg.addEventListener("submit", e => { e.preventDefault(); S.state === "limit" ? copy($(".h-btn.main")) : send(); });
    dlg.addEventListener("input", e => {
      if (e.target.name === "why") { S.reason = e.target.value; sync(); } else if (e.target.tagName === "TEXTAREA") { S.text = e.target.value; if (enough(S.text)) S.min = false; sync(); }
      save();
    });
    dlg.addEventListener("keydown", e => {
      dlg.classList.remove("calm");
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && $("form")) { e.preventDefault(); $("form").requestSubmit(); }
      if (e.key === "Escape" && !dlg.showModal) shut();
    });
    dlg.addEventListener("close", closed);
    dlg.addEventListener("toggle", e => { if (e.target.open && e.target.className === "wd") e.target.scrollIntoView({ block: "end" }); }, true);   // Aufgeklapptes ganz zeigen
    // Bildschirmtastatur: das Fenster bleibt darüber, der Knopf zum Abschicken bleibt sichtbar
    const vv = root.visualViewport;
    if (vv) ["resize", "scroll"].forEach(k => vv.addEventListener(k, () => { if (dlg.open && vv.scale < 1.05) dlg.style.setProperty("--kb", Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + "px"); }));
    addEventListener("hashchange", () => { const H = root.HFHShell; if (dlg.open && H && H.where().addr !== S.addr) shut(); });
  }
  function show() {
    dlg.style.removeProperty("--kb"); dlg.classList.toggle("calm", !S.key);   // mit Maus oder Finger geöffnet: kein Rahmen um die erste Kachel, sie sähe schon gewählt aus
    if (dlg.showModal) dlg.showModal(); else { dlg.setAttribute("open", ""); dlg.classList.add("old"); }   // sehr alte Browser: ohne Sperre dahinter
    const first = gone() ? $("[data-do=close].main") : $("input[name=why]:checked") || $("input[name=why]"); if (first) first.focus({ preventScroll: true });
  }
  function shut() { if (dlg.close) dlg.close(); else { dlg.removeAttribute("open"); closed(); } }
  function closed() { if (back && back.isConnected) try { back.focus({ preventScroll: true }); } catch (e) {} }

  const discord = () => { const a = document.getElementById("dcBtn"); return a ? a.href : "https://discord.gg/bn7TNdfJxw"; };
  function draw() {
    const t = T(), x = `<button type="button" class="ibtn wx" data-do="close" aria-label="${esc(t.close)}" title="${esc(t.close)}">✕</button>`;
    if (gone()) {
      const sure = S.state === "ok";
      dlg.innerHTML = `<div class="wf"><header>${x}</header><div class="wb wok" role="status"><i aria-hidden="true">${sure ? "✅" : "📨"}</i><h2 id="wrongT">${esc(sure ? t.thx : t.maybe[0])}</h2><p>${esc(sure ? t.ok[kind()] : t.maybe[1])}</p></div>
        <footer><div class="wn">${sure ? "" : `<button type="button" class="h-btn" data-do="copy">${esc(t.copy)}</button>`}<button type="button" class="h-btn main l" data-do="close">${esc(t.done)}</button></div></footer></div>`;
      return;
    }
    const row = (k, v, more) => v ? `<dt>${esc(t.rows[k])}</dt><dd>${esc(v)}${more ? ` <small>${esc(more)}</small>` : ""}</dd>` : "";
    dlg.innerHTML = `<form class="wf" novalidate><header><h2 id="wrongT"><i aria-hidden="true">🚩</i> ${esc(t.btn)}</h2>${x}</header>
      <div class="wb"><p class="wp">${esc(t.page)}: <b>${esc(S.name)}</b></p>
        <fieldset class="wy"><legend>${esc(t.what)}</legend>${Object.keys(WHY).map((k, i) => `<label><input type="radio" name="why" value="${k}"${S.reason === k ? " checked" : ""}><i aria-hidden="true">${ICONS[k]}</i><span>${esc(t.why[i])}</span></label>`).join("")}</fieldset>
        ${S.quote ? `<div class="wq"><b>${esc(t.quote)}</b><q>${esc(S.quote)}</q><button type="button" class="ibtn" data-do="unquote" aria-label="${esc(t.unquote)}" title="${esc(t.unquote)}">✕</button></div>` : ""}
        <label class="wa" for="wrongX"></label><textarea id="wrongX" class="h-in" rows="4" maxlength="${MAX}" required aria-describedby="wrongH">${esc(S.text)}</textarea>
        <p class="wh" id="wrongH" aria-live="polite"></p>
        <details class="wd"><summary>${esc(t.more)}</summary><dl>${row(0, S.name, S.addr)}${row(1, NAME[S.lang])}${row(2, S.ver)}${row(3, S.screen)}</dl><p>${esc(t.none)}</p></details></div>
      <footer><div class="wm" role="alert" hidden><b></b><span></span></div><div class="wn"><button type="button" class="h-btn" data-do="copy">${esc(t.copy)}</button><a class="h-btn" href="${esc(discord())}" target="_blank" rel="noopener">${esc(t.dc)}</a><button type="submit" class="h-btn main l"></button></div></footer></form>`;
    sync();
  }
  // Alles, was sich beim Tippen und Senden ändert, ohne das Feld neu zu zeichnen (Cursor und Tastatur bleiben)
  function sync() {
    const t = T(), f = $("textarea"); if (!f) return;
    const busy = S.state === "busy", msg = { limit: t.limit, fail: t.fail, off: t.off }[S.state], n = MAX - S.text.length;
    $(".wa").textContent = t.ask[kind()]; f.placeholder = t.ph[kind()]; f.readOnly = busy; f.setAttribute("aria-invalid", String(!!S.min));
    dlg.querySelectorAll(".wy label").forEach(l => { const i = l.firstElementChild; l.classList.toggle("on", i.value === S.reason); i.disabled = busy; });
    const h = $(".wh"), cut = S.min ? "" : warns(S), text = S.min ? t.min : cut === "number" ? t.cut : !cut && n < 200 ? t.left(n) : t.hint;   // bei einer E-Mail gilt der Satz „keine persönlichen Daten“
    h.classList.toggle("bad", !!S.min); h.classList.toggle("warn", !!cut); if (h.textContent !== text) h.textContent = text;
    const m = $(".wm"); m.hidden = !msg; if (msg) { m.firstElementChild.textContent = msg[0]; m.lastElementChild.textContent = msg[1]; }
    $(".wn").classList.toggle("more", !!msg); $(".wn .h-btn[data-do=copy]").hidden = !msg || S.state === "limit"; $(".wn a").hidden = !msg;
    const b = $(".h-btn.main"); b.textContent = busy ? t.busy : S.state === "limit" ? t.copy : msg ? t.again : t.send; busy ? b.setAttribute("aria-busy", "true") : b.removeAttribute("aria-busy");
  }

  // ---------- Senden ----------
  async function post(body) {
    // Die zweite Adresse (workers.dev) hat keine Dienste: wie in hub/stats.js an die Hauptadresse. Ohne content-type ist das eine einfache Anfrage,
    // der Browser fragt also nicht vorher nach. Lesen darf die Antwort nur die feste zweite Adresse. Eine Vorschau darf es nicht, dann noch einmal
    // ohne Antwort (der Dienst nimmt denselben Text nur einmal) und „maybe“ statt „Danke“: der Entwurf bleibt
    const far = /\.workers\.dev$/.test(location.hostname), stop = new AbortController(), wait = setTimeout(() => stop.abort(), 15000);
    const ask = more => fetch((far ? "https://fly-high-hub.pages.dev" : "") + "/api/client/feedback", Object.assign({ method: "POST", credentials: "omit", cache: "no-store", signal: stop.signal, body: JSON.stringify(body) }, more));
    try {
      const r = await (far ? ask().catch(() => ask({ mode: "no-cors" })) : ask({ headers: { "content-type": "application/json" } }));
      if (r.type === "opaque") return "maybe";
      if (r.status === 429) return "limit";
      const j = r.ok ? await r.json().catch(() => null) : null; return j && j.ok ? "ok" : "fail";
    } catch (e) { return navigator.onLine === false ? "off" : "fail"; } finally { clearTimeout(wait); }
  }
  async function send() {
    const me = S; if (me.state === "busy") return;
    if (!enough(me.text)) { me.min = true; sync(); $("textarea").focus(); return; }
    me.state = "busy"; sync();
    me.state = await post(payload(me));
    if (me.state === "ok") draft(me.addr, null);   // sonst bleibt der Entwurf stehen
    if (S !== me) return;   // inzwischen auf einer anderen Seite neu geöffnet
    if (gone()) draw(); else sync();
    if (dlg.open) { if (gone()) $(".h-btn.main").focus(); } else if (me.state !== "ok") { draw(); show(); }   // schon geschlossen, aber nicht angekommen: wieder zeigen
  }
  // Kopie fürs Discord: in der Sprache des Nutzers und mit Link auf die Seite
  async function copy(b) {
    const t = T(), why = t.why[Object.keys(WHY).indexOf(S.reason)], text = [`${t.btn} ${S.name} – https://fly-high-hub.pages.dev/#${S.addr}`, why, S.text.trim(), S.quote && `> ${S.quote}`].filter(Boolean).join("\n");
    let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {}
    if (!ok) { const a = document.createElement("textarea"); a.value = text; a.style.cssText = "position:fixed;opacity:0"; dlg.append(a); a.select(); try { ok = document.execCommand("copy"); } catch (e) {} a.remove(); }
    if (!ok) return; b.textContent = t.copied; b.focus(); setTimeout(() => { if (b.isConnected) b.textContent = t.copy; }, 2500);
  }

  return Object.assign(core, { open, html, place });
});
