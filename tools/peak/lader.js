/* Peak-Lader (23.12.2026): Die Seite lädt in Teilen. Quelle: tools/peak/lader.js, eingesetzt von tools/peak-schlank.py; hier nichts ändern.
 * Zuerst kommt nur, was der erste Blick braucht. Die Dateien der anderen Ansichten (TEILE) kommen mit ihrer Ansicht oder ihrem Knopf und,
 * wenn das Netz still ist, nacheinander im Leerlauf: so sind sie beim Tippen schon da und auch ohne Netz (sw.js merkt sich jede geladene
 * Datei). Im Datensparmodus (navigator.connection.saveData) kommt nichts auf Vorrat.
 *   HFH.start(fn)       erste Zeichnung, sobald die Seite geladen ist (vorher gezeichnete Bilder hielten das load-Ereignis und damit die Hülle auf)
 *   HFH.teil(name)      Dateien eines Teils holen und der Reihe nach starten -> Promise; HFH.teilDa(name); HFH.teilVon(reiter) = Teil, der noch fehlt
 *                       HFH.teil(name, false, true): was noch unterwegs ist, ein zweites Mal anfragen, denn das Netz hängt
 *   HFH.warteAuf(...)   Lade-Zustand zeichnen, bei einem Fehler Meldung und Knopf zum Wiederholen; dauert es länger als 20 Sekunden, sagt er das
 *   HFH.lazy(datei)     eine einzelne Datei jetzt, mit true als zweitem Wert noch einmal anfragen; HFH.lazyIdle(datei) am Ende des Leerlaufs */
(function () {
'use strict';
const W = window, D = document, H = W.HFH || (W.HFH = {});
const TEILE = {};
const MIT = [];     // Dateien von Teilen, die schon mit der Seite laufen (HFH.mit)
const BILDER = [];
const GRUND = {};   // Hintergrundbilder: Selektor -> [CSS-Variable, Bild]
const ANSICHT = {meta: 'meta', inv: 'inv', coach: 'coach', tier: 'tier', pot: 'pot', bot: 'bot'};   // Reiter -> Teil, ohne den er sich nicht zeichnen lässt
const LEERLAUF = ['meta', 'play', 'coach', 'tier', 'inv', 'pot', 'bot', 'bild', 'rest'];
const TXT = {   // lädt, gescheitert, nochmal, dauert lange, neue Fassung, neu laden
  de: ['Lädt …', 'Dieser Teil konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch einmal.', 'Noch einmal versuchen', 'Das dauert gerade lange …', 'Von dieser Seite gibt es eine neue Fassung.', 'Seite neu laden'],
  en: ['Loading …', 'This part could not be loaded. Check your connection and try again.', 'Try again', 'This is taking a while …', 'A newer version of this page is online.', 'Reload the page'],
  es: ['Cargando …', 'No se pudo cargar esta parte. Revisa tu conexión e inténtalo de nuevo.', 'Intentar de nuevo', 'Está tardando un poco …', 'Hay una versión nueva de esta página.', 'Recargar la página'],
  fr: ['Chargement …', 'Cette partie n’a pas pu être chargée. Vérifie ta connexion et réessaie.', 'Réessayer', 'Cela prend un peu de temps …', 'Une nouvelle version de cette page est en ligne.', 'Recharger la page'],
  pt: ['Carregando …', 'Não foi possível carregar esta parte. Verifique sua conexão e tente de novo.', 'Tentar de novo', 'Está demorando um pouco …', 'Há uma nova versão desta página.', 'Recarregar a página']
};
const LANGE = 20000;
const warte = ms => new Promise(ok => setTimeout(ok, ms));
const merker = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const praefix = (() => { try { return JSON.parse(merker('peakh:on')).post ? 'peakh.' : 'peak.'; } catch (e) { return 'peak.'; } })();   // wie PEAK_PFX der Seite
const invSchluessel = (() => { try { return JSON.parse(merker('peakh:on')).finder ? 'peak.inv' : praefix + 'inv'; } catch (e) { return praefix + 'inv'; } })();   // wie PEAK_KEY('inv')
const spart = () => { const c = navigator.connection; return !!(c && c.saveData); };
// Ein Skript kam nicht an, ohne das die Seite nicht startet: alle des ersten Blicks, von denen aus HFH.mit nur das Inventar, wenn eines eingetragen ist
let fehlt = false;
W.addEventListener('error', e => { const x = e.target, u = x.nodeName === 'SCRIPT' && D.readyState === 'loading' && x.getAttribute('src');
  if (u && (!MIT.includes(u) || u === 'peak-inv.js' && merker(invSchluessel))) fehlt = true; }, true);

const st = D.createElement('style');
st.textContent = `#view:empty { min-height: 72vh; display: grid; place-items: center; }
.pk-laden { min-height: 72vh; display: grid; place-content: center; justify-items: center; gap: 14px; padding: 20px; text-align: center; outline: none; }
.gw-body .pk-laden { min-height: 40vh; }
.pk-laden p { margin: 0; max-width: 34em; }
#view:empty::before, .pk-laden i { content: ""; width: 34px; height: 34px; border-radius: 50%; border: 3px solid rgba(255, 255, 255, .22); border-top-color: #6fd3ff; animation: pk-dreh .8s linear infinite; }
@keyframes pk-dreh { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { #view:empty::before, .pk-laden i { animation-duration: 4s; } }`;
D.head.appendChild(st);
const grund = sel => { const g = GRUND[sel]; if (g) { delete GRUND[sel]; st.sheet.insertRule(`${sel} { ${g[0]}: url("${g[1]}"); }`, 0); } };

// ---- Dateien: holen (lädt nur, mehrere gleichzeitig) und starten (Skript ausführen, Stylesheet an seinem Platz einschalten)
const paket = {}, gestartet = {}, schlug = {}; let versuch = 0;      // paket: Datei -> {p: Promise, n: laufende Anfragen, adr: Adresse, unter der sie ankam}
const kannHolen = (() => { try { return D.createElement('link').relList.supports('preload'); } catch (e) { return false; } })();
const istCss = u => /\.css(\?|$)/.test(u);
function hole(u, leise, neu) {
  let f = paket[u]; if (f && (f.adr || !neu)) return f.p;
  if (!f) { f = paket[u] = {n: 0, adr: ''}; f.p = new Promise((ok, no) => { f.ok = ok; f.no = no; }); }
  if (!kannHolen) { f.adr = u; f.ok(); return f.p; }
  // ein neuer Versuch bekommt eine eigene Adresse: Chrome merkt sich ein gescheitertes preload und hängte sich an eine Anfrage, die nicht antwortet
  const l = D.createElement('link'), a = neu || schlug[u] ? u + (u.includes('?') ? '&' : '?') + 'r=' + (++versuch) : u;
  l.rel = 'preload'; l.as = istCss(u) ? 'style' : 'script'; if (leise) l.fetchPriority = 'low'; f.n++;
  l.onload = () => { f.adr = f.adr || a; f.ok(); };
  l.onerror = () => { schlug[u] = true; l.remove(); if (--f.n || f.adr) return; delete paket[u]; f.no(new Error(u)); };
  l.href = a; D.head.appendChild(l); return f.p;
}
function starte(u) {
  return gestartet[u] || (gestartet[u] = new Promise((ok, no) => {
    const css = istCss(u), a = (paket[u] || {}).adr || u, x = css ? D.querySelector(`link[data-href="${u}"]`) || D.createElement('link') : D.createElement('script');
    x.onload = () => ok();
    x.onerror = () => { delete gestartet[u]; delete paket[u]; schlug[u] = true; if (css) x.removeAttribute('href'); else x.remove(); no(new Error(u)); };
    if (css) { x.rel = 'stylesheet'; x.href = a; } else x.src = a;
    if (!x.isConnected) D.head.appendChild(x);
  }));
}
// Eine Datei kam nicht an: gibt es sie (1), gibt es sie nicht (0) oder kommt keine Antwort (2)? Rund eine Minute lang nach dem Hochladen antwortet
// Cloudflare abwechselnd aus dem alten und dem neuen Stand, darum bei 404 noch zweimal nachfragen. Bleibt es dabei, ist seit dem Öffnen der Seite
// eine neue Fassung online: peak/data/ trägt den Stand im Namen
async function gibtEs(u, mal = 2) {
  const s = await Promise.race([fetch(u, {method: 'HEAD', cache: 'no-store'}).then(r => r.ok ? 1 : r.status === 404 ? 0 : 2, () => 2), warte(4000).then(() => 2)]);
  if (s || !mal) return s;
  await warte(1500); return gibtEs(u, mal - 1);
}

// ---- Teile
const gelesen = new Promise(ok => { if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', () => ok(), {once: true}); else ok(); });
const frei = () => new Promise(ok => { if (W.requestIdleCallback) requestIdleCallback(() => ok(), {timeout: 3000}); else setTimeout(ok, 200); });
const versprochen = {}, eilt = {}, da = {};
H.teil = (n, leise, neu) => {
  if (!leise) eilt[n] = true;
  if (neu && versprochen[n] && !da[n]) for (const u of TEILE[n] || []) if (!gestartet[u]) hole(u, false, true);
  return versprochen[n] || (versprochen[n] = (async () => {
    for (let mal = 2; ; mal--) try {
      const liste = TEILE[n] || [];
      await Promise.all(liste.map(u => gestartet[u] || hole(u, leise)));
      await gelesen;
      for (const u of liste) { if (!eilt[n] && !gestartet[u]) await frei(); await starte(u); }
      if (H.peakInv && H.invDa) H.invDa();                                             // aus dem leeren Inventar der Seite wird das richtige
      da[n] = true; return;
    } catch (e) { // wartet jemand darauf und die Datei ist (wieder) da: gleich noch einmal
      const s = eilt[n] ? await gibtEs(e.message) : 2; if (s === 1 && mal) continue;
      e.alt = s === 0; delete versprochen[n]; throw e;
    }
  })());
};
H.teilDa = n => !!da[n];
H.teilVon = tab => { const n = ANSICHT[tab]; return n && !da[n] ? n : null; };
H.lazy = (u, neu) => gestartet[u] || hole(u, false, neu).then(() => gelesen).then(() => starte(u));
// Diese Dateien laufen wie früher an ihrem Platz in der Seite: die empfohlenen Potentials immer (ein neu gewählter Spieler bekommt sie gleich), das
// Inventar, wenn eines eingetragen ist oder ein Konto zum Einlesen bereitliegt (CC-Seite, Konten). Kommt eine nicht an, startet die Seite ohne sie,
// und nach der ersten Zeichnung (vorrat) oder mit der Ansicht kommt sie noch einmal
const mitInventar = !!(merker(invSchluessel) || merker('hfh:konto:cap:peak')), amPlatz = u => u !== 'peak-inv.js' || mitInventar, melde = {};
H.mit = u => {
  if (!amPlatz(u)) return;
  gestartet[u] = new Promise((ok, no) => { melde[u] = gut => { if (gut) return ok(); delete gestartet[u]; delete paket[u]; schlug[u] = true; no(new Error(u)); }; });
  gestartet[u].catch(() => {});
  D.write('<script src="' + u + '" onload="HFH.mitDa(this, 1)" onerror="HFH.mitDa(this)"></' + 'script>');
};
H.mitDa = (x, gut) => melde[x.getAttribute('src')](gut);
for (const u of MIT) if (amPlatz(u)) hole(u).catch(() => {});
H.dauertText = lang => (TXT[lang] || TXT.en)[3];
H.warteAuf = (el, lang, hol, fertig) => {
  const t = TXT[lang] || TXT.en;
  const los = (nochmal, neu) => {
    el.innerHTML = '<div class="pk-laden" role="status" tabindex="-1" data-noi18n><i></i><p>' + t[0] + '</p></div>';
    const b = el.firstChild; if (nochmal) b.focus({preventScroll: true});
    const knopf = (html, name, fn) => { b.innerHTML = html + '<button type="button" class="btn">' + name + '</button>'; b.querySelector('button').addEventListener('click', fn); };
    const uhr = setTimeout(() => { if (b.isConnected) knopf('<i></i><p>' + t[3] + '</p>', t[2], () => los(true, true)); }, LANGE);
    hol(neu).then(() => { clearTimeout(uhr); if (b.isConnected) fertig(); }, e => {
      clearTimeout(uhr); if (!b.isConnected) return; b.setAttribute('role', 'alert');
      if (e && e.alt) knopf('<p>' + t[4] + '</p>', t[5], () => location.reload()); else knopf('<p>' + t[1] + '</p>', t[2], () => los(true));
    });
  };
  los();
};

// ---- Welche Unterseite wird verlangt? Die Hülle klickt sie erst nach dem Laden an; hier steht sie schon vorher, damit gleich die richtige kommt:
// window.hfhZiel der Hülle (index.html), beim ersten Rahmen sonst die Adresse, mit der der Hub geöffnet wurde. Mit Team-Link immer die Aufstellung.
// Der Merker gilt, bis die Seite steht. Danach klickt die Hülle selbst: lädt sich der Rahmen später neu, zählt wieder, wo man in Peak zuletzt war
const SEITE = {meta: 'meta', lineup: 'match', inventory: 'inv', improve: 'better', 'ai-coach': 'coach', tierlist: 'tier', potentials: 'pot', 'hfh-bot': 'bot', rules: 'rules',
  aufstellung: 'match', inventar: 'inv', verbessern: 'better', regeln: 'rules'};
H.ziel = (() => {
  if (/[?&]team=/.test(location.search)) return 'match';
  try {
    const p = parent; if (p === W) return null;
    let h = p.hfhZiel || '';
    if (!h && !p.__pkZiel) h = p.performance.getEntriesByType('navigation')[0].name.split('#')[1] || '';
    p.__pkZiel = 1;
    const m = /^#?\/?peak\/([\w-]+)/.exec(h); return (m && SEITE[m[1]]) || null;
  } catch (e) { return null; }
})();
const zielWeg = () => { try { if (parent !== W) parent.hfhZiel = ''; } catch (e) { /* nicht in der Hülle */ } };
// den Teil der ersten Ansicht sofort mitholen
let erste = H.ziel; if (!erste) try { erste = JSON.parse(merker(praefix + 'tab')); } catch (e) { /* nichts gemerkt */ }
if (ANSICHT[erste || 'meta']) H.teil(ANSICHT[erste || 'meta']).catch(() => { /* die Ansicht zeigt den Fehler */ });

// ---- erster Blick
let zeichne = null, angefangen = false;
H.start = fn => { zeichne = fn; if (D.readyState === 'complete') beginne(); };
function beginne() {
  if (angefangen) return; angefangen = true;
  if (!zeichne) return kaputt();
  zielWeg(); W.addEventListener('pagehide', zielWeg);
  // Scheitert die Zeichnung, obwohl alles da ist, kommt der Vorrat trotzdem: comtake.js schließt einen Beitrag aus der Community wieder, mit dem die
  // Seite nicht startet
  grund('body'); try { zeichne(); } catch (e) { setTimeout(() => { throw e; }); if (fehlt) return kaputt(); W.PEAK_FAIL = true; } vorrat();
  // das Bild hinter „Match-Einstellungen“ und dem Inventar (104 KB): sofort nur, wenn das Feld zu sehen ist, sonst mit der ersten Bewegung oder im Leerlauf
  const feld = D.getElementById('side'); if (feld && feld.getBoundingClientRect().top < innerHeight) grund('#side');
  for (const t of ['scroll', 'pointerdown', 'keydown']) W.addEventListener(t, () => grund('#side'), {capture: true, once: true, passive: true});
  // Bis zur ersten Berührung ist die Ansicht frisch: klickt die Hülle auf die Unterseite, die schon da steht, wird nicht noch einmal gezeichnet
  H.frisch = true; for (const t of ['pointerdown', 'keydown']) W.addEventListener(t, () => { H.frisch = false; }, {capture: true, once: true});
}
W.addEventListener('load', beginne);
gelesen.then(() => warte(3000)).then(() => { if (zeichne) beginne(); });     // falls eine Nebendatei hängt
// Eine Datei des ersten Blicks fehlt: die Seite kann nicht starten. Direkt nach dem Hochladen ist sie meist gleich da (siehe gibtEs), darum lädt
// die Seite sich einmal von selbst neu, höchstens alle zwei Minuten; sonst Meldung mit Knopf. Fehlt keine, liegt es an einem offenen Beitrag aus der
// Community: Den schließt comtake.js, sonst käme man nicht mehr an sein eigenes Team
function kaputt() {
  const v = D.getElementById('view'); if (!v) return;
  let wann; try { wann = +sessionStorage.getItem('peak:neu') || 0; sessionStorage.setItem('peak:neu', Date.now()); } catch (e) { wann = Date.now(); }   // ohne Speicher könnte es sich im Kreis drehen: gleich die Meldung
  const fremd = praefix === 'peakh.' && !fehlt;
  if (!(fremd && W.PEAK_FAIL) && Date.now() - wann > 120000 && navigator.onLine !== false) { setTimeout(() => location.reload(), 1500); return; }
  if (fremd) { W.PEAK_FAIL = true; H.teil('gleich').catch(() => { /* dann bleibt die Meldung */ }); }
  let l = null; try { l = JSON.parse(merker('peak.lang')) || (/de/.test(merker('hfh:lang')) ? 'de' : null); } catch (e) { /* nichts gemerkt */ }
  let erst = true; H.warteAuf(v, l, () => { if (erst) { erst = false; return Promise.reject(new Error('start')); } location.reload(); return new Promise(() => {}); }, () => {});
  try { if (parent !== W) parent.document.getElementById('load').classList.remove('on'); } catch (e) { /* nicht in der Hülle */ }   // sonst verdeckt „Lädt“ der Hülle den Knopf
}

// ---- Vorrat: gleich nach der ersten Zeichnung der Knopf „Share & get help“ und das Inventar; alles andere im Leerlauf, zuletzt die Bilder der Meta-Teams und 3D
let zuletzt = 0; try { new PerformanceObserver(() => { zuletzt = performance.now(); }).observe({type: 'resource'}); } catch (e) { /* ältere Browser */ }
async function still() {
  zuletzt = performance.now(); const bis = zuletzt + 20000;
  do await warte(250); while (performance.now() < bis && (performance.now() - zuletzt < 800 || [...D.images].some(i => !i.complete && i.loading !== 'lazy')));
}
const spaeter = new Set(); let ausgeruht = false;
const holeSpaeter = async () => { for (const u of spaeter) { spaeter.delete(u); await frei(); await H.lazy(u).catch(() => {}); } };
H.lazyIdle = u => { if (gestartet[u] || spart()) return; spaeter.add(u); if (ausgeruht) holeSpaeter(); };
async function vorrat() {
  H.teil('gleich').catch(() => { /* beim nächsten Besuch oder mit der Ansicht */ });
  for (const u of MIT) if (amPlatz(u)) H.lazy(u).catch(() => {});                       // kam beim Öffnen nicht an? Jede für sich, damit eine die anderen nicht aufhält
  await still(); if (spart()) return;
  grund('#side'); if (D.fonts) D.fonts.load('1em "JetBrains Mono"').catch(() => { /* ohne sie die Schrift des Geräts */ });   // Zahlen: nicht jede Ansicht zeigt welche
  for (const n of LEERLAUF) { await frei(); await H.teil(n, true).catch(() => { /* kommt mit der Ansicht */ }); }
  let rest = BILDER; try { rest = [...new Set(BILDER.concat(H.vorratBilder()))]; } catch (e) { rest = BILDER.slice(); }   // dazu die der Meta-Seite und Karten (Seite)
  const lade = async () => { while (rest.length) { const i = new Image(); i.fetchPriority = 'low'; await new Promise(ok => { i.onload = i.onerror = ok; i.src = rest.shift(); }); } };
  await Promise.all([lade(), lade(), lade(), lade()]);
  ausgeruht = true; holeSpaeter();
}
})();
