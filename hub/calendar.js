/* Fly High Hub – „In meinen Kalender“ (23.12.2026): Start und letzter Tag von Bannern und großen Events als Abo im eigenen Kalender. Einmal
   eintragen, danach holt sich der Kalender Neues selbst. Die Dateien /calendar/global.ics und /calendar/jp.ics baut tools/kalender/build.cjs.

   Zwei Fragen (Server, Kalender) und ein Hauptknopf, der zum Gerät passt. Er sagt nur zu, was dort wirklich geht:
     Google, Outlook   Neue Kalender nehmen beide nur im Browser am PC an, nicht in der Handy-App (so steht es in der Google-Hilfe). Am Handy gibt es
                       darum den Link für den PC: er öffnet dort dieses Fenster. Danach ist der Kalender auch am Handy da.
     Apple             webcal:// öffnet die Kalender-App auf iPhone, iPad und Mac. Auf anderen Geräten gibt es auch hier den Link.
     Andere App        die Adresse der Datei zum Einfügen.

   Geöffnet wird es von: Seite Banner und Seite Events (calRow in wiki/lib/wiki.js), Kachel auf der Übersicht „Events“ (renderArea in hub/shell.js),
   Suche, und von der Adresse #calendar oder #calendar/jp (kurz zum Abtippen und Teilen: /calendar/, calendar/index.html). Von außen: HFHCal.open("gl" | "jp").
   Aussehen: .hwin in hub/shell.css. Test: node tools/kalender/fenster-test.cjs */
(function (root, make) {
  const api = make(root);
  if (typeof module === "object" && module.exports) module.exports = api; else root.HFHCal = api;
})(typeof window === "undefined" ? globalThis : window, function (root) {
  "use strict";
  // Immer die Hauptadresse: ein Abo läuft jahrelang, auch wenn es jemand auf der zweiten Adresse (workers.dev) oder in einer Vorschau anlegt
  const HOST = "fly-high-hub.pages.dev", FILE = { gl: "global.ics", jp: "jp.ics" }, NAME = { gl: "Fly High Hub Global", jp: "Fly High Hub Japan" };
  const enc = encodeURIComponent;
  function links(reg) {
    const at = `${HOST}/calendar/${FILE[reg]}`;
    return { g: `https://calendar.google.com/calendar/r?cid=${enc("webcal://" + at)}`, a: "webcal://" + at,
      o: `https://outlook.live.com/calendar/0/addfromweb?url=${enc("https://" + at)}&name=${enc(NAME[reg])}`, x: "https://" + at, hub: `https://${HOST}/calendar/${reg === "jp" ? "#jp" : ""}` };
  }

  // ---------- Texte ----------
  const TX = {
    de: {
      btn: "In meinen Kalender", sub: "Start und letzter Tag von Bannern und Events in deinem Kalender.",
      lead: "Start und letzter Tag von Bannern und großen Events stehen dann in deinem eigenen Kalender. Er aktualisiert sich von selbst.",
      reg: "Auf welchem Server spielst du?", which: "Welchen Kalender nutzt du?", other: "Andere App", cal: { g: "Google Kalender", a: "Apple Kalender", o: "Outlook" }, open: n => `${n} öffnen`,
      add: "Google fragt einmal nach: „Hinzufügen“ wählen. Danach ist der Kalender auch auf deinem Handy.", ok: n => `${n} fragt einmal nach. Bestätigen, fertig.`,
      pc: n => `Am Handy oder Tablet nimmt ${n} keine neuen Kalender an. Öffne diesen Link einmal am PC. Danach ist der Kalender auch dort.`, apple: "Öffne diesen Link auf deinem iPhone, iPad oder Mac.",
      paste: "Füge diese Adresse in deiner App ein, dort wo „Per URL“ oder „Abonnieren“ steht.", link: "Link kopieren", send: "Link schicken", addr: "Adresse kopieren", copied: "Kopiert ✓",
      info: "Gut zu wissen", tips: n => ["Die Einträge sind auf Englisch, die Uhrzeiten in deiner Zeitzone.", "Eine Änderung braucht bis zu einem Tag, bis sie bei dir steht.",
        `Am Handy nicht zu sehen? Schalte „${n}“ in den Einstellungen der Google-Kalender-App ein.`, "Willst du ihn nicht mehr? Lösche nur diesen einen Kalender in deiner App. Deine eigenen Termine bleiben."], close: "Schließen"
    },
    en: {
      btn: "Add to my calendar", sub: "First and last day of banners and events in your own calendar.",
      lead: "The first and last day of banners and big events show up in your own calendar. It updates by itself.",
      reg: "Which server do you play on?", which: "Which calendar do you use?", other: "Other app", cal: { g: "Google Calendar", a: "Apple Calendar", o: "Outlook" }, open: n => `Open ${n}`,
      add: "Google asks once: choose “Add”. After that the calendar is on your phone too.", ok: n => `${n} asks once. Confirm it and you are done.`,
      pc: n => `On a phone or tablet, ${n} does not take new calendars. Open this link once on a computer. After that the calendar shows up here too.`, apple: "Open this link on your iPhone, iPad or Mac.",
      paste: "Paste this address into your app, where it says “From URL” or “Subscribe”.", link: "Copy link", send: "Send link", addr: "Copy address", copied: "Copied ✓",
      info: "Good to know", tips: n => ["The entries are in English, the times in your time zone.", "A change can take up to a day to show up.",
        `Not on your phone? Turn on “${n}” in the settings of the Google Calendar app.`, "No longer want it? Delete only this calendar in your app. Your own dates stay."], close: "Close"
    },
    es: {
      btn: "Añadir a mi calendario", sub: "Primer y último día de banners y eventos en tu propio calendario.",
      lead: "El primer y el último día de los banners y grandes eventos aparecen en tu propio calendario. Se actualiza solo.",
      reg: "¿En qué servidor juegas?", which: "¿Qué calendario usas?", other: "Otra app", cal: { g: "Google Calendar", a: "Calendario de Apple", o: "Outlook" }, open: n => `Abrir ${n}`,
      add: "Google pregunta una vez: elige «Añadir». Después el calendario también está en tu móvil.", ok: n => `${n} pregunta una vez. Confírmalo y listo.`,
      pc: n => `En el móvil o la tableta, ${n} no acepta calendarios nuevos. Abre este enlace una vez en un ordenador. Después el calendario también aparece aquí.`, apple: "Abre este enlace en tu iPhone, iPad o Mac.",
      paste: "Pega esta dirección en tu app, donde pone «Desde URL» o «Suscribirse».", link: "Copiar enlace", send: "Enviar enlace", addr: "Copiar dirección", copied: "Copiado ✓",
      info: "Conviene saber", tips: n => ["Las entradas están en inglés y las horas en tu zona horaria.", "Un cambio puede tardar hasta un día en aparecer.",
        `¿No lo ves en el móvil? Activa «${n}» en los ajustes de la app Google Calendar.`, "¿Ya no lo quieres? Borra solo este calendario en tu app. Tus propias citas se quedan."], close: "Cerrar"
    },
    fr: {
      btn: "Ajouter à mon agenda", sub: "Premier et dernier jour des bannières et événements dans ton agenda.",
      lead: "Le premier et le dernier jour des bannières et des grands événements s'affichent dans ton propre agenda. Il se met à jour tout seul.",
      reg: "Sur quel serveur joues-tu ?", which: "Quel agenda utilises-tu ?", other: "Autre appli", cal: { g: "Google Agenda", a: "Calendrier Apple", o: "Outlook" }, open: n => `Ouvrir ${n}`,
      add: "Google demande une fois : choisis « Ajouter ». Ensuite, l'agenda est aussi sur ton téléphone.", ok: n => `${n} demande une fois. Confirme et c'est fini.`,
      pc: n => `Sur un téléphone ou une tablette, ${n} n'accepte pas de nouvel agenda. Ouvre ce lien une fois sur un ordinateur. Ensuite, l'agenda apparaît aussi ici.`, apple: "Ouvre ce lien sur ton iPhone, ton iPad ou ton Mac.",
      paste: "Colle cette adresse dans ton appli, là où il est écrit « À partir de l'URL » ou « S'abonner ».", link: "Copier le lien", send: "Envoyer le lien", addr: "Copier l'adresse", copied: "Copié ✓",
      info: "Bon à savoir", tips: n => ["Les entrées sont en anglais, les heures dans ton fuseau horaire.", "Un changement peut mettre jusqu'à un jour à s'afficher.",
        `Pas visible sur ton téléphone ? Active « ${n} » dans les réglages de l'appli Google Agenda.`, "Tu n'en veux plus ? Supprime seulement cet agenda dans ton appli. Tes propres rendez-vous restent."], close: "Fermer"
    },
    pt: {
      btn: "Adicionar à minha agenda", sub: "Primeiro e último dia de banners e eventos na sua própria agenda.",
      lead: "O primeiro e o último dia dos banners e grandes eventos aparecem na sua própria agenda. Ela se atualiza sozinha.",
      reg: "Em qual servidor você joga?", which: "Qual agenda você usa?", other: "Outro app", cal: { g: "Google Agenda", a: "Calendário da Apple", o: "Outlook" }, open: n => `Abrir ${n}`,
      add: "O Google pergunta uma vez: escolha “Adicionar”. Depois a agenda também aparece no seu celular.", ok: n => `${n} pergunta uma vez. Confirme e pronto.`,
      pc: n => `No celular ou tablet, ${n} não aceita agendas novas. Abra este link uma vez em um computador. Depois a agenda também aparece aqui.`, apple: "Abra este link no seu iPhone, iPad ou Mac.",
      paste: "Cole este endereço no seu app, onde está escrito “Do URL” ou “Assinar”.", link: "Copiar link", send: "Enviar link", addr: "Copiar endereço", copied: "Copiado ✓",
      info: "Bom saber", tips: n => ["As entradas estão em inglês e os horários no seu fuso.", "Uma mudança pode levar até um dia para aparecer.",
        `Não aparece no celular? Ative “${n}” nas configurações do app Google Agenda.`, "Não quer mais? Apague só esta agenda no seu app. Seus próprios compromissos ficam."], close: "Fechar"
    }
  };

  // ---------- Was der Hauptknopf tut (ohne Seite, damit node jede Kombination testen kann) ----------
  // dev = { phone, apple, share }. href = Link öffnen, copy = in die Zwischenablage, share = Teilen-Menü des Handys (dort steht auch „An eigene Geräte senden“)
  // Das iPad meldet sich als Mac, nur die Fingerzahl verrät es. Google und Outlook öffnen dort ihre App, und die nimmt kein Abo an: also wie ein Handy
  const device = (ua, touch) => ({ phone: /Android|iPhone|iPod|iPad/.test(ua) || /Macintosh/.test(ua) && touch > 1, apple: /iPhone|iPod|iPad|Macintosh/.test(ua) });
  function step(t, reg, cal, dev) {
    const l = links(reg), n = t.cal[cal];
    if (cal === "x") return { say: t.paste, copy: l.x, label: t.addr };
    if (cal === "a" ? !dev.apple : dev.phone) return { say: cal === "a" ? t.apple : t.pc(n), copy: l.hub, share: !!dev.share, label: dev.share ? t.send : t.link };
    return { say: cal === "g" ? t.add : t.ok(n), href: l[cal], label: t.open(n) };
  }
  const core = { links, step, device, TX, NAME, FILE };
  if (typeof document === "undefined") return core;

  // ---------- Fenster ----------
  const T = () => TX[root.hfhHubLang ? root.hfhHubLang() : "en"] || TX.en, esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const DEV = device(navigator.userAgent, navigator.maxTouchPoints); DEV.share = DEV.phone && !!navigator.share;
  let dlg = null, S = null, back = null;
  const $ = s => dlg.querySelector(s);
  function open(reg, opener) {
    if (dlg && dlg.open) return;
    S = { reg: reg === "jp" ? "jp" : "gl", cal: S ? S.cal : DEV.apple ? "a" : "g" }; back = opener && opener.focus ? opener : null;
    if (!dlg) build();
    let key = false; try { key = back.matches(":focus-visible"); } catch (e) {} dlg.classList.toggle("calm", !key);   // mit Maus oder Finger geöffnet: ohne Tastatur-Rahmen (wie in hub/wrong.js)
    draw(); if (dlg.showModal) dlg.showModal(); else { dlg.setAttribute("open", ""); dlg.classList.add("old"); }   // sehr alte Browser: ohne Sperre dahinter
    $("input:checked").focus({ preventScroll: true });
  }
  function shut() { if (dlg.close) dlg.close(); else { dlg.removeAttribute("open"); closed(); } }
  function closed() { if (back && back.isConnected) try { back.focus({ preventScroll: true }); } catch (e) {} }
  function build() {
    dlg = document.createElement("dialog"); dlg.id = "cal"; dlg.className = "hwin"; dlg.setAttribute("aria-labelledby", "calT"); document.body.append(dlg);
    let down = false; dlg.addEventListener("pointerdown", e => { down = e.target === dlg; });
    dlg.addEventListener("click", e => {
      if (e.target === dlg) { if (down) shut(); return; }
      const b = e.target.closest("button[data-do]"); if (!b) return;
      if (b.dataset.do === "close") shut(); else give(b);
    });
    dlg.addEventListener("change", e => {
      if (e.target.type !== "radio") return;
      const w = $(".ws"); w.style.minHeight = w.offsetHeight + "px";   // wird der Text kürzer, bleibt der Platz: sonst rutschten die Kacheln unter dem Finger weg
      S[e.target.name] = e.target.value; sync();
    });
    dlg.addEventListener("keydown", e => { dlg.classList.remove("calm"); if (e.key === "Escape" && !dlg.showModal) shut(); });
    dlg.addEventListener("close", closed);
    dlg.addEventListener("toggle", e => { if (e.target.open && e.target.className === "wd") e.target.scrollIntoView({ block: "end" }); }, true);   // Aufgeklapptes ganz zeigen
  }
  function draw() {
    const t = T(), pick = (name, title, list) => `<fieldset class="wy"><legend>${esc(title)}</legend>${list.map(([v, i, n]) => `<label><input type="radio" name="${name}" value="${v}"${S[name] === v ? " checked" : ""}><i aria-hidden="true">${i}</i><span>${esc(n)}</span></label>`).join("")}</fieldset>`;
    dlg.innerHTML = `<div class="wf"><header><h2 id="calT"><i aria-hidden="true">📅</i> ${esc(t.btn)}</h2><button type="button" class="ibtn wx" data-do="close" aria-label="${esc(t.close)}" title="${esc(t.close)}">✕</button></header>
      <div class="wb"><p class="wp">${esc(t.lead)}</p>${pick("reg", t.reg, [["gl", "🌍", "Global"], ["jp", "🗾", "Japan"]])}${pick("cal", t.which, [["g", "📆", "Google"], ["a", "🍎", "Apple"], ["o", "📧", "Outlook"], ["x", "🔗", t.other]])}
        <div class="ws" aria-live="polite"><p></p><code></code></div><details class="wd"><summary>${esc(t.info)}</summary><ul></ul></details></div><footer><div class="wn"></div></footer></div>`;
    sync();
  }
  function sync() {
    const t = T(), s = step(t, S.reg, S.cal, DEV), code = $(".ws code");
    dlg.querySelectorAll(".wy label").forEach(l => l.classList.toggle("on", l.firstElementChild.checked));
    $(".ws p").textContent = s.say; code.hidden = !s.copy; code.textContent = s.copy || "";
    $(".wd ul").innerHTML = t.tips(NAME[S.reg]).filter((x, i) => i !== 2 || S.cal === "g").map(x => `<li>${esc(x)}</li>`).join("");   // der dritte gilt nur für Google
    // webcal:// ohne neuen Tab: die Kalender-App geht auf, ein leerer Tab bliebe stehen
    $(".wn").innerHTML = s.href ? `<a class="h-btn main l" href="${esc(s.href)}"${/^https/.test(s.href) ? ' target="_blank" rel="noopener"' : ""}>${esc(s.label)}</a>` : `<button type="button" class="h-btn main l" data-do="give">${esc(s.label)}</button>`;
  }
  // Link oder Adresse weitergeben: Teilen-Menü am Handy, sonst Zwischenablage
  async function give(b) {
    const t = T(), s = step(t, S.reg, S.cal, DEV);
    if (s.share) try { await navigator.share({ title: `Fly High Hub – ${t.btn}`, url: s.copy }); return; } catch (e) { if (e && e.name === "AbortError") return; }   // selbst abgebrochen
    let ok = false; try { await navigator.clipboard.writeText(s.copy); ok = true; } catch (e) {}
    if (!ok) { const r = document.createRange(), g = getSelection(); r.selectNodeContents($(".ws code")); g.removeAllRanges(); g.addRange(r); try { ok = document.execCommand("copy"); } catch (e) {} }   // klappt auch das nicht, ist die Adresse wenigstens markiert
    if (!ok || !b.isConnected) return; b.textContent = t.copied; setTimeout(() => { if (b.isConnected) b.textContent = s.label; }, 2500);
  }

  // ---------- Wege hierher ----------
  // Kachel auf der Übersicht „Events“ (renderArea in hub/shell.js)
  const card = () => `<a class="card" href="#calendar" data-cal><span class="ch"><i class="cico" aria-hidden="true">📅</i><b>${esc(T().btn)}</b></span><span class="cd">${esc(T().sub)}</span><s aria-hidden="true">→</s></a>`;
  document.addEventListener("click", e => { const a = e.target.closest && e.target.closest("[data-cal]"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); open(a.dataset.cal, a); });
  // #calendar, #calendar/jp: die Hülle zeigt dazu die Seite „Events“ (ALIAS in hub/shell.js), hier geht das Fenster auf
  const asked = () => { const m = /^#\/?(?:calendar|kalender)(?:\/(\w*))?$/.exec(location.hash); return m && (/^j/.test(m[1] || "") ? "jp" : "gl"); };
  addEventListener("hashchange", () => { const r = asked(); if (r) open(r); });
  const first = asked(); if (first) addEventListener("DOMContentLoaded", () => open(first));
  addEventListener("load", () => { if (root.HFHSearch) root.HFHSearch.addPages([{ h: "calendar", de: TX.de.btn, en: TX.en.btn, s_de: TX.de.sub, s_en: TX.en.sub, area_de: "Events", area_en: "Events", x: "calendar kalender google apple outlook ics webcal abo subscribe reminder erinnerung deadline frist agenda calendario" }]); });

  return Object.assign(core, { open, card });
});
