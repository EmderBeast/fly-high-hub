/* Welche Karten hast du? Auf jeder Seite dieselbe Antwort (24.12.2026): Startseite, Spielerseiten, „Für dich“, „Welche SP soll ich nehmen?“ und „Meine Karten“.
   Bis dahin zählte jede Seite für sich und jede etwas anders: Die Startseite kannte keine abgewählten Karten, und solange im CC-Simulator das geteilte Konto von
   jemand anderem offen war, zählten auf allen Seiten dessen Karten als deine.
   Zwei Quellen: „Meine Karten“ (hfh:own) und „Mein Account“ im CC-Simulator (Kader und Häkchen im Inventar, own.off = dort abgewählt). Der Simulator übernimmt, was in
   hfh:own steht, und trägt dort ein, was jemand bei ihm an- oder abwählt (abgleich in cc/scantake.js). So zählt immer die letzte Wahl.
   hfh:own = {v, t, chars: [Karten, die du hast], off: [abgewählt: zählt nicht, auch wenn der Simulator sie noch hat], acc: Account im Simulator, zu dem die Liste gehört}
   Prüfung: tools/me/besitz-test.cjs */
window.HFHBesitz = (() => {
  "use strict";
  const OWN = "hfh:own", PROFILE = "hfh-cc-sim-v1:profiles", ACCOUNTS = "hfh-cc-sim-v1:accounts";
  const roh = (k) => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }, lies = (k) => { try { return JSON.parse(roh(k) || "null") || {}; } catch (e) { return {}; } };
  const menge = (l) => new Set((Array.isArray(l) ? l : []).map(Number).filter(Boolean));
  // Die Accounts im CC-Simulator: der offene (Name leer = „Mein Account“) und deine. com = geteiltes Konto von jemand anderem, prev = der Account, von dem aus jemand es geöffnet hat
  const accounts = () => { const a = lies(ACCOUNTS), l = Array.isArray(a.list) ? a.list : [], c = l.find((x) => x.id === a.cur), eigene = l.filter((x) => !x.com);
    return { a, eigene, fremd: !!(c && c.com), offen: c && c.com ? eigene.find((x) => x.id === c.com.prev) || eigene[0] : c }; };
  // „Mein Account“ im CC-Simulator. Ist dort gerade ein geteiltes Konto offen, liegt deiner daneben
  let stand = null, mein = {};
  function konto() {
    const r = [roh(PROFILE), roh(ACCOUNTS)]; if (stand && r[0] === stand[0] && r[1] === stand[1]) return mein;
    stand = r; const A = accounts(); return (mein = (A.fremd ? A.offen && (A.a.data || {})[A.offen.id] : lies(PROFILE).mine) || {});
  }
  // Es zählt, was dort markiert ist, und wer eingestellt ist, ohne abgewählt zu sein. Kommt das Konto ganz aus dem Spiel (gameRar = alle sechs Seltenheiten), zählt nur, was darin steht
  function imSim() { const m = konto(), o = m.own || {}, weg = menge(o.off), s = menge(o.chars); if (!(o.game && (o.gameRar || []).length >= 6)) for (const id in m.roster || {}) if (+id && !weg.has(+id)) s.add(+id); return s; }
  // mine = in „Meine Karten“, cc = kennt der Simulator, off = in „Meine Karten“ abgewählt, alle = was zählt
  function liste() {
    const o = lies(OWN), mine = menge(o.chars), off = menge(o.off), cc = imSim(); mine.forEach((id) => off.delete(id)); off.forEach((id) => cc.delete(id));
    return { mine, cc, off, alle: new Set([...mine, ...cc]) };
  }
  const zahlen = (s) => [...s].sort((a, b) => a - b);
  // Eine neue Liste gehört zu dem Account, der im Simulator offen ist. Andere Angaben bleiben stehen
  const schreib = (mine, off) => { const o = lies(OWN); try { localStorage.setItem(OWN, JSON.stringify(Object.assign(o.chars ? o : { acc: (accounts().offen || {}).id }, { v: 1, t: Date.now(), chars: zahlen(mine), off: zahlen(off) }))); } catch (e) {} };
  // An- oder abwählen. Abgewählt heißt „habe ich nicht“ und gilt auch im Simulator. Nur wer eine Karte abwählt, die er eben erst angetippt hat, meinte „doch nicht“:
  // Dann ist wieder alles wie davor (neu = [war abgewählt, kannte der Simulator]). Bis dahin kostete so ein Fehltipp die Karte im Simulator
  let neu = new Map();
  function setze(ids, an, vomSim) {
    const L = liste();
    for (const id of ids) {
      if (an) { if (!L.mine.has(id)) { if (!vomSim) neu.set(id, [L.off.has(id), L.cc.has(id)]); L.mine.add(id); L.off.delete(id); } continue; }
      const v = neu.get(id), da = L.mine.delete(id), sim = L.cc.has(id); neu.delete(id);
      if (da ? !v || v[0] || (sim && !v[1]) : sim) L.off.add(id);
    }
    schreib(L.mine, L.off); return liste();
  }
  // Für „Rückgängig“: alles, wie es jetzt ist, und wieder dorthin. Was der Simulator inzwischen übernommen hat, zählt dann auch dort nicht mehr
  const merke = () => Object.assign(liste(), { neu: new Map(neu) });
  const zurueck = (m) => { const off = new Set(m.off); neu = new Map(m.neu); imSim().forEach((id) => { if (!m.alle.has(id)) off.add(id); }); schreib(m.mine, off); return liste(); };
  addEventListener("storage", (e) => { if (!e.key || e.key === OWN) neu.clear(); });   // eine andere Seite oder der Simulator hat etwas geändert
  // Gibt es im Simulator mehrere Accounts: der, dessen Karten hier zählen ({ name }, leer = „Mein Account“). Sonst null, auch bei einer Liste von vor dem 24.12.2026, in der
  // noch kein Account steht: Den trägt der Simulator ein, wenn er das nächste Mal offen ist
  function wessen() {
    const { eigene, offen } = accounts(), o = lies(OWN); if (eigene.length < 2 || (o.chars && !o.acc)) return null;
    const h = eigene.find((x) => x.id === o.acc) || offen; return h ? { name: h.name || "" } : null;
  }
  // Global oder Japan: was jemand auf „Für dich“ gewählt hat (regOk), sonst wie im CC-Simulator. Bis dahin merkte sich „Für dich“ mit jeder anderen Einstellung auch „Global“
  const region = () => { const p = lies("hfhme:prefs"); return p.reg === "jp" || p.regOk ? (p.reg === "jp" ? "jp" : "gl") : roh("hfh-cc-sim-v1:gameVer") === '"jp"' ? "jp" : "gl"; };
  return { liste, setze, merke, zurueck, konto, wessen, region };
})();
