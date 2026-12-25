// Gemeinsame Bausteine der Seiten unter client/ (öffentliche und Verwaltung), dazu caps/ und stats/ (23.12.2026).
// Was dort steht, kommt von anderen Leuten und aus Programmen, die es in vielen Fassungen gibt: Namen, Notizen, Berichte. Darum überall dieselben Regeln:
//   txt(v), esc(v)          Text und Zahl werden gezeigt (esc: für HTML und Attribute), alles andere (Objekt, Liste, fehlt) ist leer
//   num(v), fmt(v)          eine Zahl, sonst 0 (für Nummern in Attributen, Anzahlen, Breiten); fmt mit Tausenderpunkten
//   when(t, art)            Datum und Uhrzeit, "–" ohne Zeit
//   list(v)                 eine Liste, sonst eine leere
//   of(tabelle, k, sonst)   nachschlagen nur unter den eigenen Einträgen ("constructor" fände man sonst in jeder Tabelle)
//   rows(v, zeichne, um)    jeder Eintrag für sich: Lässt sich einer nicht zeichnen, steht das an seiner Stelle, und die anderen sind trotzdem da
//   get(url, art), post(url, v)  -> { ok, status, data, text }, wirft nie. status 0 = keine Verbindung oder 20 Sekunden lang keine Antwort (art.frist:
//                           länger, für große Dateien); data ist null, wenn die Antwort kein JSON ist
// Nur für die Verwaltung (deutsch): fmt, when, why(antwort), login(zurück) und der Satz in rows
window.HFHSeite = (() => {
  'use strict';
  const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const txt = v => (typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? String(v) : '');
  const esc = v => txt(v).replace(/[&<>"']/g, c => MAP[c]);
  const num = v => { const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : 0; return isFinite(n) ? n : 0; };
  const fmt = v => num(v).toLocaleString('de-DE');
  const when = (t, art) => (num(t) ? new Date(num(t)).toLocaleString('de-DE', art) : '–');
  const list = v => (Array.isArray(v) ? v : []);
  const of = (o, k, sonst) => (typeof k !== 'object' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : sonst);
  const rows = (v, zeichne, um = h => `<p>${h}</p>`) => list(v).map((x, i) => {
    try { return zeichne(x, i); } catch (e) { console.warn('Eintrag', i, e); return um('Dieser Eintrag lässt sich nicht anzeigen.'); }
  }).join('');
  async function call(url, { frist = 20e3, ...art } = {}) {
    const stop = new AbortController(), uhr = setTimeout(() => stop.abort(), frist);
    try {
      const r = await fetch(url, Object.assign({ credentials: 'same-origin', signal: stop.signal }, art)), t = await r.text(); let data = null;
      try { data = JSON.parse(t); } catch (e) { /* kein JSON: data bleibt null */ }
      return { ok: r.ok, status: r.status, data, text: t };
    } catch (e) { return { ok: false, status: 0, data: null, text: '' }; } finally { clearTimeout(uhr); }
  }
  const get = (url, art) => call(url, art), post = (url, v) => call(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(v) });
  const why = r => (!r.status ? 'Keine Verbindung.' : r.ok ? 'Die Antwort des Hubs ließ sich nicht lesen.' : 'Fehler ' + r.status);
  const login = back => `Nur für Emder. <a href="/api/acct/login?back=${encodeURIComponent(back)}">Mit Discord anmelden</a>, danach kommst du automatisch hierher zurück.`;
  return { txt, esc, num, fmt, when, list, of, rows, get, post, why, login };
})();
