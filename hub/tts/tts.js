/* Chat-Antworten vorlesen, Seite dazu (hub/helper.js lädt diese Datei nur, wenn es eingeschaltet ist oder unter ⚙️ Anpassen).
   Ab Werk aus. Die Modelle (hub/tts/worker.js) kommen erst nach dem Ja. Nur englische Antworten, andere bleiben Text. */
window.HFHRead = function (h) {
  "use strict";
  const { st, save, tx, t5, esc, btn } = h;
  const CACHE = "hfh-voice", FILES = 7, VOICES = ["v1", "v2", "v3"];
  const can = !!(window.WebAssembly && window.caches && window.Worker && window.AudioContext && window.isSecureContext);
  let gain = null, worker = null, decoder = null, have = false, ask = false, got = 0, total = 0, problem = "", ctx = null, next = 0, playing = [], run = 0, started = 0, made = 0, warned = false;

  const stored = async () => { try { return (await (await caches.open(CACHE)).keys()).length >= FILES; } catch (e) { return false; } };
  const check = () => stored().then((ok) => {   // neu zeichnen nur, wenn sich etwas ändert: sonst ersetzt es Felder, in die gerade getippt wird
    const off = !ok && st.read && !worker, changed = off || ok !== have;
    have = ok; if (off) { st.read = 0; save(); } if (changed) h.paint();
  });

  // ---------- Ton ----------
  function unlock() {
    if (!can) return;
    ctx = ctx || new AudioContext();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }
  function stop() {
    run++;
    for (const s of playing) try { s.stop(); } catch (e) {}
    playing = []; next = 0;
    if (worker) { worker.postMessage({ cmd: "stop" }); decoder.postMessage({ cmd: "stop", id: run - 1 }); }
    h.talking(false);
  }
  function tune() { if (gain) gain.gain.value = h.loud(); }
  // Tempo ändern, ohne die Stimme höher oder tiefer zu machen: Stücke von 40 ms neu übereinanderlegen, jedes dort, wo es am besten anschließt
  function stretch(x, speed) {
    const N = 960, H = N / 2, R = 240;
    if (Math.abs(speed - 1) < 0.02 || x.length < N * 3) return x;
    const y = new Float32Array(Math.ceil(x.length / speed) + N);
    let from = 0, end = 0;
    for (let i = 0; i < N; i++) y[i] = x[i] * (i < H ? 1 : (N - i) / H);
    for (let out = H; ; out += H) {
      const want = Math.round(out * speed), tail = from + H;   // tail: so ginge der letzte Abschnitt ohne Sprung weiter
      if (want + R + N > x.length || tail + H > x.length) break;
      let best = want, top = -Infinity;
      for (let at = Math.max(0, want - R); at <= want + R; at += 4) {
        let c = 0; for (let i = 0; i < H; i += 4) c += x[at + i] * x[tail + i];
        if (c > top) { top = c; best = at; }
      }
      for (let i = 0; i < N; i++) y[out + i] += x[best + i] * (i < H ? i / H : (N - i) / H);
      from = best; end = out + H;
    }
    const rest = x.subarray(from + H);   // der Schluss bleibt ganz
    const z = new Float32Array(end + rest.length);
    z.set(y.subarray(0, end));
    for (let i = 0; i < rest.length; i++) z[end + i] = rest[i];
    return z;
  }
  function note(text) {
    const log = document.querySelector("#hfhchat .log"); if (!log) return;
    const d = document.createElement("div"); d.className = "msg info"; d.textContent = text; log.appendChild(d); d.scrollIntoView({ block: "nearest" });
  }
  function onAudio(d) {
    if (d.id !== run || !ctx || st.mute) return;
    const pcm = stretch(d.pcm, h.rate());
    const b = ctx.createBuffer(1, pcm.length, d.rate); b.copyToChannel(pcm, 0);
    const s = ctx.createBufferSource(); s.buffer = b;
    if (!gain) { gain = ctx.createGain(); gain.connect(ctx.destination); }
    gain.gain.value = h.loud(); s.connect(gain);
    next = Math.max(ctx.currentTime + 0.05, next); s.start(next); next += b.duration;
    playing.push(s); h.talking(true);
    s.onended = () => { playing = playing.filter((x) => x !== s); if (!playing.length) h.talking(false); };
    // rechnet das Gerät langsamer als es spricht, sagt der Chat es einmal
    made += b.duration;
    if (!warned && made > 3 && made / ((performance.now() - started) / 1000) < 0.8) {
      warned = true; note(tx(t5("Dein Gerät rechnet langsamer, als es spricht. Das Vorlesen kann stocken.", "Your device is slower than the speech, so reading aloud may stutter.", "Tu dispositivo es más lento que la voz; puede haber cortes.", "Ton appareil est plus lent que la voix, la lecture peut saccader.", "Seu aparelho é mais lento que a voz; a leitura pode falhar.")));
    }
  }

  // ---------- Worker ----------
  function start() {
    if (worker) return worker;
    worker = new Worker("hub/tts/worker.js", { type: "module" });
    decoder = new Worker("hub/tts/decode.js", { type: "module" });
    const line = new MessageChannel();
    worker.postMessage({ cmd: "port" }, [line.port1]); decoder.postMessage({ cmd: "port" }, [line.port2]);
    worker.onmessage = decoder.onmessage = (e) => {
      const d = e.data;
      if (d.type === "progress") { got = d.done; total = d.total; bar(); }
      else if (d.type === "ready") { const was = have; have = true; total = 0; if (!was) { st.read = 1; st.mute = 0; save(); } h.paint(); }
      else if (d.type === "audio") onAudio(d);
      else if (d.type === "error") fail(d.message);
    };
    worker.onerror = decoder.onerror = () => fail("worker");
    return worker;
  }
  function fail(why) {
    drop(); total = 0;
    problem = /quota|memory|allocation/i.test(why) ? tx(t5("Auf diesem Gerät ist dafür nicht genug Platz oder Speicher.", "This device does not have enough space or memory for it.", "Este dispositivo no tiene espacio o memoria suficiente.", "Pas assez d'espace ou de mémoire sur cet appareil.", "Este aparelho não tem espaço ou memória suficiente."))
      : tx(t5("Das Vorlesen ließ sich nicht starten. Prüfe die Verbindung und versuch es noch einmal.", "Reading aloud could not start. Check your connection and try again.", "No se pudo iniciar la lectura. Revisa la conexión e inténtalo de nuevo.", "La lecture n'a pas démarré. Vérifie la connexion et réessaie.", "Não foi possível iniciar a leitura. Verifique a conexão e tente de novo."));
    h.paint(); note(problem);
  }
  function drop() { if (worker) { worker.terminate(); decoder.terminate(); worker = decoder = null; } }

  // ---------- Antworten ----------
  const OTHER = /\b(der|die|das|und|ist|nicht|du|ein|mit|für|auf|el|los|que|y|es|para|con|le|les|et|est|pour|avec|que|não|você|com|uma|um)\b/gi;
  const ENGLISH = /\b(the|and|is|are|you|your|to|of|for|with|in|on|it|can|this|that|not|use|best|team|no|yes)\b/gi;
  function plain(md) {
    let t = String(md).replace(/[ \t]*[\p{Extended_Pictographic}\uFE0F]/gu, "").replace(/```[\s\S]*?```/g, " ").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/https?:\/\/\S+/g, "").replace(/[`*_#>|]/g, "")
      .replace(/^\s*[-•]\s+(.*?)[.;:]?\s*$/gm, "$1.").replace(/\s+/g, " ").trim();
    // ein einzelner kurzer Ausruf am Anfang klingt komisch: weg damit, „No!“ und „Yes!“ bleiben, aber ohne eigene Pause
    t = t.replace(/^(sure( thing)?|okay|ok|great( question)?|good question|absolutely|of course|alright|got it)\s*[!.,:]+\s*/i, "").replace(/^(yes|yeah|no|nope|yep)\s*[!.]\s+/i, "$1, ");
    return t.slice(0, 1200);
  }
  function answer(md) {
    if (!st.read || st.mute || !can) return;
    const text = plain(md); if (!text) return;
    const other = (text.match(OTHER) || []).length, en = (text.match(ENGLISH) || []).length;
    if (other >= 2 && other > en) return note(tx(t5("Vorlesen geht nur bei englischen Antworten.", "Only English answers are read aloud.", "Solo se leen en voz alta las respuestas en inglés.", "Seules les réponses en anglais sont lues.", "Só as respostas em inglês são lidas.")));
    stop(); unlock(); if (!ctx) return;
    started = performance.now(); made = 0;
    start().postMessage({ cmd: "speak", id: run, text, voice: VOICES.includes(h.voice()) ? h.voice() : "v1" });
  }

  // ---------- Auswahl unter ⚙️ Anpassen ----------
  const mb = (n) => Math.round(n / 1e6);
  function bar() {
    const p = document.querySelector("#hlpbox .read-bar"); if (!p) return h.paint();
    p.max = total; p.value = got; p.nextElementSibling.textContent = mb(got) + " / " + mb(total) + " MB";
  }
  const act = (what, label, cls, on) => btn("read", esc(label), cls, ` data-do="${what}"${on === undefined ? "" : ` role="radio" aria-checked="${on}"`}`);
  function custom() {
    const title = tx(t5("Chat-Antworten vorlesen (nur Englisch)", "Read chat answers aloud (English only)", "Leer las respuestas del chat (solo inglés)", "Lire les réponses du chat (anglais)", "Ler as respostas do chat (só inglês)"));
    let out = `<div class="hlp-opt read"><h4>${esc(title)}</h4>`;
    if (!can) return out + `<p>${esc(tx(t5("Dieser Browser kann das leider nicht.", "This browser can't do this.", "Este navegador no puede hacerlo.", "Ce navigateur ne le permet pas.", "Este navegador não consegue.")))}</p></div>`;
    out += `<div class="hlp-seg" role="radiogroup">${act("off", tx(t5("Aus", "Off", "No", "Non", "Não")), "", !st.read)}${act("on", tx(t5("An", "On", "Sí", "Oui", "Sim")), "", !!st.read)}</div>`;
    if (total) out += `<progress class="read-bar" max="${total}" value="${got}"></progress><p>${mb(got)} / ${mb(total)} MB</p>${act("cancel", tx(t5("Abbrechen", "Cancel", "Cancelar", "Annuler", "Cancelar")), "test")}`;
    else if (ask) out += `<p>${esc(tx(t5("Dafür lädt dein Gerät einmal rund 125 MB, am besten im WLAN. Die Dateien kommen von huggingface.co und bleiben auf diesem Gerät. Gesprochen wird auf deinem Gerät.", "Your device downloads about 125 MB once, best on Wi-Fi. The files come from huggingface.co and stay on this device. Speech is made on your device.", "Tu dispositivo descarga unos 125 MB una vez, mejor con wifi. Los archivos vienen de huggingface.co y se quedan aquí. La voz se genera en tu dispositivo.", "Ton appareil télécharge environ 125 Mo une fois, de préférence en Wi-Fi. Les fichiers viennent de huggingface.co et restent ici. La voix est créée sur ton appareil.", "Seu aparelho baixa cerca de 125 MB uma vez, de preferência no Wi-Fi. Os arquivos vêm do huggingface.co e ficam aqui. A voz é gerada no aparelho.")))}</p>`
      + act("load", tx(t5("125 MB laden", "Download 125 MB", "Descargar 125 MB", "Télécharger 125 Mo", "Baixar 125 MB")), "test") + act("cancel", tx(t5("Abbrechen", "Cancel", "Cancelar", "Annuler", "Cancelar")), "test");
    else if (have) out += act("delete", tx(t5("Geladene Stimme löschen (125 MB)", "Delete the downloaded voice (125 MB)", "Borrar la voz descargada (125 MB)", "Supprimer la voix téléchargée (125 Mo)", "Apagar a voz baixada (125 MB)")), "test");
    if (problem) out += `<p class="lost">${esc(problem)}</p>`;
    return out + "</div>";
  }
  function choose(what) {
    problem = "";
    if (what === "on") { if (have) { st.read = 1; st.mute = 0; save(); unlock(); } else if (!total) ask = true; }
    else if (what === "off") { st.read = 0; save(); ask = false; stop(); }
    else if (what === "load") { ask = false; got = 0; total = 125.6e6; unlock(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); start().postMessage({ cmd: "load" }); }
    else if (what === "cancel" || what === "delete") { ask = false; total = 0; st.read = 0; save(); stop(); drop(); have = false; caches.delete(CACHE).catch(() => {}); }
  }

  check();
  return { custom, choose, answer, stop, unlock, tune };
};
